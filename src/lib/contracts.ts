export const TIERS = ["green", "yellow", "red", "grey"] as const;
export type Tier = (typeof TIERS)[number];
export type Severity = "info" | "warning" | "critical";
export type Role = "pharmacist" | "eda_analyst" | "admin";

export type Filters = {
  governorate: string;
  drugClass: string;
  gtin: string;
  manufacturer: string;
  horizon: number;
  windowDays: number;
};

export const DEFAULT_FILTERS: Filters = {
  governorate: "",
  drugClass: "",
  gtin: "",
  manufacturer: "",
  horizon: 28,
  windowDays: 7,
};

export type Session = {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
  role: Role;
  username: string;
};

export type MapRiskRow = {
  governorate: string;
  name_ar: string;
  pcode: string;
  tier: Tier;
  in_poc: boolean;
  predicted_stock_days: number | null;
  drug_id: string | null;
  trade_item_name: string | null;
  completeness_ratio: number | null;
  scored_at: string | null;
  model_run_id: string | null;
};

export type RiskScore = {
  drug_id: string;
  trade_item_name: string;
  inn: string;
  strength: string;
  dosage_form: string;
  awa_class: string;
  essential_class: string;
  manufacturer: string;
  tier: Tier;
  predicted_stock_days: number;
  completeness_ratio: number;
  scored_at: string;
  provenance: "synthetic" | "real";
};

export type RiskResponse = {
  governorate: string;
  name_ar: string;
  in_poc: boolean;
  horizon_days: number;
  scores: RiskScore[];
};

export type ComparisonRow = {
  governorate: string;
  name_ar: string;
  in_poc: boolean;
  availability_rate: number;
  n_red: number;
  n_yellow: number;
  n_green: number;
  n_grey: number;
  total_cells: number;
  worst_tier: Tier;
};

export type Kpis = {
  availability_rate: number;
  n_at_risk: number;
  n_governorates_reported: number;
  n_in_poc: number;
  window_days: number;
  total_cells: number;
  available_cells: number;
  active_alerts: number;
  monitored_medicines: number;
  comparison: ComparisonRow[];
  horizon_trend: { horizon_days: number; availability_rate: number; n_red: number }[];
};

export type Alert = {
  id: number;
  event_id: string | null;
  severity: Severity;
  kind: "anomaly" | "shortage_risk" | "delay_burst";
  title: string;
  message: string;
  governorate: string;
  drug_id: string | null;
  trade_item_name: string | null;
  inn: string | null;
  awa_class: string | null;
  created_at: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  provenance: "synthetic" | "real";
};

export type TraceHop = {
  seq: number;
  facility_id: string;
  facility_name: string;
  facility_type: "factory" | "warehouse" | "pharmacy";
  governorate: string;
  at: string;
  provenance: "synthetic" | "real";
};

export type TraceResponse = {
  shipment_id: string;
  drug_id: string;
  trade_item_name: string;
  quantity_units: number;
  hops: TraceHop[];
  chain_complete: boolean;
};

export type Catalog = {
  trade_items: {
    gtin: string;
    name: string;
    inn: string;
    strength: string;
    dosage_form: string;
    awa_class: string;
    essential_class: string;
    manufacturer: string;
  }[];
  manufacturers: string[];
  classes: string[];
  essential_classes: string[];
  model_run: {
    model_run_id: string;
    model_kind: string;
    seed: number;
    scored_at: string;
    git_sha: string;
  } | null;
};

export function filterQuery(filters: Filters, includeGovernorate = true) {
  const params = new URLSearchParams({
    horizon: String(filters.horizon),
    window_days: String(filters.windowDays),
  });
  if (includeGovernorate && filters.governorate) params.set("governorate", filters.governorate);
  if (filters.drugClass) params.set("drug_class", filters.drugClass);
  if (filters.gtin) params.set("gtin", filters.gtin);
  if (filters.manufacturer) params.set("manufacturer", filters.manufacturer);
  return params.toString();
}
