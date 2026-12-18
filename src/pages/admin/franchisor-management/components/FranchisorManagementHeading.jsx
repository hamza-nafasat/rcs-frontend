import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import Button from "../../../../components/shared/Button";
import FranchisorAddEditModal from "../modals/FranchisorAddEditModal";
import { useState } from "react";
import { useInviteFranchisorMutation } from "../../../../store/apis/admin/franchisor.apis";

const FranchisorManagementHeading = ({ heading, subheading, emoji }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inviteFranchisor, { isLoading }] = useInviteFranchisorMutation();

  const handleAddFranchisor = async (formData) => {
    try {
      const response = await inviteFranchisor(formData).unwrap();
      toast.success(response?.message);
      setIsModalOpen(false);
    } catch (error) {
      console.error("Invite franchisor error:", error);
    }
  };
  return (
    <section className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
      <div>
        <h1 className="heading-lg text-tertiary">
          {heading} <span className="ml-1">{emoji}</span>
        </h1>
        <p className="text-muted">{subheading}</p>
      </div>

      <Button
        onClick={() => setIsModalOpen(true)}
        iconPosition="left"
        icon={<Plus size={18} />}
        className="shrink-0 text-sm whitespace-nowrap px-3! py-2! sm:px-4! sm:py-2.5! sm:text-base w-full sm:w-auto"
      >
        Add Franchisor
      </Button>

      {isModalOpen && (
        <FranchisorAddEditModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleAddFranchisor}
          isSubmitting={isLoading}
          mode="add"
        />
      )}
    </section>
  );
};

export default FranchisorManagementHeading;
