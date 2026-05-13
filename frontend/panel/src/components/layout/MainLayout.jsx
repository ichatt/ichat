import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import ThemeToggle from "../ui/ThemeToggle";
import AdminProfileWidget from "../ui/AdminProfileWidget";
import AdminStatusToggle from "../ui/AdminStatusToggle.tsx";
import LogoutButton from "./../../pages/auth/Logout.tsx";

export default function MainLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const apiKey = localStorage.getItem("api_key");

    if (!apiKey) {
      navigate("/login");
      return;
    }
    const showNotification = (title, content) => {
      if (Notification.permission === "granted") {
        new Notification(title, { body: content });
      }
    };

    Notification.requestPermission();

    const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL;

    const wsUrl = `${SOCKET_BASE_URL}/chat/notification/${apiKey}/`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log(" Global Notification Socket Connected");
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      const activeChatId = localStorage.getItem("active_chat_id");
      console.log(activeChatId);
      console.log(data);

      if (data.room_id && data.room_id === activeChatId) {
        return;
      }

      showNotification(data.message, data.content);
    };

    socket.onerror = (error) => {
      console.error(" Global Socket Error:", error);
    };

    socket.onclose = () => {
      console.log(" Global Notification Socket Closed");
    };

    return () => {
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }
    };
  }, [navigate]);

  return (
    <>
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
        <header className="p-4 flex justify-center flex-wrap gap-10 sm:justify-between items-center bg-white/40 dark:bg-slate-900/40 backdrop-blur-md border-b border-white/50 dark:border-slate-700/50 sticky top-0 z-50
          ">
          <AdminProfileWidget />
          <div className="flex gap-5 justify-center items-center">
            <ThemeToggle />
            <AdminStatusToggle />
            <LogoutButton />
          </div>
        </header>

        <main className="p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </>
  );
}
