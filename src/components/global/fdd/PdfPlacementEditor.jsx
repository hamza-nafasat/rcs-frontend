import { useState } from "react";
import { X } from "lucide-react";
import Button from "../../shared/Button";
import PdfDocumentView from "./PdfDocumentView";
import PdfPlacementMark from "./PdfPlacementMark";
import FddFillTools from "./FddFillTools";
import { dropRatios } from "../../../utils/pdfPlacement";

const PAGE_WIDTH = 620;

// children sit above the buttons, uploadedFile replaces the pages
const PdfPlacementEditor = ({
  heading,
  fileUrl,
  saveText,
  needsSignature = false,
  isSaveDisabled = false,
  uploadedFile = null,
  sideActions,
  onSave,
  onClose,
  children,
}) => {
  const [activeTool, setActiveTool] = useState("signature");
  const [signature, setSignature] = useState("");
  const [text, setText] = useState("");
  const [allPlacements, setPlacements] = useState([]);
  const [draggingId, setDraggingId] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // each document keeps its own marks
  const placements = allPlacements.filter((item) => item.file === uploadedFile);
  const activeValue = activeTool === "signature" ? signature : text.trim();
  const hasMarks = needsSignature ? placements.some(({ type }) => type === "signature") : placements.length > 0;

  const isReady = Boolean(uploadedFile) || hasMarks;
  const startHint = uploadedFile
    ? "This is the copy you uploaded. Sign any spot you missed, or submit it as it is."
    : "Create a signature, or type the text you want to add.";

  // click drops it, drag moves it
  const handlePageClick = (event, page) => {
    if (!activeValue || draggingId) return;
    // measure before updating state
    const ratios = dropRatios(event, event.currentTarget);
    setPlacements((prev) => [...prev, { id: Date.now(), file: uploadedFile, page, type: activeTool, value: activeValue, ...ratios }]);
  };

  const handleDrop = (event, page) => {
    if (!draggingId) return;
    const ratios = dropRatios(event, event.currentTarget);
    setPlacements((prev) => prev.map((item) => (item.id === draggingId ? { ...item, page, ...ratios } : item)));
    setDraggingId(null);
  };

  const removePlacement = (id) => setPlacements((prev) => prev.filter((item) => item.id !== id));

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave?.(placements);
    } catch (error) {
      console.error("Save document error:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-4">
      <article className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <header className="flex items-start justify-between gap-4 border-b color-border p-6">
          <div className="min-w-0">
            <h2 className="wrap-break-word text-xl font-semibold text-tertiary">{heading}</h2>
            <p className="mt-1 text-sm text-muted">
              {activeValue
                ? "Click a page to place it, drag it to move it, and use as many pages as you need."
                : startHint}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="shrink-0 rounded-full p-1 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 lg:flex-row">
          {/* What to place */}
          <aside className="flex shrink-0 flex-col gap-4 overflow-y-auto lg:w-72">
            {uploadedFile && sideActions}
            <FddFillTools
              activeTool={activeTool}
              onToolChange={setActiveTool}
              signature={signature}
              onCreateSignature={setSignature}
              onResetSignature={() => setSignature("")}
              text={text}
              onTextChange={setText}
              placementCount={placements.length}
            />
            {!uploadedFile && sideActions}
          </aside>

          {/* Pages */}
          <section className="min-h-0 flex-1 overflow-auto rounded-xl bg-muted p-4">
            {/* the key reloads the pages */}
            <PdfDocumentView key={uploadedFile ? "uploaded" : "original"} file={uploadedFile ?? fileUrl} width={PAGE_WIDTH}>
              {(page) => (
                <div
                  onClick={(event) => handlePageClick(event, page)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => handleDrop(event, page)}
                  className={`absolute inset-0 ${activeValue ? "cursor-crosshair" : ""}`}
                >
                  {placements
                    .filter((item) => item.page === page)
                    .map((item) => (
                      <PdfPlacementMark
                        key={item.id}
                        mark={item}
                        pageWidth={PAGE_WIDTH}
                        onDragStart={setDraggingId}
                        onRemove={removePlacement}
                      />
                    ))}
                </div>
              )}
            </PdfDocumentView>
          </section>
        </div>

        <footer className="flex flex-col gap-3 border-t color-border p-4">
          {children}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              variant="bare"
              onClick={onClose}
              className="rounded-xl border color-border bg-white px-4! py-2! text-sm text-cancel"
            >
              Cancel
            </Button>

            <Button
              onClick={handleSave}
              isLoading={isSaving}
              isDisabled={!isReady || isSaveDisabled}
              className="px-4! py-2! text-sm"
            >
              {saveText}
            </Button>
          </div>
        </footer>
      </article>
    </div>
  );
};

export default PdfPlacementEditor;
