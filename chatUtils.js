// Shared helpers for showing chats in lists.

// Accepts a Firestore Timestamp, a Date, a number or a date string.
export function toDate(timestamp) {
  if (!timestamp) return null;

  const date =
    typeof timestamp.toDate === "function"
      ? timestamp.toDate()
      : new Date(timestamp);

  return Number.isNaN(date.getTime()) ? null : date;
}

export function getChatTimestamp(chat) {
  const date = toDate(chat.updatedAt) || toDate(chat.createdAt);
  return date ? date.getTime() : 0;
}

export function getChatTitle(chat) {
  const title = chat.summary || chat.lastMessage || chat.text || "New chat";
  return title.length > 40 ? `${title.substring(0, 40)}…` : title;
}

// Example: "Dec 5, 08:21 PM"
export function formatChatDate(timestamp) {
  const date = toDate(timestamp);
  if (!date) return "Just now";

  const day = date.toLocaleDateString("en", { month: "short", day: "numeric" });
  const time = date.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit" });

  return `${day} ${time}`;
}

// Example: "5m ago", "3h ago", or "Dec 5" for older chats.
export function formatTimeAgo(timestamp) {
  const date = toDate(timestamp);
  if (!date) return "";

  const minutes = Math.floor((Date.now() - date.getTime()) / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;

  return date.toLocaleDateString("en", { month: "short", day: "numeric" });
}
