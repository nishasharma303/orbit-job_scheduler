const prisma = require('./db');
const logger = require('./logger');
const { computeRetryDelay } = require('./retryStrategy');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Executes a single claimed job:
//   1. Mark RUNNING + create a JobExecution record
//   2. "Run" it by waiting `executionTimeMs`, then succeed or throw based on
//      `simulateFailure` (this is a simulated execution per the spec —
//      payload.type/payload/executionTime/simulateFailure drive behavior)
//   3. On success -> COMPLETED
//   4. On failure -> RETRY (with backoff) until maxAttempts is exceeded,
//      then DEAD_LETTER + a DeadLetterQueue row
const executeJob = async (job, worker) => {
  const attemptNo = job.attempt + 1;

  await prisma.job.update({
    where: { id: job.id },
    data: { status: 'RUNNING', attempt: attemptNo },
  });

  const execution = await prisma.jobExecution.create({
    data: { jobId: job.id, workerId: worker.id, attemptNo, startedAt: new Date() },
  });

  await prisma.worker.update({
    where: { id: worker.id },
    data: { currentJobs: { increment: 1 } },
  });

  const startedAt = Date.now();

  try {
    await sleep(job.executionTimeMs || 1000);

    if (job.simulateFailure) {
      throw new Error(`Simulated failure for job "${job.name}"`);
    }

    const durationMs = Date.now() - startedAt;

    await prisma.$transaction([
      prisma.jobExecution.update({
        where: { id: execution.id },
        data: { finishedAt: new Date(), durationMs, result: 'SUCCESS' },
      }),
      prisma.job.update({ where: { id: job.id }, data: { status: 'COMPLETED' } }),
      prisma.jobLog.create({
        data: {
          jobId: job.id,
          executionId: execution.id,
          level: 'info',
          message: `Job completed successfully in ${durationMs}ms`,
        },
      }),
    ]);

    logger.info(`Job ${job.id} (${job.name}) completed in ${durationMs}ms`);
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    await handleFailure(job, execution, err, durationMs);
  } finally {
    await prisma.worker.update({
      where: { id: worker.id },
      data: { currentJobs: { decrement: 1 } },
    });
  }
};

const handleFailure = async (job, execution, err, durationMs) => {
  const retryPolicy = job.queue?.retryPolicy;
  const maxAttempts = job.maxAttempts || retryPolicy?.maxAttempts || 3;

  await prisma.jobExecution.update({
    where: { id: execution.id },
    data: {
      finishedAt: new Date(),
      durationMs,
      result: 'FAILURE',
      errorMessage: err.message,
    },
  });

  await prisma.jobLog.create({
    data: {
      jobId: job.id,
      executionId: execution.id,
      level: 'error',
      message: `Attempt ${job.attempt} failed: ${err.message}`,
    },
  });

  if (job.attempt >= maxAttempts) {
    // Exhausted retries -> Dead Letter Queue
    await prisma.$transaction([
      prisma.job.update({ where: { id: job.id }, data: { status: 'DEAD_LETTER' } }),
      prisma.deadLetterQueue.upsert({
        where: { jobId: job.id },
        create: { jobId: job.id, reason: err.message, attempts: job.attempt },
        update: { reason: err.message, attempts: job.attempt },
      }),
    ]);
    logger.warn(`Job ${job.id} (${job.name}) moved to Dead Letter Queue after ${job.attempt} attempts`);
    return;
  }

  // Schedule a retry using the queue's configured backoff strategy
  const strategy = retryPolicy?.strategy || 'FIXED';
  const baseDelayMs = retryPolicy?.baseDelayMs || 5000;
  const delayMs = computeRetryDelay(strategy, baseDelayMs, job.attempt);

  await prisma.job.update({
    where: { id: job.id },
    data: {
      status: 'RETRY',
      // `updatedAt` doubles as "next eligible retry time" — claimJob checks
      // `updatedAt <= NOW()` for RETRY jobs, and Prisma bumps updatedAt on
      // every write, so we set it forward by the backoff delay here.
      updatedAt: new Date(Date.now() + delayMs),
    },
  });

  logger.warn(`Job ${job.id} (${job.name}) will retry in ${delayMs}ms (attempt ${job.attempt}/${maxAttempts})`);
};

module.exports = { executeJob };
