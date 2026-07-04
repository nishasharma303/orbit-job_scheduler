const prisma = require('./db');
const logger = require('./logger');

// Atomically claims up to `limit` claimable jobs for this worker.
//
// Claimable means: status is QUEUED, or SCHEDULED with runAt <= now, or
// RETRY with a next-attempt time that has passed, AND it belongs to a queue
// that is RUNNING (not PAUSED), AND it either has no workflow dependency or
// its dependency has already COMPLETED, AND its queue's shardKey matches
// this worker's assigned shard (sharding abstraction -- see WORKER_SHARD).
//
// We use a raw SQL transaction with `FOR UPDATE SKIP LOCKED` so that when
// multiple worker processes poll concurrently, each row can only ever be
// locked and claimed by one worker — Postgres silently skips rows that are
// already locked by another transaction instead of blocking on them.
const claimJobs = async (workerId, limit, shard = 'default') => {
  return prisma.$transaction(async (tx) => {
    const candidates = await tx.$queryRawUnsafe(
      `
      SELECT j.id
      FROM jobs j
      INNER JOIN queues q ON q.id = j."queueId"
      LEFT JOIN jobs dep ON dep.id = j."dependsOnJobId"
      WHERE j."deletedAt" IS NULL
        AND q."deletedAt" IS NULL
        AND q.status = 'RUNNING'
        AND (q."shardKey" = $2 OR q."shardKey" = 'default')
        AND (j."dependsOnJobId" IS NULL OR dep.status = 'COMPLETED')
        AND (
          j.status = 'QUEUED'
          OR (j.status = 'SCHEDULED' AND j."runAt" IS NOT NULL AND j."runAt" <= NOW())
          OR (j.status = 'RETRY' AND j."updatedAt" <= NOW())
        )
      ORDER BY j.priority DESC, j."createdAt" ASC
      LIMIT $1
      FOR UPDATE OF j SKIP LOCKED
      `,
      limit,
      shard
    );

    if (!candidates.length) return [];

    const ids = candidates.map((c) => c.id);

    await tx.job.updateMany({
      where: { id: { in: ids } },
      data: { status: 'CLAIMED' },
    });

    const jobs = await tx.job.findMany({ where: { id: { in: ids } }, include: { queue: { include: { retryPolicy: true } } } });

    logger.debug(`Claimed ${jobs.length} job(s): ${ids.join(', ')}`);
    return jobs;
  });
};

module.exports = { claimJobs };
