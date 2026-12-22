import DataTable from "../../../../components/global/DataTable";
import { Eye, FileText, MapPin } from "lucide-react";
import Avatar from "../../../../components/shared/Avatar";
import Badge from "../../../../components/shared/Badge";
import Button from "../../../../components/shared/Button";
import ActionMenu from "../../../../components/shared/ActionMenu";
import { franchiseStatusOf } from "../../../../utils/franchiseStatus";
import { canReviewFill, signStatusOf } from "../../../../utils/fddFill";
import { titleCase } from "../../../../utils/titleCase";

const fullName = (row) => `${row?.firstName ?? ""} ${row?.lastName ?? ""}`.trim() || "—";

const FRANCHISOR_COLUMN = {
  name: "Franchisor",
  selector: (row) => row?.franchisorName ?? "",
  sortable: true,
  cell: (row) => <span className="min-w-0 wrap-break-word text-tablecell">{row?.franchisorName ?? "—"}</span>,
};

const buildColumns = ({ onView, onViewFdd, showFranchisor }) => [
  {
    name: "Applicant",
    selector: (row) => fullName(row),
    sortable: true,
    cell: (row) => (
      <div className="flex min-w-0 items-center gap-3 py-1">
        <Avatar name={fullName(row)} size={34} rounded="rounded-lg" />
        <div className="min-w-0">
          <p className="wrap-break-word font-medium text-tertiary">{fullName(row)}</p>
          <p className="truncate text-xs text-muted" title={row?.email}>
            {row?.email}
          </p>
        </div>
      </div>
    ),
  },
  ...(showFranchisor ? [FRANCHISOR_COLUMN] : []),
  {
    name: "Location",
    selector: (row) => row?.city ?? "",
    sortable: true,
    cell: (row) => {
      const location = [row?.city, titleCase(row?.state)].filter(Boolean).join(", ");
      if (!location) return <span className="text-muted">—</span>;

      return (
        <span className="flex min-w-0 items-center gap-1.5 text-tablecell">
          <MapPin size={14} className="shrink-0 text-muted" />
          <span className="min-w-0 wrap-break-word">{location}</span>
        </span>
      );
    },
  },
  {
    name: "FDD Status",
    selector: (row) => row?.fddWait?.status ?? "not_signed",
    sortable: true,
    cell: (row) => {
      const { label, color } = signStatusOf(row?.fddWait);
      return <Badge text={label} dotColor={color} />;
    },
  },
  {
    name: "Franchise Status",
    selector: (row) => row?.franchiseStatus,
    sortable: true,
    cell: (row) => {
      const { label, color } = franchiseStatusOf(row?.franchiseStatus);
      return <Badge text={label} dotColor={color} />;
    },
  },
  {
    name: "Applied On",
    selector: (row) => row?.createdAt,
    sortable: true,
    cell: (row) => <span className="text-tablecell">{new Date(row?.createdAt).toLocaleDateString()}</span>,
  },
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu ariaLabel={`Actions for ${fullName(row)}`}>
        <Button variant="menuItem" onClick={() => onView?.(row)}>
          <Eye size={16} className="mt-0.5" />
          View
        </Button>

        {/* the signed copy is judged after the wait */}
        {canReviewFill(row?.fddWait) && (
          <Button variant="menuItem" onClick={() => onViewFdd?.(row)}>
            <FileText size={16} className="mt-0.5" />
            View FDD
          </Button>
        )}
      </ActionMenu>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
  },
];

const FranchiseeTable = ({
  franchisees = [],
  isLoading = false,
  showFranchisor = false,
  onView,
  onViewFdd,
  className = "",
}) => (
  <section className={className}>
    <DataTable
      columns={buildColumns({ onView, onViewFdd, showFranchisor })}
      data={franchisees}
      isLoading={isLoading}
      variant="boxed"
      pagination
      striped
      noDataComponent={<p className="py-8 text-sm text-secondary">No applicants yet</p>}
    />
  </section>
);

export default FranchiseeTable;
