"use client";

import dynamic from "next/dynamic";
import { ArrowDownToLine, ChevronDown, DatabaseZap, Search, ShieldQuestion } from "lucide-react";
import { useMemo, useState } from "react";
import { useFilters } from "@/components/providers";
import { useApi } from "@/components/use-api";
import { ErrorCard, LoadingBlock, SectionHeading, TierBadge } from "@/components/ui";
import { filterQuery, type Kpis, type MapRiskRow, type RiskResponse, type Tier } from "@/lib/contracts";

const HorizonChart = dynamic(() => import("@/components/Charts").then((module) => module.HorizonChart), { ssr: false });
const ComparisonChart = dynamic(() => import("@/components/Charts").then((module) => module.ComparisonChart), { ssr: false });

export default function RiskExplorer({ kpis, mapRows }: { kpis: Kpis | null; mapRows: MapRiskRow[] | null }) {
  const { filters, debouncedFilters, updateFilters } = useFilters();
  const path = filters.governorate ? `/api/v1/risks?${filterQuery({ ...debouncedFilters, governorate: filters.governorate })}` : null;
  const { data: response, error, loading, reload } = useApi<RiskResponse>(path);
  const data = response?.governorate === filters.governorate ? response : null;
  const [query, setQuery] = useState("");
  const [tier, setTier] = useState<Tier | "">("");
  const [expanded, setExpanded] = useState(false);
  const scores = useMemo(() => (data?.scores || []).filter((score) =>
    (!tier || score.tier === tier) && (!query || `${score.trade_item_name} ${score.inn} ${score.drug_id} ${score.manufacturer}`.toLowerCase().includes(query.toLowerCase()))), [data, tier, query]);
  const visible = expanded ? scores : scores.slice(0, 25);
  const counts = (data?.scores || []).reduce<Record<string, number>>((acc, row) => { acc[row.tier] = (acc[row.tier] || 0) + 1; return acc; }, {});

  function exportRiskCsv() {
    if (!data) return;
    const columns = ["governorate", "drug_id", "trade_item_name", "inn", "awa_class", "essential_class", "manufacturer", "tier", "predicted_stock_days", "completeness_ratio", "scored_at", "provenance"];
    const quote = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    const lines = scores.map((s) => [data.governorate, s.drug_id, s.trade_item_name, s.inn, s.awa_class, s.essential_class, s.manufacturer, s.tier, s.predicted_stock_days, s.completeness_ratio, s.scored_at, s.provenance].map(quote).join(","));
    const blob = new Blob([`\uFEFF${columns.map(quote).join(",")}\n${lines.join("\n")}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `risk_${data.governorate}_${data.horizon_days}d.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return <section id="risks" className="content-section risk-section">
    <SectionHeading eyebrow="FR-13 / FR-15 / FR-17" title="Risk registry" arabic="سجل مخاطر الأدوية" description="Drill from a governorate polygon into every scored trade item. Red surfaces first; grey remains visible as a data-quality state." action={<button className="secondary-button" onClick={exportRiskCsv} disabled={!scores.length}><ArrowDownToLine size={16} />Export current rows</button>} />
    <div className="poc-tabs" role="group" aria-label="Select proof-of-concept governorate">{mapRows?.filter((r) => r.in_poc).map((row) => <button key={row.governorate} className={filters.governorate === row.governorate ? "active" : ""} aria-pressed={filters.governorate === row.governorate} onClick={() => updateFilters({ governorate: row.governorate })}><span>{row.governorate}<small lang="ar">{row.name_ar}</small></span><TierBadge tier={row.tier} compact /></button>)}</div>
    {!filters.governorate ? <div className="selection-empty"><DatabaseZap size={30} /><div><h3>Select a governorate to open its read model</h3><p>Choose a polygon above or one of the three PoC governorates. The other 24 remain explicitly out of scope.</p></div></div> : <>
      <div className="registry-header"><div><span className="eyebrow">{data?.in_poc === false ? "Out of PoC scope" : `${debouncedFilters.horizon}-day horizon`}</span><h3>{filters.governorate}<span lang="ar">{data?.name_ar}</span></h3></div>{data?.in_poc && <div className="registry-counts">{(["red", "yellow", "green", "grey"] as const).map((t) => <button key={t} className={tier === t ? "active" : ""} aria-pressed={tier === t} onClick={() => setTier(tier === t ? "" : t)}><b>{counts[t] || 0}</b><TierBadge tier={t} compact /></button>)}</div>}</div>
      {data?.in_poc === false ? <div className="out-of-scope-panel"><ShieldQuestion size={28} /><div><h3>Not in the proof of concept</h3><p>{data.governorate} is one of the 24 ADM1 areas without synthetic scoring fixtures. It is intentionally hatched on the map and excluded from PoC availability. No risk rows are fabricated.</p></div><button className="secondary-button" onClick={() => updateFilters({ governorate: "Cairo" })}>Open Cairo</button></div> : <>
        <div className="registry-tools"><label className="search-field"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search INN, GTIN or manufacturer" aria-label="Search risk registry" /></label><span>{scores.length} scored trade items · stored tiers only</span></div>
        {error && <ErrorCard error={error} retry={reload} />}
        {loading && !data && <LoadingBlock lines={7} />}
        {data && <div className="risk-table-wrap"><table className="risk-table"><thead><tr><th>Medicine / trade item</th><th>AWaRe & manufacturer</th><th>Cover</th><th>Completeness</th><th>Stored tier</th></tr></thead><tbody>{visible.map((score) => <tr key={score.drug_id} className={`row-${score.tier}`}><td><strong>{score.trade_item_name}</strong><span>{score.inn} · {score.dosage_form}</span><code>{score.drug_id}</code></td><td><b className={`class-tag class-${score.awa_class.toLowerCase()}`}>{score.awa_class}</b><span>{score.manufacturer}</span><small>{score.essential_class}</small></td><td><strong className="days-value">{score.predicted_stock_days.toFixed(1)} <small>days</small></strong><div className="cover-track"><i style={{ width: `${Math.min(100, score.predicted_stock_days / 45 * 100)}%` }} /></div></td><td><strong>{(score.completeness_ratio * 100).toFixed(0)}%</strong>{score.completeness_ratio < 0.7 && <span>Below 70% threshold</span>}</td><td><TierBadge tier={score.tier} /></td></tr>)}</tbody></table>{!scores.length && <div className="table-empty">No trade items match this global scope. Clear a drug filter to restore the registry.</div>}</div>}
        {scores.length > 25 && <button className="show-more" onClick={() => setExpanded((v) => !v)}>{expanded ? "Show first 25 rows" : `Show all ${scores.length} rows`}<ChevronDown size={16} className={expanded ? "rotated" : ""} /></button>}
      </>}
    </>}
    {kpis && <div className="comparison-block"><div className="chart-card"><div className="card-heading"><div><span className="eyebrow">National trajectory</span><h3>Availability by horizon</h3></div><span>Green + yellow cells ÷ all scored cells</span></div><HorizonChart kpis={kpis} /></div><div className="chart-card"><div className="card-heading"><div><span className="eyebrow">Cell composition</span><h3>Governorate comparison</h3></div></div><ComparisonChart kpis={kpis} /></div><div className="comparison-table-wrap"><table className="comparison-table"><thead><tr><th>Governorate</th><th>Availability</th><th>Red</th><th>Yellow</th><th>Green</th><th>Grey</th><th>Worst stored tier</th></tr></thead><tbody>{kpis.comparison.map((row) => <tr key={row.governorate}><td><button onClick={() => updateFilters({ governorate: row.governorate })}>{row.governorate}<small lang="ar">{row.name_ar}</small></button></td><td><strong>{(row.availability_rate * 100).toFixed(1)}%</strong><span>{row.total_cells} cells</span></td><td>{row.n_red}</td><td>{row.n_yellow}</td><td>{row.n_green}</td><td>{row.n_grey}</td><td><TierBadge tier={row.worst_tier} compact /></td></tr>)}</tbody></table></div></div>}
  </section>;
}
