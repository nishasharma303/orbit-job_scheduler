const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const service = require('../services/job.service');

const create = asyncHandler(async (req, res) => {
  const job = await service.create(req.params.queueId, req.body);
  req.app.get('io').emit('job:created', job);
  ApiResponse.success(res, 201, 'Job created', job);
});

const createBatch = asyncHandler(async (req, res) => {
  const jobs = await service.createBatch(req.params.queueId, req.body);
  req.app.get('io').emit('job:batch-created', { count: jobs.length });
  ApiResponse.success(res, 201, 'Batch jobs created', jobs);
});

const list = asyncHandler(async (req, res) => {
  const { jobs, meta } = await service.list(req.params.queueId, req.query);
  ApiResponse.success(res, 200, 'Jobs fetched', jobs, meta);
});

const getOne = asyncHandler(async (req, res) => {
  const job = await service.getById(req.params.jobId);
  ApiResponse.success(res, 200, 'Job fetched', job);
});

const retry = asyncHandler(async (req, res) => {
  const job = await service.retry(req.params.jobId);
  req.app.get('io').emit('job:updated', job);
  ApiResponse.success(res, 200, 'Job re-queued for retry', job);
});

const cancel = asyncHandler(async (req, res) => {
  const job = await service.cancel(req.params.jobId);
  req.app.get('io').emit('job:updated', job);
  ApiResponse.success(res, 200, 'Job cancelled', job);
});

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.jobId);
  ApiResponse.success(res, 200, 'Job deleted');
});

const listDeadLetter = asyncHandler(async (req, res) => {
  const { entries, meta } = await service.listDeadLetter(req.params.queueId, req.query);
  ApiResponse.success(res, 200, 'Dead letter queue fetched', entries, meta);
});

const retryFromDeadLetter = asyncHandler(async (req, res) => {
  const job = await service.retryFromDeadLetter(req.params.jobId);
  req.app.get('io').emit('job:updated', job);
  ApiResponse.success(res, 200, 'Job requeued from dead letter queue', job);
});

const aiFailureSummary = asyncHandler(async (req, res) => {
  const data = await service.generateFailureSummary(req.params.jobId);
  ApiResponse.success(res, 200, 'Failure summary generated', data);
});

module.exports = {
  create,
  createBatch,
  list,
  getOne,
  retry,
  cancel,
  remove,
  listDeadLetter,
  retryFromDeadLetter,
  aiFailureSummary,
};
