// a required reason inside a confirm dialog
const ReasonField = ({ id, value, onChange, placeholder }) => (
  <>
    <label htmlFor={id} className="mb-1 block text-sm font-medium text-tertiary">
      Reason *
    </label>
    <textarea
      id={id}
      name="reason"
      rows={3}
      maxLength={500}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
    />
  </>
);

export default ReasonField;
