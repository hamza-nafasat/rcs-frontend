import { Search } from "lucide-react";
import Input from "../../shared/Input";
import Select from "../../shared/Select";
import SegmentedControl from "../../shared/SegmentedControl";
import { MODERATOR_STATUS_OPTIONS } from "../../../utils/moderatorStatus";
import { MODERATOR_TEAM_OPTIONS } from "../../../utils/moderatorTeams";

const ModeratorFilter = ({ filters, setFilters, team, onTeamChange }) => {
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <section
      className={`grid grid-cols-1 gap-4 sm:grid-cols-[2fr_1fr] ${onTeamChange ? "lg:grid-cols-[2fr_1fr_max-content]" : ""}`}
    >
      {/* Name */}
      <Input
        label="Name"
        name="name"
        value={filters.name}
        onChange={handleChange}
        placeholder="Search by name"
        icon={<Search size={16} />}
      />

      {/* Status */}
      <Select
        label="Status"
        name="status"
        value={filters.status}
        onChange={handleChange}
        options={MODERATOR_STATUS_OPTIONS}
        placeholder="All Statuses"
        multiple
        clearable
      />

      {/* Team */}
      {onTeamChange && (
        <SegmentedControl
          value={team}
          onChange={onTeamChange}
          options={MODERATOR_TEAM_OPTIONS}
          className="self-end sm:col-span-2 lg:col-span-1"
        />
      )}
    </section>
  );
};

export default ModeratorFilter;
