#!/usr/bin/env python3
"""WeasyPrint report renderer. Receives the serving-store read model as JSON on stdin."""
import argparse
import html
import json
import sys
from weasyprint import HTML

parser = argparse.ArgumentParser()
parser.add_argument("--period", choices=["weekly", "monthly"], required=True)
parser.add_argument("--output", required=True)
args = parser.parse_args()
data = json.load(sys.stdin)

def e(value):
    return html.escape(str(value if value is not None else "—"))

def pct(value):
    return f"{float(value) * 100:.1f}%"

k = data["kpis"]
rows = data["rows"]
alerts = data["alerts"]
comparison = k["comparison"]
row_html = "".join(
    f"<tr class='tier-{e(r['tier'])}'><td>{e(r['governorate'])}<span class='ar'>{e(r['name_ar'])}</span></td>"
    f"<td><b>{e(r['trade_item_name'])}</b><span>{e(r['inn'])} · {e(r['manufacturer'])}</span></td>"
    f"<td class='mono'>{e(r['drug_id'])}</td><td>{e(r['awa_class'])}</td>"
    f"<td><span class='badge {e(r['tier'])}'>{e(r['tier']).upper()}</span></td>"
    f"<td>{float(r['predicted_stock_days']):.1f} d</td><td>{float(r['completeness_ratio']) * 100:.0f}%</td>"
    f"<td class='small'>{e(r['provenance']).upper()}</td></tr>" for r in rows
)
alert_html = "".join(
    f"<li><span class='severity {e(a['severity'])}'>{e(a['severity']).upper()}</span><div><b>{e(a['title'])}</b>"
    f"<p>{e(a['message'])}</p><small>{e(a['governorate'])} · {e(a['kind'])} · {e(a['created_at'])}</small></div></li>"
    for a in alerts
)
comparison_html = "".join(
    f"<tr><td>{e(r['governorate'])}<span class='ar'>{e(r['name_ar'])}</span></td><td>{pct(r['availability_rate'])}</td>"
    f"<td>{r['n_red']}</td><td>{r['n_yellow']}</td><td>{r['n_grey']}</td><td>{r['total_cells']}</td></tr>"
    for r in comparison
)

