import argon2 from "argon2";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  alerts, facilities, fxRates, governorates, medicines, modelRuns, predictions,
  riskScores, shipmentHops, shipments, tradeItems, users, weeklyFeatures,
} from "@/db/schema";
import { GOVERNORATES, POC_GOVERNORATES } from "@/data/geography";
import { MEDICINES } from "@/data/medicines";

type SeedTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ALERT_FIXTURES = [
  "critical|shortage_risk|Ceftriaxone cover below seven days|Qena hospital-demand proxy now exceeds regional warehouse replenishment for the 28-day horizon.|Qena|5|0|2",
  "critical|anomaly|Cold-room temperature excursion|Two consecutive synthetic telemetry windows crossed the validated 2–8°C storage envelope at RW-ALX-01.|Alexandria|48|0|5",
  "critical|shortage_risk|Insulin isophane interruption risk|Cairo community-pharmacy cover has fallen below the critical threshold across the essential-medicine scope.|Cairo|49|0|9",
  "critical|delay_burst|Upper Egypt replenishment delayed|Three consignments on the Qena corridor exceeded their expected dwell time; pharmacy receipts remain outstanding.|Qena|103|1|1",
  "critical|shortage_risk|Salbutamol inhaler stock pressure|Projected demand from the trailing baseline leaves less than seven days of cover at the current replenishment rate.|Alexandria|64|1|4",
  "critical|anomaly|Unexplained stock adjustment|A negative stock adjustment exceeded three robust standard deviations for oral rehydration salts.|Cairo|78|1|8",
  "warning|shortage_risk|Amoxicillin cover tightening|High-volume Access antibiotic enters the watch band on the 14-day horizon.|Cairo|1|2|1",
  "warning|delay_burst|Warehouse dwell-time cluster|Four Alexandria-bound shipments recorded dwell times above the route baseline.|Alexandria|20|2|5",
  "warning|shortage_risk|Enoxaparin requires review|Qena projected cover is in the yellow band; confirm the next regional allocation before escalation.|Qena|111|2|9",
  "warning|anomaly|Incomplete dispensing feed|Feature completeness fell below 70% for a trade item; its tier is grey rather than a stock judgement.|Qena|87|3|2",
  "warning|shortage_risk|Metformin demand above baseline|Dispensing volume is trending above the trailing 28-day moving average in Cairo.|Cairo|51|3|6",
  "warning|anomaly|Repeated late gateway heartbeat|A synthetic reporting gateway missed two heartbeats; downstream completeness is being monitored.|Alexandria|73|4|1",
  "warning|shortage_risk|Losartan allocation watch|Current yellow-tier cover may cross the red boundary without the scheduled warehouse release.|Qena|88|4|7",
  "warning|delay_burst|Factory release queue growing|Factory FW-014 shows a cluster of delayed dispatch confirmations affecting three trade items.|Cairo|34|5|3",
  "warning|shortage_risk|Paracetamol seasonal demand|Baseline demand increased while pharmacy on-hand cover remained flat.|Alexandria|120|5|8",
  "warning|anomaly|GTIN mapping conflict resolved|A duplicate package mapping was quarantined; no canonical event was discarded.|Cairo|24|6|2",
  "warning|shortage_risk|Ferrous sulfate watch band|Maternal-health dispensing keeps projected cover between seven and twenty days.|Qena|115|6|6",
  "info|delay_burst|Route performance returned to baseline|The Cairo–Alexandria corridor has recovered after last week's dwell-time cluster.|Alexandria|10|7|2",
  "info|anomaly|Completeness recovered|Weekly feature completeness is again above 70%; scoring resumed with the latest model run.|Qena|133|7|8",
  "info|shortage_risk|Hydrocortisone cover stabilised|The latest replenishment moved projected cover back into the green tier.|Cairo|58|8|3",
  "info|delay_burst|Consignment receipt confirmed|Pharmacy PH-ALX-07 confirmed receipt; trace chain is complete and ordered.|Alexandria|5|9|1",
  "info|anomaly|Reference data refresh complete|Trade-item and INN reference mappings passed validation for the current scoring run.|Cairo|30|10|4",
  "info|shortage_risk|Qena allocation acknowledged|Regional allocation review completed; no new red-tier cells were introduced.|Qena|92|11|2",
  "info|delay_burst|Suez corridor excluded from PoC KPIs|Operational notice retained for context; non-PoC governorates do not alter national PoC availability.|Cairo|104|12|5",
  "info|anomaly|Weekly scoring run registered|Moving-average baseline metrics and seed 42 were written to the model-run registry.|Alexandria|140|13|3",
  "info|shortage_risk|Monthly essential-list review due|Review AWaRe scope and trade-item mappings before the next monthly reporting period.|Cairo|52|13|9",
] as const;

