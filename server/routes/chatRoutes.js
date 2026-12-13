const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const getGemini = require("../config/gemini");
const Conversation = require("../models/Conversation");

router.post("/", async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    // Validate message
    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    let conversation;

    // Find existing conversation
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
      // Create new conversation
      conversation = new Conversation({
        title: message.trim().slice(0, 40),
        messages: [],
      });
    }

    // Save user message
    conversation.messages.push({
      role: "user",
      content: message.trim(),
    });

    // Generate Gemini response
    const ai = await getGemini();

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: message,
    });

    const aiReply = response.text;

    // Save assistant response
    conversation.messages.push({
      role: "assistant",
      content: aiReply,
    });

    // Save conversation in MongoDB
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

module.exports = router;
