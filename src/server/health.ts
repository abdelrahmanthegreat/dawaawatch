import { sql } from "drizzle-orm";
import { db } from "@/db";
import { ensureSeeded } from "@/db/seed";

export async function healthResponse(request: Request) {
  try {
    await db.execute(sql`select 1`);
    await ensureSeeded();
    const counts = await db.execute<{ governorates: number; in_poc: number; risks: number }>(sql`
      SELECT (SELECT count(*)::int FROM governorates) AS governorates,
        (SELECT count(*)::int FROM governorates WHERE in_poc) AS in_poc,
        (SELECT count(*)::int FROM risk_scores) AS risks
    `);
    return Response.json({ ok: true, db: "up", broker: "not_required_read_side", lake: "not_queried_at_request_time", serving_store: counts.rows[0] });
  } catch (error) {
    console.error("healthcheck", error);
    return Response.json({ ok: false, db: "down", broker: "unknown", lake: "not_queried" }, { status: 500 });
  }
}
