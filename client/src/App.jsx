import { useState, useEffect, useCallback, useRef } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import Navbar from "./components/Navbar";
import {
  checkServerHealth,
  streamChatMessage,
  regenerateChatMessage,
  getConversations,
  getConversation,
  renameConversation,
  deleteConversation,
} from "./services/api";
import "./index.css";

function App() {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  const abortControllerRef = useRef(null);

  // Fetch all conversations
  const fetchConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch (error) {
      console.error("Failed to fetch conversations:", error.message);
    }
  }, []);

  // Cancel stream when switching away or clearing chat
  const cancelActiveStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    setIsStreaming(false);
  }, []);

  // Stop button handler (keeps ref so catch/finally marks the message stopped)
  const handleStopGeneration = () => {
    abortControllerRef.current?.abort();
  };

  // Connect backend and fetch history
  useEffect(() => {
    const connectBackend = async () => {
      try {
        const data = await checkServerHealth();
        console.log(data.message);

        await fetchConversations();
      } catch (error) {
        console.log(error);
      }
    };

    connectBackend();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchConversations]);

  // Start new chat
  const handleNewChat = () => {
    cancelActiveStream();
    setMessages([]);
    setConversationId(null);
    setSidebarOpen(true);
  };

  // Select existing conversation
  const handleSelectConversation = async (id) => {
    cancelActiveStream();

    try {
      const conversation = await getConversation(id);

      setConversationId(conversation._id);

      setMessages(
        conversation.messages.map((message) => ({
          id: message._id,
          role: message.role,
          content: message.content,
          timestamp: message.timestamp,
        })),
      );

      setSidebarOpen(true);
    } catch (error) {
      console.error("Failed to load conversation:", error.message);
    }
  };

  // Rename conversation
  const handleRenameConversation = async (id, newTitle) => {
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) return false;

    try {
      const updated = await renameConversation(id, trimmedTitle);

      setConversations((prev) =>
        prev.map((conversation) =>
          conversation._id === id
            ? { ...conversation, title: updated.title }
            : conversation,
        ),
      );

      return true;
    } catch (error) {
      console.error("Failed to rename conversation:", error.message);
      return false;
    }
  };

  // Delete conversation
  const handleDeleteConversation = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this conversation?",
    );

    if (!confirmed) return;

    try {
      await deleteConversation(id);

      setConversations((prev) =>
        prev.filter((conversation) => conversation._id !== id),
      );

      if (conversationId === id) {
        cancelActiveStream();
        setMessages([]);
        setConversationId(null);
      }
    } catch (error) {
      console.error("Failed to delete conversation:", error.message);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  // Send new message (streaming)
  const handleSendMessage = async (text) => {
    if (!text.trim() || loading || isStreaming) return;

    const tempUserId = Date.now();
    const tempAssistantId = tempUserId + 1;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let hasStartedStreaming = false;

    const userMessage = {
      id: tempUserId,
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);
    setIsStreaming(true);

    try {
      await streamChatMessage(text, conversationId, {
        signal: controller.signal,
        onMeta: ({ conversationId: newConversationId, userMessageId }) => {
          if (
            controller.signal.aborted ||
            abortControllerRef.current !== controller
          ) {
            return;
          }

          if (!conversationId) {
            setConversationId(newConversationId);
          }

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempUserId ? { ...msg, id: userMessageId } : msg,
            ),
          );
        },
        onChunk: ({ text: chunkText }) => {
          if (
            controller.signal.aborted ||
            abortControllerRef.current !== controller
          ) {
            return;
          }

          if (!hasStartedStreaming) {
            hasStartedStreaming = true;
            setLoading(false);

            setMessages((prev) => [
              ...prev,
              {
                id: tempAssistantId,
                role: "assistant",
                content: chunkText,
                timestamp: new Date().toISOString(),
                isStreaming: true,
              },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === tempAssistantId
                  ? { ...msg, content: msg.content + chunkText }
                  : msg,
              ),
            );
          }
        },
        onDone: ({ assistantMessageId }) => {
          if (
            controller.signal.aborted ||
            abortControllerRef.current !== controller
          ) {
            return;
          }

          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAssistantId
                ? { ...msg, id: assistantMessageId, isStreaming: false }
                : msg,
            ),
          );
        },
        onTitle: ({ conversationId: titledId, title }) => {
          if (
            controller.signal.aborted ||
            abortControllerRef.current !== controller
          ) {
            return;
          }

          setConversations((prev) =>
            prev.map((conversation) =>
              conversation._id === titledId
                ? { ...conversation, title }
                : conversation,
            ),
          );
        },
      });

      await fetchConversations();
    } catch (error) {
      const isCurrentStream = abortControllerRef.current === controller;

      if (error.name === "AbortError") {
        if (isCurrentStream && hasStartedStreaming) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAssistantId
                ? { ...msg, isStreaming: false, isStopped: true }
                : msg,
            ),
          );
        }

        await fetchConversations();
      } else if (isCurrentStream) {
        console.error("Failed to send message:", error.message);

        if (!hasStartedStreaming) {
          setMessages((prev) => [
            ...prev,
            {
              id: tempAssistantId,
              role: "assistant",
              content:
                error.message && error.message !== "Failed to fetch"
                  ? error.message
                  : "Sorry, something went wrong. Please try again.",
              timestamp: new Date().toISOString(),
              isError: true,
            },
          ]);
        } else {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAssistantId
                ? {
                    ...msg,
                    content: msg.content + "\n\n*(Response interrupted.)*",
                    isStreaming: false,
                    isStopped: true,
                  }
                : msg,
            ),
          );
        }

        await fetchConversations();
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
        setLoading(false);
        setIsStreaming(false);
      }
    }
  };

  // Regenerate AI response
  const handleRegenerate = async (messageId) => {
    if (loading || isStreaming || !conversationId) return;

    setLoading(true);

    try {
      const reply = await regenerateChatMessage(conversationId, messageId);

      setMessages((prev) =>
        prev.map((message) =>
          message.id === messageId ? { ...message, content: reply } : message,
        ),
      );

      await fetchConversations();
    } catch (error) {
      console.error("Failed to regenerate response:", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <Navbar toggleSidebar={toggleSidebar} />

      <div className="app-body">
        <Sidebar
          isOpen={sidebarOpen}
          onNewChat={handleNewChat}
          conversations={conversations}
          activeConversationId={conversationId}
          onSelectConversation={handleSelectConversation}
          onRenameConversation={handleRenameConversation}
          onDeleteConversation={handleDeleteConversation}
        />

        <ChatWindow
          messages={messages}
          conversationId={conversationId}
          onSendMessage={handleSendMessage}
          onRegenerate={handleRegenerate}
          loading={loading}
          isStreaming={isStreaming}
          onStopGeneration={handleStopGeneration}
        />
      </div>
    </div>
  );
}

export default App;
