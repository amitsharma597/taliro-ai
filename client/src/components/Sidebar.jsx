import { useState, useRef, useEffect } from "react";
import {
  Plus,
  MessageSquare,
  LogOut,
  Trash2,
  Pencil,
  Check,
  X,
} from "lucide-react";

const getInitials = (name) => {
  if (!name || typeof name !== "string") return "U";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

function Sidebar({
  isOpen,
  user,
  onLogout,
  onNewChat,
  conversations,
  activeConversationId,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");

  const inputRef = useRef(null);
  const activeEditIdRef = useRef(null);
  const cancelledIdRef = useRef(null);
  const submittingIdRef = useRef(null);

  useEffect(() => {
    if (editingId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingId]);

  const startEditing = (e, conversation) => {
    e.stopPropagation();
    cancelledIdRef.current = null;
    activeEditIdRef.current = conversation._id;
    setEditingId(conversation._id);
    setEditingTitle(conversation.title);
  };

  const cancelEditing = (id) => {
    cancelledIdRef.current = id;
    if (activeEditIdRef.current === id) {
      activeEditIdRef.current = null;
      setEditingId(null);
      setEditingTitle("");
    }
  };

  const commitRename = async (conversation) => {
    const targetId = conversation._id;

    if (
      activeEditIdRef.current !== targetId ||
      cancelledIdRef.current === targetId ||
      submittingIdRef.current === targetId
    ) {
      return;
    }

    const trimmed = editingTitle.trim();

    if (!trimmed || trimmed === conversation.title) {
      cancelEditing(targetId);
      return;
    }

    submittingIdRef.current = targetId;

    try {
      await onRenameConversation(targetId, trimmed);
    } finally {
      if (submittingIdRef.current === targetId) {
        submittingIdRef.current = null;
      }
      if (activeEditIdRef.current === targetId) {
        activeEditIdRef.current = null;
        setEditingId(null);
        setEditingTitle("");
      }
    }
  };

  const handleRenameKeyDown = (e, conversation) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commitRename(conversation);
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEditing(conversation._id);
    }
  };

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
          conversations.map((conversation) => {
            const isEditing = editingId === conversation._id;

            return (
              <div
                key={conversation._id}
                className={`history-item ${
                  activeConversationId === conversation._id ? "active" : ""
                } ${isEditing ? "editing" : ""}`}
                onClick={() =>
                  !isEditing && onSelectConversation(conversation._id)
                }
              >
                <MessageSquare size={14} className="history-icon" />

                {isEditing ? (
                  <>
                    <input
                      ref={inputRef}
                      type="text"
                      className="rename-input"
                      value={editingTitle}
                      maxLength={60}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => handleRenameKeyDown(e, conversation)}
                      onBlur={() => commitRename(conversation)}
                      onClick={(e) => e.stopPropagation()}
                      aria-label="Rename conversation"
                    />

                    <div className="history-actions">
                      <button
                        type="button"
                        className="rename-confirm-button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation();
                          commitRename(conversation);
                        }}
                        aria-label="Save new title"
                      >
                        <Check size={14} />
                      </button>

                      <button
                        type="button"
                        className="rename-cancel-button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={(e) => {
                          e.stopPropagation();
                          cancelEditing(conversation._id);
                        }}
                        aria-label="Cancel rename"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span title={conversation.title}>{conversation.title}</span>

                    <div className="history-actions">
                      <button
                        type="button"
                        className="rename-chat-button"
                        onClick={(e) => startEditing(e, conversation)}
                        aria-label="Rename conversation"
                      >
                        <Pencil size={13} />
                      </button>

                      <button
                        type="button"
                        className="delete-chat-button"
                        onClick={(e) => handleDelete(e, conversation._id)}
                        aria-label="Delete conversation"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        ) : (
          <p className="empty-history">No conversations yet</p>
        )}
      </div>

      <div className="sidebar-footer">
        <div className="profile">
          <div className="profile-avatar">{getInitials(user?.name)}</div>

          <div className="profile-info">
            <h4 title={user?.name}>{user?.name || "User"}</h4>
            <p title={user?.email}>{user?.email || ""}</p>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={onLogout}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
