"use client";
import { useEffect, useState } from "react";
import { supabase } from '@/lib/supabaseClient';

interface Event {
  event_id: number;
  title: string;
  event_date: string;
  location: string;
}

export default function EventsPage() {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    async function fetchEvents() {
      const { data } = await supabase
        .from("events")
        .select("*")
        .gte("event_date", new Date())
        .order("event_date", { ascending: true });

      setEvents(data || []);
    }

    fetchEvents();
  }, []);

  return (
    <div>
      <h1>Upcoming Events</h1>
      <ul>
        {events.length === 0 && <li>No upcoming events</li>}
        {events.map(e => (
          <li key={e.event_id}>
            {e.title} | {new Date(e.event_date).toLocaleString()} | {e.location}
          </li>
        ))}
      </ul>
    </div>
  );
}
