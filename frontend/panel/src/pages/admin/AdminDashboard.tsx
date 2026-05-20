import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import http from "../../services/http";
import type { Variants } from "framer-motion";

interface ChatSession {
  id: string;
  visitor_name: string;
  visitor_email: string;
  status: "waiting" | "active" | "closed";
  created_at: string;
  last_message : string;
}

interface Admin {
  fullname: string;
  email: string;
  status: string;
  avatar: string;
}

interface DashboardData {
  open_sessions: number;
  closed_sessions: number;
  online_users: number;
  admins: number;
  last_sessions: ChatSession[];
  adminList?: Admin[];
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashboardRes, adminsRes] = await Promise.all([
          http.get("/dashboard/information"),
          http.get("/dashboard/users"),
        ]);
        setData({
          ...dashboardRes.data,
          adminList: adminsRes.data,
        });
      } catch (error) {
        console.error("خطا در دریافت اطلاعات:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // animation setting
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: "easeOut" },
    },
  };

  const statCards = data
    ? [
        {
          title: "گفتگوهای باز",
          value: data.open_sessions,
          color: "from-emerald-400 to-teal-500",
          shadow: "shadow-emerald-500/20",
        },
        {
          title: "گفتگوهای بسته",
          value: data.closed_sessions,
          color: "from-slate-400 to-slate-600",
          shadow: "shadow-slate-500/20",
        },
        {
          title: "کاربران آنلاین",
          value: data.online_users,
          color: "from-indigo-400 to-purple-500",
          shadow: "shadow-indigo-500/20",
        },
        {
          title: "مدیران سیستم",
          value: data.admins,
          color: "from-amber-400 to-orange-500",
          shadow: "shadow-orange-500/20",
        },
      ]
    : [];

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-emerald-500 text-white";
      case "waiting":
        return "bg-amber-500 text-white";
      case "closed":
        return "bg-slate-500 text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        <motion.div
          variants={itemVariants}
          className="flex justify-between items-center"
        ></motion.div>
        {/* Header Section */}
        <motion.div
          variants={itemVariants}
          className="glass p-6 rounded-[2rem] border border-white/50 dark:border-slate-700/50 shadow-xl flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden"
        >
          {/* header background effect*/}
          <div className="absolute -right-20 -top-20 w-64 h-64 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

          <div>
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400 bg-clip-text text-transparent mb-2">
              داشبورد مدیریت
            </h1>
            <p className="text-slate-600 dark:text-slate-400 font-medium">
              خلاصه وضعیت سیستم و گفتگوهای اخیر را در اینجا مشاهده کنید.
            </p>
          </div>

          <button
            onClick={() => navigate("/admin/chats")}
            className="hover:!bg-transparent px-8  z-10 text-slate-600 dark:text-slate-400 cursor-pointer bg-[transparent] "
          >
            ورود به بخش پیام‌ها ←
          </button>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={{ y: -5, scale: 1.02 }}
              className={`glass p-6 rounded-3xl border border-white/40 dark:border-slate-700/40 shadow-xl ${stat.shadow} relative overflow-hidden`}
            >
              <div
                className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${stat.color} opacity-10 dark:opacity-20 rounded-bl-full pointer-events-none`}
              />
              <h3 className="text-slate-500 dark:text-slate-400 text-sm font-bold mb-2">
                {stat.title}
              </h3>
              <div className="text-4xl font-black text-slate-800 dark:text-slate-100 flex items-baseline gap-2">
                {stat.value}
                <span className="text-sm font-medium text-slate-400 dark:text-slate-500">
                  مورد
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Last Sessions Table/List */}
        <motion.div
          variants={itemVariants}
          className="glass p-8 rounded-[2rem] border border-white/50 dark:border-slate-700/50 shadow-xl"
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200">
              آخرین گفتگوها
            </h2>
            <button
              onClick={() => navigate("/admin/chats")}
              className="cursor-pointer text-sm text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
            >
              مشاهده همه
            </button>
          </div>

          <div className="space-y-3">
            {data?.last_sessions && data.last_sessions.length > 0 ? (
              data.last_sessions.map((session) => (
                session.visitor_name?.trim() && session.last_message?.trim() && session.visitor_email?.trim() &&
                <div
                  key={session.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-800/40 hover:bg-white/60 dark:hover:bg-slate-800/60 border
                   border-white/30 dark:border-slate-700/30 transition-all gap-4"
                >
                  <div className="flex items-center gap-4 flex-col md:flex-row items-start justify-start">
                    <div
                      className={`px-3 py-1 rounded-full text-[10px] font-bold items-start ${getStatusColor(session.status)} shadow-sm`}
                    >
                      {session.status === "active"
                        ? "در حال گفتگو"
                        : session.status === "waiting"
                          ? "در انتظار"
                          : "بسته شده"}
                    </div>
                    <div className="text-center md:text-right flex flex-col items-start">
                      <h4 className="font-bold text-slate-800 dark:text-slate-200">
                        {session.visitor_name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {session.visitor_email}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs font-medium text-center md:text-right text-slate-400 dark:text-slate-500 sm:text-left">
                    {new Date(session.created_at).toLocaleString("fa-IR")}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 text-slate-500 dark:text-slate-400 bg-white/20 dark:bg-slate-800/20 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
                هیچ گفتگویی برای نمایش وجود ندارد.
              </div>
            )}
          </div>
        </motion.div>

        {/* admin list */}
        <div className="glass p-6 rounded-2xl mt-10 bg-[#00000008] shadow-xl">
          <h2 className="font-bold text-xl mb-4">لیست مدیران</h2>
          <div className="admin-list-wrapper flex gap-3 flex-wrap">
            {data?.adminList?.map((admin) => (
              <div
                key={admin.email}
                className="p-3 rounded-xl bg-white dark:bg-black dark:border flex justify-between items-center mb-2 gap-6 w-[350px] px-3"
              >
                <img
                  src={`${import.meta.env.VITE_BASE_URL}${admin.avatar}`}
                  alt="admin picture"
                  className="w-[50px] h-[50px] sm:w-[80px] sm:h-[80px] rounded-[50%] "
                />
                <div className="info-wrapper flex flex-col gap-3 sm:mr-[-20%]">
                  <span className="sm:text-[1rem] text-[12px]">
                    {admin.fullname}
                  </span>
                  <span className="text-xs text-slate-400">{admin.email}</span>
                </div>
                <span
                  className={`text-[13px] sm:text-[1rem]
                    ${
                      admin.status == "online"
                        ? "text-emerald-500 font-bold"
                        : "text-slate-500"
                    }
                      `}
                >
                  {admin.status == "online" ? "آنلاین" : "آفلاین"}
                </span>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
