import { Outlet } from "react-router-dom"
import ThemeToggle from "../../components/ui/ThemeToggle"

export default function MainLayout() {
  return (
    <div className="min-h-screen">

      <header className="p-4 flex justify-end">
        <ThemeToggle />
      </header>

      <main>
        <Outlet />
      </main>

    </div>
  )
}
