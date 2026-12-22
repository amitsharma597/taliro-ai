import { useState, useEffect, useCallback } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import Navbar from "./components/Navbar";
import {
  checkServerHealth,
  sendChatMessage,
  regenerateChatMessage,
  getConversations,
  getConversation,
  deleteConversation,
} from "./services/api";
import "./index.css";

function App() {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);

  // Fetch all conversations
  const fetchConversations = useCallback(async () => {
    try {
      const data = await getConversations();
      setConversations(data);
    } catch (error) {
      console.error("Failed to fetch conversations:", error.message);
    }
  }, []);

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
  }, [fetchConversations]);

  // Start new chat
  const handleNewChat = () => {
    setMessages([]);
    setConversationId(null);
    setSidebarOpen(true);
  };

  // Select existing conversation
  const handleSelectConversation = async (id) => {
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

      setSidebarOpen(false);
    } catch (error) {
      console.error("Failed to load conversation:", error.message);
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

  // Send new message
  const handleSendMessage = async (text) => {
    if (!text.trim() || loading) return;

    const tempUserId = Date.now();
    const userMessage = {
      id: tempUserId,
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const data = await sendChatMessage(text, conversationId);

      if (!conversationId) {
        setConversationId(data.conversationId);
      }

      const assistantMessage = {
        id: data.assistantMessageId,
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [
        ...prev.map((msg) =>
          msg.id === tempUserId ? { ...msg, id: data.userMessageId } : msg,
        ),
        assistantMessage,
      ]);

      await fetchConversations();
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
        timestamp: new Date().toISOString(),
        isError: true,
      };

      setMessages((prev) => [...prev, errorMessage]);
      console.error("Failed to send message:", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Regenerate AI response
  const handleRegenerate = async (messageId) => {
    if (loading || !conversationId) return;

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
          onDeleteConversation={handleDeleteConversation}
        />

        <ChatWindow
          messages={messages}
          onSendMessage={handleSendMessage}
          onRegenerate={handleRegenerate}
          loading={loading}
        />
      </div>
    </div>
  );
}

export default App;
