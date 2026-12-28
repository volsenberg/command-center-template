import { useEffect, useRef } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import {
  formatCurrencyCompact,
  PROGRAM_CATEGORY_META,
  PROGRAM_STATUS_META,
} from "@/modules/programs/data/category-meta";
import type {
  DistrictMapSummary,
  ProvinceMapSummary,
} from "@/modules/programs/types";
import { getProgramIcon } from "@/modules/programs/utils/category-icons";

interface MarkerViewData {
  title: string;
  subtitle: string | null;
  metaLeft: string;
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  status: ProvinceMapSummary["status"];
  leadProgramRawCode: string | null;
  leadProgramCategory: ProvinceMapSummary["programs"][number]["category"] | null;
}

function formatProgramCountLabel(
  priorityCount: number,
  supportingCount: number,
): string {
  if (priorityCount > 0 && supportingCount > 0) {
    return `${priorityCount} Priority · ${supportingCount} Supporting`;
  }
  if (supportingCount > 0 && priorityCount === 0) {
    return `${supportingCount} Supporting Initiative`;
  }
  return `${priorityCount} Priority Programs`;
}

function toMarkerViewData(
  item:
    | { kind: "province"; data: ProvinceMapSummary }
    | { kind: "district"; data: DistrictMapSummary },
  isFieldMode: boolean,
): MarkerViewData {
  if (item.kind === "province") {
    const province = item.data;
    const leadProgram = province.programs[0];
    const priorityCount = province.programs.filter(
      (p) => p.category !== "supporting",
    ).length;
    const supportingCount = province.programs.filter(
      (p) => p.category === "supporting",
    ).length;
    return {
      title: province.provinceName,
      subtitle: formatProgramCountLabel(priorityCount, supportingCount),
      metaLeft: "",
      budgetAmount: province.budgetAmount,
      actualAmount: province.actualAmount,
      actualPct: province.actualPct,
      status: province.status,
      leadProgramRawCode: leadProgram?.programRawCode ?? null,
      leadProgramCategory: leadProgram?.category ?? null,
    };
  }

  const dist = item.data;
  const fallbackIsSupporting = dist.leadProgramCategory === "supporting";
  const priorityCount =
    dist.priorityProgramCount ?? (fallbackIsSupporting ? 0 : dist.programCount);
  const supportingCount =
    dist.supportingProgramCount ?? (fallbackIsSupporting ? dist.programCount : 0);
  return {
    title: dist.districtName,
    subtitle: formatProgramCountLabel(priorityCount, supportingCount),
    metaLeft: isFieldMode ? "" : `${dist.unitCount} Units`,
    budgetAmount: dist.budgetAmount,
    actualAmount: dist.actualAmount,
    actualPct: dist.actualPct,
    status: dist.status,
    leadProgramRawCode: dist.leadProgramRawCode,
    leadProgramCategory: dist.leadProgramCategory,
  };
}

