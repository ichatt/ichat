import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import http from "../../services/http";
import Alert from "../../components/ui/Alert";
import Button from "../../components/ui/Button";
import ModalConfirm from "../../components/ui/ModalConfirm";
import Toast from "../../components/ui/Toast.jsx";
import SearchInput from "../../components/ui/SearchInput";
import { useChatSearch } from "../../hooks/useChatSearch.js";
import HighlightText from "../../components/ui/HighlightText.js";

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

// animation variants
const containerVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const listItemVariants = {
  hidden: { opacity: 0, y: 1, filter: "blur(10px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: "easeInOut" },
  },
};

export default function AdminChatList() {
  const navigate = useNavigate();
  const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL;

  // states
  const [activeTab, setActiveTab] = useState<"waiting" | "active" | "closed">(
    "active",
  );
  const [allChats, setAllChats] = useState<ChatSession[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isVisitorTyping, setIsVisitorTyping] = useState(false);
  const [visibleCount, setVisibleCount] = useState(4); // show 4 items initially
  const [loading, setLoading] = useState(false);
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>([]);
  const [isBulkSelectMode, setIsBulkSelectMode] = useState(false);

  // ui states
  const [alert, setAlert] = useState({
    show: false,
    message: "",
    type: "info",
  });
  const [toast, setToast] = useState({
    show: false,
    type: "success",
    message: "",
  });
  const [deleteModal, setDeleteModal] = useState({
    show: false,
    chatId: null as string | null,
  });

  // refs
  const ws = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatListRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const selectedChatIdRef = useRef<string | null>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const urlRegex = /(https?:\/\/[^\s]+)/g;

  // keep selected chat id updated for callbacks
  useEffect(() => {
    selectedChatIdRef.current = selectedChat?.id || null;
  }, [selectedChat]);

  // infinite scroll logic
  useEffect(() => {
    const el = chatListRef.current;
    if (!el) return;

    const handleScroll = () => {
      // load more when reaching the bottom
      const isBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 50;
      if (isBottom) {
        setVisibleCount((prev) => prev + 4);
      }
    };

    el.addEventListener("scroll", handleScroll);
    return () => el.removeEventListener("scroll", handleScroll);
  }, []);

  // auto scroll to newest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isVisitorTyping]);

  // fetch chat lists
  const fetchChats = async (showLoading = false) => {
    try {
      if (showLoading) setLoading(true);

      const res = await http.get(`/chat/get-sessions`);
      // const unreadStatus = JSON.parse(
      //   localStorage.getItem("unread_chats") || "{}",
      // );
      const savedLastMessages = JSON.parse(
        localStorage.getItem("last_messages") || "{}",
      );
      const items = res.data?.items || res.data || [];

      const processedChats = items.map((chat: ChatSession) => {
        const isNewMessage = savedLastMessages[chat.id] !== chat.last_message;
        // let hasNew = unreadStatus[chat.id] || false;

        if (isNewMessage && selectedChatIdRef.current !== chat.id)
          // hasNew = true;
          // if (selectedChatIdRef.current === chat.id) hasNew = false;

          savedLastMessages[chat.id] = chat.last_message;
        // unreadStatus[chat.id] = hasNew;

        // return { ...chat, has_new: hasNew };
        return { ...chat };
      });

      const sortedChats = processedChats.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );

      setAllChats(sortedChats);
    } catch (e) {
      console.error(e);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  // initial load & polling
  useEffect(() => {
    fetchChats(true);
    const interval = setInterval(() => fetchChats(false), 5000);
    return () => clearInterval(interval);
  }, []);

  // handle active chat session and websocket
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

    // mark selected chat as read
    setAllChats((prev) =>
      prev.map((c) =>
        c.id === selectedChat.id ? { ...c, has_new: false } : c,
      ),
    );
    // const unreadStatus = JSON.parse(
    //   localStorage.getItem("unread_chats") || "{}",
    // );
    // unreadStatus[selectedChat.id] = false;
    // localStorage.setItem("unread_chats", JSON.stringify(unreadStatus));

    // load history
    const fetchMessages = async () => {
      try {
        const res = await http.get(`chat/get-sessions/${selectedChat.id}/`);
        if (res.data && res.data.messages) {
          const sortedData = res.data.messages.sort(
            (a: any, b: any) =>
              new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime(),
          );
          const formattedMessages = sortedData.map((m: any) => ({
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

    // init socket
    const apiKey = localStorage.getItem("api_key") || "";
    const wsUrl = `${SOCKET_BASE_URL}/chat/admin/${selectedChat.id}/${apiKey}/`;
    ws.current = new WebSocket(wsUrl);

    ws.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === "typing") {
          if (data.sender_type === "visitor") {
            setIsVisitorTyping(data.is_typing);
            if (typingTimeoutRef.current)
              clearTimeout(typingTimeoutRef.current);
            if (data.is_typing) {
              typingTimeoutRef.current = setTimeout(
                () => setIsVisitorTyping(false),
                2000,
              );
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
  }, [selectedChat, SOCKET_BASE_URL]);

  //exit of chat selecting
  useEffect(() => {
    if (!isBulkSelectMode) setSelectedChatIds([]);
  }, [isBulkSelectMode]);

  // handlers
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
    if (!inputValue.trim() || !ws.current) return;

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

    // auto change status to active if waiting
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
      await http.delete(`/chat/chat-session/delete`, {
        data: {
          room_ids: [deleteModal.chatId],
        },
      });
      setAllChats((prev) =>
        prev.filter((chat) => chat.id !== deleteModal.chatId),
      );
      setToast({
        show: true,
        type: "success",
        message: "گفتگو با موفقیت حذف شد.",
      });
      setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, 1000);
    } catch (error) {
      setToast({ show: true, type: "error", message: "خطا در حذف گفتگو." });
      setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, 1000);
    }
    setDeleteModal({ show: false, chatId: null });
    setTimeout(() => setToast((prev) => ({ ...prev, show: false })), 2500);
  };

  const sendTypingStatus = (isTyping: boolean) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: "typing",
          sender_type: "admin",
          is_typing: isTyping,
        }),
      );
    }
  };

  const handleTypingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) return;

    // debounce typing emit
    sendTypingStatus(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => sendTypingStatus(false), 1000);
  };

  const filteredChatsBase = allChats.filter(
    (chat) =>
      chat.status === activeTab &&
      chat.visitor_name?.trim() &&
      chat.last_message?.trim() &&
      chat.visitor_email?.trim()
  );

  const { query, setQuery, filteredChats } = useChatSearch(filteredChatsBase);

  // convert to link
  const renderMessageWithLinks = (text: string) => {
    if (!text) return null;
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    return text.split(urlRegex).map((part, index) => {
      if (part.match(urlRegex)) {
        return (
          <a
            key={index}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 underline"
          >
            {part}
          </a>
        );
      }
      return part;
    });
  };

  //select chat to delete
  const toggleChatSelection = (chatId: string) => {
    setSelectedChatIds((prev) =>
      prev.includes(chatId)
        ? prev.filter((id) => id !== chatId)
        : [...prev, chatId],
    );
  };

  // delete multi chats
  const deleteSelectedChats = async () => {
    if (selectedChatIds.length === 0) return;

    try {
      await http.delete("/chat/chat-session/delete", {
        data: {
          room_ids: selectedChatIds,
        },
      });

      setAllChats((prev) =>
        prev.filter((chat) => !selectedChatIds.includes(chat.id)),
      );

      setSelectedChatIds([]);

      setToast({
        show: true,
        type: "success",
        message: "مکالمات انتخاب شده حذف شدند",
      });
      setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, 1000);
    } catch (error) {
      setToast({
        show: true,
        type: "error",
        message: "خطا در حذف مکالمات",
      });
      setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, 1000);
    }
  };

  return (
    <div className="w-full mx-auto p-3 sm:p-4 max-w-5xl">
      <ModalConfirm
        show={deleteModal.show}
        message="آیا از حذف این گفتگو اطمینان دارید؟"
        onCancel={() => setDeleteModal({ show: false, chatId: null })}
        onConfirm={confirmDeleteChat}
      />
      <Toast
        show={toast.show}
        type={toast.type as any}
        message={toast.message}
      />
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
        className="glass rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-2xl border border-white/50 dark:border-slate-700/50 flex flex-col min-h-[600px] max-h-[85vh]"
      >
        {!selectedChat ? (
          <div className="flex flex-col h-full overflow-hidden">
            <div className="p-4 sm:p-6 border-b border-white/20 dark:border-slate-800/50 flex-shrink-0">
              <div
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between
               gap-4 mb-6 justify"
              >
                <h2 className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  مدیریت گفتگوها
                </h2>

                <SearchInput value={query} onChange={setQuery} />

                <div className="list-btns gap-3 flex">
                  <button
                    onClick={() => navigate("/admin/recyclebin")}
                    className="dark:text-slate-400 shadow-md text-slate-500 border dark:border-slate-700 border-slate-400 px-3 py-2 rounded-xl text-sm"
                  >
                    سطل زباله
                  </button>
                  <button
                    onClick={() => navigate("/admin")}
                    className="dark:text-purple-400 shadow-md text-purple-500 border dark:border-purple-700 border-purple-400 px-3 py-2 rounded-xl text-sm"
                  >
                    داشبورد
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-full sm:w-fit">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 sm:flex-none px-4 sm:px-6 py-2 rounded-xl sm:text-sm text-[12px] font-medium transition-all ${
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

            <div
              ref={chatListRef}
              className="p-3 sm:p-6 flex-1 overflow-y-auto"
            >
              {/* multi select */}
              {filteredChats.length > 0 && (
                <button
                  onClick={() => setIsBulkSelectMode((prev) => !prev)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border mb-[1rem] ${
                    isBulkSelectMode
                      ? "bg-transparent text-indigo-500 border-indigo-500 shadow-md"
                      : "bg-transparent text-indigo-500 border-indigo-500 hover:bg-slate-100"
                  }`}
                >
                  {isBulkSelectMode ? "X" : "حذف گروهی"}
                </button>
              )}

              {/* multi delete btn */}
              {isBulkSelectMode && selectedChatIds.length > 0 && (
                <button
                  onClick={deleteSelectedChats}
                  className="bg-rose-600 hover:bg-rose-700 mr-3 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-all shadow-md"
                >
                  حذف مکالمات ({selectedChatIds.length})
                </button>
              )}

              <div className="space-y-3 sm:space-y-4">
                <AnimatePresence mode="popLayout">
                  {filteredChats.length > 0
                    ? filteredChats.slice(0, visibleCount).map((chat) => (
                        <div className="flex items-center justify-center gap-2">
                          {isBulkSelectMode && (
                            <input
                              type="checkbox"
                              checked={selectedChatIds.includes(chat.id)}
                              onChange={(e) => {
                                e.stopPropagation();
                                toggleChatSelection(chat.id);
                              }}
                              className="w-5 h-5 cursor-pointer accent-indigo-500 border-gray-300 rounded-sm shadow-sm"
                            />
                          )}
                          <motion.div
                            key={chat.id}
                            variants={listItemVariants}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{
                              root: chatListRef,
                              once: true,
                              margin: "-10px",
                            }} // fix scroll trigger
                            exit={{ opacity: 0, scale: 0.1 }}
                            layout
                            onClick={() => {
                              setSelectedChat(chat);
                              localStorage.setItem("active_chat_id", chat.id);
                            }}
                            className={`group flex flex-col sm:flex-row w-full sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border transition-all cursor-pointer ${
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
                                <div className="flex sm:gap-5 sm:flex-row sm:items-center sm:justify-start flex-col gap-4 justify-center items-start">
                                  <h3
                                    className="text-slate-800 dark:text-slate-200 font-bold truncate
                                sm:text-[1rem] text-[13px]"
                                  >
                                    <HighlightText
                                      text={chat.visitor_name}
                                      query={query}
                                    />
                                  </h3>
                                  <p className="text-xs px-3 py-1  text-green-700 dark:text-green-300 truncate border text-center rounded">
                                    <HighlightText
                                      text={chat.site}
                                      query={query}
                                    />
                                  </p>
                                  <p>
                                    {chat.assigned_admin && (
                                      <div className="flex items-center gap-2">
                                        {selectedChat?.id === chat.id && (
                                          <motion.span
                                            className="w-2 h-2 bg-green-500 rounded-full"
                                            animate={{ scale: [1, 1.6, 1] }}
                                            transition={{
                                              duration: 1.2,
                                              repeat: Infinity,
                                            }}
                                          />
                                        )}

                                        <p
                                          className={`text-xs font-medium px-2 py-1 rounded-md
                                          ${
                                            selectedChat?.id === chat.id
                                              ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                                              : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                          }`}
                                        >
                                          <span>ادمین پاسخگو :  </span>
                                          {chat.assigned_admin}
                                        </p>
                                      </div>
                                    )}
                                  </p>
                                </div>
                                <p className="text-xs text-slate-500 truncate mt-2">
                                  <HighlightText
                                    text={chat.visitor_email}
                                    query={query}
                                  />
                                </p>

                                {chat.last_message && (
                                  <p
                                    className="text-sm mt-1 truncate max-w-[220px] mt-2 sm:max-w-xs text-slate-600 
                                dark:text-slate-300 sm:text-[14px] text-[12px]"
                                  >
                                    <HighlightText
                                      text={chat.last_message}
                                      query={query}
                                    />
                                  </p>
                                )}

                                <p className="text-xs mt-3 opacity-[0.5]">
                                  IP :
                                  <HighlightText
                                    text={chat.visitor_ip}
                                    query={query}
                                  />
                                </p>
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
                                  setDeleteModal({
                                    show: true,
                                    chatId: chat.id,
                                  });
                                }}
                                className="text-rose-500 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/30"
                              >
                                حذف
                              </button>
                            </div>
                          </motion.div>
                        </div>
                      ))
                    : !loading && (
                        <div className="text-center py-16 text-slate-400">
                          گفتگویی در این بخش یافت نشد.
                        </div>
                      )}
                </AnimatePresence>

                {loading && (
                  <div className="flex justify-center items-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full flex-1 overflow-scroll">
            <div className="p-3 sm:p-4 border-b border-white/20 dark:border-slate-800/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white/40 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    localStorage.removeItem("active_chat_id");
                    setSelectedChat(null);
                  }}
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
                    onClick={() => closeChatSession()}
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

            <div
              ref={chatScrollRef}
              className="flex-1 p-3 sm:p-6 overflow-y-auto flex flex-col gap-3 max-h-[450px] scroll-smooth"
            >
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15 }}
                  layout="position"
                  className={`flex flex-col max-w-[85%] sm:max-w-[70%] ${msg.sender_type === "admin" ? "mr-auto items-start" : "ml-auto items-end"}`}
                >
                  <div
                    className={`px-4 py-2 rounded-2xl sm:text-[1rem] text-[12px] ${msg.sender_type === "admin" ? "bg-indigo-600 text-white" : "bg-slate-200/50 dark:bg-slate-700 dark:text-white"}`}
                  >
                    {renderMessageWithLinks(msg.text)}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">
                    {msg.timestamp}
                  </span>
                </motion.div>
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
                      {[0, 0.2, 0.4].map((delay, idx) => (
                        <motion.div
                          key={idx}
                          animate={{ y: [0, -5, 0] }}
                          transition={{
                            repeat: Infinity,
                            duration: 0.6,
                            delay,
                          }}
                          className="w-2 h-2 bg-slate-400 dark:bg-slate-400 rounded-full"
                        />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={sendMessage}
              className="p-3 sm:p-4 border-t border-white/20 dark:border-slate-800/50 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={inputValue}
                onChange={handleTypingChange}
                placeholder="پیام خود را بنویسید..."
                className="flex-1 dark:text-slate-300  sm:text-[1rem] text-[12px] dark:bg-slate-800/50 border border-[#f1f1f1] dark:border-slate-700 rounded-xl px-4 py-2"
              />
              <Button
                type="submit"
                // disabled={
                //   !inputValue.trim() || selectedChat.status === "closed"
                // }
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
}