async function hasRows(tx: SeedTx, table: "governorates" | "risk_scores" | "shipments" | "users") {
  const result = await tx.execute<{ n: number }>(sql.raw(`SELECT count(*)::int AS n FROM ${table}`));
  return (result.rows[0]?.n ?? 0) > 0;
}

async function seedReference(tx: SeedTx) {
  await tx.insert(governorates).values(GOVERNORATES.map((g) => ({
    nameEn: g.nameEn, nameAr: g.nameAr, pcode: g.pcode, inPoc: g.inPoc, centroidLat: g.lat, centroidLon: g.lon,
  }))).onConflictDoNothing();
  const factoryGovs = ["Cairo", "Giza", "Alexandria", "Sharqia", "Qalyubia", "Qena", "Monufia"];
  const facilityRows = [
    ...Array.from({ length: 35 }, (_, i) => ({
      facilityId: `FW-${String(i + 1).padStart(3, "0")}`,
      name: `${MEDICINES[(i * 4) % MEDICINES.length].manufacturer} Production Site ${String(i + 1).padStart(2, "0")}`,
      facilityType: "factory", governorate: factoryGovs[i % factoryGovs.length],
    })),
    ...["Cairo", "Alexandria", "Qena", "Giza", "Assiut", "Sharqia"].map((governorate, i) => ({
      facilityId: `RW-${["CAI", "ALX", "QEN", "GIZ", "ASU", "SHR"][i]}-01`,
      name: `${governorate} Regional Medical Warehouse`, facilityType: "warehouse", governorate,
    })),
    ...POC_GOVERNORATES.flatMap((governorate) => Array.from({ length: 18 }, (_, i) => ({
      facilityId: `PH-${governorate === "Cairo" ? "CAI" : governorate === "Alexandria" ? "ALX" : "QEN"}-${String(i + 1).padStart(2, "0")}`,
      name: `${["Nile", "Shifa", "Al Amal", "City", "National", "Care"][i % 6]} Pharmacy ${String(i + 1).padStart(2, "0")} — ${governorate}`,
      facilityType: "pharmacy", governorate,
    }))),
  ];
  await tx.insert(facilities).values(facilityRows).onConflictDoNothing();
  await tx.insert(medicines).values(MEDICINES.map((m) => ({ inn: m.inn, nameEn: m.inn, awaClass: m.awaClass, essentialClass: m.essentialClass, isEssential: true }))).onConflictDoNothing();
  await tx.insert(tradeItems).values(MEDICINES.map((m) => ({ gtin: m.gtin, inn: m.inn, nameEn: m.tradeName, strength: m.strength, dosageForm: m.dosageForm, manufacturer: m.manufacturer }))).onConflictDoNothing();
  if (!(await hasRows(tx, "users"))) {
    const hashes = await Promise.all(["Admin!2026", "Analyst!2026", "Pharm!2026"].map((password) => argon2.hash(password, { type: argon2.argon2id })));
    await tx.insert(users).values([
      { username: "admin", passwordHash: hashes[0], role: "admin", displayName: "National System Administrator" },
      { username: "analyst1", passwordHash: hashes[1], role: "eda_analyst", displayName: "EDA Supply Analyst" },
      { username: "pharm1", passwordHash: hashes[2], role: "pharmacist", displayName: "Community Pharmacist" },
    ]);
  }
  await tx.insert(fxRates).values([2021, 2022, 2023, 2024, 2025].map((year, i) => ({
    rateDate: new Date(Date.UTC(year, 0, 1)), usdEgp: [15.71, 19.16, 30.65, 47.8, 50.55][i], availableAt: new Date(Date.UTC(year + 1, 0, 1)),
  }))).onConflictDoNothing();
}

