export const PREFERRED_LOCATION_STATUS = {
  REQUESTED: "requested",
  APPROVED: "approved",
  REJECTED: "rejected",
  // an admin lock shown to the franchisee
  LOCKED: "locked",
  LOCK_DECLINED: "lock_declined",
};

// label, colours and pin colour
const STATUSES = {
  [PREFERRED_LOCATION_STATUS.REQUESTED]: { label: "Requested", text: "text-amber-600", dot: "bg-amber-500", pin: "#d97706" },
  [PREFERRED_LOCATION_STATUS.APPROVED]: { label: "Approved", text: "text-green-600", dot: "bg-green-500", pin: "#16a34a" },
  [PREFERRED_LOCATION_STATUS.REJECTED]: { label: "Rejected", text: "text-red-600", dot: "bg-red-500", pin: "#dc2626" },
  [PREFERRED_LOCATION_STATUS.LOCKED]: { label: "Locked by Admin", text: "text-blue-600", dot: "bg-blue-500", pin: "#2563eb" },
  [PREFERRED_LOCATION_STATUS.LOCK_DECLINED]: { label: "Rejected by You", text: "text-red-600", dot: "bg-red-500", pin: "#dc2626" },
};

export const preferredStatusOf = (status) => STATUSES[status] ?? STATUSES[PREFERRED_LOCATION_STATUS.REQUESTED];
