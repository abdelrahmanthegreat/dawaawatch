import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import type { Alert, Catalog, ComparisonRow, Filters, Kpis, MapRiskRow, RiskResponse, TraceResponse } from "@/lib/contracts";
import { isChainComplete } from "@/lib/trace";

export type Scope = Pick<Filters, "governorate" | "drugClass" | "gtin" | "manufacturer" | "horizon" | "windowDays">;
export const EMPTY_SCOPE: Scope = { governorate: "", drugClass: "", gtin: "", manufacturer: "", horizon: 28, windowDays: 7 };

export function scopeFromParams(params: URLSearchParams): Scope {
  return {
    governorate: params.get("governorate") || "",
    drugClass: params.get("drug_class") || "",
    gtin: params.get("gtin") || "",
    manufacturer: params.get("manufacturer") || "",
    horizon: [7, 14, 28].includes(Number(params.get("horizon"))) ? Number(params.get("horizon")) : 28,
    windowDays: Math.min(90, Math.max(1, Math.trunc(Number(params.get("window_days")) || 7))),
  };
}

function drugConditions(scope: Scope, riskAlias = "rs", itemAlias = "ti", medicineAlias = "m"): SQL {
  return sql`
    AND (${scope.gtin} = '' OR ${sql.raw(riskAlias)}.drug_id = ${scope.gtin})
    AND (${scope.drugClass} = '' OR ${sql.raw(medicineAlias)}.awa_class = ${scope.drugClass})
    AND (${scope.manufacturer} = '' OR ${sql.raw(itemAlias)}.manufacturer = ${scope.manufacturer})
  `;
}

export function latestScorePredicate(alias = "rs"): SQL {
  const score = sql.raw(alias);
  return sql`${score}.scored_at = (
    SELECT MAX(latest_scores.scored_at) FROM risk_scores latest_scores
    WHERE latest_scores.governorate = ${score}.governorate
      AND latest_scores.drug_id = ${score}.drug_id
      AND latest_scores.horizon_days = ${score}.horizon_days
  )`;
}

export async function getMapRisk(scope: Scope) {
  const result = await db.execute(sql`
    SELECT g.name_en AS governorate, g.name_ar, g.pcode, g.in_poc,
      COALESCE(r.tier, 'grey') AS tier, r.predicted_stock_days, r.drug_id,
      r.trade_item_name, r.completeness_ratio, r.scored_at, r.model_run_id
    FROM governorates g
    LEFT JOIN LATERAL (
      SELECT rs.tier, rs.predicted_stock_days, rs.drug_id, ti.name_en AS trade_item_name,
        rs.completeness_ratio, rs.scored_at, rs.model_run_id
      FROM risk_scores rs
      JOIN trade_items ti ON ti.gtin = rs.drug_id
      JOIN medicines m ON m.inn = ti.inn
      WHERE rs.governorate = g.name_en AND rs.horizon_days = ${scope.horizon}
      AND ${latestScorePredicate()}
      ${drugConditions(scope)}
      ORDER BY rs.scored_at DESC, rs.drug_id ASC
      LIMIT 1
    ) r ON TRUE
    ORDER BY g.name_en
  `);
  return result.rows as unknown as MapRiskRow[];
}

export async function getRisks(scope: Scope): Promise<RiskResponse | null> {
  const gov = await db.execute<{ name_ar: string; in_poc: boolean }>(sql`
    SELECT name_ar, in_poc FROM governorates WHERE name_en = ${scope.governorate} LIMIT 1
  `);
  if (!gov.rows[0]) return null;
  const scores = await db.execute(sql`
    SELECT rs.drug_id, ti.name_en AS trade_item_name, m.inn, ti.strength, ti.dosage_form,
      m.awa_class, m.essential_class, ti.manufacturer, rs.tier, rs.predicted_stock_days,
      rs.completeness_ratio, rs.scored_at, rs.provenance
    FROM risk_scores rs
    JOIN trade_items ti ON ti.gtin = rs.drug_id
    JOIN medicines m ON m.inn = ti.inn
    WHERE rs.governorate = ${scope.governorate} AND rs.horizon_days = ${scope.horizon}
    AND ${latestScorePredicate()}
    ${drugConditions(scope)}
    ORDER BY CASE rs.tier WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 WHEN 'green' THEN 2 ELSE 3 END,
      rs.predicted_stock_days ASC, ti.name_en ASC
  `);
  return {
    governorate: scope.governorate, name_ar: gov.rows[0].name_ar, in_poc: gov.rows[0].in_poc,
    horizon_days: scope.horizon, scores: scores.rows as unknown as RiskResponse["scores"],
  };
}

