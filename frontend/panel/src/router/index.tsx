import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../components/layout/MainLayout";
import AuthLayout from "../components/layout/AuthLayout";
import Login from "../pages/auth/Login";
import AdminChatList from "../pages/admin/AdminChatList";
import ProtectedRoute from "./ProtectedRoute";
import AppErrorBoundary from "./ErrorBoundary";
import HydrateFallback from "./HydrateFallback";

// export const router = createBrowserRouter([
//   {
//     element: <AuthLayout />,
//     children: [
//       {
//         path: "/login",
//         element: <Login />,
//       },
//     ],
//   },

//   {
//     element: <ProtectedRoute />,
//     children: [
//       {
//         path: "admin",
//         element: <MainLayout />,
//         errorElement: <AppErrorBoundary />,
//         HydrateFallback: HydrateFallback,
//         children: [
//           {
//             path: "dashboard",
//             element: <div>Dashboard</div>,
//           },
//           {
//             path: "chats",
//             element: <AdminChatList />,
//           },
//         ],
//       },
//     ],
//   },
// ]);

export const router = createBrowserRouter([
  {
    errorElement: <AppErrorBoundary />,
    HydrateFallback: HydrateFallback,
    children: [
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
            path: "admin",
            element: <MainLayout />,
            children: [
              {
                path: "dashboard",
                element: <div>Dashboard</div>,
              },
              {
                path: "chats",
                element: <AdminChatList />,
              },
            ],
          },
        ],
      },
    ],
  },
]);
