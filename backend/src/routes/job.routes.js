const router = require('express').Router({ mergeParams: true });
const { body, param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/job.controller');

router.use(authenticate);

// Mounted at /queues/:queueId/jobs
router.post('/', [param('queueId').isUUID(), body('name').trim().notEmpty()], validate, controller.create);
router.post('/batch', [param('queueId').isUUID(), body('name').trim().notEmpty()], validate, controller.createBatch);
router.get('/', [param('queueId').isUUID()], validate, controller.list);
router.get('/dead-letter', [param('queueId').isUUID()], validate, controller.listDeadLetter);

module.exports = router;
