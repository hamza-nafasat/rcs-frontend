import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import Loader from "../../shared/Loader";

// the worker belongs in this module
pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

const PAGE_WIDTH = 620;

// us letter, until the real size loads
const DEFAULT_RATIO = 11 / 8.5;

// starts drawing just before it shows
const PRELOAD_MARGIN = "1000px";

// draws only while near the screen
const PdfPage = ({ pageNumber, width, ratio, children }) => {
  const pageRef = useRef(null);
  const [isNear, setIsNear] = useState(false);
  const [height, setHeight] = useState(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), {
      scrollMargin: PRELOAD_MARGIN,
    });
    observer.observe(pageRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={pageRef}
      className="relative shrink-0 bg-white shadow-sm"
      style={{ width, height: height ?? width * ratio }}
    >
      {isNear && (
        <Page
          pageNumber={pageNumber}
          width={width}
          loading={<Loader className="min-h-40!" />}
          onLoadSuccess={(page) => setHeight(page.height)}
          renderAnnotationLayer={false}
          renderTextLayer={false}
        />
      )}
      {children}
    </div>
  );
};

// children overlay the page given
const PdfDocumentView = ({ file, width = PAGE_WIDTH, onLoad, children, className = "" }) => {
  const [pageCount, setPageCount] = useState(0);
  const [ratio, setRatio] = useState(DEFAULT_RATIO);

  const handleLoad = async (pdf) => {
    // the first page sizes the rest
    const { width: pageWidth, height: pageHeight } = (await pdf.getPage(1)).getViewport({ scale: 1 });
    setRatio(pageHeight / pageWidth);
    setPageCount(pdf.numPages);
    onLoad?.(pdf.numPages);
  };

  return (
    <Document
      // long documents crash suspense mode
      suspense={false}
      file={file}
      onLoadSuccess={handleLoad}
      loading={<Loader className="min-h-40!" />}
      error={<p className="p-6 text-center text-sm text-remove">This document could not be opened.</p>}
      className={`flex flex-col items-center gap-4 ${className}`}
    >
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => (
        <PdfPage key={pageNumber} pageNumber={pageNumber} width={width} ratio={ratio}>
          {children?.(pageNumber)}
        </PdfPage>
      ))}
    </Document>
  );
};

export default PdfDocumentView;
