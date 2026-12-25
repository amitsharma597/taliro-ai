const express = require("express");
const router = express.Router();

const { aiLimiter } = require("../middleware/rateLimiter");
const {
  streamMessage,
  regenerateMessage,
  getConversations,
  getConversationById,
  renameConversation,
  deleteConversation,
} = require("../controllers/chatController");

// AI generation routes (stricter rate limit)
router.post("/stream", aiLimiter, streamMessage);
router.post("/regenerate", aiLimiter, regenerateMessage);

// Conversation CRUD routes (covered by apiLimiter in server.js)
router.get("/", getConversations);
router.get("/:id", getConversationById);
router.patch("/:id", renameConversation);
router.delete("/:id", deleteConversation);

module.exports = router;
