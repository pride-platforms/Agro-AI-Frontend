import { useState } from "react";

const COPIED_MESSAGE_MS = 1500;

function CopyIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" />
    </svg>
  );
}

// Copy and share buttons that appear beside an AI answer.
function MessageActions({ text }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_MESSAGE_MS);
    } catch (error) {
      console.error("Copy error:", error);
      alert("Could not copy this response.");
    }
  }

  async function handleShare() {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Agro AI", text });
      } else {
        await navigator.clipboard.writeText(text);
        alert("Sharing is unavailable. Response copied instead.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Share error:", error);
      }
    }
  }

  return (
    <div className="ai-actions">
      <button
        type="button"
        className="ai-action-button"
        title="Copy response"
        aria-label="Copy response"
        onClick={handleCopy}
      >
        {copied ? "✓" : <CopyIcon />}
      </button>

      <button
        type="button"
        className="ai-action-button"
        title="Share response"
        aria-label="Share response"
        onClick={handleShare}
      >
        <ShareIcon />
      </button>
    </div>
  );
}

function MessageRow({ message, visibleText }) {
  const isUser = message.role === "user";

  return (
    <div className={`ai-message-row ${isUser ? "user" : "assistant"}`}>
      <div className={`ai-bubble ${isUser ? "user" : "assistant"} ${message.error ? "error" : ""}`}>
        {message.image && (
          <img className="ai-bubble-image" src={message.image} alt="Uploaded farming" />
        )}
        {visibleText}
      </div>

      {!isUser && !message.error && <MessageActions text={message.text} />}
    </div>
  );
}

function ChatMessages({ messages, waiting, typingId, typingText, containerRef }) {
  const isEmpty = messages.length === 0 && !waiting;

  return (
    <div ref={containerRef} className="ai-messages">
      {isEmpty && (
        <div className="ai-empty">
          <div className="ai-empty-icon">🌱</div>
          <h2>How can I help your farm today?</h2>
          <p>Ask about crops, soil, pests, irrigation or the weather. You can also attach a photo.</p>
        </div>
      )}

      {!isEmpty && (
        <div className="ai-messages-inner">
          {messages.map((message) => (
            <MessageRow
              key={message.id}
              message={message}
              visibleText={message.id === typingId ? typingText : message.text}
            />
          ))}

          {waiting && (
            <div className="ai-message-row assistant">
              <div className="ai-bubble assistant waiting">Agro AI is preparing your answer...</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default ChatMessages;
