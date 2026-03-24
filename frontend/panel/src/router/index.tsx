import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import AuthLayout from "../components/layout/AuthLayout";
import Login from "../pages/auth/Login";
import AdminChatList from "../pages/admin/AdminChatList";
import ProtectedRoute from "./ProtectedRoute";

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      {
        path: "/login",
        element: <Login />,
      },
    ],
  },

  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <MainLayout />,
        children: [
          {
            path: "dashboard",
            element: <div>Dashboard</div>,
          },
          {
            path: "admin/chats",
            element: <AdminChatList />,
          },
        ],
      },
    ],
  },
]);
