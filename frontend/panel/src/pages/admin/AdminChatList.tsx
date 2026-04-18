import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import http from "../../services/http";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import ModalConfirm from "../../components/ui/ModalConfirm";
import Toast from "../../components/ui/Toast.jsx";

interface ChatSession {
  id: string;
  visitor_name: string;
  visitor_email: string;
  visitor_ip: string;
  status: "waiting" | "active" | "closed";
  last_message?: string;
  site: string;
  created_at: string;
  has_new?: boolean;
}

interface Message {
  id: string;
  text: string;
  sender_type: "admin" | "visitor";
  timestamp: string;
}

const tabs = [
  { id: "waiting", label: "در انتظار", color: "bg-amber-500" },
  { id: "active", label: "در حال گفتگو", color: "bg-emerald-500" },
  { id: "closed", label: "بسته شده", color: "bg-slate-500" },
];

export default function AdminChatList() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"waiting" | "active" | "closed">(
    "active",
  );
  const [allChats, setAllChats] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({
    show: false,
    message: "",
    type: "info",
  });
  const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isVisitorTyping, setIsVisitorTyping] = useState(false);

  const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL;

  //confirm modal states
  const [deleteModal, setDeleteModal] = useState({
    show: false,
    chatId: null as string | null,
  });
  const [toast, setToast] = useState({
    show: false,
    type: "success",
    message: "",
  });

  const ws = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedChatIdRef = useRef<string | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  const listItemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 },
  };

  useEffect(() => {
    selectedChatIdRef.current = selectedChat?.id || null;
  }, [selectedChat]);

  useEffect(() => {
    fetchChats(true);
    const interval = setInterval(() => fetchChats(false), 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isVisitorTyping]);

  useEffect(() => {
    if (!selectedChat) {
      setMessages([]);
      setIsVisitorTyping(false);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (ws.current) ws.current.close();
      return;
    }

    setIsVisitorTyping(false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);

    setAllChats((prev) =>
      prev.map((c) =>
        c.id === selectedChat.id ? { ...c, has_new: false } : c,
      ),
    );

    const unreadStatus = JSON.parse(
      localStorage.getItem("unread_chats") || "{}",
    );
    unreadStatus[selectedChat.id] = false;
    localStorage.setItem("unread_chats", JSON.stringify(unreadStatus));

    const fetchMessages = async () => {
      try {
        const res = await http.get(`chat/get-sessions/${selectedChat.id}/`);
        if (res.data && res.data.messages) {
          const formattedMessages = res.data.messages.map((m: any) => ({
            id: m.id.toString(),
            text: m.content,
            sender_type: m.sender_type,
            timestamp: new Date(m.created_at).toLocaleTimeString("fa-IR", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          }));
          setMessages(formattedMessages);
        }
      } catch (error) {}
    };

    fetchMessages();

    const apiKey = localStorage.getItem("api_key") || "";
    const wsUrl = `${SOCKET_BASE_URL}/chat/admin/${selectedChat.id}/${apiKey}/`;
    ws.current = new WebSocket(wsUrl);

    ws.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("WS DATA:", data);

        if (data.type === "typing") {
          if (data.sender_type === "visitor") {
            if (data.is_typing) {
              setIsVisitorTyping(true);
              if (typingTimeoutRef.current)
                clearTimeout(typingTimeoutRef.current);
              typingTimeoutRef.current = setTimeout(() => {
                setIsVisitorTyping(false);
              }, 2000);
            } else {
              setIsVisitorTyping(false);
              if (typingTimeoutRef.current)
                clearTimeout(typingTimeoutRef.current);
            }
          }
          return;
        }

        if (data.sender_type === "admin") return;

        const newMsg: Message = {
          id: data.id?.toString() || Date.now().toString(),
          text: data.content || data.message || data.text,
          sender_type: data.sender_type || data.sender,
          timestamp: new Date().toLocaleTimeString("fa-IR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };

        setMessages((prev) => [...prev, newMsg]);
        setIsVisitorTyping(false);
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      } catch (err) {}
    };

    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (ws.current) ws.current.close();
    };
  }, [selectedChat]);

  const fetchChats = async (showLoading = false) => {
    try {
      if (showLoading) setLoading(true);
      const res = await http.get(`/chat/get-sessions`);

      const unreadStatus = JSON.parse(
        localStorage.getItem("unread_chats") || "{}",
      );
      const savedLastMessages = JSON.parse(
        localStorage.getItem("last_messages") || "{}",
      );

      const processedChats = res.data.map((chat: ChatSession) => {
        const isNewMessage = savedLastMessages[chat.id] !== chat.last_message;
        let hasNew = unreadStatus[chat.id] || false;

        if (isNewMessage) {
          if (selectedChatIdRef.current !== chat.id) {
            hasNew = true;
          }
        }

        if (selectedChatIdRef.current === chat.id) {
          hasNew = false;
        }

        savedLastMessages[chat.id] = chat.last_message;
        unreadStatus[chat.id] = hasNew;

        return { ...chat, has_new: hasNew };
      });

      //sort as created at time
      processedChats.sort((a: ChatSession,b: ChatSession) => {
        return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at?? 0).getTime()
      })

      localStorage.setItem("last_messages", JSON.stringify(savedLastMessages));
      localStorage.setItem("unread_chats", JSON.stringify(unreadStatus));

      setAllChats((prevChats) => {
        return processedChats.map((newChat: ChatSession) => {
          const oldChat = prevChats.find((c) => c.id === newChat.id);
          if (
            oldChat &&
            oldChat.status === "active" &&
            newChat.status === "waiting"
          ) {
            return { ...newChat, status: "active" };
          }
          return newChat;
        });
      });
    } catch (error) {
      if (showLoading) {
        setAlert({
          show: true,
          message: "خطا در دریافت لیست گفتگوها",
          type: "error",
        });
      }
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const closeChatSession = async () => {
    if (!selectedChat) return;
    try {
      await http.post(`/chat/chat-sessions/${selectedChat.id}/close`);
      setAlert({
        show: true,
        message: "گفتگو با موفقیت بسته شد.",
        type: "success",
      });
      setSelectedChat((prev) => (prev ? { ...prev, status: "closed" } : null));
      setAllChats((prev) =>
        prev.map((c) =>
          c.id === selectedChat.id ? { ...c, status: "closed" } : c,
        ),
      );
    } catch (error) {
      setAlert({
        show: true,
        message: "خطا در بستن گفتگو، لطفاً دوباره تلاش کنید.",
        type: "error",
      });
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !ws.current || selectedChat?.status === "closed")
      return;

    const currentMessage = inputValue;
    setInputValue("");

    ws.current.send(
      JSON.stringify({
        type: "message",
        message: currentMessage,
        sender_type: "admin",
      }),
    );

    const newAdminMsg: Message = {
      id: Date.now().toString(),
      text: currentMessage,
      sender_type: "admin",
      timestamp: new Date().toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, newAdminMsg]);

    if (selectedChat?.status === "waiting") {
      setSelectedChat((prev) => (prev ? { ...prev, status: "active" } : prev));
      setAllChats((prev) =>
        prev.map((c) =>
          c.id === selectedChat.id ? { ...c, status: "active" } : c,
        ),
      );
    }
  };

  const confirmDeleteChat = async () => {
    if (!deleteModal.chatId) return;

    try {
      await http.delete(
        `/chat/chat-session/delete?room_id=${deleteModal.chatId}`,
      );

      setAllChats((prev) =>
        prev.filter((chat) => chat.id !== deleteModal.chatId),
      );

      setToast({
        show: true,
        type: "success",
        message: "گفتگو با موفقیت حذف شد.",
      });
    } catch (error) {
      setToast({
        show: true,
        type: "error",
        message: "خطا در حذف گفتگو.",
      });
    }

    setDeleteModal({ show: false, chatId: null });

    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 2500);
  };

  const goToRecycleBin = () => {
    navigate("/admin/recyclebin");
  };

  const displayChats = allChats.filter((chat) => chat.status === activeTab);

  return (
    <div className="w-full mx-auto p-3 sm:p-4 max-w-5xl">
      <ModalConfirm
        show={deleteModal.show}
        message="آیا از حذف این گفتگو اطمینان دارید؟"
        onCancel={() => setDeleteModal({ show: false, chatId: null })}
        onConfirm={confirmDeleteChat}
      />

      <Toast show={toast.show} type={toast.type} message={toast.message} />
      <Alert
        show={alert.show}
        type={alert.type as any}
        message={alert.message}
        onClose={() => setAlert({ ...alert, show: false })}
      />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="glass rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-2xl border border-white/50 dark:border-slate-700/50 flex flex-col min-h-[600px]"
      >
        {!selectedChat ? (
          <>
            <div className="p-4 sm:p-6 border-b border-white/20 dark:border-slate-800/50">
              {/* header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <h2 className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  مدیریت گفتگوها
                </h2>

                <button
                  className="dark:text-slate-400 shadow-md text-slate-500 border dark:border-slate-700 border-slate-400 px-3 py-2 rounded-xl text-sm"
                  onClick={goToRecycleBin}
                >
                  سطل زباله
                </button>
              </div>

              {/* tabs */}
              <div className="flex flex-wrap gap-2 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-full sm:w-fit">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-xl text-sm font-medium transition-all ${
                      activeTab === tab.id
                        ? "bg-white dark:bg-slate-700 shadow-md text-indigo-600 dark:text-indigo-400"
                        : "text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-700/50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* chat list */}
            <div className="p-3 sm:p-6 flex-1">
              {loading ? (
                <div className="flex justify-center items-center h-40">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="space-y-3 sm:space-y-4">
                  <AnimatePresence mode="popLayout">
                    {displayChats.length > 0 ? (
                      displayChats.map((chat) => (
                        <motion.div
                          key={chat.id}
                          variants={listItemVariants}
                          initial="hidden"
                          animate="visible"
                          exit={{ opacity: 0, scale: 0.95 }}
                          layout
                          onClick={() => setSelectedChat(chat)}
                          className={`group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border transition-all cursor-pointer ${
                            chat.has_new
                              ? "bg-slate-200/50 dark:bg-slate-700/60 border-indigo-400 shadow-md"
                              : "bg-slate-200/50 dark:bg-slate-800/30 border-white/40 dark:border-slate-700/40"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-3 h-3 rounded-full ${tabs.find((t) => t.id === activeTab)?.color}`}
                            />

                            <div className="min-w-0">
                              <h3 className="text-slate-800 dark:text-slate-200 font-bold truncate">
                                {chat.visitor_name}
                              </h3>

                              <p className="text-xs text-slate-500 truncate">
                                {chat.visitor_email}
                              </p>

                              {chat.last_message && (
                                <p className="text-sm mt-1 truncate max-w-[220px] sm:max-w-xs text-slate-600 dark:text-slate-300">
                                  {chat.last_message}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 text-xs">
                            <p className="text-slate-400">
                              {new Date(chat.created_at).toLocaleDateString(
                                "fa-IR",
                              )}
                            </p>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteModal({ show: true, chatId: chat.id });
                              }}
                              className="text-rose-500 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30"
                            >
                              حذف
                            </button>
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="text-center py-16 text-slate-400">
                        گفتگویی در این بخش یافت نشد.
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col h-full flex-1">
            {/* chat header */}
            <div className="p-3 sm:p-4 border-b border-white/20 dark:border-slate-800/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white/40 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedChat(null)}
                  className="p-2 rounded-xl bg-slate-200/50 dark:bg-slate-700/50 hover:bg-slate-300/50 text-slate-700 dark:text-slate-200 transition"
                >
                  ←
                </button>

                <div className="min-w-0">
                  <h3 className="font-bold text-sm sm:text-lg truncate dark:text-slate-300">
                    {selectedChat.visitor_name}
                  </h3>

                  <p className="text-xs text-slate-500 truncate">
                    {selectedChat.visitor_email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {selectedChat.status !== "closed" && (
                  <button
                    onClick={closeChatSession}
                    className="px-3 py-1 rounded-full text-xs text-white bg-red-500"
                  >
                    بستن
                  </button>
                )}
                <div
                  className={`px-3 py-1 rounded-full text-xs text-white ${tabs.find((t) => t.id === selectedChat.status)?.color}`}
                >
                  {tabs.find((t) => t.id === selectedChat.status)?.label}
                </div>
              </div>
            </div>

            {/* messages */}
            <div className="flex-1 p-3 sm:p-6 overflow-y-auto flex flex-col gap-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[85%] sm:max-w-[70%] ${
                    msg.sender_type === "admin"
                      ? "mr-auto items-start"
                      : "ml-auto items-end"
                  }`}
                >
                  <div
                    className={`px-4 py-2 rounded-2xl ${
                      msg.sender_type === "admin"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-200/50 dark:bg-slate-700 dark:text-white"
                    }`}
                  >
                    {msg.text}
                  </div>

                  <span className="text-[10px] text-slate-400 mt-1">
                    {msg.timestamp}
                  </span>
                </div>
              ))}

              <AnimatePresence>
                {isVisitorTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col max-w-[70%] ml-auto items-end"
                  >
                    <div className="px-4 py-3 rounded-2xl bg-slate-200/50 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-sm border border-white/20 flex gap-1 items-center">
                      <motion.div
                        animate={{ y: [0, -5, 0] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.6,
                          delay: 0,
                        }}
                        className="w-2 h-2 bg-slate-400 dark:bg-slate-400 rounded-full"
                      />
                      <motion.div
                        animate={{ y: [0, -5, 0] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.6,
                          delay: 0.2,
                        }}
                        className="w-2 h-2 bg-slate-400 dark:bg-slate-400 rounded-full"
                      />
                      <motion.div
                        animate={{ y: [0, -5, 0] }}
                        transition={{
                          repeat: Infinity,
                          duration: 0.6,
                          delay: 0.4,
                        }}
                        className="w-2 h-2 bg-slate-400 dark:bg-slate-400 rounded-full"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={messagesEndRef} />
            </div>

            {/* send message */}
            <form
              onSubmit={sendMessage}
              className="p-3 sm:p-4 border-t border-white/20 dark:border-slate-800/50 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="پیام خود را بنویسید..."
                className="flex-1 dark:text-slate-300 dark:bg-slate-800/50 border border-[#f1f1f1] dark:border-slate-700 rounded-xl px-4 py-2"
              />

              <Button
                type="submit"
                disabled={
                  !inputValue.trim() || selectedChat.status === "closed"
                }
                style={{ flexBasis: "20%" }}
              >
                ارسال
              </Button>
            </form>
          </div>
        )}
      </motion.div>
    </div>
  );

  //  return (
  //     <div className="w-full mx-auto p-3 sm:p-4 max-w-5xl">
  //       <Alert
  //         show={alert.show}
  //         type={alert.type}
  //         message={alert.message}
  //         onClose={() => setAlert({ ...alert, show: false })}
  //       />

  //       <motion.div
  //         variants={containerVariants}
  //         initial="hidden"
  //         animate="visible"
  //         className="glass rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-2xl border border-white/50 dark:border-slate-700/50 flex flex-col min-h-[600px]"
  //       >
  //         {!selectedChat ? (
  //           <>
  //             <div className="p-4 sm:p-6 border-b border-white/20 dark:border-slate-800/50">
  //               {/* header */}
  //               <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
  //                 <h2 className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
  //                   مدیریت گفتگوها
  //                 </h2>

  //                 <button
  //                   className="dark:text-slate-400 shadow-md text-slate-500 border dark:border-slate-700 border-slate-400 px-3 py-2 rounded-xl text-sm"
  //                   onClick={goToRecycleBin}
  //                 >
  //                   سطل زباله
  //                 </button>
  //               </div>

  //               {/* tabs */}
  //               <div className="flex flex-wrap gap-2 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-full sm:w-fit">
  //                 {tabs.map((tab) => (
  //                   <button
  //                     key={tab.id}
  //                     onClick={() => setActiveTab(tab.id)}
  //                     className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-xl text-sm font-medium transition-all ${
  //                       activeTab === tab.id
  //                         ? "bg-white dark:bg-slate-700 shadow-md text-indigo-600 dark:text-indigo-400"
  //                         : "text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-700/50"
  //                     }`}
  //                   >
  //                     {tab.label}
  //                   </button>
  //                 ))}
  //               </div>
  //             </div>

  //             {/* chat list */}
  //             <div className="p-3 sm:p-6 flex-1">
  //               {loading ? (
  //                 <div className="flex justify-center items-center h-40">
  //                   <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
  //                 </div>
  //               ) : (
  //                 <div className="space-y-3 sm:space-y-4">
  //                   <AnimatePresence mode="popLayout">
  //                     {displayChats.length > 0 ? (
  //                       displayChats.map((chat) => (
  //                         <motion.div
  //                           key={chat.id}
  //                           variants={listItemVariants}
  //                           initial="hidden"
  //                           animate="visible"
  //                           exit={{ opacity: 0, scale: 0.95 }}
  //                           layout
  //                           onClick={() => setSelectedChat(chat)}
  //                           className={`group flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border transition-all cursor-pointer ${
  //                             chat.has_new
  //                               ? "bg-slate-200/50 dark:bg-slate-700/60 border-indigo-400 shadow-md"
  //                               : "bg-slate-200/50 dark:bg-slate-800/30 border-white/40 dark:border-slate-700/40"
  //                           }`}
  //                         >
  //                           <div className="flex items-center gap-3">
  //                             <div className={`w-3 h-3 rounded-full ${tabs.find((t) => t.id === activeTab)?.color}`} />

  //                             <div className="min-w-0">
  //                               <h3 className="text-slate-800 dark:text-slate-200 font-bold truncate">
  //                                 {chat.visitor_name}
  //                               </h3>

  //                               <p className="text-xs text-slate-500 truncate">
  //                                 {chat.visitor_email}
  //                               </p>

  //                               {chat.last_message && (
  //                                 <p className="text-sm mt-1 truncate max-w-[220px] sm:max-w-xs text-slate-600 dark:text-slate-300">
  //                                   {chat.last_message}
  //                                 </p>
  //                               )}
  //                             </div>
  //                           </div>

  //                           <div className="flex items-center justify-between sm:flex-col sm:items-end gap-2 text-xs">
  //                             <p className="text-slate-400">
  //                               {new Date(chat.created_at).toLocaleDateString("fa-IR")}
  //                             </p>
  //                           </div>
  //                         </motion.div>
  //                       ))
  //                     ) : (
  //                       <div className="text-center py-16 text-slate-400">
  //                         گفتگویی در این بخش یافت نشد.
  //                       </div>
  //                     )}
  //                   </AnimatePresence>
  //                 </div>
  //               )}
  //             </div>
  //           </>
  //         ) : (
  //           <div className="flex flex-col h-full flex-1">
  //             {/* chat header */}
  //             <div className="p-3 sm:p-4 border-b border-white/20 dark:border-slate-800/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white/40 dark:bg-slate-800/40">
  //               <div className="flex items-center gap-3">
  //                 <button
  //                   onClick={() => setSelectedChat(null)}
  //                   className="p-2 rounded-xl bg-slate-200/50 dark:bg-slate-700/50 hover:bg-slate-300/50 text-slate-700 dark:text-slate-200 transition"
  //                 >
  //                   ←
  //                 </button>

  //                 <div className="min-w-0">
  //                   <h3 className="font-bold text-sm sm:text-lg truncate dark:text-slate-300">
  //                     {selectedChat.visitor_name}
  //                   </h3>

  //                   <p className="text-xs text-slate-500 truncate">
  //                     {selectedChat.visitor_email} {selectedChat.visitor_ip ? `| IP: ${selectedChat.visitor_ip}` : ""}
  //                   </p>
  //                 </div>
  //               </div>

  //               <div className="flex items-center gap-2">
  //                 {selectedChat.status !== "closed" && (
  //                   <button
  //                     onClick={closeChatSession}
  //                     className="px-3 py-1 rounded-full text-xs text-white bg-red-500 hover:bg-red-600 transition"
  //                   >
  //                     بستن
  //                   </button>
  //                 )}
  //               </div>
  //             </div>

  //             {/* messages */}
  //             <div className="flex-1 p-3 sm:p-6 overflow-y-auto flex flex-col gap-3">
  //               {messages.map((msg) => (
  //                 <div
  //                   key={msg.id}
  //                   className={`flex flex-col max-w-[85%] sm:max-w-[70%] ${
  //                     msg.sender_type === "admin" ? "mr-auto items-start" : "ml-auto items-end"
  //                   }`}
  //                 >
  //                   <div
  //                     className={`px-4 py-2 rounded-2xl ${
  //                       msg.sender_type === "admin"
  //                         ? "bg-indigo-600 text-white"
  //                         : "bg-slate-200/50 dark:bg-slate-700 dark:text-white"
  //                     }`}
  //                   >
  //                     {msg.text}
  //                   </div>

  //                   <span className="text-[10px] text-slate-400 mt-1">
  //                     {msg.timestamp}
  //                   </span>
  //                 </div>
  //               ))}

  //               {/* typing indicator */}
  //               <AnimatePresence>
  //                 {isVisitorTyping && (
  //                   <motion.div
  //                     initial={{ opacity: 0, y: 10 }}
  //                     animate={{ opacity: 1, y: 0 }}
  //                     exit={{ opacity: 0, scale: 0.9 }}
  //                     className="flex flex-col max-w-[85%] sm:max-w-[70%] ml-auto items-end"
  //                   >
  //                     <div className="px-4 py-3 rounded-2xl bg-slate-200/50 dark:bg-slate-700 text-slate-800 dark:text-slate-200 border border-white/20 flex gap-1 items-center">
  //                       <motion.div
  //                         animate={{ y: [0, -5, 0] }}
  //                         transition={{ repeat: Infinity, duration: 0.6, delay: 0 }}
  //                         className="w-2 h-2 bg-slate-400 rounded-full"
  //                       />
  //                       <motion.div
  //                         animate={{ y: [0, -5, 0] }}
  //                         transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }}
  //                         className="w-2 h-2 bg-slate-400 rounded-full"
  //                       />
  //                       <motion.div
  //                         animate={{ y: [0, -5, 0] }}
  //                         transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }}
  //                         className="w-2 h-2 bg-slate-400 rounded-full"
  //                       />
  //                     </div>
  //                   </motion.div>
  //                 )}
  //               </AnimatePresence>

  //               <div ref={messagesEndRef} />
  //             </div>

  //             {/* send message */}
  //             <form
  //               onSubmit={sendMessage}
  //               className="p-3 sm:p-4 border-t border-white/20 dark:border-slate-800/50 flex flex-col sm:flex-row gap-2"
  //             >
  //               <input
  //                 type="text"
  //                 value={inputValue}
  //                 onChange={(e) => setInputValue(e.target.value)}
  //                 placeholder={selectedChat.status === "closed" ? "این گفتگو بسته شده است" : "پیام خود را بنویسید..."}
  //                 disabled={selectedChat.status === "closed"}
  //                 className="flex-1 dark:text-slate-300 dark:bg-slate-800/50 border border-[#f1f1f1] dark:border-slate-700 rounded-xl px-4 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
  //               />

  //               <Button
  //                 type="submit"
  //                 disabled={!inputValue.trim() || selectedChat.status === "closed"}
  //                 style={{ flexBasis: "20%" }}
  //               >
  //                 ارسال
  //               </Button>
  //             </form>
  //           </div>
  //         )}
  //       </motion.div>
  //     </div>
  //   );
}
