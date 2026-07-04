const cronParser = require('cron-parser');
const prisma = require('./db');
const logger = require('./logger');

// Polls for RECURRING jobs whose ScheduledJob.nextRunAt has passed, spawns a
// fresh QUEUED job instance (cloning the template job's config), and advances
// nextRunAt using the job's cron expression.
//
// This runs independently of the main claim/execute poll loop -- it only
// ever *creates* new job rows; the regular claim loop picks them up like any
// other QUEUED job.
const runDueRecurringJobs = async () => {
  const due = await prisma.scheduledJob.findMany({
    where: {
      active: true,
      nextRunAt: { lte: new Date() },
      job: { type: 'RECURRING', deletedAt: null },
    },
    include: { job: true },
  });

  for (const scheduled of due) {
    const template = scheduled.job;

    try {
      await prisma.$transaction(async (tx) => {
        await tx.job.create({
          data: {
            name: template.name,
            type: 'RECURRING',
            status: 'QUEUED',
            priority: template.priority,
            payload: template.payload,
            executionTimeMs: template.executionTimeMs,
            simulateFailure: template.simulateFailure,
            maxAttempts: template.maxAttempts,
            queueId: template.queueId,
          },
        });

        const interval = cronParser.parseExpression(template.cronExpression);
        const nextRunAt = interval.next().toDate();

        await tx.scheduledJob.update({
          where: { id: scheduled.id },
          data: { lastRunAt: new Date(), nextRunAt },
        });
      });

      logger.info(`Spawned new instance of recurring job "${template.name}" (${template.id})`);
    } catch (err) {
      logger.error(`Failed to spawn recurring job ${template.id}: ${err.message}`);
    }
  }
};

const startCronScheduler = (intervalMs = 30000) => {
  const tick = () => runDueRecurringJobs().catch((err) => logger.error(`Cron scheduler error: ${err.message}`));
  tick(); // run once immediately on boot
  return setInterval(tick, intervalMs);
};

module.exports = { startCronScheduler, runDueRecurringJobs };
