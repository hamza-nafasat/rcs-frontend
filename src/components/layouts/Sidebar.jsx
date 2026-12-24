import {
  Award,
  Bell,
  ChevronLeft,
  FileChartColumn,
  FileIcon,
  FileSignature,
  HelpCircle,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Users,
  UserSquare,
  X,
} from "lucide-react";
import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import { useDispatch } from "react-redux";
import LogoCompany from "../../assets/SVGs/LogoCompany.svg";
import SidebarClosedLogo from "../../assets/SVGs/SidebarClosedLogo.svg";
import Avatar from "../shared/Avatar";
import CountBadge from "../shared/CountBadge";
import { MESSAGE_EVENTS, USER_ROLES } from "../../configs/constants";
import { useAuthUser } from "../../routes/useAuthUser";
import { onSocketEvent } from "../../utils/socket";
import { messageApi, useGetMyConversationsQuery } from "../../store/apis/shared/message.apis";
import { useGetAllFddsQuery } from "../../store/apis/shared/fdd.apis";

const adminNavItems = [
  { label: "Dashboard", to: "/dashboard/admin", icon: LayoutDashboard },
  { label: "Franchisors", to: "/dashboard/admin/franchisors", icon: Users },
  { label: "Messages", to: "/dashboard/admin/messages", icon: MessageSquare, badge: "messages" },
  { label: "Moderators", ownerLabel: "RCS Team", to: "/dashboard/admin/moderators", icon: Award },
  { label: "FDD", to: "/dashboard/admin/fdd", icon: FileIcon },
  { label: "Franchisee", to: "/dashboard/admin/franchisee", icon: UserSquare },
  { label: "Agreements", to: "/dashboard/admin/agreements", icon: FileSignature },
  {
    label: "Pipeline",
    to: "/dashboard/admin/pipeline",
    icon: Settings,
  },
];

const adminProfileItems = [
  { label: "Notifications", to: "/dashboard/admin/notifications", icon: Bell },
  { label: "Support", to: "/dashboard/admin/support", icon: HelpCircle },
];

const franchisorNavItems = [
  { label: "Overview", to: "/dashboard/franchisor", icon: LayoutDashboard },
  { label: "Pipeline", to: "/dashboard/franchisor/pipeline", icon: Award },
  { label: "Reports", to: "/dashboard/franchisor/reports", icon: FileChartColumn },
  { label: "Messages", to: "/dashboard/franchisor/messages", icon: MessageSquare, badge: "messages" },
  { label: "Moderators", to: "/dashboard/franchisor/moderators", icon: Award, isOwnerOnly: true },
  { label: "FDD", to: "/dashboard/franchisor/fdd", icon: FileIcon },
  { label: "Franchisee", to: "/dashboard/franchisor/franchisee", icon: UserSquare },
  { label: "Agreements", to: "/dashboard/franchisor/agreements", icon: FileSignature },
];

const franchisorProfileItems = [
  { label: "Notifications", to: "/dashboard/franchisor/notifications", icon: Bell },
  { label: "Support", to: "/dashboard/franchisor/support", icon: HelpCircle },
];

const userNavItems = [
  { label: "Application", to: "/dashboard/user", icon: LayoutDashboard, needsSignedFdd: true },
  { label: "FDD", to: "/dashboard/user/fdd", icon: FileIcon },
  { label: "Agreements", to: "/dashboard/user/agreements", icon: FileSignature, needsSignedFdd: true },
  { label: "Messages", to: "/dashboard/user/messages", icon: MessageSquare, badge: "messages" },
];

const userProfileItems = [
  { label: "Notifications", to: "/dashboard/user/notifications", icon: Bell },
];

const linkClass =
  (isCollapsed) =>
    ({ isActive }) =>
      `flex items-center gap-3 rounded-lg py-2.5 text-sm font-medium transition-colors ${isCollapsed ? "lg:justify-center lg:px-0 px-3" : "px-3"
      } ${isActive
        ? "text-(--color-primary)"
        : "text-secondary hover:bg-(--color-bg-primary) hover:text-[#fefefe]!  "
      }`;

const SectionTitle = ({ children, isCollapsed }) => (
  <p
    className={`px-3 pb-2 text-xs font-semibold uppercase tracking-wider ${isCollapsed ? "lg:hidden" : ""
      }`}
    style={{ color: "var(--color-sidebar-section)" }}
  >
    {children}
  </p>
);

