const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
const TOKEN_KEY = "taliro_token";

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage errors (e.g., restricted browser modes)
  }
};

export const clearToken = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors
  }
};

const createApiError = (message, status) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const getAuthHeaders = (extra = {}) => {
  const token = getToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const parseJsonSafe = async (response) => {
  try {
    return await response.json();
  } catch {
    return {};
  }
};

const handleProtectedError = (response, data, fallbackMessage) => {
  if (response.status === 401) {
    unauthorizedHandler?.();
    throw createApiError(
      data.message || "Session expired. Please log in again.",
      401,
    );
  }

  throw createApiError(data.message || fallbackMessage, response.status);
};

// --- Auth API ---

export const signupUser = async ({ name, email, password }) => {
  const response = await fetch(`${API_URL}/api/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(
      data.message || "Unable to create account",
      response.status,
    );
  }

  return data;
};

export const loginUser = async ({ email, password }) => {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    throw createApiError(data.message || "Unable to log in", response.status);
  }

  return data;
};

export const getCurrentUser = async () => {
  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: getAuthHeaders(),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    handleProtectedError(response, data, "Unable to verify session");
  }

  return data.user;
};

// --- Chat API ---

export const streamChatMessage = async (
  message,
  conversationId = null,
  { onMeta, onChunk, onDone, onTitle, signal } = {},
) => {
  const response = await fetch(`${API_URL}/api/chat/stream`, {
    method: "POST",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify({
      message,
      conversationId,
    }),
    signal,
  });

  if (!response.ok) {
    const data = await parseJsonSafe(response);
    handleProtectedError(response, data, "Unable to send message");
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

export const regenerateChatMessage = async (conversationId, messageId) => {
  const response = await fetch(`${API_URL}/api/chat/regenerate`, {
    method: "POST",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify({
      conversationId,
      messageId,
    }),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    handleProtectedError(response, data, "Unable to regenerate response");
  }

  return data.reply;
};

// Get all conversations
export const getConversations = async () => {
  const response = await fetch(`${API_URL}/api/chat`, {
    headers: getAuthHeaders(),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    handleProtectedError(response, data, "Unable to fetch conversations");
  }

  return data.conversations;
};

// Get single conversation
export const getConversation = async (conversationId) => {
  const response = await fetch(`${API_URL}/api/chat/${conversationId}`, {
    headers: getAuthHeaders(),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    handleProtectedError(response, data, "Unable to fetch conversation");
  }

  return data.conversation;
};

// Rename conversation
export const renameConversation = async (conversationId, title) => {
  const response = await fetch(`${API_URL}/api/chat/${conversationId}`, {
    method: "PATCH",
    headers: getAuthHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify({ title }),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    handleProtectedError(response, data, "Unable to rename conversation");
  }

  return data.conversation;
};

// Delete conversation
export const deleteConversation = async (conversationId) => {
  const response = await fetch(`${API_URL}/api/chat/${conversationId}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });

  const data = await parseJsonSafe(response);

  if (!response.ok) {
    handleProtectedError(response, data, "Unable to delete conversation");
  }

  return data;
};
