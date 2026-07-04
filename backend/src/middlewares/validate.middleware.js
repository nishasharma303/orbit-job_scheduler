const { validationResult } = require('express-validator');
const ApiError = require('../utils/apiError');

// Runs after express-validator chains; short-circuits with a structured 422.
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(new ApiError(422, 'Validation failed', details));
  }
  next();
};

module.exports = validate;
