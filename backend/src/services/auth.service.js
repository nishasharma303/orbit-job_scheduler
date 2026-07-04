const bcrypt = require('bcrypt');
const prisma = require('../config/db');
const ApiError = require('../utils/apiError');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 12;

const register = async ({ name, email, password }) => {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: { name, email, passwordHash },
  });

  const token = signToken({ id: user.id });
  return { user: sanitize(user), token };
};

const login = async ({ email, password }) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || user.deletedAt) throw new ApiError(401, 'Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new ApiError(401, 'Invalid email or password');

  const token = signToken({ id: user.id });
  return { user: sanitize(user), token };
};

const me = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      memberships: {
        include: { organization: true },
      },
    },
  });
  if (!user) throw new ApiError(404, 'User not found');
  return sanitize(user);
};

const sanitize = (user) => {
  const { passwordHash, ...rest } = user;
  return rest;
};

module.exports = { register, login, me };
