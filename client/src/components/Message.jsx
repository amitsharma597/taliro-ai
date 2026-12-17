import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Copy, Check, RotateCw } from "lucide-react";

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

  const handleCopyResponse = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy response:", error);
    }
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
