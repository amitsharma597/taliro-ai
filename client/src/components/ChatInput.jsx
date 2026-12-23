import { useState, useRef, useEffect } from "react";
import { ArrowUp, LoaderCircle, Mic, MicOff, Square } from "lucide-react";

function ChatInput({ onSendMessage, loading, isStreaming, onStopGeneration }) {
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [language, setLanguage] = useState("en-IN");
  const [voiceError, setVoiceError] = useState("");

  const recognitionRef = useRef(null);
  const textareaRef = useRef(null);

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  const browserSupportsSpeech = Boolean(SpeechRecognition);
  const isBusy = loading || isStreaming;

  // Auto-expand textarea up to 140px
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`;
  }, [input]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!input.trim() || isBusy) return;

    if (listening) {
      recognitionRef.current?.stop();
    }

    onSendMessage(input.trim());
    setInput("");
    setInterimTranscript("");
    setVoiceError("");
  };

  const startListening = () => {
    if (!browserSupportsSpeech) {
      setVoiceError("Speech recognition is not supported in this browser.");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    try {
      setVoiceError("");
      setInterimTranscript("");

      const recognition = new SpeechRecognition();

      recognition.lang = language;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setListening(true);
        setVoiceError("");
      };

      recognition.onresult = (event) => {
        let finalText = "";
        let interimText = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;

          if (event.results[i].isFinal) {
            finalText += transcript;
          } else {
            interimText += transcript;
          }
        }

        if (finalText) {
          setInput((prev) => {
            const separator = prev && !prev.endsWith(" ") ? " " : "";
            return prev + separator + finalText;
          });
        }

        setInterimTranscript(interimText);
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition error:", event.error);

        if (event.error === "not-allowed") {
          setVoiceError("Please allow microphone access in your browser.");
        } else if (event.error === "no-speech") {
          setVoiceError("No speech detected. Please try again.");
        } else if (event.error === "network") {
          setVoiceError("Network error. Please check your connection.");
        } else if (event.error !== "aborted") {
          setVoiceError("Voice recognition failed. Please try again.");
        }
      };

      recognition.onend = () => {
        setListening(false);
        setInterimTranscript("");
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      console.error("Failed to start voice recognition:", error);
      setListening(false);
      setVoiceError("Unable to start microphone. Please try again.");
    }
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const showStatus = listening || interimTranscript || voiceError;

  return (
    <div className="input-area">
      {showStatus && (
        <div className="input-status">
          {listening && (
            <span className="voice-hint">
              <span className="recording-dot"></span>
              Listening...
            </span>
          )}
          {interimTranscript && (
            <p className="interim-transcript">{interimTranscript}</p>
          )}
          {voiceError && <p className="voice-error">{voiceError}</p>}
        </div>
      )}

      <form className="chat-form" onSubmit={handleSubmit}>
        <textarea
          ref={textareaRef}
          placeholder={
            listening ? "Listening to your voice..." : "Message Taliro..."
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          rows={1}
          disabled={isBusy}
        />

        <div className="input-controls">
          <select
            className="voice-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={listening || isBusy}
            aria-label="Voice recognition language"
          >
            <option value="en-IN">English</option>
            <option value="hi-IN">Hindi</option>
          </select>

          <button
            type="button"
            className={`voice-button ${listening ? "listening" : ""}`}
            onClick={startListening}
            disabled={isBusy || !browserSupportsSpeech}
            aria-label={listening ? "Stop recording" : "Start voice input"}
          >
            {listening ? <MicOff size={17} /> : <Mic size={17} />}
          </button>

          {isStreaming ? (
            <button
              type="button"
              className="send-button stop-button"
              onClick={onStopGeneration}
              aria-label="Stop generating"
            >
              <Square size={14} fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              className="send-button"
              disabled={!input.trim() || loading}
              aria-label="Send message"
            >
              {loading ? (
                <LoaderCircle size={17} className="spin" />
              ) : (
                <ArrowUp size={17} />
              )}
            </button>
          )}
        </div>
      </form>

      <p className="disclaimer">
        Taliro AI can make mistakes. Check important information.
      </p>
    </div>
  );
}

export default ChatInput;
