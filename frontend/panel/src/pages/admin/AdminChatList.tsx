////////////////////////////////////////////////////////////////////////////////
//لطفن به این کدها دست نزنیددددد

// import { useState, useEffect, useRef } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import http from "../../services/http";
// import Alert from "../../components/ui/Alert";
// import Button from "../../components/ui/Button";

// interface ChatSession {
//   id: string;
//   visitor_name: string;
//   visitor_email: string;
//   visitor_ip: string;
//   status: "waiting" | "active" | "closed";
//   last_message?: string;
//   site: string;
//   created_at: string;
//   has_new?: boolean;
// }

// interface Message {
//   id: string;
//   text: string;
//   sender_type: "admin" | "visitor";
//   timestamp: string;
// }

// const tabs = [
//   { id: "waiting", label: "در انتظار", color: "bg-amber-500" },
//   { id: "active", label: "در حال گفتگو", color: "bg-emerald-500" },
//   { id: "closed", label: "بسته شده", color: "bg-slate-500" },
// ];

// export default function AdminChatList() {
//   const [activeTab, setActiveTab] = useState<"waiting" | "active" | "closed">("active");
//   const [allChats, setAllChats] = useState<ChatSession[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [alert, setAlert] = useState({ show: false, message: "", type: "info" });

//   const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [inputValue, setInputValue] = useState("");

//   const ws = useRef<WebSocket | null>(null);
//   const messagesEndRef = useRef<HTMLDivElement>(null);

//   const selectedChatIdRef = useRef<string | null>(null);

//   const containerVariants = {
//     hidden: { opacity: 0, y: 20 },
//     visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
//   };

//   const listItemVariants = {
//     hidden: { opacity: 0, x: -10 },
//     visible: { opacity: 1, x: 0 },
//   };

//   useEffect(() => {
//     selectedChatIdRef.current = selectedChat ? selectedChat.id : null;
//   }, [selectedChat]);

//   useEffect(() => {
//     fetchChats(true);
//     const interval = setInterval(() => fetchChats(false), 5000);
//     return () => clearInterval(interval);
//   }, []);

//   const fetchChats = async (showLoading = false) => {
//     try {
//       if (showLoading) setLoading(true);
//       const res = await http.get(`/chat/get-sessions`);

//       const unreadStatus = JSON.parse(localStorage.getItem("unread_chats") || "{}");
//       const savedLastMessages = JSON.parse(localStorage.getItem("last_messages") || "{}");

//       setAllChats((prevChats) => {
//         return res.data.map((chat: ChatSession) => {
//           const isNewMessage = savedLastMessages[chat.id] !== chat.last_message;
//           let hasNew = unreadStatus[chat.id] || false;

//           if (isNewMessage) {
//             if (selectedChatIdRef.current !== chat.id) {
//               hasNew = true;
//             }

//             if (chat.last_message) {
//               const chatKey = `chat_${chat.id}`;
//               const existingHistory = JSON.parse(localStorage.getItem(chatKey) || "[]");

//               const lastInHistory = existingHistory[existingHistory.length - 1];
//               if (!lastInHistory || lastInHistory.text !== chat.last_message) {
//                 const newMsgObj = {
//                   id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
//                   text: chat.last_message,
//                   sender_type: "visitor",
//                   timestamp: new Date().toLocaleTimeString("fa-IR", {
//                     hour: "2-digit",
//                     minute: "2-digit",
//                   }),
//                 };

//                 existingHistory.push(newMsgObj);
//                 localStorage.setItem(chatKey, JSON.stringify(existingHistory));

//                 if (selectedChatIdRef.current === chat.id) {
//                   setMessages([...existingHistory]);
//                 }
//               }
//             }
//           }

//           if (selectedChatIdRef.current === chat.id) {
//             hasNew = false;
//           }

//           savedLastMessages[chat.id] = chat.last_message;
//           unreadStatus[chat.id] = hasNew;

//           return { ...chat, has_new: hasNew };
//         });
//       });

