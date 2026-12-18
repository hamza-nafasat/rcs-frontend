import { useState } from "react";
import { X } from "lucide-react";
import Input from "../../../../components/shared/Input";
import Select from "../../../../components/shared/Select";
import Button from "../../../../components/shared/Button";

const getStatesSummary = (states) => `${states.length} ${states.length === 1 ? "State" : "States"}`;

const FranchisorAddEditModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  mode = "add",
  isSubmitting = false,
}) => {
  const isEdit = mode === "edit";
  const operatingStates = [...(initialData?.restaurantStates ?? [])].sort();

  const [formData, setFormData] = useState(() => ({
    restaurantName: initialData?.restaurantName || "",
    franchisorEmail: initialData?.franchisorEmail || "",
    firstName: initialData?.firstName || "",
    lastName: initialData?.lastName || "",
  }));

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 px-4">
      <div className="w-full max-w-125 rounded-2xl bg-white p-6 shadow-xl">
        {/* Header */}
        <section className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            {isEdit ? "Edit Franchisor" : "Add New Franchisor"}
          </h2>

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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="First Name *"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="Enter first name"
              required
            />
            <Input
              label="Last Name *"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="Enter last name"
              required
            />
          </div>
          <Input
            label="Franchisor Email *"
            name="franchisorEmail"
            type="email"
            value={formData.franchisorEmail}
            onChange={handleChange}
            placeholder="Enter franchisor email"
            required
          />
          <Input
            label="Restaurant Name *"
            name="restaurantName"
            value={formData.restaurantName}
            onChange={handleChange}
            placeholder="Enter restaurant name"
            required
          />

          {/* only the franchisor changes these */}
          {isEdit && (
            <div>
              <Select
                label="Operating States"
                name="restaurantStates"
                value={operatingStates}
                options={operatingStates}
                summary={getStatesSummary(operatingStates)}
                placeholder="No operating states yet"
                disabled={operatingStates.length === 0}
                multiple
                searchable
                readOnly
              />

              <p className="mt-2 text-xs text-muted">
                View only. The franchisor manages these from their own account. Each state needs its FDD before this
                franchisor counts as covered.
              </p>
            </div>
          )}

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 pt-4 text-sm sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="w-full sm:w-1/2 text-gray-700! bg-gray-100!"
            >
              Cancel
            </Button>

            <Button type="submit" isLoading={isSubmitting} className="w-full sm:w-1/2">
              {isEdit ? "Update" : "Send Invite"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FranchisorAddEditModal;
