import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import PdfPlacementEditor from "../global/fdd/PdfPlacementEditor";
import { SIGNATURE_WIDTH_RATIO, TEXT_SIZE_RATIO } from "../../utils/pdfPlacement";

const stampPlacements = async (fileUrl, placements) => {
  const original = await fetch(fileUrl).then((response) => response.arrayBuffer());
  const pdf = await PDFDocument.load(original);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const images = new Map();

  for (const { page, xRatio, yRatio, type, value } of placements) {
    const pdfPage = pdf.getPage(page - 1);
    const { width, height } = pdfPage.getSize();

    if (type === "text") {
      const size = width * TEXT_SIZE_RATIO;
      pdfPage.drawText(value, {
        x: xRatio * width - font.widthOfTextAtSize(value, size) / 2,
        y: height - yRatio * height - size * 0.35,
        size,
        font,
        color: rgb(0.07, 0.09, 0.15),
      });
      continue;
    }

    // embedded once, reused per page
    if (!images.has(value)) images.set(value, await pdf.embedPng(value));
    const image = images.get(value);
    const drawWidth = width * SIGNATURE_WIDTH_RATIO;
    const drawHeight = (image.height / image.width) * drawWidth;
    pdfPage.drawImage(image, {
      x: xRatio * width - drawWidth / 2,
      y: height - yRatio * height - drawHeight / 2,
      width: drawWidth,
      height: drawHeight,
    });
  }

  return new Blob([await pdf.save()], { type: "application/pdf" });
};

const FddFillModal = ({ isOpen, onClose, document, onSave }) => {
  if (!isOpen || !document) return null;

  // signed copy, else the original
  const fileUrl = document.myFill?.file?.url ?? document.file?.url;

  const handleSave = async (placements) => onSave?.(await stampPlacements(fileUrl, placements));

  return (
    <PdfPlacementEditor
      heading={`Fill ${document.title}`}
      fileUrl={fileUrl}
      saveText="Save filled document"
      onSave={handleSave}
      onClose={onClose}
    />
  );
};

export default FddFillModal;
