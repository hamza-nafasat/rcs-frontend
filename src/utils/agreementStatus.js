import { FileSignature, RefreshCw, Send, Undo2, XCircle } from "lucide-react";
import { USER_ROLES } from "../configs/constants";

const AGREEMENT_STATUSES = {
  AWAITING_FRANCHISEE: "awaiting_franchisee",
  FRANCHISEE_SIGNED: "franchisee_signed",
  AWAITING_FRANCHISOR: "awaiting_franchisor",
  FRANCHISOR_SIGNED: "franchisor_signed",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
};

// how each status reads and looks
const AGREEMENT_STATUS = {
  awaiting_franchisee: { label: "Waiting for Franchisee", color: "#b45309" },
  franchisee_signed: { label: "Franchisee Signed", color: "#2563eb" },
  awaiting_franchisor: { label: "Waiting for Franchisor", color: "#b45309" },
  franchisor_signed: { label: "Both Signed", color: "#7c3aed" },
  completed: { label: "Completed", color: "#15803d" },
  cancelled: { label: "Cancelled", color: "#dc2626" },
};

const AGREEMENT_STATUS_OPTIONS = Object.entries(AGREEMENT_STATUS).map(([value, { label }]) => ({ value, label }));

// an unknown status still renders
const agreementStatusOf = (status) => AGREEMENT_STATUS[status] ?? AGREEMENT_STATUS.awaiting_franchisee;

const AGREEMENT_ACTIONS = {
  sign: { label: "Sign", icon: FileSignature },
  sendOn: { label: "Send to Franchisor", icon: Send },
  notify: { label: "Notify", icon: Send },
  resend: { label: "Resend", icon: RefreshCw },
  sendBack: { label: "Send Back", icon: Undo2 },
  cancel: { label: "Cancel", icon: XCircle, isDanger: true },
};

const ADMIN_ACTIONS = {
  awaiting_franchisee: ["cancel"],
  franchisee_signed: ["sendOn", "sendBack", "cancel"],
  awaiting_franchisor: ["cancel"],
  franchisor_signed: ["notify", "sendBack"],
  completed: ["resend"],
};

// who signs at each status
const SIGNING_ROLES = {
  awaiting_franchisee: USER_ROLES.USER,
  awaiting_franchisor: USER_ROLES.FRANCHISOR,
};

// a moderator never signs for the owner
const agreementActionsOf = (agreement, user, isAdmin) => {
  if (isAdmin) return ADMIN_ACTIONS[agreement?.status] ?? [];
  return SIGNING_ROLES[agreement?.status] === user?.role ? ["sign"] : [];
};

// the newest signed copy
const agreementFileOf = (agreement) => agreement?.finalFile ?? agreement?.franchiseeFile ?? agreement?.originalFile;

export {
  AGREEMENT_ACTIONS,
  AGREEMENT_STATUS_OPTIONS,
  AGREEMENT_STATUSES,
  agreementActionsOf,
  agreementFileOf,
  agreementStatusOf,
};
