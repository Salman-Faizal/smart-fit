const rateLimit = require("express-rate-limit");

const MIN = 60 * 1000;

const make = (windowMs, limit, message, extra = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message }, // your client already shows data.message
    ...extra,
  });

module.exports = {
  // Everything under /api
  generalLimiter: make(
    15 * MIN,
    600,
    "Too many requests. Please slow down and try again shortly.",
  ),

  // Only failed sign-ins count, so normal users are never affected
  loginLimiter: make(
    15 * MIN,
    10,
    "Too many sign-in attempts. Please try again in 15 minutes.",
    {
      skipSuccessfulRequests: true,
    },
  ),

  // Register and resend both send an email, so they share one counter
  emailSendLimiter: make(
    60 * MIN,
    5,
    "Too many verification emails requested. Please try again in an hour.",
  ),

  verifyLimiter: make(
    15 * MIN,
    10,
    "Too many verification attempts. Please try again in 15 minutes.",
  ),
};
