import DataTable from "./DataTable";
import { Check, ChevronDown, Download, Eye, FileSignature, Pencil, Trash2, X } from "lucide-react";
import Button from "../shared/Button";
import ActionMenu from "../shared/ActionMenu";
import { canFillAgain, fillStatusOf } from "../../utils/fddFill";
import { FDD_APPROVAL, approvalOf } from "../../utils/fddApproval";
import { expiryOf } from "../../utils/fddExpiry";
import { formatClockTime, formatDate, formatDay } from "../../utils/formatTime";

const buildColumns = ({ canManage, canFill, canApprove, onView, onEdit, onFill, onDownload, onDelete, onApprove, onReject }) => [
  {
    name: "Document",
    selector: (row) => row.title,
    sortable: true,
    cell: (row) => (
      <div className="min-w-0">
        <p className="wrap-break-word text-sm text-gray-900">{row.title}</p>
        <p className="wrap-break-word text-xs text-gray-500">Version {row.version}</p>
      </div>
    ),
  },
  {
    name: "Restaurant Brand",
    // the api populates the linked franchisor
    selector: (row) => row.restaurant?.restaurantName ?? "",
    sortable: true,
    cell: (row) => <p className="wrap-break-word text-sm text-gray-900">{row.restaurant?.restaurantName ?? "—"}</p>,
  },
  {
    name: "Country",
    selector: (row) => row.country,
    sortable: true,
    cell: (row) => (
      <div className="min-w-0">
        <p className="wrap-break-word text-sm text-gray-900">{row.country}</p>
        <p className="wrap-break-word text-xs text-gray-500">{row.state}</p>
      </div>
    ),
  },
  {
    name: "Your Copy",
    selector: (row) => fillStatusOf(row.myFill).label,
    sortable: true,
    omit: !canFill,
    cell: (row) => {
      const { label, pill, dot } = fillStatusOf(row.myFill);

      return (
        <span
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
          {label}
        </span>
      );
    },
  },
  {
    name: "Approval",
    selector: (row) => approvalOf(row.approvalStatus).label,
    sortable: true,
    // applicants only ever see approved ones
    omit: canFill,
    cell: (row) => {
      const { label, pill, dot } = approvalOf(row.approvalStatus);
      const isRejected = row.approvalStatus === FDD_APPROVAL.REJECTED;

      return (
        <div className="min-w-0 py-1">
          <span
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
            {label}
          </span>
          {isRejected && row.rejectReason && (
            <p className="mt-1 line-clamp-2 wrap-break-word text-xs text-gray-500" title={row.rejectReason}>
              {row.rejectReason}
            </p>
          )}
        </div>
      );
    },
  },
  {
    name: "Issue / Due",
    selector: (row) => row.issueDate ?? "",
    sortable: true,
    cell: (row) => (
      <div className="min-w-0 py-1">
        <p className="whitespace-nowrap text-sm text-gray-900">{formatDay(row.issueDate) || "—"}</p>
        <p className="whitespace-nowrap text-xs text-gray-500">Due {formatDay(row.dueDate) || "—"}</p>
      </div>
    ),
  },
  {
    name: "Time Remaining",
    selector: (row) => row.dueDate ?? "",
    sortable: true,
    // applicants never renew it
    omit: canFill,
    cell: (row) => {
      const { label, className } = expiryOf(row.dueDate);
      return <p className={`whitespace-nowrap text-sm ${className}`}>{label}</p>;
    },
  },
  {
    name: "Created At",
    selector: (row) => row.createdAt,
    sortable: true,
    cell: (row) => (
      <div className="min-w-0 py-1">
        <p className="whitespace-nowrap text-sm text-gray-900">{formatDate(row.createdAt)}</p>
        <p className="whitespace-nowrap text-xs text-gray-500">{formatClockTime(row.createdAt)}</p>
      </div>
    ),
  },
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu>
        <Button variant="menuItem" onClick={() => onView?.(row)}>
          <Eye size={16} className="mt-0.5" />
          View
        </Button>

        {canApprove && row.approvalStatus === FDD_APPROVAL.PENDING && (
          <Button variant="menuItem" onClick={() => onApprove?.(row)}>
            <Check size={16} className="mt-0.5" />
            Approve
          </Button>
        )}

        {canApprove && row.approvalStatus === FDD_APPROVAL.PENDING && (
          <Button variant="menuItemDanger" onClick={() => onReject?.(row)}>
            <X size={16} className="shrink-0" />
            Reject
          </Button>
        )}

        {canManage && (
          <Button variant="menuItem" onClick={() => onEdit?.(row)}>
            <Pencil size={16} className="mt-0.5" />
            Edit
          </Button>
        )}

        {/* reopened only by the admin */}
        {canFill && row.isFillRequired && canFillAgain(row.myFill) && (
          <Button variant="menuItem" onClick={() => onFill?.(row)}>
            <FileSignature size={16} className="mt-0.5" />
            Fill FDD
          </Button>
        )}

        <Button variant="menuItem" onClick={() => onDownload?.(row)}>
          <Download size={16} className="mt-0.5" />
          Download
        </Button>

        {canManage && (
          <Button variant="menuItemDanger" onClick={() => onDelete?.(row)}>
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

// canManage edits, canFill signs, canApprove answers
const FddTable = ({
  documents = [],
  isLoading = false,
  canManage = false,
  canFill = false,
  canApprove = false,
  onView,
  onEdit,
  onFill,
  onDownload,
  onDelete,
  onApprove,
  onReject,
}) => {
  const columns = buildColumns({
    canManage,
    canFill,
    canApprove,
    onView,
    onEdit,
    onFill,
    onDownload,
    onDelete,
    onApprove,
    onReject,
  });
  return (
    <section className="flex h-full w-full min-h-0 flex-col">
      <DataTable
        columns={columns}
        data={documents}
        isLoading={isLoading}
        fillHeight
        pagination
        fixedHeader
        fixedHeaderScrollHeight="100%"
        sortIcon={<ChevronDown size={14} />}
        className="flex min-h-0 flex-1 flex-col"
        noDataComponent={<p className="py-8 text-sm text-gray-500">No documents found</p>}
      />
    </section>
  );
};

export default FddTable;
