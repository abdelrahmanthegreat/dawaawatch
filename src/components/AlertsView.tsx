"use client";

import { BellRing, Check, CheckCheck, LockKeyhole, RefreshCw } from "lucide-react";
import { useState, type Dispatch, type SetStateAction } from "react";
import { useAuth } from "@/components/providers";
import { apiRequest, ApiError } from "@/components/use-api";
import { ErrorCard, LoadingBlock, ProvenanceBadge, relativeTime, SectionHeading, SeverityBadge } from "@/components/ui";
import type { Alert, Severity } from "@/lib/contracts";

export default function AlertsView({ alerts, setAlerts, loading, error, reload, notify }: {
  alerts: Alert[] | null; setAlerts: Dispatch<SetStateAction<Alert[] | null>>; loading: boolean;
  error: (ApiError & { requestId?: string }) | null; reload: () => void; notify: (message: string) => void;
}) {
  const { session } = useAuth();
  const [severity, setSeverity] = useState<Severity | "">("");
  const [pending, setPending] = useState<number[]>([]);
  const [showAcknowledged, setShowAcknowledged] = useState(true);
  const canAck = session?.role === "eda_analyst" || session?.role === "admin";
  const visible = (alerts || []).filter((a) => (!severity || a.severity === severity) && (showAcknowledged || !a.acknowledged_by));

  async function acknowledge(alert: Alert) {
    if (!session || !canAck || pending.includes(alert.id)) return;
    setPending((ids) => [...ids, alert.id]);
    setAlerts((rows) => rows?.map((a) => a.id === alert.id ? { ...a, acknowledged_by: session.username, acknowledged_at: null } : a) || null);
    try {
      const result = await apiRequest<{ acknowledged: boolean; by: string; idempotent: boolean; acknowledged_at: string | null }>(`/api/v1/alerts/${alert.id}/ack`, session.access_token, { method: "POST" });
      setAlerts((rows) => rows?.map((a) => a.id === alert.id ? { ...a, acknowledged_by: result.by, acknowledged_at: result.acknowledged_at } : a) || null);
      notify(result.idempotent ? `Alert #${alert.id} was already acknowledged by ${result.by}; no duplicate audit row.` : `Alert #${alert.id} acknowledged. Audit event appended.`);
    } catch (reason) {
      setAlerts((rows) => rows?.map((a) => a.id === alert.id ? alert : a) || null);
      notify(reason instanceof Error ? reason.message : "Acknowledgement failed"); reload();
    }
    finally { setPending((ids) => ids.filter((id) => id !== alert.id)); }
  }

  return <section id="alerts" className="content-section alerts-section">
    <SectionHeading eyebrow="FR-16 / AUDITABLE ACTION" title="Operational alerts" arabic="التنبيهات التشغيلية" description="Streaming anomalies and predicted shortage risks share one severity-ordered feed. Acknowledgement is the dashboard's only operational write." action={<button className="secondary-button" onClick={reload}><RefreshCw size={15} />Refresh feed</button>} />
    <div className="alert-controls"><div role="group" aria-label="Filter alerts by severity">{(["", "critical", "warning", "info"] as const).map((value) => <button key={value || "all"} className={severity === value ? "active" : ""} aria-pressed={severity === value} onClick={() => setSeverity(value)}>{value || "All severities"}<span>{value ? (alerts || []).filter((a) => a.severity === value).length : alerts?.length || 0}</span></button>)}</div><label className="check-label"><input type="checkbox" checked={showAcknowledged} onChange={(e) => setShowAcknowledged(e.target.checked)} />Show acknowledged</label></div>
    {!canAck && <div className="rbac-notice"><LockKeyhole size={17} /><span><strong>Read-only pharmacist role.</strong> Acknowledge controls are visible but disabled; EDA analyst or admin membership is required.</span></div>}
    {error && <ErrorCard error={error} retry={reload} />}
    {loading && !alerts && <LoadingBlock lines={6} />}
    <div className="alert-feed">{visible.map((alert) => <article key={alert.id} className={`alert-row ${alert.acknowledged_by ? "acknowledged" : ""}`}>
      <div className="alert-severity"><SeverityBadge severity={alert.severity} /><span>{relativeTime(alert.created_at)}</span></div>
      <div className="alert-body"><div className="alert-title"><span className="alert-kind">{alert.kind.replaceAll("_", " ")}</span><h3>{alert.title}</h3></div><p>{alert.message}</p><div className="alert-meta"><span>{alert.governorate}</span>{alert.trade_item_name && <span>{alert.trade_item_name}</span>}<span className="mono">{alert.event_id}</span><ProvenanceBadge /></div>{alert.acknowledged_by && <div className="ack-receipt"><CheckCheck size={14} />Acknowledged by <strong>{alert.acknowledged_by}</strong>{alert.acknowledged_at && ` · ${relativeTime(alert.acknowledged_at)}`}</div>}</div>
      <div className="alert-action"><button className={alert.acknowledged_by ? "acked-button" : "ack-button"} disabled={!canAck || Boolean(alert.acknowledged_by) || pending.includes(alert.id)} onClick={() => acknowledge(alert)} title={!canAck ? "Requires eda_analyst or admin role (403 for pharmacist)" : alert.acknowledged_by ? `Acknowledged by ${alert.acknowledged_by}` : "Acknowledge and append audit_log row"}>{alert.acknowledged_by ? <CheckCheck size={16} /> : !canAck ? <LockKeyhole size={15} /> : <Check size={16} />}<span>{pending.includes(alert.id) ? "Writing…" : alert.acknowledged_by ? "Acknowledged" : "Acknowledge"}</span></button></div>
    </article>)}</div>
    {!loading && !visible.length && <div className="empty-feed"><BellRing size={26} /><h3>No alerts in this scope</h3><p>Try a longer alert window or clear a global drug filter. Empty is a valid feed state—not a hidden error.</p></div>}
  </section>;
}
