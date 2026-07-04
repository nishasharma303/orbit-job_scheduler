const prisma = require('../config/db');

const list = async () => {
  const workers = await prisma.worker.findMany({
    orderBy: { lastSeenAt: 'desc' },
    include: {
      heartbeats: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });

  // Mark stale workers (no heartbeat in 30s) as OFFLINE for display purposes
  const now = Date.now();
  return workers.map((w) => {
    const stale = now - new Date(w.lastSeenAt).getTime() > 30000;
    return { ...w, status: stale ? 'OFFLINE' : w.status };
  });
};

const getById = async (id) => {
  return prisma.worker.findUnique({
    where: { id },
    include: {
      heartbeats: { orderBy: { createdAt: 'desc' }, take: 20 },
      executions: {
        where: { finishedAt: null },
        include: { job: true },
      },
    },
  });
};

module.exports = { list, getById };
