const cronParser = require('cron-parser');
const prisma = require('../config/db');
const ApiError = require('../utils/apiError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { withLock } = require('../utils/distributedLock');

// Determines initial status/runAt based on job type.
const resolveSchedule = (data) => {
  const now = new Date();
  switch (data.type) {
    case 'DELAYED': {
      const runAt = new Date(now.getTime() + (data.delayMs || 0));
      return { status: 'SCHEDULED', runAt };
    }
    case 'SCHEDULED': {
      if (!data.runAt) throw new ApiError(422, 'runAt is required for SCHEDULED jobs');
      return { status: 'SCHEDULED', runAt: new Date(data.runAt) };
    }
    case 'RECURRING': {
      if (!data.cronExpression) {
        throw new ApiError(422, 'cronExpression is required for RECURRING jobs');
      }
      try {
        cronParser.parseExpression(data.cronExpression);
      } catch (err) {
        throw new ApiError(422, `Invalid cron expression: ${err.message}`);
      }
      // The template job itself stays SCHEDULED and never runs directly --
      // the worker's cron scheduler spawns QUEUED instances from it.
      return { status: 'SCHEDULED', cronExpression: data.cronExpression };
    }
    default:
      return { status: 'QUEUED' };
  }
};

// Computes when a RECURRING job's *first* instance should fire, following
// the cron expression rather than firing immediately.
const firstCronRun = (cronExpression) => cronParser.parseExpression(cronExpression).next().toDate();

const create = async (queueId, data) => {
  const queue = await prisma.queue.findFirst({ where: { id: queueId, deletedAt: null } });
  if (!queue) throw new ApiError(404, 'Queue not found');

  if (data.dependsOnJobId) {
    const dependency = await prisma.job.findFirst({ where: { id: data.dependsOnJobId, deletedAt: null } });
    if (!dependency) throw new ApiError(422, 'dependsOnJobId does not reference an existing job');
  }

  const schedule = resolveSchedule(data);

  const job = await prisma.job.create({
    data: {
      name: data.name,
      type: data.type || 'IMMEDIATE',
      priority: data.priority || 0,
      payload: data.payload || {},
      executionTimeMs: data.executionTimeMs || 1000,
      simulateFailure: !!data.simulateFailure,
      maxAttempts: data.maxAttempts || queue.concurrencyLimit ? data.maxAttempts || 3 : 3,
      dependsOnJobId: data.dependsOnJobId || null,
      queueId,
      ...schedule,
    },
  });

  if (job.type === 'RECURRING' || job.type === 'SCHEDULED') {
    const nextRunAt = job.type === 'RECURRING' ? firstCronRun(job.cronExpression) : schedule.runAt;
    await prisma.scheduledJob.create({
      data: { jobId: job.id, nextRunAt },
    });
  }

  return job;
};

// Batch job: creates one parent-like batch of N child jobs sharing a batchId.
const createBatch = async (queueId, data) => {
  const queue = await prisma.queue.findFirst({ where: { id: queueId, deletedAt: null } });
  if (!queue) throw new ApiError(404, 'Queue not found');

  const batchId = `batch_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const count = data.count || (data.items ? data.items.length : 1);

  const jobsData = Array.from({ length: count }).map((_, i) => ({
    name: `${data.name} #${i + 1}`,
    type: 'BATCH',
    status: 'QUEUED',
    priority: data.priority || 0,
    payload: data.items ? data.items[i] : data.payload || {},
    executionTimeMs: data.executionTimeMs || 1000,
    simulateFailure: !!data.simulateFailure,
    maxAttempts: data.maxAttempts || 3,
    batchId,
    queueId,
  }));

  await prisma.job.createMany({ data: jobsData });

  return prisma.job.findMany({ where: { batchId } });
};

const list = async (queueId, query) => {
  const { page, limit, skip, orderBy } = parsePagination(query);

  const where = {
    queueId,
    deletedAt: null,
    ...(query.status ? { status: query.status } : {}),
    ...(query.type ? { type: query.type } : {}),
    ...(query.search
      ? { name: { contains: query.search, mode: 'insensitive' } }
      : {}),
  };

  const [jobs, total] = await Promise.all([
    prisma.job.findMany({ where, orderBy, skip, take: limit }),
    prisma.job.count({ where }),
  ]);

  return { jobs, meta: buildMeta(page, limit, total) };
};

