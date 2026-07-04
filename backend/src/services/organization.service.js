const prisma = require('../config/db');
const ApiError = require('../utils/apiError');

const slugify = (name) =>
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') +
  '-' + Math.random().toString(36).slice(2, 7);

const create = async (userId, { name }) => {
  const org = await prisma.organization.create({
    data: {
      name,
      slug: slugify(name),
      members: { create: { userId, role: 'ADMIN' } },
    },
  });
  return org;
};

const listForUser = async (userId) => {
  return prisma.organization.findMany({
    where: { deletedAt: null, members: { some: { userId } } },
    include: { _count: { select: { projects: true, members: true } } },
    orderBy: { createdAt: 'desc' },
  });
};

const getById = async (id, userId) => {
  const org = await prisma.organization.findFirst({
    where: { id, deletedAt: null, members: { some: { userId } } },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
      _count: { select: { projects: true } },
    },
  });
  if (!org) throw new ApiError(404, 'Organization not found');
  return org;
};

const update = async (id, data) => {
  return prisma.organization.update({ where: { id }, data: { name: data.name } });
};

const remove = async (id) => {
  // Soft delete
  return prisma.organization.update({ where: { id }, data: { deletedAt: new Date() } });
};

// --- Member management ---

const addMember = async (organizationId, { email, role }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new ApiError(404, 'No user with that email exists yet — ask them to register first');
  }

  const existing = await prisma.organizationMember.findUnique({
    where: { userId_organizationId: { userId: user.id, organizationId } },
  });
  if (existing) throw new ApiError(409, 'This user is already a member of the organization');

  return prisma.organizationMember.create({
    data: { userId: user.id, organizationId, role: role || 'MEMBER' },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
};

const updateMemberRole = async (organizationId, memberId, role) => {
  const member = await prisma.organizationMember.findFirst({ where: { id: memberId, organizationId } });
  if (!member) throw new ApiError(404, 'Member not found in this organization');

  if (member.role === 'ADMIN' && role !== 'ADMIN') {
    const adminCount = await prisma.organizationMember.count({ where: { organizationId, role: 'ADMIN' } });
    if (adminCount <= 1) {
      throw new ApiError(422, 'Cannot demote the last remaining admin of an organization');
    }
  }

  return prisma.organizationMember.update({
    where: { id: memberId },
    data: { role },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
};

const removeMember = async (organizationId, memberId) => {
  const member = await prisma.organizationMember.findFirst({ where: { id: memberId, organizationId } });
  if (!member) throw new ApiError(404, 'Member not found in this organization');

  if (member.role === 'ADMIN') {
    const adminCount = await prisma.organizationMember.count({ where: { organizationId, role: 'ADMIN' } });
    if (adminCount <= 1) {
      throw new ApiError(422, 'Cannot remove the last remaining admin of an organization');
    }
  }

  return prisma.organizationMember.delete({ where: { id: memberId } });
};

module.exports = { create, listForUser, getById, update, remove, addMember, updateMemberRole, removeMember };
