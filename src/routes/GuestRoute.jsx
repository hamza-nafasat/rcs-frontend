import { Navigate, Outlet, useLocation } from "react-router-dom";
import Loader from "../components/shared/Loader";
import { returnPathOf } from "../utils/returnPath";
import { useAuthUser } from "./useAuthUser";

// signed in users go home
const GuestRoute = () => {
  const { user, isChecking } = useAuthUser();
  const location = useLocation();
  if (isChecking) return <Loader />;
  const home = returnPathOf(location, user);
  if (user && home) return <Navigate to={home} replace />;
  return <Outlet />;
};

export default GuestRoute;
