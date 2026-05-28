"use client";
import { useEffect, useState } from "react";
import { supabase } from '@/lib/supabaseClient';

interface Attendance {
  meeting_id: number;
  status: string;
  notes: string;
  created_at: string;
}

export default function AttendancePage() {
  const [attendance, setAttendance] = useState<Attendance[]>([]);

  useEffect(() => {
    async function fetchAttendance() {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) return;

      const { data } = await supabase
        .from("attendance_records")
        .select("meeting_id, status, notes, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      setAttendance(data || []);
    }

    fetchAttendance();
  }, []);

  return (
    <div>
      <h1>Attendance History</h1>
      <ul>
        {attendance.length === 0 && <li>No attendance records yet</li>}
        {attendance.map(a => (
          <li key={a.meeting_id}>
            Meeting {a.meeting_id}: {a.status} {a.notes && `- Notes: ${a.notes}`}
          </li>
        ))}
      </ul>
    </div>
  );
}
