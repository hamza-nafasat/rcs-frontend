import { Eye, MoreHorizontal, Pencil, Power, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import DataTable from "../../../../components/global/DataTable";
import toast from "react-hot-toast";
import DeleteModal from "../../../../components/modals/DeleteModal";
import Avatar from "../../../../components/shared/Avatar";
import Button from "../../../../components/shared/Button";
import Dropdown from "../../../../components/shared/Dropdown";
import ProgressBar from "../../../../components/shared/ProgressBar";
import {
  clientApi,
  useDeleteClientMutation,
  useResendClientInviteMutation,
  useUpdateClientMutation,
} from "../../../../store/apis/admin/client.apis";
import { useUpdateAccountStatusMutation } from "../../../../store/apis/shared/auth.apis";
import { USER_STATUSES } from "../../../../configs/constants";
import ClientAddEditModal from "../modals/ClientAddEditModal";
import ClientDetailsModal from "../modals/ClientDetailsModal";
import {
  CLIENT_STATUS,
  FDD_COVERAGE_STATUS,
  getClientStatus,
  getFddCoverage,
  isDeactivatedClient,
} from "../utils/clientStatus";

const HEALTH_COLORS = [
  { min: 80, color: "#22C55E" },
  { min: 60, color: "#FBBF24" },
  { min: 0, color: "#EF4444" },
];

const getHealthColor = (score) => HEALTH_COLORS.find(({ min }) => score >= min).color;

const StatusPill = ({ label, pill, dot }) => (
  <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${pill}`}>
    <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
    {label}
  </span>
);

// deactivated rows read as greyed out
const CONDITIONAL_ROW_STYLES = [
  { when: isDeactivatedClient, style: { backgroundColor: "#f3f4f6", opacity: 0.55, filter: "grayscale(1)" } },
];

const buildColumns = ({
  handleEditClient,
  handleViewClient,
  handleResendInvite,
  setClientToToggle,
  setClientToDelete,
}) => [
  {
    name: "Restaurant",
    selector: (row) => row.restaurantName,
    sortable: true,
    minWidth: "220px",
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
    selector: (row) => CLIENT_STATUS[getClientStatus(row)]?.label,
    sortable: true,
    cell: (row) => <StatusPill {...(CLIENT_STATUS[getClientStatus(row)] ?? CLIENT_STATUS.pending)} />,
  },
  {
    name: "FDD",
    selector: (row) => FDD_COVERAGE_STATUS[getFddCoverage(row)]?.label,
    sortable: true,
    cell: (row) => <StatusPill {...(FDD_COVERAGE_STATUS[getFddCoverage(row)] ?? FDD_COVERAGE_STATUS.incomplete)} />,
  },
  {
    name: "Health Score",
    selector: (row) => row.healthScore ?? -1,
    sortable: true,
    minWidth: "160px",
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

  {
    name: "Actions",
    cell: (row) => (
      <div className="flex justify-end">
        <Dropdown
          align="right"
          portalClassName="max-w-12"
          trigger={
            <Button variant="menuTrigger">
              <MoreHorizontal size={18} />
            </Button>
          }
        >
          <Button variant="menuItem" onClick={() => handleEditClient(row)}>
            <Pencil size={16} className="mt-0.5" />
            Edit
          </Button>
          <Button variant="menuItem" onClick={() => handleViewClient(row)}>
            <Eye size={16} className="mt-0.5" />
            View
          </Button>
          {getClientStatus(row) === "invited" && (
            <Button variant="menuItem" onClick={() => handleResendInvite(row)}>
              <Send size={14} className="mt-0.5" />
              Resend Invite
            </Button>
          )}

          {getClientStatus(row) === "invited" && (
            <Button variant="menuItemDanger" onClick={() => setClientToDelete(row)}>
              <Trash2 size={16} className="shrink-0" />
              Delete
            </Button>
          )}

          {getClientStatus(row) !== "invited" && (
            <Button
              variant={isDeactivatedClient(row) ? "menuItem" : "menuItemDanger"}
              onClick={() => setClientToToggle(row)}
            >
              <Power size={16} className="shrink-0" />
              {isDeactivatedClient(row) ? "Activate" : "Deactivate"}
            </Button>
          )}
        </Dropdown>
      </div>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
    button: true,
  },
];

const ClientTable = ({ className, clients = [], isLoading = false }) => {
  const [updateClient, { isLoading: isUpdating }] = useUpdateClientMutation();
  const dispatch = useDispatch();
  const [updateAccountStatus, { isLoading: isTogglingStatus }] = useUpdateAccountStatusMutation();
  const [resendClientInvite] = useResendClientInviteMutation();
  const [clientToEdit, setClientToEdit] = useState(null);
  const [viewClientId, setViewClientId] = useState(null);
  const [clientToToggle, setClientToToggle] = useState(null);
  const [clientToDelete, setClientToDelete] = useState(null);
  const [deleteClient, { isLoading: isDeleting }] = useDeleteClientMutation();
  const isActivating = isDeactivatedClient(clientToToggle);

  const handleViewClient = (client) => setViewClientId(client?._id);

  const handleEditClient = (client) => setClientToEdit(client);

  const handleUpdateClient = async (formData) => {
    try {
      const response = await updateClient({ id: clientToEdit?._id, ...formData }).unwrap();
      toast.success(response?.message);
      setClientToEdit(null);
    } catch (error) {
      console.error("Update client error:", error);
    }
  };

  const handleDeleteClient = async () => {
    try {
      const response = await deleteClient(clientToDelete?._id).unwrap();
      toast.success(response?.message);
      setClientToDelete(null);
    } catch (error) {
      console.error("Delete client error:", error);
    }
  };

  const handleToggleStatus = async () => {
    try {
      const status = isActivating ? USER_STATUSES.ACTIVE : USER_STATUSES.INACTIVE;
      await updateAccountStatus({ id: clientToToggle?.account?._id, status }).unwrap();
      dispatch(clientApi.util.invalidateTags(["Clients", { type: "singleClient", id: clientToToggle?._id }]));
      toast.success(isActivating ? "Franchisor Activated Successfully" : "Franchisor Deactivated Successfully");
      setClientToToggle(null);
    } catch (error) {
      console.error("Update franchisor status error:", error);
    }
  };

  const handleResendInvite = async (client) => {
    try {
      const response = await resendClientInvite(client?._id).unwrap();
      toast.success(response?.message);
    } catch (error) {
      console.error("Resend invite error:", error);
    }
  };

  const columns = buildColumns({
    handleEditClient,
    handleViewClient,
    handleResendInvite,
    setClientToToggle,
    setClientToDelete,
  });
  return (
    <section className={className}>
      <DataTable
        columns={columns}
        data={clients}
        isLoading={isLoading}
        conditionalRowStyles={CONDITIONAL_ROW_STYLES}
        pagination
      />
      {clientToEdit && (
        <ClientAddEditModal
          isOpen={Boolean(clientToEdit)}
          onClose={() => setClientToEdit(null)}
          onSubmit={handleUpdateClient}
          isSubmitting={isUpdating}
          initialData={{
            restaurantName: clientToEdit?.restaurantName,
            clientEmail: clientToEdit?.account?.email,
            firstName: clientToEdit?.account?.firstName,
            lastName: clientToEdit?.account?.lastName,
            restaurantStates: clientToEdit?.restaurantStates,
          }}
          mode="edit"
        />
      )}

      <DeleteModal
        isOpen={Boolean(clientToToggle)}
        onClose={() => setClientToToggle(null)}
        onConfirm={handleToggleStatus}
        icon={<Power size={26} />}
        heading={isActivating ? "Activate Franchisor" : "Deactivate Franchisor"}
        text={
          isActivating
            ? `Activate ${clientToToggle?.restaurantName ?? "this franchisor"}? They and their moderators can sign in again.`
            : `Deactivate ${clientToToggle?.restaurantName ?? "this franchisor"}? They and their moderators will not be able to sign in until activated again.`
        }
        confirmText={isActivating ? "Activate" : "Deactivate"}
        isLoading={isTogglingStatus}
      />

      <DeleteModal
        isOpen={Boolean(clientToDelete)}
        onClose={() => setClientToDelete(null)}
        onConfirm={handleDeleteClient}
        icon={<Trash2 size={26} />}
        heading="Delete Franchisor"
        text={`Are you sure you want to delete ${clientToDelete?.restaurantName ?? "this franchisor"}? Their invite link will stop working. This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />

      <ClientDetailsModal
        isOpen={Boolean(viewClientId)}
        onClose={() => setViewClientId(null)}
        clientId={viewClientId}
      />
    </section>
  );
};

export default ClientTable;
