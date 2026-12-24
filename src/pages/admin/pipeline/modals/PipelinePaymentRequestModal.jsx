import { useState } from "react";
import { Send, X } from "lucide-react";
import Button from "../../../../components/shared/Button";
import { PAYMENT_REQUEST_MESSAGE } from "../utils/data";

const PipelinePaymentRequestModal = ({ isOpen, onClose, onSubmit, applicantName }) => {
  const [message, setMessage] = useState(PAYMENT_REQUEST_MESSAGE);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSaving(true);
    try {
      await onSubmit?.(message);
      onClose?.();
    } catch {
      // the toast already reported it
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="flex max-h-[90vh] w-full max-w-150 flex-col gap-5 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        {/* Heading */}
        <header className="flex items-start justify-between gap-4 border-b color-border pb-3">
          <div className="min-w-0">
            <h2 className="heading-lg text-tertiary">Make a Payment Request</h2>
            <p className="mt-0.5 text-xs text-secondary">
              {applicantName ?? "The franchisee"} gets this by email with an Upload Document button
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-1 text-muted transition hover:bg-active"
          >
            <X size={20} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <section className="w-full">
            <p className="mb-1 text-sm font-medium text-tertiary">Title</p>
            <p className="rounded-xl bg-muted p-3 text-sm text-secondary">Payment Transaction Wire Request</p>
          </section>

          <section className="w-full">
            <label htmlFor="payment-message" className="mb-1 block text-sm font-medium text-tertiary">
              Message *
            </label>
            <textarea
              id="payment-message"
              name="message"
              rows={9}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
              required
            />
          </section>

          <footer className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              type="button"
              variant="bare"
              isDisabled={isSaving}
              onClick={onClose}
              className="w-full border border-cancel bg-white py-2.5 text-cancel transition hover:bg-muted sm:w-1/2"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              icon={<Send size={15} />}
              isLoading={isSaving}
              isDisabled={isSaving}
              className="w-full py-2.5 text-white sm:w-1/2"
            >
              {isSaving ? "Sending…" : "Send Request"}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
};

export default PipelinePaymentRequestModal;
