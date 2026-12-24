import { Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import DataTable from "../../../../components/global/DataTable";
import toast from "react-hot-toast";
import DeleteModal from "../../../../components/modals/DeleteModal";
import {
  franchisorApi,
  useDeleteFranchisorMutation,
  useResendFranchisorInviteMutation,
  useUpdateFranchisorMutation,
} from "../../../../store/apis/admin/franchisor.apis";
import { useUpdateAccountStatusMutation } from "../../../../store/apis/shared/auth.apis";
import { USER_ROLES, USER_STATUSES } from "../../../../configs/constants";
import { useAuthUser } from "../../../../routes/useAuthUser";
import FranchisorAddEditModal from "../modals/FranchisorAddEditModal";
import FranchisorDetailsModal from "../modals/FranchisorDetailsModal";
import FranchisorAssignModeratorModal from "../modals/FranchisorAssignModeratorModal";
import buildColumns from "../utils/franchisorColumns";
import { isDeactivatedFranchisor } from "../utils/franchisorStatus";

// deactivated rows read as greyed out
const CONDITIONAL_ROW_STYLES = [
  { when: isDeactivatedFranchisor, style: { backgroundColor: "#f3f4f6", opacity: 0.55, filter: "grayscale(1)" } },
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
  const [franchisorToAssign, setFranchisorToAssign] = useState(null);
  const isActivating = isDeactivatedFranchisor(franchisorToToggle);

  // only the super admin assigns
  const { user: account } = useAuthUser();
  const isSuperAdmin = account?.role === USER_ROLES.ADMIN;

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
    isSuperAdmin,
    handleAssignModerator: setFranchisorToAssign,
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

      {franchisorToAssign && (
        <FranchisorAssignModeratorModal
          isOpen={Boolean(franchisorToAssign)}
          onClose={() => setFranchisorToAssign(null)}
          franchisor={franchisorToAssign}
        />
      )}

      <FranchisorDetailsModal
        isOpen={Boolean(viewFranchisorId)}
        onClose={() => setViewFranchisorId(null)}
        franchisorId={viewFranchisorId}
      />
    </section>
  );
};

export default FranchisorTable;
