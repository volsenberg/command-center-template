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
  "#bfdbfe",
  "#60a5fa",
  "#3b82f6",
  "#1d4ed8",
  "#1e3a8a",
];

export const PROGRAM_CATEGORY_META: Record<
  ProgramCategory,
  {
    label: string;
    shortLabel: string;
    badgeHex: string;
    heatmapRamp: HeatmapRamp;
    softCardClass: string;
    cardGradientClass: string;
    cardBorderClass: string;
    activeCardGradientClass: string;
    softBadgeClass: string;
    isSupporting?: boolean;
  }
> = {
  public_services: {
    label: "Public Services",
    shortLabel: "Public Services",
    badgeHex: "#fbbf24",
    heatmapRamp: ["#fde68a", "#fbbf24", "#f59e0b", "#b45309", "#78350f"],
    softCardClass:
      "bg-amber-50 border-amber-200 hover:bg-amber-100/90 dark:bg-amber-950 dark:border-amber-800/70 dark:hover:bg-amber-900",
    cardGradientClass:
      "bg-gradient-to-tl from-amber-200/55 via-white/95 to-white hover:from-amber-200/75 dark:from-amber-950/60 dark:via-zinc-900/95 dark:to-zinc-900 dark:hover:from-amber-950/80",
    cardBorderClass:
      "border-amber-300/85 hover:border-amber-400 dark:border-amber-700/65 dark:hover:border-amber-500/85",
    activeCardGradientClass:
      "bg-gradient-to-tl from-white/95 via-amber-100/95 to-amber-300/85 border-amber-400/90 ring-2 ring-amber-400/30 shadow-sm dark:from-zinc-900/95 dark:via-amber-950/90 dark:to-amber-800/80 dark:border-amber-500/80 dark:ring-amber-500/25",
    softBadgeClass:
      "bg-amber-200/75 text-amber-800 border-amber-300/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60",
  },
  infrastructure: {
    label: "Infrastructure & Productivity",
    shortLabel: "Infrastructure",
    badgeHex: "#38bdf8",
    heatmapRamp: ["#bae6fd", "#38bdf8", "#0ea5e9", "#0369a1", "#0c4a6e"],
    softCardClass:
      "bg-sky-50 border-sky-200 hover:bg-sky-100/90 dark:bg-sky-950 dark:border-sky-800/70 dark:hover:bg-sky-900",
    cardGradientClass:
      "bg-gradient-to-tl from-sky-200/55 via-white/95 to-white hover:from-sky-200/75 dark:from-sky-950/60 dark:via-zinc-900/95 dark:to-zinc-900 dark:hover:from-sky-950/80",
    cardBorderClass:
      "border-sky-300/85 hover:border-sky-400 dark:border-sky-700/65 dark:hover:border-sky-500/85",
    activeCardGradientClass:
      "bg-gradient-to-tl from-white/95 via-sky-100/95 to-sky-300/85 border-sky-400/90 ring-2 ring-sky-400/30 shadow-sm dark:from-zinc-900/95 dark:via-sky-950/90 dark:to-sky-800/80 dark:border-sky-500/80 dark:ring-sky-500/25",
    softBadgeClass:
      "bg-sky-200/75 text-sky-800 border-sky-300/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60",
  },
  economic_stability: {
    label: "Economic Stability & Supply",
    shortLabel: "Stability & Supply",
    badgeHex: "#a3e635",
    heatmapRamp: ["#d9f99d", "#a3e635", "#84cc16", "#4d7c0f", "#365314"],
    softCardClass:
      "bg-lime-50 border-lime-200 hover:bg-lime-100/90 dark:bg-lime-950 dark:border-lime-800/70 dark:hover:bg-lime-900",
    cardGradientClass:
      "bg-gradient-to-tl from-lime-200/55 via-white/95 to-white hover:from-lime-200/75 dark:from-lime-950/60 dark:via-zinc-900/95 dark:to-zinc-900 dark:hover:from-lime-950/80",
    cardBorderClass:
      "border-lime-400/80 hover:border-lime-500 dark:border-lime-700/65 dark:hover:border-lime-500/85",
    activeCardGradientClass:
      "bg-gradient-to-tl from-white/95 via-lime-100/95 to-lime-300/85 border-lime-500/80 ring-2 ring-lime-500/25 shadow-sm dark:from-zinc-900/95 dark:via-lime-950/90 dark:to-lime-800/80 dark:border-lime-500/80 dark:ring-lime-500/25",
    softBadgeClass:
      "bg-lime-200/75 text-lime-800 border-lime-300/80 dark:bg-lime-950/60 dark:text-lime-300 dark:border-lime-800/60",
  },
  social_protection: {
    label: "Social Protection & Welfare",
    shortLabel: "Social Protection",
    badgeHex: "#e879f9",
    heatmapRamp: ["#f5d0fe", "#e879f9", "#d946ef", "#a21caf", "#701a75"],
    softCardClass:
      "bg-fuchsia-50 border-fuchsia-200 hover:bg-fuchsia-100/90 dark:bg-fuchsia-950 dark:border-fuchsia-800/70 dark:hover:bg-fuchsia-900",
    cardGradientClass:
      "bg-gradient-to-tl from-fuchsia-200/55 via-white/95 to-white hover:from-fuchsia-200/75 dark:from-fuchsia-950/60 dark:via-zinc-900/95 dark:to-zinc-900 dark:hover:from-fuchsia-950/80",
    cardBorderClass:
      "border-fuchsia-300/85 hover:border-fuchsia-400 dark:border-fuchsia-700/65 dark:hover:border-fuchsia-500/85",
    activeCardGradientClass:
      "bg-gradient-to-tl from-white/95 via-fuchsia-100/95 to-fuchsia-300/85 border-fuchsia-400/90 ring-2 ring-fuchsia-400/30 shadow-sm dark:from-zinc-900/95 dark:via-fuchsia-950/90 dark:to-fuchsia-800/80 dark:border-fuchsia-500/80 dark:ring-fuchsia-500/25",
    softBadgeClass:
      "bg-fuchsia-200/75 text-fuchsia-800 border-fuchsia-300/80 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800/60",
  },
  supporting: {
    label: "Supporting Initiatives",
    shortLabel: "Supporting",
    badgeHex: "#94a3b8",
    heatmapRamp: ["#cbd5e1", "#94a3b8", "#64748b", "#334155", "#0f172a"],
    softCardClass:
      "bg-slate-100 border-slate-200 hover:bg-slate-200/90 dark:bg-slate-900 dark:border-slate-700/80 dark:hover:bg-slate-800",
    cardGradientClass:
      "bg-gradient-to-tl from-slate-200/60 via-white/95 to-white hover:from-slate-200/80 dark:from-slate-800/60 dark:via-zinc-900/95 dark:to-zinc-900 dark:hover:from-slate-800/80",
    cardBorderClass:
      "border-slate-300/90 hover:border-slate-400 dark:border-slate-700/75 dark:hover:border-slate-500/85",
    activeCardGradientClass:
      "bg-gradient-to-tl from-white/95 via-slate-200/90 to-slate-300/90 border-slate-400/90 ring-2 ring-slate-400/30 shadow-sm dark:from-zinc-900/95 dark:via-slate-800/90 dark:to-slate-700/80 dark:border-slate-500/80 dark:ring-slate-500/25",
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