const getById = async (id) => {
  const job = await prisma.job.findFirst({
    where: { id, deletedAt: null },
    include: {
      executions: { orderBy: { startedAt: 'desc' }, include: { worker: true } },
      logs: { orderBy: { createdAt: 'desc' }, take: 100 },
      queue: true,
      deadLetter: true,
      dependsOn: { select: { id: true, name: true, status: true } },
    },
  });
  if (!job) throw new ApiError(404, 'Job not found');
  return job;
};

const retry = async (id) => {
  const job = await prisma.job.findFirst({ where: { id, deletedAt: null } });
  if (!job) throw new ApiError(404, 'Job not found');

  return prisma.job.update({
    where: { id },
    data: { status: 'QUEUED', attempt: 0 },
  });
};

const cancel = async (id) => {
  return prisma.job.update({ where: { id }, data: { status: 'CANCELLED' } });
};

const remove = async (id) => {
  return prisma.job.update({ where: { id }, data: { deletedAt: new Date() } });
};

// Dead letter queue listing (across a queue) + retry/delete actions
const listDeadLetter = async (queueId, query) => {
  const { page, limit, skip, orderBy } = parsePagination(query);
  const where = { job: { queueId } };

  const [entries, total] = await Promise.all([
    prisma.deadLetterQueue.findMany({
      where,
      include: { job: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.deadLetterQueue.count({ where }),
  ]);

  return { entries, meta: buildMeta(page, limit, total) };
};

// Wrapped in a distributed (Postgres advisory) lock keyed on the job id so
// that two admins clicking "retry" on the same dead-lettered job at the same
// moment can't both succeed and double-queue it.
const retryFromDeadLetter = async (jobId) => {
  try {
    return await withLock(`dlq-retry:${jobId}`, async () => {
      await prisma.deadLetterQueue.delete({ where: { jobId } }).catch(() => {});
      return prisma.job.update({ where: { id: jobId }, data: { status: 'QUEUED', attempt: 0 } });
    });
  } catch (err) {
    if (err.message.includes('Could not acquire lock')) {
      throw new ApiError(409, 'This job is already being retried by another request');
    }
    throw err;
  }
};

// BONUS FEATURE (placeholder, per spec): "AI-generated failure summary".
// This does not call an LLM -- it's a deterministic heuristic summary built
// from the job's own execution history, wired up so a real model call can be
// dropped in later without changing the API shape.
const generateFailureSummary = async (jobId) => {
  const job = await prisma.job.findFirst({
    where: { id: jobId, deletedAt: null },
    include: { executions: { orderBy: { startedAt: 'desc' }, take: 5 } },
  });
  if (!job) throw new ApiError(404, 'Job not found');

  const failures = job.executions.filter((e) => e.result === 'FAILURE');

  if (failures.length === 0) {
    return { summary: 'No failed executions recorded for this job yet.', signals: [] };
  }

  const uniqueErrors = [...new Set(failures.map((f) => f.errorMessage).filter(Boolean))];
  const summary =
    `This job has failed ${failures.length} time(s) out of ${job.executions.length} recent attempt(s). ` +
    `Most recent error: "${failures[0].errorMessage || 'unknown error'}". ` +
    (uniqueErrors.length > 1
      ? `Errors are inconsistent across attempts (${uniqueErrors.length} distinct messages), which usually points to a transient/environmental cause rather than a deterministic bug.`
      : `The error message is identical across attempts, which usually points to a deterministic bug or a misconfigured payload rather than a transient issue.`);

  return {
    summary,
    signals: uniqueErrors,
    attemptsAnalyzed: job.executions.length,
    isPlaceholder: true,
  };
};

module.exports = {
  create,
  createBatch,
  list,
  getById,
  retry,
  cancel,
  remove,
  listDeadLetter,
  retryFromDeadLetter,
  generateFailureSummary,
};
