import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EGYPT_GEOJSON, GOVERNORATES } from "@/data/geography";
import { MEDICINES } from "@/data/medicines";
import { DEFAULT_FILTERS, filterQuery, type MapRiskRow } from "@/lib/contracts";
import { getMapVisual } from "@/lib/map-visual";
import { isChainComplete } from "@/lib/trace";

function mapRow(name: string, inPoc: boolean, tier: MapRiskRow["tier"] = "green"): MapRiskRow {
  return { governorate: name, name_ar: name, pcode: "EG01", tier, in_poc: inPoc, predicted_stock_days: 25,
    drug_id: null, trade_item_name: null, completeness_ratio: 1, scored_at: null, model_run_id: null };
}

describe("27-row map contract", () => {
  it("has 27 features, exactly 3 PoC and 24 hatched out-of-scope rows", () => {
    expect(GOVERNORATES).toHaveLength(27);
    expect(EGYPT_GEOJSON.features).toHaveLength(27);
    expect(GOVERNORATES.filter((g) => g.inPoc).map((g) => g.nameEn)).toEqual(["Cairo", "Alexandria", "Qena"]);
    const rows = GOVERNORATES.map((g) => mapRow(g.nameEn, g.inPoc, g.inPoc ? "green" : "grey"));
    expect(rows.filter((r) => r.in_poc)).toHaveLength(3);
    expect(rows.filter((r) => getMapVisual(r, "").decal)).toHaveLength(24);
    expect(rows.filter((r) => !getMapVisual(r, "").decal)).toHaveLength(3);
  });
  it("keeps grey insufficient-data fill distinct from out-of-scope hatch", () => {
    const grey = getMapVisual(mapRow("Cairo", true, "grey"), "");
    expect(grey.areaColor).toBe("#718494");
    expect(grey.decal).toBeUndefined();
    expect(getMapVisual(mapRow("Giza", false, "grey"), "").decal).toBeDefined();
  });
  it("uses non-contiguous pcodes and official ISO-matched geometry", () => {
    expect(new Set(GOVERNORATES.map((g) => g.pcode)).size).toBe(27);
    expect(GOVERNORATES.some((g) => Number(g.pcode.slice(2)) > 27)).toBe(true);
    const countVertices = (node: unknown): number => Array.isArray(node)
      ? typeof node[0] === "number" ? 1 : node.reduce<number>((sum, child) => sum + countVertices(child), 0)
      : 0;
    let nationalVertices = 0;
    for (const feature of EGYPT_GEOJSON.features) {
      expect(feature.properties.shapeISO).toMatch(/^EG-/);
      const vertices = countVertices(feature.geometry.coordinates);
      expect(vertices).toBeGreaterThanOrEqual(8);
      nationalVertices += vertices;
    }
    expect(nationalVertices).toBeGreaterThan(1000);
  });
});

describe("essential-medicine source data", () => {
  it("contains 148 individually addressable INN and GTIN records", () => {
    expect(MEDICINES).toHaveLength(148);
    expect(new Set(MEDICINES.map((m) => m.inn)).size).toBe(148);
    expect(new Set(MEDICINES.map((m) => m.gtin)).size).toBe(148);
    for (const medicine of MEDICINES) {
      expect(medicine.gtin).toMatch(/^\d{13}$/);
      expect(medicine.strength.length).toBeGreaterThan(0);
      expect(medicine.manufacturer.length).toBeGreaterThan(2);
    }
  });
});

describe("FR-15 shared filter scope", () => {
  it("uses one snapshot for map, KPIs and alerts with at most the intended governorate difference", () => {
    const snapshot = { ...DEFAULT_FILTERS, governorate: "Qena", drugClass: "Watch", gtin: MEDICINES[5].gtin, manufacturer: "EIPICO", horizon: 14, windowDays: 30 };
    const map = new URLSearchParams(filterQuery(snapshot, false));
    const kpis = new URLSearchParams(filterQuery(snapshot));
    const alerts = new URLSearchParams(filterQuery(snapshot));
    for (const key of ["horizon", "window_days", "drug_class", "gtin", "manufacturer"]) {
      expect(map.get(key)).toBe(kpis.get(key));
      expect(alerts.get(key)).toBe(kpis.get(key));
    }
    expect(map.has("governorate")).toBe(false);
    expect(kpis.get("governorate")).toBe("Qena");
    expect(alerts.get("governorate")).toBe("Qena");
  });
});

describe("trace chain proof", () => {
  const hops = [
    { facility_type: "factory" as const, at: "2026-01-01T08:00:00Z" },
    { facility_type: "warehouse" as const, at: "2026-01-01T12:00:00Z" },
    { facility_type: "pharmacy" as const, at: "2026-01-01T18:00:00Z" },
  ];
  it("accepts only three ordered hops with strictly increasing time", () => { expect(isChainComplete(hops)).toBe(true); });
  it("never pads a partial chain", () => { expect(isChainComplete(hops.slice(0, 2))).toBe(false); });
  it("rejects equal timestamps and wrong facility order", () => {
    expect(isChainComplete([hops[0], { ...hops[1], at: hops[0].at }, hops[2]])).toBe(false);
    expect(isChainComplete([hops[1], hops[0], hops[2]])).toBe(false);
  });
});

describe("client and RTL invariants", () => {
  it("contains no client-side stock-day threshold derivation", () => {
    const { readdirSync } = require("node:fs") as typeof import("node:fs");
    const files = readdirSync("src/components").filter((file) => file.endsWith("tsx"));
    for (const file of files) {
      const source = readFileSync(`src/components/${file}`, "utf8");
      expect(source).not.toMatch(/predicted_stock_days\s*(?:<|>|<=|>=)/);
      expect(source).not.toMatch(/days\s*(?:<|>|<=|>=)\s*(?:7|21)/);
    }
  });
  it("uses logical directional properties in application CSS", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    expect(css).not.toMatch(/(?:margin|padding)-(?:left|right)\s*:/);
    expect(css).not.toMatch(/text-align\s*:\s*(?:left|right)/);
  });
});
