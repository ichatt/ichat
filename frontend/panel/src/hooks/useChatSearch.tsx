import { useMemo, useState, useEffect } from "react";

export function useChatSearch(chats: any[]) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(t);
  }, [query]);

  const filteredChats = useMemo(() => {
    if (!debouncedQuery) return chats;

    const q = debouncedQuery.toLowerCase();

    return chats.filter((chat) => {
      return (
        chat.visitor_name?.toLowerCase().includes(q) ||
        chat.visitor_email?.toLowerCase().includes(q) ||
        chat.last_message?.toLowerCase().includes(q) ||
        chat.visitor_ip?.toLowerCase().includes(q) ||
        chat.site?.toLowerCase().includes(q)
      );
    });
  }, [chats, debouncedQuery]);

  return {
    query,
    setQuery,
    filteredChats,
  };
}
