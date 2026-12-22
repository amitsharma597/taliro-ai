import { useEffect, useRef, useState } from "react";
import { Sparkles, ArrowDown } from "lucide-react";
import ChatInput from "./ChatInput";
import Message from "./Message";

function ChatWindow({ messages, onSendMessage, onRegenerate, loading }) {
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
      <div className="chat-viewport">
        <section className="chat-content" onScroll={handleScroll}>
          {messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-pill">
                <span className="welcome-pill-dot" aria-hidden="true" />
                <span>Taliro AI • Instant Intelligence</span>
              </div>

              <div className="welcome-orb-stage" aria-hidden="true">
                <div className="welcome-orb-glow" />
                <div className="welcome-orb-ring welcome-orb-ring-outer" />
                <div className="welcome-orb-ring welcome-orb-ring-inner" />
                <div className="welcome-icon">
                  <Sparkles size={28} />
                </div>
              </div>

              <h1>
                Smart Help,
                <br />
                Instantly for <span>You.</span>
              </h1>

              <p className="welcome-tagline">
                Explore ideas, solve problems, and get clear answers in seconds
                <span> — smart, fast, and built to think with you.</span>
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
                    <Sparkles size={16} />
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
          >
            <ArrowDown size={17} />
          </button>
        )}
      </div>

      <ChatInput onSendMessage={onSendMessage} loading={loading} />
    </main>
  );
}

export default ChatWindow;
