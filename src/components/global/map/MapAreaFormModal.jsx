import { MapPin, PenTool, X } from "lucide-react";
import { formatAreaSize } from "../../../utils/distance";

// no minus or exponent
const BLOCKED_NUMBER_KEYS = ["-", "+", "e", "E"];

const LABEL_CLASSES = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-tertiary";
const INPUT_CLASSES =
  "h-10 w-full rounded-xl border color-border bg-white text-sm outline-none transition focus:border-(--color-primary)";

const MilesField = ({ id, label, name, value, placeholder, hint, error, onChange }) => (
  <div>
    <label htmlFor={id} className={LABEL_CLASSES}>
      {label}
    </label>
    <div className="relative flex items-center">
      <input
        id={id}
        name={name}
        type="number"
        required
        min="0.1"
        step="0.1"
        value={value}
        onChange={onChange}
        onKeyDown={(event) => BLOCKED_NUMBER_KEYS.includes(event.key) && event.preventDefault()}
        placeholder={placeholder}
        className={`${INPUT_CLASSES} pl-3.5 pr-14 font-semibold text-tertiary`}
      />
      <span className="absolute right-3 rounded-md bg-gray-100 px-2.5 py-1 text-xs font-bold text-secondary">mi</span>
    </div>
    <p className={`mt-1 text-[11px] ${error ? "text-red-500" : "text-muted"}`}>{error || hint}</p>
  </div>
);

// drawn areas have no radius
const MapAreaFormModal = ({
  form,
  center,
  areaKm2,
  isDrawn = false,
  errors = {},
  onChange,
  onEditShape,
  onSubmit,
  onClose,
}) => (
  <div
    className="fixed inset-0 flex items-center justify-center p-4"
    style={{ zIndex: 10000, background: "rgba(0,0,0,0.5)" }}
  >
    <div
      className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      style={{ width: 440, maxWidth: "100%" }}
    >
      <header className="flex items-center justify-between border-b color-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-50">
            <MapPin size={16} className="text-primary" />
          </span>
          <div>
            <h3 className="text-base font-bold text-tertiary">Area Details</h3>
            <p className="text-xs text-secondary">
              {isDrawn ? "Name the area you drew." : "Name the area and set how far it reaches."}
            </p>
          </div>
        </div>
        <button
          aria-label="Close"
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-full p-1.5 text-secondary transition hover:bg-gray-100"
        >
          <X size={16} />
        </button>
      </header>

      <div className="flex flex-col gap-4 p-5">
        <div>
          <label htmlFor="area-name" className={LABEL_CLASSES}>
            Area Name *
          </label>
          <input
            id="area-name"
            name="name"
            type="text"
            required
            value={form.name}
            onChange={onChange}
            placeholder="e.g. Downtown Territory"
            className={`${INPUT_CLASSES} px-3.5`}
          />
        </div>

        {!isDrawn && (
          <MilesField
            id="area-radius"
            label="Radius *"
            name="radius"
            value={form.radius}
            placeholder="e.g. 25"
            hint="The circle this area covers around the place you picked"
            error={errors.radius}
            onChange={onChange}
          />
        )}

        <MilesField
          id="area-distance"
          label="Distance Allowed between branches *"
          name="distance"
          value={form.distance}
          placeholder="e.g. 5"
          hint="Two branches inside this area must be at least this far apart"
          error={errors.distance}
          onChange={onChange}
        />

        <div className="grid grid-cols-2 gap-2 rounded-xl border color-border bg-gray-50/70 p-3.5 text-center">
          <div>
            <p className="text-[10px] font-semibold uppercase text-secondary">Surface Area</p>
            <p className="mt-0.5 text-sm font-bold text-primary">{areaKm2 > 0 ? formatAreaSize(areaKm2) : "—"}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase text-secondary">Center</p>
            <p className="mt-0.5 text-[11px] font-semibold leading-tight text-tertiary">
              {center.lat.toFixed(3)}°, {center.lng.toFixed(3)}°
            </p>
          </div>
        </div>

        {isDrawn && (
          <button
            type="button"
            onClick={onEditShape}
            className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border color-border bg-white text-xs font-semibold text-tertiary transition hover:bg-gray-50"
          >
            <PenTool size={13} />
            Edit Area
          </button>
        )}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onClose}
            className="h-10 shrink-0 cursor-pointer rounded-xl border color-border bg-white text-xs font-semibold text-cancel transition hover:bg-gray-50 sm:flex-1"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={Boolean(errors.radius || errors.distance)}
            className="h-10 shrink-0 cursor-pointer rounded-xl bg-(--color-primary) text-xs font-bold text-tertiary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1"
          >
            Save Area Details
          </button>
        </div>
      </div>
    </div>
  </div>
);

export default MapAreaFormModal;
