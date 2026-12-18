import { Search } from "lucide-react";
import DateField from "../../../../components/shared/DateField";
import Input from "../../../../components/shared/Input";
import Select from "../../../../components/shared/Select";

const PipelineDeclinedFilter = ({ filters, setFilters, states = [], className = "" }) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <section className={`grid grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] ${className}`}>
      <Input
        label="Search"
        name="search"
        value={filters.search}
        onChange={handleChange}
        placeholder="Search by name, email, phone or city"
        icon={<Search size={16} />}
      />

      <Select
        label="State"
        name="state"
        value={filters.state}
        onChange={handleChange}
        options={states}
        placeholder="All States"
        multiple
        searchable
        clearable
      />

      <DateField
        label="From"
        placeholder="Start Date"
        name="startDate"
        value={filters.startDate}
        onChange={handleChange}
        max={filters.endDate || undefined}
      />

      <DateField
        label="To"
        placeholder="End Date"
        name="endDate"
        value={filters.endDate}
        onChange={handleChange}
        min={filters.startDate || undefined}
      />
    </section>
  );
};

export default PipelineDeclinedFilter;
