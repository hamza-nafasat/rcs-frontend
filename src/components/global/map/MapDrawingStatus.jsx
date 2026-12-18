import { Check, PenTool, TriangleAlert, Undo2 } from "lucide-react";
import { MIN_AREA_POINTS } from "../../../utils/mapHelpers";

const getHint = (count) => {
  if (count === 0) return "Click the map to place the first point";
  const missing = MIN_AREA_POINTS - count;
  if (missing > 0) return `Add at least ${missing} more point${missing === 1 ? "" : "s"}`;
  return "Click the first point to close the area";
};

const MapDrawingStatus = ({ pointCount, hasCrossing, canFinish, onUndo, onFinish }) => (
  <>
    <p
      role="status"
      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md"
    >
      <PenTool size={13} className="shrink-0" />
      {getHint(pointCount)}
    </p>

    {hasCrossing && (
      <p
        role="alert"
        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md"
      >
        <TriangleAlert size={13} className="shrink-0" />
        Lines cannot cross. Try another point, or undo.
      </p>
    )}

    {pointCount > 0 && (
      <div className="pointer-events-auto flex gap-1.5">
        <button
          type="button"
          onClick={onUndo}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border color-border bg-white px-3 py-1.5 text-xs font-semibold text-tertiary shadow-md transition hover:bg-gray-50"
        >
          <Undo2 size={13} />
          Undo Point
        </button>

        {canFinish && (
          <button
            type="button"
            onClick={onFinish}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-(--color-primary) px-3 py-1.5 text-xs font-semibold text-tertiary shadow-md transition hover:opacity-90"
          >
            <Check size={13} />
            Finish Area
          </button>
        )}
      </div>
    )}
  </>
);

export default MapDrawingStatus;
