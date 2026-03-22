// components/layout/AuthLayout.tsx
import { Outlet } from "react-router-dom"
import ThemeToggle from "../ui/ThemeToggle"

export default function AuthLayout() {
  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-slate-50 dark:bg-[#0b1120] transition-colors duration-500">
      
      {/* change theme btn */}
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      {/* background light effect */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/20 dark:bg-indigo-600/20 rounded-full blur-[120px] mix-blend-multiply dark:mix-blend-screen animate-pulse duration-1000"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/20 dark:bg-purple-600/20 rounded-full blur-[120px] mix-blend-multiply dark:mix-blend-screen animate-pulse duration-1000" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-[20%] right-[20%] w-[20%] h-[20%] bg-cyan-400/20 dark:bg-cyan-500/10 rounded-full blur-[100px] mix-blend-multiply dark:mix-blend-screen"></div>
      </div>

      <div className="relative z-10 w-full max-w-md px-4">
        <Outlet />
      </div>

    </div>
  )
}
