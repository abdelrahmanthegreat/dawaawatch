import "./load-env";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pool } from "@/db";
import { ensureSeeded } from "@/db/seed";
import { getReportData, periodLabel, renderReportPdf, reportCsv, type ReportPeriod } from "@/server/reports";

async function main() {
  const period = process.argv[2] as ReportPeriod;
  if (period !== "weekly" && period !== "monthly") throw new Error("Usage: npx tsx scripts/report.ts weekly|monthly");
  try {
    await ensureSeeded();
    const data = await getReportData(period);
    const output = join(process.cwd(), "reports", "out");
    await mkdir(output, { recursive: true });
    const base = join(output, `${period}_${periodLabel(period)}`);
    const [pdf] = await Promise.all([renderReportPdf(data), writeFile(`${base}.csv`, reportCsv(data))]);
    await writeFile(`${base}.pdf`, pdf);
    console.log(`→ rendering ${period} report for ${data.kpis.n_governorates_reported} governorates (${data.kpis.n_in_poc} in PoC)`);
    console.log(`→ rows: risk rollup=${data.rows.length}, alerts=${data.alerts.length}, comparison=${data.kpis.comparison.length}`);
    console.log(`→ ${base}.pdf (${Math.round(pdf.length / 1024)} KB, WeasyPrint)`);
    console.log(`→ ${base}.csv (${Math.round(Buffer.byteLength(reportCsv(data)) / 1024)} KB)`);
  } finally {
    await pool.end();
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
