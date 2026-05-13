import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate , useLocation} from "react-router-dom";
import http from "../../services/http";

interface UserProfile {
  username: string;
  first_name: string;
  last_name: string;
  avatar: string;
}

const BASE_URL = import.meta.env.VITE_BASE_URL;

export default function AdminProfileWidget() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const location = useLocation();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await http.get("/auth/profile");
        setProfile(res.data);
      } catch (error) {
        console.error(error);
      }
    };

    fetchProfile();
  }, [location.pathname]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await http.get("/auth/profile");
        setProfile(res.data);
      } catch (error) {
        console.error("خطا در دریافت اطلاعات ویجت پروفایل:", error);
      }
    };
    fetchProfile();
  }, []);

  if (!profile)
    return (
      <div className="w-32 h-12 rounded-full bg-slate-200/50 dark:bg-slate-700/50 animate-pulse"></div>
    );

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={() => navigate("/admin/profile")}
      className="relative flex items-center gap-3 pr-4 p-1 cursor-pointer rounded-full bg-white/50 dark:bg-slate-800/50 backdrop-blur-md border border-slate-200 dark:border-slate-700 shadow-sm transition-colors group overflow-hidden"
    >
      <div className="text-left flex flex-col justify-center">
        <span className="sm:text-sm text-[13px] font-bold text-slate-700 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
          {profile.first_name} {profile.last_name}
        </span>
        <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
          مدیر سیستم
        </span>
      </div>

      <img
        src={`${BASE_URL}${profile.avatar}`}
        alt={profile.username}
        className="w-10 h-10 rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-sm"
        onError={(e) => {
          e.currentTarget.src =
            "https://ui-avatars.com/api/?name=" + profile.first_name;
        }}
      />
    </motion.div>
  );
}
