import { Map } from "lucide-react";
import DataTable from "../DataTable";
import ActionMenu from "../../shared/ActionMenu";
import Button from "../../shared/Button";
import { preferredStatusOf } from "../../../utils/preferredLocationStatus";
import { formatDate } from "../../../utils/formatTime";

const ROWS_PER_PAGE = 5;
const ROWS_PER_PAGE_OPTIONS = [5, 10, 20];

const buildColumns = ({ onView }) => [
  {
    name: "Location",
    selector: (row) => row.franchiseName ?? "",
    sortable: true,
    cell: (row) => (
      <div className="min-w-0 py-1">
        <p className="wrap-break-word font-semibold text-subject">{row.franchiseName}</p>
        <p className="text-xs text-muted">
          {row.lat.toFixed(5)}, {row.lng.toFixed(5)}
        </p>
      </div>
    ),
  },
  {
    name: "City, State",
    selector: (row) => row.state ?? "",
    sortable: true,
    cell: (row) => <p className="wrap-break-word text-tablecell">{[row.city, row.state].filter(Boolean).join(", ") || "—"}</p>,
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
    selector: (row) => row.status,
    sortable: true,
    cell: (row) => {
      const { label, dot } = preferredStatusOf(row.status);
      return (
        <p className="flex items-center gap-2 whitespace-nowrap text-tablecell">
          <span className={`size-2 shrink-0 rounded-full ${dot}`} />
          {label}
        </p>
      );
    },
  },
  {
    name: "Requested On",
    selector: (row) => row.createdAt,
    sortable: true,
    cell: (row) => <p className="whitespace-nowrap text-tablecell">{formatDate(row.createdAt)}</p>,
  },
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu ariaLabel={`Actions for ${row.franchiseName}`}>
        <Button variant="menuItem" onClick={() => onView(row)}>
          <Map size={16} className="mt-0.5 shrink-0" />
          View Location
        </Button>
      </ActionMenu>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
  },
];

const PipelinePreferredLocationTable = ({ locations = [], isLoading = false, emptyText, onView }) => (
  <DataTable
    columns={buildColumns({ onView })}
    data={locations}
    isLoading={isLoading}
    emptyText={emptyText}
    variant="boxed"
    pagination
    paginationPerPage={ROWS_PER_PAGE}
    paginationRowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
    striped
  />
);

export default PipelinePreferredLocationTable;
