import { Navigate, Outlet, useLocation } from "react-router-dom";
import Loader from "../components/shared/Loader";
import { ROLE_HOME } from "../configs/constants";
import { getDashboardRole } from "../utils/roleHelper";
import { useAuthUser } from "./useAuthUser";

// only this role gets through
const ProtectedRoute = ({ role }) => {
  const { user, isChecking } = useAuthUser();
  const location = useLocation();
  if (isChecking) return <Loader />;
  // sign in returns here
  if (!user) return <Navigate to="/auth/signin" replace state={{ from: location }} />;
  const dashboardRole = getDashboardRole(user);
  if (dashboardRole !== role) return <Navigate to={ROLE_HOME[dashboardRole] ?? "/auth/signin"} replace />;
  return <Outlet />;
};

export default ProtectedRoute;