//       localStorage.setItem("last_messages", JSON.stringify(savedLastMessages));
//       localStorage.setItem("unread_chats", JSON.stringify(unreadStatus));
//     } catch (error: any) {
//       if (showLoading) {
//         setAlert({ show: true, message: "خطا در دریافت لیست گفتگوها", type: "error" });
//       }
//     } finally {
//       if (showLoading) setLoading(false);
//     }
//   };

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages]);

//   useEffect(() => {
//     if (selectedChat) {
//       setAllChats((prev) => prev.map((c) => (c.id === selectedChat.id ? { ...c, has_new: false } : c)));

//       const unreadStatus = JSON.parse(localStorage.getItem("unread_chats") || "{}");
//       unreadStatus[selectedChat.id] = false;
//       localStorage.setItem("unread_chats", JSON.stringify(unreadStatus));

//       let cachedMessages = JSON.parse(localStorage.getItem(`chat_${selectedChat.id}`) || "[]");

//       if (cachedMessages.length === 0 && selectedChat.last_message) {
//          const initialMsg = {
//             id: Date.now().toString(),
//             text: selectedChat.last_message,
//             sender_type: "visitor",
//             timestamp: new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }),
//          };
//          cachedMessages = [initialMsg];
//          localStorage.setItem(`chat_${selectedChat.id}`, JSON.stringify(cachedMessages));
//       }

//       setMessages(cachedMessages);

//       const apiKey = localStorage.getItem("api_key") || "";
//       const wsUrl = `ws://192.168.61.180:8000/ws/chat/admin/${selectedChat.id}/${apiKey}/`;
//       ws.current = new WebSocket(wsUrl);

//       ws.current.onmessage = (event) => {
//         try {
//           const data = JSON.parse(event.data);

//           if (data.sender_type === "admin") return;

//           const newMsg: Message = {
//             id: Date.now().toString(),
//             text: data.message || data.text,
//             sender_type: "visitor",
//             timestamp: new Date().toLocaleTimeString("fa-IR", {
//               hour: "2-digit",
//               minute: "2-digit",
//             }),
//           };

//           setMessages((prev) => {
//              const updated = [...prev, newMsg];
//              localStorage.setItem(`chat_${selectedChat.id}`, JSON.stringify(updated));
//              return updated;
//           });

//         } catch (err) {
//           console.error("Error parsing message", err);
//         }
//       };

//       return () => {
//         if (ws.current) ws.current.close();
//       };
//     } else {
//       setMessages([]);
//     }
//   }, [selectedChat]);

//   const sendMessage = (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!inputValue.trim() || !ws.current || selectedChat?.status === "closed") return;

//     const messagePayload = { message: inputValue, sender_type: "admin" };
//     ws.current.send(JSON.stringify(messagePayload));

//     const newAdminMsg: Message = {
//       id: Date.now().toString(),
//       text: inputValue,
//       sender_type: "admin",
//       timestamp: new Date().toLocaleTimeString("fa-IR", {
//         hour: "2-digit",
//         minute: "2-digit",
//       }),
//     };

//     setMessages((prev) => {
//       const updated = [...prev, newAdminMsg];
//       localStorage.setItem(`chat_${selectedChat!.id}`, JSON.stringify(updated));
//       return updated;
//     });

//     setInputValue("");
//   };

//   const displayChats = allChats.filter((chat) => chat.status === activeTab);

//   return (
//     <div className="container mx-auto p-4 max-w-5xl ">
//       <Alert
//         show={alert.show}
//         type={alert.type as any}
//         message={alert.message}
//         onClose={() => setAlert({ ...alert, show: false })}
//       />

