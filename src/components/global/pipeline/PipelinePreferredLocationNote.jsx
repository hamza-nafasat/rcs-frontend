import { PREFERRED_LOCATION_STATUS, preferredStatusOf } from "../../../utils/preferredLocationStatus";
import { formatDate } from "../../../utils/formatTime";

// what the hold's box says
const lockLines = (place) => {
  if (place.declinedAt)
    return [`You rejected this location on ${formatDate(place.declinedAt)}`, place.declineReason && `Reason: ${place.declineReason}`];
  if (place.isRequested) return ["You requested this location. The franchisor reviews it."];
  return [`The admin is holding this location for you since ${formatDate(place.createdAt)}`];
};

// a request's review so far
const requestLines = (place, label) => [
  `Requested by ${place.applicantName ?? "the franchisee"} on ${formatDate(place.createdAt)}`,
  place.reviewedByName && `${label} by ${place.reviewedByName} on ${formatDate(place.reviewedAt)}`,
  place.status === PREFERRED_LOCATION_STATUS.REJECTED && place.rejectReason && `Reason: ${place.rejectReason}`,
];

const PipelinePreferredLocationNote = ({ place }) => {
  const { label, text, dot } = preferredStatusOf(place.status);
  const lines = (place.isLock ? lockLines(place) : requestLines(place, label)).filter(Boolean);

  return (
    <aside className="flex flex-col gap-1 rounded-xl bg-muted p-3 text-xs text-secondary">
      <p className="flex items-center gap-2">
        <span className={`size-2 shrink-0 rounded-full ${dot}`} />
        <span className={`font-semibold ${text}`}>{label}</span>
        {place.areaName && <span>· Inside {place.areaName}</span>}
      </p>
      {lines.map((line) => (
        <p key={line} className="wrap-break-word">
          {line}
        </p>
      ))}
    </aside>
  );
};

export default PipelinePreferredLocationNote;
