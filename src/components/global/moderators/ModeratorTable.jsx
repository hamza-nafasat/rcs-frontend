import { useState } from "react";
import DataTable from "../DataTable";
import toast from "react-hot-toast";
import { ChevronDown } from "lucide-react";
import DeleteModal from "../../modals/DeleteModal";
import ModeratorAddEditModal from "../../modals/ModeratorAddEditModal";
import ModeratorDetailsModal from "../../modals/ModeratorDetailsModal";
import { useDeleteModeratorMutation, useUpdateModeratorMutation } from "../../../store/apis/shared/moderator.apis";
import buildColumns from "./moderatorColumns";

const ModeratorTable = ({ moderators = [], isLoading = false, isReadOnly = false }) => {
  const [updateModerator, { isLoading: isUpdating }] = useUpdateModeratorMutation();
  const [deleteModerator, { isLoading: isDeleting }] = useDeleteModeratorMutation();
  const [viewMember, setViewMember] = useState(null);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [memberToEdit, setMemberToEdit] = useState(null);

  const handleUpdateMember = async (formData) => {
    try {
      const response = await updateModerator({ id: memberToEdit?._id, ...formData }).unwrap();
      toast.success(response?.message);
      setMemberToEdit(null);
    } catch (error) {
      console.error("Update moderator error:", error);
    }
  };

  const handleConfirmRemove = async () => {
    try {
      const response = await deleteModerator(memberToRemove?._id).unwrap();
      toast.success(response?.message);
      setMemberToRemove(null);
    } catch (error) {
      console.error("Delete moderator error:", error);
    }
  };

  const columns = buildColumns({ isReadOnly, setMemberToEdit, setViewMember, setMemberToRemove });
  return (
    <section className="flex h-full w-full min-h-0 flex-col">
      <DataTable
        columns={columns}
        data={moderators}
        isLoading={isLoading}
        fillHeight
        pagination
        fixedHeader
        fixedHeaderScrollHeight="100%"
        sortIcon={<ChevronDown size={14} />}
        className="flex min-h-0 flex-1 flex-col"
      />

      {memberToEdit && (
        <ModeratorAddEditModal
          isOpen={Boolean(memberToEdit)}
          onClose={() => setMemberToEdit(null)}
          onSubmit={handleUpdateMember}
          isSubmitting={isUpdating}
          initialData={memberToEdit}
          mode="edit"
        />
      )}

      <ModeratorDetailsModal
        isOpen={Boolean(viewMember)}
        onClose={() => setViewMember(null)}
        member={viewMember}
        isReadOnly={isReadOnly}
        onEdit={(member) => {
          setViewMember(null);
          setMemberToEdit(member);
        }}
        onRemove={(member) => {
          setViewMember(null);
          setMemberToRemove(member);
        }}
      />

      <DeleteModal
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleConfirmRemove}
        heading="Remove Team Member"
        text={`Are you sure you want to remove ${memberToRemove?.fullName ?? "this team member"}? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />
    </section>
  );
};

export default ModeratorTable;
