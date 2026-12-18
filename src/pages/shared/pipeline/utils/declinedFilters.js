const DECLINED_INITIAL_FILTERS = { search: "", state: [], startDate: "", endDate: "" };

// the same day the reader sees
const toLocalDay = (value) => {
  const date = new Date(value);
  const pad = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const includesText = (text, query) =>
  String(text ?? "")
    .toLowerCase()
    .includes(query.trim().toLowerCase());

const statesOf = (applications = []) =>
  [...new Set(applications.map((application) => application?.state).filter(Boolean))].sort();

const filterDeclined = (applications = [], filters = DECLINED_INITIAL_FILTERS) =>
  applications.filter((application) => {
    const day = toLocalDay(application?.declinedAt);
    const matchSearch = [
      application?.fullName,
      application?.email,
      application?.phone,
      application?.city,
      application?.brandName,
      application?.franchiseName,
    ].some((text) => includesText(text, filters.search));
    const matchState = filters.state.length === 0 || filters.state.includes(application?.state);
    const matchStart = !filters.startDate || day >= filters.startDate;
    const matchEnd = !filters.endDate || day <= filters.endDate;

    return matchSearch && matchState && matchStart && matchEnd;
  });

export { DECLINED_INITIAL_FILTERS, filterDeclined, statesOf };
