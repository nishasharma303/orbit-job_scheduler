const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const service = require('../services/organization.service');

const create = asyncHandler(async (req, res) => {
  const org = await service.create(req.user.id, req.body);
  ApiResponse.success(res, 201, 'Organization created', org);
});

const list = asyncHandler(async (req, res) => {
  const orgs = await service.listForUser(req.user.id);
  ApiResponse.success(res, 200, 'Organizations fetched', orgs);
});

const getOne = asyncHandler(async (req, res) => {
  const org = await service.getById(req.params.organizationId, req.user.id);
  ApiResponse.success(res, 200, 'Organization fetched', org);
});

const update = asyncHandler(async (req, res) => {
  const org = await service.update(req.params.organizationId, req.body);
  ApiResponse.success(res, 200, 'Organization updated', org);
});

const remove = asyncHandler(async (req, res) => {
  await service.remove(req.params.organizationId);
  ApiResponse.success(res, 200, 'Organization deleted');
});

const addMember = asyncHandler(async (req, res) => {
  const member = await service.addMember(req.params.organizationId, req.body);
  ApiResponse.success(res, 201, 'Member added', member);
});

const updateMemberRole = asyncHandler(async (req, res) => {
  const member = await service.updateMemberRole(req.params.organizationId, req.params.memberId, req.body.role);
  ApiResponse.success(res, 200, 'Member role updated', member);
});

const removeMember = asyncHandler(async (req, res) => {
  await service.removeMember(req.params.organizationId, req.params.memberId);
  ApiResponse.success(res, 200, 'Member removed');
});

module.exports = { create, list, getOne, update, remove, addMember, updateMemberRole, removeMember };
