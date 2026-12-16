import { useCallback, useEffect, useState } from "react";

const CHARACTERS_PER_TICK = 3;
const TICK_MS = 18;
const IDLE = { id: null, fullText: "" };

// Reveals an AI reply a few characters at a time.
// Show `typingText` for the message whose id equals `typingId`.
export function useTypewriter() {
  const [typing, setTyping] = useState(IDLE);
  const [typingText, setTypingText] = useState("");

  useEffect(() => {
    if (!typing.id) return;

    let length = 0;

    const timer = setInterval(() => {
      length = Math.min(length + CHARACTERS_PER_TICK, typing.fullText.length);
      setTypingText(typing.fullText.substring(0, length));

      if (length >= typing.fullText.length) {
        clearInterval(timer);
        setTyping(IDLE);
      }
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [typing]);

  const startTyping = useCallback((id, fullText) => {
    setTypingText("");
    setTyping({ id, fullText });
  }, []);

  const stopTyping = useCallback(() => {
    setTyping(IDLE);
    setTypingText("");
  }, []);

  return { typingId: typing.id, typingText, startTyping, stopTyping };
}