//       <motion.div
//         variants={containerVariants}
//         initial="hidden"
//         animate="visible"
//         className="glass rounded-[2rem] overflow-hidden shadow-2xl border border-white/50 dark:border-slate-700/50 flex flex-col min-h-[600px]"
//       >
//         {!selectedChat ? (
//           <>
//             <div className="p-6 border-b border-white/20 dark:border-slate-800/50">
//               <h2 className="text-2xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-6">
//                 مدیریت گفتگوها
//               </h2>
//               <div className="flex gap-2 p-1 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-fit">
//                 {tabs.map((tab) => (
//                   <button
//                     key={tab.id}
//                     onClick={() => setActiveTab(tab.id as any)}
//                     className={`px-6 py-2 rounded-xl text-sm font-medium transition-all duration-300 ${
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

//             <div className="p-6 flex-1">
//               {loading ? (
//                 <div className="flex justify-center items-center h-40">
//                   <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
//                 </div>
//               ) : (
//                 <div className="space-y-4">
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
//                           className={`group flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer ${
//                             chat.has_new
//                               ? "bg-white/60 dark:bg-slate-700/60 border-indigo-400 dark:border-indigo-500 shadow-md"
//                               : "bg-white/30 dark:bg-slate-800/30 hover:bg-white/60 dark:hover:bg-slate-800/60 border-white/40 dark:border-slate-700/40"
//                           }`}
//                         >
//                           <div className="flex items-center gap-4">
//                             <div
//                               className={`w-3 h-3 rounded-full ${tabs.find((t) => t.id === activeTab)?.color} shadow-lg shadow-current/50`}
//                             />
//                             <div>
//                               <h3
//                                 className={`text-slate-800 dark:text-slate-200 ${chat.has_new ? "font-black" : "font-bold"}`}
//                               >
//                                 {chat.visitor_name}
//                               </h3>
//                               <p className="text-xs text-slate-500 dark:text-slate-400">
//                                 {chat.visitor_email}
//                               </p>
//                               {chat.last_message && (
//                                 <p
//                                   className={`text-sm mt-1 truncate max-w-xs ${chat.has_new ? "text-indigo-800 dark:text-indigo-300 font-bold" : "text-slate-600 dark:text-slate-300"}`}
//                                 >
//                                   {chat.last_message}
//                                 </p>
//                               )}
//                             </div>
//                           </div>
//                           <div className="text-left flex flex-col items-end">
//                             <p className="text-xs text-slate-400 mb-1">
//                               {new Date(chat.created_at).toLocaleDateString("fa-IR")}
//                             </p>
//                             {chat.has_new && (
//                               <span className="w-2 h-2 rounded-full bg-indigo-500 mb-1"></span>
//                             )}
//                             <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
//                               مشاهده گفتگو ←
//                             </span>
//                           </div>
//                         </motion.div>
//                       ))
//                     ) : (
//                       <motion.div
//                         initial={{ opacity: 0 }}
//                         animate={{ opacity: 1 }}
//                         className="text-center py-20 text-slate-400"
//                       >
//                         گفتگویی در این بخش یافت نشد.
//                       </motion.div>
//                     )}
//                   </AnimatePresence>
//                 </div>
//               )}
//             </div>
//           </>
//         ) : (
//           <div className="flex flex-col h-full flex-1">
//             <div className="p-4 border-b border-white/20 dark:border-slate-800/50 flex items-center justify-between bg-white/40 dark:bg-slate-800/40">
//               <div className="flex items-center gap-4">
//                 <button
//                   onClick={() => setSelectedChat(null)}
//                   className="p-2 rounded-xl bg-slate-200/50 dark:bg-slate-700/50 hover:bg-slate-300/50 text-slate-700 dark:text-slate-200 transition"
//                 >
//                   → بازگشت
//                 </button>
//                 <div>
//                   <h3 className="font-bold text-lg text-slate-800 dark:text-slate-200">
//                     {selectedChat.visitor_name}
//                   </h3>
//                   <p className="text-xs text-slate-500 dark:text-slate-400">
//                     {selectedChat.visitor_email} | IP: {selectedChat.visitor_ip}
//                   </p>
//                 </div>
//               </div>
//               <div
//                 className={`px-3 py-1 rounded-full text-xs text-white ${tabs.find((t) => t.id === selectedChat.status)?.color}`}
//               >
//                 {tabs.find((t) => t.id === selectedChat.status)?.label}
//               </div>
//             </div>

