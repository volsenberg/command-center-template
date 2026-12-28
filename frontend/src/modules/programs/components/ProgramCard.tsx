import { Card, Chip } from "@heroui/react";
import { Location01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import {
  formatCurrencyCompact,
  PROGRAM_CATEGORY_META,
} from "../data/category-meta";
import type { PriorityProgram } from "../types";
import { getProgramIcon } from "../utils/category-icons";

interface ProgramCardProps {
  program: PriorityProgram;
  isSelected: boolean;
  isHovered: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

export function ProgramCard({
  program,
  isSelected,
  isHovered,
  onSelect,
  onHoverChange,
}: ProgramCardProps) {
  const categoryMeta = PROGRAM_CATEGORY_META[program.category];
  const icon = getProgramIcon(program.rawCode, program.category);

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
            <Chip
              size="sm"
              variant="soft"
              className="h-5.5 shrink-0 border border-separator/80 bg-background/80 px-2 font-mono text-[10px] font-bold tracking-wide text-foreground/80 tabular-nums uppercase"
            >
              {program.code}
            </Chip>
            <span
              className={cn(
                "flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-lg border shadow-2xs",
                categoryMeta.softBadgeClass,
              )}
            >
              <AppIcon icon={icon} size={12} />
            </span>
            <Chip
              size="sm"
              variant="soft"
              className={cn(
                "h-5.5 max-w-full border px-2 text-[10px] font-semibold",
                categoryMeta.softBadgeClass,
              )}
            >
              <span className="truncate">{categoryMeta.shortLabel}</span>
            </Chip>
          </div>

          <Chip
            size="sm"
            variant="soft"
            className="h-5.5 shrink-0 border border-separator/80 bg-background/80 px-2 text-[10px] font-semibold text-foreground/80 tabular-nums"
          >
            <span className="inline-flex items-center gap-1">
              <AppIcon icon={Location01Icon} size={10} />
              {`${program.provinceCount} Prov`}
            </span>
          </Chip>
        </div>

        <h3 className="mt-0.5 line-clamp-1 text-[13px] font-bold leading-snug tracking-tight text-foreground">
          {program.name}
        </h3>

        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[11px] text-foreground/65">
            {program.leadAgency}
          </span>
          <span className="shrink-0 text-[13px] font-bold text-foreground tabular-nums">
            {formatCurrencyCompact(program.budgetAmount)}
          </span>
        </div>
      </Card>
    </button>
  );
}
