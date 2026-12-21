import { Lock, PenTool, X } from "lucide-react";
import Button from "../../shared/Button";
import Input from "../../shared/Input";
import PhoneInput from "../../shared/PhoneInput";
import { formatAreaSize } from "../../../utils/distance";

const MapLockFormModal = ({ form, areaKm2, error = "", isSaving = false, onChange, onEditShape, onSubmit, onClose }) => (
  <div className="fixed inset-0 z-10000 flex items-center justify-center bg-black/50 p-4">
    <form onSubmit={onSubmit} className="flex max-h-[90vh] w-full max-w-110 flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
      <header className="flex items-start justify-between gap-4 border-b color-border pb-3">
        <div>
          <h2 className="heading-lg text-tertiary">Lock This Area</h2>
          <p className="mt-0.5 text-xs text-secondary">
            Other admins cannot use this area until it is released. Size: {formatAreaSize(areaKm2)}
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

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <Input
        label="Real Estate Agent (Optional)"
        name="agentName"
        value={form.agentName}
        onChange={onChange}
        placeholder="Who is helping you search here"
      />
      <PhoneInput label="Agent Phone (Optional)" name="agentPhone" value={form.agentPhone} onChange={onChange} />

      <section>
        <label htmlFor="lock-note" className="mb-1 block text-sm font-medium text-tertiary">
          Note (Optional)
        </label>
        <textarea
          id="lock-note"
          name="note"
          rows={3}
          value={form.note}
          onChange={onChange}
          placeholder="Anything your team should know"
          className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
        />
      </section>

      <Button
        size="sm"
        variant="bare"
        icon={<PenTool size={14} />}
        isDisabled={isSaving}
        onClick={onEditShape}
        className="w-full border color-border bg-white text-sm text-tertiary transition hover:bg-gray-50"
      >
        Edit Area
      </Button>

      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Button
          size="sm"
          variant="bare"
          isDisabled={isSaving}
          onClick={onClose}
          className="w-full border border-cancel bg-white text-sm text-cancel transition hover:bg-gray-50"
        >
          Discard
        </Button>
        <Button
          type="submit"
          size="sm"
          icon={<Lock size={14} />}
          isLoading={isSaving}
          isDisabled={isSaving || Boolean(error)}
          className="w-full text-sm"
        >
          Lock Area
        </Button>
      </div>
    </form>
  </div>
);

export default MapLockFormModal;
