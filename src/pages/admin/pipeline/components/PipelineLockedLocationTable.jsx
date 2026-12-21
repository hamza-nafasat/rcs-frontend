import { LockOpen, Map } from "lucide-react";
import DataTable from "../../../../components/global/DataTable";
import ActionMenu from "../../../../components/shared/ActionMenu";
import Button from "../../../../components/shared/Button";
import { formatPhone } from "../../../../utils/formatPhone";
import { formatDate } from "../../../../utils/formatTime";

const ROWS_PER_PAGE = 5;
const ROWS_PER_PAGE_OPTIONS = [5, 10, 20];

const TwoLineCell = ({ text, detail }) => (
  <div className="min-w-0 py-1">
    <p className="wrap-break-word text-tablecell">{text || "—"}</p>
    {detail && <p className="wrap-break-word text-xs text-muted">{detail}</p>}
  </div>
);

const buildColumns = ({ onView, onRelease }) => [
  {
    name: "Location",
    selector: (row) => row.number,
    sortable: true,
    cell: (row) => (
      <div className="min-w-0 py-1">
        <p className="font-semibold text-subject">Location {row.number}</p>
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
    name: "Locked By",
    selector: (row) => row.lockedByName ?? "",
    sortable: true,
    // only the owner or main admin edits
    cell: (row) => <TwoLineCell text={row.lockedByName} detail={!row.canManage && "View only for you"} />,
  },
  {
    name: "Locked On",
    selector: (row) => row.createdAt,
    sortable: true,
    cell: (row) => <p className="whitespace-nowrap text-tablecell">{formatDate(row.createdAt)}</p>,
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
        {row.canManage && (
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

const PipelineLockedLocationTable = ({ locks = [], isLoading = false, onView, onRelease }) => (
  <DataTable
    columns={buildColumns({ onView, onRelease })}
    // the number stays while sorting
    data={locks.map((lock, index) => ({ ...lock, number: index + 1 }))}
    isLoading={isLoading}
    emptyText="No locations locked yet"
    variant="boxed"
    pagination
    paginationPerPage={ROWS_PER_PAGE}
    paginationRowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
    striped
  />
);

export default PipelineLockedLocationTable;
