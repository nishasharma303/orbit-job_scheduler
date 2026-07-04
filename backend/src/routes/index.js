const router = require('express').Router();

const authRoutes = require('./auth.routes');
const organizationRoutes = require('./organization.routes');
const projectRoutes = require('./project.routes');
const queueRoutes = require('./queue.routes');
const queueDetailRoutes = require('./queueDetail.routes');
const jobRoutes = require('./job.routes');
const jobDetailRoutes = require('./jobDetail.routes');
const workerRoutes = require('./worker.routes');
const metricsRoutes = require('./metrics.routes');

router.use('/auth', authRoutes);
router.use('/organizations', organizationRoutes);
router.use('/organizations/:organizationId/projects', projectRoutes);
router.use('/projects/:projectId/queues', queueRoutes);
router.use('/queues', queueDetailRoutes);
router.use('/queues/:queueId/jobs', jobRoutes);
router.use('/jobs', jobDetailRoutes);
router.use('/workers', workerRoutes);
router.use('/metrics', metricsRoutes);

module.exports = router;