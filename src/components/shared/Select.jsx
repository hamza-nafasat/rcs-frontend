import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";
import Avatar from "./Avatar";

const MAX_RENDERED_OPTIONS = 100;

const normalizeOption = (option) =>
  typeof option === "string" || typeof option === "number"
    ? { value: option, label: String(option) }
    : { ...option, label: option.label ?? String(option.value) };

const Select = ({
  label,
  name,
  value,
  onChange,
  options = [],
  placeholder = "Select an option",
  multiple = false,
  searchable = false,
  clearable = false,
  creatable = false,
  isLoading = false,
  disabled = false,
  // opens the list, changes nothing
  readOnly = false,
  // replaces the closed box text
  summary = "",
  required = false,
  className = "",
  labelClassName = "",
  menuClassName = "",
  id,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef(null);

  const normalizedOptions = useMemo(
    () => options.map(normalizeOption),
    [options],
  );

  const selectedValues = multiple
    ? Array.isArray(value)
      ? value
      : []
    : value === "" || value === undefined || value === null
      ? []
      : [value];

  const selectedLabels = selectedValues.map(
    (selected) =>
      normalizedOptions.find((option) => option.value === selected)?.label ??
      String(selected),
  );

  const visibleOptions = searchable
    ? normalizedOptions.filter((option) =>
        [option.label, option.description].some((text) =>
          String(text ?? "")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
        ),
      )
    : normalizedOptions;

  // long lists show first matches
  const renderedOptions = visibleOptions.slice(0, MAX_RENDERED_OPTIONS);

  // a typed value, not listed
  const trimmedQuery = query.trim();
  const canCreate =
    creatable &&
    trimmedQuery !== "" &&
    !normalizedOptions.some(
      (option) => option.label.toLowerCase() === trimmedQuery.toLowerCase(),
    );

  const closeMenu = () => {
    setOpen(false);
    setQuery("");
  };

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) closeMenu();
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeMenu();
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // emits an event like object
  const emit = (nextValue) => {
    if (!readOnly) onChange?.({ target: { name, value: nextValue } });
  };

  const handleSelect = (optionValue) => {
    if (multiple) {
      emit(
        selectedValues.includes(optionValue)
          ? selectedValues.filter((item) => item !== optionValue)
          : [...selectedValues, optionValue],
      );

      return;
    }

    emit(optionValue);
    closeMenu();
  };

  // enter picks, never submits
  const handleSearchKeyDown = (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (canCreate) handleSelect(trimmedQuery);
    else if (visibleOptions.length === 1) handleSelect(visibleOptions[0].value);
  };

  const handleClear = (event) => {
    event.stopPropagation();
    emit(multiple ? [] : "");
  };

  const hasSelection = selectedValues.length > 0;

  // a starred option keeps its mark
  const selectedOption = !multiple && normalizedOptions.find((option) => option.value === selectedValues[0]);

  // options with a person card
  const hasDetails = normalizedOptions.some(
    (option) => option.description || option.status,
  );

  const triggerText = !hasSelection
    ? placeholder
    : summary
      ? summary
      : multiple && selectedValues.length > 0
        ? `${selectedValues.length} selected`
        : selectedLabels.join(", ");

  return (
    <section className="w-full min-w-40" ref={containerRef}>
      {label && (
        <label
          htmlFor={id ?? name}
          className={`mb-1 block text-sm font-medium text-tertiary ${labelClassName}`}
        >
          {label}
        </label>
      )}

      <div className="relative">
        <button
          id={id ?? name}
          type="button"
          disabled={disabled}
          onClick={() => (open ? closeMenu() : setOpen(true))}
          aria-haspopup={readOnly ? "true" : "listbox"}
          aria-expanded={open}
          aria-required={required}
          className={`flex h-10 w-full cursor-pointer items-center gap-2 rounded-xl border border-[#E5E7EB] px-4 text-left text-sm outline-none focus:border-primary disabled:cursor-not-allowed disabled:bg-gray-50 ${
            readOnly ? "bg-gray-50" : "bg-white"
          } ${className}`}
        >
          <span
            className={`min-w-0 flex-1 truncate ${hasSelection ? "text-tertiary" : "text-muted"}`}
          >
            {triggerText}
            {selectedOption?.isRequired && (
              <span className={selectedOption.isFulfilled ? "text-muted" : "text-remove"}> *</span>
            )}
          </span>

          {clearable && hasSelection && !disabled && !readOnly && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear selection"
              onClick={handleClear}
              className="shrink-0 rounded-full p-0.5 text-secondary hover:bg-gray-100"
            >
              <X size={14} />
            </span>
          )}

          <ChevronDown
            size={16}
            className={`shrink-0 text-secondary transition ${open ? "rotate-180" : ""}`}
          />
        </button>

        {open && (
          <div
            role={readOnly ? undefined : "listbox"}
            aria-multiselectable={readOnly ? undefined : multiple}
            className={`absolute left-0 right-0 z-30 mt-1 rounded-xl border border-gray-100 bg-white p-1 shadow-lg ${menuClassName}`}
          >
            {searchable && (
              <div className="relative p-1">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary"
                />
                <input
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={creatable ? "Search or type..." : "Search..."}
                  className="h-9 w-full rounded-lg border border-[#E5E7EB] pl-8 pr-3 text-sm outline-none focus:border-primary"
                />
              </div>
            )}

            <div
              className={`max-h-60 overflow-y-auto ${
                hasDetails ? "flex flex-col gap-1 p-1" : ""
              }`}
            >
              {canCreate && (
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => handleSelect(trimmedQuery)}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-tertiary transition hover:bg-gray-50"
                >
                  <Plus size={14} className="shrink-0 text-(--color-text-primary)" />
                  <span className="min-w-0 flex-1 truncate">
                    Use "{trimmedQuery}"
                  </span>
                </button>
              )}

              {isLoading ? (
                <p className="px-3 py-4 text-center text-sm text-muted">
                  Loading...
                </p>
              ) : visibleOptions.length === 0 ? (
                !canCreate && (
                  <p className="px-3 py-4 text-center text-sm text-muted">
                    No options found
                  </p>
                )
              ) : readOnly ? (
                <ul>
                  {renderedOptions.map((option) => (
                    <li key={option.value} className="truncate px-3 py-2 text-sm text-tertiary">
                      {option.label}
                    </li>
                  ))}
                </ul>
              ) : (
                renderedOptions.map((option) => {
                  const isSelected = selectedValues.includes(option.value);

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleSelect(option.value)}
                      className={`flex w-full cursor-pointer items-center px-3 text-left text-sm transition ${
                        hasDetails
                          ? `gap-3 rounded-xl border py-2.5 ${isSelected ? "border-orange-200 bg-orange-50/60" : "border-transparent hover:bg-gray-50"}`
                          : "gap-2 rounded-lg py-2 hover:bg-gray-50"
                      } ${isSelected ? "text-tertiary" : "text-secondary"}`}
                    >
                      {multiple && (
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            isSelected
                              ? "border-transparent bg-(--color-primary) text-tertiary"
                              : "border-gray-300"
                          }`}
                        >
                          {isSelected && <Check size={12} />}
                        </span>
                      )}

                      {hasDetails && (
                        <Avatar
                          name={option.label}
                          size={32}
                          rounded="rounded-lg"
                        />
                      )}

                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate ${hasDetails ? "font-medium text-tertiary" : ""}`}
                        >
                          {option.label}
                          {option.isRequired && (
                            <span className={option.isFulfilled ? "text-muted" : "text-remove"}> *</span>
                          )}
                        </span>

                        {option.description && (
                          <span className="block truncate text-xs text-muted">
                            {option.description}
                          </span>
                        )}
                      </span>

                      {/* optional status pill */}
                      {option.status && (
                        <span
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                          style={{
                            color: option.status.color,
                            backgroundColor: option.status.bg,
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: option.status.color }}
                          />
                          {option.status.label}
                        </span>
                      )}

                      {!multiple && isSelected && (
                        <Check
                          size={14}
                          className="shrink-0 text-(--color-text-primary)"
                        />
                      )}
                    </button>
                  );
                })
              )}

              {visibleOptions.length > renderedOptions.length && (
                <p className="px-3 py-2 text-center text-xs text-muted">
                  Showing {renderedOptions.length} of {visibleOptions.length},
                  type to narrow down
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default Select;
