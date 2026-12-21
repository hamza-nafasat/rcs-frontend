import { useState } from "react";
import toast from "react-hot-toast";
import DeleteModal from "../../../../components/modals/DeleteModal";
import ReasonField from "../../../../components/shared/ReasonField";
import {
  useCancelAgreementMutation,
  useNotifyAgreementMutation,
  useSendAgreementBackMutation,
  useSendAgreementToFranchisorMutation,
} from "../../../../store/apis/shared/agreement.apis";
import { AGREEMENT_ACTIONS, AGREEMENT_STATUSES } from "../../../../utils/agreementStatus";

// what each step asks first
const CONFIRMS = {
  sendOn: {
    heading: "Send to Franchisor",
    text: () => "You have checked the franchisee's signature. The franchisor will be asked to sign next.",
    confirmText: "Send to Franchisor",
  },
  sendBack: {
    heading: "Send Back to Sign Again",
    text: ({ status }) =>
      `The ${status === AGREEMENT_STATUSES.FRANCHISOR_SIGNED ? "franchisor's" : "franchisee's"} signature is removed and they are asked to sign again.`,
    confirmText: "Send Back",
    placeholder: "e.g. Please sign on page 12 too",
  },
  cancel: {
    heading: "Cancel This Agreement",
    text: () => "Nobody can sign it anymore. You can upload a new one after this.",
    confirmText: "Cancel Agreement",
    placeholder: "e.g. The wrong file was uploaded",
  },
  notify: {
    heading: "Send the Final Agreement",
    text: () => "The franchisee and the franchisor both get the fully signed agreement by email and a notification.",
    confirmText: "Notify Both",
  },
  resend: {
    heading: "Send the Email Again",
    text: () => "The fully signed agreement is emailed to the franchisee and the franchisor again.",
    confirmText: "Resend Email",
  },
};

const AgreementActionModal = ({ action, agreement, onClose }) => {
  const [reason, setReason] = useState("");
  const [sendToFranchisor, { isLoading: isSending }] = useSendAgreementToFranchisorMutation();
  const [sendBack, { isLoading: isSendingBack }] = useSendAgreementBackMutation();
  const [cancel, { isLoading: isCancelling }] = useCancelAgreementMutation();
  const [notify, { isLoading: isNotifying }] = useNotifyAgreementMutation();

  const confirm = CONFIRMS[action];
  if (!confirm || !agreement) return null;

  const { icon: Icon } = AGREEMENT_ACTIONS[action];
  const requests = { sendOn: sendToFranchisor, sendBack, cancel, notify, resend: notify };

  const handleConfirm = async () => {
    try {
      const response = await requests[action]({
        id: agreement._id,
        reason: reason.trim(),
        isResend: action === "resend",
      }).unwrap();
      // the email itself may fail
      const isUnsent = requests[action] === notify && !response?.data?.emailedAt;
      (isUnsent ? toast.error : toast.success)(response?.message);
      onClose();
    } catch {
      // the toast already reported it
    }
  };

  return (
    <DeleteModal
      isOpen
      onClose={onClose}
      onConfirm={handleConfirm}
      isLoading={isSending || isSendingBack || isCancelling || isNotifying}
      isDisabled={Boolean(confirm.placeholder) && !reason.trim()}
      icon={<Icon size={26} />}
      heading={confirm.heading}
      text={confirm.text(agreement)}
      cancelText="Close"
      confirmText={confirm.confirmText}
    >
      {confirm.placeholder && (
        <ReasonField id="agreement-reason" value={reason} onChange={setReason} placeholder={confirm.placeholder} />
      )}
    </DeleteModal>
  );
};

export default AgreementActionModal;