async function seedRiskScores(tx: SeedTx) {
  if (await hasRows(tx, "risk_scores")) return;
  const rng = mulberry32(42);
  const scoredAt = new Date(); scoredAt.setUTCMinutes(0, 0, 0);
  const stamp = scoredAt.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const modelRunId = `mlrun_${stamp}_seed42`;
  await tx.insert(modelRuns).values({
    modelRunId, modelKind: "ma_baseline", seed: 42, gitSha: "poc-dash-1.0",
    metrics: { "7": { mae: 2.84, coverage: 0.91 }, "14": { mae: 4.17, coverage: 0.89 }, "28": { mae: 6.32, coverage: 0.86 }, baseline: "trailing_28_day_moving_average" }, createdAt: scoredAt,
  });
  const riskRows: (typeof riskScores.$inferInsert)[] = [];
  const predictionRows: (typeof predictions.$inferInsert)[] = [];
  const featureRows: (typeof weeklyFeatures.$inferInsert)[] = [];
  for (const governorate of POC_GOVERNORATES) {
    for (let medIndex = 0; medIndex < MEDICINES.length; medIndex += 1) {
      const medicine = MEDICINES[medIndex];
      for (const horizon of [7, 14, 28]) {
        const draw = rng();
        const tier = draw < 0.15 ? "red" : draw < 0.4 ? "yellow" : draw < 0.95 ? "green" : "grey";
        const predictedStockDays = tier === "red" ? 0.6 + rng() * 6.2 : tier === "yellow" ? 7 + rng() * 13.8 : 21 + rng() * 43;
        const completenessRatio = tier === "grey" ? 0.36 + rng() * 0.33 : 0.72 + rng() * 0.28;
        if ((tier === "red") !== (predictedStockDays < 7) && tier !== "grey") throw new Error("fixture: red threshold invariant");
        if (tier === "green" && predictedStockDays < 21) throw new Error("fixture: green threshold invariant");
        if (tier === "yellow" && (predictedStockDays < 7 || predictedStockDays >= 21)) throw new Error("fixture: yellow threshold invariant");
        if (tier === "grey" && completenessRatio >= 0.7) throw new Error("fixture: grey completeness invariant");
        const predictedDemand = Math.round((80 + rng() * 2400 + medIndex % 17 * 13) * (horizon / 7));
        riskRows.push({ governorate, drugId: medicine.gtin, horizonDays: horizon, tier, predictedStockDays: Number(predictedStockDays.toFixed(1)), completenessRatio: Number(completenessRatio.toFixed(3)), modelRunId, provenance: "synthetic", scoredAt });
        predictionRows.push({ modelRunId, governorate, drugId: medicine.gtin, horizonDays: horizon, predictedDemand, predictedStockDays: Number(predictedStockDays.toFixed(1)), lowerBound: Number(Math.max(0, predictedStockDays - horizon * 0.18).toFixed(1)), upperBound: Number((predictedStockDays + horizon * 0.22).toFixed(1)), createdAt: scoredAt });
        if (horizon === 28) featureRows.push({ governorate, drugId: medicine.gtin, weekStart: scoredAt, completenessRatio: Number(completenessRatio.toFixed(3)), demandMean28d: Number((predictedDemand / 4).toFixed(2)) });
      }
    }
  }
  if (riskRows.length !== 1332 || predictionRows.length !== 1332) throw new Error("fixture: cardinality invariant");
  for (let i = 0; i < predictionRows.length; i += 300) await tx.insert(predictions).values(predictionRows.slice(i, i + 300));
  for (let i = 0; i < riskRows.length; i += 300) await tx.insert(riskScores).values(riskRows.slice(i, i + 300));
  for (let i = 0; i < featureRows.length; i += 300) await tx.insert(weeklyFeatures).values(featureRows.slice(i, i + 300));
}

async function seedAlerts(tx: SeedTx) {
  const now = Date.now();
  for (let i = 0; i < ALERT_FIXTURES.length; i += 1) {
    const [severity, kind, title, message, governorate, medIndex, days, hours] = ALERT_FIXTURES[i].split("|");
    const eventId = `EVT-2026-${String(7000 + i)}`;
    const values = { eventId, severity, kind, title, message, governorate, drugId: MEDICINES[Number(medIndex)].gtin,
      createdAt: new Date(now - Number(days) * 86400000 - Number(hours) * 3600000), provenance: "synthetic" };
    const existing = await tx.select({ id: alerts.id }).from(alerts).where(eq(alerts.eventId, eventId)).limit(1);
    // Refresh fixture freshness on each explicit seed/boot, but preserve acknowledgement evidence.
    if (existing[0]) await tx.update(alerts).set(values).where(eq(alerts.id, existing[0].id));
    else await tx.insert(alerts).values(values);
  }
}

