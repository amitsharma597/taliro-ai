const rateLimit = require("express-rate-limit");

// General limit for chat CRUD endpoints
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

module.exports = { apiLimiter, aiLimiter };
