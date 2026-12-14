# PDF renderer setup

Run `make setup-reports`, then keep `PYTHON_BIN=.venv-reports/bin/python` in `.env.local`.

WeasyPrint 70 also needs native Pango/HarfBuzz libraries and Arabic-capable fonts. On Debian/Ubuntu these are normally installed with `libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0 fonts-noto-core`.

For an unprivileged minimal host, `scripts/setup_report_libs.sh` downloads and unpacks the required shared libraries and Noto fonts into `.report-libs` without root, and `reports/fonts.conf` points Fontconfig at them. `src/server/reports.ts` scopes those paths to the report child process only. If those local assets are absent, install the native packages above.

Verify with `npx tsx scripts/report.ts weekly`. A PDF response is never simulated: renderer failures return 503 and the UI offers CSV instead.
