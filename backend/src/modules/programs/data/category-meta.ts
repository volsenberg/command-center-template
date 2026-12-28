import type {
  PriorityPillar,
  ProgramCategory,
  ProgramStatus,
} from "../types";

export const PRIORITY_PILLAR_KEYS: PriorityPillar[] = [
  "public_services",
  "infrastructure",
  "economic_stability",
  "social_protection",
];

export type HeatmapRamp = readonly [string, string, string, string, string];

export const DEFAULT_HEATMAP_RAMP: HeatmapRamp = [
  "#99f6e4",
  "#2dd4bf",
  "#14b8a6",
  "#0f766e",
  "#134e4a",
];

export const PROGRAM_CATEGORY_META: Record<
  ProgramCategory,
  {
    label: string;
    shortLabel: string;
    badgeHex: string;
    heatmapRamp: HeatmapRamp;
    softCardClass: string;
    softBadgeClass: string;
    isSupporting?: boolean;
  }
> = {
  public_services: {
    label: "Public Services",
    shortLabel: "Public Services",
    badgeHex: "#2dd4bf",
    heatmapRamp: ["#99f6e4", "#2dd4bf", "#14b8a6", "#0f766e", "#134e4a"],
    softCardClass:
      "bg-teal-50 border-teal-200 hover:bg-teal-100/90 dark:bg-teal-950 dark:border-teal-800/70 dark:hover:bg-teal-900",
    softBadgeClass:
      "bg-teal-200/75 text-teal-800 border-teal-300/80 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800/60",
  },
  infrastructure: {
    label: "Infrastructure & Productivity",
    shortLabel: "Infrastructure",
    badgeHex: "#22d3ee",
    heatmapRamp: ["#a5f3fc", "#22d3ee", "#06b6d4", "#0e7490", "#164e63"],
    softCardClass:
      "bg-cyan-50 border-cyan-200 hover:bg-cyan-100/90 dark:bg-cyan-950 dark:border-cyan-800/70 dark:hover:bg-cyan-900",
    softBadgeClass:
      "bg-cyan-200/75 text-cyan-800 border-cyan-300/80 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800/60",
  },
  economic_stability: {
    label: "Economic Stability & Supply",
    shortLabel: "Stability & Supply",
    badgeHex: "#a3e635",
    heatmapRamp: ["#d9f99d", "#a3e635", "#84cc16", "#4d7c0f", "#365314"],
    softCardClass:
      "bg-lime-50 border-lime-200 hover:bg-lime-100/90 dark:bg-lime-950 dark:border-lime-800/70 dark:hover:bg-lime-900",
    softBadgeClass:
      "bg-lime-200/75 text-lime-800 border-lime-300/80 dark:bg-lime-950/60 dark:text-lime-300 dark:border-lime-800/60",
  },
  social_protection: {
    label: "Social Protection & Welfare",
    shortLabel: "Social Protection",
    badgeHex: "#818cf8",
    heatmapRamp: ["#c7d2fe", "#818cf8", "#6366f1", "#4338ca", "#312e81"],
    softCardClass:
      "bg-indigo-50 border-indigo-200 hover:bg-indigo-100/90 dark:bg-indigo-950 dark:border-indigo-800/70 dark:hover:bg-indigo-900",
    softBadgeClass:
      "bg-indigo-200/75 text-indigo-800 border-indigo-300/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60",
  },
  supporting: {
    label: "Supporting Initiatives",
    shortLabel: "Supporting",
    badgeHex: "#94a3b8",
    heatmapRamp: ["#cbd5e1", "#94a3b8", "#64748b", "#334155", "#0f172a"],
    softCardClass:
      "bg-slate-100 border-slate-200 hover:bg-slate-200/90 dark:bg-slate-900 dark:border-slate-700/80 dark:hover:bg-slate-800",
    softBadgeClass:
      "bg-slate-200/80 text-slate-700 border-slate-300/80 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700/60",
    isSupporting: true,
  },
};

export function getCategoryHeatmapRamp(
  category: ProgramCategory | null | undefined,
): HeatmapRamp {
  return category
    ? PROGRAM_CATEGORY_META[category].heatmapRamp
    : DEFAULT_HEATMAP_RAMP;
}

export const PROGRAM_STATUS_META: Record<
  ProgramStatus,
  {
    label: string;
    chipColor: "success" | "warning" | "danger";
    dotHex: string;
  }
> = {
  on_track: {
    label: "On Track",
    chipColor: "success",
    dotHex: "#10b981",
  },
  at_risk: {
    label: "Attention",
    chipColor: "warning",
    dotHex: "#f59e0b",
  },
  delayed: {
    label: "Delayed",
    chipColor: "danger",
    dotHex: "#ef4444",
  },
};

export function normalizeCategory(
  raw: string | null | undefined,
  isSupporting?: boolean,
): ProgramCategory {
  if (isSupporting) return "supporting";
  const value = (raw ?? "").trim().toLowerCase();
  if (
    value === "public_services" ||
    value === "infrastructure" ||
    value === "economic_stability" ||
    value === "social_protection" ||
    value === "supporting"
  ) {
    return value;
  }
  return "supporting";
}

/**
 * Execution status thresholds:
 * - >= 85% : On Track
 * - 65 - 84.9% : Attention
 * - < 65% : Delayed
 */
export function getStatusFromActualPct(actualPct: number): ProgramStatus {
  if (actualPct >= 85) return "on_track";
  if (actualPct >= 65) return "at_risk";
  return "delayed";
}

export function formatCurrencyCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1e9) {
    return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  }
  if (abs >= 1e6) {
    return `${sign}$${(abs / 1e6).toFixed(1)}M`;
  }
  if (abs >= 1e3) {
    return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  }
  return `${sign}$${Math.round(abs).toLocaleString("en-US")}`;
}

export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;
