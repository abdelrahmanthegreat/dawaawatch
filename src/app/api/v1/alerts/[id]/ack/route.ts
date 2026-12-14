import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { authenticate } from "@/server/auth";
import { jsonWithRequestId, serverError } from "@/server/http";

export const dynamic = "force-dynamic";
export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await authenticate(request, ["eda_analyst", "admin"]);
  if (auth.response) return auth.response;
  try {
    await ensureSeeded();
    const { id } = await context.params;
    const alertId = Number(id);
    if (!Number.isInteger(alertId)) return Response.json({ detail: "invalid_alert_id" }, { status: 400 });
    const result = await db.transaction(async (tx) => {
      const existing = await tx.execute<{ id: number; acknowledged_by: string | null; acknowledged_at: Date | null }>(sql`
        SELECT id, acknowledged_by, acknowledged_at FROM alerts WHERE id = ${alertId} FOR UPDATE
      `);
      const alert = existing.rows[0];
      if (!alert) return { status: 404 as const };
      if (alert.acknowledged_by) return { status: 200 as const, by: alert.acknowledged_by, idempotent: true, acknowledgedAt: alert.acknowledged_at };
      const acknowledgedAt = new Date();
      await tx.execute(sql`UPDATE alerts SET acknowledged_by = ${auth.user.username}, acknowledged_at = ${acknowledgedAt} WHERE id = ${alertId}`);
      await tx.execute(sql`INSERT INTO audit_log (username, action, target, detail, created_at)
        VALUES (${auth.user.username}, 'alert_ack', ${String(alertId)}, ${JSON.stringify({ role: auth.user.role })}::jsonb, ${acknowledgedAt})`);
      return { status: 200 as const, by: auth.user.username, idempotent: false, acknowledgedAt };
    });
    if (result.status === 404) return Response.json({ detail: "alert_not_found" }, { status: 404 });
    return jsonWithRequestId(request, { acknowledged: true, by: result.by, idempotent: result.idempotent, acknowledged_at: result.acknowledgedAt });
  } catch (error) { return serverError(request, error); }
}
