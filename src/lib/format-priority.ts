import type { PriorityLevel } from "@/lib/scoring";

const NAMES: Record<PriorityLevel, string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };
export const levelName = (l: PriorityLevel) => NAMES[l];