interface MapMarkerPinProps {
  item:
    | { kind: "province"; data: ProvinceMapSummary }
    | { kind: "district"; data: DistrictMapSummary };
  isSelected: boolean;
  isHovered: boolean;
  isFieldMode?: boolean;
  useDotMarker?: boolean;
  dotColor?: string;
  suppressSelectedTooltip?: boolean;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

export function MapMarkerPin({
  item,
  isSelected,
  isHovered,
  isFieldMode = false,
  useDotMarker = false,
  dotColor,
  suppressSelectedTooltip = false,
  onSelect,
  onHoverChange,
}: MapMarkerPinProps) {
  const view = toMarkerViewData(item, isFieldMode);
  const statusMeta = PROGRAM_STATUS_META[view.status];
  const highlighted = isSelected || isHovered;
  const showTooltip = isHovered || (isSelected && !suppressSelectedTooltip);

  const isHoveredRef = useRef(isHovered);
  const onHoverChangeRef = useRef(onHoverChange);
  useEffect(() => {
    isHoveredRef.current = isHovered;
    onHoverChangeRef.current = onHoverChange;
  }, [isHovered, onHoverChange]);

  useEffect(() => {
    return () => {
      if (isHoveredRef.current) {
        onHoverChangeRef.current(false);
      }
    };
  }, []);

  const leadCategoryMeta = view.leadProgramCategory
    ? PROGRAM_CATEGORY_META[view.leadProgramCategory]
    : null;
  const leadIcon =
    view.leadProgramRawCode && view.leadProgramCategory
      ? getProgramIcon(view.leadProgramRawCode, view.leadProgramCategory)
      : null;

  const conditionSurfaceClass = isFieldMode
    ? "bg-surface/95 text-foreground border-white/90 dark:border-zinc-800"
    : view.status === "delayed"
      ? "bg-rose-200/95 text-rose-950 border-rose-400 dark:bg-rose-900/92 dark:text-rose-50 dark:border-rose-500/85"
      : view.status === "at_risk"
        ? "bg-amber-200/95 text-amber-950 border-amber-400 dark:bg-amber-900/92 dark:text-amber-50 dark:border-amber-500/85"
        : "bg-surface/95 text-foreground border-white/90 dark:border-zinc-800";

  return (
    <div
      className={cn(
        "relative flex flex-col items-center select-none transition-transform duration-150",
        highlighted ? "z-30 scale-110" : "z-10 hover:scale-105",
      )}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onHoverChange(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onHoverChange(false);
      }}
    >
      {showTooltip && (
        <div className="pointer-events-none absolute bottom-full mb-2 w-56 rounded-xl hud-glass px-3 py-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-foreground truncate">
              {view.title}
            </span>
            {!isFieldMode && (
              <span
                className="inline-flex shrink-0 items-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold text-white"
                style={{ backgroundColor: statusMeta.dotHex }}
              >
                {view.actualPct.toFixed(1)}%
              </span>
            )}
          </div>
          {view.subtitle && (
            <p className="mt-0.5 truncate text-[10px] font-medium text-muted">
              {view.subtitle}
            </p>
          )}
          <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
            <span>{isFieldMode ? "Field Spend" : "Actual Spend"}</span>
            <span className="font-mono font-semibold text-foreground">
              {formatCurrencyCompact(view.actualAmount)}
            </span>
          </div>
          {(!isFieldMode || view.metaLeft) && (
            <div className="flex items-center justify-between text-[10px] text-muted">
              <span>{view.metaLeft}</span>
              {!isFieldMode && (
                <span className="font-mono">
                  Budget {formatCurrencyCompact(view.budgetAmount)}
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {useDotMarker ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          aria-label={`${view.title} - Field Spend ${formatCurrencyCompact(view.actualAmount)}`}
          className="group relative flex h-5 w-5 translate-y-1/2 items-center justify-center rounded-full cursor-pointer outline-none active:scale-95"
        >
          <span aria-hidden="true" className="absolute -inset-2 rounded-full" />
          {isSelected && (
            <span
              className="marker-pulse-ring pointer-events-none absolute inset-0 rounded-full"
              style={{
                border: `2px solid ${leadCategoryMeta?.badgeHex ?? "#14b8a6"}`,
              }}
            />
          )}
          <span
            className={cn(
              "relative h-3 w-3 rounded-full border-2 border-white shadow-sm transition-transform group-hover:scale-125 dark:border-zinc-900",
              isSelected && "scale-125 ring-2 ring-accent/40",
            )}
            style={{
              backgroundColor:
                dotColor ?? leadCategoryMeta?.heatmapRamp[3] ?? "#0f766e",
            }}
          />
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            aria-label={`${view.title} - Execution ${view.actualPct.toFixed(1)}%`}
            className={cn(
              "group relative flex items-center gap-0.5 md:gap-1.5 rounded-full border md:border-[1.5px] py-0.5 pr-1.5 pl-0.5 md:py-1 md:pr-2.5 md:pl-1.5 shadow-sm md:shadow-md transition-all cursor-pointer backdrop-blur-md active:scale-95",
              conditionSurfaceClass,
              isSelected
                ? "border-accent ring-2 md:ring-4 ring-accent/25"
                : "hover:border-accent/70",
            )}
          >
            <span
              aria-hidden="true"
              className="absolute -inset-x-2 -inset-y-2.5 rounded-full"
            />
            {(isSelected || (!isFieldMode && view.status === "delayed")) && (
              <span
                className="marker-pulse-ring pointer-events-none absolute -inset-1 rounded-full"
                style={{ border: `2px solid ${statusMeta.dotHex}` }}
              />
            )}

            {leadIcon && leadCategoryMeta ? (
              <span
                className={cn(
                  "flex h-3.5 w-3.5 md:h-4.5 md:w-4.5 shrink-0 items-center justify-center rounded-full border shadow-2xs",
                  leadCategoryMeta.softBadgeClass,
                )}
              >
                <AppIcon
                  icon={leadIcon}
                  size={9}
                  strokeWidth={2}
                  className="md:hidden"
                />
                <AppIcon
                  icon={leadIcon}
                  size={11}
                  strokeWidth={2}
                  className="hidden md:block"
                />
              </span>
            ) : (
              <span
                className="h-1.5 w-1.5 md:h-2 md:w-2 shrink-0 rounded-full"
                style={{ backgroundColor: statusMeta.dotHex }}
              />
            )}

            <span className="font-mono text-[8px] md:text-[10px] font-bold tracking-tight leading-none whitespace-nowrap">
              {isFieldMode
                ? formatCurrencyCompact(view.actualAmount)
                : `${Math.round(view.actualPct)}%`}
            </span>
          </button>

          <div
            className="h-1.5 w-0.5 rounded-full"
            style={{
              backgroundColor: isSelected ? "var(--accent)" : statusMeta.dotHex,
            }}
          />
        </>
      )}
    </div>
  );
}
