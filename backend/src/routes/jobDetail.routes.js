// Job-level routes not scoped to a specific queue: /jobs/:jobId/...
const router = require('express').Router();
const { param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/job.controller');

router.use(authenticate);

router.get('/:jobId', [param('jobId').isUUID()], validate, controller.getOne);
router.post('/:jobId/retry', [param('jobId').isUUID()], validate, controller.retry);
router.post('/:jobId/cancel', [param('jobId').isUUID()], validate, controller.cancel);
router.delete('/:jobId', [param('jobId').isUUID()], validate, controller.remove);
router.post('/:jobId/dead-letter/retry', [param('jobId').isUUID()], validate, controller.retryFromDeadLetter);
router.post('/:jobId/ai-summary', [param('jobId').isUUID()], validate, controller.aiFailureSummary);

module.exports = router;
