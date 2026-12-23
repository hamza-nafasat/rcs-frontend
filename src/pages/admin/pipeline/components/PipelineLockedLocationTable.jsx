import { LockOpen, Map } from "lucide-react";
import DataTable from "../../../../components/global/DataTable";
import ActionMenu from "../../../../components/shared/ActionMenu";
import Button from "../../../../components/shared/Button";
import { formatPhone } from "../../../../utils/formatPhone";
import { preferredStatusOf } from "../../../../utils/preferredLocationStatus";
import { formatDate } from "../../../../utils/formatTime";

const ROWS_PER_PAGE = 5;
const ROWS_PER_PAGE_OPTIONS = [5, 10, 20];

// an admin lock, not a request
const LOCK_STATUSES = {
  locked: { label: "Locked", dot: "bg-blue-500" },
  declined: { label: "Rejected", dot: "bg-red-500" },
};

const statusOf = (row) => {
  if (row.isRequest) return preferredStatusOf(row.status);
  return row.declinedAt ? LOCK_STATUSES.declined : LOCK_STATUSES.locked;
};

const TwoLineCell = ({ text, detail }) => (
  <div className="min-w-0 py-1">
    <p className="wrap-break-word text-tablecell">{text || "—"}</p>
    {detail && <p className="wrap-break-word text-xs text-muted">{detail}</p>}
  </div>
);

const buildColumns = ({ onView, onRelease }) => [
  {
    name: "Location",
    selector: (row) => row.title,
    sortable: true,
    cell: (row) => (
      <div className="min-w-0 py-1">
        <p className="wrap-break-word font-semibold text-subject">{row.title}</p>
        <p className="text-xs text-muted">
          {row.lat.toFixed(5)}, {row.lng.toFixed(5)}
        </p>
      </div>
    ),
  },
  {
    name: "State",
    selector: (row) => row.state ?? "",
    sortable: true,
    cell: (row) => <p className="wrap-break-word text-tablecell">{row.state || "—"}</p>,
  },
  {
    name: "Agent",
    selector: (row) => row.agentName ?? "",
    sortable: true,
    cell: (row) => <TwoLineCell text={row.agentName} detail={formatPhone(row.agentPhone)} />,
  },
  {
    name: "Note",
    selector: (row) => row.note ?? "",
    cell: (row) => (
      <p className="line-clamp-2 wrap-break-word text-tablecell" title={row.note}>
        {row.note || "—"}
      </p>
    ),
  },
  {
    name: "Status",
    selector: (row) => statusOf(row).label,
    sortable: true,
    cell: (row) => {
      const { label, dot } = statusOf(row);
      // the reason, if given
      const reason = row.declineReason ? `By franchisee: ${row.declineReason}` : row.isRequest && row.rejectReason;
      return (
        <div className="min-w-0 py-1">
          <p className="flex items-center gap-2 whitespace-nowrap text-tablecell">
            <span className={`size-2 shrink-0 rounded-full ${dot}`} />
            {label}
          </p>
          {reason && (
            <p className="line-clamp-2 wrap-break-word text-xs text-muted" title={reason}>
              {reason}
            </p>
          )}
        </div>
      );
    },
  },
  {
    name: "Added",
    selector: (row) => row.createdAt,
    sortable: true,
    // only the owner or main admin edits
    cell: (row) => (
      <TwoLineCell
        text={row.lockedByName}
        detail={[formatDate(row.createdAt), !row.isRequest && !row.canManage && "View only"].filter(Boolean).join(" · ")}
      />
    ),
  },
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu ariaLabel={`Actions for location ${row.number}`}>
        <Button variant="menuItem" onClick={() => onView(row)}>
          <Map size={16} className="mt-0.5 shrink-0" />
          View Location
        </Button>
        {row.canManage && !row.isRequest && (
          <Button variant="menuItemDanger" onClick={() => onRelease(row)}>
            <LockOpen size={16} className="mt-0.5 shrink-0" />
            Release Location
          </Button>
        )}
      </ActionMenu>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
  },
];

// requests read like locks
const toRequestRow = (request) => ({
  ...request,
  isRequest: true,
  title: request.franchiseName,
  lockedByName: request.applicantName,
});

const PipelineLockedLocationTable = ({ locks = [], requests = [], isLoading = false, onView, onRelease }) => (
  <DataTable
    columns={buildColumns({ onView, onRelease })}
    // the number stays while sorting
    data={[...locks.map((lock, index) => ({ ...lock, title: `Location ${index + 1}` })), ...requests.map(toRequestRow)]}
    isLoading={isLoading}
    emptyText="No locations locked or requested yet"
    variant="boxed"
    pagination
    paginationPerPage={ROWS_PER_PAGE}
    paginationRowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
    striped
  />
);

export default PipelineLockedLocationTable;
