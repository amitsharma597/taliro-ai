const mongoose = require("mongoose");

// Message Schema
const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ["user", "assistant"],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

// Conversation Schema
const conversationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: "New Conversation",
    },
    messages: [messageSchema],
  },
  {
    timestamps: true,
  },
);

const Conversation = mongoose.model("Conversation", conversationSchema);

module.exports = Conversation;
