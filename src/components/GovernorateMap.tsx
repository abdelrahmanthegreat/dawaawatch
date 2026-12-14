"use client";

import { echarts } from "@/lib/echarts";
import { AlertOctagon, LocateFixed, Map as MapIcon, Table2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { EGYPT_GEOJSON, GOVERNORATES } from "@/data/geography";
import type { MapRiskRow } from "@/lib/contracts";
import { ErrorCard, TierBadge } from "@/components/ui";
import { getMapVisual, MAP_TIER_COLORS } from "@/lib/map-visual";

export default function GovernorateMap({ rows, selected, onSelect, loading, error, retry }: {
  rows: MapRiskRow[] | null; selected: string; onSelect: (name: string) => void;
  loading: boolean; error: (Error & { requestId?: string }) | null; retry: () => void;
}) {
  const element = useRef<HTMLDivElement>(null);
  const chart = useRef<echarts.ECharts | null>(null);
  const [tableVisible, setTableVisible] = useState(false);
  const valid = rows?.length === 27 && rows.filter((row) => row.in_poc).length === 3;

  useEffect(() => {
    if (!element.current || !valid || !rows) return;
    echarts.registerMap("egypt", EGYPT_GEOJSON as never);
    const instance = chart.current || echarts.init(element.current, undefined, { renderer: "canvas" });
    chart.current = instance;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    instance.setOption({
      animation: !reduced, animationDuration: 650, animationEasing: "cubicOut",
      backgroundColor: "transparent",
      aria: { enabled: true, description: "Choropleth of Egypt's 27 governorates. Cairo, Alexandria and Qena are in the proof of concept. All other governorates are hatched and marked not in PoC. Every tier is also available in the data table." },
      tooltip: {
        trigger: "item", confine: true, backgroundColor: "#f8fcfb", borderColor: "#b8cdcc", borderWidth: 1,
        textStyle: { color: "#102f38", fontFamily: "Inter, sans-serif" }, padding: 12,
        formatter: (params: { data?: { row?: MapRiskRow } }) => {
          const row = params.data?.row;
          if (!row) return "";
          const status = row.in_poc ? `${row.tier.toUpperCase()} · ${row.predicted_stock_days?.toFixed(1) ?? "—"} days cover` : "NOT IN PoC · out of scope";
          return `<div style="min-width:190px"><b style="font-size:14px">${row.governorate}</b><div dir="rtl" style="text-align:left;color:#58717a;margin:3px 0 9px">${row.name_ar}</div><div style="font-weight:700">${status}</div>${row.trade_item_name ? `<div style="margin-top:6px;color:#58717a">Latest scored cell in scope<br><b>${row.trade_item_name}</b></div>` : ""}</div>`;
        },
      },
      series: [{
        name: "Risk tier", type: "map", map: "egypt", roam: true, scaleLimit: { min: 0.85, max: 4 },
        layoutCenter: ["50%", "50%"], layoutSize: "105%", selectedMode: "single",
        label: { show: false }, emphasis: { label: { show: true, color: "#fff", fontSize: 11, fontWeight: 700, backgroundColor: "rgba(4,32,40,.86)", padding: [5, 7], borderRadius: 4 }, itemStyle: { borderColor: "#ffffff", borderWidth: 2 } },
        select: { itemStyle: { borderColor: "#ffffff", borderWidth: 3, shadowBlur: 15, shadowColor: "rgba(255,255,255,.45)" } },
        itemStyle: { borderColor: "#b8cfce", borderWidth: 0.75 },
        markPoint: {
          symbol: "circle", symbolSize: 11,
          label: { show: true, position: "right", distance: 7, formatter: "{b}", color: "#f4ffff", fontSize: 9, fontWeight: 700, backgroundColor: "rgba(4,32,40,.9)", padding: [4, 6], borderRadius: 3 },
          data: rows.filter((row) => row.in_poc).map((row) => {
            const governorate = GOVERNORATES.find((item) => item.nameEn === row.governorate)!;
            return { name: row.governorate, coord: [governorate.lon, governorate.lat], row, symbolSize: row.governorate === selected ? 15 : 11,
              itemStyle: { color: MAP_TIER_COLORS[row.tier], borderColor: "#ffffff", borderWidth: 2, shadowBlur: 9, shadowColor: "rgba(0,0,0,.35)" } };
          }),
        },
        data: rows.map((row) => ({
          name: row.governorate, value: row.predicted_stock_days ?? -1, selected: row.governorate === selected, row,
          itemStyle: getMapVisual(row, selected),
        })),
      }],
    }, true);
    const click = (params: { name?: string }) => { if (params.name) onSelect(params.name); };
    instance.on("click", click);
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(element.current);
    return () => { observer.disconnect(); instance.off("click", click); };
  }, [rows, selected, valid, onSelect]);

  useEffect(() => () => { chart.current?.dispose(); chart.current = null; }, []);

  return <div className="map-shell">
    <div className="map-toolbar"><span><MapIcon size={15} />Real ADM1 · geoBoundaries / OSM</span><button className="map-table-toggle" onClick={() => setTableVisible((v) => !v)} aria-expanded={tableVisible}><Table2 size={14} />{tableVisible ? "Hide" : "View"} data table</button></div>
    {error && <div className="map-overlay-error"><ErrorCard error={error} retry={retry} /></div>}
    {rows && !valid && <div className="map-overlay-error"><div className="degraded-map"><AlertOctagon size={25} /><strong>Map contract degraded</strong><p>Expected 27 rows with exactly 3 in PoC; received {rows.length}. The polygons are withheld to prevent a misleading national picture.</p><button onClick={retry}>Retry live query</button></div></div>}
    {loading && !rows && <div className="map-loading"><span /><p>Reading denormalized risk projections…</p></div>}
    <div ref={element} className="egypt-map" role="img" aria-label="Egypt governorate risk map; use the following governorate buttons or data table for keyboard access" />
    <div className="map-legend" aria-label="Risk map legend">
      {(["green", "yellow", "red", "grey"] as const).map((tier) => <span key={tier}><i className={`legend-fill ${tier}`} />{tier === "grey" ? "Insufficient data" : tier.charAt(0).toUpperCase() + tier.slice(1)}</span>)}
      <span><i className="legend-fill hatched" />Not in PoC</span>
    </div>
    <div className="map-gov-shortcuts" aria-label="Keyboard governorate selection">
      {rows?.filter((row) => row.in_poc).map((row) => <button key={row.governorate} className={selected === row.governorate ? "selected" : ""} onClick={() => onSelect(row.governorate)}><LocateFixed size={13} /><span>{row.governorate}<small lang="ar">{row.name_ar}</small></span><TierBadge tier={row.tier} compact /></button>)}
    </div>
    <div className="sr-only"><table><caption>Governorate risk tiers and predicted stock days</caption><thead><tr><th>Governorate</th><th>Tier</th><th>In PoC</th><th>Predicted stock days</th></tr></thead><tbody>{rows?.map((row) => <tr key={row.governorate}><td>{row.governorate} / {row.name_ar}</td><td>{row.in_poc ? row.tier : "not in PoC"}</td><td>{row.in_poc ? "yes" : "no"}</td><td>{row.predicted_stock_days ?? "not available"}</td></tr>)}</tbody></table></div>
    {tableVisible && rows && <div className="map-data-table"><table><caption>Accessible equivalent of the choropleth</caption><thead><tr><th>Governorate</th><th>Status</th><th>Days cover</th><th>Scope</th></tr></thead><tbody>{rows.map((row) => <tr key={row.governorate}><td><button onClick={() => onSelect(row.governorate)}>{row.governorate}<small lang="ar">{row.name_ar}</small></button></td><td>{row.in_poc ? <TierBadge tier={row.tier} compact /> : <span className="out-scope-label">Not in PoC</span>}</td><td>{row.predicted_stock_days?.toFixed(1) ?? "—"}</td><td>{row.pcode}</td></tr>)}</tbody></table></div>}
  </div>;
}
