import { Lock, Pencil, X } from "lucide-react";
import Button from "../../shared/Button";
import Input from "../../shared/Input";
import PhoneInput from "../../shared/PhoneInput";

// heading and hint per mode
const MODE_TEXT = {
  add: { heading: "Lock This Location", text: "Other admins cannot use this location until it is released." },
  view: { heading: "Locked Location", text: "Other admins cannot use this location until it is released." },
  edit: { heading: "Edit Location", text: "Save to update this location. Drag the pin on the map to move it." },
};

const MapLockFormModal = ({
  form,
  mode = "add",
  canEdit = false,
  isSaving = false,
  onChange,
  onEdit,
  onSubmit,
  onClose,
}) => {
  const isReadOnly = mode === "view";
  const { heading, text } = MODE_TEXT[mode];
  const getPlaceholder = (placeholder) => (isReadOnly ? "Not added" : placeholder);

  return (
    <div className="fixed inset-0 z-10000 flex items-center justify-center bg-black/50 p-4">
      <form onSubmit={onSubmit} className="flex max-h-[90vh] w-full max-w-110 flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b color-border pb-3">
          <div>
            <h2 className="heading-lg text-tertiary">{heading}</h2>
            <p className="mt-0.5 text-xs text-secondary">{text}</p>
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

        <fieldset disabled={isReadOnly} className="flex flex-col gap-4">
          <Input
            label="Real Estate Agent (Optional)"
            name="agentName"
            value={form.agentName}
            onChange={onChange}
            placeholder={getPlaceholder("Who is helping you search here")}
          />
          <PhoneInput label="Agent Phone (Optional)" name="agentPhone" value={form.agentPhone} onChange={onChange} />

          <section>
            <label htmlFor="lock-note" className="mb-1 block text-sm font-medium text-tertiary">
              Note (Required)
            </label>
            <textarea
              id="lock-note"
              name="note"
              rows={3}
              value={form.note}
              onChange={onChange}
              placeholder={getPlaceholder("Anything your team should know")}
              className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
              required
            />
          </section>
        </fieldset>

        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button
            size="sm"
            variant="bare"
            isDisabled={isSaving}
            onClick={onClose}
            className="w-full border border-cancel bg-white text-sm text-cancel transition hover:bg-gray-50"
          >
            {isReadOnly ? "Close" : "Discard"}
          </Button>
          {isReadOnly && canEdit && (
            <Button key="edit" size="sm" icon={<Pencil size={14} />} onClick={onEdit} className="w-full text-sm">
              Edit
            </Button>
          )}
          {!isReadOnly && (
            <Button
              key="save"
              type="submit"
              size="sm"
              icon={<Lock size={14} />}
              isLoading={isSaving}
              isDisabled={isSaving}
              className="w-full text-sm"
            >
              {mode === "edit" ? "Save Changes" : "Lock Location"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
};

export default MapLockFormModal;
