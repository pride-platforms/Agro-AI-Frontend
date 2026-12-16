import { useEffect, useRef } from "react";

const MAX_TEXTAREA_HEIGHT = 140;

// The message box, image picker and send button at the bottom of the chat.
function ChatComposer({ draft, onDraftChange, image, onPickImage, onRemoveImage, disabled, onSend }) {
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const canSend = !disabled && (draft.trim() !== "" || image !== null);

  // Grow the box as the person types, and shrink it again after sending.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [draft]);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onPickImage(file);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (canSend) onSend();
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) onSend();
    }
  }

  return (
    <>
      {image && (
        <div className="ai-image-preview">
          <img src={image} alt="Selected upload" />
          <span>Image ready to send</span>
          <button type="button" onClick={onRemoveImage}>
            Remove
          </button>
        </div>
      )}

      <div className="ai-composer">
        <form className="ai-composer-form" onSubmit={handleSubmit}>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleFileChange}
          />

          <button
            type="button"
            className="ai-attach-button"
            title="Upload image"
            aria-label="Upload image"
            onClick={() => fileInputRef.current?.click()}
          >
            +
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={draft}
            placeholder="Ask Agro AI anything..."
            disabled={disabled}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={handleKeyDown}
          />

          <button
            type="submit"
            className="ai-send-button"
            aria-label="Send message"
            disabled={!canSend}
          >
            ↑
          </button>
        </form>
      </div>
    </>
  );
}

export default ChatComposer;
