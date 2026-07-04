const router = require('express').Router();
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/metrics.controller');

router.use(authenticate);

router.get('/overview', controller.overview);
router.get('/jobs-per-hour', controller.jobsPerHour);

module.exports = router;
