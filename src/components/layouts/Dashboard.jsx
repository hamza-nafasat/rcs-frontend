import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";

const Dashboard = ({ children, title, type = "admin" }) => {
  const { pathname } = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-(--color-bg-active)">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed((v) => !v)}
        type={type}
      />

      <div className="flex min-w-0 min-h-0 flex-1 flex-col">
        <Header
          title={title}
          onMenuClick={() => setIsSidebarOpen(true)}
          type={type}
        />

        <main className="min-h-0 flex-1 overflow-y-auto p-4 lg:p-6">
          {/* another applicant starts fresh */}
          {children ?? <Outlet key={pathname} />}
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
