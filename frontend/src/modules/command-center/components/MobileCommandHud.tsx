import { Button } from "@heroui/react";
import {
  Alert02Icon,
  ArrowLeft01Icon,
  BookOpen01Icon,
  ChartLineData02Icon,
  EarthIcon,
  Globe02Icon,
  Layers01Icon,
  MapIcon,
  MapsIcon,
  MinusSignIcon,
  MoneyBag02Icon,
  Moon02Icon,
  PlusSignIcon,
  Search01Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/core/components/AppIcon";
import { APP_CONFIG } from "@/core/config/app.config";
import { cn } from "@/core/utils/cn";
import { REGION_LIST } from "@/modules/map/constants";
import { ProgramDetailPanel } from "@/modules/programs/components/ProgramDetailPanel";
import { ProgramListPanel } from "@/modules/programs/components/ProgramListPanel";
import {
  formatCurrencyCompact,
  PRIORITY_PILLAR_KEYS,
  PROGRAM_CATEGORY_META,
} from "@/modules/programs/data/category-meta";
import type {
  AgencySummary,
  CommandCenterDataset,
  DistrictMapSummary,
  FieldSourceSummary,
  PriorityPillar,
  PriorityProgram,
  ProgramKpiSummary,
  ProvinceMapSummary,
} from "@/modules/programs/types";
import { PROGRAM_CATEGORY_ICONS } from "@/modules/programs/utils/category-icons";
import { useCommandCenterStore } from "../store/useCommandCenterStore";

const MOBILE_PILLAR_LABELS: Record<PriorityPillar, string> = {
  public_services: "Services",
  infrastructure: "Infra",
  economic_stability: "Supply",
  social_protection: "Welfare",
};

interface MobileCommandHeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
  kpiSummary: ProgramKpiSummary;
  availableYears: string[];
  activeYear: string;
  loadingYear: string | null;
  onSelectYear: (year: string) => void;
  onOpenGlossary: () => void;
  onOpenLocationSearch: () => void;
  isDrilledDown: boolean;
}