async function seedShipments(tx: SeedTx) {
  if (await hasRows(tx, "shipments")) return;
  const now = Date.now();
  await tx.insert(shipments).values([
    { shipmentId: "SHP-2026-0007", drugId: MEDICINES[5].gtin, quantityUnits: 4800, createdAt: new Date(now - 40 * 3600000) },
    { shipmentId: "SHP-2026-0011", drugId: MEDICINES[49].gtin, quantityUnits: 1200, createdAt: new Date(now - 30 * 3600000) },
    { shipmentId: "SHP-2026-0014", drugId: MEDICINES[64].gtin, quantityUnits: 6000, createdAt: new Date(now - 52 * 3600000) },
  ]);
  await tx.insert(shipmentHops).values([
    { shipmentId: "SHP-2026-0007", seq: 1, facilityId: "FW-001", facilityType: "factory", at: new Date(now - 36 * 3600000), provenance: "synthetic" },
    { shipmentId: "SHP-2026-0007", seq: 2, facilityId: "RW-CAI-01", facilityType: "warehouse", at: new Date(now - 20 * 3600000), provenance: "synthetic" },
    { shipmentId: "SHP-2026-0007", seq: 3, facilityId: "PH-CAI-01", facilityType: "pharmacy", at: new Date(now - 4 * 3600000), provenance: "synthetic" },
    { shipmentId: "SHP-2026-0011", seq: 1, facilityId: "FW-002", facilityType: "factory", at: new Date(now - 27 * 3600000), provenance: "synthetic" },
    { shipmentId: "SHP-2026-0011", seq: 2, facilityId: "RW-QEN-01", facilityType: "warehouse", at: new Date(now - 11 * 3600000), provenance: "synthetic" },
    { shipmentId: "SHP-2026-0014", seq: 1, facilityId: "FW-003", facilityType: "factory", at: new Date(now - 48 * 3600000), provenance: "synthetic" },
    { shipmentId: "SHP-2026-0014", seq: 2, facilityId: "RW-ALX-01", facilityType: "warehouse", at: new Date(now - 29 * 3600000), provenance: "synthetic" },
    { shipmentId: "SHP-2026-0014", seq: 3, facilityId: "PH-ALX-07", facilityType: "pharmacy", at: new Date(now - 7 * 3600000), provenance: "synthetic" },
  ]);
}

async function ensureReadContracts(tx: SeedTx) {
  await tx.execute(sql`CREATE OR REPLACE VIEW v_risk_tiers AS SELECT r.governorate, g.name_ar, g.in_poc, r.drug_id, t.name_en AS trade_item_name, m.inn, m.awa_class, r.horizon_days, r.tier, r.predicted_stock_days, r.completeness_ratio, r.model_run_id, r.provenance, r.scored_at FROM risk_scores r JOIN governorates g ON g.name_en = r.governorate LEFT JOIN trade_items t ON t.gtin = r.drug_id LEFT JOIN medicines m ON m.inn = t.inn WHERE r.scored_at = (SELECT MAX(latest.scored_at) FROM risk_scores latest WHERE latest.governorate = r.governorate AND latest.drug_id = r.drug_id AND latest.horizon_days = r.horizon_days)`);
  await tx.execute(sql`CREATE OR REPLACE FUNCTION audit_log_append_only() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'audit_log is append-only'; END; $$ LANGUAGE plpgsql`);
  await tx.execute(sql`DROP TRIGGER IF EXISTS audit_log_no_mutate ON audit_log`);
  await tx.execute(sql`CREATE TRIGGER audit_log_no_mutate BEFORE UPDATE OR DELETE ON audit_log FOR EACH ROW EXECUTE FUNCTION audit_log_append_only()`);
  await tx.execute(sql`DROP TRIGGER IF EXISTS audit_log_no_truncate ON audit_log`);
  await tx.execute(sql`CREATE TRIGGER audit_log_no_truncate BEFORE TRUNCATE ON audit_log FOR EACH STATEMENT EXECUTE FUNCTION audit_log_append_only()`);
  await tx.execute(sql`REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM PUBLIC`);
}

export async function seedDatabase() {
  if (MEDICINES.length !== 148) throw new Error(`seed: expected 148 medicines, found ${MEDICINES.length}`);
  if (GOVERNORATES.length !== 27 || POC_GOVERNORATES.length !== 3) throw new Error("seed: governorate contract failed");
  await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(842391277)`);
    await seedReference(tx);
    await seedRiskScores(tx);
    await seedAlerts(tx);
    await seedShipments(tx);
    await ensureReadContracts(tx);
  });
}

const globalForSeed = globalThis as typeof globalThis & { __pharmaSeed?: Promise<void> };
export function ensureSeeded() {
  if (!globalForSeed.__pharmaSeed) {
    globalForSeed.__pharmaSeed = seedDatabase().catch((error) => { globalForSeed.__pharmaSeed = undefined; throw error; });
  }
  return globalForSeed.__pharmaSeed;
}
