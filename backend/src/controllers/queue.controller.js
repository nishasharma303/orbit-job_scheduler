const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const service = require('../services/queue.service');

const create = asyncHandler(async (req, res) => {
  const queue = await service.create(req.params.projectId, req.body);
  ApiResponse.success(res, 201, 'Queue created', queue);
});

const list = asyncHandler(async (req, res) => {
  const queues = await service.listByProject(req.params.projectId);
  ApiResponse.success(res, 200, 'Queues fetched', queues);
});

const getOne = asyncHandler(async (req, res) => {
  const queue = await service.getById(req.params.queueId);
  ApiResponse.success(res, 200, 'Queue fetched', queue);
});

const update = asyncHandler(async (req, res) => {
  const queue = await service.update(req.params.queueId, req.body);
  ApiResponse.success(res, 200, 'Queue updated', queue);
});

const pause = asyncHandler(async (req, res) => {
  const queue = await service.setStatus(req.params.queueId, 'PAUSED');
  req.app.get('io').emit('queue:updated', queue);
  ApiResponse.success(res, 200, 'Queue paused', queue);
});

const resume = asyncHandler(async (req, res) => {
  const queue = await service.setStatus(req.params.queueId, 'RUNNING');
  req.app.get('io').emit('queue:updated', queue);
  ApiResponse.success(res, 200, 'Queue resumed', queue);
});

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.queueId);
  ApiResponse.success(res, 200, 'Queue deleted');
});

const metrics = asyncHandler(async (req, res) => {
  const data = await service.metrics(req.params.queueId);
  ApiResponse.success(res, 200, 'Queue metrics fetched', data);
});

module.exports = { create, list, getOne, update, pause, resume, remove, metrics };
