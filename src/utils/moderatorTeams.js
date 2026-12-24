// whose moderators the admin lists
const MODERATOR_TEAMS = {
  RCS: "rcs",
  FRANCHISOR: "franchisor",
};

const MODERATOR_TEAM_OPTIONS = [
  { value: MODERATOR_TEAMS.RCS, label: "RCS Team", activeClassName: "bg-orange-50 text-primary" },
  { value: MODERATOR_TEAMS.FRANCHISOR, label: "Franchisor Moderators", activeClassName: "bg-orange-50 text-primary" },
];

export { MODERATOR_TEAMS, MODERATOR_TEAM_OPTIONS };
