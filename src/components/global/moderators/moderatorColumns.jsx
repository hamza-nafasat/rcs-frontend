import { Eye, Pencil, Trash2 } from "lucide-react";
import Avatar from "../../shared/Avatar";
import Button from "../../shared/Button";
import ActionMenu from "../../shared/ActionMenu";
import { MODERATOR_STATUS } from "../../../utils/moderatorStatus";

const MEMBER_COLUMN = {
  name: "Member",
  selector: (row) => row.fullName,
  sortable: true,
  cell: (row) => (
    <div className="flex min-w-0 items-center gap-2">
      <Avatar name={row.fullName} src={row.image?.url} size={32} rounded="rounded-lg" color="#f2b233" />
      <div className="min-w-0">
        <p className="wrap-break-word text-sm text-gray-900">{row.fullName}</p>
        <p className="truncate text-xs text-gray-500" title={row.email}>
          {row.email}
        </p>
      </div>
    </div>
  ),
};

const ROLE_COLUMN = {
  name: "Role",
  selector: () => "Team Member",
};

// whose moderator it is
const FRANCHISOR_COLUMN = {
  name: "Franchisor",
  selector: (row) => row.restaurantName ?? "",
  sortable: true,
  cell: (row) => <span className="min-w-0 wrap-break-word">{row.restaurantName ?? "—"}</span>,
};

const STATUS_COLUMN = {
  name: "Status",
  selector: (row) => row.status,
  sortable: true,
  cell: (row) => {
    const { label, pill, dot } = MODERATOR_STATUS[row.status] ?? MODERATOR_STATUS.inactive;

    return (
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${pill}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        {label}
      </span>
    );
  },
};

const JOINED_COLUMN = {
  name: "Joined",
  selector: (row) => row.createdAt,
  sortable: true,
  cell: (row) => new Date(row.createdAt).toLocaleDateString(),
};

// view only hides edit and delete
const buildColumns = ({ isReadOnly, setMemberToEdit, setViewMember, setMemberToRemove }) => [
  MEMBER_COLUMN,
  isReadOnly ? FRANCHISOR_COLUMN : ROLE_COLUMN,
  STATUS_COLUMN,
  JOINED_COLUMN,
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu>
        {!isReadOnly && (
          <Button variant="menuItem" onClick={() => setMemberToEdit(row)}>
            <Pencil size={16} className="mt-0.5" />
            Edit
          </Button>
        )}
        <Button variant="menuItem" onClick={() => setViewMember(row)}>
          <Eye size={16} className="mt-0.5" />
          View
        </Button>
        {!isReadOnly && (
          <Button variant="menuItemDanger" onClick={() => setMemberToRemove(row)}>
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

export default buildColumns;
