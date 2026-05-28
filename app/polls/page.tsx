"use client";
import { useEffect, useState } from "react";
import { supabase } from '@/lib/supabaseClient';

interface Poll {
  poll_id: number;
  title: string;
  end_date: string;
}

export default function PollsPage() {
  const [polls, setPolls] = useState<Poll[]>([]);

  useEffect(() => {
    async function fetchPolls() {
      const { data } = await supabase
        .from("polls")
        .select("*")
        .gte("end_date", new Date())
        .order("end_date", { ascending: true });

      setPolls(data || []);
    }

    fetchPolls();
  }, []);

  return (
    <div>
      <h1>Active Polls</h1>
      <ul>
        {polls.length === 0 && <li>No active polls</li>}
        {polls.map(p => (
          <li key={p.poll_id}>
            {p.title} - ends {new Date(p.end_date).toLocaleDateString()}
          </li>
        ))}
      </ul>
    </div>
  );
}
