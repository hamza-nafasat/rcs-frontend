import { useState } from "react";
import toast from "react-hot-toast";
import { Banknote } from "lucide-react";
import Button from "../../../../components/shared/Button";
import PipelinePaymentRequestModal from "../modals/PipelinePaymentRequestModal";
import { useCreatePaymentRequestMutation } from "../../../../store/apis/shared/pipeline.apis";
import { REQUEST_STATUSES } from "../../../../utils/requestStatus";

// one open payment request
const PipelinePaymentRequestButton = ({ pipelineId, requests = [], applicantName }) => {
  const [createPaymentRequest] = useCreatePaymentRequestMutation();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const isWaiting = requests.some(
    (request) => request.kind === "payment" && request.status === REQUEST_STATUSES.PENDING,
  );

  // the modal stays open on failure
  const handleSend = async (message) => {
    const response = await createPaymentRequest({ id: pipelineId, message }).unwrap();
    toast.success(response?.message);
  };

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <Button
        variant={isWaiting ? "bare" : "primary"}
        size="sm"
        icon={<Banknote size={16} />}
        isDisabled={isWaiting}
        onClick={() => setIsModalOpen(true)}
        className={`text-xs font-semibold ${isWaiting ? "bg-gray-200 text-secondary" : ""}`}
      >
        Make a Payment Request
      </Button>
      {isWaiting && <p className="text-xs text-secondary">Waiting for the payment proof</p>}

      {/* the key resets the message */}
      <PipelinePaymentRequestModal
        key={String(isModalOpen)}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSend}
        applicantName={applicantName}
      />
    </div>
  );
};

export default PipelinePaymentRequestButton;
