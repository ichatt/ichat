import { Outlet, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import ThemeToggle from "../../components/ui/ThemeToggle";
import AdminProfileWidget from "../../components/ui/AdminProfileWidget";

export default function MainLayout() {
  const location = useLocation();
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (location.state?.profileUpdated) {
      setRefreshKey((prev) => prev + 1);
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  return (
    <div className="min-h-screen  min-h-screen overflow-hidden bg-[oklch(0.89 0 0)] dark:bg-[#0b1120] transition-colors duration-500">
      <header className="p-4 flex justify-between">
        <AdminProfileWidget key={refreshKey} />
        <ThemeToggle />
      </header>

      <main>
        <Outlet />
      </main>
    </div>
  );
}
