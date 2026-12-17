import { Plus, MessageSquare, Settings, Trash2 } from "lucide-react";

function Sidebar({
  isOpen,
  onNewChat,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
}) {
  const handleDelete = (e, id) => {
    e.stopPropagation();
    onDeleteConversation(id);
  };

  return (
    <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
      <button className="new-chat-button" onClick={onNewChat}>
        <Plus size={17} />
        New Chat
      </button>

      <p className="sidebar-label">Recent Chats</p>

      <div className="history-list">
        {conversations.length > 0 ? (
          conversations.map((conversation) => (
            <div
              key={conversation._id}
              className={`history-item ${
                activeConversationId === conversation._id ? "active" : ""
              }`}
              onClick={() => onSelectConversation(conversation._id)}
            >
              <MessageSquare size={14} />

              <span>{conversation.title}</span>

              <button
                className="delete-chat-button"
                onClick={(e) => handleDelete(e, conversation._id)}
                aria-label="Delete conversation"
                title="Delete conversation"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))
        ) : (
          <p className="empty-history">No conversations yet</p>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="profile">
          <div className="profile-avatar">A</div>

          <div className="profile-info">
            <h4>Amit Sharma</h4>
            <p>Free Plan</p>
          </div>

          <Settings size={17} className="profile-settings-icon" />
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
