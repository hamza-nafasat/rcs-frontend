import { ChevronDown, Download, Eye } from "lucide-react";
import DataTable from "./DataTable";
import ActionMenu from "../shared/ActionMenu";
import Badge from "../shared/Badge";
import Button from "../shared/Button";
import { AGREEMENT_ACTIONS, agreementStatusOf } from "../../utils/agreementStatus";
import { formatClockTime, formatDate } from "../../utils/formatTime";

const PersonCell = ({ account }) => (
  <div className="min-w-0 py-1">
    <p className="wrap-break-word text-sm text-tertiary">{account?.fullName ?? "—"}</p>
    <p className="truncate text-xs text-muted" title={account?.email}>
      {account?.email}
    </p>
  </div>
);

const SignedCell = ({ signature }) =>
  signature ? (
    <div className="min-w-0 py-1">
      <p className="whitespace-nowrap text-sm text-tertiary">{formatDate(signature.signedAt)}</p>
      <p className="whitespace-nowrap text-xs text-muted">{formatClockTime(signature.signedAt)}</p>
    </div>
  ) : (
    <p className="text-sm text-muted">Not signed</p>
  );

const buildColumns = ({ showPeople, actionsOf, onView, onDownload, onAction }) => [
  {
    name: "Franchisee",
    selector: (row) => row.applicant?.fullName ?? "",
    sortable: true,
    omit: !showPeople,
    cell: (row) => <PersonCell account={row.applicant} />,
  },
  {
    name: "Franchisor",
    selector: (row) => row.franchisor?.fullName ?? "",
    sortable: true,
    omit: !showPeople,
    cell: (row) => <PersonCell account={row.franchisor} />,
  },
  {
    name: "Title",
    selector: (row) => row.title,
    sortable: true,
    cell: (row) => (
      <div className="min-w-0 py-1">
        <p className="wrap-break-word text-sm text-tertiary">{row.title}</p>
        <p className="wrap-break-word text-xs text-muted">Sent {formatDate(row.createdAt)}</p>
      </div>
    ),
  },
  {
    name: "Status",
    selector: (row) => agreementStatusOf(row.status).label,
    sortable: true,
    minWidth: "190px",
    cell: (row) => {
      const { label, color } = agreementStatusOf(row.status);
      return <Badge text={label} dotColor={color} className="whitespace-nowrap" />;
    },
  },
  {
    name: "Franchisee Signed",
    selector: (row) => row.franchiseeSignature?.signedAt ?? "",
    sortable: true,
    cell: (row) => <SignedCell signature={row.franchiseeSignature} />,
  },
  {
    name: "Franchisor Signed",
    selector: (row) => row.franchisorSignature?.signedAt ?? "",
    sortable: true,
    cell: (row) => <SignedCell signature={row.franchisorSignature} />,
  },
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu>
        <Button variant="menuItem" onClick={() => onView(row)}>
          <Eye size={16} className="mt-0.5 shrink-0" />
          View
        </Button>

        {actionsOf(row).map((action) => {
          const { label, icon: Icon, isDanger } = AGREEMENT_ACTIONS[action];
          return (
            <Button key={action} variant={isDanger ? "menuItemDanger" : "menuItem"} onClick={() => onAction(action, row)}>
              <Icon size={16} className="mt-0.5 shrink-0" />
              {label}
            </Button>
          );
        })}

        <Button variant="menuItem" onClick={() => onDownload(row)}>
          <Download size={16} className="mt-0.5 shrink-0" />
          Download
        </Button>
      </ActionMenu>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
  },
];

// a page fills, a section grows
const AgreementTable = ({
  agreements = [],
  isLoading = false,
  showPeople = true,
  fillHeight = true,
  emptyText = "No agreements found",
  actionsOf,
  onView,
  onDownload,
  onAction,
}) => (
  <section className="flex h-full min-h-0 w-full flex-col">
    <DataTable
      columns={buildColumns({ showPeople, actionsOf, onView, onDownload, onAction })}
      data={agreements}
      isLoading={isLoading}
      emptyText={emptyText}
      fillHeight={fillHeight}
      pagination
      fixedHeader={fillHeight}
      fixedHeaderScrollHeight="100%"
      sortIcon={<ChevronDown size={14} />}
      className="flex min-h-0 flex-1 flex-col"
    />
  </section>
);

export default AgreementTable;
