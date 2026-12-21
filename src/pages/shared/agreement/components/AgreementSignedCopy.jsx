import { useRef } from "react";
import toast from "react-hot-toast";
import { FileCheck2, Upload, X } from "lucide-react";
import Button from "../../../../components/shared/Button";
import { hasDownloadedAgreement } from "../../../../utils/agreementDownload";

const PDF_TYPE = "application/pdf";
const MAX_FILE_SIZE = 25 * 1024 * 1024;

// signed elsewhere, uploaded back
const AgreementSignedCopy = ({ agreement, file, onFileChange }) => {
  const inputRef = useRef(null);
  const isDownloaded = hasDownloadedAgreement(agreement);

  const handleChange = (event) => {
    const [selected] = event.target.files;
    // the same file can be picked again
    event.target.value = "";
    if (!selected) return;
    if (selected.type !== PDF_TYPE) return toast.error("The signed copy must be a PDF file");
    if (selected.size > MAX_FILE_SIZE) return toast.error("The signed copy must be under 25MB");
    onFileChange(selected);
  };

  if (file)
    return (
      <div className="flex items-center gap-3 rounded-xl border color-border bg-muted p-3">
        <FileCheck2 size={18} className="shrink-0 text-revenue" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-secondary">Your signed copy</p>
          <p className="truncate text-sm font-medium text-tertiary" title={file.name}>
            {file.name}
          </p>
        </div>
        <button
          type="button"
          aria-label="Remove signed copy"
          onClick={() => onFileChange(null)}
          className="shrink-0 rounded-full p-1 text-muted hover:bg-active"
        >
          <X size={16} />
        </button>
      </div>
    );

  return (
    <section className="flex flex-col gap-2 border-t color-border pt-4">
      <input ref={inputRef} type="file" name="signedCopy" accept=".pdf" onChange={handleChange} className="hidden" />
      <Button
        variant="bare"
        size="sm"
        icon={<Upload size={16} />}
        isDisabled={!isDownloaded}
        onClick={() => inputRef.current?.click()}
        className="border color-border bg-white text-sm text-tertiary"
      >
        Upload Signed Copy
      </Button>

      <p className="text-xs text-muted">
        {isDownloaded
          ? "Upload the full signed document as a PDF, up to 25MB."
          : "To upload a signed copy, close this and download the document first."}
      </p>
    </section>
  );
};

export default AgreementSignedCopy;
