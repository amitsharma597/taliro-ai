import { useEffect, useRef, useState } from "react";
import { Sparkles, Menu, ArrowDown } from "lucide-react";
import ChatInput from "./ChatInput";
import Message from "./Message";

function ChatWindow({
  messages,
  onSendMessage,
  onRegenerate,
  toggleSidebar,
  loading,
}) {
  const bottomRef = useRef(null);
  const [showScrollButton, setShowScrollButton] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleScroll = (event) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;

    setShowScrollButton(scrollHeight - scrollTop - clientHeight > 150);
  };

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <main className="chat-window">
      <header className="chat-header">
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            className="icon-button"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
          >
            <Menu size={19} />
          </button>

          <h3>New Conversation</h3>
        </div>

        <span className="model-badge">AI Assistant</span>
      </header>

      <section className="chat-content" onScroll={handleScroll}>
        {messages.length === 0 ? (
          <div className="welcome-screen">
            <div className="welcome-icon">
              <Sparkles size={27} />
            </div>

            <h1>
              What can I help you <span>with?</span>
            </h1>

            <p>
              Welcome to Taliro. Your space to think, explore,
              <br />
              and turn ideas into reality.
            </p>
          </div>
        ) : (
          <div className="messages">
            {messages.map((message) => (
              <Message
                key={message.id}
                message={message}
                onRegenerate={onRegenerate}
                loading={loading}
              />
            ))}

            {loading && (
              <div className="typing-indicator">
                <div className="typing-avatar">
                  <Sparkles size={17} />
                </div>

                <div className="typing-card">
                  <div className="typing-info">
                    <span className="typing-title">Taliro</span>
                    <span className="typing-status">Generating response</span>
                  </div>

                  <div className="typing-dots">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef}></div>
          </div>
        )}
      </section>

      {showScrollButton && messages.length > 0 && (
        <button
          className="scroll-bottom-button"
          onClick={scrollToBottom}
          aria-label="Scroll to bottom"
          title="Scroll to bottom"
        >
          <ArrowDown size={19} />
        </button>
      )}

      <ChatInput onSendMessage={onSendMessage} loading={loading} />
    </main>
  );
}

export default ChatWindow;
