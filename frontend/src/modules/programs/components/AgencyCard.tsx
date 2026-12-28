import { Card, Chip } from "@heroui/react";
import { Building03Icon, Location01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import {
  formatCurrencyCompact,
  PROGRAM_STATUS_META,
} from "../data/category-meta";
import type { AgencySummary } from "../types";

interface AgencyCardProps {
  agency: AgencySummary;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

export function AgencyCard({
  agency,
  isSelected,
  isHovered,
  onSelect,
  onHoverChange,
}: AgencyCardProps) {
  const statusMeta = PROGRAM_STATUS_META[agency.status];

  return (
    <button
      type="button"
      onClick={onSelect}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onHoverChange(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onHoverChange(false);
      }}
      className="w-full text-left cursor-pointer active:scale-[0.985] focus-visible:outline-none"
    >
      <Card
        className={cn(
          "gap-1.5 rounded-xl border px-3 py-2.5 transition-all duration-150",
          "bg-surface/95 hover:bg-surface dark:bg-zinc-900/90 dark:hover:bg-zinc-900",
          isSelected
            ? "border-accent shadow-sm ring-2 ring-accent/25"
            : isHovered
              ? "border-accent/60 shadow-xs"
              : "border-separator/80 hover:border-foreground/20",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-lg border border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 shadow-2xs">
              <AppIcon icon={Building03Icon} size={12} />
            </span>
            <span className="font-mono text-[11px] font-bold tracking-wide text-foreground/80 tabular-nums">
              {agency.agencyCode}
            </span>
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: statusMeta.dotHex }}
              title={`Execution ${agency.progress.toFixed(1)}%`}
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <Chip
              size="sm"
              variant="soft"
              className="h-5.5 border border-separator/80 bg-background/80 px-2 text-[10px] font-semibold text-foreground/80 tabular-nums"
            >
              {agency.programCount} Prog
            </Chip>
            <Chip
              size="sm"
              variant="soft"
              className="h-5.5 border border-separator/80 bg-background/80 px-2 text-[10px] font-semibold text-foreground/80 tabular-nums"
            >
              <span className="inline-flex items-center gap-1">
                <AppIcon icon={Location01Icon} size={10} />
                {agency.provinceCount}
              </span>
            </Chip>
          </div>
        </div>

        <h3 className="mt-0.5 line-clamp-2 text-[13px] font-bold leading-snug tracking-tight text-foreground">
          {agency.name}
        </h3>

        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold text-foreground/70 tabular-nums">
            Actual {agency.progress.toFixed(1)}%
          </span>
          <span className="shrink-0 text-[13px] font-bold text-foreground tabular-nums">
            {formatCurrencyCompact(agency.budgetAmount)}
          </span>
        </div>
      </Card>
    </button>
  );
}
