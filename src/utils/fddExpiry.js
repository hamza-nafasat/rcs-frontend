// reminders start this long before due
const FDD_EXPIRY_ALERT_MONTHS = 5;

const EXPIRY_STYLES = {
  safe: "text-gray-900",
  soon: "text-amber-600",
  expired: "text-red-600",
  none: "text-gray-500",
};

// days are plain YYYY-MM-DD strings
const partsOf = (day) => String(day).split("-").map(Number);

const pad = (value) => String(value).padStart(2, "0");

const localToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// month ends clamp, never overflow
const addMonths = (day, months) => {
  const [year, month, date] = partsOf(day);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  return `${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}-${pad(Math.min(date, lastDay))}`;
};

const dayCount = (from, to) => {
  const [fromYear, fromMonth, fromDate] = partsOf(from);
  const [toYear, toMonth, toDate] = partsOf(to);
  return Math.round((Date.UTC(toYear, toMonth - 1, toDate) - Date.UTC(fromYear, fromMonth - 1, fromDate)) / 86400000);
};

const plural = (count, unit) => `${count} ${unit}${count === 1 ? "" : "s"}`;

// like 2 months 20 days
const timeLeftBetween = (from, to) => {
  const [fromYear, fromMonth, fromDate] = partsOf(from);
  const [toYear, toMonth, toDate] = partsOf(to);
  let months = (toYear - fromYear) * 12 + (toMonth - fromMonth);
  if (toDate < fromDate) months -= 1;

  const days = dayCount(addMonths(from, months), to);
  return [months && plural(months, "month"), days && plural(days, "day")].filter(Boolean).join(" ");
};

// label and color for a due date
const expiryOf = (dueDate) => {
  if (!dueDate) return { label: "—", className: EXPIRY_STYLES.none };

  const today = localToday();
  if (dueDate < today) return { label: "Expired", className: EXPIRY_STYLES.expired };
  if (dueDate === today) return { label: "Expires today", className: EXPIRY_STYLES.expired };

  const isSoon = dueDate <= addMonths(today, FDD_EXPIRY_ALERT_MONTHS);
  return { label: timeLeftBetween(today, dueDate), className: isSoon ? EXPIRY_STYLES.soon : EXPIRY_STYLES.safe };
};

export { expiryOf };
