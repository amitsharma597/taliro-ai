import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import { checkServerHealth, sendChatMessage } from "./services/api";
import "./index.css";

function App() {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const connectBackend = async () => {
      try {
        const data = await checkServerHealth();
        console.log(data.message);
      } catch (error) {
        console.log(error);
      }
    };

    connectBackend();
  }, []);

  const handleNewChat = () => {
    setMessages([]);
    setConversationId(null);
    setSidebarOpen(true);
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const handleSendMessage = async (text) => {
    if (!text.trim() || loading) return;

    const userMessage = {
      id: Date.now(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setLoading(true);

    try {
      const data = await sendChatMessage(text, conversationId);

      // Store conversation ID returned by backend
      if (!conversationId) {
        setConversationId(data.conversationId);
      }

      const assistantMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: data.reply,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      const errorMessage = {
        id: Date.now() + 1,
        role: "assistant",
        content: "Sorry, something went wrong. Please try again.",
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, errorMessage]);
      console.error("Failed to send message:", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = async (messageId) => {
    if (loading) return;

    const assistantIndex = messages.findIndex(
      (message) => message.id === messageId,
    );

    if (assistantIndex === -1) return;

    const previousUserMessage = [...messages]
      .slice(0, assistantIndex)
      .reverse()
      .find((message) => message.role === "user");

    if (!previousUserMessage || !conversationId) return;

    setLoading(true);

    try {
      const data = await sendChatMessage(
        previousUserMessage.content,
        conversationId,
      );

      setMessages((prev) =>
        prev.map((message) =>
          message.id === messageId
            ? { ...message, content: data.reply }
            : message,
        ),
      );
    } catch (error) {
      console.error("Failed to regenerate response:", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <Sidebar
        isOpen={sidebarOpen}
        onNewChat={handleNewChat}
        onClose={() => setSidebarOpen(false)}
      />

      <ChatWindow
        messages={messages}
        onSendMessage={handleSendMessage}
        onRegenerate={handleRegenerate}
        toggleSidebar={toggleSidebar}
        loading={loading}
      />
    </div>
  );
}

export default App;
