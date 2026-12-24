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

export const streamChatMessage = async (
  message,
  conversationId = null,
  { onMeta, onChunk, onDone, onTitle, signal } = {},
) => {
  const response = await fetch(`${API_URL}/api/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      conversationId,
    }),
    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Unable to send message");
  }

  if (!response.body) {
    throw new Error("Streaming is not supported in this browser");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");

    const events = buffer.split("\n\n");
    buffer = events.pop() || "";

    for (const rawEvent of events) {
      let eventName = "message";
      const dataLines = [];

      for (const line of rawEvent.split("\n")) {
        if (line.startsWith("event:")) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trim());
        }
      }

      if (dataLines.length === 0) continue;

      const payload = JSON.parse(dataLines.join("\n"));

      if (eventName === "meta") {
        onMeta?.(payload);
      } else if (eventName === "chunk") {
        onChunk?.(payload);
      } else if (eventName === "done") {
        onDone?.(payload);
      } else if (eventName === "title") {
        onTitle?.(payload);
      } else if (eventName === "error") {
        throw new Error(payload.message || "Streaming failed");
      }
    }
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
      title: data.title,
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

// Rename conversation
export const renameConversation = async (conversationId, title) => {
  try {
    const response = await fetch(`${API_URL}/api/chat/${conversationId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to rename conversation");
    }

    return data.conversation;
  } catch (error) {
    console.error("Rename Conversation Error:", error.message);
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
