import { Eye, Pencil, Power, Send, Trash2, UserCog } from "lucide-react";
import Button from "../../../../components/shared/Button";
import ActionMenu from "../../../../components/shared/ActionMenu";
import Avatar from "../../../../components/shared/Avatar";
import ProgressBar from "../../../../components/shared/ProgressBar";
import { FRANCHISOR_STATUS, FDD_COVERAGE_STATUS, getFranchisorStatus, getFddCoverage, isDeactivatedFranchisor } from "./franchisorStatus";

const HEALTH_COLORS = [
  { min: 80, color: "#22C55E" },
  { min: 60, color: "#FBBF24" },
  { min: 0, color: "#EF4444" },
];

const getHealthColor = (score) => HEALTH_COLORS.find(({ min }) => score >= min).color;

// a pill markup helper
const renderStatusPill = ({ label, pill, dot }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${pill}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    {label}
  </span>
);

// super admin sees who handles it
const ASSIGNED_COLUMN = {
  name: "Assigned To",
  selector: (row) => row?.assignedModerator?.fullName ?? "",
  sortable: true,
  cell: (row) => <span className="text-sm text-gray-700">{row?.assignedModerator?.fullName ?? "Super Admin only"}</span>,
};

const buildColumns = ({
  isSuperAdmin,
  handleAssignModerator,
  handleEditFranchisor,
  handleViewFranchisor,
  handleResendInvite,
  setFranchisorToToggle,
  setFranchisorToDelete,
}) => [
  {
    name: "Restaurant",
    selector: (row) => row.restaurantName,
    sortable: true,
    cell: (row) => (
      <div className="flex items-center gap-2">
        <Avatar name={row.restaurantName} size={32} rounded="rounded-md" color="#f2b233" />
        <div className="min-w-0">
          <p className="wrap-break-word text-sm text-gray-900">{row.restaurantName}</p>
          <p className="wrap-break-word text-xs text-gray-500">{row.restaurantCuisine}</p>
        </div>
      </div>
    ),
  },
  {
    name: "Owner",
    selector: (row) => row?.account?.fullName,
    sortable: true,
  },
  {
    name: "Email",
    selector: (row) => row.account?.email,
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => FRANCHISOR_STATUS[getFranchisorStatus(row)]?.label,
    sortable: true,
    cell: (row) => renderStatusPill(FRANCHISOR_STATUS[getFranchisorStatus(row)] ?? FRANCHISOR_STATUS.pending),
  },
  {
    name: "FDD",
    selector: (row) => FDD_COVERAGE_STATUS[getFddCoverage(row)]?.label,
    sortable: true,
    cell: (row) => renderStatusPill(FDD_COVERAGE_STATUS[getFddCoverage(row)] ?? FDD_COVERAGE_STATUS.incomplete),
  },
  {
    name: "Health Score",
    selector: (row) => row.healthScore ?? -1,
    sortable: true,
    cell: (row) =>
      row.healthScore == null ? (
        <span className="text-xs text-gray-500">—</span>
      ) : (
        <div className="flex w-full items-center gap-2">
          <ProgressBar value={row.healthScore} color={getHealthColor(row.healthScore)} />
          <span
            className="shrink-0 whitespace-nowrap text-xs font-medium"
            style={{ color: getHealthColor(row.healthScore) }}
          >
            {row.healthScore}%
          </span>
        </div>
      ),
  },
  ...(isSuperAdmin ? [ASSIGNED_COLUMN] : []),
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu>
        <Button variant="menuItem" onClick={() => handleEditFranchisor(row)}>
          <Pencil size={16} className="mt-0.5" />
          Edit
        </Button>
        <Button variant="menuItem" onClick={() => handleViewFranchisor(row)}>
          <Eye size={16} className="mt-0.5" />
          View
        </Button>
        {isSuperAdmin && (
          <Button variant="menuItem" onClick={() => handleAssignModerator(row)}>
            <UserCog size={16} className="mt-0.5" />
            Assign Moderator
          </Button>
        )}
        {getFranchisorStatus(row) === "invited" && (
          <Button variant="menuItem" onClick={() => handleResendInvite(row)}>
            <Send size={14} className="mt-0.5" />
            Resend Invite
          </Button>
        )}

        {getFranchisorStatus(row) === "invited" && (
          <Button variant="menuItemDanger" onClick={() => setFranchisorToDelete(row)}>
            <Trash2 size={16} className="shrink-0" />
            Delete
          </Button>
        )}

        {getFranchisorStatus(row) !== "invited" && (
          <Button
            variant={isDeactivatedFranchisor(row) ? "menuItem" : "menuItemDanger"}
            onClick={() => setFranchisorToToggle(row)}
          >
            <Power size={16} className="shrink-0" />
            {isDeactivatedFranchisor(row) ? "Activate" : "Deactivate"}
          </Button>
        )}
      </ActionMenu>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
  },
];

export default buildColumns;
