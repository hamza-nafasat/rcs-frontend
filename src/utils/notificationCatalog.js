import { BadgeCheck, FileSignature, FileText, LifeBuoy, MapPin, Settings, UserPlus } from "lucide-react";
import { fddStateFor } from "./fddStateHelper";
import { stageOf } from "./pipelineStage";
import { statusOf as requestStatusOf } from "./requestStatus";
import { SUPPORT_STATUS } from "./supportStatus";

const ICON_STYLES = {
  document: "bg-blue-50 text-blue-600",
  support: "bg-amber-50 text-amber-600",
  account: "bg-green-50 text-green-600",
  system: "bg-gray-100 text-gray-600",
};

// skips whatever the meta is missing
const join = (parts, separator = " · ") => parts.filter(Boolean).join(separator);

const statusLabel = (status) => SUPPORT_STATUS[status]?.label ?? status;

const place = ({ city, state }) => join([city, state], ", ");

// every sentence lives here once
const NOTIFICATION_KINDS = {
  franchisor_onboarded: {
    icon: UserPlus,
    style: ICON_STYLES.account,
    title: ({ name }) => `${name ?? "A franchisor"} completed onboarding`,
    description: () => "The invite was accepted and the account is now active.",
  },
  ticket_raised: {
    icon: LifeBuoy,
    style: ICON_STYLES.support,
    title: ({ name }) => `New support ticket from ${name ?? "a franchisor"}`,
    description: ({ ticketId, subject }) => join([ticketId, subject]) || "Open the ticket to read the details.",
  },
  ticket_status_changed: {
    icon: LifeBuoy,
    style: ICON_STYLES.support,
    title: ({ ticketId, status }) =>
      status ? join(["Ticket", ticketId, `is now ${statusLabel(status)}`], " ") : "Your ticket was updated",
    description: ({ name }) => `${name ?? "An admin"} updated your support ticket.`,
  },
  fdd_filled: {
    icon: FileText,
    style: ICON_STYLES.document,
    title: ({ fddName, name }) => `${name ?? "An applicant"} signed ${fddName ?? "a document"}`,
    description: ({ state }) =>
      join([state && `Signed for ${state}`, "the 14 day waiting period has started"], " \u00b7 ") + ".",
  },
  fdd_wait_completed: {
    icon: BadgeCheck,
    style: ICON_STYLES.account,
    title: ({ name }) => `${name ?? "An applicant"} has cleared the 14 day wait`,
    description: ({ fddName, state }) =>
      join([fddName ?? "The document", state && `for ${state}`, "is past its waiting period"], " ") +
      ". This application can move forward.",
  },
  fdd_reviewed: {
    icon: BadgeCheck,
    style: ICON_STYLES.document,
    title: ({ status }) => (status === "approved" ? "Your signed FDD was approved" : "Your signed FDD was rejected"),
    description: ({ name, fddName, state }) =>
      join([`${name ?? "An admin"} reviewed`, fddName ?? "your document", state && `for ${state}`], " ") + ".",
  },
  fdd_refill_requested: {
    icon: FileText,
    style: ICON_STYLES.support,
    title: ({ fddName }) => `Please sign ${fddName ?? "your FDD"} again`,
    description: ({ name, state }) =>
      join([`${name ?? "An admin"} asked for a new signed copy`, state && `for ${state}`], " ") +
      ". The 14 day wait starts again once you sign.",
  },
  fdd_received: {
    icon: FileText,
    style: ICON_STYLES.document,
    title: ({ fddName }) => `${fddName ?? "An FDD"} needs your approval`,
    description: ({ name, state }) =>
      join([`${name ?? "An admin"} uploaded it`, state && `for ${state}`], " ") +
      ". Applicants see it once you approve it.",
  },
  fdd_approved: {
    icon: BadgeCheck,
    style: ICON_STYLES.account,
    title: ({ fddName }) => `${fddName ?? "An FDD"} was approved`,
    description: ({ name, franchisorName }) =>
      `${join([name, franchisorName && `(${franchisorName})`], " ") || "The franchisor"} approved it. Applicants can see it now.`,
  },
  fdd_rejected: {
    icon: FileText,
    style: ICON_STYLES.support,
    title: ({ fddName }) => `${fddName ?? "An FDD"} was rejected`,
    description: ({ name, reason }) =>
      join([`${name ?? "The franchisor"} asked for changes`, reason && `Reason: ${reason}`], ". ") + ".",
  },
  fdd_expiring: {
    icon: FileText,
    style: ICON_STYLES.support,
    title: ({ franchisorName }) => `${franchisorName ?? "An"} FDD is expiring soon`,
    description: ({ fddName, state, timeLeft, dueDate }) =>
      join([`${fddName ?? "The FDD"} (${state ?? "General"}) expires in ${timeLeft ?? "a few months"}`, dueDate && `Due ${dueDate}`], ". ") + ".",
  },
  fdd_missing: {
    icon: FileText,
    style: ICON_STYLES.support,
    title: ({ franchisorName }) => `${franchisorName ?? "A franchisor"} needs an FDD`,
    description: ({ name, state, fddName }) =>
      join([`${name ?? "A new applicant"} applied from ${state ?? "a state"}`, fddName && `Missing: ${fddName}`], ". ") + ".",
  },
  agreement_received: {
    icon: FileSignature,
    style: ICON_STYLES.document,
    title: ({ title }) => `Please sign: ${title ?? "your agreement"}`,
    description: () => "Your franchise agreement is ready. Read it and sign it.",
  },
  agreement_franchisee_signed: {
    icon: FileSignature,
    style: ICON_STYLES.document,
    title: ({ name }) => `${name ?? "A franchisee"} signed the agreement`,
    description: ({ title }) => `Check ${title ?? "the agreement"} and send it to the franchisor.`,
  },
  agreement_countersign_requested: {
    icon: FileSignature,
    style: ICON_STYLES.document,
    title: ({ title }) => `Please sign: ${title ?? "an agreement"}`,
    description: ({ name }) => `${name ?? "The franchisee"} has signed. Your signature is needed now.`,
  },
  agreement_franchisor_signed: {
    icon: FileSignature,
    style: ICON_STYLES.document,
    title: ({ name }) => `${name ?? "The franchisor"} signed the agreement`,
    description: ({ title }) => `Both sides signed ${title ?? "the agreement"}. Check it and send the final copy.`,
  },
  agreement_sent_back: {
    icon: FileSignature,
    style: ICON_STYLES.support,
    title: ({ title }) => `Please sign ${title ?? "your agreement"} again`,
    description: ({ name, reason }) => `${name ?? "An admin"} sent it back${reason ? `: ${reason}` : "."}`,
  },
  agreement_completed: {
    icon: BadgeCheck,
    style: ICON_STYLES.document,
    title: ({ title }) => `${title ?? "Your agreement"} is fully signed`,
    description: () => "Both sides have signed. The final copy is ready to download.",
  },
  preferred_location_requested: {
    icon: MapPin,
    style: ICON_STYLES.document,
    title: ({ name }) => `${name ?? "A franchisee"} asked for a location`,
    description: (meta) => join([meta.franchiseName, place(meta)]) || "Open the application to review it.",
  },
  preferred_location_approved: {
    icon: MapPin,
    style: ICON_STYLES.account,
    title: ({ franchiseName }) => `${franchiseName ?? "A preferred location"} was approved`,
    description: (meta) => join([place(meta), meta.name && `Approved by ${meta.name}`]) || "The franchisor approved it.",
  },
  preferred_location_rejected: {
    icon: MapPin,
    style: ICON_STYLES.support,
    title: ({ franchiseName }) => `${franchiseName ?? "A preferred location"} was rejected`,
    description: (meta) => join([place(meta), meta.reason && `Reason: ${meta.reason}`]) || "The franchisor rejected it.",
  },
  preferred_location_lock_declined: {
    icon: MapPin,
    style: ICON_STYLES.support,
    title: ({ name }) => `${name ?? "The franchisee"} rejected a locked location`,
    description: ({ state, reason }) =>
      join([state && `In ${state}`, reason && `Reason: ${reason}`], ". ") || "Release it or lock another one.",
  },
  account_created: {
    icon: UserPlus,
    style: ICON_STYLES.account,
    title: () => "Your account is ready",
    description: ({ name }) => `Welcome${name ? `, ${name}` : ""}. You can sign in and start managing your franchise.`,
  },
  profile_updated: {
    icon: Settings,
    style: ICON_STYLES.system,
    title: () => "Profile updated",
    description: ({ name }) => `${name ?? "A moderator"} saved changes to your profile.`,
  },
  pipeline_request_sent: {
    icon: FileText,
    style: ICON_STYLES.document,
    title: ({ title }) => (title ? `Documents requested: ${title}` : "New document request"),
    description: ({ name }) => `${name ?? "An admin"} needs more information to continue your application.`,
  },
  pipeline_request_filled: {
    icon: FileText,
    style: ICON_STYLES.document,
    title: ({ title }) => (title ? `Request answered: ${title}` : "A document request was answered"),
    description: ({ name }) => `${name ?? "An applicant"} sent the documents you asked for.`,
  },
  pipeline_request_status_changed: {
    icon: FileText,
    style: ICON_STYLES.document,
    title: ({ title, to }) =>
      join([title ? `Request “${title}”` : "Your document request", to && `is now ${requestStatusOf(to).label}`], " "),
    description: ({ name, from }) =>
      join([`${name ?? "An admin"} updated the request status`, from && `from ${requestStatusOf(from).label}`], " ") +
      ".",
  },
  pipeline_application_received: {
    icon: FileText,
    style: ICON_STYLES.document,
    title: ({ name }) => `New application from ${name ?? "an applicant"}`,
    description: ({ franchisorName, franchiseName }) => {
      const detail = join([franchiseName && `Applied to ${franchiseName}`, franchisorName && `through ${franchisorName}`], " ");
      return detail ? `${detail}.` : "Received through a franchisor's website.";
    },
  },
  pipeline_application_new: {
    icon: UserPlus,
    style: ICON_STYLES.account,
    title: ({ name }) => (name ? `New applicant: ${name}` : "New application received"),
    description: ({ franchiseName }) =>
      franchiseName ? `Applied to ${franchiseName} through your website.` : "A new application came through your website.",
  },
  pipeline_stage_changed: {
    icon: BadgeCheck,
    style: ICON_STYLES.document,
    title: ({ to }) => (to ? `Application moved to ${stageOf(to).label}` : "Your application status changed"),
    description: ({ name, from }) =>
      join([`${name ?? "An admin"} updated your application`, from && `from ${stageOf(from).label}`], " ") + ".",
  },
  franchisor_state_added: {
    icon: MapPin,
    style: ICON_STYLES.document,
    title: ({ franchisorName, state }) =>
      join([franchisorName ?? "A franchisor", state ? `now operates in ${state}` : "reached a new state"], " "),
    description: ({ franchiseName, state }) =>
      `${franchiseName ?? "A new location"} was assigned there. ` +
      `This state needs the ${state ? fddStateFor(state) : "General"} FDD.`,
  },
  pipeline_new_state_application: {
    icon: MapPin,
    style: ICON_STYLES.support,
    title: ({ state }) => `Application declined for ${state ?? "an unserved state"}`,
    description: ({ name, franchisorName, state }) =>
      `${name ?? "Someone"} applied to ${franchisorName ?? "a franchisor"} from ${state ?? "a state"}. ` +
      "That state is not in their operating states, so no account was created and the applicant has been emailed.",
  },
  pipeline_application_declined: {
    icon: MapPin,
    style: ICON_STYLES.support,
    title: ({ state }) => `Application declined for ${state ?? "an unserved state"}`,
    description: ({ name, state }) =>
      `${name ?? "Someone"} applied from ${state ?? "a state"}, where you do not operate yet. ` +
      "The applicant has been emailed and their details are saved in your pipeline.",
  },
  pipeline_location_assigned: {
    icon: MapPin,
    style: ICON_STYLES.account,
    title: ({ name }) => `Location assigned: ${name ?? "your franchise"}`,
    description: (meta) =>
      place(meta) ? `Your franchise location is ${place(meta)}.` : "Open your application to see the details.",
  },
};

const FALLBACK_KIND = {
  icon: Settings,
  style: ICON_STYLES.system,
  title: () => "Notification",
  description: () => "",
};

// an unknown kind still renders
const getNotificationKind = (kind) => NOTIFICATION_KINDS[kind] ?? FALLBACK_KIND;

// the sentence this notification reads as
const readNotification = (notification) => {
  const entry = getNotificationKind(notification?.kind);
  const meta = notification?.meta ?? {};
  return { icon: entry.icon, style: entry.style, title: entry.title(meta), description: entry.description(meta) };
};

export { getNotificationKind, readNotification };
