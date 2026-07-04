const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const service = require('../services/worker.service');

const list = asyncHandler(async (req, res) => {
  const workers = await service.list();
  ApiResponse.success(res, 200, 'Workers fetched', workers);
});

const getOne = asyncHandler(async (req, res) => {
  const worker = await service.getById(req.params.workerId);
  ApiResponse.success(res, 200, 'Worker fetched', worker);
});

module.exports = { list, getOne };
