import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import http from "../../services/http";
import { 
  Trash2, 
  RefreshCcw, 
  ArrowRight, 
  AlertCircle, 
  Calendar, 
  User, 
  Mail 
} from "lucide-react";

//ts structure for deleted conversation
interface DeletedSession {
  id: string; //room id
  visitor_name: string;
  visitor_email: string;
  created_at: string;
}

export default function Recyclebin() {
  const navigate = useNavigate();
  const [deletedSessions, setDeletedSessions] = useState<DeletedSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // get deleted list
  useEffect(() => {
    const fetchDeletedSessions = async () => {
      try {
        setIsLoading(true);
        const res = await http.get("/chat-session/deleted"); 
        setDeletedSessions(res.data);
      } catch (error) {
        console.error("خطا در دریافت لیست سطل زباله:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDeletedSessions();
  }, []);

  // restore function
  const handleRecovery = async (roomId: string) => {
    try {
      await http.patch(`/chat-session/recovery?room_id=${roomId}`);
      // delete item from deleted list
      setDeletedSessions((prev) => prev.filter((session) => session.id !== roomId));
    } catch (error) {
      console.error("خطا در بازیابی گفتگو:", error);
      alert("بازیابی گفتگو با خطا مواجه شد.");
    }
  };

  // delete for ever
  const handleDeletePermanent = async (roomId: string) => {
    if (!window.confirm("آیا از حذف دائمی این گفتگو اطمینان دارید؟ این عمل غیرقابل بازگشت است.")) {
      return;
    }
    
    try {
      await http.delete(`/chat-session/delete?room_id=${roomId}`);
      // delete item from recyclebin list
      setDeletedSessions((prev) => prev.filter((session) => session.id !== roomId));
    } catch (error) {
      console.error("خطا در حذف دائمی گفتگو:", error);
      alert("حذف دائمی گفتگو با خطا مواجه شد.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6 transition-colors duration-300 font-sans" dir="rtl">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl bg-white/50 dark:bg-slate-800/50 backdrop-blur-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
            >
              <ArrowRight size={20} />
            </button>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Trash2 className="text-rose-500" />
              سطل زباله گفتگوها
            </h1>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl border border-slate-200/50 dark:border-slate-700/50 rounded-3xl p-6 shadow-xl shadow-slate-200/20 dark:shadow-black/20 min-h-[60vh]">
          
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full space-y-4 text-slate-500 py-20">
              <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
              <p>در حال بارگذاری لیست...</p>
            </div>
          ) : deletedSessions.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400"
            >
              <AlertCircle size={64} className="mb-4 opacity-50" />
              <p className="text-lg">سطل زباله خالی است.</p>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AnimatePresence>
                {deletedSessions.map((session) => (
                  <motion.div
                    key={session.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                    className="p-5 rounded-2xl bg-white/60 dark:bg-slate-700/40 backdrop-blur-md border border-slate-200 dark:border-slate-600 shadow-sm flex flex-col gap-4 group hover:shadow-md transition-all"
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100 font-medium">
                          <User size={16} className="text-indigo-500" />
                          {session.visitor_name || "کاربر ناشناس"}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                          <Mail size={14} />
                          {session.visitor_email || "بدون ایمیل"}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                        <Calendar size={12} />
                        {new Date(session.created_at).toLocaleDateString('fa-IR')}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-3 pt-2 border-t border-slate-200/50 dark:border-slate-600/50 mt-auto">
                      <button
                        onClick={() => handleRecovery(session.id)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 transition-colors font-medium text-sm"
                      >
                        <RefreshCcw size={16} />
                        بازیابی
                      </button>
                      <button
                        onClick={() => handleDeletePermanent(session.id)}
                        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors font-medium text-sm"
                      >
                        <Trash2 size={16} />
                        حذف دائمی
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
