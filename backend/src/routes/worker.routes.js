const router = require('express').Router();
const { param } = require('express-validator');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/worker.controller');

router.use(authenticate);

router.get('/', controller.list);
router.get('/:workerId', [param('workerId').isUUID()], validate, controller.getOne);

module.exports = router;
