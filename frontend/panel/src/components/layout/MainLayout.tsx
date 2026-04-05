import { Outlet } from "react-router-dom"
import ThemeToggle from "../../components/ui/ThemeToggle"
import AdminProfileWidget  from "../../components/ui/AdminProfileWidget"

export default function MainLayout() {
  return (
    <div className="min-h-screen  min-h-screen overflow-hidden bg-[oklch(0.89 0 0)] dark:bg-[#0b1120] transition-colors duration-500">

      <header className="p-4 flex justify-between">
        <AdminProfileWidget />
        <ThemeToggle />
      </header>

      <main>
        <Outlet />
      </main>

    </div>
  )
}
