import "./load-env";
import { SignJWT } from "jose";
import { sql } from "drizzle-orm";
import { db, pool } from "@/db";
import type { Alert, Kpis, MapRiskRow, RiskResponse, Session, TraceResponse } from "@/lib/contracts";

const base = process.env.API_BASE_URL || "http://127.0.0.1:3000";
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) throw new Error("JWT_SECRET must be loaded from .env.local for acceptance testing");
let checks = 0;
function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(`Acceptance failed: ${message}`); checks += 1; console.log(`✓ ${message}`); }
async function login(username: string, password: string) {
  const response = await fetch(`${base}/api/v1/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, password }) });
  assert(response.status === 200, `${username} login returns 200`);
  return await response.json() as Session;
}
async function get<T>(path: string, token = "") {
  return fetch(`${base}${path}`, token ? { headers: { authorization: `Bearer ${token}` } } : undefined);
}

async function main() {
  const analyst = await login("analyst1", "Analyst!2026");
  const pharmacist = await login("pharm1", "Pharm!2026");
  const token = analyst.access_token;
  let response = await get<MapRiskRow[]>("/api/v1/map/risk?horizon=28", token);
  const map = await response.json() as MapRiskRow[];
  assert(response.status === 200 && map.length === 27, "map returns exactly 27 rows");
  assert(map.filter((r) => r.in_poc).length === 3, "map has exactly 3 PoC governorates");
  assert(map.filter((r) => !r.in_poc).every((r) => r.tier === "grey"), "all 24 non-PoC rows are grey");
  console.log("  PoC map tiers:", map.filter((r) => r.in_poc).map((r) => `${r.governorate}=${r.tier}`).join(", "));

  response = await get<RiskResponse>("/api/v1/risks?governorate=Cairo&horizon=28", token);
  const risks = await response.json() as RiskResponse;
  assert(risks.scores.length === 148, "Cairo drill-down returns all 148 trade items");
  assert(new Set(risks.scores.map((r) => r.tier)).size === 4, "drill-down includes green, yellow, red and grey");
  assert(risks.scores.every((r) => r.tier !== "red" || r.predicted_stock_days < 7), "every red score is below 7 days");
  assert(risks.scores.every((r) => r.tier !== "green" || r.predicted_stock_days >= 21), "every green score is at least 21 days");
  assert(risks.scores.every((r) => r.tier !== "grey" || r.completeness_ratio < .7), "every grey score has completeness below 70%");
  const redGtin = risks.scores.find((r) => r.tier === "red")!.drug_id;
  response = await get<MapRiskRow[]>(`/api/v1/map/risk?horizon=28&gtin=${redGtin}`, token);
  const filteredMap = await response.json() as MapRiskRow[];
  assert(filteredMap.length === 27 && filteredMap.find((r) => r.governorate === "Cairo")?.tier === "red", "GTIN filter re-scopes the map while preserving 27 rows");
  response = await get<Kpis>(`/api/v1/kpis?horizon=28&gtin=${redGtin}`, token);
  const filteredKpis = await response.json() as Kpis;
  assert(filteredKpis.total_cells === 3 && filteredKpis.monitored_medicines === 1, "the same GTIN re-scopes KPI cells to one medicine across 3 PoC governorates");

  const sample = risks.scores[0];
  const historicalRun = `mlrun_acceptance_history_${Date.now()}`;
  const historicalDate = new Date(new Date(sample.scored_at).getTime() - 86400000);
  const historicalTier = sample.tier === "red" ? "green" : "red";
  await db.execute(sql`INSERT INTO model_runs (model_run_id, model_kind, seed, git_sha, metrics, created_at)
    VALUES (${historicalRun}, 'ma_baseline', 42, 'acceptance-test', '{}'::jsonb, ${historicalDate})`);
  await db.execute(sql`INSERT INTO risk_scores (governorate, drug_id, horizon_days, tier, predicted_stock_days, completeness_ratio, model_run_id, provenance, scored_at)
    VALUES ('Cairo', ${sample.drug_id}, 28, ${historicalTier}, ${historicalTier === "red" ? 2 : 25}, 1, ${historicalRun}, 'synthetic', ${historicalDate})`);
  try {
    response = await get<RiskResponse>("/api/v1/risks?governorate=Cairo&horizon=28", token);
    const latestRisks = await response.json() as RiskResponse;
    assert(latestRisks.scores.length === 148 && latestRisks.scores.find((r) => r.drug_id === sample.drug_id)?.tier === sample.tier, "historical scores neither duplicate nor override the registry's latest rows");
    response = await get<Kpis>("/api/v1/kpis?horizon=28", token);
    assert((await response.json() as Kpis).total_cells === 444, "historical scores do not inflate KPI cells");
    response = await get("/api/v1/reports/monthly?format=csv", token);
    assert((await response.text()).split("\n").length === 445, "historical scores do not inflate report rows");
  } finally {
    await db.execute(sql`DELETE FROM risk_scores WHERE model_run_id = ${historicalRun}`);
    await db.execute(sql`DELETE FROM model_runs WHERE model_run_id = ${historicalRun}`);
  }

  response = await get<TraceResponse>("/api/v1/trace/SHP-2026-0007", token);
  const complete = await response.json() as TraceResponse;
  assert(complete.hops.length === 3 && complete.chain_complete, "demo shipment has a complete 3-hop chain");
  assert(complete.hops.every((h, i) => i === 0 || new Date(h.at) > new Date(complete.hops[i - 1].at)), "trace timestamps strictly increase");
  response = await get<TraceResponse>("/api/v1/trace/SHP-2026-0011", token);
  const partial = await response.json() as TraceResponse;
  assert(partial.hops.length === 2 && !partial.chain_complete, "partial shipment remains incomplete with only 2 hops");
  response = await get("/api/v1/trace/SHP-9999-9999", token);
  assert(response.status === 404, "unknown shipment returns 404 rather than empty 200");

  response = await get<Kpis>("/api/v1/kpis?window_days=14", token);
  const kpis = await response.json() as Kpis;
  assert(kpis.availability_rate >= 0 && kpis.availability_rate <= 1, "availability rate is in [0,1]");
  assert(kpis.n_governorates_reported === 27 && kpis.n_in_poc === 3, "KPI reference counts come from all ADM1 rows");
  const independent = kpis.comparison.reduce((sum, r) => sum + r.n_green + r.n_yellow, 0) / kpis.comparison.reduce((sum, r) => sum + r.total_cells, 0);
  assert(Math.abs(independent - kpis.availability_rate) < 1e-9, "independently recomputed availability matches endpoint");

  response = await get<Alert[]>("/api/v1/alerts?window_days=30&limit=50", token);
  const alerts = await response.json() as Alert[];
  const rank = { critical: 0, warning: 1, info: 2 };
  assert(alerts.every((a, i) => i === 0 || rank[a.severity] >= rank[alerts[i - 1].severity]), "alerts are severity ordered");
  assert(alerts.every((a, i) => i === 0 || a.severity !== alerts[i - 1].severity || new Date(a.created_at) <= new Date(alerts[i - 1].created_at)), "alerts are newest-first within severity");
  assert(alerts.length === 26, "boot-relative fixture freshness keeps all 26 alerts inside a 30-day window");
  response = await get<Alert[]>("/api/v1/alerts?window_days=30&limit=2.5", token);
  assert(response.status === 200 && (await response.json() as Alert[]).length === 2, "fractional alert limits are truncated instead of causing SQL errors");
  const alert = alerts.find((a) => !a.acknowledged_by);
  assert(alert, "an unacknowledged alert is available for audit test");
  const before = await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM audit_log WHERE action='alert_ack' AND target=${String(alert.id)}`);
  response = await get(`/api/v1/alerts/${alert.id}/ack`, token); // replaced below with POST
  assert(response.status === 405, "GET acknowledgement is not a write surface");
  response = await fetch(`${base}/api/v1/alerts/${alert.id}/ack`, { method: "POST", headers: { authorization: `Bearer ${token}` } });
  assert(response.status === 200, "analyst acknowledgement returns 200");
  response = await fetch(`${base}/api/v1/alerts/${alert.id}/ack`, { method: "POST", headers: { authorization: `Bearer ${token}` } });
  const secondAck = await response.json() as { idempotent: boolean };
  assert(response.status === 200 && secondAck.idempotent, "double acknowledgement is idempotent");
  const after = await db.execute<{ n: number }>(sql`SELECT count(*)::int AS n FROM audit_log WHERE action='alert_ack' AND target=${String(alert.id)}`);
  assert(after.rows[0].n === before.rows[0].n + 1, "double acknowledgement appends exactly one audit row");
  let appendOnlyRejected = false;
  try { await db.execute(sql`UPDATE audit_log SET action = action WHERE id = (SELECT min(id) FROM audit_log)`); }
  catch { appendOnlyRejected = true; }
  assert(appendOnlyRejected, "audit_log UPDATE is rejected by the append-only trigger");
  let truncateRejected = false;
  try { await db.execute(sql`TRUNCATE audit_log`); } catch { truncateRejected = true; }
  assert(truncateRejected, "audit_log TRUNCATE is rejected by the statement trigger");
  response = await fetch(`${base}/api/v1/alerts/${alert.id}/ack`, { method: "POST", headers: { authorization: `Bearer ${pharmacist.access_token}` } });
  assert(response.status === 403, "pharmacist acknowledgement returns 403");

  response = await get("/api/v1/risks?governorate=Cairo");
  assert(response.status === 401, "protected reads without a token return 401");
  const expired = await new SignJWT({ role: "eda_analyst" }).setProtectedHeader({ alg: "HS256" }).setSubject("analyst1").setIssuer("gpp-poc-dashboard").setExpirationTime("-1m").sign(new TextEncoder().encode(jwtSecret));
  response = await get("/api/v1/kpis", expired);
  assert(response.status === 401 && (await response.json()).detail === "token_expired", "expired JWT has distinct token_expired response");
  response = await get("/api/v1/reports/weekly?format=csv", pharmacist.access_token);
  assert(response.status === 403, "pharmacist weekly report returns 403");
  const legacyForgery = await new SignJWT({ role: "admin" }).setProtectedHeader({ alg: "HS256" }).setSubject("attacker").setIssuer("gpp-poc-dashboard").setExpirationTime("5m").sign(new TextEncoder().encode("gpp-poc-local-secret-change-in-production"));
  response = await get("/api/v1/reports/weekly", legacyForgery);
  assert(response.status === 401, "legacy hardcoded-secret admin forgery is rejected");
  response = await get("/api/v1/reports/monthly?format=csv", token);
  const csv = await response.text();
  assert(response.status === 200 && csv.includes("governorate") && csv.split("\n").length === 445, "analyst monthly CSV has header plus 444 risk rows");
  response = await get("/api/v1/reports/weekly", token);
  const pdf = new Uint8Array(await response.arrayBuffer());
  assert(response.status === 200 && response.headers.get("content-type")?.includes("application/pdf"), "analyst weekly PDF returns 200 application/pdf");
  assert(pdf.length > 50000 && String.fromCharCode(...pdf.slice(0, 4)) === "%PDF", "weekly report is a non-empty binary PDF");
  assert(response.headers.get("x-report-renderer") === "WeasyPrint", "PDF response identifies the real WeasyPrint renderer");
  response = await fetch(`${base}/api/v1/map/risk`, { method: "DELETE", headers: { authorization: `Bearer ${token}` } });
  assert(response.status === 405, "no DELETE surface exists on read routes");
  console.log(`\nAPI acceptance: ${checks} checks passed`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => pool.end());
