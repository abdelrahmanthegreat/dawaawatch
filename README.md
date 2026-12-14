# DawaaWatch — National Medicines Shortage Monitor

Academic PoC implementation of **GPP-POD-DASH-1.0**: Track G dashboard/reporting with the read-side serving store and API surface. The shipped runtime is Next.js App Router + React 19 + PostgreSQL/Drizzle; ECharts supplies both the choropleth and charts.

## Run

```bash
npm install
npx drizzle-kit push
make setup-reports
npx tsx scripts/gen_fixtures.ts
npm run dev
```

The runtime environment must contain a strong `JWT_SECRET` (at least 32 characters) and `PYTHON_BIN=.venv-reports/bin/python`; the supplied local PoC `.env` configures both and can be overridden by deployment secrets or `.env.local`. Authentication has no fallback secret: startup fails rather than accepting forged tokens when configuration is missing.

The health endpoint idempotently ensures the seed on a fresh database. Kafka, Spark, a simulator, and a trained ML model are not required. Scores come from a deterministic trailing-28-day moving-average baseline (`model_kind=ma_baseline`, `seed=42`).

### Demo RBAC accounts

| User | Password | Role | Reads | Ack | Reports |
|---|---|---|---|---|---|
| `analyst1` | `Analyst!2026` | `eda_analyst` | yes | yes | yes |
| `pharm1` | `Pharm!2026` | `pharmacist` | yes | 403 | 403 |
| `admin` | `Admin!2026` | `admin` | yes | yes | yes |

The app starts an analyst demo session for evaluation. Use the account control to switch roles or sign out. JWTs remain in memory, never localStorage. Filter and language preferences use guarded local storage reads/writes.

## Real Egypt boundaries

The map uses the official **geoBoundaries gbOpen Egypt ADM1** dataset (`EGY-ADM1-46179711`, representation year 2017), sourced from OpenStreetMap/Wambacher under **ODbL 1.0**. All 27 real Polygon/MultiPolygon features are vendored at `public/geo/egypt-adm1.geojson`; coordinates are not hand-drawn or generated. PoC markers use real governorate centroids to keep Cairo and Alexandria legible at national scale.

See `public/geo/ATTRIBUTION.md`. `make boundaries` reproducibly downloads and validates the source against all 27 ISO subdivision codes.

## Data and consistency contract

- 27 governorates, with Cairo, Alexandria and Qena in PoC; 24 out-of-scope areas are hatched.
- 95 facilities, 148 INN-keyed medicines, 148 GTIN-13 trade items, three RBAC users and five FX reference rows.
- 1,332 predictions and 1,332 risk scores: 3 PoC governorates × 148 items × 3 horizons.
- Deterministic tier mix approximately 55% green / 25% yellow / 15% red / 5% grey.
- 26 authored alerts and complete, partial, and multi-hop consignments.
- One shared latest-score predicate scopes map, registry, KPIs, trends, `v_risk_tiers`, and reports. Historical model runs cannot duplicate cells or contradict views.
- Seeding runs in one transaction protected by `pg_advisory_xact_lock`, including view/trigger DDL. Concurrent workers cannot double-insert fixtures.
- Re-seeding refreshes alert timestamps relative to that run while preserving acknowledgement fields. A long-lived server should run `npx tsx scripts/gen_fixtures.ts` on its normal fixture refresh schedule; it does not silently claim that old fixtures are live operational events.
- `audit_log` rejects UPDATE, DELETE, and TRUNCATE through database triggers. Acknowledgement and audit insertion share a transaction and are idempotent.

## Reports

```bash
make setup-reports
make report PERIOD=weekly
make report PERIOD=monthly
```

Each report command writes a real WeasyPrint PDF and matching CSV under `reports/out/`. Reports include KPIs, 444 latest 28-day risk rows, alerts, comparisons, Arabic names, methodology, provenance, and the simulator-validity statement. CSV timestamps are ISO-8601, and formula-prefixed cells are neutralized for spreadsheet safety.

WeasyPrint 70 requires Pango/HarfBuzz and Noto fonts. See `reports/README.md` for normal native packages and the unprivileged `.report-libs` fallback. Temporary PDFs are removed on success, renderer error, and timeout. Renderer failure returns an honest 503 with CSV still available; no fake PDF is emitted.

## Verification

```bash
make verify       # typegen, TypeScript, ESLint, Vitest, production build
make verify-api   # live API acceptance; defaults to 127.0.0.1:3000
make verify-browser # Chromium hydration, map, accessibility-row and overflow smoke test
```

Unit tests cover real geometry, 27/3/24 map scope, contrast, filters, trace rules, and RTL constraints. The API suite additionally covers historical model runs, concurrent fixture behavior through the fixture CLI, legacy-secret forgery rejection, fractional limits, alert freshness, append-only UPDATE/TRUNCATE enforcement, RBAC, 444-row CSV, and non-empty binary WeasyPrint PDF output.

## Contract and Power BI handoff

- `openapi.yaml` documents the actual **12 paths**: nine original dashboard paths plus `/api/health`, `/api/v1/catalog`, and `/api/v1/shipments`.
- `make types` regenerates `web/src/api/types.ts`; the login flow consumes these generated response types.
- `v_risk_tiers` exposes the same latest rows as the application.
- Power BI should read `v_risk_tiers` or report CSV. **Do not recompute tiers in DAX.** Request another column in the view for a different cut.
- No `job_runs` table is invented here; ownership remains a Track D documentation gap.
