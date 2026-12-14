#!/usr/bin/env bash
set -euo pipefail
shopt -s nullglob

if [[ -f .report-libs/usr/lib/x86_64-linux-gnu/libpango-1.0.so.0 && -f .report-libs/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf ]]; then
  echo "Local Pango/HarfBuzz and Noto assets already present"
  exit 0
fi
if ! command -v apt-get >/dev/null || ! command -v dpkg-deb >/dev/null; then
  echo "Install libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0 fonts-noto-core with your system package manager" >&2
  exit 1
fi
CACHE=/tmp/gpp-report-apt
mkdir -p "$CACHE/lists/partial" "$CACHE/cache/archives/partial" .report-libs
APT_OPTS=(-o "Dir::State::lists=$CACHE/lists" -o "Dir::Cache=$CACHE/cache" -o Debug::NoLocking=1)
apt-get "${APT_OPTS[@]}" update
apt-get -y "${APT_OPTS[@]}" -o APT::Get::Download-Only=true install \
  libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0 fonts-noto-core
for package in "$CACHE"/cache/archives/*.deb; do dpkg-deb -x "$package" .report-libs; done
echo "Unprivileged Pango/HarfBuzz and Noto assets installed under .report-libs"
