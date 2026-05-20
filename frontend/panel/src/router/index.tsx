import { createBrowserRouter, Navigate } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import AuthLayout from "../components/layout/AuthLayout";
import Login from "../pages/auth/Login";
import AdminChatList from "../pages/admin/AdminChatList";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminProfile from "../pages/admin/AdminProfile";
import Recyclebin from "../pages/admin/Recyclebin";
import ProtectedRoute from "./ProtectedRoute";
import AppErrorBoundary from "./ErrorBoundary";
import HydrateFallback from "./HydrateFallback";

export const router = createBrowserRouter([
  {
    errorElement: <AppErrorBoundary />,
    HydrateFallback: HydrateFallback,
    // element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <Navigate to="/admin" replace />,
      },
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
            path: "/admin",
            element: <MainLayout />,
            children: [
              {
                index: true, //admin default route
                element: <AdminDashboard />,
              },
              {
                path: "chats",
                element: <AdminChatList />,
              },
              { path: "profile", element: <AdminProfile /> },
              { path: "recyclebin", element: <Recyclebin /> },
            ],
          },
        ],
      },
    ],
  },
]);
