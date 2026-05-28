import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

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

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Fetch current status (for audit + validation)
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

  // Optional: trigger email/SMS async (non-blocking)
  fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/notify/approval`, {
    method: "POST",
    body: JSON.stringify({
      email: member.email,
      status: action,
    }),
  }).catch(() => {});

  return NextResponse.json({ success: true });
}
