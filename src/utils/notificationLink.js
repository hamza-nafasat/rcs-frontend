import { USER_ROLES } from "../configs/constants";

// the table scrolls to itself
const REQUESTS_HASH = "#document-requests";

// older notifications carry no id
const applicationPage = ({ applicationId }) => (applicationId ? `/pipeline/${applicationId}` : "/pipeline");

const applicationRequests = (meta) => (meta?.applicationId ? `${applicationPage(meta)}${REQUESTS_HASH}` : "/pipeline");

// opens the agreement itself
const agreementPage = ({ agreementId }) => (agreementId ? `/agreements?open=${agreementId}` : "/agreements");

// the page each notification opens
const NOTIFICATION_PAGES = {
  [USER_ROLES.ADMIN]: {
    franchisor_onboarded: "/franchisors",
    franchisor_state_added: "/fdd",
    fdd_approved: "/fdd",
    fdd_rejected: "/fdd",
    fdd_missing: "/fdd",
    fdd_expiring: "/fdd",
    ticket_raised: "/support",
    fdd_filled: applicationPage,
    fdd_wait_completed: applicationPage,
    pipeline_request_filled: applicationRequests,
    pipeline_application_received: applicationPage,
    pipeline_new_state_application: "/pipeline/declined",
    agreement_franchisee_signed: agreementPage,
    agreement_franchisor_signed: agreementPage,
    preferred_location_requested: applicationPage,
    preferred_location_approved: applicationPage,
    preferred_location_rejected: applicationPage,
    preferred_location_lock_declined: applicationPage,
  },
  [USER_ROLES.FRANCHISOR]: {
    account_created: "",
    profile_updated: "/settings",
    ticket_status_changed: "/support",
    fdd_received: "/fdd",
    fdd_filled: applicationPage,
    fdd_wait_completed: applicationPage,
    pipeline_application_new: applicationPage,
    pipeline_application_declined: "/pipeline/declined",
    agreement_countersign_requested: agreementPage,
    agreement_sent_back: agreementPage,
    agreement_completed: agreementPage,
    preferred_location_requested: applicationPage,
  },
  [USER_ROLES.USER]: {
    account_created: "",
    profile_updated: "/settings",
    fdd_reviewed: "/fdd",
    fdd_refill_requested: "/fdd",
    fdd_wait_completed: "",
    pipeline_request_sent: REQUESTS_HASH,
    pipeline_request_status_changed: REQUESTS_HASH,
    pipeline_stage_changed: "",
    pipeline_location_assigned: "",
    agreement_received: agreementPage,
    agreement_sent_back: agreementPage,
    agreement_completed: agreementPage,
    preferred_location_approved: "",
    preferred_location_rejected: "",
  },
};

// an unknown kind opens the list
const notificationPath = (notification, role) => {
  const page = NOTIFICATION_PAGES[role]?.[notification?.kind] ?? "/notifications";
  return `/dashboard/${role}${typeof page === "function" ? page(notification?.meta ?? {}) : page}`;
};

export { notificationPath, REQUESTS_HASH };
