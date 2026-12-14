PERIOD ?= weekly

.PHONY: migrate seed fixtures report verify verify-api verify-browser types setup-reports boundaries

setup-reports:
	bash scripts/setup_reports.sh

boundaries:
	node scripts/fetch_boundaries.mjs
migrate:
	npx drizzle-kit push

seed fixtures:
	npx tsx scripts/gen_fixtures.ts

report:
	npx tsx scripts/report.ts $(PERIOD)

types:
	npx openapi-typescript openapi.yaml -o web/src/api/types.ts

verify:
	npx next typegen
	npm exec tsc -- --noEmit --pretty false
	npx eslint .
	npx vitest run
	npm run build

verify-api:
	npx tsx scripts/verify_api.ts

verify-browser:
	node scripts/verify_browser.mjs
