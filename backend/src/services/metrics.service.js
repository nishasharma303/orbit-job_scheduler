const prisma = require('../config/db');

// Global dashboard metrics across all queues visible to the platform.
const overview = async () => {
  const [statusCounts, workersOnline, queueCount, avgDuration] = await Promise.all([
    prisma.job.groupBy({ by: ['status'], _count: true }),
    prisma.worker.count({ where: { status: 'ONLINE' } }),
    prisma.queue.count({ where: { deletedAt: null } }),
    prisma.jobExecution.aggregate({ _avg: { durationMs: true } }),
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
    totalJobs: Object.values(counts).reduce((a, b) => a + b, 0),
    completed,
    running: counts.RUNNING || 0,
    failed,
    queued: counts.QUEUED || 0,
    retry: counts.RETRY || 0,
    deadLetter: counts.DEAD_LETTER || 0,
    workersOnline,
    queueCount,
    averageExecutionTimeMs: avgDuration._avg.durationMs || 0,
    successRate: Number(successRate.toFixed(2)),
    failureRate: Number((100 - successRate).toFixed(2)),
  };
};

// Jobs completed/failed per hour for the last 24 hours (for charts)
const jobsPerHour = async () => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const executions = await prisma.jobExecution.findMany({
    where: { startedAt: { gte: since } },
    select: { startedAt: true, result: true },
  });

  const buckets = {};
  executions.forEach((e) => {
    const hour = new Date(e.startedAt).toISOString().slice(0, 13) + ':00';
    if (!buckets[hour]) buckets[hour] = { hour, completed: 0, failed: 0 };
    if (e.result === 'SUCCESS') buckets[hour].completed += 1;
    else if (e.result === 'FAILURE') buckets[hour].failed += 1;
  });

  return Object.values(buckets).sort((a, b) => a.hour.localeCompare(b.hour));
};

module.exports = { overview, jobsPerHour };
