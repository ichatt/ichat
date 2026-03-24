import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import http from "../../services/http";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";

interface ChatSession {
  id: string;
  visitor_name: string;
  visitor_email: string;
  visitor_ip: string;
  status: "waiting" | "active" | "closed";
  last_message?: string;
  site: string;
  created_at: string;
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

  // states for chat
  const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const ws = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // animations
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  const listItemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 },
  };

  // get data from API
  useEffect(() => {
    fetchChats();
  }, []);

  const fetchChats = async () => {
    try {
      setLoading(true);
      const res = await http.get(`/chat/get-sessions`);
      setAllChats(res.data);
    } catch (error: any) {
      setAlert({
        show: true,
        message: "خطا در دریافت لیست گفتگوها",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  // auto scroll to end of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (selectedChat) {
      const apiKey = localStorage.getItem("api_key") || "";
      const wsUrl = `ws://192.168.61.180:8000/ws/chat/admin/${selectedChat.id}/${apiKey}/`;

      ws.current = new WebSocket(wsUrl);

      ws.current.onopen = () => {
        console.log("Admin connected to room:", selectedChat.id);
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log(data);
          
          // setMessages((prev) => [
          //   ...prev,
          //   {
          //     id: Date.now().toString(),
          //     text: data.message || data.text,
          //     sender_type: data.sender_type === "admin" ? "admin" : "visitor",
          //     timestamp: new Date().toLocaleTimeString("fa-IR", {
          //       hour: "2-digit",
          //       minute: "2-digit",
          //     }),
          //   },
          // ]);
        } catch (err) {
          console.error("Error parsing message", err);
        }
      };

      ws.current.onclose = () => {
        console.log("WebSocket disconnected");
      };

      // clear and disconnect chat when close
      return () => {
        if (ws.current) {
          ws.current.close();
        }
      };
    } else {
      // if admin return to list, clear message
      setMessages([]);
    }
  }, [selectedChat]);

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !ws.current) return;

    const messagePayload = {
      message: inputValue,
      sender_type: "admin",
    };
console.log(messagePayload);

    ws.current.send(JSON.stringify(messagePayload));

    // adding admin message to state list
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        text: inputValue,
        sender_type: "admin",
        timestamp: new Date().toLocaleTimeString("fa-IR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      },
    ]);

    setInputValue("");
  };

  // list filtering
  const displayChats = allChats.filter((chat) => chat.status === activeTab);

  return (
    <div className="container mx-auto p-4 max-w-5xl ">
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
        className="glass rounded-[2rem] overflow-hidden shadow-2xl border border-white/50 dark:border-slate-700/50 flex flex-col min-h-[600px]"
      >
        {/* if didn't select any chat, show list */}
        {!selectedChat ? (
          <>
            {/* Header & Tabs */}
            <div className="p-6 border-b border-white/20 dark:border-slate-800/50">
              <h2 className="text-2xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-6">
                مدیریت گفتگوها
              </h2>

              <div className="flex gap-2 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-fit">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`px-6 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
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

            {/* Chat List Area */}
            <div className="p-6 flex-1">
              {loading ? (
                <div className="flex justify-center items-center h-40">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : (
                <div className="space-y-4">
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
                          className="group flex items-center justify-between p-4 rounded-2xl bg-white/30 dark:bg-slate-800/30 hover:bg-white/60 dark:hover:bg-slate-800/60 border border-white/40 dark:border-slate-700/40 transition-all cursor-pointer"
                          onClick={() => setSelectedChat(chat)} //open chat
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-3 h-3 rounded-full ${tabs.find((t) => t.id === activeTab)?.color} shadow-lg shadow-current/50`}
                            />
                            <div>
                              <h3 className="font-bold text-slate-800 dark:text-slate-200">
                                {chat.visitor_name}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {chat.visitor_email}
                              </p>
                              {chat.last_message && (
                                <p className="text-sm mt-1 text-slate-600 dark:text-slate-300 truncate max-w-xs">
                                  {chat.last_message}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-left">
                            <p className="text-xs text-slate-400 mb-1">
                              {new Date(chat.created_at).toLocaleDateString(
                                "fa-IR",
                              )}
                            </p>
                            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
                              مشاهده گفتگو ←
                            </span>
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center py-20 text-slate-400"
                      >
                        گفتگویی در این بخش یافت نشد.
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </>
        ) : (
          /*
             chat room (when admin is clickin on a chat)
           */
          <div className="flex flex-col h-full flex-1">
            {/* Chat Header */}
            <div className="p-4 border-b border-white/20 dark:border-slate-800/50 flex items-center justify-between bg-white/40 dark:bg-slate-800/40">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSelectedChat(null)}
                  className="p-2 rounded-xl bg-slate-200/50 dark:bg-slate-700/50 hover:bg-slate-300/50 text-slate-700 dark:text-slate-200 transition"
                >
                  → بازگشت
                </button>
                <div>
                  <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
                    {selectedChat.visitor_name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedChat.visitor_email} | IP: {selectedChat.visitor_ip}
                  </p>
                </div>
              </div>
              <div
                className={`px-3 py-1 rounded-full text-xs text-white ${tabs.find((t) => t.id === selectedChat.status)?.color}`}
              >
                {tabs.find((t) => t.id === selectedChat.status)?.label}
              </div>
            </div>

            {/* Chat Messages */}
            <div className="flex-1 p-6 overflow-y-auto min-h-[400px] max-h-[500px] flex flex-col gap-4">
              {messages.length === 0 && (
                <p className="text-center text-slate-400 my-auto">
                  در حال بارگذاری پیام‌ها یا گفتگوی جدید...
                </p>
              )}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[70%] ${msg.sender_type === "admin" ? "mr-auto items-start" : "ml-auto items-end"}`}
                >
                  <div
                    className={`px-4 py-2 rounded-2xl ${
                      msg.sender_type === "admin"
                        ? "bg-indigo-600 text-white rounded-br-sm"
                        : "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-sm border border-white/20"
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    {msg.timestamp}
                  </span>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Input */}
            <form
              onSubmit={sendMessage}
              className="p-4 border-t border-white/20 dark:border-slate-800/50 bg-white/30 dark:bg-slate-900/30 flex gap-2"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="پیام خود را بنویسید..."
                className="flex-1 bg-white/50 basis-[90%] dark:bg-slate-800/50 border border-white/30 dark:border-slate-700 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
              />
              <Button type="submit" disabled={!inputValue.trim()}>
                ارسال
              </Button>
            </form>
          </div>
        )}
      </motion.div>
    </div>
  );
}
