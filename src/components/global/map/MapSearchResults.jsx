import { Loader2, MapPin, SearchX, WifiOff } from "lucide-react";
import { SEARCH_STATUSES } from "../../../utils/placeSearch";

// shown when no results exist
const STATUS_MESSAGES = {
  [SEARCH_STATUSES.LOADING]: {
    icon: Loader2,
    iconClassName: "animate-spin motion-reduce:animate-none text-secondary",
    title: "Searching...",
  },
  [SEARCH_STATUSES.DONE]: {
    icon: SearchX,
    iconClassName: "text-remove",
    title: "Location not found",
    text: "Check the spelling, or try only the street, city and state. We search US locations only.",
  },
  [SEARCH_STATUSES.FAILED]: {
    icon: WifiOff,
    iconClassName: "text-remove",
    title: "Search is not working right now",
    text: "Wait a moment and try again. If it keeps failing, check your internet connection.",
  },
};

const MapSearchResults = ({ results = [], status, onSelect, className = "" }) => {
  const { icon: Icon, iconClassName, title, text } = STATUS_MESSAGES[status] ?? STATUS_MESSAGES[SEARCH_STATUSES.LOADING];

  return (
    <div
      // keeps the input focused
      onMouseDown={(event) => event.preventDefault()}
      className={`overflow-hidden rounded-xl border color-border bg-white shadow-xl ${className}`}
    >
      {results.length > 0 ? (
        results.map((result) => (
          <button
            key={`${result.lat},${result.lng},${result.name}`}
            type="button"
            onClick={() => onSelect?.(result)}
            className="flex w-full cursor-pointer items-start gap-2.5 border-b color-border px-3 py-2 text-left text-xs transition last:border-b-0 hover:bg-gray-50"
          >
            <MapPin size={13} className="mt-0.5 shrink-0 text-primary" />
            <span className="min-w-0 leading-snug">
              <span className="line-clamp-2 text-tertiary">{result.name}</span>
              {result.isApproximate && (
                <span className="mt-0.5 block text-secondary">Exact number not found, showing the closest match</span>
              )}
            </span>
          </button>
        ))
      ) : (
        <div role="status" className="flex items-start gap-2.5 px-3 py-3 text-xs">
          <Icon size={15} className={`shrink-0 ${iconClassName}`} />
          <div className="min-w-0">
            <p className="font-semibold text-tertiary">{title}</p>
            {text && <p className="mt-0.5 leading-relaxed text-secondary">{text}</p>}
          </div>
        </div>
      )}
    </div>
  );
};

export default MapSearchResults;