//             <div className="flex-1 p-6 overflow-y-auto min-h-[400px] max-h-[500px] flex flex-col gap-4">
//               {messages.length === 0 && (
//                 <p className="text-center text-slate-400 my-auto">
//                   پیامی برای نمایش وجود ندارد.
//                 </p>
//               )}
//               {messages.map((msg) => (
//                 <div
//                   key={msg.id}
//                   className={`flex flex-col max-w-[70%] ${msg.sender_type === "admin" ? "mr-auto items-start" : "ml-auto items-end"}`}
//                 >
//                   <div
//                     className={`px-4 py-2 rounded-2xl ${msg.sender_type === "admin" ? "bg-indigo-600 text-white rounded-br-sm" : "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-sm border border-white/20"}`}
//                   >
//                     {msg.text}
//                   </div>
//                   <span className="text-[10px] text-slate-400 mt-1">
//                     {msg.timestamp}
//                   </span>
//                 </div>
//               ))}
//               <div ref={messagesEndRef} />
//             </div>

//             <form
//               onSubmit={sendMessage}
//               className="p-4 border-t border-white/20 dark:border-slate-800/50 bg-white/30 dark:bg-slate-900/30 flex gap-2"
//             >
//               <input
//                 type="text"
//                 value={inputValue}
//                 onChange={(e) => setInputValue(e.target.value)}
//                 placeholder="پیام خود را بنویسید..."
//                 className="flex-1 bg-white/50 basis-[90%] dark:bg-slate-800/50 border border-white/30 dark:border-slate-700 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
//               />
//               <Button
//                 type="submit"
//                 disabled={!inputValue.trim()}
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
// }

