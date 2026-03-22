import { useThemeStore } from "../../store/themeStore"

export default function ThemeToggle() {

  const toggleTheme = useThemeStore((state) => state.toggleTheme)
  const theme = useThemeStore((state) => state.theme)

  return (
    <button
      onClick={toggleTheme}
      className="bg-white/20 dark:bg-black/20 backdrop-blur px-3 py-1 rounded-lg transition"
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  )
}
