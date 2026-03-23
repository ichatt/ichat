import { create } from "zustand"

type Theme = "light" | "dark"

// init theme
const getInitialTheme = (): Theme => {
  const savedTheme = localStorage.getItem("theme") as Theme
  if (savedTheme) return savedTheme
  
  // if user doesn't select theme, it select by user system theme
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return "dark"
  }
  return "light"
}

const initialTheme = getInitialTheme()

if (initialTheme === "dark") {
  document.documentElement.classList.add("dark")
} else {
  document.documentElement.classList.remove("dark")
}

interface ThemeStore {
  theme: Theme
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
}

export const useThemeStore = create<ThemeStore>((set) => ({
  
  theme: initialTheme,  

  toggleTheme: () =>
    set((state) => {
      const newTheme = state.theme === "light" ? "dark" : "light"
      
      localStorage.setItem("theme", newTheme)
      

      if (newTheme === "dark") {
        document.documentElement.classList.add("dark")
      } else {
        document.documentElement.classList.remove("dark")
      }

      return { theme: newTheme }
    }),

  setTheme: (theme) => {
    localStorage.setItem("theme", theme)
    
    if (theme === "dark") {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
    set({ theme })
  }
}))


