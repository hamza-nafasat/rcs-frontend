import { ROLE_HOME } from "../configs/constants";
import { getDashboardRole } from "./roleHelper";

// back to the link after sign in
const returnPathOf = (location, user) => {
  const home = ROLE_HOME[getDashboardRole(user)];
  const from = location?.state?.from;
  if (!home || !from?.pathname?.startsWith(home)) return home;

  return `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`;
};

export { returnPathOf };
