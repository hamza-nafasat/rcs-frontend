import { useState } from "react";
import { UserCog } from "lucide-react";
import toast from "react-hot-toast";
import DeleteModal from "../../../../components/modals/DeleteModal";
import Select from "../../../../components/shared/Select";
import { useAssignFranchisorModeratorMutation } from "../../../../store/apis/admin/franchisor.apis";
import { useGetAllModeratorsQuery } from "../../../../store/apis/shared/moderator.apis";

// empty means super admin only
const UNASSIGNED = { value: "", label: "Unassigned (Super Admin only)" };

const FranchisorAssignModeratorModal = ({ isOpen, onClose, franchisor }) => {
  const [moderatorId, setModeratorId] = useState(franchisor?.assignedModerator?._id ?? "");
  const { data, isLoading } = useGetAllModeratorsQuery(undefined, { skip: !isOpen });
  const [assignModerator, { isLoading: isSaving }] = useAssignFranchisorModeratorMutation();
  if (!isOpen) return null;

  const options = [
    UNASSIGNED,
    ...(data?.data ?? []).map((moderator) => ({
      value: moderator?._id,
      label: `${moderator?.fullName} (${moderator?.email})`,
    })),
  ];

  const handleSave = async () => {
    try {
      const response = await assignModerator({ id: franchisor?._id, moderatorId: moderatorId || null }).unwrap();
      toast.success(response?.message);
      onClose();
    } catch (error) {
      console.error("Assign moderator error:", error);
    }
  };

  return (
    <DeleteModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleSave}
      icon={<UserCog size={26} />}
      heading="Assign Moderator"
      text={`The moderator sees only ${franchisor?.restaurantName ?? "this franchisor"} and its franchisees, and gets its alerts.`}
      confirmText="Save"
      isLoading={isSaving}
      isDisabled={moderatorId === (franchisor?.assignedModerator?._id ?? "")}
    >
      <Select
        label="Moderator"
        name="moderatorId"
        value={moderatorId}
        onChange={(event) => setModeratorId(event.target.value)}
        options={options}
        isLoading={isLoading}
        searchable
        menuClassName="text-left"
        labelClassName="text-left"
      />
    </DeleteModal>
  );
};

export default FranchisorAssignModeratorModal;
