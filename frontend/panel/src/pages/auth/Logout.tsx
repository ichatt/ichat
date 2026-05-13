import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import http from "../../services/http";
import { useState } from "react";

export default function LogoutButton() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    try {
      setLoading(true);

      await http.post("auth/logout");

      localStorage.removeItem("api_key");
      localStorage.removeItem("active_chat_id");

      navigate("/login");
    } catch (error: any) {
      console.error(
        "logout error",
        error.response?.data || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={loading}
      className="
        flex items-center gap-2
        px-4 py-2
        rounded-xl
        bg-red-500/10
        border border-red-500/20
        text-red-600 dark:text-red-400
        hover:bg-red-500/20
        transition-all duration-200
        disabled:opacity-50
      "
    >
      <LogOut size={18} />

      <span className="sm:text-sm font-medium text-[13px]">
        {loading ? "درحال خروج..." : "خروج"}
      </span>
    </button>
  );
}
