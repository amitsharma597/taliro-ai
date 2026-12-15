const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const getGemini = require("../config/gemini");
const Conversation = require("../models/Conversation");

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
      contents: message,
    });

    const aiReply = response.text;

    conversation.messages.push({
      role: "assistant",
      content: aiReply,
    });

    await conversation.save();

    res.json({
      success: true,
      reply: aiReply,
      conversationId: conversation._id,
    });
  } catch (error) {
    console.error("Chat API Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to generate AI response",
    });
  }
});

// POST - Regenerate AI response
router.post("/regenerate", async (req, res) => {
  try {
    const { conversationId, userMessage } = req.body;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const userMessageIndex = conversation.messages
      .map((msg) => msg.role)
      .lastIndexOf("user");

    if (userMessageIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "User message not found",
      });
    }

    const ai = await getGemini();

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: userMessage,
    });

    const aiReply = response.text;

    const assistantMessage = conversation.messages[userMessageIndex + 1];

    if (assistantMessage && assistantMessage.role === "assistant") {
      assistantMessage.content = aiReply;
    } else {
      conversation.messages.push({
        role: "assistant",
        content: aiReply,
      });
    }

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
