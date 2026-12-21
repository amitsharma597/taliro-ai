import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy, Check, RotateCw, Volume2, Square } from "lucide-react";

function CodeBlock({ className, children, ...props }) {
  const [copied, setCopied] = useState(false);

  const match = /language-(\w+)/.exec(className || "");
  const language = match ? match[1] : "code";
  const code = String(children).replace(/\n$/, "");
  const isBlock = Boolean(match) || code.includes("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy code:", error);
    }
  };

  if (!isBlock) {
    return (
      <code className={className} {...props}>
        {children}
      </code>
    );
  }

  return (
    <div className="code-block">
      <div className="code-header">
        <span>{language}</span>

        <button onClick={handleCopy} className="copy-button">
          {copied ? <Check size={15} /> : <Copy size={15} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <SyntaxHighlighter
        language={match ? match[1] : "text"}
        style={vscDarkPlus}
        PreTag="div"
        customStyle={{
          margin: 0,
          padding: "16px",
          background: "transparent",
          fontSize: "13px",
          lineHeight: "1.6",
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

function Message({ message, onRegenerate, loading }) {
  const isUser = message.role === "user";

  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handleCopyResponse = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy response:", error);
    }
  };

  // Text to Speech
  const handleSpeak = () => {
    if (!("speechSynthesis" in window)) {
      alert("Your browser does not support text-to-speech.");
      return;
    }

    // Stop current speech
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    // Cancel any previously playing message
    window.speechSynthesis.cancel();

    // Remove basic Markdown formatting
    const plainText = message.content
      .replace(/```[\s\S]*?```/g, "Code block omitted.")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/!\[.*?\]\(.*?\)/g, "")
      .replace(/\[([^\]]+)\]\(.*?\)/g, "$1")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/(\*\*|__)(.*?)\1/g, "$2")
      .replace(/(\*|_)(.*?)\1/g, "$2")
      .replace(/^\s*[-*+]\s+/gm, "")
      .replace(/^\s*>\s?/gm, "")
      .replace(/\n{2,}/g, ". ");

    const utterance = new SpeechSynthesisUtterance(plainText);

    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
      setIsSpeaking(true);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = (event) => {
      console.error("Speech error:", event.error);
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const formattedTime = message.timestamp
    ? new Date(message.timestamp).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <div className={`message ${isUser ? "message-user" : "message-assistant"}`}>
      <div
        className={`message-avatar ${
          isUser ? "avatar-user" : "avatar-assistant"
        }`}
      >
        {isUser ? "A" : "T"}
      </div>

      <div className="message-body">
        <h4>{isUser ? "You" : "Taliro"}</h4>

        <div className="message-bubble">
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                pre: ({ children }) => <>{children}</>,
                code: CodeBlock,
              }}
            >
              {message.content}
            </ReactMarkdown>
          )}
        </div>

        {!isUser && (
          <div className="response-actions">
            <button
              className="response-copy-button"
              onClick={handleCopyResponse}
              aria-label="Copy AI response"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy response"}
            </button>

            <button
              className="response-copy-button"
              onClick={handleSpeak}
              aria-label={isSpeaking ? "Stop speech" : "Listen to response"}
            >
              {isSpeaking ? <Square size={14} /> : <Volume2 size={14} />}
              {isSpeaking ? "Stop" : "Listen"}
            </button>

            <button
              className="response-copy-button"
              onClick={() => onRegenerate(message.id)}
              disabled={loading}
              aria-label="Regenerate response"
            >
              <RotateCw size={14} />
              Regenerate
            </button>

            <span className="message-time">{formattedTime}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default Message;
