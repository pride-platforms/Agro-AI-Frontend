import { useEffect, useState } from "react";
import { fetchChatList } from "./chatStorage";
import { formatTimeAgo, getChatTitle } from "./chatUtils";

const MAX_RECENT_CHATS = 6;

function RecentChats({ user, onOpenChat }) {
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    async function loadChats() {
      try {
        const list = await fetchChatList(user.uid);
        if (!ignore) setChats(list.slice(0, MAX_RECENT_CHATS));
      } catch (error) {
        console.warn("Recent chats load failed:", error);
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    loadChats();

    return () => {
      ignore = true;
    };
  }, [user.uid]);

  if (loading) {
    return <p className="recent-chats-loading">Loading recent chats...</p>;
  }

  if (chats.length === 0) return null;

  return (
    <>
      <h2 className="home-section-title">Recent AI Chats</h2>

      <div className="home-card-row recent-chats-row">
        {chats.map((chat) => (
          <button
            key={chat.id}
            type="button"
            className="recent-chat"
            onClick={() => onOpenChat(chat.id)}
          >
            <span className="recent-chat-icon">✿</span>
            <span className="recent-chat-title">{getChatTitle(chat)}</span>
            <span className="recent-chat-time">
              {formatTimeAgo(chat.updatedAt || chat.createdAt)}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

export default RecentChats;
