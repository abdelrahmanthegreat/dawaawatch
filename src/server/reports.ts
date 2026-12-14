import { spawn } from "node:child_process";
import { readFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { EMPTY_SCOPE, getAlerts, getKpis, latestScorePredicate } from "@/server/queries";

export type ReportPeriod = "weekly" | "monthly";

export function periodLabel(period: ReportPeriod, date = new Date()) {
  if (period === "monthly") return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((target.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export async function getReportData(period: ReportPeriod) {
  const scope = { ...EMPTY_SCOPE, windowDays: period === "weekly" ? 7 : 31 };
  const [kpis, alerts, rows] = await Promise.all([
    getKpis(scope), getAlerts(scope, "", 100),
    db.execute(sql`SELECT r.governorate, g.name_ar, r.drug_id, t.name_en AS trade_item_name,
      m.inn, m.awa_class, m.essential_class, t.manufacturer, r.horizon_days, r.tier,
      r.predicted_stock_days, r.completeness_ratio, r.model_run_id, r.provenance, r.scored_at
      FROM risk_scores r JOIN governorates g ON g.name_en = r.governorate
      JOIN trade_items t ON t.gtin = r.drug_id JOIN medicines m ON m.inn = t.inn
      WHERE r.horizon_days = 28 AND ${latestScorePredicate("r")}
      ORDER BY CASE r.tier WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 WHEN 'green' THEN 2 ELSE 3 END,
        r.predicted_stock_days ASC, r.governorate, t.name_en`),
  ]);
  return { period, period_label: periodLabel(period), generated_at: new Date().toISOString(), kpis, alerts, rows: rows.rows };
}

type ReportData = Awaited<ReturnType<typeof getReportData>>;
export function reportCsv(data: ReportData) {
  const columns = ["governorate", "name_ar", "drug_id", "trade_item_name", "inn", "awa_class", "essential_class", "manufacturer", "horizon_days", "tier", "predicted_stock_days", "completeness_ratio", "model_run_id", "provenance", "scored_at"];
  const escape = (value: unknown) => {
    let text = String(value instanceof Date ? value.toISOString() : value ?? "");
    // Quoting alone does not stop spreadsheet programs evaluating formula prefixes.
    if (/^\s*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const header = ["period", "period_label", ...columns].map(escape).join(",");
  const lines = data.rows.map((row) => [data.period, data.period_label, ...columns.map((column) => (row as Record<string, unknown>)[column])].map(escape).join(","));
  return `\uFEFF${[header, ...lines].join("\r\n")}`;
}

export async function renderReportPdf(data: ReportData) {
  const output = join(tmpdir(), `gpp-${data.period}-${crypto.randomUUID()}.pdf`);
  const python = process.env.PYTHON_BIN;
  if (!python) throw new Error("PYTHON_BIN is not configured; run make setup-reports and set it to the report venv");
  try {
    await new Promise<void>((resolve, reject) => {
      const localLibraries = join(process.cwd(), ".report-libs", "usr", "lib", "x86_64-linux-gnu");
      const child = spawn(python, ["reports/render.py", "--period", data.period, "--output", output], {
        stdio: ["pipe", "pipe", "pipe"],
        env: {
          ...process.env,
          LD_LIBRARY_PATH: [localLibraries, process.env.LD_LIBRARY_PATH].filter(Boolean).join(":"),
          FONTCONFIG_FILE: join(process.cwd(), "reports", "fonts.conf"),
          FONTCONFIG_PATH: join(process.cwd(), "reports"),
          XDG_CACHE_HOME: process.env.XDG_CACHE_HOME || "/tmp",
        },
      });
      let stderr = "";
      let timedOut = false;
      const timer = setTimeout(() => { timedOut = true; child.kill("SIGKILL"); }, 60000);
      child.stderr.on("data", (chunk) => { stderr += String(chunk); });
      child.on("error", (error) => { clearTimeout(timer); reject(error); });
      child.on("close", (code) => {
        clearTimeout(timer);
        if (timedOut) reject(new Error("WeasyPrint renderer timed out"));
        else if (code === 0) resolve();
        else reject(new Error(`WeasyPrint exited ${code}: ${stderr.slice(-1200)}`));
      });
      child.stdin.on("error", (error: NodeJS.ErrnoException) => {
        if (error.code !== "EPIPE") { clearTimeout(timer); child.kill("SIGKILL"); reject(error); }
      });
      child.stdin.end(JSON.stringify(data));
    });
    return await readFile(output);
  } finally {
    await unlink(output).catch(() => undefined);
  }
}
