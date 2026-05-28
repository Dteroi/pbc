"use client";
import { useEffect, useState } from "react";
import { supabase } from '@/lib/supabaseClient';

interface Message {
  message_id: number;
  subject: string;
  body: string;
  sent_at: string;
}

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    async function fetchMessages() {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) return;

      const { data } = await supabase
        .from("messages")
        .select("*")
        .or(`sent_by.eq.${userId},channel.eq.SYSTEM`)
        .order("sent_at", { ascending: false });

      setMessages(data || []);
    }

    fetchMessages();
  }, []);

  return (
    <div>
      <h1>Messages</h1>
      <ul>
        {messages.length === 0 && <li>No messages</li>}
        {messages.map(m => (
          <li key={m.message_id}>
            <strong>{m.subject}</strong> - {m.body} ({new Date(m.sent_at).toLocaleString()})
          </li>
        ))}
      </ul>
    </div>
  );
}