//////////////////////////////////////////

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

  const ws = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedChatIdRef = useRef<string | null>(null);

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  const listItemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 },
  };

  useEffect(() => {
    selectedChatIdRef.current = selectedChat ? selectedChat.id : null;
  }, [selectedChat]);

  useEffect(() => {
    fetchChats(true);
    const interval = setInterval(() => fetchChats(false), 5000);
    return () => clearInterval(interval);
  }, []);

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

      setAllChats((prevChats) => {
        return res.data.map((chat: ChatSession) => {
          const isNewMessage = savedLastMessages[chat.id] !== chat.last_message;
          let hasNew = unreadStatus[chat.id] || false;

          if (isNewMessage) {
            if (selectedChatIdRef.current !== chat.id) {
              hasNew = true;
            }

            if (chat.last_message) {
              const chatKey = `chat_${chat.id}`;
              const existingHistory = JSON.parse(
                localStorage.getItem(chatKey) || "[]",
              );

              const lastInHistory = existingHistory[existingHistory.length - 1];
              if (!lastInHistory || lastInHistory.text !== chat.last_message) {
                const newMsgObj = {
                  id:
                    Date.now().toString() +
                    Math.random().toString(36).substr(2, 5),
                  text: chat.last_message,
                  sender_type: "visitor",
                  timestamp: new Date().toLocaleTimeString("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                };

                existingHistory.push(newMsgObj);
                localStorage.setItem(chatKey, JSON.stringify(existingHistory));

                if (selectedChatIdRef.current === chat.id) {
                  setMessages([...existingHistory]);
                }
              }
            }
          }

          if (selectedChatIdRef.current === chat.id) {
            hasNew = false;
          }

          savedLastMessages[chat.id] = chat.last_message;
          unreadStatus[chat.id] = hasNew;

          return { ...chat, has_new: hasNew };
        });
      });

      localStorage.setItem("last_messages", JSON.stringify(savedLastMessages));
      localStorage.setItem("unread_chats", JSON.stringify(unreadStatus));
    } catch (error: any) {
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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (selectedChat) {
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

      let cachedMessages = JSON.parse(
        localStorage.getItem(`chat_${selectedChat.id}`) || "[]",
      );

      if (cachedMessages.length === 0 && selectedChat.last_message) {
        const initialMsg = {
          id: Date.now().toString(),
          text: selectedChat.last_message,
          sender_type: "visitor",
          timestamp: new Date().toLocaleTimeString("fa-IR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        cachedMessages = [initialMsg];
        localStorage.setItem(
          `chat_${selectedChat.id}`,
          JSON.stringify(cachedMessages),
        );
      }

      setMessages(cachedMessages);

      const apiKey = localStorage.getItem("api_key") || "";
      const wsUrl = `ws://192.168.61.180:8000/ws/chat/admin/${selectedChat.id}/${apiKey}/`;
      ws.current = new WebSocket(wsUrl);

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.sender_type === "admin") return;

          const newMsg: Message = {
            id: Date.now().toString(),
            text: data.message || data.text,
            sender_type: "visitor",
            timestamp: new Date().toLocaleTimeString("fa-IR", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          };

          setMessages((prev) => {
            const updated = [...prev, newMsg];
            localStorage.setItem(
              `chat_${selectedChat.id}`,
              JSON.stringify(updated),
            );
            return updated;
          });
        } catch (err) {
          console.error("Error parsing message", err);
        }
      };

      return () => {
        if (ws.current) ws.current.close();
      };
    } else {
      setMessages([]);
    }
  }, [selectedChat]);

  const closeChatSession = async () => {
    if (!selectedChat) return;

    try {
      await http.post(`/chat/chat-sessions/${selectedChat.id}/close`);

      setAlert({
        show: true,
        message: "گفتگو با موفقیت بسته شد.",
        type: "success",
      });

      // setAllChats((prev) =>
      //   prev.map((c) =>
      //     c.id === selectedChat.id ? { ...c, status: "closed" } : c,
      //   ),
      // );

      setSelectedChat((prev) => (prev ? { ...prev, status: "closed" } : null));
    } catch (error) {
      console.error("Error closing chat:", error);
      setAlert({
        show: true,
        message: "خطا در بستن گفتگو، لطفاً دوباره تلاش کنید.",
        type: "error",
      });
    }
  };

  // const sendMessage = (e: React.FormEvent) => {
  //   e.preventDefault();
  //   if (!inputValue.trim() || !ws.current || selectedChat?.status === "closed") return;

  //   const messagePayload = { message: inputValue, sender_type: "admin" };
  //   ws.current.send(JSON.stringify(messagePayload));

  //   const newAdminMsg: Message = {
  //     id: Date.now().toString(),
  //     text: inputValue,
  //     sender_type: "admin",
  //     timestamp: new Date().toLocaleTimeString("fa-IR", {
  //       hour: "2-digit",
  //       minute: "2-digit",
  //     }),
  //   };

  //   setMessages((prev) => {
  //     const updated = [...prev, newAdminMsg];
  //     localStorage.setItem(`chat_${selectedChat!.id}`, JSON.stringify(updated));
  //     return updated;
  //   });

  //   setInputValue("");
  // };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!inputValue.trim() || !ws.current || selectedChat?.status === "closed")
      return;

    //change state to active when admin send first message
    if (selectedChat?.status === "waiting") {
      try {
        await http.post(`/chat/chat-sessions/${selectedChat.id}/activate`);  // تو رو به حضرت عباس درستش کن

        setSelectedChat((prev) =>
          prev ? { ...prev, status: "active" } : prev,
        );

        setAllChats((prev) =>
          prev.map((c) =>
            c.id === selectedChat.id ? { ...c, status: "active" } : c,
          ),
        );
      } catch (err) {
        console.error("Failed to activate chat", err);
      }
    }

    if (selectedChat?.status === "waiting") {
      const updatedChat = { ...selectedChat, status: "active" as const };

      setSelectedChat(updatedChat);

      setAllChats((prev) =>
        prev.map((c) =>
          c.id === updatedChat.id ? { ...c, status: "active" } : c,
        ),
      );
    }

    ws.current.send(
      JSON.stringify({ message: inputValue, sender_type: "admin" }),
    );

    const newAdminMsg: Message = {
      id: Date.now().toString(),
      text: inputValue,
      sender_type: "admin",
      timestamp: new Date().toLocaleTimeString("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => {
      const updated = [...prev, newAdminMsg];
      localStorage.setItem(`chat_${selectedChat!.id}`, JSON.stringify(updated));
      return updated;
    });

    setInputValue("");
  };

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
        {!selectedChat ? (
          <>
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
                          onClick={() => setSelectedChat(chat)}
                          className={`group flex items-center justify-between p-4 rounded-2xl border transition-all cursor-pointer ${
                            chat.has_new
                              ? "bg-white/60 dark:bg-slate-700/60 border-indigo-400 dark:border-indigo-500 shadow-md"
                              : "bg-white/30 dark:bg-slate-800/30 hover:bg-white/60 dark:hover:bg-slate-800/60 border-white/40 dark:border-slate-700/40"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-3 h-3 rounded-full ${tabs.find((t) => t.id === activeTab)?.color} shadow-lg shadow-current/50`}
                            />
                            <div>
                              <h3
                                className={`text-slate-800 dark:text-slate-200 ${chat.has_new ? "font-black" : "font-bold"}`}
                              >
                                {chat.visitor_name}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {chat.visitor_email}
                              </p>
                              {chat.last_message && (
                                <p
                                  className={`text-sm mt-1 truncate max-w-xs ${chat.has_new ? "text-indigo-800 dark:text-indigo-300 font-bold" : "text-slate-600 dark:text-slate-300"}`}
                                >
                                  {chat.last_message}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-left flex flex-col items-end">
                            <p className="text-xs text-slate-400 mb-1">
                              {new Date(chat.created_at).toLocaleDateString(
                                "fa-IR",
                              )}
                            </p>
                            {chat.has_new && (
                              <span className="w-2 h-2 rounded-full bg-indigo-500 mb-1"></span>
                            )}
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
          <div className="flex flex-col h-full flex-1">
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

              <div className="flex items-center gap-3">
                {selectedChat.status !== "closed" && (
                  <button
                    onClick={closeChatSession}
                    className="px-3 py-1 rounded-full text-xs font-medium text-white bg-red-500 hover:bg-red-600 transition shadow-md"
                  >
                    بستن گفتگو
                  </button>
                )}
                <div
                  className={`px-3 py-1 rounded-full text-xs text-white ${tabs.find((t) => t.id === selectedChat.status)?.color}`}
                >
                  {tabs.find((t) => t.id === selectedChat.status)?.label}
                </div>
              </div>
            </div>

            <div className="flex-1 p-6 overflow-y-auto min-h-[400px] max-h-[500px] flex flex-col gap-4">
              {messages.length === 0 && (
                <p className="text-center text-slate-400 my-auto">
                  پیامی برای نمایش وجود ندارد.
                </p>
              )}
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[70%] ${msg.sender_type === "admin" ? "mr-auto items-start" : "ml-auto items-end"}`}
                >
                  <div
                    className={`px-4 py-2 rounded-2xl ${msg.sender_type === "admin" ? "bg-indigo-600 text-white rounded-br-sm" : "bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-bl-sm border border-white/20"}`}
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

            <form
              onSubmit={sendMessage}
              className="p-4 border-t border-white/20 dark:border-slate-800/50 bg-white/30 dark:bg-slate-900/30 flex gap-2"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  selectedChat.status === "closed"
                    ? "این گفتگو بسته شده است"
                    : "پیام خود را بنویسید..."
                }
                disabled={selectedChat.status === "closed"}
                className="flex-1 bg-white/50 basis-[90%] dark:bg-slate-800/50 border border-white/30 dark:border-slate-700 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 disabled:opacity-50 disabled:cursor-not-allowed"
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
}
