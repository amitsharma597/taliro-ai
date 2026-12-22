const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const getGemini = require("../config/gemini");
const Conversation = require("../models/Conversation");

// Helper: convert MongoDB messages into Gemini's expected format
const formatHistory = (messages, limit = 20) =>
  messages.slice(-limit).map((msg) => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

// POST - Send chat message
router.post("/", async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    let conversation;

    if (conversationId) {
      if (!mongoose.Types.ObjectId.isValid(conversationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID",
        });
      }

      conversation = await Conversation.findById(conversationId);

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found",
        });
      }
    } else {
      conversation = new Conversation({
        title: message.trim().slice(0, 40),
        messages: [],
      });
    }

    conversation.messages.push({
      role: "user",
      content: message.trim(),
    });

    const ai = await getGemini();

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: formatHistory(conversation.messages),
    });

    const aiReply = response.text || "I couldn't generate a response for that.";

    conversation.messages.push({
      role: "assistant",
      content: aiReply,
    });

    await conversation.save();

    const savedUserMsg =
      conversation.messages[conversation.messages.length - 2];
    const savedAssistantMsg =
      conversation.messages[conversation.messages.length - 1];

    res.json({
      success: true,
      reply: aiReply,
      conversationId: conversation._id,
      userMessageId: savedUserMsg._id,
      assistantMessageId: savedAssistantMsg._id,
    });
  } catch (error) {
    console.error("Chat API Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to generate AI response",
    });
  }
});

// POST - Regenerate specific AI response
router.post("/regenerate", async (req, res) => {
  try {
    const { conversationId, messageId } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(conversationId) ||
      !mongoose.Types.ObjectId.isValid(messageId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation or message ID",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const assistantIndex = conversation.messages.findIndex(
      (msg) => msg._id.toString() === messageId && msg.role === "assistant",
    );

    if (assistantIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Assistant message not found",
      });
    }

    // Use only the messages up to the reply being regenerated
    const contextMessages = conversation.messages.slice(0, assistantIndex);

    if (contextMessages.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No preceding prompt found",
      });
    }

    const ai = await getGemini();

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: formatHistory(contextMessages),
    });

    const aiReply = response.text || "I couldn't generate a response for that.";

    conversation.messages[assistantIndex].content = aiReply;
    await conversation.save();

    res.json({
      success: true,
      reply: aiReply,
    });
  } catch (error) {
    console.error("Regenerate API Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to regenerate response",
    });
  }
});
// GET - All conversations
router.get("/", async (req, res) => {
  try {
    const conversations = await Conversation.find()
      .select("_id title updatedAt")
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      conversations,
    });
  } catch (error) {
    console.error("Fetch Conversations Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch conversations",
    });
  }
});

// GET - Single conversation
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation = await Conversation.findById(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    res.json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Fetch Conversation Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch conversation",
    });
  }
});
// DELETE - Conversation
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // Validate conversation ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    // Delete conversation
    const conversation = await Conversation.findByIdAndDelete(id);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    res.json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (error) {
    console.error("Delete Conversation Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete conversation",
    });
  }
});

module.exports = router;
