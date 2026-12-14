"use client";

import type { EChartsOption } from "echarts";
import { useEffect, useRef } from "react";
import { echarts } from "@/lib/echarts";
import type { Kpis } from "@/lib/contracts";

function useChart(option: EChartsOption, deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = echarts.init(ref.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    chart.setOption({ animation: !reduced, ...option });
    const observer = new ResizeObserver(() => chart.resize()); observer.observe(ref.current);
    return () => { observer.disconnect(); chart.dispose(); };
    // The option is reconstructed only when the source response changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

export function HorizonChart({ kpis }: { kpis: Kpis }) {
  const option: EChartsOption = {
    grid: { left: 42, right: 18, top: 30, bottom: 28 },
    tooltip: { trigger: "axis", valueFormatter: (value) => `${Number(value).toFixed(1)}%` },
    xAxis: { type: "category", data: kpis.horizon_trend.map((d) => `${d.horizon_days} days`), axisLine: { lineStyle: { color: "#b8c9cd" } }, axisLabel: { color: "#536b72" } },
    yAxis: { type: "value", min: 0, max: 100, axisLabel: { formatter: "{value}%", color: "#536b72" }, splitLine: { lineStyle: { color: "#e4ecee" } } },
    series: [{ type: "line", data: kpis.horizon_trend.map((d) => Number((d.availability_rate * 100).toFixed(1))), smooth: 0.25, symbol: "circle", symbolSize: 10,
      lineStyle: { color: "#0b8d7b", width: 3 }, itemStyle: { color: "#0b8d7b", borderColor: "#fff", borderWidth: 3 },
      areaStyle: { color: "rgba(11,141,123,.14)" },
      markLine: { silent: true, symbol: "none", lineStyle: { color: "#9a5200", type: "dashed" }, label: { formatter: "80% planning reference", color: "#8a5200" }, data: [{ yAxis: 80 }] } }],
  };
  return <div ref={useChart(option, [kpis])} className="horizon-chart" role="img" aria-label={`Availability across prediction horizons: ${kpis.horizon_trend.map((d) => `${d.horizon_days} days ${(d.availability_rate * 100).toFixed(1)} percent`).join(", ")}`} />;
}

export function ComparisonChart({ kpis }: { kpis: Kpis }) {
  const rows = kpis.comparison;
  const option: EChartsOption = {
    grid: { left: 84, right: 20, top: 26, bottom: 24 },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    legend: { top: 0, right: 0, textStyle: { color: "#536b72", fontSize: 11 }, itemWidth: 10, itemHeight: 7 },
    xAxis: { type: "value", splitLine: { lineStyle: { color: "#e4ecee" } }, axisLabel: { color: "#536b72" } },
    yAxis: { type: "category", data: rows.map((r) => r.governorate), axisLabel: { color: "#263f47", fontWeight: 600 }, axisLine: { show: false }, axisTick: { show: false } },
    series: [
      { name: "Green", type: "bar", stack: "cells", data: rows.map((r) => r.n_green), itemStyle: { color: "#137333" }, barMaxWidth: 28 },
      { name: "Yellow", type: "bar", stack: "cells", data: rows.map((r) => r.n_yellow), itemStyle: { color: "#ea8600" } },
      { name: "Red", type: "bar", stack: "cells", data: rows.map((r) => r.n_red), itemStyle: { color: "#c5221f" } },
      { name: "Grey", type: "bar", stack: "cells", data: rows.map((r) => r.n_grey), itemStyle: { color: "#94a3b8", borderRadius: [0, 3, 3, 0] } },
    ],
  };
  return <div ref={useChart(option, [kpis])} className="comparison-chart" role="img" aria-label="Tier cell counts by governorate" />;
}
