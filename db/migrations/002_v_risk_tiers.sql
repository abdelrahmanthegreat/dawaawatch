-- Shared Power BI / dashboard read contract. Tier thresholds are never recomputed here.
CREATE OR REPLACE VIEW v_risk_tiers AS
SELECT
  r.governorate,
  g.name_ar,
  g.in_poc,
  r.drug_id,
  t.name_en AS trade_item_name,
  m.inn,
  m.awa_class,
  r.horizon_days,
  r.tier,
  r.predicted_stock_days,
  r.completeness_ratio,
  r.model_run_id,
  r.provenance,
  r.scored_at
FROM risk_scores r
JOIN governorates g ON g.name_en = r.governorate
LEFT JOIN trade_items t ON t.gtin = r.drug_id
LEFT JOIN medicines m ON m.inn = t.inn
WHERE r.scored_at = (
  SELECT MAX(latest.scored_at) FROM risk_scores latest
  WHERE latest.governorate = r.governorate
    AND latest.drug_id = r.drug_id
    AND latest.horizon_days = r.horizon_days
);

CREATE OR REPLACE FUNCTION audit_log_append_only() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'audit_log is append-only';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_log_no_mutate ON audit_log;
CREATE TRIGGER audit_log_no_mutate
BEFORE UPDATE OR DELETE ON audit_log FOR EACH ROW
EXECUTE FUNCTION audit_log_append_only();

DROP TRIGGER IF EXISTS audit_log_no_truncate ON audit_log;
CREATE TRIGGER audit_log_no_truncate
BEFORE TRUNCATE ON audit_log FOR EACH STATEMENT
EXECUTE FUNCTION audit_log_append_only();

REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM PUBLIC;
