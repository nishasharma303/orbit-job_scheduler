const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

const create = async (projectId, data) => {
  let retryPolicyId = null;

  if (data.retryPolicy) {
    const rp = await prisma.retryPolicy.create({
      data: {
        name: `${data.name}-retry-policy`,
        strategy: data.retryPolicy.strategy || 'FIXED',
        maxAttempts: data.retryPolicy.maxAttempts || 3,
        baseDelayMs: data.retryPolicy.baseDelayMs || 5000,
      },
    });
    retryPolicyId = rp.id;
  }

  return prisma.queue.create({
    data: {
      name: data.name,
      description: data.description,
      priority: data.priority || 0,
      concurrencyLimit: data.concurrencyLimit || 5,
      shardKey: data.shardKey || 'default',
      projectId,
      retryPolicyId,
    },
    include: { retryPolicy: true },
  });
};

const listByProject = async (projectId) => {
  const queues = await prisma.queue.findMany({
    where: { projectId, deletedAt: null },
    include: {
      retryPolicy: true,
      _count: { select: { jobs: true } },
    },
    orderBy: { priority: 'desc' },
  });

  // Attach quick stats per queue
  const withStats = await Promise.all(
    queues.map(async (q) => {
      const stats = await prisma.job.groupBy({
        by: ['status'],
        where: { queueId: q.id },
        _count: true,
      });
      const statusCounts = stats.reduce((acc, s) => {
        acc[s.status] = s._count;
        return acc;
      }, {});
      return { ...q, statusCounts };
    })
  );

  return withStats;
};

const getById = async (id) => {
  const queue = await prisma.queue.findFirst({
    where: { id, deletedAt: null },
    include: { retryPolicy: true, project: true },
  });
  if (!queue) throw new ApiError(404, 'Queue not found');
  return queue;
};

const update = async (id, data) => {
  const queue = await prisma.queue.findFirst({ where: { id, deletedAt: null } });
  if (!queue) throw new ApiError(404, 'Queue not found');

  let retryPolicyId = queue.retryPolicyId;

  if (data.retryPolicy) {
    if (retryPolicyId) {
      await prisma.retryPolicy.update({
        where: { id: retryPolicyId },
        data: {
          strategy: data.retryPolicy.strategy,
          maxAttempts: data.retryPolicy.maxAttempts,
          baseDelayMs: data.retryPolicy.baseDelayMs,
        },
      });
    } else {
      const rp = await prisma.retryPolicy.create({
        data: {
          name: `${data.name || queue.name}-retry-policy`,
          strategy: data.retryPolicy.strategy || 'FIXED',
          maxAttempts: data.retryPolicy.maxAttempts || 3,
          baseDelayMs: data.retryPolicy.baseDelayMs || 5000,
        },
      });
      retryPolicyId = rp.id;
    }
  }

  return prisma.queue.update({
    where: { id },
    data: {
      name: data.name,
      description: data.description,
      priority: data.priority,
      concurrencyLimit: data.concurrencyLimit,
      shardKey: data.shardKey,
      retryPolicyId,
    },
    include: { retryPolicy: true },
  });
};

const setStatus = async (id, status) => {
  return prisma.queue.update({ where: { id }, data: { status } });
};

const remove = async (id) => {
  return prisma.queue.update({ where: { id }, data: { deletedAt: new Date() } });
};

const metrics = async (id) => {
  const [statusCounts, avgDuration, executions] = await Promise.all([
    prisma.job.groupBy({ by: ['status'], where: { queueId: id }, _count: true }),
    prisma.jobExecution.aggregate({
      where: { job: { queueId: id }, durationMs: { not: null } },
      _avg: { durationMs: true },
    }),
    prisma.jobExecution.findMany({
      where: { job: { queueId: id } },
      orderBy: { startedAt: 'desc' },
      take: 50,
      select: { result: true, startedAt: true, durationMs: true },
    }),
  ]);

  const counts = statusCounts.reduce((acc, s) => {
    acc[s.status] = s._count;
    return acc;
  }, {});

  const completed = counts.COMPLETED || 0;
  const failed = counts.FAILED || 0;
  const totalFinished = completed + failed;
  const successRate = totalFinished ? (completed / totalFinished) * 100 : 0;

  return {
    statusCounts: counts,
    averageExecutionTimeMs: avgDuration._avg.durationMs || 0,
    successRate: Number(successRate.toFixed(2)),
    failureRate: Number((100 - successRate).toFixed(2)),
    recentExecutions: executions,
  };
};

module.exports = { create, listByProject, getById, update, setStatus, remove, metrics };
