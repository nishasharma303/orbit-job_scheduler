const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const service = require('../services/project.service');

const create = asyncHandler(async (req, res) => {
  const project = await service.create(req.params.organizationId, req.body);
  ApiResponse.success(res, 201, 'Project created', project);
});

const list = asyncHandler(async (req, res) => {
  const projects = await service.listByOrg(req.params.organizationId);
  ApiResponse.success(res, 200, 'Projects fetched', projects);
});

const getOne = asyncHandler(async (req, res) => {
  const project = await service.getById(req.params.projectId);
  ApiResponse.success(res, 200, 'Project fetched', project);
});

const update = asyncHandler(async (req, res) => {
  const project = await service.update(req.params.projectId, req.body);
  ApiResponse.success(res, 200, 'Project updated', project);
});

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.projectId);
  ApiResponse.success(res, 200, 'Project deleted');
});

module.exports = { create, list, getOne, update, remove };