export async function getKpis(scope: Scope): Promise<Kpis> {
  const scoped = sql`
    FROM risk_scores rs
    JOIN trade_items ti ON ti.gtin = rs.drug_id
    JOIN medicines m ON m.inn = ti.inn
    WHERE rs.horizon_days = ${scope.horizon}
      AND ${latestScorePredicate()}
      AND (${scope.governorate} = '' OR rs.governorate = ${scope.governorate})
      ${drugConditions(scope)}
  `;
  const [totals, govs, comparison, trends, activeAlerts] = await Promise.all([
    db.execute(sql`SELECT
      COALESCE(SUM(CASE WHEN rs.tier IN ('green','yellow') THEN 1 ELSE 0 END)::float / NULLIF(COUNT(*), 0), 0) AS availability_rate,
      COUNT(DISTINCT rs.governorate) FILTER (WHERE rs.tier = 'red')::int AS n_at_risk,
      COUNT(*)::int AS total_cells,
      SUM(CASE WHEN rs.tier IN ('green','yellow') THEN 1 ELSE 0 END)::int AS available_cells,
      COUNT(DISTINCT rs.drug_id)::int AS monitored_medicines
      ${scoped}`),
    db.execute(sql`SELECT COUNT(*)::int AS n_governorates_reported, COUNT(*) FILTER (WHERE in_poc)::int AS n_in_poc FROM governorates`),
    db.execute(sql`SELECT rs.governorate, g.name_ar, g.in_poc,
      COALESCE(SUM(CASE WHEN rs.tier IN ('green','yellow') THEN 1 ELSE 0 END)::float / NULLIF(COUNT(*), 0), 0) AS availability_rate,
      COUNT(*) FILTER (WHERE rs.tier = 'red')::int AS n_red,
      COUNT(*) FILTER (WHERE rs.tier = 'yellow')::int AS n_yellow,
      COUNT(*) FILTER (WHERE rs.tier = 'green')::int AS n_green,
      COUNT(*) FILTER (WHERE rs.tier = 'grey')::int AS n_grey,
      COUNT(*)::int AS total_cells,
      (ARRAY_AGG(rs.tier ORDER BY CASE rs.tier WHEN 'red' THEN 0 WHEN 'yellow' THEN 1 WHEN 'grey' THEN 2 ELSE 3 END))[1] AS worst_tier
      FROM risk_scores rs
      JOIN governorates g ON g.name_en = rs.governorate
      JOIN trade_items ti ON ti.gtin = rs.drug_id
      JOIN medicines m ON m.inn = ti.inn
      WHERE rs.horizon_days = ${scope.horizon}
        AND ${latestScorePredicate()}
        AND (${scope.governorate} = '' OR rs.governorate = ${scope.governorate})
        ${drugConditions(scope)}
      GROUP BY rs.governorate, g.name_ar, g.in_poc ORDER BY availability_rate ASC, rs.governorate`),
    db.execute(sql`SELECT rs.horizon_days,
      COALESCE(SUM(CASE WHEN rs.tier IN ('green','yellow') THEN 1 ELSE 0 END)::float / NULLIF(COUNT(*), 0), 0) AS availability_rate,
      COUNT(*) FILTER (WHERE rs.tier = 'red')::int AS n_red
      FROM risk_scores rs JOIN trade_items ti ON ti.gtin = rs.drug_id JOIN medicines m ON m.inn = ti.inn
      WHERE ${latestScorePredicate()}
        AND (${scope.governorate} = '' OR rs.governorate = ${scope.governorate}) ${drugConditions(scope)}
      GROUP BY rs.horizon_days ORDER BY rs.horizon_days`),
    db.execute(sql`SELECT COUNT(*)::int AS n FROM alerts a
      LEFT JOIN trade_items ti ON ti.gtin = a.drug_id LEFT JOIN medicines m ON m.inn = ti.inn
      WHERE a.created_at >= NOW() - (${scope.windowDays} * INTERVAL '1 day')
        AND (${scope.governorate} = '' OR a.governorate = ${scope.governorate})
        AND (${scope.gtin} = '' OR a.drug_id = ${scope.gtin})
        AND (${scope.drugClass} = '' OR m.awa_class = ${scope.drugClass})
        AND (${scope.manufacturer} = '' OR ti.manufacturer = ${scope.manufacturer})`),
  ]);
  const total = totals.rows[0] as unknown as Record<string, number>;
  const gov = govs.rows[0] as unknown as Record<string, number>;
  return {
    availability_rate: Number(total.availability_rate || 0), n_at_risk: total.n_at_risk || 0,
    n_governorates_reported: gov.n_governorates_reported || 0, n_in_poc: gov.n_in_poc || 0,
    window_days: scope.windowDays, total_cells: total.total_cells || 0,
    available_cells: total.available_cells || 0, active_alerts: Number((activeAlerts.rows[0] as { n: number }).n || 0),
    monitored_medicines: total.monitored_medicines || 0,
    comparison: comparison.rows as unknown as ComparisonRow[],
    horizon_trend: trends.rows as unknown as Kpis["horizon_trend"],
  };
}

