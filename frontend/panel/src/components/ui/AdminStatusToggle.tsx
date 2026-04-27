import { useState, useEffect } from "react";
import http from "../../services/http";

interface AdminStatusToggleProps {
  apiKey: string;
}

export default function AdminStatusToggle({ apiKey }: AdminStatusToggleProps) {
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);

  // Load initial status from DB
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await http.get(`/auth/profile`);
        console.log(res.data.status);

        setIsOnline(res.data.status == "online" || false);
      } catch (err) {
        console.error("Error fetching admin status", err);
      }
    };

    fetchStatus();
  }, [apiKey]);

  // Update status in DB
  const toggleStatus = async () => {
    if (loading || isOnline === null) return;

    const newStatus = !isOnline;
    setIsOnline(newStatus);
    setLoading(true);

    try {
      await http.put(`/auth/profile/update/status`, {
        api_key: apiKey,
      });
    } catch (err) {
      console.error("Error updating status", err);
      // rollback UI if failed
      setIsOnline(!newStatus);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex w-[max-content]">
      <button
        onClick={toggleStatus}
        disabled={loading}
        className={`
        relative w-16 h-8 rounded-full transition-all
        ${isOnline ? "bg-emerald-500" : "bg-slate-400 dark:bg-slate-600"} 
        ${loading ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}
      `}
      >
        <span
          className={`
          absolute top-1 left-1 w-6 h-6 bg-white dark:bg-slate-100 rounded-full shadow-md transition-all
          ${isOnline ? "translate-x-8" : "translate-x-0"}
        `}
        ></span>
        {/* Label */}
        <span className="absolute text-gray dark:text-white -top-5 left-1/2 -translate-x-1/2 text-xs text-slate-500 dark:text-slate-300">
          {isOnline ? "آنلاین" : "آفلاین"}
        </span>
      </button>
    </div>
  );
}
