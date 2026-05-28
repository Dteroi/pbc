import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  let payload: { userId?: string; action?: string };

  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { userId, action } = payload;

  if (!userId || !["APPROVED", "REJECTED", "SUSPENDED"].includes(action!)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  // OPTIONAL BUT STRONGLY RECOMMENDED:
  // Admin authorization check goes here

  const { data: member, error: fetchError } = await supabase
    .from("members")
    .select("status, email")
    .eq("user_id", userId)
    .single();

  if (fetchError || !member) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  const { error: updateError } = await supabase
    .from("members")
    .update({ status: action })
    .eq("user_id", userId);

  if (updateError) {
    console.error("Approval update failed:", updateError);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }

  fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/notify/approval`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: member.email,
      status: action,
    }),
  }).catch(() => {});

  return NextResponse.json({ success: true });
}
