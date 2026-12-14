"use client";

import { AlertCircle, ArrowDownToLine, CheckCircle2, FileSpreadsheet, FileText, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/providers";
import { ProvenanceBadge, SectionHeading } from "@/components/ui";
import type { Alert, Kpis } from "@/lib/contracts";

export default function ReportsView({ kpis, alerts }: { kpis: Kpis | null; alerts: Alert[] | null }) {
  const { session } = useAuth();
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const allowed = session?.role === "eda_analyst" || session?.role === "admin";
  async function download(period: "weekly" | "monthly", format: "pdf" | "csv") {
    if (!session || !allowed) return;
    const key = `${period}-${format}`; setBusy(key); setMessage(""); setError("");
    try {
      const response = await fetch(`/api/v1/reports/${period}${format === "csv" ? "?format=csv" : ""}`, { headers: { authorization: `Bearer ${session.access_token}`, accept: format === "pdf" ? "application/pdf" : "text/csv" } });
      if (!response.ok) { const body = await response.json().catch(() => ({})) as { message?: string; detail?: string }; throw new Error(body.message || body.detail || `Report failed (${response.status})`); }
      const blob = await response.blob();
      if (!blob.size) throw new Error("The server returned an empty report");
      const disposition = response.headers.get("content-disposition") || "";
      const filename = disposition.match(/filename="([^"]+)"/)?.[1] || `${period}_report.${format}`;
      const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(`${filename} downloaded · ${(blob.size / 1024).toFixed(0)} KB${format === "pdf" ? " · WeasyPrint" : ` · ${response.headers.get("x-report-rows") || "live"} risk rows`}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Report download failed"); }
    finally { setBusy(""); }
  }
  return <section id="reports" className="content-section reports-section">
    <SectionHeading eyebrow="FR-18 / ONE COMMAND PER PERIOD" title="Reports & handoff" arabic="التقارير والتصدير" description="Generate a committee-ready PDF or the identical serving-store rows as CSV. Weekly uses ISO weeks; monthly uses the calendar month." />
    {!allowed && <div className="rbac-notice"><LockKeyhole size={17} /><span><strong>Report download requires analyst or admin.</strong> Controls remain visible so the pharmacist role can understand the RBAC boundary.</span></div>}
    <div className="report-grid">{(["weekly", "monthly"] as const).map((period) => <article className="report-card" key={period}><div className="report-card-top"><span className="report-icon">{period === "weekly" ? <FileText size={24} /> : <FileSpreadsheet size={24} />}</span><span className="period-tag">{period === "weekly" ? "ISO week" : "Calendar month"}</span></div><h3>{period.charAt(0).toUpperCase() + period.slice(1)} national briefing</h3><p>{period === "weekly" ? "Operational risk movement, the last 7 days of alerts, governorate comparison, and complete 28-day risk rollup." : "Monthly committee pack with 31-day alert context, KPI summary, methodology, provenance, and full risk register."}</p><ul><li>Essential-medicine availability & at-risk count</li><li>27-governorate scope statement; 3 PoC areas</li><li>Arabic labels with embedded system font support</li><li>Stored tiers—never recomputed for export</li></ul><div className="report-actions"><button className="primary-button" disabled={!allowed || Boolean(busy)} onClick={() => download(period, "pdf")} title={!allowed ? "403: pharmacist role cannot download reports" : "Generate and download WeasyPrint PDF"}>{!allowed ? <LockKeyhole size={16} /> : <ArrowDownToLine size={16} />}{busy === `${period}-pdf` ? "Rendering PDF…" : "Download PDF"}</button><button className="secondary-button" disabled={!allowed || Boolean(busy)} onClick={() => download(period, "csv")} title={!allowed ? "403: pharmacist role cannot download reports" : "Download CSV for Power BI"}>{busy === `${period}-csv` ? "Exporting…" : "CSV export"}</button></div></article>)}</div>
    {(message || error) && <div className={`download-receipt ${error ? "error" : ""}`} role="status">{error ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}<span>{error || message}</span>{error && <button onClick={() => download("weekly", "csv")}>Use weekly CSV instead</button>}</div>}
    <div className="report-preview"><div className="preview-page"><div className="preview-mast"><span>NATIONAL SUPPLY CHAIN / ACADEMIC PoC</span><ProvenanceBadge /></div><h3>Medicine resilience briefing</h3><p className="preview-ar" lang="ar">تقرير مرونة الإمداد الدوائي الوطني</p><div className="preview-kpis"><div><strong>{kpis ? `${(kpis.availability_rate * 100).toFixed(1)}%` : "—"}</strong><span>Availability</span></div><div><strong>{kpis?.n_at_risk ?? "—"}</strong><span>At-risk governorates</span></div><div><strong>{kpis?.n_governorates_reported ?? "—"}</strong><span>Reported ADM1</span></div><div><strong>{alerts?.length ?? "—"}</strong><span>Scoped alerts</span></div></div><div className="preview-lines"><i /><i /><i /><i /></div><blockquote>“Metrics measure recovery of the simulator&apos;s dynamics, not validated real-world shortage prediction.”</blockquote></div><div className="powerbi-handoff"><span className="eyebrow">Single source of truth</span><h3>Power BI reads the same tiers.</h3><p>The reporting team consumes <code>v_risk_tiers</code> or this CSV. Neither this client nor DAX recalculates green, yellow, red, or grey boundaries.</p><div className="sql-snippet"><span>READ-ONLY VIEW</span><code>SELECT governorate, drug_id, tier,<br />&nbsp;&nbsp;predicted_stock_days, provenance<br />FROM v_risk_tiers;</code></div><div className="handoff-rule"><CheckCircle2 size={16} /><span>Need another cut? Add a column to the view—do not fork the threshold logic.</span></div></div></div>
  </section>;
}
