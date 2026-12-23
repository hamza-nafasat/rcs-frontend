import { useEffect, useEffectEvent, useState } from "react";
import { Check, Send, Undo2, X } from "lucide-react";
import Button from "../../shared/Button";
import Input from "../../shared/Input";
import ReasonField from "../../shared/ReasonField";
import { PREFERRED_LOCATION_STATUS, preferredStatusOf } from "../../../utils/preferredLocationStatus";
import { findCityAndState } from "../../../utils/placeSearch";
import { formatDate } from "../../../utils/formatTime";

const CANCEL_CLASS = "w-full border border-cancel bg-white text-sm text-cancel transition hover:bg-gray-50";
const DANGER_CLASS = "w-full border border-red-200 bg-white text-sm text-red-600 transition hover:bg-red-50";

// the details under the fields
const ReviewNote = ({ place }) => {
  const { label, text, dot } = preferredStatusOf(place.status);
  const isRejected = place.status === PREFERRED_LOCATION_STATUS.REJECTED;

  return (
    <aside className="flex flex-col gap-1 rounded-xl bg-muted p-3 text-xs text-secondary">
      <p className="flex items-center gap-2">
        <span className={`size-2 shrink-0 rounded-full ${dot}`} />
        <span className={`font-semibold ${text}`}>{label}</span>
        {place.areaName && <span>· Inside {place.areaName}</span>}
      </p>
      <p>
        Requested by {place.applicantName ?? "the franchisee"} on {formatDate(place.createdAt)}
      </p>
      {place.reviewedByName && (
        <p>
          {label} by {place.reviewedByName} on {formatDate(place.reviewedAt)}
        </p>
      )}
      {isRejected && place.rejectReason && <p className="wrap-break-word">Reason: {place.rejectReason}</p>}
    </aside>
  );
};

const PipelinePreferredLocationModal = ({
  mode = "add",
  place,
  form,
  isSaving = false,
  isActing = false,
  onChange,
  onSubmit,
  onClose,
  onWithdraw,
  onApprove,
  onReject,
}) => {
  const [isRejecting, setIsRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const isReadOnly = mode !== "add";

  // never overwrite a typed answer
  const fillAddress = useEffectEvent((found) => {
    if (found?.city && !form.city) onChange?.({ target: { name: "city", value: found.city } });
    if (found?.state && !form.state) onChange?.({ target: { name: "state", value: found.state } });
  });

  // a dropped pin fills its address
  const lat = place?.lat;
  const lng = place?.lng;
  useEffect(() => {
    if (isReadOnly || lat == null) return;
    let isCurrent = true;
    findCityAndState({ lat, lng })
      .then((found) => isCurrent && fillAddress(found))
      .catch(() => null);
    return () => {
      isCurrent = false;
    };
  }, [isReadOnly, lat, lng]);

  const canWithdraw = isReadOnly && place?.canWithdraw && onWithdraw;
  const canReview = isReadOnly && place?.canReview && onApprove && onReject;

  return (
    <div className="fixed inset-0 z-10000 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={onSubmit}
        className="flex max-h-[90vh] w-full max-w-110 flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b color-border pb-3">
          <div>
            <h2 className="heading-lg text-tertiary">{isReadOnly ? "Preferred Location" : "Add Preferred Location"}</h2>
            <p className="mt-0.5 text-xs text-secondary">
              {isReadOnly
                ? "A location the franchisee asked for."
                : "The franchisor reviews it. It must be inside one of the franchisor's areas."}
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

        <fieldset disabled={isReadOnly} className="flex flex-col gap-4">
          <Input
            label="Franchise Name"
            name="franchiseName"
            value={form.franchiseName}
            onChange={onChange}
            placeholder="e.g. Pizza Town Downtown"
            required
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="City" name="city" value={form.city} onChange={onChange} placeholder="City" required />
            <Input label="State" name="state" value={form.state} onChange={onChange} placeholder="State" required />
          </div>

          <section>
            <label htmlFor="preferred-note" className="mb-1 block text-sm font-medium text-tertiary">
              Note (Required)
            </label>
            <textarea
              id="preferred-note"
              name="note"
              rows={3}
              maxLength={1000}
              value={form.note}
              onChange={onChange}
              placeholder="Why this location suits you"
              className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
              required
            />
          </section>
        </fieldset>

        {isReadOnly && place && <ReviewNote place={place} />}

        {isRejecting && (
          <section>
            <ReasonField id="preferred-reject-reason" value={reason} onChange={setReason} placeholder="e.g. Too close to another franchise" />
          </section>
        )}

        <footer className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button size="sm" variant="bare" isDisabled={isSaving || isActing} onClick={onClose} className={CANCEL_CLASS}>
            {isReadOnly ? "Close" : "Discard"}
          </Button>

          {!isReadOnly && (
            <Button
              type="submit"
              size="sm"
              icon={<Send size={14} />}
              isLoading={isSaving}
              isDisabled={isSaving}
              className="w-full text-sm"
            >
              Send Request
            </Button>
          )}

          {canWithdraw && (
            <Button size="sm" variant="bare" icon={<Undo2 size={14} />} isLoading={isActing} isDisabled={isActing} onClick={onWithdraw} className={DANGER_CLASS}>
              Withdraw Request
            </Button>
          )}

          {canReview && !isRejecting && (
            <>
              <Button size="sm" variant="bare" icon={<X size={14} />} isDisabled={isActing} onClick={() => setIsRejecting(true)} className={DANGER_CLASS}>
                Reject
              </Button>
              <Button size="sm" icon={<Check size={14} />} isLoading={isActing} isDisabled={isActing} onClick={onApprove} className="w-full text-sm">
                Approve
              </Button>
            </>
          )}

          {canReview && isRejecting && (
            <Button
              size="sm"
              variant="bare"
              icon={<X size={14} />}
              isLoading={isActing}
              isDisabled={isActing || !reason.trim()}
              onClick={() => onReject(reason.trim())}
              className="w-full bg-red-600 text-sm text-white transition hover:bg-red-700"
            >
              Confirm Reject
            </Button>
          )}
        </footer>
      </form>
    </div>
  );
};

export default PipelinePreferredLocationModal;
