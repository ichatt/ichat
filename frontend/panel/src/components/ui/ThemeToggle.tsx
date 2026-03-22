// import { useThemeStore } from "../../store/themeStore"

// export default function ThemeToggle() {

//   const toggleTheme = useThemeStore((state) => state.toggleTheme)
//   const theme = useThemeStore((state) => state.theme)

//   return (
//     <button
//       onClick={toggleTheme}
//       className="bg-white/20 dark:bg-black/20 backdrop-blur px-3 py-1 rounded-lg transition"
//     >
//       {theme === "dark" ? "☀️" : "🌙"}
//     </button>
//   )
// }

import { Sun, Moon } from "lucide-react"
import { motion } from "framer-motion"
import { useThemeStore } from "../../store/themeStore"

export default function ThemeToggle() {
  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const theme = useThemeStore((state) => state.theme)
  const isDark = theme === "dark"

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={toggleTheme}
      className="relative p-2.5 rounded-xl bg-white/50 dark:bg-slate-800/50 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-sm text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors overflow-hidden"
    >
      <motion.div
        initial={false}
        animate={{ rotate: isDark ? 360 : 0, scale: isDark ? 1 : 0 }}
        className="absolute inset-0 flex items-center justify-center"
        transition={{ duration: 0.5, ease: "easeInOut" }}
      >
        <Moon size={20} />
      </motion.div>

      <motion.div
        initial={false}
        animate={{ rotate: isDark ? -360 : 0, scale: isDark ? 0 : 1 }}
        className="flex items-center justify-center"
        transition={{ duration: 0.5, ease: "easeInOut" }}
      >
        <Sun size={20} />
      </motion.div>
    </motion.button>
  )
}
