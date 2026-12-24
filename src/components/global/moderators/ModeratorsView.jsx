import { useState } from "react";
import ModeratorHeading from "./ModeratorHeading";
import ModeratorFilter from "./ModeratorFilter";
import ModeratorTable from "./ModeratorTable";
import { useGetAllModeratorsQuery } from "../../../store/apis/shared/moderator.apis";
import { useAuthUser } from "../../../routes/useAuthUser";
import { USER_ROLES } from "../../../configs/constants";
import { MODERATOR_TEAMS } from "../../../utils/moderatorTeams";

const initialFilters = {
  name: "",
  status: [],
};

const SUBHEADINGS = {
  [MODERATOR_TEAMS.RCS]: "Manage your RCS team members and their information",
  [MODERATOR_TEAMS.FRANCHISOR]: "Moderators added by franchisors, view only",
};

// a franchisor's own page
const FRANCHISOR_SUBHEADING = "Manage your moderators and their information";

const ModeratorsView = ({ isAdmin = false }) => {
  const { user: account } = useAuthUser();
  const [filters, setFilters] = useState(initialFilters);
  const [team, setTeam] = useState(MODERATOR_TEAMS.RCS);

  // an admin moderator sees franchisor ones
  const isModerator = account?.role === USER_ROLES.MODERATOR;
  const activeTeam = isModerator ? MODERATOR_TEAMS.FRANCHISOR : team;
  const isReadOnly = isAdmin && activeTeam === MODERATOR_TEAMS.FRANCHISOR;

  const { data, isFetching } = useGetAllModeratorsQuery(isAdmin ? activeTeam : undefined);
  const moderators = data?.data ?? [];

  const query = filters.name.trim().toLowerCase();
  const filteredModerators = moderators.filter((mod) => {
    const matchName = [mod?.fullName, mod?.restaurantName].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(query),
    );
    const matchStatus = filters.status.length === 0 || filters.status.includes(mod?.status);
    return matchName && matchStatus;
  });

  return (
    <section className="flex h-full min-h-0 flex-col">
      <ModeratorHeading
        heading={isAdmin && !isModerator ? "RCS Team" : "Moderators"}
        subheading={isAdmin ? SUBHEADINGS[activeTeam] : FRANCHISOR_SUBHEADING}
        canAdd={!isReadOnly}
      />

      <section className="mt-6">
        <ModeratorFilter
          filters={filters}
          setFilters={setFilters}
          team={activeTeam}
          onTeamChange={isAdmin && !isModerator ? setTeam : null}
        />
      </section>

      <section className="mt-6 min-h-0 flex-1">
        <ModeratorTable moderators={filteredModerators} isLoading={isFetching} isReadOnly={isReadOnly} />
      </section>
    </section>
  );
};

export default ModeratorsView;
