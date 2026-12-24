import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import DataTable from "../DataTable";
import { Eye, FileText, Paperclip, Pencil, Trash2, Upload } from "lucide-react";
import Badge from "../../shared/Badge";
import Button from "../../shared/Button";
import ActionMenu from "../../shared/ActionMenu";
import DeleteModal from "../../modals/DeleteModal";
import { REQUESTS_HASH } from "../../../utils/notificationLink";
import { REQUEST_STATUSES, statusOf } from "../../../utils/requestStatus";

// sent and received files together
const filesOf = (row) => [...(row.attachments ?? []), ...(row.response?.attachments ?? [])];

// a payment proof is uploaded once
const needsUpload = (row) => row.kind === "payment" && row.status === REQUEST_STATUSES.PENDING;

const buildColumns = ({ onView, onEdit, onAsk, onUpload }) => [
  {
    name: "Title",
    selector: (row) => row.title,
    sortable: false,
    cell: (row) => <p className="wrap-break-word font-semibold text-subject">{row.title}</p>,
  },
  {
    name: "Message",
    selector: (row) => row.message,
    // the full text is in view
    cell: (row) => (
      <p className="line-clamp-2 wrap-break-word text-tablecell" title={row.message}>
        {row.message}
      </p>
    ),
  },
  {
    name: "Attachments",
    selector: (row) => filesOf(row).length,
    sortable: true,
    cell: (row) => {
      const attachments = filesOf(row);
      if (attachments.length === 0) return <span className="text-muted">—</span>;

      return (
        <span className="flex min-w-0 items-center gap-1.5 text-tablecell">
          <Paperclip size={14} className="shrink-0 text-muted" />
          <span className="min-w-0 wrap-break-word">{attachments[0].name}</span>
          {attachments.length > 1 && <span className="shrink-0 text-muted">+{attachments.length - 1}</span>}
        </span>
      );
    },
  },
  {
    name: "Status",
    selector: (row) => row.status,
    sortable: true,
    cell: (row) => {
      const { label, color } = statusOf(row.status);
      return <Badge text={label} dotColor={color} />;
    },
  },
  {
    name: "Sent On",
    selector: (row) => row.createdAt,
    sortable: true,
    cell: (row) => <p className="text-tablecell">{new Date(row.createdAt).toLocaleDateString()}</p>,
  },
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu>
        {onUpload && needsUpload(row) && (
          <Button variant="menuItem" onClick={() => onUpload(row)}>
            <Upload size={16} className="mt-0.5" />
            Upload
          </Button>
        )}

        {onView && !(onUpload && needsUpload(row)) && (
          <Button variant="menuItem" onClick={() => onView(row)}>
            <Eye size={16} className="mt-0.5" />
            View
          </Button>
        )}

        {onEdit && (
          <Button variant="menuItem" onClick={() => onEdit(row)}>
            <Pencil size={16} className="mt-0.5" />
            Edit
          </Button>
        )}

        {onAsk && (
          <Button variant="menuItemDanger" onClick={() => onAsk(row)}>
            <Trash2 size={16} className="shrink-0" />
            Delete
          </Button>
        )}
      </ActionMenu>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
  },
];

const PipelineRequestTable = ({
  requests = [],
  isLoading = false,
  heading = "Document Requests",
  subheading = "Requests you sent to this applicant",
  emptyText = "No requests sent yet",
  onView,
  onEdit,
  onDelete,
  onUpload,
  className = "",
}) => {
  const [requestToDelete, setRequestToDelete] = useState(null);
  const { hash, key } = useLocation();
  const sectionRef = useRef(null);
  const scrolledKeyRef = useRef(null);

  // once per click, never on refetch
  useEffect(() => {
    if (hash !== REQUESTS_HASH || isLoading || scrolledKeyRef.current === key) return;
    scrolledKeyRef.current = key;
    sectionRef.current?.scrollIntoView();
  }, [hash, key, isLoading]);

  const handleConfirm = () => {
    onDelete?.(requestToDelete);
    setRequestToDelete(null);
  };

  return (
    <section ref={sectionRef} className={`flex flex-col gap-4 rounded-2xl border color-border bg-white p-5 ${className}`}>
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-info">
          <FileText size={18} className="text-info" />
        </span>

        <div className="min-w-0">
          <h2 className="heading-lg text-tertiary">{heading}</h2>
          <p className="text-xs text-secondary">{subheading}</p>
        </div>
      </header>

      <DataTable
        columns={buildColumns({ onView, onEdit, onUpload, onAsk: onDelete ? setRequestToDelete : undefined })}
        data={requests}
        isLoading={isLoading}
        variant="boxed"
        pagination
        striped
        noDataComponent={<p className="py-8 text-sm text-secondary">{emptyText}</p>}
      />

      <DeleteModal
        isOpen={Boolean(requestToDelete)}
        onClose={() => setRequestToDelete(null)}
        onConfirm={handleConfirm}
        icon={<Trash2 size={26} />}
        heading="Delete Request"
        text={`Are you sure you want to delete "${requestToDelete?.title ?? "this request"}"? This action cannot be undone.`}
        confirmText="Delete"
      />
    </section>
  );
};

export default PipelineRequestTable;
