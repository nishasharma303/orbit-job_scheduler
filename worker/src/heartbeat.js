const prisma = require('./db');
const logger = require('./logger');
const os = require('os');

// Registers this worker process in the DB on boot, and returns a function
// that reports a heartbeat (lastSeenAt + a WorkerHeartbeat row) on an
// interval. Also flips status back to OFFLINE on graceful shutdown.
const registerWorker = async (concurrency) => {
  const worker = await prisma.worker.create({
    data: {
      hostname: `${os.hostname()}-${process.pid}`,
      status: 'ONLINE',
      concurrency,
      currentJobs: 0,
    },
  });
  logger.info(`Registered worker ${worker.id} (${worker.hostname})`);
  return worker;
};

const startHeartbeat = (workerId, intervalMs) => {
  const tick = async () => {
    try {
      const current = await prisma.worker.findUnique({ where: { id: workerId } });
      await prisma.worker.update({
        where: { id: workerId },
        data: { lastSeenAt: new Date(), status: 'ONLINE' },
      });
      await prisma.workerHeartbeat.create({
        data: { workerId, jobsActive: current?.currentJobs || 0 },
      });
      logger.debug(`Heartbeat sent for worker ${workerId}`);
    } catch (err) {
      logger.error(`Heartbeat failed: ${err.message}`);
    }
  };

  tick(); // fire immediately on boot
  return setInterval(tick, intervalMs);
};

const markOffline = async (workerId) => {
  try {
    await prisma.worker.update({ where: { id: workerId }, data: { status: 'OFFLINE' } });
    logger.info(`Worker ${workerId} marked OFFLINE`);
  } catch (err) {
    logger.error(`Failed to mark worker offline: ${err.message}`);
  }
};

module.exports = { registerWorker, startHeartbeat, markOffline };
