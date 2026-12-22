import { useState } from "react";
import { X } from "lucide-react";
import Input from "../../../../components/shared/Input";
import DateField from "../../../../components/shared/DateField";
import Select from "../../../../components/shared/Select";
import FileUpload from "../../../../components/shared/FileUpload";
import Button from "../../../../components/shared/Button";
import { useGetAllFddsQuery } from "../../../../store/apis/shared/fdd.apis";
import { useFddStates } from "../../../../utils/fddStateHelper";

const INITIAL_FORM = {
  title: "",
  version: "",
  issueDate: "",
  dueDate: "",
  restaurant: "",
  country: "United States",
  state: "",
  isFillRequired: true,
};

// the restaurant arrives populated
const toForm = (document) =>
  document
    ? {
        ...INITIAL_FORM,
        title: document.title ?? "",
        version: document.version ?? "",
        issueDate: document.issueDate ?? "",
        dueDate: document.dueDate ?? "",
        restaurant: document.restaurant?._id ?? document.restaurant ?? "",
        country: document.country ?? INITIAL_FORM.country,
        state: document.state ?? INITIAL_FORM.state,
        isFillRequired: document.isFillRequired ?? INITIAL_FORM.isFillRequired,
      }
    : INITIAL_FORM;

const FddAddEditModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  mode = "add",
  isSubmitting = false,
  franchisors = [],
}) => {
  const isAdd = mode === "add";
  const [formData, setFormData] = useState(() => toForm(initialData));
  const [file, setFile] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    // another brand needs its own pick
    if (name === "restaurant") return setFormData((prev) => ({ ...prev, restaurant: value, state: "" }));
    setFormData((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  // what this brand already has on file
  const { data: brandFdds } = useGetAllFddsQuery(
    { restaurant: formData.restaurant },
    { skip: !formData.restaurant },
  );
  const uploadedStates = new Set((brandFdds?.data ?? []).map((document) => document?.state));

  // general, then each operating state
  const { generalState, isRegistrationState } = useFddStates();
  const selectedFranchisor = franchisors.find((franchisor) => franchisor.value === formData.restaurant);
  const operatingStates = [...new Set(selectedFranchisor?.restaurantStates ?? [])];
  const brandStates = operatingStates.length ? [generalState, ...operatingStates] : [];

  // general is needed while a plain state has no fdd
  const isNeeded = (state) =>
    state === generalState
      ? operatingStates.some((operating) => !isRegistrationState(operating) && !uploadedStates.has(operating))
      : isRegistrationState(state);
  const neededOptions = brandStates.map((state) =>
    isNeeded(state) ? { value: state, label: state, isRequired: true, isFulfilled: uploadedStates.has(state) } : state,
  );

  // an older document keeps its state
  const isOutsideBrand = formData.state !== "" && !brandStates.includes(formData.state);
  const stateOptions = isOutsideBrand
    ? [...neededOptions, { value: formData.state, label: `${formData.state} · not an operating state` }]
    : neededOptions;

  // the ones this brand has still to upload
  const missingStates = brandStates.filter((state) => isNeeded(state) && !uploadedStates.has(state));
  const hasNoStates = formData.restaurant !== "" && operatingStates.length === 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...formData, file });
  };

  // a new document needs its pdf and dates
  const isComplete =
    formData.title.trim() !== "" &&
    formData.version.trim() !== "" &&
    formData.restaurant !== "" &&
    formData.state !== "" &&
    (!isAdd || (file && formData.issueDate && formData.dueDate));

  if (!isOpen) return null;

  return (
    <article className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 px-4 py-4 sm:items-center sm:py-6">
      <article className="max-h-[calc(100dvh-2rem)] w-full max-w-150 overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-3rem)] sm:p-6">
        {/* Header */}
        <section className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {isAdd ? "Upload FDD Document" : "Edit FDD Document"}
            </h2>

            <p className="mt-1 text-sm text-secondary">
              {isAdd
                ? "Add a new version of the franchise disclosure document for this brand and state."
                : "Update the details of this franchise disclosure document, or replace the PDF."}
            </p>
          </div>

          <button
            aria-label="Close dialog"
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </section>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Title & version */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <Input
                label="Document Title *"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. California State FDD 2025"
                required
              />
            </div>

            <div className="sm:col-span-5">
              <Input
                label="Version Identifier *"
                name="version"
                value={formData.version}
                onChange={handleChange}
                placeholder="e.g. v3.2"
                required
              />
            </div>
          </section>

          {/* Which brand, and where it applies */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Restaurant Brand *"
              name="restaurant"
              value={formData.restaurant}
              onChange={handleChange}
              placeholder={franchisors.length === 0 ? "No franchisors yet" : "Select a restaurant"}
              options={franchisors}
              searchable
              required
            />

            <div className="flex flex-col gap-1">
              <Select
                label="FDD State *"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder={
                  formData.restaurant === "" ? "Select a brand first" : hasNoStates ? "No operating states" : "Select state"
                }
                options={stateOptions}
                disabled={stateOptions.length === 0}
                searchable
                required
              />

              {hasNoStates && (
                <p className="text-xs text-remove">Add an operating state to this franchisor first.</p>
              )}

              {/* only while something is outstanding */}
              {missingStates.length > 0 && (
                <p className="text-xs text-muted">
                  <span className="text-remove">*</span> still missing for this brand&apos;s locations
                </p>
              )}
            </div>
          </section>

          {/* Issue & due date */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <DateField
              label="Issue Date *"
              placeholder="Select issue date"
              name="issueDate"
              value={formData.issueDate}
              onChange={handleChange}
              max={formData.dueDate || undefined}
            />
          
            <DateField
              label="Due Date *"
              placeholder="Select due date"
              name="dueDate"
              value={formData.dueDate}
              onChange={handleChange}
              min={formData.issueDate || undefined}
            />
          </section>

          {/* PDF File Upload */}
          <section>
            <FileUpload
              label={isAdd ? "PDF Document *" : "Replace PDF Document"}
              accept=".pdf"
              hint="An FDD is always a PDF, up to 25MB"
              file={file}
              onFileChange={setFile}
            />
          </section>

          {/* Does the franchisee have to sign it */}
          <section>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition ${
                formData.isFillRequired ? "border-primary bg-moderator" : "color-border bg-white hover:bg-muted"
              }`}
            >
              <input
                type="checkbox"
                name="isFillRequired"
                checked={formData.isFillRequired}
                onChange={handleChange}
                className="mt-0.5 h-4 w-4 shrink-0 accent-(--color-primary)"
              />

              <span className="min-w-0">
                <span className="block text-sm font-medium text-tertiary">Fill required from franchisee</span>
                <span className="block text-xs text-muted">
                  The franchisee sees the Fill FDD action only when this is on
                </span>
              </span>
            </label>
          </section>

          {/* Actions */}
          <section className="flex flex-col-reverse gap-3 pt-4 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="w-full sm:w-1/2 text-gray-700! bg-gray-100! px-3! py-2! sm:px-4! sm:py-2.5!"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              isLoading={isSubmitting}
              isDisabled={!isComplete}
              className="w-full sm:w-1/2 px-3! py-2! sm:px-4! sm:py-2.5!"
            >
              {isAdd ? "Upload FDD" : "Save Changes"}
            </Button>
          </section>
        </form>
      </article>
    </article>
  );
};

export default FddAddEditModal;
