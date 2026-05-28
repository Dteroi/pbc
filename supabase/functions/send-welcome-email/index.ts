import { serve } from "https://deno.land/std/http/server.ts";

serve(async (req) => {
  const { email, first_name } = await req.json();

  // Send email via Resend / SendGrid
  return new Response("Welcome email sent");
});
