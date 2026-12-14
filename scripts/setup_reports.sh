#!/usr/bin/env bash
set -euo pipefail

bash scripts/setup_report_libs.sh

if [[ ! -x .venv-reports/bin/python ]]; then
  if ! python3 -m venv .venv-reports 2>/dev/null; then
    python3 -m pip install --user --break-system-packages virtualenv
    python3 -m virtualenv --clear .venv-reports
  fi
fi
.venv-reports/bin/python -m pip install --upgrade pip
.venv-reports/bin/python -m pip install -r reports/requirements.txt
LD_LIBRARY_PATH="$PWD/.report-libs/usr/lib/x86_64-linux-gnu:${LD_LIBRARY_PATH:-}" \
FONTCONFIG_FILE="$PWD/reports/fonts.conf" FONTCONFIG_PATH="$PWD/reports" \
.venv-reports/bin/python -c "import weasyprint; print('WeasyPrint', weasyprint.__version__, 'ready')"
printf 'Set PYTHON_BIN=.venv-reports/bin/python in the runtime environment (already configured in .env).\n'
printf 'Pango/HarfBuzz and Noto fonts are also required; see reports/README.md.\n'
