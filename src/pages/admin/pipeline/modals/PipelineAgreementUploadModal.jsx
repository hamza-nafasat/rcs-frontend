import { useState } from "react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import Button from "../../../../components/shared/Button";
import FileUpload from "../../../../components/shared/FileUpload";
import Input from "../../../../components/shared/Input";
import { useCreateAgreementMutation } from "../../../../store/apis/shared/agreement.apis";

const MAX_FILE_SIZE = 25 * 1024 * 1024;

const PipelineAgreementUploadModal = ({ isOpen, onClose, pipelineId, applicantName }) => {
  const [title, setTitle] = useState("Franchise Agreement");
  const [file, setFile] = useState(null);
  const [createAgreement, { isLoading }] = useCreateAgreementMutation();

  if (!isOpen) return null;

  // the form stays open on failure
  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = new FormData();
    body.append("pipeline", pipelineId);
    body.append("title", title.trim());
    body.append("file", file);

    try {
      const response = await createAgreement(body).unwrap();
      toast.success(response?.message);
      onClose?.();
    } catch {
      // the toast already reported it
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-4">
      <article className="max-h-[90vh] w-full max-w-150 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <header className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-tertiary">Upload Agreement</h2>
            <p className="mt-1 text-sm text-secondary">{applicantName ?? "The franchisee"} gets it first, reads it and signs it.</p>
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

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Agreement Title *"
            name="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            required
          />

          <FileUpload
            label="PDF Document *"
            accept=".pdf"
            hint="An agreement is always a PDF, up to 25MB"
            maxSize={MAX_FILE_SIZE}
            file={file}
            onFileChange={setFile}
          />

          <footer className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button variant="bare" size="sm" onClick={onClose} className="border color-border bg-white text-sm text-cancel">
              Cancel
            </Button>

            <Button
              type="submit"
              size="sm"
              isLoading={isLoading}
              isDisabled={!title.trim() || !file}
              className="text-sm"
            >
              Send to Franchisee
            </Button>
          </footer>
        </form>
      </article>
    </div>
  );
};

export default PipelineAgreementUploadModal;
