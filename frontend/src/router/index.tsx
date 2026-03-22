import { createBrowserRouter } from "react-router-dom"
import MainLayout from "../components/layout/MainLayout"
import Login from "../pages/auth/Login"

export  const Router = createBrowserRouter([
  {
    element: <MainLayout />,
    children: [
      {
        path: "/",
        element: <Login />
      }
    ]
  }
])
