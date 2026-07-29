const jwt = require("jsonwebtoken");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");
const catchAsync = require("../utils/catchAsync");
const userRepository = require("../repositories/user.repository");

/**
 * Verifies the access token and attaches the authenticated user to req.user.
 * Every protected route in every future module depends on this running first.
 */
const protect = catchAsync(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw ApiError.unauthorized(
      "You are not logged in. Please log in to access this resource.",
    );
  }

  const token = authHeader.split(" ")[1];
  const decoded = jwt.verify(token, env.jwt.accessSecret);

  const user = await userRepository.findById(decoded.sub, {
    withSensitive: true,
  });
  if (!user) {
    throw ApiError.unauthorized(
      "The user belonging to this token no longer exists.",
    );
  }

  if (!user.isActive) {
    throw ApiError.forbidden("This account has been deactivated.");
  }

  if (user.wasPasswordChangedAfter(decoded.iat)) {
    throw ApiError.unauthorized(
      "Password was recently changed. Please log in again.",
    );
  }

  req.user = user;
  next();
});

module.exports = { protect };
