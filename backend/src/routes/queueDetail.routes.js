// Queue-level routes not scoped to a specific project: /queues/:queueId/...
const router = require('express').Router();
const { body, param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/queue.controller');

router.use(authenticate);

router.get('/:queueId', [param('queueId').isUUID()], validate, controller.getOne);

router.put(
  '/:queueId',
  [
    param('queueId').isUUID(),
    body('priority').optional().isInt({ min: 0 }).withMessage('Priority must be 0 or greater'),
    body('concurrencyLimit').optional().isInt({ min: 1 }).withMessage('Concurrency limit must be at least 1'),
  ],
  validate,
  controller.update
);

router.post('/:queueId/pause', [param('queueId').isUUID()], validate, controller.pause);
router.post('/:queueId/resume', [param('queueId').isUUID()], validate, controller.resume);
router.delete('/:queueId', [param('queueId').isUUID()], validate, controller.remove);
router.get('/:queueId/metrics', [param('queueId').isUUID()], validate, controller.metrics);

module.exports = router;