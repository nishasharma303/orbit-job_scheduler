const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/apiResponse');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  ApiResponse.success(res, 201, 'Account created successfully', result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  ApiResponse.success(res, 200, 'Logged in successfully', result);
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.me(req.user.id);
  ApiResponse.success(res, 200, 'Current user fetched', user);
});

const logout = asyncHandler(async (req, res) => {
  // Stateless JWT: logout is handled client-side by discarding the token.
  ApiResponse.success(res, 200, 'Logged out successfully');
});

module.exports = { register, login, me, logout };
