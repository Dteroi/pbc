import { logAuditAsync } from "@/lib/auditLogger";

export async function POST(req: Request) {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    // Fire-and-forget logging
    logAuditAsync(body).catch((err) => {
      console.warn("[AUDIT] Failed:", err);
    });

    return Response.json({ success: true });
  } catch (err) {
    console.error("Audit route failure", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
