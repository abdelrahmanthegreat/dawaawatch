import { ensureSeeded } from "@/db/seed";
import { authenticate } from "@/server/auth";
import { serverError } from "@/server/http";
import { getReportData, periodLabel, renderReportPdf, reportCsv, type ReportPeriod } from "@/server/reports";

export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{ period: string }> }) {
  const auth = await authenticate(request, ["eda_analyst", "admin"]);
  if (auth.response) return auth.response;
  try {
    await ensureSeeded();
    const { period } = await context.params;
    if (period !== "weekly" && period !== "monthly") return Response.json({ detail: "invalid_period" }, { status: 404 });
    const data = await getReportData(period);
    const params = new URL(request.url).searchParams;
    const wantsCsv = params.get("format") === "csv" || (request.headers.get("accept") || "").includes("text/csv");
    const filename = `${period}_${periodLabel(period)}`;
    if (wantsCsv) {
      return new Response(reportCsv(data), { headers: {
        "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${filename}.csv"`,
        "cache-control": "no-store", "x-report-rows": String(data.rows.length),
      } });
    }
    try {
      const pdf = await renderReportPdf(data);
      return new Response(new Uint8Array(pdf), { headers: {
        "content-type": "application/pdf", "content-disposition": `attachment; filename="${filename}.pdf"`,
        "cache-control": "no-store", "x-report-renderer": "WeasyPrint", "x-report-rows": String(data.rows.length),
      } });
    } catch (error) {
      console.error("report renderer", error);
      return Response.json({ detail: "pdf_renderer_unavailable", message: "WeasyPrint could not render this report. CSV export remains available.", request_id: crypto.randomUUID() }, { status: 503 });
    }
  } catch (error) { return serverError(request, error); }
}
