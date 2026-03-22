import { useEffect } from "react"
import { useThemeStore } from "./store/themeStore"
import {Router} from "./router/index"
import { RouterProvider } from "react-router-dom"

function App() {

  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark")
  }, [theme])

  return <RouterProvider router={Router}/>
}

export default App