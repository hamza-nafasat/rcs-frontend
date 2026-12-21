import { Trash2 } from "lucide-react";
import { SIGNATURE_WIDTH_RATIO, TEXT_SIZE_RATIO } from "../../../utils/pdfPlacement";

// one signature or text on a page
const PdfPlacementMark = ({ mark, pageWidth, onDragStart, onRemove }) => {
  const isSignature = mark.type === "signature";

  return (
    <span
      draggable
      onDragStart={() => onDragStart(mark.id)}
      style={{
        left: `${mark.xRatio * 100}%`,
        top: `${mark.yRatio * 100}%`,
        width: isSignature ? `${SIGNATURE_WIDTH_RATIO * 100}%` : undefined,
        fontSize: isSignature ? undefined : `${TEXT_SIZE_RATIO * pageWidth}px`,
      }}
      className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-move whitespace-nowrap rounded border border-dashed border-transparent text-tertiary hover:border-(--color-primary)"
    >
      {isSignature ? <img src={mark.value} alt="Placed signature" draggable={false} className="w-full" /> : mark.value}

      <button
        type="button"
        aria-label="Remove this"
        onClick={(event) => {
          event.stopPropagation();
          onRemove(mark.id);
        }}
        className="absolute -right-2 -top-2 hidden rounded-full bg-white p-1 text-remove shadow group-hover:block"
      >
        <Trash2 size={12} />
      </button>
    </span>
  );
};

export default PdfPlacementMark;
