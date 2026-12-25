const express = require("express");
const router = express.Router();

const { authLimiter, apiLimiter } = require("../middleware/rateLimiter");
const { protect } = require("../middleware/authMiddleware");
const { signup, login, getMe } = require("../controllers/authController");

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.get("/me", apiLimiter, protect, getMe);

module.exports = router;
