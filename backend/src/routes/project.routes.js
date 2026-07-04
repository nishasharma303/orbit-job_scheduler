const router = require('express').Router({ mergeParams: true });
const { body, param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { authenticate, requireOrgRole } = require('../middlewares/auth.middleware');
const controller = require('../controllers/project.controller');

router.use(authenticate);

// Mounted at /organizations/:organizationId/projects
router.post(
  '/',
  [param('organizationId').isUUID(), body('name').trim().notEmpty()],
  validate,
  requireOrgRole(),
  controller.create
);

router.get('/', [param('organizationId').isUUID()], validate, requireOrgRole(), controller.list);

router.get('/:projectId', [param('projectId').isUUID()], validate, requireOrgRole(), controller.getOne);

router.put('/:projectId', [param('projectId').isUUID()], validate, requireOrgRole(), controller.update);

router.delete(
  '/:projectId',
  [param('projectId').isUUID()],
  validate,
  requireOrgRole('ADMIN'),
  controller.remove
);

module.exports = router;
