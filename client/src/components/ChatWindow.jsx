import { useEffect, useRef, useState } from "react";
import { Sparkles, ArrowDown, ArrowUpRight } from "lucide-react";
import ChatInput from "./ChatInput";
import Message from "./Message";

const STICK_THRESHOLD = 100;

const ARTIFACT_CARDS = [
  {
    id: "code",
    accent: "violet",
    title: "Code & Architecture",
    description: "Refactor logic, trace bugs, and design clean systems.",
    action: "Review code",
    prompt:
      "Help me review and refactor a component for cleaner architecture and better performance.",
  },
  {
    id: "synthesis",
    accent: "orchid",
    title: "Deep Synthesis",
    description: "Turn dense ideas and docs into crystal-clear takeaways.",
    action: "Explore concept",
    prompt:
      "Break down a complex technical topic from first principles with clear examples.",
  },
  {
    id: "strategy",
    accent: "indigo",
    title: "Writing & Strategy",
    description: "Shape rough notes into sharp prose and bold plans.",
    action: "Draft & plan",
    prompt:
      "Turn my rough notes into persuasive, executive-ready writing with clear next steps.",
  },
];

const QUICK_SPARKS = [
  {
    label: "Optimize a slow SQL query",
    prompt:
      "Help me analyze and optimize a slow SQL query with better indexing.",
  },
  {
    label: "Brainstorm 5 bold UX wins",
    prompt:
      "Give me 5 high-impact UX improvements to make an AI web app feel unforgettable.",
  },
  {
    label: "Rewrite an email crisply",
    prompt:
      "Rewrite a rough email draft so it sounds confident, concise, and natural.",
  },
  {
    label: "Explain how transformers work",
    prompt:
      "Explain how transformer attention works using an intuitive real-world analogy.",
  },
];

function applyScrollToBottom(scroller, lastScrollTopRef, behavior = "instant") {
  if (!scroller) return;

  if (behavior === "smooth") {
    scroller.scrollTo({
      top: scroller.scrollHeight,
      behavior: "smooth",
    });
  } else {
    scroller.scrollTop = scroller.scrollHeight;
  }

  lastScrollTopRef.current = scroller.scrollTop;
}

