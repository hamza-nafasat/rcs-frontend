export const FDD_APPROVAL = {
  PENDING: "pending_approval",
  APPROVED: "approved",
  REJECTED: "rejected",
};

// label and colours per status
const STATUSES = {
  [FDD_APPROVAL.PENDING]: { label: "Awaiting Approval", pill: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  [FDD_APPROVAL.APPROVED]: { label: "Approved", pill: "bg-green-50 text-green-700", dot: "bg-green-500" },
  [FDD_APPROVAL.REJECTED]: { label: "Rejected", pill: "bg-red-50 text-red-700", dot: "bg-red-500" },
};

// older documents count as approved
export const approvalOf = (status) => STATUSES[status] ?? STATUSES[FDD_APPROVAL.APPROVED];
