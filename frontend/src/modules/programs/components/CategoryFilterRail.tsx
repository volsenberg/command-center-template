import { Button, ScrollShadow, Tooltip } from "@heroui/react";
import { Cancel01Icon, Layers01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";
import {
  getCategoryHeatmapRamp,
  PRIORITY_PILLAR_KEYS,
  PROGRAM_CATEGORY_META,
} from "../data/category-meta";
import type { PriorityPillar, PriorityProgram } from "../types";
import { PROGRAM_CATEGORY_ICONS } from "../utils/category-icons";

const PILLAR_RAIL_LABELS: Record<PriorityPillar, string> = {
  public_services: "Services",
  infrastructure: "Infra",
  economic_stability: "Supply",
  social_protection: "Welfare",
};

interface CategoryFilterOverlayProps {
  selectedProgram: PriorityProgram | null;
}

export function CategoryFilterOverlay({
  selectedProgram,
}: CategoryFilterOverlayProps) {
  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const mapViewMode = useCommandCenterStore((s) => s.mapViewMode);
  const isFieldMode = mapViewMode === "field";
  const setSelectedCategory = useCommandCenterStore(
    (s) => s.setSelectedCategory,
  );
  const clearSelection = useCommandCenterStore((s) => s.clearSelection);

  const activeCategory = selectedProgram
    ? selectedProgram.category
    : selectedCategory !== "all"
      ? selectedCategory
      : null;

  const activeHeadline = selectedProgram
    ? `${selectedProgram.code} · ${selectedProgram.name}`
    : selectedCategory !== "all"
      ? PROGRAM_CATEGORY_META[selectedCategory].label
      : null;

  const activeCategoryMeta = activeCategory
    ? PROGRAM_CATEGORY_META[activeCategory]
    : null;
  const activeHeadlineIcon = activeCategory
    ? PROGRAM_CATEGORY_ICONS[activeCategory]
    : null;
  const activeRamp = getCategoryHeatmapRamp(activeCategory);

  const hasActiveHeadline = Boolean(
    activeHeadline && activeCategoryMeta && activeHeadlineIcon,
  );
  if (!hasActiveHeadline && !isFieldMode) {
    return null;
  }

  return (
    <>
      {hasActiveHeadline && activeCategoryMeta && activeHeadlineIcon && (
        <div className="pointer-events-auto absolute top-[calc(max(0.75rem,env(safe-area-inset-top))+60px)] xl:top-[calc(max(0.75rem,env(safe-area-inset-top))+68px)] left-1/2 z-10 hidden -translate-x-1/2 md:flex max-w-[min(420px,calc(100%-24rem))] items-center gap-2 rounded-2xl hud-glass py-1 pr-1 pl-2.5 select-none">
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border shadow-2xs",
              activeCategoryMeta.softBadgeClass,
            )}
          >
            <AppIcon icon={activeHeadlineIcon} size={14} />
          </span>
          <span className="min-w-0 truncate text-xs font-bold tracking-tight text-foreground">
            {activeHeadline}
          </span>
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label="Clear active filter"
            onPress={() => {
              clearSelection();
              setSelectedCategory("all");
            }}
            className="h-9 w-9 min-w-9 shrink-0 rounded-xl text-muted hover:text-foreground active:scale-95"
          >
            <AppIcon icon={Cancel01Icon} size={15} />
          </Button>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+62px)] xl:bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+70px)] left-1/2 z-10 hidden -translate-x-1/2 lg:flex max-w-full items-center gap-2.5 rounded-2xl hud-glass px-3.5 py-2 select-none [@media(max-height:540px)]:hidden">
        <span className="shrink-0 text-[11px] font-semibold text-foreground/85">
          Spend Share
        </span>
        <div className="flex items-center gap-1.5 text-[10px] text-muted">
          <span>Low</span>
          <span
            className="h-2 w-16 xl:w-20 rounded-full ring-1 ring-black/5 dark:ring-white/10"
            style={{
              background: `linear-gradient(90deg, ${activeRamp[0]} 0%, ${activeRamp[1]} 30%, ${activeRamp[2]} 58%, ${activeRamp[3]} 80%, ${activeRamp[4]} 100%)`,
            }}
          />
          <span>High</span>
        </div>
      </div>
    </>
  );
}

