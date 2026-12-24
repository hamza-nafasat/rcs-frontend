import { ChevronDown, CircleDot, PenTool } from "lucide-react";
import Button from "../../shared/Button";
import Dropdown from "../../shared/Dropdown";

// two ways to add an area
const MapAddAreaMenu = ({ onDraw, onSearch }) => (
  <Dropdown
    align="right"
    portalClassName="z-10001 w-64"
    trigger={
      <button
        type="button"
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border color-border bg-white px-3.5 py-1.5 text-xs font-semibold text-tertiary transition hover:bg-gray-50"
      >
        <PenTool size={13} />
        Add Area
        <ChevronDown size={13} />
      </button>
    }
  >
    <Button variant="menuItem" onClick={onDraw}>
      <PenTool size={15} className="mt-0.5 shrink-0" />
      <span className="text-left">
        Draw Area
        <span className="block text-xs text-secondary">Click points on the map</span>
      </span>
    </Button>

    <Button variant="menuItem" onClick={onSearch}>
      <CircleDot size={15} className="mt-0.5 shrink-0" />
      <span className="text-left">
        Add Area
        <span className="block text-xs text-secondary">A circle around a searched or clicked place</span>
      </span>
    </Button>
  </Dropdown>
);

export default MapAddAreaMenu;
