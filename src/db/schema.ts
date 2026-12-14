import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const governorates = pgTable("governorates", {
  nameEn: text("name_en").primaryKey(),
  nameAr: text("name_ar").notNull(),
  pcode: text("pcode").notNull().unique(),
  inPoc: boolean("in_poc").notNull().default(false),
  centroidLat: real("centroid_lat").notNull(),
  centroidLon: real("centroid_lon").notNull(),
});

export const facilities = pgTable("facilities", {
  facilityId: text("facility_id").primaryKey(),
  name: text("name").notNull(),
  facilityType: text("facility_type").notNull(),
  governorate: text("governorate").notNull().references(() => governorates.nameEn),
});

export const medicines = pgTable("medicines", {
  inn: text("inn").primaryKey(),
  nameEn: text("name_en").notNull(),
  awaClass: text("awa_class").notNull(),
  essentialClass: text("essential_class").notNull(),
  isEssential: boolean("is_essential").notNull().default(true),
});

export const tradeItems = pgTable("trade_items", {
  gtin: text("gtin").primaryKey(),
  inn: text("inn").notNull().references(() => medicines.inn),
  nameEn: text("name_en").notNull(),
  strength: text("strength").notNull(),
  dosageForm: text("dosage_form").notNull(),
  manufacturer: text("manufacturer").notNull(),
});

export const modelRuns = pgTable("model_runs", {
  modelRunId: text("model_run_id").primaryKey(),
  modelKind: text("model_kind").notNull(),
  seed: integer("seed").notNull(),
  gitSha: text("git_sha").notNull(),
  metrics: jsonb("metrics").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const predictions = pgTable(
  "predictions",
  {
    modelRunId: text("model_run_id").notNull().references(() => modelRuns.modelRunId),
    governorate: text("governorate").notNull().references(() => governorates.nameEn),
    drugId: text("drug_id").notNull().references(() => tradeItems.gtin),
    horizonDays: integer("horizon_days").notNull(),
    predictedDemand: real("predicted_demand").notNull(),
    predictedStockDays: real("predicted_stock_days").notNull(),
    lowerBound: real("lower_bound").notNull(),
    upperBound: real("upper_bound").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.modelRunId, table.governorate, table.drugId, table.horizonDays] }),
  ],
);

export const riskScores = pgTable(
  "risk_scores",
  {
    governorate: text("governorate").notNull().references(() => governorates.nameEn),
    drugId: text("drug_id").notNull().references(() => tradeItems.gtin),
    horizonDays: integer("horizon_days").notNull(),
    tier: text("tier").notNull(),
    predictedStockDays: real("predicted_stock_days").notNull(),
    completenessRatio: real("completeness_ratio").notNull(),
    modelRunId: text("model_run_id").notNull().references(() => modelRuns.modelRunId),
    provenance: text("provenance").notNull().default("synthetic"),
    scoredAt: timestamp("scored_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.governorate, table.drugId, table.horizonDays, table.scoredAt] }),
    check("risk_scores_tier_check", sql`${table.tier} in ('green','yellow','red','grey')`),
    check("risk_scores_provenance_check", sql`${table.provenance} in ('synthetic','real')`),
    index("ix_risk_scores_read").on(table.governorate, table.horizonDays, table.scoredAt),
  ],
);

export const users = pgTable("users", {
  username: text("username").primaryKey(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull(),
  displayName: text("display_name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const alerts = pgTable(
  "alerts",
  {
    id: serial("id").primaryKey(),
    eventId: text("event_id"),
    severity: text("severity").notNull(),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    governorate: text("governorate").notNull().references(() => governorates.nameEn),
    drugId: text("drug_id").references(() => tradeItems.gtin),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    acknowledgedBy: text("acknowledged_by"),
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
    provenance: text("provenance").notNull().default("synthetic"),
  },
  (table) => [
    uniqueIndex("ux_alerts_event").on(table.eventId, table.kind).where(sql`${table.eventId} is not null`),
    index("ix_alerts_feed").on(table.createdAt, table.severity),
  ],
);

export const auditLog = pgTable("audit_log", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  action: text("action").notNull(),
  target: text("target").notNull(),
  detail: jsonb("detail"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shipments = pgTable("shipments", {
  shipmentId: text("shipment_id").primaryKey(),
  drugId: text("drug_id").notNull().references(() => tradeItems.gtin),
  quantityUnits: integer("quantity_units").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});

export const shipmentHops = pgTable(
  "shipment_hops",
  {
    shipmentId: text("shipment_id").notNull().references(() => shipments.shipmentId),
    seq: integer("seq").notNull(),
    facilityId: text("facility_id").notNull().references(() => facilities.facilityId),
    facilityType: text("facility_type").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull(),
    provenance: text("provenance").notNull().default("synthetic"),
  },
  (table) => [primaryKey({ columns: [table.shipmentId, table.seq] })],
);

export const fxRates = pgTable("fx_rates", {
  rateDate: timestamp("rate_date", { withTimezone: true }).primaryKey(),
  usdEgp: real("usd_egp").notNull(),
  availableAt: timestamp("available_at", { withTimezone: true }).notNull(),
});

export const weeklyFeatures = pgTable(
  "weekly_features",
  {
    governorate: text("governorate").notNull(),
    drugId: text("drug_id").notNull(),
    weekStart: timestamp("week_start", { withTimezone: true }).notNull(),
    completenessRatio: real("completeness_ratio").notNull(),
    demandMean28d: real("demand_mean_28d").notNull(),
  },
  (table) => [primaryKey({ columns: [table.governorate, table.drugId, table.weekStart] })],
);
