const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const prisma = require('../config/db');

// Verifies the JWT and attaches `req.user` for downstream handlers.
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication token missing');
  }

  const token = header.split(' ')[1];
  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.id } });
  if (!user || user.deletedAt) {
    throw new ApiError(401, 'User no longer exists');
  }

  req.user = { id: user.id, email: user.email, name: user.name };
  next();
});

// Ensures the authenticated user is a member of the org referenced by
// req.params.organizationId (or resolvable via project/queue) and, optionally,
// that their role is one of `roles`.
const requireOrgRole = (...roles) =>
  asyncHandler(async (req, res, next) => {
    const organizationId =
      req.params.organizationId || req.body.organizationId || req.orgIdResolved;

    if (!organizationId) {
      throw new ApiError(400, 'Organization context is required');
    }

    const membership = await prisma.organizationMember.findUnique({
      where: {
        userId_organizationId: { userId: req.user.id, organizationId },
      },
    });

    if (!membership) {
      throw new ApiError(403, 'You are not a member of this organization');
    }

    if (roles.length && !roles.includes(membership.role)) {
      throw new ApiError(403, 'Insufficient role permissions');
    }

    req.membership = membership;
    next();
  });

module.exports = { authenticate, requireOrgRole };
