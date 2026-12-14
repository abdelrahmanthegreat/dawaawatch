"use client";

import { AlertTriangle, ArrowRight, CheckCircle2, Factory, Search, Store, Warehouse } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useApi } from "@/components/use-api";
import { ErrorCard, formatDate, LoadingBlock, ProvenanceBadge, SectionHeading } from "@/components/ui";
import type { TraceResponse } from "@/lib/contracts";

type RecentShipment = { shipment_id: string; drug_id: string; trade_item_name: string; quantity_units: number; created_at: string; hop_count: number };
const hopIcons = { factory: Factory, warehouse: Warehouse, pharmacy: Store };

export default function TraceView() {
  const [input, setInput] = useState("SHP-2026-0007");
  const [shipment, setShipment] = useState("SHP-2026-0007");
  const trace = useApi<TraceResponse>(`/api/v1/trace/${encodeURIComponent(shipment)}`);
  const recent = useApi<RecentShipment[]>("/api/v1/shipments");
  function submit(event: FormEvent) { event.preventDefault(); const clean = input.trim().toUpperCase(); if (!clean) return; if (clean === shipment) trace.reload(); else setShipment(clean); }
  function choose(id: string) { setInput(id); if (id === shipment) trace.reload(); else setShipment(id); }
  const notFound = trace.error?.status === 404;

  return <section id="trace" className="content-section trace-section">
    <SectionHeading eyebrow="FR-14 / EVENT PROVENANCE" title="Consignment traceability" arabic="تتبع الشحنات" description="Follow the serving-store hop sequence from factory release to pharmacy receipt. Missing events stay missing; chains are never padded for presentation." />
    <div className="trace-layout"><div className="trace-main">
      <form className="trace-search" onSubmit={submit}><label><span>Shipment identifier</span><div><Search size={18} /><input name="shipment_id" value={input} onChange={(e) => setInput(e.target.value)} placeholder="SHP-YYYY-NNNN" aria-label="Shipment identifier" spellCheck={false} /><button type="submit">Trace consignment<ArrowRight size={16} /></button></div></label></form>
      {trace.error && !notFound && <ErrorCard error={trace.error} retry={trace.reload} />}
      {trace.loading && !trace.data && <LoadingBlock lines={5} />}
      {notFound && <div className="trace-not-found"><Search size={28} /><h3>No shipment named “{shipment}”</h3><p>The serving store returned 404. This is different from a known shipment with an incomplete hop chain.</p><button className="secondary-button" onClick={() => choose("SHP-2026-0007")}>Load complete demo shipment</button></div>}
      {trace.data && (!trace.error || trace.data.shipment_id === shipment) && <div className="trace-result"><div className="trace-result-header"><div><span className="eyebrow">{trace.data.shipment_id}</span><h3>{trace.data.trade_item_name}</h3><p><span className="mono">{trace.data.drug_id}</span> · {trace.data.quantity_units.toLocaleString()} units</p></div><div className={`chain-status ${trace.data.chain_complete ? "complete" : "incomplete"}`}>{trace.data.chain_complete ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}<span><strong>{trace.data.chain_complete ? "Complete chain" : "Incomplete chain"}</strong>{trace.data.hops.length} recorded hops</span></div></div>
        {!trace.data.chain_complete && <div className="incomplete-notice" role="alert"><AlertTriangle size={20} /><div><strong>Evidence gap — pharmacy receipt has not been recorded.</strong><p>Expected factory → warehouse → pharmacy with strictly increasing timestamps. Found {trace.data.hops.length} hops. The timeline below contains only recorded evidence.</p></div></div>}
        {trace.data.hops.length === 0 ? <div className="trace-not-found"><h3>Shipment found, but no hops recorded</h3><p>This is a valid 200 response with <code>chain_complete: false</code>, not a 404.</p></div> : <ol className="hop-timeline">{trace.data.hops.map((hop, index) => { const Icon = hopIcons[hop.facility_type]; return <li key={hop.seq} className={`hop-${hop.facility_type}`}><div className="hop-rail"><span><Icon size={20} /></span>{index < trace.data!.hops.length - 1 && <i />}</div><div className="hop-card"><div className="hop-number">0{hop.seq}</div><div><span className="eyebrow">{hop.facility_type} · {hop.governorate}</span><h4>{hop.facility_name}</h4><code>{hop.facility_id}</code></div><div className="hop-time"><strong>{formatDate(hop.at)}</strong><ProvenanceBadge /></div></div></li>; })}</ol>}
        <div className="chain-proof"><CheckCircle2 size={16} /><span><code>chain_complete</code> requires exactly 3 hops, ordered factory → warehouse → pharmacy, with strictly increasing timestamps.</span></div>
      </div>}
    </div><aside className="recent-shipments"><span className="eyebrow">Serving-store index</span><h3>Recent consignments</h3><p>Load a known complete or partial chain.</p>{recent.data?.map((item) => <button key={item.shipment_id} className={shipment === item.shipment_id ? "active" : ""} onClick={() => choose(item.shipment_id)}><span><strong>{item.shipment_id}</strong><small>{item.trade_item_name}</small></span><span className={item.hop_count === 3 ? "hop-count complete" : "hop-count"}>{item.hop_count}/3 hops</span></button>)}{recent.loading && <LoadingBlock lines={3} />}<div className="trace-demo-note"><strong>Acceptance paths</strong><span><code>SHP-2026-0007</code> complete</span><span><code>SHP-2026-0011</code> incomplete</span><span><code>SHP-9999-9999</code> 404</span></div></aside></div>
  </section>;
}
