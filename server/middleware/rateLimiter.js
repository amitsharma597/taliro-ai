const rateLimit = require("express-rate-limit");

// General limit for chat CRUD endpoints and /api/auth/me
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 100, // max 100 requests per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please slow down and try again shortly.",
  },
});

// Stricter limit for endpoints that call the Gemini API
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20, // max 20 AI prompts per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "You've reached the temporary message limit. Please wait a few minutes and try again.",
  },
});

// Strict limit for signup/login to slow down brute-force attempts
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 15, // max 15 auth attempts per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

module.exports = { apiLimiter, aiLimiter, authLimiter };