document = f"""<!doctype html><html lang='en'><head><meta charset='utf-8'><style>
@page {{ size: A4 landscape; margin: 14mm 13mm 16mm; @bottom-left {{ content: 'GPP · SIMULATED DATA · Academic PoC'; font: 8pt sans-serif; color: #526474; }} @bottom-right {{ content: 'Page ' counter(page) ' of ' counter(pages); font: 8pt sans-serif; color: #526474; }} }}
* {{ box-sizing: border-box; }} body {{ font-family: 'Noto Sans', 'Noto Sans Arabic', 'DejaVu Sans', sans-serif; color: #172b3a; font-size: 9pt; line-height: 1.45; }}
h1 {{ font-size: 25pt; line-height: 1.1; margin: 5px 0 8px; color: #0b2638; letter-spacing: -.5px; }} h2 {{ font-size: 14pt; margin: 22px 0 8px; color: #0b2638; border-bottom: 2px solid #14a38b; padding-bottom: 5px; }}
p {{ margin: 5px 0; }} .eyebrow {{ color: #0c796d; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; font-size: 8pt; }}
.simulated {{ display: inline-block; background: #fff0c2; color: #664b00; border: 1px solid #c68a13; padding: 4px 8px; font-size: 8pt; font-weight: 700; text-transform: uppercase; }}
.meta {{ color: #526474; margin-bottom: 15px; }} .kpis {{ display: flex; gap: 8px; margin: 15px 0; }} .kpi {{ flex: 1; padding: 10px; border: 1px solid #cdd9df; border-radius: 6px; background: #f4f8fa; }} .kpi b {{ display: block; font-size: 19pt; color: #0b2638; }} .kpi span {{ font-size: 8pt; color: #526474; }}
table {{ border-collapse: collapse; width: 100%; font-size: 7.5pt; }} th {{ text-align: left; background: #0b2638; color: white; padding: 5px; font-size: 7pt; text-transform: uppercase; letter-spacing: .3px; }} td {{ padding: 4px 5px; border-bottom: 1px solid #dce5e9; vertical-align: top; }} td span {{ display: block; color: #5b6c77; font-size: 6.8pt; }} td .ar {{ font-family: 'Noto Sans Arabic', 'DejaVu Sans', sans-serif; direction: rtl; text-align: left; }}
tr {{ page-break-inside: avoid; }} thead {{ display: table-header-group; }} .tier-red {{ background: #fff2f1; }} .tier-yellow {{ background: #fff9eb; }} .tier-grey {{ background: #f1f4f6; }}
.badge, .severity {{ display: inline-block; padding: 2px 5px; border-radius: 3px; font-size: 6.5pt; font-weight: 700; }} .red {{ background: #c5221f; color: white; }} .yellow {{ background: #ea8600; color: #1e293b; }} .green {{ background: #137333; color: white; }} .grey {{ background: #94a3b8; color: #1e293b; }}
ul {{ list-style: none; padding: 0; }} li {{ display: flex; gap: 9px; border-bottom: 1px solid #dce5e9; padding: 7px 0; page-break-inside: avoid; }} li p {{ color: #3e5360; }} .critical {{ background: #c5221f; color: white; }} .warning {{ background: #ea8600; color: #1e293b; }} .info {{ background: #dce8ed; color: #172b3a; }}
.method {{ background: #eef6f5; border-left: 4px solid #14a38b; padding: 12px; margin-top: 16px; }} .mono {{ font-family: monospace; }} .small {{ font-size: 6.5pt; }} .page-break {{ page-break-before: always; }}
</style></head><body>
<div class='eyebrow'>National Unified Pharmaceutical Supply Chain · {e(data['period'])} report</div>
<h1>Medicine resilience briefing<br><span lang='ar' dir='rtl'>تقرير مرونة الإمداد الدوائي الوطني</span></h1>
<span class='simulated'>SIMULATED DATA · بيانات محاكاة</span>
<p class='meta'>Period {e(data['period_label'])} · Generated {e(data['generated_at'])} · Model run {e(rows[0]['model_run_id'] if rows else 'none')} · {len(rows)} risk rows</p>
<div class='kpis'><div class='kpi'><b>{pct(k['availability_rate'])}</b><span>Essential-medicine availability</span></div><div class='kpi'><b>{k['n_at_risk']}</b><span>At-risk PoC governorates</span></div><div class='kpi'><b>{k['n_governorates_reported']}</b><span>Governorates reported</span></div><div class='kpi'><b>{k['active_alerts']}</b><span>Alerts in period</span></div><div class='kpi'><b>{k['monitored_medicines']}</b><span>Trade items monitored</span></div></div>
<div class='method'><b>Methodology & provenance.</b> Scores come from the PostgreSQL denormalized <i>risk_scores</i> read model, using the trailing 28-day moving-average baseline. Tiers are read from <i>risk_scores.tier</i>: green ≥ 21 days, yellow 7–20 days, red &lt; 7 days; grey denotes feature completeness below 70%, not low stock. No lake joins occur at request time. Thresholds are tunable PoC defaults, not validated clinical thresholds.<br><b>Metrics measure recovery of the simulator's dynamics, not validated real-world shortage prediction.</b></div>
<h2>Governorate comparison · مقارنة المحافظات</h2><table><thead><tr><th>Governorate</th><th>Availability</th><th>Red cells</th><th>Yellow cells</th><th>Grey cells</th><th>Total cells</th></tr></thead><tbody>{comparison_html}</tbody></table>
<h2>Alert register · سجل التنبيهات</h2><ul>{alert_html}</ul>
<h2 class='page-break'>Risk rollup · سجل مخاطر الأدوية <small>({len(rows)} rows, 28-day horizon)</small></h2>
<table><thead><tr><th>Governorate</th><th>Trade item / INN</th><th>GTIN-13</th><th>AWaRe</th><th>Tier</th><th>Cover</th><th>Completeness</th><th>Provenance</th></tr></thead><tbody>{row_html}</tbody></table>
</body></html>"""
HTML(string=document, base_url=".").write_pdf(args.output)
print(f"reports: {args.period} {len(rows)} risk rows, {len(alerts)} alerts -> {args.output}")
