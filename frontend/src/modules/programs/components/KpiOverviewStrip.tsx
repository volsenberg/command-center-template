import {
  Alert02Icon,
  ChartLineData02Icon,
  InformationCircleIcon,
  MoneyBag02Icon,
} from "@hugeicons/core-free-icons";
import { useEffect, useRef, useState } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { formatCurrencyCompact } from "../data/category-meta";
import type { ProgramKpiSummary } from "../types";

interface KpiOverviewStripProps {
  kpi: ProgramKpiSummary;
  isFieldMode?: boolean;
  updatedAtLabel?: string | null;
}

export function KpiOverviewStrip({
  kpi,
  isFieldMode = false,
  updatedAtLabel = null,
}: KpiOverviewStripProps) {
  const [infoOpen, setInfoOpen] = useState(false);
  const infoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!infoOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (infoRef.current && !infoRef.current.contains(e.target as Node)) {
        setInfoOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInfoOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [infoOpen]);

  return (
    <div
      ref={infoRef}
      className="pointer-events-auto relative flex h-[48px] xl:h-[56px] shrink-0 items-center gap-2 rounded-2xl hud-glass px-2.5 sm:px-3 select-none"
    >
      {/* Budget */}
      <div className="flex shrink-0 items-center gap-2 pr-2.5 sm:pr-3 border-r border-separator/70">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400">
          <AppIcon icon={MoneyBag02Icon} size={15} />
        </span>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted">
            Budget
          </p>
          <p className="font-mono text-xs font-bold text-foreground whitespace-nowrap">
            {formatCurrencyCompact(kpi.totalBudgetAmount)}
          </p>
        </div>
      </div>

      {/* Actual Spend + % + Methodology Popover */}
      <div className="flex shrink-0 items-center gap-2 pr-2.5 sm:pr-3 border-r border-separator/70">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
          <AppIcon icon={ChartLineData02Icon} size={15} />
        </span>
        <div>
          <div className="flex items-center gap-1">
            <p className="text-[9px] font-semibold uppercase tracking-wider text-muted">
              Actual
            </p>
            <button
              type="button"
              onClick={() => setInfoOpen((prev) => !prev)}
              aria-expanded={infoOpen}
              aria-label="Data Methodology Notes"
              title="Data methodology notes"
              className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full text-muted transition-colors hover:text-foreground focus:outline-none cursor-pointer"
            >
              <AppIcon icon={InformationCircleIcon} size={12} />
            </button>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono text-xs font-bold text-foreground whitespace-nowrap">
              {formatCurrencyCompact(kpi.totalActualAmount)}
            </span>
            <span className="rounded-md bg-emerald-500/12 px-1.5 py-0.2 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
              {kpi.actualPct.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* On Hold */}
      <div className="flex shrink-0 items-center gap-2 pr-1">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400">
          <AppIcon icon={Alert02Icon} size={15} />
        </span>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-muted">
            On Hold
          </p>
          <p className="font-mono text-xs font-bold text-foreground whitespace-nowrap">
            {formatCurrencyCompact(kpi.totalHeldAmount)}
          </p>
        </div>
      </div>

      {infoOpen && (
        <div
          role="dialog"
          aria-label="Data Methodology Notes"
          className="absolute left-1/2 top-full z-50 mt-2 w-72 sm:w-80 -translate-x-1/2 rounded-2xl border border-separator/80 hud-glass p-3.5 shadow-xl select-text"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-separator/60">
            <span className="text-[11px] font-bold uppercase tracking-wider text-foreground">
              {isFieldMode ? "Field Mode Notes" : "Office Mode Notes"}
            </span>
            <span className="rounded-md bg-accent/12 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
              Net Spend
            </span>
          </div>
          {isFieldMode ? (
            <p className="mt-2 text-xs leading-relaxed text-foreground/85">
              Displays <strong>physical field deployment</strong> spending mapped to destination provinces and districts, including cross-province 3D flow arcs from funding hubs and geo-referenced site pins.
            </p>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-foreground/85">
              Displays <strong>net actual spending</strong> (actual disbursements minus refunds) aggregated by managing administrative office. Switch to <strong>Field Sites</strong> mode to view physical impact and 3D flow arcs.
            </p>
          )}
          <div className="mt-2.5 pt-2 border-t border-separator/60 text-[11px] text-muted space-y-0.5">
            {updatedAtLabel && (
              <p>
                Last updated:{" "}
                <strong className="text-foreground/90">{updatedAtLabel}</strong>
              </p>
            )}
            <p>Powered by portable SQLite sample dataset.</p>
          </div>
        </div>
      )}
    </div>
  );
}
