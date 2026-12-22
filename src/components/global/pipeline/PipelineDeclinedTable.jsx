import { Mail, MapPin } from "lucide-react";
import DataTable from "../DataTable";
import Avatar from "../../shared/Avatar";
import Button from "../../shared/Button";
import { formatPhone } from "../../../utils/formatPhone";
import { formatDate } from "../../../utils/formatTime";

// where the applicant stands now
const statusOf = ({ notifiedAt, isStateOpen }) => {
  if (notifiedAt) return { label: `Notified ${formatDate(notifiedAt)}`, color: "#16a34a" };
  if (isStateOpen) return { label: "Awaiting Notification", color: "#a86f00" };
  return { label: "State Not Open", color: "#6b7280" };
};

const buildColumns = ({ showBrand, onNotify }) => [
  {
    name: "Applicant",
    selector: (row) => row?.fullName ?? "",
    sortable: true,
    cell: (row) => (
      <div className="flex min-w-0 items-center gap-3 py-1">
        <Avatar name={row?.fullName} size={36} rounded="rounded-lg" />
        <div className="min-w-0">
          <p className="wrap-break-word font-medium text-tertiary">{row?.fullName}</p>
          <p className="truncate text-xs text-muted" title={row?.email}>
            {row?.email}
          </p>
        </div>
      </div>
    ),
  },
  {
    name: "Phone",
    selector: (row) => formatPhone(row?.phone) || "—",
  },
  ...(showBrand ? [{ name: "Brand", selector: (row) => row?.brandName ?? "—", sortable: true }] : []),
  {
    name: "Location",
    selector: (row) => row?.state ?? "",
    sortable: true,
    cell: (row) => (
      <div className="flex items-center gap-1.5 text-secondary">
        <MapPin size={14} className="shrink-0 text-muted" />
        <span className="min-w-0 wrap-break-word">{[row?.city, row?.state].filter(Boolean).join(", ")}</span>
      </div>
    ),
  },
  {
    name: "Declined On",
    selector: (row) => row?.declinedAt,
    sortable: true,
    cell: (row) => <span className="text-secondary">{formatDate(row?.declinedAt)}</span>,
  },
  {
    name: "Status",
    selector: (row) => statusOf(row).label,
    sortable: true,
    cell: (row) => {
      const { label, color } = statusOf(row);
      return (
        <span className="inline-flex items-center gap-2 text-xs" style={{ color }}>
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          {label}
        </span>
      );
    },
  },
  ...(onNotify
    ? [
        {
          name: "Action",
          cell: (row) => {
            const canNotify = row?.isStateOpen && !row?.notifiedAt;

            return (
              <Button
                variant={canNotify ? "primary" : "bare"}
                size="sm"
                icon={<Mail size={14} />}
                isDisabled={!canNotify}
                onClick={() => onNotify(row)}
                aria-label={`Notify ${row?.fullName}`}
                className={`text-xs font-medium ${canNotify ? "" : "bg-gray-200 text-secondary"}`}
              >
                Notify
              </Button>
            );
          },
        },
      ]
    : []),
];

const PipelineDeclinedTable = ({
  applications = [],
  isLoading = false,
  showBrand = false,
  onNotify,
  // a short preview needs no pages
  isPaginated = true,
  className = "",
}) => (
  <section className={`overflow-hidden rounded-2xl border color-border bg-white ${className}`}>
    <DataTable
      columns={buildColumns({ showBrand, onNotify })}
      data={applications}
      isLoading={isLoading}
      variant="plain"
      pagination={isPaginated}
      emptyText="No declined applications found"
    />
  </section>
);

export default PipelineDeclinedTable;
