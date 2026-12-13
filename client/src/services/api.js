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
    };
  } catch (error) {
    console.error("Chat API Error:", error.message);
    throw error;
  }
};
