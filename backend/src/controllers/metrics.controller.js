const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const service = require('../services/metrics.service');

const overview = asyncHandler(async (req, res) => {
  const data = await service.overview();
  ApiResponse.success(res, 200, 'Metrics overview fetched', data);
});

const jobsPerHour = asyncHandler(async (req, res) => {
  const data = await service.jobsPerHour();
  ApiResponse.success(res, 200, 'Jobs-per-hour metrics fetched', data);
});

module.exports = { overview, jobsPerHour };
