import { USER_STATUSES } from "../../../../configs/constants";

export const FRANCHISOR_STATUS = {
  invited: { label: "Invited", pill: "bg-blue-50 text-blue-600", dot: "bg-blue-500" },
  active: { label: "Active", pill: "bg-revenue text-[#22C55E]", dot: "bg-[#22C55E]" },
  at_risk: { label: "At Risk", pill: "bg-[#FEF2F2] text-[#EF4444]", dot: "bg-[#EF4444]" },
  on_hold: { label: "On Hold", pill: "bg-[#FFFBEB] text-[#F59E0B]", dot: "bg-[#F59E0B]" },
  pending: { label: "Pending", pill: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
};

// every operating state has its fdd
export const FDD_COVERAGE_STATUS = {
  incomplete: { label: "Incomplete", pill: "bg-[#FFFBEB] text-[#F59E0B]", dot: "bg-[#F59E0B]" },
  completed: { label: "Completed", pill: "bg-revenue text-[#22C55E]", dot: "bg-[#22C55E]" },
};

export const FDD_COVERAGE_OPTIONS = Object.entries(FDD_COVERAGE_STATUS).map(([value, { label }]) => ({
  value,
  label,
}));

export const ACCOUNT_STATUS_OPTIONS = [
  { value: "active", label: "Activated" },
  { value: "deactivated", label: "Deactivated" },
];

export const isDeactivatedFranchisor = (franchisor) => franchisor?.account?.status === USER_STATUSES.INACTIVE;

// invited, else the chosen status
export const getFranchisorStatus = (franchisor) =>
  franchisor?.account?.status === USER_STATUSES.INVITED ? "invited" : (franchisor?.status ?? "pending");

// incomplete until every state is covered
export const getFddCoverage = (franchisor) => franchisor?.fddStatus ?? "incomplete";
