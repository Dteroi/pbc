"use client";

import { useEffect, useState } from "react";
import { supabase } from '@/lib/supabaseClient';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [polls, setPolls] = useState<any[]>([]);

  useEffect(() => {
    async function fetchData() {
      const { data: userData } = await supabase.auth.getUser();
      setUser(userData.user);

      const { data: att } = await supabase.from("attendance_records").select("*");
      setAttendance(att || []);

      const { data: ev } = await supabase.from("events").select("*");
      setEvents(ev || []);

      const { data: msg } = await supabase.from("messages").select("*").eq("target_id", userData.user?.id);
      setMessages(msg || []);

      const { data: pl } = await supabase.from("polls").select("*");
      setPolls(pl || []);
    }

    fetchData();
  }, []);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Welcome, {user?.email}</h1>

      <section>
        <h2 className="text-xl font-semibold mb-2">Upcoming Events</h2>
        <ul className="list-disc ml-5">
          {events.map((e: any) => (
            <li key={e.event_id}>{e.title} - {new Date(e.event_date).toLocaleDateString()}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-2">Attendance</h2>
        <ul className="list-disc ml-5">
          {attendance.map((a: any) => (
            <li key={a.id}>{a.user_id} - {a.status}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-2">Messages</h2>
        <ul className="list-disc ml-5">
          {messages.map((m: any) => (
            <li key={m.message_id}>{m.subject}</li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-2">Polls</h2>
        <ul className="list-disc ml-5">
          {polls.map((p: any) => (
            <li key={p.poll_id}>{p.title}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