export async function getAlerts(scope: Scope, severity = "", limit = 50) {
  const result = await db.execute(sql`SELECT a.id, a.event_id, a.severity, a.kind, a.title, a.message,
    a.governorate, a.drug_id, ti.name_en AS trade_item_name, m.inn, m.awa_class,
    a.created_at, a.acknowledged_by, a.acknowledged_at, a.provenance
    FROM alerts a LEFT JOIN trade_items ti ON ti.gtin = a.drug_id LEFT JOIN medicines m ON m.inn = ti.inn
    WHERE (${severity} = '' OR a.severity = ${severity})
      AND a.created_at >= NOW() - (${scope.windowDays} * INTERVAL '1 day')
      AND (${scope.governorate} = '' OR a.governorate = ${scope.governorate})
      AND (${scope.gtin} = '' OR a.drug_id = ${scope.gtin})
      AND (${scope.drugClass} = '' OR m.awa_class = ${scope.drugClass})
      AND (${scope.manufacturer} = '' OR ti.manufacturer = ${scope.manufacturer})
    ORDER BY CASE a.severity WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END, a.created_at DESC
    LIMIT ${Math.min(100, Math.max(1, Math.trunc(Number.isFinite(limit) ? limit : 50)))}
  `);
  return result.rows as unknown as Alert[];
}

export async function getCatalog(): Promise<Catalog> {
  const [items, model] = await Promise.all([
    db.execute(sql`SELECT ti.gtin, ti.name_en AS name, m.inn, ti.strength, ti.dosage_form,
      m.awa_class, m.essential_class, ti.manufacturer FROM trade_items ti JOIN medicines m ON m.inn = ti.inn ORDER BY ti.name_en`),
    db.execute(sql`SELECT model_run_id, model_kind, seed, created_at AS scored_at, git_sha FROM model_runs ORDER BY created_at DESC LIMIT 1`),
  ]);
  const tradeItems = items.rows as unknown as Catalog["trade_items"];
  return {
    trade_items: tradeItems,
    manufacturers: [...new Set(tradeItems.map((i) => i.manufacturer))].sort(),
    classes: [...new Set(tradeItems.map((i) => i.awa_class))].sort(),
    essential_classes: [...new Set(tradeItems.map((i) => i.essential_class))].sort(),
    model_run: (model.rows[0] as unknown as Catalog["model_run"]) || null,
  };
}

export async function getTrace(shipmentId: string): Promise<TraceResponse | null> {
  const shipment = await db.execute<{ drug_id: string; trade_item_name: string; quantity_units: number }>(sql`
    SELECT s.drug_id, ti.name_en AS trade_item_name, s.quantity_units FROM shipments s
    JOIN trade_items ti ON ti.gtin = s.drug_id WHERE s.shipment_id = ${shipmentId} LIMIT 1
  `);
  if (!shipment.rows[0]) return null;
  const hops = await db.execute<TraceResponse["hops"][number] & { at: Date }>(sql`
    SELECT h.seq, h.facility_id, f.name AS facility_name, h.facility_type, f.governorate, h.at, h.provenance
    FROM shipment_hops h JOIN facilities f ON f.facility_id = h.facility_id
    WHERE h.shipment_id = ${shipmentId} ORDER BY h.seq ASC
  `);
  const ordered = hops.rows;
  return {
    shipment_id: shipmentId, ...shipment.rows[0], hops: ordered as unknown as TraceResponse["hops"],
    chain_complete: isChainComplete(ordered as unknown as TraceResponse["hops"]),
  };
}

export async function getRecentShipments() {
  const result = await db.execute(sql`SELECT s.shipment_id, s.drug_id, ti.name_en AS trade_item_name,
    s.quantity_units, s.created_at, COUNT(h.seq)::int AS hop_count
    FROM shipments s JOIN trade_items ti ON ti.gtin = s.drug_id LEFT JOIN shipment_hops h ON h.shipment_id = s.shipment_id
    GROUP BY s.shipment_id, s.drug_id, ti.name_en, s.quantity_units, s.created_at ORDER BY s.created_at DESC`);
  return result.rows;
}
