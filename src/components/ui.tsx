"use client";

import { AlertTriangle, Database, RefreshCw, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import type { Severity, Tier } from "@/lib/contracts";

export const TIER_LABELS: Record<Tier, string> = {
  green: "Green · ≥21 days", yellow: "Yellow · 7–20 days", red: "Red · <7 days", grey: "Grey · insufficient data",
};
export function TierBadge({ tier, compact = false }: { tier: Tier; compact?: boolean }) {
  return <span className={`tier-badge tier-${tier}`}><span className="tier-dot" aria-hidden="true" />{compact ? tier === "grey" ? "Insufficient data" : tier.charAt(0).toUpperCase() + tier.slice(1) : TIER_LABELS[tier]}</span>;
}
export function ProvenanceBadge({ dark = false }: { dark?: boolean }) {
  return <span className={`provenance-badge ${dark ? "on-dark" : ""}`}><Database size={12} aria-hidden="true" />Simulated data<span lang="ar"> · بيانات محاكاة</span></span>;
}
export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`severity-badge severity-${severity}`}><span aria-hidden="true" />{severity}</span>;
}
export function ErrorCard({ title = "This view could not be updated", error, retry }: { title?: string; error: Error & { requestId?: string }; retry?: () => void }) {
  return <div className="error-card" role="alert"><AlertTriangle size={20} /><div><strong>{title}</strong><p>{error.message}</p>{error.requestId && <code>Request ID: {error.requestId}</code>}</div>{retry && <button className="icon-button" onClick={retry} aria-label="Retry request"><RefreshCw size={17} /></button>}</div>;
}
export function SectionHeading({ eyebrow, title, arabic, description, action }: { eyebrow: string; title: string; arabic: string; description: string; action?: ReactNode }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}<span lang="ar">{arabic}</span></h2><p>{description}</p></div>{action && <div className="section-action">{action}</div>}</div>;
}
export function LoadingBlock({ lines = 3 }: { lines?: number }) {
  return <div className="loading-block" aria-label="Loading live serving-store data">{Array.from({ length: lines }, (_, i) => <span key={i} style={{ width: `${92 - i * 11}%` }} />)}</div>;
}
export function LiveMark({ label = "Serving store connected" }: { label?: string }) {
  return <span className="live-mark"><i aria-hidden="true" />{label}</span>;
}
export function SecureMark() { return <span className="secure-mark"><ShieldCheck size={13} />Read model</span>; }
export function relativeTime(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const hours = Math.max(0, Math.floor(diff / 3600000));
  if (hours < 1) return `${Math.max(1, Math.floor(diff / 60000))}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(value));
}
