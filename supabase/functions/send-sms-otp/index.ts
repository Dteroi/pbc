import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js";

serve(async (req) => {
  try {
    const { phone } = await req.json();
    if (!phone) {
      return jsonError("Phone required", 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data, error } = await supabase
      .from("otp_attempts")
      .select("count")
      .eq("phone", phone)
      .single();

    const attempts = data?.count ?? 0;
    if (attempts >= 5) {
      return jsonError("Too many attempts. Try later.", 429);
    }

    await supabase
      .from("otp_attempts")
      .upsert({ phone, count: attempts + 1 });

    console.log("Sending OTP to", phone);

    return jsonSuccess();
  } catch (err) {
    console.error("OTP error:", err);
    return jsonError("OTP failed", 500);
  }
});

function jsonError(message: string, status: number) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function jsonSuccess() {
  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
