import type { MapRiskRow } from "@/lib/contracts";

export const MAP_TIER_COLORS = { green: "#20a875", yellow: "#f0a329", red: "#e05252", grey: "#718494" } as const;
export function getMapVisual(row: MapRiskRow, selected: string) {
  return {
    areaColor: row.in_poc ? MAP_TIER_COLORS[row.tier] : "#637783",
    borderColor: row.governorate === selected ? "#ffffff" : row.in_poc ? "#c5dad7" : "#a9bdc4",
    borderWidth: row.governorate === selected ? 2.5 : row.in_poc ? 0.8 : 1.2,
    decal: row.in_poc ? undefined : { symbol: "rect", symbolSize: 0.9, dashArrayX: [1, 0], dashArrayY: [2, 5], rotation: Math.PI / 4, color: "rgba(224,238,238,.35)" },
  };
}
