import { formatChatDate, getChatTitle } from "./chatUtils";

function HistoryMessage({ color, children }) {
  return (
    <div className="ai-history-message" style={color ? { color } : undefined}>
      {children}
    </div>
  );
}

function ChatSidebar({
  open,
  isMobile,
  busy,
  quickStarts,
  chats,
  activeChatId,
  historyLoading,
  historyError,
  onClose,
  onNewChat,
  onQuickStart,
  onSelectChat,
}) {
  const classes = ["ai-sidebar", open ? "open" : "", isMobile ? "mobile" : ""].join(" ");

  return (
    <aside className={classes}>
      <div className="ai-sidebar-section">
        <div className="ai-sidebar-title-row">
          <span className="ai-sidebar-title">Chats</span>
          <button
            type="button"
            className="ai-sidebar-close"
            aria-label="Close sidebar"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <button type="button" className="ai-new-chat-wide" disabled={busy} onClick={onNewChat}>
          ＋ New Chat
        </button>
      </div>

      <div className="ai-sidebar-section">
        <div className="ai-sidebar-label">QUICK STARTS</div>

        <div className="ai-quick-grid">
          {quickStarts.map((item) => (
            <button
              key={item.label}
              type="button"
              className="ai-quick-button"
              onClick={() => onQuickStart(item)}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="ai-history">
        {historyLoading && <HistoryMessage>Loading conversations...</HistoryMessage>}

        {!historyLoading && historyError && (
          <HistoryMessage color="#c46a45">{historyError}</HistoryMessage>
        )}

        {!historyLoading && !historyError && chats.length === 0 && (
          <HistoryMessage>No past conversations yet.</HistoryMessage>
        )}

        {chats.map((chat) => (
          <button
            key={chat.id}
            type="button"
            className={`ai-history-item ${chat.id === activeChatId ? "active" : ""}`}
            onClick={() => onSelectChat(chat.id)}
          >
            <div className="ai-history-title">{getChatTitle(chat)}</div>
            <div className="ai-history-time">
              {formatChatDate(chat.updatedAt || chat.createdAt)}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}

export default ChatSidebar;
