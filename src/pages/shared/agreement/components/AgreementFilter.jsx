import { Search } from "lucide-react";
import Input from "../../../../components/shared/Input";
import Select from "../../../../components/shared/Select";
import { AGREEMENT_STATUS_OPTIONS } from "../../../../utils/agreementStatus";

const AgreementFilter = ({ filters, setFilters }) => {
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Input
        label="Agreement"
        name="search"
        value={filters.search}
        onChange={handleChange}
        placeholder="Search by name or title"
        icon={<Search size={16} />}
      />

      <Select
        label="Status"
        name="status"
        value={filters.status}
        onChange={handleChange}
        options={AGREEMENT_STATUS_OPTIONS}
        placeholder="All Statuses"
        clearable
      />
    </section>
  );
};

export default AgreementFilter;
