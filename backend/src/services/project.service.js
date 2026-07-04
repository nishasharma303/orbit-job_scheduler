const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

const create = async (organizationId, { name, description }) => {
  return prisma.project.create({ data: { name, description, organizationId } });
};

const listByOrg = async (organizationId) => {
  return prisma.project.findMany({
    where: { organizationId, deletedAt: null },
    include: { _count: { select: { queues: true } } },
    orderBy: { createdAt: 'desc' },
  });
};

const getById = async (id) => {
  const project = await prisma.project.findFirst({
    where: { id, deletedAt: null },
    include: { queues: true },
  });
  if (!project) throw new ApiError(404, 'Project not found');
  return project;
};

const update = async (id, data) => {
  return prisma.project.update({
    where: { id },
    data: { name: data.name, description: data.description },
  });
};

const remove = async (id) => {
  return prisma.project.update({ where: { id }, data: { deletedAt: new Date() } });
};

module.exports = { create, listByOrg, getById, update, remove };
