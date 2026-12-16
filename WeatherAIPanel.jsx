import { useEffect, useRef, useState } from "react";

// The slide-up chat panel where Agro AI explains the weather.
function WeatherAIPanel({
  locationName,
  analysis,
  analysisLoading,
  analysisError,
  onRetryAnalysis,
  chat,
  chatLoading,
  chatError,
  onSend,
  onClose,
}) {
  const [draft, setDraft] = useState("");
  const endRef = useRef(null);

  // Keep the newest message in view.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat, analysis, analysisLoading, chatLoading]);

  function handleSubmit(event) {
    event.preventDefault();

    const text = draft.trim();
    if (!text || chatLoading) return;

    setDraft("");
    onSend(text);
  }

  return (
    <div className="weather-ai-panel">
      <div className="weather-ai-header">
        <div>
          <div className="weather-ai-title">Agro AI</div>
          <div className="weather-ai-subtitle">Weather intelligence · {locationName}</div>
        </div>

        <button type="button" aria-label="Close Agro AI panel" onClick={onClose}>
          ×
        </button>
      </div>

      <div className="weather-ai-messages">
        <div className="weather-ai-note">
          Agro AI automatically analyses the weather data for this location.
        </div>

        {analysisLoading && !analysis && (
          <div className="weather-ai-bubble assistant">
            Agro AI is analysing the current weather and forecast...
          </div>
        )}

        {analysis && (
          <div className="weather-ai-bubble assistant">
            <div className="weather-ai-bubble-title">Weather analysis</div>
            {analysis.reply}
          </div>
        )}

        {analysisError && (
          <div className="weather-ai-error">
            {analysisError}{" "}
            <button type="button" onClick={onRetryAnalysis}>
              Try again
            </button>
          </div>
        )}

        {chat.map((item, index) => (
          <div
            key={index}
            className={`weather-ai-bubble ${item.role === "user" ? "user" : "assistant"}`}
          >
            {item.text}
          </div>
        ))}

        {chatLoading && (
          <div className="weather-ai-bubble assistant">Agro AI is preparing an answer...</div>
        )}

        {chatError && <div className="weather-ai-error">{chatError}</div>}

        <div ref={endRef} />
      </div>

      <form className="weather-ai-input" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Ask about these weather conditions..."
          value={draft}
          disabled={chatLoading}
          onChange={(event) => setDraft(event.target.value)}
        />

        <button type="submit" aria-label="Send message" disabled={chatLoading || !draft.trim()}>
          ➤
        </button>
      </form>
    </div>
  );
}

export default WeatherAIPanel;