export function CategoryFilterRail({
  hasSupportingProgram = false,
}: {
  hasSupportingProgram?: boolean;
}) {
  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const setSelectedCategory = useCommandCenterStore(
    (s) => s.setSelectedCategory,
  );
  const clearSelection = useCommandCenterStore((s) => s.clearSelection);

  const supportingMeta = PROGRAM_CATEGORY_META.supporting;
  const supportingIcon = PROGRAM_CATEGORY_ICONS.supporting;
  const isSupportingActive = selectedCategory === "supporting";

  return (
    <aside
      aria-label="Filter by Strategic Pillar"
      className="pointer-events-auto flex h-full w-[68px] shrink-0 flex-col rounded-3xl hud-glass overflow-hidden select-none"
    >
      <div className="flex flex-col items-center gap-1 border-b border-separator/70 py-2.5 px-2">
        <Tooltip delay={150}>
          <Tooltip.Trigger
            aria-label="All Priority Programs"
            onClick={() => {
              clearSelection();
              setSelectedCategory("all");
            }}
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-xl transition-all cursor-pointer outline-none active:scale-95",
              selectedCategory === "all"
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted hover:bg-surface hover:text-foreground",
            )}
          >
            <AppIcon icon={Layers01Icon} size={18} />
          </Tooltip.Trigger>
          <Tooltip.Content
            showArrow
            placement="left"
            offset={10}
            className="rounded-xl border border-separator/80 bg-white px-3 py-2 text-foreground shadow-lg dark:bg-zinc-900"
          >
            <Tooltip.Arrow />
            <div className="space-y-0.5">
              <p className="text-xs font-bold leading-snug text-foreground">
                All Priority Programs
              </p>
              <p className="text-[10px] text-muted">
                Reset active pillar filter
              </p>
            </div>
          </Tooltip.Content>
        </Tooltip>
        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted">
          Pillars
        </span>
      </div>

      <ScrollShadow className="flex-1 min-h-0 overflow-y-auto py-2 px-1.5 no-scrollbar touch-scroll">
        <div className="flex min-h-full flex-col items-center gap-2 xl:gap-2.5">
          <div className="my-auto flex w-full flex-col items-center gap-2 xl:gap-2.5">
            {PRIORITY_PILLAR_KEYS.map((category) => {
              const meta = PROGRAM_CATEGORY_META[category];
              const icon = PROGRAM_CATEGORY_ICONS[category];
              const isActive = selectedCategory === category;

              return (
                <div
                  key={category}
                  className="flex w-full flex-col items-center gap-1"
                >
                  <Tooltip delay={150}>
                    <Tooltip.Trigger
                      aria-label={`Filter pillar ${meta.label}`}
                      onClick={() => {
                        clearSelection();
                        setSelectedCategory(isActive ? "all" : category);
                      }}
                      className={cn(
                        "group relative flex h-11 w-11 items-center justify-center rounded-2xl border transition-all cursor-pointer outline-none active:scale-95",
                        isActive
                          ? "scale-105 border-accent bg-surface shadow-md ring-2 ring-accent/30"
                          : "border-transparent bg-surface/55 hover:bg-surface hover:border-separator/80",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-xl border transition-all group-hover:scale-105",
                          meta.softBadgeClass,
                          isActive ? "shadow-xs" : "",
                          !(isActive || selectedCategory === "all") &&
                            "opacity-50",
                        )}
                      >
                        <AppIcon icon={icon} size={16} />
                      </span>
                    </Tooltip.Trigger>
                    <Tooltip.Content
                      showArrow
                      placement="left"
                      offset={10}
                      className="max-w-[220px] rounded-xl border border-separator/80 bg-white px-3 py-2 text-foreground shadow-lg dark:bg-zinc-900"
                    >
                      <Tooltip.Arrow />
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.badgeHex }}
                          />
                          <p className="text-xs font-bold leading-snug text-foreground">
                            {meta.label}
                          </p>
                        </div>
                        <p className="text-[10px] text-muted">
                          {isActive
                            ? "Active · Click to reset"
                            : "Show Spending Heatmap"}
                        </p>
                      </div>
                    </Tooltip.Content>
                  </Tooltip>
                  <span
                    className={cn(
                      "max-w-full truncate text-[10px] font-semibold leading-none tracking-tight",
                      isActive ? "text-foreground" : "text-muted",
                    )}
                  >
                    {PILLAR_RAIL_LABELS[category]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </ScrollShadow>

      {hasSupportingProgram && (
        <div className="flex flex-col items-center gap-1 border-t border-separator/80 bg-background/40 py-2.5 px-2">
          <Tooltip delay={150}>
            <Tooltip.Trigger
              aria-label="View Supporting Initiatives"
              onClick={() => {
                clearSelection();
                setSelectedCategory(isSupportingActive ? "all" : "supporting");
              }}
              className={cn(
                "group relative flex h-11 w-11 items-center justify-center rounded-2xl border transition-all cursor-pointer outline-none active:scale-95",
                isSupportingActive
                  ? "scale-105 border-accent bg-surface shadow-md ring-2 ring-accent/30"
                  : "border-transparent bg-surface/55 hover:bg-surface hover:border-separator/80",
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-xl border transition-all group-hover:scale-105",
                  supportingMeta.softBadgeClass,
                  !isSupportingActive && "opacity-75",
                )}
              >
                <AppIcon icon={supportingIcon} size={16} />
              </span>
            </Tooltip.Trigger>
            <Tooltip.Content
              showArrow
              placement="left"
              offset={10}
              className="max-w-[220px] rounded-xl border border-separator/80 bg-white px-3 py-2 text-foreground shadow-lg dark:bg-zinc-900"
            >
              <Tooltip.Arrow />
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: supportingMeta.badgeHex }}
                  />
                  <p className="text-xs font-bold leading-snug text-foreground">
                    {supportingMeta.label}
                  </p>
                </div>
                <p className="text-[10px] text-muted">
                  Separated from core priority programs
                </p>
              </div>
            </Tooltip.Content>
          </Tooltip>
          <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted">
            SUP
          </span>
        </div>
      )}
    </aside>
  );
}
