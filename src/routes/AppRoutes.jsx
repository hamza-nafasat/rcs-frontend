import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";

import SignIn from "../pages/shared/auth/SignIn";
import ForgetPassword from "../pages/shared/auth/ForgetPassword";
import CheckEmail from "../pages/shared/auth/CheckEmail";
import ResetPassword from "../pages/shared/auth/ResetPassword";
import Dashboard from "../components/layouts/Dashboard";
import DashboardNotFound from "../components/layouts/DashboardNotFound";
import AdminDashboard from "../pages/admin/dashboard/AdminDashboard";
import FranchisorManagement from "../pages/admin/franchisor-management/FranchisorManagement";
import AdminModerators from "../pages/admin/moderators/AdminModerators";
import AdminFdd from "../pages/admin/fdd/AdminFdd";
import ResetPasswordSuccess from "../pages/shared/auth/ResetPasswordSuccess";
import AdminSupport from "../pages/admin/support/AdminSupport";
import Settings from "../pages/shared/settings/Settings";
import Notifications from "../pages/shared/notifications/Notifications";
import Messages from "../pages/shared/messages/Messages";
import AdminPipeline from "../pages/admin/pipeline/AdminPipeline";
import AdminApplicantDetailPage from "../pages/admin/pipeline/AdminApplicantDetailPage";
import ViewAllActivity from "../pages/admin/view-all-activity/ViewAllActivity";
import CreateAccount from "../pages/shared/auth/CreateAccount";
import FranchisorDashboard from "../pages/franchisor/dashboard/FranchisorDashboard";
import PipelineDeclined from "../pages/shared/pipeline/PipelineDeclined";
import FranchisorPipeline from "../pages/franchisor/pipeline/FranchisorPipeline";
import FranchisorApplicantDetailPage from "../pages/franchisor/pipeline/FranchisorApplicantDetailPage";
import Reports from "../pages/franchisor/reports/Reports";
import FranchisorFdd from "../pages/franchisor/fdd/FranchisorFDD";
import FranchisorModerators from "../pages/franchisor/moderators/FranchisorModerators";
import FranchisorSupport from "../pages/franchisor/support/FranchisorSupport";
import Application from "../pages/user/application/Application";
import UserFdd from "../pages/user/fdd/UserFdd";
import Franchisee from "../pages/shared/franchisee/Franchisee";
import Agreement from "../pages/shared/agreement/Agreement";

import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";
import NoModeratorRoute from "./NoModeratorRoute";
import { USER_ROLES } from "../configs/constants";

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* "/" belongs to landing site */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/auth" element={<Navigate to="/auth/signin" replace />} />
        {/* non authentic users */}
        <Route element={<GuestRoute />}>
          <Route path="/auth/signin" element={<SignIn />} />
          <Route path="/auth/forget-password" element={<ForgetPassword />} />
          <Route path="/auth/check-email" element={<CheckEmail />} />
          <Route path="/auth/reset-password/:resetToken" element={<ResetPassword />} />
          <Route path="/auth/reset-password-success" element={<ResetPasswordSuccess />} />
          <Route path="/auth/accept-invite/:inviteToken" element={<CreateAccount />} />
        </Route>

        {/* protected route redirects by role */}
        <Route path="/dashboard" element={<Navigate to="/dashboard/admin" replace />} />
        {/* admin only */}
        <Route element={<ProtectedRoute role={USER_ROLES.ADMIN} />}>
          <Route path="/dashboard/admin" element={<Dashboard type="admin" />}>
            <Route index element={<AdminDashboard />} />
            <Route path="franchisors" element={<FranchisorManagement />} />
            <Route path="messages" element={<Messages />} />
            <Route element={<NoModeratorRoute />}>
              <Route path="moderators" element={<AdminModerators />} />
            </Route>
            <Route path="fdd" element={<AdminFdd />} />
            <Route path="franchisee" element={<Franchisee />} />
            <Route path="agreements" element={<Agreement />} />
            <Route path="support" element={<AdminSupport />} />
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<Notifications type="admin" />} />
            <Route path="pipeline" element={<AdminPipeline />} />
            <Route path="pipeline/declined" element={<PipelineDeclined />} />
            <Route path="pipeline/:id" element={<AdminApplicantDetailPage />} />
            <Route path="view-all-activity" element={<ViewAllActivity />} />
          </Route>
        </Route>

        {/* franchisor only */}
        <Route element={<ProtectedRoute role={USER_ROLES.FRANCHISOR} />}>
          <Route path="/dashboard/franchisor" element={<Dashboard type="franchisor" />}>
            <Route index element={<FranchisorDashboard />} />
            {/* FranchisorPipeline */}
            <Route path="pipeline" element={<FranchisorPipeline />} />
            <Route path="pipeline/declined" element={<PipelineDeclined />} />
            <Route path="pipeline/:id" element={<FranchisorApplicantDetailPage />} />
            <Route path="reports" element={<Reports />} />
            <Route path="fdd" element={<FranchisorFdd />} />
            <Route element={<NoModeratorRoute />}>
              <Route path="moderators" element={<FranchisorModerators />} />
            </Route>
            <Route path="settings" element={<Settings />} />
            <Route path="notifications" element={<Notifications type="franchisor" />} />
            <Route path="support" element={<FranchisorSupport />} />
            <Route path="messages" element={<Messages />} />
            <Route path="franchisee" element={<Franchisee />} />
            <Route path="agreements" element={<Agreement />} />
          </Route>
        </Route>

        {/* user only  */}
        <Route element={<ProtectedRoute role={USER_ROLES.USER} />}>
          <Route path="/dashboard/user" element={<Dashboard type="user" />}>
            <Route index element={<Application />} />
            <Route path="fdd" element={<UserFdd />} />
            <Route path="agreements" element={<Agreement />} />
            <Route path="messages" element={<Messages />} />
            <Route path="notifications" element={<Notifications type="user" />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>

        <Route path="*" element={<DashboardNotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;
