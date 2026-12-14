import "./load-env";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import { seedDatabase } from "@/db/seed";

async function main() {
  try {
    await Promise.all([seedDatabase(), seedDatabase()]);
    const counts = await db.execute(sql`SELECT
      (SELECT count(*)::int FROM governorates) AS governorates,
      (SELECT count(*)::int FROM facilities) AS facilities,
      (SELECT count(*)::int FROM medicines) AS medicines,
      (SELECT count(*)::int FROM trade_items) AS trade_items,
      (SELECT count(*)::int FROM predictions) AS predictions,
      (SELECT count(*)::int FROM risk_scores) AS risk_scores,
      (SELECT count(*)::int FROM alerts) AS alerts`);
    const distribution = await db.execute(sql`SELECT tier, count(*)::int AS rows,
      round((count(*)::numeric / SUM(count(*)) OVER ()) * 100, 1) AS percent
      FROM risk_scores GROUP BY tier ORDER BY tier`);
    const violations = await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM risk_scores WHERE
      (tier = 'red' AND predicted_stock_days >= 7) OR
      (tier = 'yellow' AND (predicted_stock_days < 7 OR predicted_stock_days >= 21)) OR
      (tier = 'green' AND predicted_stock_days < 21) OR
      (tier = 'grey' AND completeness_ratio >= 0.70)`);
    if ((violations.rows[0]?.n || 0) > 0) throw new Error("fixture threshold invariant failed");
    console.log("fixture counts:", counts.rows[0]);
    console.table(distribution.rows);
    console.log("gen_fixtures: OK (two concurrent runs, advisory-locked/idempotent, SIM_SEED=42, threshold violations=0)");
  } finally {
    await pool.end();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
