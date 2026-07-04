const router = require('express').Router({ mergeParams: true });
const { body, param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/queue.controller');

router.use(authenticate);

// Mounted at /projects/:projectId/queues
router.post(
  '/',
  [
    param('projectId').isUUID(),
    body('name').trim().notEmpty(),
    body('priority').optional().isInt({ min: 0 }).withMessage('Priority must be 0 or greater'),
    body('concurrencyLimit').optional().isInt({ min: 1 }).withMessage('Concurrency limit must be at least 1'),
  ],
  validate,
  controller.create
);
router.get('/', [param('projectId').isUUID()], validate, controller.list);

module.exports = router;