export function MobileCommandHeader({
  isDark,
  onToggleTheme,
  kpiSummary,
  availableYears,
  activeYear,
  loadingYear,
  onSelectYear,
  onOpenGlossary,
  onOpenLocationSearch,
  isDrilledDown,
}: MobileCommandHeaderProps) {
  const mapViewMode = useCommandCenterStore((s) => s.mapViewMode);
  const setMapViewMode = useCommandCenterStore((s) => s.setMapViewMode);
  const clearSelection = useCommandCenterStore((s) => s.clearSelection);
  const resetFilters = useCommandCenterStore((s) => s.resetFilters);
  const dispatchCamera = useCommandCenterStore((s) => s.dispatchCamera);
  const isFieldMode = mapViewMode === "field";

  return (
    <header className="z-30 flex shrink-0 flex-col gap-2 md:hidden select-none">
      {/* Row 1: Brand + Theme Toggle */}
      <div className="flex items-center justify-between gap-2 rounded-2xl hud-glass px-3 py-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-2xs">
            <AppIcon icon={Globe02Icon} size={17} />
          </div>
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-sm font-bold tracking-tight text-foreground">
              {APP_CONFIG.name}
            </h1>
            <p className="truncate text-[10px] text-muted">
              {APP_CONFIG.subtitle}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          isIconOnly
          variant="ghost"
          aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          onPress={onToggleTheme}
          className="h-9 w-9 shrink-0 rounded-xl active:scale-95"
        >
          <AppIcon icon={isDark ? Sun03Icon : Moon02Icon} size={17} />
        </Button>
      </div>

      {/* Row 2: 3-Column KPI Card */}
      <div className="grid grid-cols-3 divide-x divide-separator/70 rounded-2xl hud-glass px-1.5 py-2 font-mono tabular-nums">
        <div className="flex items-center gap-1.5 px-1.5 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-500/12 text-blue-600 dark:text-blue-400">
            <AppIcon icon={MoneyBag02Icon} size={13} />
          </span>
          <div className="min-w-0">
            <p className="text-[8px] font-sans font-semibold uppercase tracking-wider text-muted">
              Budget
            </p>
            <p className="truncate text-[11px] font-bold text-foreground">
              {formatCurrencyCompact(kpiSummary.totalBudgetAmount)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-1.5 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
            <AppIcon icon={ChartLineData02Icon} size={13} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <p className="text-[8px] font-sans font-semibold uppercase tracking-wider text-muted">
                Actual
              </p>
              <span className="rounded bg-emerald-500/15 px-1 text-[8px] font-bold text-emerald-700 dark:text-emerald-400">
                {kpiSummary.actualPct.toFixed(1)}%
              </span>
            </div>
            <p className="truncate text-[11px] font-bold text-foreground">
              {formatCurrencyCompact(kpiSummary.totalActualAmount)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-1.5 min-w-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
            <AppIcon icon={Alert02Icon} size={13} />
          </span>
          <div className="min-w-0">
            <p className="text-[8px] font-sans font-semibold uppercase tracking-wider text-muted">
              On Hold
            </p>
            <p className="truncate text-[11px] font-bold text-foreground">
              {formatCurrencyCompact(kpiSummary.totalHeldAmount)}
            </p>
          </div>
        </div>
      </div>

      {/* Row 3: Year + Glossary/Search + National Reset */}
      <div className="flex items-center gap-2">
        {availableYears.length > 0 && (
          <div className="flex h-11 shrink-0 items-center gap-0.5 rounded-2xl hud-glass p-1">
            {availableYears.map((yr) => {
              const isActive = activeYear === yr;
              const isLoading = loadingYear === yr;
              return (
                <button
                  key={yr}
                  type="button"
                  disabled={loadingYear !== null && !isLoading}
                  onClick={() => onSelectYear(yr)}
                  className={cn(
                    "h-9 rounded-xl px-2.5 font-mono text-xs font-bold transition-colors cursor-pointer",
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted hover:text-foreground",
                  )}
                >
                  {isLoading ? "…" : yr}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex h-11 shrink-0 items-center gap-0.5 rounded-2xl hud-glass p-1">
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label="Open Glossary"
            onPress={onOpenGlossary}
            className="h-9 w-9 rounded-xl text-accent active:scale-95"
          >
            <AppIcon icon={BookOpen01Icon} size={18} />
          </Button>
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label="Search Province or District"
            onPress={onOpenLocationSearch}
            className="h-9 w-9 rounded-xl text-accent active:scale-95"
          >
            <AppIcon icon={Search01Icon} size={17} />
          </Button>
        </div>

        <div className="flex h-11 min-w-0 flex-1 items-center rounded-2xl hud-glass p-1">
          <Button
            size="sm"
            variant={isDrilledDown ? "primary" : "secondary"}
            onPress={() => {
              if (isDrilledDown) {
                resetFilters();
              } else {
                dispatchCamera("indonesia");
              }
            }}
            className="h-9 w-full gap-1.5 rounded-xl px-3 text-xs font-semibold active:scale-95"
          >
            <AppIcon
              icon={isDrilledDown ? ArrowLeft01Icon : MapsIcon}
              size={16}
              className="shrink-0"
            />
            <span className="truncate">
              {isDrilledDown ? "Back to National" : "National View"}
            </span>
          </Button>
        </div>
      </div>

      {/* Row 4: Map View Mode Switcher */}
      <div
        role="group"
        aria-label="Map View Mode"
        className="grid grid-cols-2 gap-1 rounded-2xl hud-glass p-1"
      >
        <Button
          size="sm"
          variant={!isFieldMode ? "primary" : "ghost"}
          onPress={() => {
            if (isFieldMode) {
              clearSelection();
              setMapViewMode("office");
            }
          }}
          className="h-9 w-full rounded-xl px-3 text-xs font-bold active:scale-95"
        >
          Office Locations
        </Button>
        <Button
          size="sm"
          variant={isFieldMode ? "primary" : "ghost"}
          onPress={() => {
            if (!isFieldMode) {
              clearSelection();
              setMapViewMode("field");
            }
          }}
          className="h-9 w-full rounded-xl px-3 text-xs font-bold active:scale-95"
        >
          Field Sites
        </Button>
      </div>
    </header>
  );
}

export function MobileMapOverlayControls() {
  const is3DPitch = useCommandCenterStore((s) => s.is3DPitch);
  const isSatelliteMode = useCommandCenterStore((s) => s.isSatelliteMode);
  const toggleSatelliteMode = useCommandCenterStore(
    (s) => s.toggleSatelliteMode,
  );
  const dispatchCamera = useCommandCenterStore((s) => s.dispatchCamera);

  return (
    <>
      <div className="pointer-events-auto absolute right-2.5 bottom-2.5 z-10 md:hidden select-none">
        <div className="hud-glass flex items-center gap-0.5 rounded-xl p-1">
          <Button
            size="sm"
            isIconOnly
            variant={isSatelliteMode ? "primary" : "ghost"}
            aria-label="Toggle Satellite Mode"
            onPress={toggleSatelliteMode}
            className="h-8 w-8 rounded-lg active:scale-95"
          >
            <AppIcon icon={EarthIcon} size={15} />
          </Button>
          <Button
            size="sm"
            isIconOnly
            variant={is3DPitch ? "secondary" : "ghost"}
            aria-label="Toggle 2D/3D Pitch"
            onPress={() => dispatchCamera("toggle_pitch")}
            className="h-8 w-8 rounded-lg active:scale-95"
          >
            <AppIcon icon={Layers01Icon} size={15} />
          </Button>
        </div>
      </div>

      <div className="pointer-events-auto absolute top-2.5 right-2.5 z-10 md:hidden select-none">
        <div className="hud-glass flex items-center gap-0.5 rounded-xl p-1">
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label="Zoom Out"
            onPress={() => dispatchCamera("zoom_out")}
            className="h-8 w-8 rounded-lg active:scale-95"
          >
            <AppIcon icon={MinusSignIcon} size={15} />
          </Button>
          <Button
            size="sm"
            isIconOnly
            variant="ghost"
            aria-label="Zoom In"
            onPress={() => dispatchCamera("zoom_in")}
            className="h-8 w-8 rounded-lg active:scale-95"
          >
            <AppIcon icon={PlusSignIcon} size={15} />
          </Button>
        </div>
      </div>
    </>
  );
}

interface MobileBottomSectionProps {
  isFieldMode: boolean;
  hasDetailSelection: boolean;
  selectedProgram: PriorityProgram | null;
  selectedAgency: AgencySummary | null;
  activeDataset: CommandCenterDataset;
  displayDataset: CommandCenterDataset;
  selectedProvince: ProvinceMapSummary | null;
  districts: DistrictMapSummary[];
  selectedDistrict: DistrictMapSummary | null;
  isLoadingDistricts: boolean;
  provinceSourceSummary: FieldSourceSummary | null;
  activeYear: string;
  filteredPrograms: PriorityProgram[];
  totalBaseCount: number;
  filteredAgencies: AgencySummary[];
  totalAgencyCount: number;
  isDatasetLoading: boolean;
}

export function MobileBottomSection({
  isFieldMode,
  hasDetailSelection,
  selectedProgram,
  selectedAgency,
  activeDataset,
  displayDataset,
  selectedProvince,
  districts,
  selectedDistrict,
  isLoadingDistricts,
  provinceSourceSummary,
  activeYear,
  filteredPrograms,
  totalBaseCount,
  filteredAgencies,
  totalAgencyCount,
  isDatasetLoading,
}: MobileBottomSectionProps) {
  const isGlobeMode = useCommandCenterStore((s) => s.isGlobeMode);
  const activeRegion = useCommandCenterStore((s) => s.activeRegion);
  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const setActiveRegion = useCommandCenterStore((s) => s.setActiveRegion);
  const setSelectedCategory = useCommandCenterStore(
    (s) => s.setSelectedCategory,
  );

  return (
    <section className="flex flex-col gap-2.5 md:hidden">
      {/* Regional Quick-Jump Bar */}
      <div className="flex items-center gap-1 overflow-x-auto rounded-2xl hud-glass p-1.5 no-scrollbar touch-scroll select-none">
        <span className="flex shrink-0 items-center gap-1 pl-1.5 pr-1 text-[10px] font-semibold text-muted">
          <AppIcon icon={MapIcon} size={13} />
          Region
        </span>
        <div className="mr-0.5 h-4 w-px shrink-0 bg-separator/70" />
        {REGION_LIST.map((region) => {
          const isActive = !isGlobeMode && activeRegion === region.id;
          return (
            <Button
              key={region.id}
              size="sm"
              variant={isActive ? "primary" : "ghost"}
              onPress={() => setActiveRegion(region.id)}
              className={cn(
                "h-8 shrink-0 rounded-xl px-2.5 text-[11px] font-semibold active:scale-95",
                !isActive && "text-foreground/80",
              )}
            >
              {region.label}
            </Button>
          );
        })}
      </div>

      {/* Pillar Tabs */}
      <div className="flex items-center gap-1 rounded-2xl hud-glass p-1.5 select-none">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={cn(
            "flex flex-1 min-w-0 flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all cursor-pointer active:scale-95",
            selectedCategory === "all"
              ? "bg-accent text-accent-foreground shadow-2xs"
              : "text-foreground/75 hover:bg-background/60",
          )}
        >
          <span
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-xl",
              selectedCategory === "all"
                ? "bg-white/20 text-white"
                : "bg-background/80 text-accent",
            )}
          >
            <AppIcon icon={Layers01Icon} size={14} />
          </span>
          <span className="w-full truncate text-center text-[9px] font-bold leading-none">
            All
          </span>
        </button>

        {PRIORITY_PILLAR_KEYS.map((cat) => {
          const meta = PROGRAM_CATEGORY_META[cat];
          const icon = PROGRAM_CATEGORY_ICONS[cat];
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(active ? "all" : cat)}
              className={cn(
                "flex flex-1 min-w-0 flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all cursor-pointer active:scale-95",
                active
                  ? "bg-white dark:bg-zinc-800 ring-2 ring-accent shadow-2xs"
                  : "hover:bg-background/60",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-xl border shadow-2xs",
                  meta.softBadgeClass,
                )}
              >
                <AppIcon icon={icon} size={14} />
              </span>
              <span className="w-full truncate text-center text-[9px] font-semibold leading-none text-foreground/85">
                {MOBILE_PILLAR_LABELS[cat]}
              </span>
            </button>
          );
        })}

        {Boolean(displayDataset.supportingProgram) && (
          <>
            <div className="h-8 w-px shrink-0 bg-separator/70" />
            <button
              type="button"
              onClick={() =>
                setSelectedCategory(
                  selectedCategory === "supporting" ? "all" : "supporting",
                )
              }
              className={cn(
                "flex flex-1 min-w-0 flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-all cursor-pointer active:scale-95",
                selectedCategory === "supporting"
                  ? "bg-white dark:bg-zinc-800 ring-2 ring-slate-500 shadow-2xs"
                  : "hover:bg-background/60",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-xl border shadow-2xs",
                  PROGRAM_CATEGORY_META.supporting.softBadgeClass,
                )}
              >
                <AppIcon icon={PROGRAM_CATEGORY_ICONS.supporting} size={14} />
              </span>
              <span className="w-full truncate text-center text-[9px] font-semibold leading-none text-foreground/85">
                SUP
              </span>
            </button>
          </>
        )}
      </div>

      {/* Program List OR Selected Detail Panel */}
      <div>
        {hasDetailSelection ? (
          <ProgramDetailPanel
            program={selectedProgram}
            agency={selectedAgency}
            agencies={displayDataset.agencies}
            province={selectedProvince}
            districts={districts}
            selectedDistrict={selectedDistrict}
            isLoadingDistricts={isLoadingDistricts}
            provinceSourceSummary={provinceSourceSummary}
            fundingSources={activeDataset.fundingSources}
            activeYear={activeYear}
            isFieldMode={isFieldMode}
            variant="mobile"
          />
        ) : (
          <ProgramListPanel
            programs={filteredPrograms}
            totalCount={totalBaseCount}
            agencies={filteredAgencies}
            totalAgencyCount={totalAgencyCount}
            isLoading={isDatasetLoading}
            isFieldMode={isFieldMode}
            variant="mobile"
          />
        )}
      </div>
    </section>
  );
}
