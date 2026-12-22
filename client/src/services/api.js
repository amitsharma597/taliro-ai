const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const checkServerHealth = async () => {
  try {
    const response = await fetch(`${API_URL}/api/health`);

    if (!response.ok) {
      throw new Error("Server health check failed");
    }

    return await response.json();
  } catch (error) {
    console.error("Health Check Error:", error.message);
    throw error;
  }
};

export const sendChatMessage = async (message, conversationId = null) => {
  try {
    const response = await fetch(`${API_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        conversationId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to send message");
    }

    return {
      reply: data.reply,
      conversationId: data.conversationId,
      userMessageId: data.userMessageId,
      assistantMessageId: data.assistantMessageId,
    };
  } catch (error) {
    console.error("Chat API Error:", error.message);
    throw error;
  }
};

export const regenerateChatMessage = async (conversationId, messageId) => {
  try {
    const response = await fetch(`${API_URL}/api/chat/regenerate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        conversationId,
        messageId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to regenerate response");
    }

    return data.reply;
  } catch (error) {
    console.error("Regenerate API Error:", error.message);
    throw error;
  }
};
// Get all conversations
export const getConversations = async () => {
  try {
    const response = await fetch(`${API_URL}/api/chat`);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to fetch conversations");
    }

    return data.conversations;
  } catch (error) {
    console.error("Fetch Conversations Error:", error.message);
    throw error;
  }
};

// Get single conversation
export const getConversation = async (conversationId) => {
  try {
    const response = await fetch(`${API_URL}/api/chat/${conversationId}`);

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to fetch conversation");
    }

    return data.conversation;
  } catch (error) {
    console.error("Fetch Conversation Error:", error.message);
    throw error;
  }
};
// Delete conversation
export const deleteConversation = async (conversationId) => {
  try {
    const response = await fetch(`${API_URL}/api/chat/${conversationId}`, {
      method: "DELETE",
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to delete conversation");
    }

    return data;
  } catch (error) {
    console.error("Delete Conversation Error:", error.message);
    throw error;
  }
};
