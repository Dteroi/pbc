import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function logAudit({
  userId,
  action,
  entity = "auth",
  entityId,
  req,
  metadata,
}: {
  userId?: string;
  action: string;
  entity?: string;
  entityId?: string;
  req?: Request;
  metadata?: any;
}) {
  const ip =
    req?.headers.get("x-forwarded-for") ||
    req?.headers.get("x-real-ip") ||
    null;

  await supabaseAdmin.from("audit_logs").insert({
    user_id: userId ?? null,
    action,
    entity,
    entity_id: entityId,
    ip_address: ip,
    metadata,
  });
}
