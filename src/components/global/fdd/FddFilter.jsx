import { Search } from "lucide-react";
import Input from "../../shared/Input";
import Select from "../../shared/Select";
import { useFddStates } from "../../../utils/fddStateHelper";

// franchisors are passed on admin only
const FddFilter = ({ filters, setFilters, franchisors = [] }) => {
  const { allFddStates } = useFddStates();
  const hasRestaurantFilter = franchisors.length > 0;
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  return (
    // three fields share the row, two split it
    <section className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${hasRestaurantFilter ? "lg:grid-cols-3" : ""}`}>
      {/* Document */}
      <Input
        label="Document"
        name="search"
        value={filters.search}
        onChange={handleChange}
        placeholder="Search by title"
        icon={<Search size={16} />}
      />

      {hasRestaurantFilter && (
        <Select
          label="Restaurant"
          name="restaurant"
          value={filters.restaurant}
          onChange={handleChange}
          options={franchisors}
          placeholder="All Restaurants"
          searchable
          clearable
        />
      )}

      {/* State */}
      <Select
        label="State"
        name="state"
        value={filters.state}
        onChange={handleChange}
        options={allFddStates}
        placeholder="All States"
        searchable
        clearable
      />
    </section>
  );
};

export default FddFilter;
