import { useEffect, useEffectEvent, useState } from "react";
import { Check, Send, X } from "lucide-react";
import Button from "../../shared/Button";
import Input from "../../shared/Input";
import ReasonField from "../../shared/ReasonField";
import PipelinePreferredLocationNote from "./PipelinePreferredLocationNote";
import { findCityAndState } from "../../../utils/placeSearch";

const CANCEL_CLASS = "w-full border border-cancel bg-white text-sm text-cancel transition hover:bg-gray-50";
const DANGER_CLASS = "w-full border border-red-200 bg-white text-sm text-red-600 transition hover:bg-red-50";

// the words each box shows
const HEADINGS = {
  add: ["Add Preferred Location", "The franchisor reviews it. It must be inside one of the franchisor's areas."],
  lockOffer: ["Locked by Admin", "Request it from the franchisor with your details, or reject it with a reason."],
  lock: ["Locked by Admin", "A location the admin is holding for you."],
  own: ["Preferred Location", "Your suggestion. The franchisor reviews it."],
  view: ["Preferred Location", "A location the franchisee asked for."],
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
  onRequestLock,
  onDeclineLock,
  onApprove,
  onReject,
}) => {
  const [isRejecting, setIsRejecting] = useState(false);
  const [reason, setReason] = useState("");
  // an untouched hold can be answered
  const isLockOffer = Boolean(place?.isLock && onRequestLock && !place.declinedAt && !place.isRequested);
  const isReadOnly = mode !== "add" && !isLockOffer;
  const boxKind = (mode === "add" && "add") || (isLockOffer && "lockOffer") || (place?.isLock && "lock") || (onRequestLock && "own") || "view";
  const [heading, subheading] = HEADINGS[boxKind];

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
  const canDecline = isLockOffer && onDeclineLock;
  // one reason box, two uses
  const handleConfirmReject = () => (canDecline ? onDeclineLock(reason.trim()) : onReject(reason.trim()));

  return (
    <div className="fixed inset-0 z-10000 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={onSubmit}
        className="flex max-h-[90vh] w-full max-w-110 flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b color-border pb-3">
          <div>
            <h2 className="heading-lg text-tertiary">{heading}</h2>
            <p className="mt-0.5 text-xs text-secondary">{subheading}</p>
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

        {boxKind !== "lock" && (
          <fieldset disabled={isReadOnly || isRejecting} className="flex flex-col gap-4">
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
        )}

        {mode !== "add" && place && <PipelinePreferredLocationNote place={place} />}

        {isRejecting && (
          <section>
            <ReasonField
              id="preferred-reject-reason"
              value={reason}
              onChange={setReason}
              placeholder={canDecline ? "e.g. Too far from where I live" : "e.g. Too close to another franchise"}
            />
          </section>
        )}

        <footer className="flex flex-col-reverse gap-3 sm:flex-row">
          <Button size="sm" variant="bare" isDisabled={isSaving || isActing} onClick={onClose} className={CANCEL_CLASS}>
            {mode === "add" ? "Discard" : "Close"}
          </Button>

          {canDecline && !isRejecting && (
            <Button
              size="sm"
              variant="bare"
              icon={<X size={14} />}
              isDisabled={isActing}
              onClick={() => setIsRejecting(true)}
              className={DANGER_CLASS}
            >
              Reject
            </Button>
          )}

          {!isReadOnly && !isRejecting && (
            <Button
              type="submit"
              size="sm"
              icon={<Send size={14} />}
              isLoading={isSaving || (isLockOffer && isActing)}
              isDisabled={isSaving || isActing}
              className="w-full text-sm"
            >
              {isLockOffer ? "Request Location" : "Send Request"}
            </Button>
          )}

          {canWithdraw && (
            <Button
              size="sm"
              variant="bare"
              icon={<X size={14} />}
              isLoading={isActing}
              isDisabled={isActing}
              onClick={onWithdraw}
              className={DANGER_CLASS}
            >
              Reject Request
            </Button>
          )}

          {canReview && !isRejecting && (
            <>
              <Button
                size="sm"
                variant="bare"
                icon={<X size={14} />}
                isDisabled={isActing}
                onClick={() => setIsRejecting(true)}
                className={DANGER_CLASS}
              >
                Reject
              </Button>
              <Button
                size="sm"
                icon={<Check size={14} />}
                isLoading={isActing}
                isDisabled={isActing}
                onClick={onApprove}
                className="w-full text-sm"
              >
                Approve
              </Button>
            </>
          )}

          {(canReview || canDecline) && isRejecting && (
            <Button
              size="sm"
              variant="bare"
              icon={<X size={14} />}
              isLoading={isActing}
              isDisabled={isActing || !reason.trim()}
              onClick={handleConfirmReject}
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
