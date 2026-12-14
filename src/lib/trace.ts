import type { TraceHop } from "@/lib/contracts";

export function isChainComplete(hops: Pick<TraceHop, "facility_type" | "at">[]) {
  const strictlyIncreasing = hops.every((hop, index) => index === 0 || new Date(hop.at).getTime() > new Date(hops[index - 1].at).getTime());
  return hops.length === 3 && strictlyIncreasing && hops.map((hop) => hop.facility_type).join(",") === "factory,warehouse,pharmacy";
}
