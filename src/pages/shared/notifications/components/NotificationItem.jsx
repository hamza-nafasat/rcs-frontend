import { Check, Trash2 } from "lucide-react";
import { readNotification } from "../../../../utils/notificationCatalog";
import { formatRelativeTime } from "../../../../utils/formatTime";

const NotificationItem = ({ notification, onOpen, onMarkRead, onDelete }) => {
  const { icon: Icon, style, title, description } = readNotification(notification);
  const { _id, isRead, createdAt } = notification;

  return (
    <article
      className={`flex items-start gap-4 rounded-2xl border color-border p-4 transition hover:bg-gray-50 ${
        isRead ? "bg-white" : "bg-blue-50/40"
      }`}
    >
      {/* Opens the related page */}
      <button
        type="button"
        onClick={() => onOpen?.(notification)}
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-4 text-left"
      >
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style}`}>
          <Icon size={18} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-start gap-2">
            <span className="min-w-0 wrap-break-word text-sm font-semibold text-tertiary">{title}</span>
            {!isRead && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />}
          </span>

          {description && (
            <span className="mt-1 block wrap-break-word text-sm leading-relaxed text-secondary">{description}</span>
          )}

          <span className="mt-2 block text-xs text-muted">{formatRelativeTime(createdAt)}</span>
        </span>
      </button>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1">
        {!isRead && (
          <button
            type="button"
            onClick={() => onMarkRead?.(_id)}
            className="rounded-md p-2 text-secondary transition hover:bg-gray-100 hover:text-tertiary"
            aria-label="Mark as read"
            title="Mark as read"
          >
            <Check size={16} />
          </button>
        )}

        <button
          type="button"
          onClick={() => onDelete?.(_id)}
          className="rounded-md p-2 text-secondary transition hover:bg-gray-100 hover:text-red-600"
          aria-label="Delete notification"
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
};

export default NotificationItem;