function ChatWindow({
  messages,
  conversationId,
  onSendMessage,
  onRegenerate,
  loading,
  isStreaming,
  onStopGeneration,
}) {
  const scrollContainerRef = useRef(null);
  const windowRef = useRef(null);
  const shouldStickRef = useRef(true);
  const lastScrollTopRef = useRef(0);
  const prevConversationIdRef = useRef(conversationId);
  const prevLengthRef = useRef(0);
  const [showScrollButton, setShowScrollButton] = useState(false);

  const isEmpty = messages.length === 0;
  const isBusy = loading || isStreaming;

  useEffect(() => {
    if (messages.length === 0) {
      prevConversationIdRef.current = conversationId;
      prevLengthRef.current = 0;
      shouldStickRef.current = true;
      return;
    }

    const isLoadedFromEmpty =
      prevLengthRef.current === 0 && conversationId !== null;
    const isSwitchedSavedChat =
      prevConversationIdRef.current !== null &&
      conversationId !== null &&
      conversationId !== prevConversationIdRef.current;
    const isDifferentChat = isLoadedFromEmpty || isSwitchedSavedChat;

    const lastMessage = messages[messages.length - 1];
    const isNewUserMessage =
      messages.length > prevLengthRef.current && lastMessage?.role === "user";

    prevConversationIdRef.current = conversationId;
    prevLengthRef.current = messages.length;

    const scroller = scrollContainerRef.current;

    if (isDifferentChat) {
      shouldStickRef.current = true;
      applyScrollToBottom(scroller, lastScrollTopRef, "instant");
      requestAnimationFrame(() => {
        const el = scrollContainerRef.current;
        if (!el) return;
        const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
        setShowScrollButton(dist > 150);
      });
    } else if (isNewUserMessage) {
      shouldStickRef.current = true;
      applyScrollToBottom(scroller, lastScrollTopRef, "smooth");
    } else if (shouldStickRef.current) {
      applyScrollToBottom(scroller, lastScrollTopRef, "instant");
    }
  }, [messages, loading, conversationId]);

  const handleScroll = (event) => {
    const scroller = event.currentTarget;
    const { scrollTop, scrollHeight, clientHeight } = scroller;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

    if (distanceFromBottom <= STICK_THRESHOLD) {
      shouldStickRef.current = true;
    } else if (scrollTop < lastScrollTopRef.current) {
      // Unstick only when scrolling upward so fast chunks don't falsely unstick
      shouldStickRef.current = false;
    }

    lastScrollTopRef.current = scrollTop;
    setShowScrollButton(distanceFromBottom > 150);
  };

  const handlePointerMove = (event) => {
    const el = windowRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--mx", `${x.toFixed(2)}%`);
    el.style.setProperty("--my", `${y.toFixed(2)}%`);
  };

  const handleJumpToBottom = () => {
    shouldStickRef.current = true;
    setShowScrollButton(false);
    applyScrollToBottom(scrollContainerRef.current, lastScrollTopRef, "smooth");
  };

  return (
    <main
      ref={windowRef}
      className="chat-window"
      onPointerMove={isEmpty ? handlePointerMove : undefined}
    >
      {isEmpty && <div className="luxe-spotlight" aria-hidden="true" />}

      <div className="chat-viewport">
        <section
          ref={scrollContainerRef}
          className={`chat-content ${isEmpty ? "chat-content-empty" : ""}`}
          onScroll={handleScroll}
        >
          {isEmpty ? (
            <div className="luxe-stage">
              <div className="luxe-badge">
                <div className="luxe-wave" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <span>Taliro AI</span>
              </div>

              <h1 className="luxe-title">
                Intelligence, shaped around
                <br />
                <span>your next big move.</span>
              </h1>

              <p className="luxe-subtitle">
                Start with a workflow below, or ask anything in the command bar.
              </p>

              <div className="luxe-grid">
                {ARTIFACT_CARDS.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    className={`luxe-card luxe-card-${card.accent}`}
                    onClick={() => onSendMessage(card.prompt)}
                    disabled={isBusy}
                  >
                    <div className="luxe-card-visual" aria-hidden="true">
                      {card.id === "code" && (
                        <div className="mini-terminal">
                          <div className="mini-dots">
                            <span />
                            <span />
                            <span />
                          </div>
                          <code>
                            <span className="tok-k">await</span>{" "}
                            <span className="tok-fn">taliro.think</span>()
                          </code>
                        </div>
                      )}

                      {card.id === "synthesis" && (
                        <div className="mini-spectrum">
                          <span />
                          <span />
                          <span />
                          <span />
                          <span />
                          <span />
                          <span />
                        </div>
                      )}

                      {card.id === "strategy" && (
                        <div className="mini-constellation">
                          <svg viewBox="0 0 120 34" fill="none">
                            <path
                              d="M14 24 L48 10 L82 22 L108 9"
                              stroke="currentColor"
                              strokeOpacity="0.4"
                              strokeWidth="1.2"
                            />
                            <circle cx="14" cy="24" r="3" fill="currentColor" />
                            <circle cx="48" cy="10" r="3.5" fill="#f5d0fe" />
                            <circle cx="82" cy="22" r="3" fill="currentColor" />
                            <circle cx="108" cy="9" r="3.5" fill="#c084fc" />
                          </svg>
                        </div>
                      )}
                    </div>

                    <div className="luxe-card-body">
                      <h3>{card.title}</h3>
                      <p>{card.description}</p>
                    </div>

                    <div className="luxe-card-footer">
                      <span>{card.action}</span>
                      <ArrowUpRight size={14} className="luxe-card-arrow" />
                    </div>
                  </button>
                ))}
              </div>

              <div className="luxe-sparks">
                {QUICK_SPARKS.map((spark) => (
                  <button
                    key={spark.label}
                    type="button"
                    className="luxe-spark-pill"
                    onClick={() => onSendMessage(spark.prompt)}
                    disabled={isBusy}
                  >
                    <Sparkles size={12} className="luxe-spark-icon" />
                    <span>{spark.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message) => (
                <Message
                  key={message.id}
                  message={message}
                  onRegenerate={onRegenerate}
                  loading={isBusy}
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
            </div>
          )}
        </section>

        {showScrollButton && !isEmpty && (
          <button
            className="scroll-bottom-button"
            onClick={handleJumpToBottom}
            aria-label="Scroll to bottom"
          >
            <ArrowDown size={17} />
          </button>
        )}
      </div>

      <ChatInput
        onSendMessage={onSendMessage}
        loading={loading}
        isStreaming={isStreaming}
        onStopGeneration={onStopGeneration}
      />
    </main>
  );
}

export default ChatWindow;
