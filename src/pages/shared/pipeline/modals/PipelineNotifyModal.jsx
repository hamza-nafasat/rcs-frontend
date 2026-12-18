import { useState } from "react";
import { Send, X } from "lucide-react";
import Button from "../../../../components/shared/Button";
import Input from "../../../../components/shared/Input";
import Select from "../../../../components/shared/Select";
import { defaultEmailOf, MAX_RECIPIENTS } from "../utils/declinedNotify";

const PipelineNotifyModal = ({ isOpen, onClose, onSubmit, group, isSending = false }) => {
  const [form, setForm] = useState(() => defaultEmailOf(group ?? {}));

  if (!isOpen) return null;

  const { applicants, brandName } = group;
  const emails = applicants.filter(({ _id }) => form.ids.includes(_id)).map(({ email }) => email);
  const isTooMany = form.ids.length > MAX_RECIPIENTS;
  const canSend = form.ids.length > 0 && !isTooMany && form.subject.trim() && form.message.trim();

  const handleChange = ({ target }) => setForm((prev) => ({ ...prev, [target.name]: target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (canSend) onSubmit?.(form);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="flex max-h-[90vh] w-full max-w-150 flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        {/* Heading */}
        <header className="flex items-start justify-between gap-4 border-b color-border pb-3">
          <div className="min-w-0">
            <h2 className="heading-lg text-tertiary">Notify Applicants</h2>
            <p className="mt-0.5 text-xs text-secondary">
              Sent as {brandName} via PRO-RCS. Replies go to the franchisor&apos;s email.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="cursor-pointer rounded-full p-1 text-muted transition hover:bg-active"
          >
            <X size={20} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Recipients */}
          <div>
            <Select
              label="To *"
              name="ids"
              value={form.ids}
              onChange={handleChange}
              options={applicants.map(({ _id, fullName, email }) => ({
                value: _id,
                label: fullName,
                description: email,
              }))}
              summary={emails.join(", ")}
              placeholder="Select applicants"
              multiple
              searchable
            />
            <p className={`mt-1 text-xs ${isTooMany ? "text-remove" : "text-muted"}`}>
              {isTooMany
                ? `You can email up to ${MAX_RECIPIENTS} applicants at once.`
                : `${form.ids.length} selected. Each person gets their own email and cannot see the others.`}
            </p>
          </div>

          <Input
            label="Subject *"
            name="subject"
            value={form.subject}
            onChange={handleChange}
            maxLength={150}
            required
          />

          {/* Body */}
          <section>
            <label htmlFor="notify-message" className="mb-1 block text-sm font-medium text-tertiary">
              Body *
            </label>
            <textarea
              id="notify-message"
              name="message"
              rows={11}
              value={form.message}
              onChange={handleChange}
              maxLength={5000}
              className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
              required
            />
            <p className="text-xs text-muted">&quot;Hi [applicant name],&quot; is added at the top for you.</p>
          </section>

          {/* Actions */}
          <footer className="flex flex-col-reverse gap-3 sm:flex-row">
            <Button
              variant="bare"
              size="sm"
              isDisabled={isSending}
              onClick={onClose}
              className="w-full border border-cancel bg-white text-cancel transition hover:bg-muted"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              icon={<Send size={15} />}
              isLoading={isSending}
              isDisabled={!canSend}
              className="w-full"
            >
              {isSending ? "Sending…" : "Send Email"}
            </Button>
          </footer>
        </form>
      </div>
    </div>
  );
};

export default PipelineNotifyModal;
