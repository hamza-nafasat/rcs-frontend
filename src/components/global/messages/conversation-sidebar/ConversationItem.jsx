import { Trash2 } from "lucide-react";
import Avatar from "../../../shared/Avatar";
import { USER_ROLES } from "../../../../configs/constants";

// preview when there are no words
const ATTACHMENT_PREVIEW = {
  image: "Photo",
  voice: "Voice note",
  file: "File",
};

// a private chat, or a moderator
const tagOf = ({ isPrivate, contact }) => {
  if (isPrivate) return "Private";
  if (contact?.role === USER_ROLES.MODERATOR) return "Moderator";
  return null;
};

const ConversationItem = ({ conversation, isSelected, onSelect, onDelete }) => {
  const { _id, contact, lastMessage, unreadCount } = conversation;
  const tag = tagOf(conversation);
  const preview = lastMessage?.text || ATTACHMENT_PREVIEW[lastMessage?.attachmentType] || "";

  return (
    <div className={`flex items-center pr-2 transition-colors ${isSelected ? "bg-orange-50" : "hover:bg-gray-50"}`}>
      <button
        type="button"
        onClick={() => onSelect(_id)}
        className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 pr-2 text-left"
      >
        <Avatar src={contact?.image?.url} name={contact?.fullName} size={40} rounded="rounded-full" />

        {/* Conversation Content */}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <p className="truncate text-sm font-semibold text-gray-900">{contact?.fullName}</p>
            {tag && (
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-secondary">
                {tag}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-gray-500">{contact?.email}</p>
          <p className="mt-0.5 truncate text-xs text-gray-400">{preview}</p>
        </div>

        {/* Unread Count */}
        {unreadCount > 0 && (
          <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-medium text-tertiary">
            {unreadCount}
          </span>
        )}
      </button>

      <button
        type="button"
        onClick={() => onDelete?.(conversation)}
        aria-label={`Delete conversation with ${contact?.fullName}`}
        title="Delete conversation"
        className="shrink-0 cursor-pointer rounded-lg p-2 text-muted transition hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
};

export default ConversationItem;