const Sidebar = ({
  isOpen,
  onClose,
  isCollapsed,
  onToggleCollapse,
  type = "admin",
}) => {
  const hideOnCollapse = isCollapsed ? "lg:hidden" : "";
  const isFranchisor = type === "franchisor";
  const isUser = type === "user";

  // moderators never see owner links
  const { user: account } = useAuthUser();
  const isModerator = account?.role === USER_ROLES.MODERATOR;

  const dispatch = useDispatch();
  const { data: conversationData } = useGetMyConversationsQuery();

  // the application opens once the 14 days are done
  const { data: fddData } = useGetAllFddsQuery(undefined, { skip: !isUser });
  const hasSignedFdd = (fddData?.data ?? []).some((document) => document?.myFill?.isWaitOver);

  // any message event refreshes the count
  useEffect(() => {
    const unsubscribes = MESSAGE_EVENTS.map((event) =>
      onSocketEvent(event, () => dispatch(messageApi.util.invalidateTags(["Conversations"]))),
    );

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [dispatch]);

  const unreadMessages = (conversationData?.data ?? []).reduce(
    (total, conversation) => total + (conversation?.unreadCount ?? 0),
    0,
  );
  const badgeCounts = { messages: unreadMessages };

  // menu items for this role
  const navItems = isUser ? userNavItems : isFranchisor ? franchisorNavItems : adminNavItems;
  const menuItems = navItems
    .filter((item) => {
      if (isModerator && item.isOwnerOnly) return false;
      if (item.needsSignedFdd && !hasSignedFdd) return false;
      return true;
    })
    // owners may see another name
    .map((item) => (!isModerator && item.ownerLabel ? { ...item, label: item.ownerLabel } : item));
  const profileLinks = isUser ? userProfileItems : isFranchisor ? franchisorProfileItems : adminProfileItems;
  const homePath = isUser
    ? hasSignedFdd
      ? "/dashboard/user"
      : "/dashboard/user/fdd"
    : isFranchisor
      ? "/dashboard/franchisor"
      : "/dashboard/admin";
  const settingsPath = isUser
    ? "/dashboard/user/settings"
    : isFranchisor
      ? "/dashboard/franchisor/settings"
      : "/dashboard/admin/settings";
  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/40 lg:hidden ${isOpen ? "block" : "hidden"
          }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r bg-dark transition-all duration-200 lg:static lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"
          } ${isCollapsed ? "lg:w-20" : ""}`}
        style={{ borderColor: "var(--color-border)" }}
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          className="absolute -right-3 top-8 z-50 hidden h-6 w-6 items-center justify-center rounded-full border bg-dark text-secondary transition-colors hover:bg-(--color-bg-primary) lg:flex"
          style={{ borderColor: "var(--color-border)" }}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <ChevronLeft
            size={14}
            className={`transition-transform duration-200 ${isCollapsed ? "rotate-180" : ""
              }`}
          />
        </button>

        <div
          className={`flex h-16 items-center px-5 ${isCollapsed ? "lg:justify-center lg:px-0" : "justify-between"
            }`}
        >
          <div className="relative flex h-16 items-center">
            <img
              src={LogoCompany}
              alt="Logo"
              className={`h-12 transition-opacity duration-200 ${isCollapsed
                ? "lg:pointer-events-none lg:opacity-0"
                : "opacity-100"
                }`}
            />
            <img
              src={SidebarClosedLogo}
              alt="Logo"
              className={`absolute left-1/2 top-1/2 h-8 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${isCollapsed
                ? "opacity-0 lg:opacity-100"
                : "pointer-events-none opacity-0"
                }`}
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-secondary lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <SectionTitle isCollapsed={isCollapsed}>Menu</SectionTitle>
          <div className="space-y-1">
            {menuItems.map(({ label, to, icon: Icon, badge }) => (
              <NavLink
                key={label}
                to={to}
                end={to === homePath}
                onClick={onClose}
                className={linkClass(isCollapsed)}
                title={isCollapsed ? label : undefined}
              >
                <span className="relative shrink-0">
                  <Icon size={18} />
                  <CountBadge count={badgeCounts[badge] ?? 0} className="absolute -right-2 -top-2" />
                </span>

                <span className={hideOnCollapse}>{label}</span>
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="px-3 pb-4">
          <SectionTitle isCollapsed={isCollapsed}>Manage</SectionTitle>
          <div className="space-y-1">
            {profileLinks.map(({ label, to, icon: Icon }) => (
              <NavLink
                key={label}
                to={to}
                onClick={onClose}
                className={linkClass(isCollapsed)}
                title={isCollapsed ? label : undefined}
              >
                <Icon size={18} className="shrink-0" />
                <span className={hideOnCollapse}>{label}</span>
              </NavLink>
            ))}
          </div>
        </div>

        <NavLink
          to={settingsPath}
          onClick={onClose}
          className={`border-t border-gray-600 px-3 py-4 block ${isCollapsed ? "lg:px-0" : ""
            }`}
        >
          <div
            className={`flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-(--color-bg-primary) cursor-pointer ${isCollapsed ? "lg:justify-center lg:px-0" : ""
              }`}
          >
            <Avatar src={account?.image?.url} name={account?.fullName} size={34} />
            <div className={`min-w-0 flex-1 ${hideOnCollapse}`}>
              <p className="truncate text-sm font-medium text-white">{account?.fullName}</p>
              <p className="truncate text-xs text-muted">{account?.email}</p>
            </div>
          </div>
        </NavLink>
      </aside>
    </>
  );
};

export default Sidebar;
