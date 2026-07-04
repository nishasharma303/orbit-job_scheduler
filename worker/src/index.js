require('dotenv').config();
const prisma = require('./db');
const logger = require('./logger');
const { claimJobs } = require('./claimJob');
const { executeJob } = require('./executeJob');
const { registerWorker, startHeartbeat, markOffline } = require('./heartbeat');
const { startCronScheduler } = require('./cronScheduler');

const CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY, 10) || 3;
const POLL_INTERVAL_MS = parseInt(process.env.POLL_INTERVAL_MS, 10) || 1500;
const HEARTBEAT_INTERVAL_MS = parseInt(process.env.HEARTBEAT_INTERVAL_MS, 10) || 10000;
const CRON_INTERVAL_MS = parseInt(process.env.CRON_INTERVAL_MS, 10) || 30000;
// Sharding abstraction: assign this worker to a shard so it only claims jobs
// from queues tagged with the same shardKey (queues tagged "default" are
// claimable by every worker regardless of shard).
const SHARD = process.env.WORKER_SHARD || 'default';

let worker;
let heartbeatHandle;
let cronHandle;
let polling = false;
let shuttingDown = false;
let inFlight = 0;

const pollLoop = async () => {
  if (shuttingDown || polling) return;
  polling = true;

  try {
    const availableSlots = CONCURRENCY - inFlight;
    if (availableSlots > 0) {
      const jobs = await claimJobs(worker.id, availableSlots, SHARD);

      jobs.forEach((job) => {
        inFlight += 1;
        executeJob(job, worker)
          .catch((err) => logger.error(`Unhandled execution error for job ${job.id}: ${err.message}`))
          .finally(() => {
            inFlight -= 1;
          });
      });
    }
  } catch (err) {
    logger.error(`Poll loop error: ${err.message}`);
  } finally {
    polling = false;
  }
};

const gracefulShutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info(`Received ${signal}. Draining ${inFlight} in-flight job(s) before shutdown...`);

  clearInterval(heartbeatHandle);
  clearInterval(pollHandle);
  clearInterval(cronHandle);

  const waitStart = Date.now();
  while (inFlight > 0 && Date.now() - waitStart < 30000) {
    await new Promise((r) => setTimeout(r, 500));
  }

  if (worker) await markOffline(worker.id);
  await prisma.$disconnect();
  logger.info('Worker shut down gracefully.');
  process.exit(0);
};

let pollHandle;

const start = async () => {
  worker = await registerWorker(CONCURRENCY);
  heartbeatHandle = startHeartbeat(worker.id, HEARTBEAT_INTERVAL_MS);
  pollHandle = setInterval(pollLoop, POLL_INTERVAL_MS);
  cronHandle = startCronScheduler(CRON_INTERVAL_MS);

  logger.info(
    `Worker started | id=${worker.id} shard=${SHARD} concurrency=${CONCURRENCY} pollInterval=${POLL_INTERVAL_MS}ms heartbeat=${HEARTBEAT_INTERVAL_MS}ms`
  );
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

start().catch((err) => {
  logger.error(`Failed to start worker: ${err.message}`);
  process.exit(1);
});
