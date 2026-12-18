import { Eye, Pencil, Power, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import DataTable from "../../../../components/global/DataTable";
import toast from "react-hot-toast";
import DeleteModal from "../../../../components/modals/DeleteModal";
import Avatar from "../../../../components/shared/Avatar";
import Button from "../../../../components/shared/Button";
import ActionMenu from "../../../../components/shared/ActionMenu";
import ProgressBar from "../../../../components/shared/ProgressBar";
import {
  franchisorApi,
  useDeleteFranchisorMutation,
  useResendFranchisorInviteMutation,
  useUpdateFranchisorMutation,
} from "../../../../store/apis/admin/franchisor.apis";
import { useUpdateAccountStatusMutation } from "../../../../store/apis/shared/auth.apis";
import { USER_STATUSES } from "../../../../configs/constants";
import FranchisorAddEditModal from "../modals/FranchisorAddEditModal";
import FranchisorDetailsModal from "../modals/FranchisorDetailsModal";
import {
  FRANCHISOR_STATUS,
  FDD_COVERAGE_STATUS,
  getFranchisorStatus,
  getFddCoverage,
  isDeactivatedFranchisor,
} from "../utils/franchisorStatus";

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
  { when: isDeactivatedFranchisor, style: { backgroundColor: "#f3f4f6", opacity: 0.55, filter: "grayscale(1)" } },
];

const buildColumns = ({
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
    cell: (row) => <StatusPill {...(FRANCHISOR_STATUS[getFranchisorStatus(row)] ?? FRANCHISOR_STATUS.pending)} />,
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

const FranchisorTable = ({ className, franchisors = [], isLoading = false }) => {
  const [updateFranchisor, { isLoading: isUpdating }] = useUpdateFranchisorMutation();
  const dispatch = useDispatch();
  const [updateAccountStatus, { isLoading: isTogglingStatus }] = useUpdateAccountStatusMutation();
  const [resendFranchisorInvite] = useResendFranchisorInviteMutation();
  const [franchisorToEdit, setFranchisorToEdit] = useState(null);
  const [viewFranchisorId, setViewFranchisorId] = useState(null);
  const [franchisorToToggle, setFranchisorToToggle] = useState(null);
  const [franchisorToDelete, setFranchisorToDelete] = useState(null);
  const [deleteFranchisor, { isLoading: isDeleting }] = useDeleteFranchisorMutation();
  const isActivating = isDeactivatedFranchisor(franchisorToToggle);

  const handleViewFranchisor = (franchisor) => setViewFranchisorId(franchisor?._id);

  const handleEditFranchisor = (franchisor) => setFranchisorToEdit(franchisor);

  const handleUpdateFranchisor = async (formData) => {
    try {
      const response = await updateFranchisor({ id: franchisorToEdit?._id, ...formData }).unwrap();
      toast.success(response?.message);
      setFranchisorToEdit(null);
    } catch (error) {
      console.error("Update franchisor error:", error);
    }
  };

  const handleDeleteFranchisor = async () => {
    try {
      const response = await deleteFranchisor(franchisorToDelete?._id).unwrap();
      toast.success(response?.message);
      setFranchisorToDelete(null);
    } catch (error) {
      console.error("Delete franchisor error:", error);
    }
  };

  const handleToggleStatus = async () => {
    try {
      const status = isActivating ? USER_STATUSES.ACTIVE : USER_STATUSES.INACTIVE;
      await updateAccountStatus({ id: franchisorToToggle?.account?._id, status }).unwrap();
      dispatch(franchisorApi.util.invalidateTags(["Franchisors", { type: "singleFranchisor", id: franchisorToToggle?._id }]));
      toast.success(isActivating ? "Franchisor Activated Successfully" : "Franchisor Deactivated Successfully");
      setFranchisorToToggle(null);
    } catch (error) {
      console.error("Update franchisor status error:", error);
    }
  };

  const handleResendInvite = async (franchisor) => {
    try {
      const response = await resendFranchisorInvite(franchisor?._id).unwrap();
      toast.success(response?.message);
    } catch (error) {
      console.error("Resend invite error:", error);
    }
  };

  const columns = buildColumns({
    handleEditFranchisor,
    handleViewFranchisor,
    handleResendInvite,
    setFranchisorToToggle,
    setFranchisorToDelete,
  });
  return (
    <section className={className}>
      <DataTable
        columns={columns}
        data={franchisors}
        isLoading={isLoading}
        conditionalRowStyles={CONDITIONAL_ROW_STYLES}
        pagination
      />
      {franchisorToEdit && (
        <FranchisorAddEditModal
          isOpen={Boolean(franchisorToEdit)}
          onClose={() => setFranchisorToEdit(null)}
          onSubmit={handleUpdateFranchisor}
          isSubmitting={isUpdating}
          initialData={{
            restaurantName: franchisorToEdit?.restaurantName,
            franchisorEmail: franchisorToEdit?.account?.email,
            firstName: franchisorToEdit?.account?.firstName,
            lastName: franchisorToEdit?.account?.lastName,
            restaurantStates: franchisorToEdit?.restaurantStates,
          }}
          mode="edit"
        />
      )}

      <DeleteModal
        isOpen={Boolean(franchisorToToggle)}
        onClose={() => setFranchisorToToggle(null)}
        onConfirm={handleToggleStatus}
        icon={<Power size={26} />}
        heading={isActivating ? "Activate Franchisor" : "Deactivate Franchisor"}
        text={
          isActivating
            ? `Activate ${franchisorToToggle?.restaurantName ?? "this franchisor"}? They and their moderators can sign in again.`
            : `Deactivate ${franchisorToToggle?.restaurantName ?? "this franchisor"}? They and their moderators will not be able to sign in until activated again.`
        }
        confirmText={isActivating ? "Activate" : "Deactivate"}
        isLoading={isTogglingStatus}
      />

      <DeleteModal
        isOpen={Boolean(franchisorToDelete)}
        onClose={() => setFranchisorToDelete(null)}
        onConfirm={handleDeleteFranchisor}
        icon={<Trash2 size={26} />}
        heading="Delete Franchisor"
        text={`Are you sure you want to delete ${franchisorToDelete?.restaurantName ?? "this franchisor"}? Their invite link will stop working. This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />

      <FranchisorDetailsModal
        isOpen={Boolean(viewFranchisorId)}
        onClose={() => setViewFranchisorId(null)}
        franchisorId={viewFranchisorId}
      />
    </section>
  );
};

export default FranchisorTable;
