import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";
import { getChatTimestamp } from "./chatUtils";

const DEFAULT_TIMEOUT_MS = 10000;

// Rejects if a Firestore call takes too long (for example on a bad connection).
export function withTimeout(promise, milliseconds = DEFAULT_TIMEOUT_MS) {
  let timer;

  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Firestore operation timed out.")),
      milliseconds
    );
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

// All chats that belong to a user, newest first.
// Sorting happens here, so no composite Firestore index is needed.
export async function fetchChatList(uid) {
  const chatsQuery = query(collection(db, "chats"), where("ownerUid", "==", uid));
  const snapshot = await withTimeout(getDocs(chatsQuery), 12000);

  return snapshot.docs
    .map((item) => ({ id: item.id, ...item.data() }))
    .sort((a, b) => getChatTimestamp(b) - getChatTimestamp(a));
}

// Every message of one chat. The first user message lives on the chat
// document itself; the rest live in its "messages" subcollection.
export async function fetchChatMessages(chatId, uid) {
  const parentSnapshot = await withTimeout(getDoc(doc(db, "chats", chatId)));

  if (!parentSnapshot.exists()) {
    throw new Error("Conversation not found.");
  }

  const parent = parentSnapshot.data();

  if (parent.ownerUid !== uid) {
    throw new Error("You cannot open this conversation.");
  }

  const messagesQuery = query(
    collection(db, "chats", chatId, "messages"),
    orderBy("createdAt", "asc")
  );
  const messageSnapshot = await withTimeout(getDocs(messagesQuery));

  const messages = [];

  if (parent.role === "user") {
    messages.push({
      id: chatId,
      role: "user",
      text: parent.text || "",
      image: parent.imageData || null,
    });
  }

  messageSnapshot.docs.forEach((item) => {
    const data = item.data();

    messages.push({
      id: item.id,
      role: data.role,
      text: data.text || "",
      image: data.imageData || null,
      error: data.error || false,
    });
  });

  return messages;
}

// Creates a new chat from the first question and its answer.
// Returns the chat in the shape the sidebar list expects.
export async function createChatWithReply({ ownerUid, text, image, reply }) {
  const chatData = {
    role: "user",
    text,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ownerUid,
    summary: text.substring(0, 60) || "Image conversation",
    lastMessage: text || "Image",
    ...(image ? { imageData: image } : {}),
  };

  const chatRef = await withTimeout(addDoc(collection(db, "chats"), chatData));

  await withTimeout(
    addDoc(collection(db, "chats", chatRef.id, "messages"), {
      role: "assistant",
      text: reply,
      createdAt: serverTimestamp(),
    })
  );

  return {
    id: chatRef.id,
    ...chatData,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Adds a question and its answer to a chat that already exists.
export async function appendExchange({ chatId, text, image, reply }) {
  const messagesRef = collection(db, "chats", chatId, "messages");

  await withTimeout(
    addDoc(messagesRef, {
      role: "user",
      text,
      createdAt: serverTimestamp(),
      ...(image ? { imageData: image } : {}),
    })
  );

  await withTimeout(
    addDoc(messagesRef, {
      role: "assistant",
      text: reply,
      createdAt: serverTimestamp(),
    })
  );

  await withTimeout(
    updateDoc(doc(db, "chats", chatId), {
      updatedAt: serverTimestamp(),
      lastMessage: reply.substring(0, 80),
    })
  );
}
