import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import BottomNav from "./BottomNav";
import ChatComposer from "./ChatComposer";
import ChatSidebar from "./ChatSidebar";
import { askAgroAI } from "./api";
import {
  appendExchange,
  createChatWithReply,
  fetchChatList,
  fetchChatMessages,
} from "./chatStorage";
import { compressImage } from "./imageUtils";
import { addWeatherToMessage } from "./liveWeatherContext";
import { loadJSON, saveJSON } from "./storage";
import { useTypewriter } from "./useTypewriter";
import "./AI.css";

const MOBILE_BREAKPOINT = 768;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const HISTORY_MESSAGE_LIMIT = 8;
const HISTORY_CHARACTER_LIMIT = 1200;
const MAX_MESSAGE_LENGTH = 3900; // the server rejects messages over 4000
const IMAGE_ONLY_MESSAGE = "Please look at this image and tell me what you see.";

const LAST_CHAT_KEY = "agro_ai_last_chat_v1";
const DRAFT_KEY = "agro_ai_draft_v1";

const QUICK_STARTS = [
  { icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-bot-plus preview-icon"><path d="M12 8V4H8"/><path d="M15 13v2"/><path d="M19 16v6"/><path d="M2 14h2"/><path d="M20 12v-2a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h6"/><path d="M22 19h-6"/><path d="M9 13v2"/></svg>, label: "New Chat" },
  { icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-plant-pot preview-icon"><path d="M14 8.536V6a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V4a4 4 0 0 1-4 4 4 4 0 0 0-4 4 5 5 0 0 1-8-4 5 5 0 0 1 8 4c0 2 1 3 1 5"/><path d="m18 17-1.085 3.58A2 2 0 0 1 15 22H9.002a2 2 0 0 1-1.913-1.418L6 17"/><path d="M5 17h14"/></svg>, label: "Crop Advice", prompt: "Give me advice on managing my crops." },
  { icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun preview-icon"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>, label: "Weather Tips", prompt: "Give me advice on using weather forecasts for farming." },
  { icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-droplets preview-icon"><path d="M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05"/><path d="M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97"/></svg>, label: "Irrigation", prompt: "Help me plan irrigation for my crops." },
];

const STARTER_PROMPTS = [
  "When should I plant maize?",
  "How can I improve my soil?",
  "Help me identify a crop disease",
  "How much water does maize need?",
];

// Added to every message so the AI knows how this screen can show answers.
// The AI follows these rules without mentioning them.
const DISPLAY_RULES = [
  "APP DISPLAY RULES (follow silently and never mention them):",
  '- You may use **bold** for key words, lines starting with "- " for bullets and "1." for steps. Do not use # headings or tables.',
  "- If you need the farmer to choose something (crop, growth stage, soil type, farm size), ask ONE short question and end your reply with a last line like [[options: Maize | Soya beans | Groundnuts | Other]] with 2 to 5 short options. Do not use it when no choice is needed.",
  "- The app can show real reference photos. When a photo would really help (a pest, a disease, a crop stage), add a last line like [[image: fall armyworm damage on maize leaf]] with short English search words. Use at most 2, and still explain everything in words.",
].join("\n");

// ─── Small helpers ───

function isMobileWidth() {
  return window.innerWidth < MOBILE_BREAKPOINT;
}

function describeHistoryError(error) {
  if (error.message === "Firestore operation timed out.") {
    return "Loading took too long. Check your internet connection.";
  }
  return error.message || "Could not load conversations.";
}

function withDisplayRules(message) {
  const full = `${message}\n\n${DISPLAY_RULES}`;
  return full.length <= MAX_MESSAGE_LENGTH ? full : message;
}

function removeMarkdown(text) {
  return text.replace(/\*\*/g, "").replace(/^#{1,6}\s+/gm, "");
}

// What the AI said when read aloud: no symbols or bullet marks.
function toSpeech(text) {
  return removeMarkdown(text).replace(/^\s*[-*•]\s+/gm, "");
}

// The recent messages the AI needs for context.
function buildHistory(messages) {
  return messages
    .filter((message) => !message.error)
    .slice(-HISTORY_MESSAGE_LIMIT)
    .map((message) => ({
      role: message.role,
      content: (message.role === "assistant" ? parseReply(message.text).text : message.text || "").slice(
        0,
        HISTORY_CHARACTER_LIMIT
      ),
    }));
}

// ─── Remembering the open chat and the unsent draft ───

function readSavedChatId(uid) {
  const saved = loadJSON(LAST_CHAT_KEY);
  return saved?.uid === uid ? saved.chatId || null : null;
}

function rememberChat(uid, chatId) {
  saveJSON(LAST_CHAT_KEY, { uid, chatId });
}

// ─── Reading the AI's reply ───

const OPTIONS_TAG = /\[\[\s*options?\s*:\s*([^\]]*?)\s*\]\]/gi;
const IMAGE_TAG = /\[\[\s*image\s*:\s*([^\]]*?)\s*\]\]/gi;
const UNFINISHED_TAG = /\[\[[^\]]*$/;

// Splits a reply into the text to show, the choice buttons and the photos.
function parseReply(raw = "") {
  const options = [];
  const images = [];

  const text = raw
    .replace(OPTIONS_TAG, (_, list) => {
      list
        .split("|")
        .map((option) => option.trim())
        .filter(Boolean)
        .forEach((option) => options.push(option.slice(0, 60)));
      return "";
    })
    .replace(IMAGE_TAG, (_, query) => {
      if (query.trim()) images.push(query.trim());
      return "";
    })
    .replace(UNFINISHED_TAG, "") // a tag the AI did not finish writing
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { text, options: options.slice(0, 6), images: images.slice(0, 2) };
}

// ─── Showing bold text, lists and paragraphs ───

const INLINE_PATTERN = /(\*\*[^*]+\*\*|\*[^*\s](?:[^*]*[^*\s])?\*)/g;

function renderInline(text) {
  return text.split(INLINE_PATTERN).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }

    return part;
  });
}

// Turns the text into headings, bullet lists, numbered lists and paragraphs.
function parseBlocks(text) {
  const blocks = [];
  let current = null;

  function startBlock(type) {
    if (!current || current.type !== type) {
      current = { type, lines: [] };
      blocks.push(current);
    }
    return current;
  }

  text.split("\n").forEach((line) => {
    const heading = line.match(/^#{1,6}\s+(.*)/);
    const bullet = line.match(/^\s*[-*•]\s+(.*)/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)/);

    if (!line.trim()) {
      current = null;
    } else if (heading) {
      blocks.push({ type: "heading", lines: [heading[1]] });
      current = null;
    } else if (bullet) {
      startBlock("ul").lines.push(bullet[1]);
    } else if (numbered) {
      startBlock("ol").lines.push(numbered[1]);
    } else {
      startBlock("p").lines.push(line);
    }
  });

  return blocks;
}

// While the answer is still being typed, a half-written **bold** would show
// stray asterisks, so the unfinished marker is hidden.
function hideOpenBold(text) {
  const markers = (text.match(/\*\*/g) || []).length;
  if (markers % 2 === 0) return text;

  const last = text.lastIndexOf("**");
  return text.slice(0, last) + text.slice(last + 2);
}

function FormattedText({ text, streaming = false }) {
  const blocks = useMemo(
    () => parseBlocks(streaming ? hideOpenBold(text) : text),
    [text, streaming]
  );

  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return <h4 key={index}>{renderInline(block.lines[0])}</h4>;
        }

        if (block.type === "ul" || block.type === "ol") {
          const List = block.type;
          return (
            <List key={index}>
              {block.lines.map((line, lineIndex) => (
                <li key={lineIndex}>{renderInline(line)}</li>
              ))}
            </List>
          );
        }

        return (
          <p key={index}>
            {block.lines.map((line, lineIndex) => (
              <span key={lineIndex}>
                {lineIndex > 0 && <br />}
                {renderInline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}

// ─── Real reference photos (from Wikimedia Commons) ───

const photoCache = new Map();

function findReferencePhoto(query) {
  if (photoCache.has(query)) return photoCache.get(query);

  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "5",
    prop: "imageinfo",
    iiprop: "url|mime",
    iiurlwidth: "700",
    format: "json",
    origin: "*",
  });

  const request = fetch(`https://commons.wikimedia.org/w/api.php?${params}`)
    .then((response) => response.json())
    .then((data) => {
      const pages = Object.values(data?.query?.pages || {}).sort(
        (a, b) => (a.index || 0) - (b.index || 0)
      );

      const page = pages.find((item) =>
        /^image\/(jpeg|png|webp)$/.test(item.imageinfo?.[0]?.mime || "")
      );

      if (!page) return null;

      const info = page.imageinfo[0];

      return {
        src: info.thumburl || info.url,
        link: info.descriptionurl,
        title: page.title.replace(/^File:/, "").replace(/\.[^.]+$/, ""),
      };
    })
    .catch(() => null);

  photoCache.set(query, request);

  // Do not remember a failed search, so it can be tried again later.
  request.then((photo) => {
    if (!photo) photoCache.delete(query);
  });

  return request;
}

function ReferencePhoto({ query }) {
  const [photo, setPhoto] = useState(null);

  useEffect(() => {
    let ignore = false;

    findReferencePhoto(query).then((result) => {
      if (!ignore) setPhoto(result);
    });

    return () => {
      ignore = true;
    };
  }, [query]);

  if (!photo) return null;

  return (
    <figure className="ai-reply-photo">
      <img src={photo.src} alt={query} loading="lazy" />
      <figcaption>
        Reference photo: <a href={photo.link} target="_blank" rel="noreferrer">{photo.title}</a>{" "}
        (Wikimedia Commons). It may not match your crop exactly.
      </figcaption>
    </figure>
  );
}

// ─── Buttons under an answer ───

const ICON_PROPS = {
  width: 16,
  height: 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function CopyIcon() {
  return (
    <svg {...ICON_PROPS}>
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="m5 12 5 5 9-10" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg {...ICON_PROPS}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" />
    </svg>
  );
}

function SpeakerIcon({ active }) {
  return (
    <svg {...ICON_PROPS}>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      {active ? <path d="M16 9l4 6M20 9l-4 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
    </svg>
  );
}

const CAN_SPEAK = typeof window !== "undefined" && "speechSynthesis" in window;

function MessageActions({ text }) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const speakingRef = useRef(false);

  // Stop reading aloud when the answer leaves the screen.
  useEffect(
    () => () => {
      if (speakingRef.current) window.speechSynthesis.cancel();
    },
    []
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(removeMarkdown(text));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Copy error:", error);
      alert("Could not copy this response.");
    }
  }

  async function handleShare() {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Agro AI", text: removeMarkdown(text) });
      } else {
        await navigator.clipboard.writeText(removeMarkdown(text));
        alert("Sharing is unavailable. Response copied instead.");
      }
    } catch (error) {
      if (error.name !== "AbortError") console.error("Share error:", error);
    }
  }

  function setSpeakingState(value) {
    speakingRef.current = value;
    setSpeaking(value);
  }

  function handleSpeak() {
    window.speechSynthesis.cancel();

    if (speaking) {
      setSpeakingState(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(toSpeech(text));
    utterance.lang = "en-GB";
    utterance.onend = () => setSpeakingState(false);
    utterance.onerror = () => setSpeakingState(false);

    setSpeakingState(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="ai-reply-actions">
      <button type="button" title="Copy" aria-label="Copy response" onClick={handleCopy}>
        {copied ? <CheckIcon /> : <CopyIcon />}
      </button>

      {CAN_SPEAK && (
        <button
          type="button"
          title={speaking ? "Stop reading" : "Read aloud"}
          aria-label={speaking ? "Stop reading aloud" : "Read response aloud"}
          onClick={handleSpeak}
        >
          <SpeakerIcon active={speaking} />
        </button>
      )}

      <button type="button" title="Share" aria-label="Share response" onClick={handleShare}>
        <ShareIcon />
      </button>
    </div>
  );
}

// Tap-to-answer buttons, like the choices in ChatGPT.
function ChoiceButtons({ options, onChoose }) {
  return (
    <div className="ai-choices">
      {options.map((option) => (
        <button key={option} type="button" className="ai-choice" onClick={() => onChoose(option)}>
          {option}
        </button>
      ))}
      <p className="ai-choices-hint">Tap an answer, or type your own below.</p>
    </div>
  );
}

// ─── One message in the chat ───

function UserMessage({ message }) {
  return (
    <div className="ai-message-row user">
      <div className="ai-bubble user">
        {message.image && (
          <img className="ai-bubble-image" src={message.image} alt="Uploaded farming" />
        )}
        {message.text}
      </div>
    </div>
  );
}

// The AI's answer: plain text across the whole screen, with no bubble.
function AssistantMessage({ message, typing, typingText, showChoices, onChoose }) {
  const parsed = useMemo(() => parseReply(message.text), [message.text]);

  if (message.error) {
    return <div className="ai-reply ai-reply-error">{message.text}</div>;
  }

  return (
    <div className="ai-reply">
      <FormattedText text={typing ? typingText : parsed.text} streaming={typing} />

      {!typing && parsed.images.length > 0 && (
        <div className="ai-reply-photos">
          {parsed.images.map((query) => (
            <ReferencePhoto key={query} query={query} />
          ))}
        </div>
      )}

      {!typing && <MessageActions text={parsed.text} />}

      {!typing && showChoices && parsed.options.length > 0 && (
        <ChoiceButtons options={parsed.options} onChoose={onChoose} />
      )}
    </div>
  );
}

function ThinkingDots() {
  return (
    <div className="ai-thinking" role="status" aria-label="Agro AI is preparing your answer">
      <span />
      <span />
      <span />
    </div>
  );
}

function EmptyChat({ onPick }) {
  return (
    <div className="ai-empty">
      <div className="ai-empty-icon"></div>
      <h2>How can I help your farm today?</h2>
      <p>Ask about crops, soil, pests, irrigation or the weather. You can also attach a photo.</p>

      <div className="ai-starters">
        {STARTER_PROMPTS.map((prompt) => (
          <button key={prompt} type="button" onClick={() => onPick(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Main screen ───

function AI({
  user,
  setPage,
  initialPrompt = "",
  onPromptUsed,
  initialChatId = null,
  onChatOpened,
}) {
  const messagesContainerRef = useRef(null);
  const stickToBottomRef = useRef(true);
  const restoredRef = useRef(false);

  const [draft, setDraft] = useState(() => loadJSON(DRAFT_KEY, "") || "");
  const [selectedImage, setSelectedImage] = useState(null);
  const [messages, setMessages] = useState([]);

  // waiting = the AI is thinking, saving = the chat is being stored.
  const [waiting, setWaiting] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = waiting || saving;

  const [isMobile, setIsMobile] = useState(isMobileWidth);
  const [sidebarOpen, setSidebarOpen] = useState(() => !isMobileWidth());
  const [showScrollDown, setShowScrollDown] = useState(false);

  const [chatHistory, setChatHistory] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  // The chat that was open before the page was refreshed or closed.
  const [savedChatId] = useState(() => readSavedChatId(user.uid));

  const { typingId, typingText, startTyping, stopTyping } = useTypewriter();

  // Open the sidebar on wide screens and close it on narrow ones, but only
  // when the screen actually changes size class. (A phone keyboard opening
  // also fires "resize" and must not close the sidebar.)
  useEffect(() => {
    let wasMobile = isMobileWidth();

    function handleResize() {
      const nowMobile = isMobileWidth();
      if (nowMobile === wasMobile) return;

      wasMobile = nowMobile;
      setIsMobile(nowMobile);
      setSidebarOpen(!nowMobile);
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Load the list of past chats.
  useEffect(() => {
    let ignore = false;

    async function loadHistory() {
      setHistoryLoading(true);
      setHistoryError("");

      try {
        const chats = await fetchChatList(user.uid);
        if (!ignore) setChatHistory(chats);
      } catch (error) {
        console.error("Chat history error:", error);
        if (!ignore) setHistoryError(describeHistoryError(error));
      } finally {
        if (!ignore) setHistoryLoading(false);
      }
    }

    loadHistory();

    return () => {
      ignore = true;
    };
  }, [user.uid]);

  // Keep the unsent message, so a refresh does not lose it.
  useEffect(() => {
    saveJSON(DRAFT_KEY, draft);
  }, [draft]);

  // A suggested question chosen on the home screen.
  useEffect(() => {
    if (!initialPrompt) return;

    setDraft(initialPrompt);
    onPromptUsed?.();
  }, [initialPrompt, onPromptUsed]);

  const openChat = useCallback(
    async (chatId, { quiet = false } = {}) => {
      try {
        const loadedMessages = await fetchChatMessages(chatId, user.uid);

        stickToBottomRef.current = true;
        setMessages(loadedMessages);
        setActiveChatId(chatId);
        setSelectedImage(null);
        stopTyping();
        rememberChat(user.uid, chatId);

        if (isMobileWidth()) setSidebarOpen(false);
      } catch (error) {
        console.error("Load chat error:", error);

        // A chat that can no longer be opened should not be reopened again.
        if (quiet) {
          rememberChat(user.uid, null);
        } else {
          alert(error.message || "Could not load this conversation.");
        }
      }
    },
    [user.uid, stopTyping]
  );

  // A recent chat chosen on the home screen.
  useEffect(() => {
    if (!initialChatId) return;

    openChat(initialChatId);
    onChatOpened?.();
  }, [initialChatId, openChat, onChatOpened]);

  // After a refresh, go back to the chat that was open. This is skipped when
  // the person arrived with a question or a chat of their own.
  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    if (initialPrompt || initialChatId || !savedChatId) return;

    openChat(savedChatId, { quiet: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the newest message in view, unless the person scrolled up to read.
  useEffect(() => {
    const container = messagesContainerRef.current;

    if (container && stickToBottomRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, waiting, typingText]);

  function handleScroll() {
    const container = messagesContainerRef.current;
    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;

    stickToBottomRef.current = distanceFromBottom < 80;
    setShowScrollDown(distanceFromBottom > 240);
  }

  function scrollToBottom() {
    const container = messagesContainerRef.current;
    if (!container) return;

    stickToBottomRef.current = true;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }

  async function handleImagePick(file) {
    if (!file.type.startsWith("image/")) {
      alert("Please select an image.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      alert("Image must be under 5 MB.");
      return;
    }

    try {
      setSelectedImage(await compressImage(file));
    } catch (error) {
      console.error("Image error:", error);
      alert(error.message || "Could not process image.");
    }
  }

  function moveChatToTop(chatId, changes) {
    setChatHistory((previous) => {
      const chat = previous.find((item) => item.id === chatId);
      if (!chat) return previous;

      const updated = { ...chat, ...changes, updatedAt: new Date() };
      return [updated, ...previous.filter((item) => item.id !== chatId)];
    });
  }

  // Stores the question and answer. A failure here must not hide the answer
  // the person has already received, so it is only logged.
  async function saveConversation({ text, image, reply }) {
    setSaving(true);

    try {
      if (activeChatId) {
        await appendExchange({ chatId: activeChatId, text, image, reply });
        moveChatToTop(activeChatId, {
          lastMessage: removeMarkdown(parseReply(reply).text).substring(0, 80),
        });
      } else {
        const chat = await createChatWithReply({
          ownerUid: user.uid,
          text,
          image,
          reply,
        });

        setActiveChatId(chat.id);
        rememberChat(user.uid, chat.id);
        setChatHistory((previous) => [chat, ...previous]);
      }
    } catch (error) {
      console.error("Firestore save error:", error);
    } finally {
      setSaving(false);
    }
  }

  // Sends one question to the AI. The answer comes back as text that may
  // also hold choice buttons and photo requests (see parseReply).
  async function sendMessage({ text, image = null }) {
    if ((!text && !image) || busy) return;

    const history = buildHistory(messages);
    const userMessage = { id: `user-${Date.now()}`, role: "user", text, image };

    stickToBottomRef.current = true;
    setMessages((previous) => [...previous, userMessage]);
    setWaiting(true);
    stopTyping();

    let reply;

    try {
      const message = await addWeatherToMessage(text || IMAGE_ONLY_MESSAGE);
      reply = await askAgroAI({ message: withDisplayRules(message), history, image });
    } catch (error) {
      console.error("Agro AI error:", error);

      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          text: `Agro AI error: ${error.message || "An unknown error occurred."}`,
          error: true,
        },
      ]);
      setWaiting(false);
      return;
    }

    const assistantMessage = { id: `assistant-${Date.now()}`, role: "assistant", text: reply };

    setMessages((previous) => [...previous, assistantMessage]);
    startTyping(assistantMessage.id, parseReply(reply).text);
    setWaiting(false);

    await saveConversation({ text, image, reply });
  }

  // The send button and the Enter key.
  function handleSend() {
    const text = draft.trim();
    const image = selectedImage;

    if ((!text && !image) || busy) return;

    setDraft("");
    setSelectedImage(null);
    sendMessage({ text, image });
  }

  // A tapped choice or starter question is sent as the farmer's answer.
  function handleChoose(option) {
    // "Other" lets the farmer type their own answer instead.
    if (/^(other|something else|type my own)/i.test(option)) {
      document.querySelector(".ai-composer textarea")?.focus();
      return;
    }

    sendMessage({ text: option });
  }

  function startNewChat() {
    if (busy) return;

    setActiveChatId(null);
    rememberChat(user.uid, null);
    setMessages([]);
    setDraft("");
    setSelectedImage(null);
    stopTyping();
  }

  function handleQuickStart(item) {
    if (busy) return;

    startNewChat();
    if (item.prompt) setDraft(item.prompt);
    if (isMobile) setSidebarOpen(false);
  }

  const lastMessageId = messages[messages.length - 1]?.id;
  const isEmpty = messages.length === 0 && !waiting;

  return (
    <>
      <style>{AI_SCREEN_CSS}</style>

      <div className="ai-page themed">
        {isMobile && sidebarOpen && (
          <div className="ai-overlay" onClick={() => setSidebarOpen(false)} />
        )}

        <ChatSidebar
          open={sidebarOpen}
          isMobile={isMobile}
          busy={busy}
          quickStarts={QUICK_STARTS}
          chats={chatHistory}
          activeChatId={activeChatId}
          historyLoading={historyLoading}
          historyError={historyError}
          onClose={() => setSidebarOpen(false)}
          onNewChat={startNewChat}
          onQuickStart={handleQuickStart}
          onSelectChat={openChat}
        />

        <div className="ai-main">
          <header className="ai-header">
            <div className="ai-header-left">
              <button
                type="button"
                className="ai-menu-button"
                aria-label="Toggle chat list"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                ☰
              </button>

              <div>
                <div className="ai-header-title">Agro AI</div>
                <div className="ai-header-subtitle">Your farming assistant</div>
              </div>
            </div>

            <button type="button" className="ai-new-chat-small" disabled={busy} onClick={startNewChat}>
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-circle-plus preview-icon"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>
            </button>
          </header>

          <div className="ai-feed-wrap">
            <div ref={messagesContainerRef} className="ai-messages" onScroll={handleScroll}>
              {isEmpty && <EmptyChat onPick={handleChoose} />}

              {!isEmpty && (
                <div className="ai-feed">
                  {messages.map((message) =>
                    message.role === "user" ? (
                      <UserMessage key={message.id} message={message} />
                    ) : (
                      <AssistantMessage
                        key={message.id}
                        message={message}
                        typing={message.id === typingId}
                        typingText={typingText}
                        showChoices={message.id === lastMessageId && !busy}
                        onChoose={handleChoose}
                      />
                    )
                  )}

                  {waiting && <ThinkingDots />}
                </div>
              )}
            </div>

            {typingId && (
              <button type="button" className="ai-float-pill" onClick={stopTyping}>
                ■ Show full answer
              </button>
            )}

            {showScrollDown && (
              <button
                type="button"
                className="ai-scroll-down"
                aria-label="Scroll to the newest message"
                onClick={scrollToBottom}
              >
                ↓
              </button>
            )}
          </div>

          <ChatComposer
            draft={draft}
            onDraftChange={setDraft}
            image={selectedImage}
            onPickImage={handleImagePick}
            onRemoveImage={() => setSelectedImage(null)}
            disabled={busy}
            onSend={handleSend}
          />
        </div>
      </div>

      <BottomNav page="ai" setPage={setPage} />
    </>
  );
}

// Styles for the answers, which now fill the whole screen without a bubble.
const AI_SCREEN_CSS = `
  .ai-feed-wrap {
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
  }

  .ai-feed {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .ai-reply {
    width: 100%;
    color: #1f3326;
    font-size: 15px;
    line-height: 1.75;
    overflow-wrap: anywhere;
  }

  .ai-reply p {
    margin: 0 0 12px;
  }

  .ai-reply p:last-child {
    margin-bottom: 0;
  }

  .ai-reply strong {
    color: #14301f;
    font-weight: 700;
  }

  .ai-reply h4 {
    margin: 16px 0 8px;
    color: #14301f;
    font-size: 16px;
    font-weight: 800;
  }

  .ai-reply ul,
  .ai-reply ol {
    margin: 0 0 12px;
    padding-left: 22px;
  }

  .ai-reply li {
    margin-bottom: 6px;
  }

  .ai-reply-error {
    color: #a83222;
    font-size: 14px;
  }

  .ai-reply-actions {
    display: flex;
    gap: 4px;
    margin-top: 10px;
  }

  .ai-reply-actions button {
    width: 34px;
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 9px;
    background: transparent;
    color: #6b8072;
    cursor: pointer;
  }

  .ai-reply-actions button:active {
    background: #e5f4e9;
  }

  .ai-reply-photos {
    display: grid;
    gap: 12px;
    margin-top: 14px;
  }

  .ai-reply-photo {
    margin: 0;
  }

  .ai-reply-photo img {
    display: block;
    width: 100%;
    max-height: 340px;
    object-fit: cover;
    border-radius: 14px;
    background: #e8eee9;
  }

  .ai-reply-photo figcaption {
    margin-top: 6px;
    color: #829087;
    font-size: 11px;
    line-height: 1.5;
  }

  .ai-reply-photo figcaption a {
    color: #218c45;
  }

  .ai-choices {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 16px;
  }

  .ai-choice {
    padding: 13px 16px;
    border: 1.5px solid #cfe3d3;
    border-radius: 14px;
    background: #ffffff;
    color: #1d6b39;
    font-size: 14px;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .ai-choice:active {
    background: #e5f4e9;
  }

  .ai-choices-hint {
    margin: 2px 2px 0;
    color: #829087;
    font-size: 11px;
  }

  .ai-starters {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 22px;
  }

  .ai-starters button {
    padding: 12px 14px;
    border: 1.5px solid #cfe3d3;
    border-radius: 14px;
    background: #ffffff;
    color: #1d6b39;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  .ai-thinking {
    display: flex;
    gap: 5px;
    padding: 6px 0;
  }

  .ai-thinking span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #9db5a3;
    animation: ai-dot 1.2s infinite ease-in-out;
  }

  .ai-thinking span:nth-child(2) {
    animation-delay: 0.15s;
  }

  .ai-thinking span:nth-child(3) {
    animation-delay: 0.3s;
  }

  @keyframes ai-dot {
    0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
    40% { opacity: 1; transform: scale(1); }
  }

  @media (prefers-reduced-motion: reduce) {
    .ai-thinking span { animation: none; opacity: 0.7; }
  }

  .ai-float-pill {
    position: absolute;
    left: 50%;
    bottom: 14px;
    transform: translateX(-50%);
    padding: 9px 15px;
    border: 1px solid #cfe3d3;
    border-radius: 20px;
    background: #ffffff;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.1);
    color: #1d6b39;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
  }

  .ai-scroll-down {
    position: absolute;
    right: 16px;
    bottom: 14px;
    width: 40px;
    height: 40px;
    border: 1px solid #cfe3d3;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.1);
    color: #1d6b39;
    font-size: 18px;
    cursor: pointer;
  }
`;

export default AI;
