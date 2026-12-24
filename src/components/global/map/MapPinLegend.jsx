import { BREACH_PIN_COLOR, OWNERSHIP_PIN_COLORS } from "../../../utils/mapHelpers";
import { OWNERSHIP_TYPES } from "../../../configs/constants";

// what each pin color means
const LEGEND_ITEMS = [
  { label: "Corporate", color: OWNERSHIP_PIN_COLORS[OWNERSHIP_TYPES.CORPORATE] },
  { label: "Franchise", color: OWNERSHIP_PIN_COLORS[OWNERSHIP_TYPES.FRANCHISE] },
  { label: "Too close", color: BREACH_PIN_COLOR },
];

const MapPinLegend = ({ className = "" }) => (
  <ul
    aria-label="Pin colors"
    className={`flex items-center gap-3 rounded-xl border color-border bg-white/95 px-3 py-2 text-xs font-semibold text-tertiary shadow-md backdrop-blur-xs ${className}`}
  >
    {LEGEND_ITEMS.map(({ label, color }) => (
      <li key={label} className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </li>
    ))}
  </ul>
);

export default MapPinLegend;
