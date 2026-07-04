const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { authenticate, requireOrgRole } = require('../middlewares/auth.middleware');
const controller = require('../controllers/organization.controller');

router.use(authenticate);

router.post(
  '/',
  [body('name').trim().notEmpty().withMessage('Organization name is required')],
  validate,
  controller.create
);

router.get('/', controller.list);

router.get(
  '/:organizationId',
  [param('organizationId').isUUID()],
  validate,
  controller.getOne
);

router.put(
  '/:organizationId',
  [param('organizationId').isUUID(), body('name').trim().notEmpty()],
  validate,
  requireOrgRole('ADMIN'),
  controller.update
);

router.delete(
  '/:organizationId',
  [param('organizationId').isUUID()],
  validate,
  requireOrgRole('ADMIN'),
  controller.remove
);

router.post(
  '/:organizationId/members',
  [
    param('organizationId').isUUID(),
    body('email').isEmail().withMessage('Valid email is required'),
    body('role').optional().isIn(['ADMIN', 'MEMBER']),
  ],
  validate,
  requireOrgRole('ADMIN'),
  controller.addMember
);

router.put(
  '/:organizationId/members/:memberId',
  [
    param('organizationId').isUUID(),
    param('memberId').isUUID(),
    body('role').isIn(['ADMIN', 'MEMBER']).withMessage('role must be ADMIN or MEMBER'),
  ],
  validate,
  requireOrgRole('ADMIN'),
  controller.updateMemberRole
);

router.delete(
  '/:organizationId/members/:memberId',
  [param('organizationId').isUUID(), param('memberId').isUUID()],
  validate,
  requireOrgRole('ADMIN'),
  controller.removeMember
);

module.exports = router;
