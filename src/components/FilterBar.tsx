"use client";

import { Building2, Filter, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { useState } from "react";
import { useFilters } from "@/components/providers";
import type { Catalog } from "@/lib/contracts";

export default function FilterBar({ catalog }: { catalog: Catalog | null }) {
  const { filters, updateFilters, resetFilters, activeFilterCount } = useFilters();
  const [medicineActive, setMedicineActive] = useState(false);
  const selectedMedicine = catalog?.trade_items.find((item) => item.gtin === filters.gtin);
  return <section className="filter-bar" aria-label="Global drug and reporting filters">
    <div className="filter-title"><SlidersHorizontal size={17} /><div><strong>Global scope</strong><span>Map + KPIs + alerts</span></div>{activeFilterCount > 0 && <b>{activeFilterCount}</b>}</div>
    <label><span>AWaRe class</span><select name="drug_class" value={filters.drugClass} onChange={(e) => updateFilters({ drugClass: e.target.value, gtin: "" })}><option value="">All essential classes</option>{catalog?.classes.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
    <label className="manufacturer-filter"><span>Manufacturer</span><select name="manufacturer" value={filters.manufacturer} onChange={(e) => updateFilters({ manufacturer: e.target.value, gtin: "" })}><option value="">All manufacturers</option>{catalog?.manufacturers.map((value) => <option key={value} value={value}>{value}</option>)}</select></label>
    <label className="medicine-filter"><span>ATC / GTIN trade item</span><select name="gtin" value={filters.gtin} onFocus={() => setMedicineActive(true)} onBlur={() => setMedicineActive(false)} onChange={(e) => { updateFilters({ gtin: e.target.value }); setMedicineActive(false); }}>
      {!medicineActive ? filters.gtin && selectedMedicine ? <option value={selectedMedicine.gtin}>{selectedMedicine.name} · {selectedMedicine.gtin}</option> : <option value="">All 148 trade items</option> : <><option value="">All 148 trade items</option>{catalog?.trade_items.map((item) => <option key={item.gtin} value={item.gtin}>{item.name} · {item.gtin}</option>)}</>}
    </select></label>
    <fieldset className="horizon-control"><legend>Horizon</legend><div>{[7, 14, 28].map((days) => <button key={days} className={filters.horizon === days ? "active" : ""} onClick={() => updateFilters({ horizon: days })} aria-pressed={filters.horizon === days}>{days}d</button>)}</div></fieldset>
    <label className="window-filter"><span>Alert window</span><select name="window_days" value={filters.windowDays} onChange={(e) => updateFilters({ windowDays: Number(e.target.value) })}><option value={7}>7 days</option><option value={14}>14 days</option><option value={30}>30 days</option></select></label>
    <button className="reset-filters" onClick={resetFilters} disabled={!activeFilterCount && filters.horizon === 28 && filters.windowDays === 7} title="Reset all global filters"><RotateCcw size={15} /><span>Reset</span></button>
    {(filters.governorate || filters.gtin) && <div className="active-scope-chips">{filters.governorate && <button onClick={() => updateFilters({ governorate: "" })}><Building2 size={12} /><bdi>{filters.governorate}</bdi><X size={12} /></button>}{filters.gtin && <button onClick={() => updateFilters({ gtin: "" })}><Filter size={12} /><bdi>{selectedMedicine?.name || filters.gtin}</bdi><X size={12} /></button>}</div>}
  </section>;
}
