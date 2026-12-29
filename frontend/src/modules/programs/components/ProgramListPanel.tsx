import { Button, ScrollShadow, Tabs, Tooltip } from "@heroui/react";
import {
  Building03Icon,
  Layers01Icon,
  RefreshIcon,
  SidebarLeftIcon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";
import {
  formatCurrencyCompact,
  PROGRAM_CATEGORY_META,
  PROGRAM_STATUS_META,
} from "../data/category-meta";
import type { AgencySummary, PriorityProgram } from "../types";
import { getProgramIcon } from "../utils/category-icons";
import { AgencyCard } from "./AgencyCard";
import { ProgramCard } from "./ProgramCard";
import { ProgramFilterBar } from "./ProgramFilterBar";

interface ProgramListPanelProps {
  programs: PriorityProgram[];
  totalCount: number;
  agencies: AgencySummary[];
  totalAgencyCount: number;
  isLoading?: boolean;
  isFieldMode?: boolean;
  variant?: "desktop" | "mobile";
  updatedAtLabel?: string | null;
}

export function ProgramListPanel({
  programs,
  totalCount,
  agencies,
  totalAgencyCount,
  isLoading = false,
  isFieldMode = false,
  variant = "desktop",
  updatedAtLabel = null,
}: ProgramListPanelProps) {
  const isSidebarOpen = useCommandCenterStore((s) => s.isSidebarOpen);
  const sidebarMode = useCommandCenterStore((s) => s.sidebarMode);
  const setSidebarMode = useCommandCenterStore((s) => s.setSidebarMode);
  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const selectedProgramId = useCommandCenterStore((s) => s.selectedProgramId);
  const hoveredProgramId = useCommandCenterStore((s) => s.hoveredProgramId);
  const selectedAgencyCode = useCommandCenterStore((s) => s.selectedAgencyCode);
  const hoveredAgencyCode = useCommandCenterStore((s) => s.hoveredAgencyCode);
  const selectProgram = useCommandCenterStore((s) => s.selectProgram);
  const setHoveredProgram = useCommandCenterStore((s) => s.setHoveredProgram);
  const selectAgency = useCommandCenterStore((s) => s.selectAgency);
  const setHoveredAgency = useCommandCenterStore((s) => s.setHoveredAgency);
  const toggleSidebar = useCommandCenterStore((s) => s.toggleSidebar);
  const resetFilters = useCommandCenterStore((s) => s.resetFilters);

  const handleToggleProgram = (program: PriorityProgram) => {
    if (selectedProgramId === program.id) {
      selectProgram(null);
      return;
    }
    selectProgram(
      program.id,
      program.provinceCount <= 1 ? program.primaryCoordinates : undefined,
    );
  };

  const handleToggleAgency = (agency: AgencySummary) => {
    if (selectedAgencyCode === agency.agencyCode) {
      selectAgency(null);
      return;
    }
    selectAgency(
      agency.agencyCode,
      agency.provinceCount <= 1 ? agency.primaryCoordinates : undefined,
    );
  };

  const embedded = variant === "mobile";
  const effectiveSidebarMode = isFieldMode ? "program" : sidebarMode;
  const isAgencyMode = effectiveSidebarMode === "agency";
  const isSupportingView = selectedCategory === "supporting";
  const showExpanded = embedded || isSidebarOpen;
  const priorityPrograms = programs.filter((p) => !p.isSupporting);
  const supportingPrograms = programs.filter((p) => p.isSupporting);
  const hasBothGroups =
    priorityPrograms.length > 0 && supportingPrograms.length > 0;

  return (
    <aside
      data-hud-edge={!embedded ? "left" : undefined}
      data-hud-target-width={
        !embedded ? (isSidebarOpen ? "sidebar-open" : "68") : undefined
      }
      aria-label="Program and Agency Directory"
      className={cn(
        embedded
          ? "flex max-h-[62dvh] w-full flex-col rounded-3xl hud-glass overflow-hidden"
          : "pointer-events-auto flex h-full shrink-0 flex-col rounded-3xl hud-glass overflow-hidden transition-[width] duration-250 ease-out",
        !embedded &&
          (isSidebarOpen ? "w-[clamp(264px,23vw,340px)]" : "w-[68px]"),
      )}
    >
      {showExpanded ? (
        <>
          {/* Expanded Header */}
          <div
            className={cn(
              "flex flex-col border-b border-separator/70",
              embedded ? "gap-2.5 px-3.5 py-3" : "gap-3 p-4",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold tracking-tight text-foreground">
                  {isAgencyMode
                    ? "Executing Agencies"
                    : isSupportingView
                      ? "Supporting Initiatives"
                      : "Priority Programs"}
                </h2>
                <p className="text-[11px] text-muted">
                  Showing{" "}
                  <span className="font-semibold text-foreground">
                    {isAgencyMode
                      ? agencies.length
                      : isSupportingView
                        ? supportingPrograms.length
                        : priorityPrograms.length}
                  </span>{" "}
                  of {isAgencyMode ? totalAgencyCount : totalCount}{" "}
                  {isAgencyMode
                    ? "agencies"
                    : isSupportingView
                      ? "supporting initiatives"
                      : "priority programs"}
                </p>
              </div>
              {!embedded && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    isIconOnly
                    variant="ghost"
                    aria-label="Collapse Sidebar"
                    onPress={toggleSidebar}
                    className="h-11 w-11 rounded-xl text-muted hover:text-foreground active:scale-95"
                  >
                    <AppIcon icon={SidebarLeftIcon} size={18} />
                  </Button>
                </div>
              )}
            </div>

            {!isFieldMode && (
              <Tabs
                selectedKey={effectiveSidebarMode}
                onSelectionChange={(key) =>
                  setSidebarMode(key === "agency" ? "agency" : "program")
                }
              >
                <Tabs.ListContainer className="rounded-full">
                  <Tabs.List
                    aria-label="Sidebar Directory Mode"
                    className="w-full rounded-full !bg-white dark:!bg-zinc-900 border border-separator/70 shadow-sm"
                  >
                    <Tabs.Tab
                      id="program"
                      className="gap-1.5 text-xs font-semibold whitespace-nowrap data-[selected=true]:text-white"
                    >
                      <AppIcon
                        icon={Layers01Icon}
                        size={13}
                        className="shrink-0"
                      />
                      Programs ({totalCount})
                      <Tabs.Indicator className="!bg-accent" />
                    </Tabs.Tab>
                    <Tabs.Tab
                      id="agency"
                      className="gap-1.5 text-xs font-semibold whitespace-nowrap data-[selected=true]:text-white"
                    >
                      <AppIcon
                        icon={Building03Icon}
                        size={13}
                        className="shrink-0"
                      />
                      Agencies ({totalAgencyCount})
                      <Tabs.Indicator className="!bg-accent" />
                    </Tabs.Tab>
                  </Tabs.List>
                </Tabs.ListContainer>
              </Tabs>
            )}

            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <ProgramFilterBar />
              </div>
              {(isSupportingView ||
                (isAgencyMode
                  ? agencies.length !== totalAgencyCount
                  : priorityPrograms.length !== totalCount)) && (
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={resetFilters}
                  className="h-11 shrink-0 gap-1.5 rounded-xl px-3 text-xs font-semibold active:scale-95"
                >
                  <AppIcon icon={RefreshIcon} size={14} />
                  Reset
                </Button>
              )}
            </div>
          </div>

          {/* Expanded Scrollable List */}
          <ScrollShadow className="flex-1 overflow-y-auto p-2.5 no-scrollbar touch-scroll">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-xl bg-foreground/8"
                  />
                ))}
              </div>
            ) : isAgencyMode ? (
              agencies.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <p className="text-xs font-semibold text-foreground">
                    No matching agencies
                  </p>
                  <p className="mt-1 text-[11px] text-muted">
                    Try adjusting your search query or active filters.
                  </p>
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={resetFilters}
                    className="mt-3 rounded-xl text-xs"
                  >
                    Show All Agencies
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {agencies.map((agency) => (
                    <AgencyCard
                      key={agency.agencyCode}
                      agency={agency}
                      isSelected={selectedAgencyCode === agency.agencyCode}
                      isHovered={hoveredAgencyCode === agency.agencyCode}
                      onSelect={() => handleToggleAgency(agency)}
                      onHoverChange={(hovered) =>
                        setHoveredAgency(hovered ? agency.agencyCode : null)
                      }
                    />
                  ))}
                </div>
              )
            ) : programs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <p className="text-xs font-semibold text-foreground">
                  No matching programs
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Try adjusting your search query or active filters.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={resetFilters}
                  className="mt-3 rounded-xl text-xs"
                >
                  Show All Programs
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {priorityPrograms.map((program) => (
                  <ProgramCard
                    key={program.id}
                    program={program}
                    isSelected={selectedProgramId === program.id}
                    isHovered={hoveredProgramId === program.id}
                    onSelect={() => handleToggleProgram(program)}
                    onHoverChange={(hovered) =>
                      setHoveredProgram(hovered ? program.id : null)
                    }
                  />
                ))}

                {hasBothGroups && (
                  <div className="my-1 flex items-center gap-2 px-1">
                    <div className="h-px flex-1 bg-separator/80" />
                    <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-muted">
                      Supporting Initiatives
                    </span>
                    <div className="h-px flex-1 bg-separator/80" />
                  </div>
                )}

                {supportingPrograms.map((program) => (
                  <ProgramCard
                    key={program.id}
                    program={program}
                    isSelected={selectedProgramId === program.id}
                    isHovered={hoveredProgramId === program.id}
                    onSelect={() => handleToggleProgram(program)}
                    onHoverChange={(hovered) =>
                      setHoveredProgram(hovered ? program.id : null)
                    }
                  />
                ))}
              </div>
            )}
          </ScrollShadow>

          {updatedAtLabel && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-separator/60 px-3.5 py-2.5 select-none">
              <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/8 px-3 py-1 text-xs font-medium text-foreground/85">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="truncate">Updated: {updatedAtLabel}</span>
              </span>
              <span className="shrink-0 rounded-full border border-separator/70 bg-default/50 px-2.5 py-1 text-[11px] font-medium text-muted">
                SQLite
              </span>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Collapsed Slim 68px Rail Header */}
          <div className="flex flex-col items-center gap-1.5 border-b border-separator/70 py-2.5 px-2 select-none">
            <Button
              size="sm"
              isIconOnly
              variant="secondary"
              aria-label="Expand Sidebar"
              onPress={toggleSidebar}
              className="h-11 w-11 rounded-xl active:scale-95"
            >
              <AppIcon icon={SidebarLeftIcon} size={18} />
            </Button>
            {!isFieldMode && (
              <Button
                size="sm"
                isIconOnly
                variant="ghost"
                aria-label={
                  isAgencyMode
                    ? "Agency Mode (click for Programs)"
                    : "Program Mode (click for Agencies)"
                }
                onPress={() => setSidebarMode(isAgencyMode ? "program" : "agency")}
                className="h-8 w-11 rounded-lg text-muted hover:text-foreground active:scale-95"
              >
                <AppIcon
                  icon={isAgencyMode ? Building03Icon : Layers01Icon}
                  size={14}
                />
              </Button>
            )}
            <span className="font-mono text-[10px] font-bold text-muted">
              {isAgencyMode
                ? `${agencies.length}/${totalAgencyCount}`
                : `${isSupportingView ? supportingPrograms.length : priorityPrograms.length}/${totalCount}`}
            </span>
          </div>

          {/* Collapsed Slim Rail Icons */}
          <ScrollShadow className="flex-1 overflow-y-auto py-2.5 px-1.5 no-scrollbar touch-scroll select-none">
            <div className="flex flex-col items-center gap-2">
              {isAgencyMode
                ? agencies.map((agency) => {
                    const isSelected = selectedAgencyCode === agency.agencyCode;
                    const isHovered = hoveredAgencyCode === agency.agencyCode;
                    const statusMeta = PROGRAM_STATUS_META[agency.status];

                    return (
                      <Tooltip key={agency.agencyCode} delay={150}>
                        <Tooltip.Trigger
                          aria-label={`${agency.agencyCode} · ${agency.name} — Actual ${agency.progress.toFixed(1)}%`}
                          onClick={() => handleToggleAgency(agency)}
                          onPointerEnter={(e) => {
                            if (e.pointerType === "mouse") {
                              setHoveredAgency(agency.agencyCode);
                            }
                          }}
                          onPointerLeave={(e) => {
                            if (e.pointerType === "mouse") {
                              setHoveredAgency(null);
                            }
                          }}
                          className={cn(
                            "group relative flex min-h-12 w-12 flex-col items-center justify-center gap-1 rounded-2xl border py-1.5 transition-all cursor-pointer outline-none active:scale-95",
                            "bg-surface/65 hover:bg-surface",
                            isSelected
                              ? "border-accent bg-surface shadow-sm ring-2 ring-accent/25"
                              : isHovered
                                ? "border-accent/50"
                                : "border-transparent",
                          )}
                        >
                          <span className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 shadow-xs transition-transform group-hover:scale-105">
                            <AppIcon icon={Building03Icon} size={15} />
                            <span
                              className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface"
                              style={{ backgroundColor: statusMeta.dotHex }}
                            />
                          </span>
                          <span className="font-mono text-[9px] font-bold leading-none text-foreground/85">
                            {agency.agencyCode}
                          </span>
                        </Tooltip.Trigger>
                        <Tooltip.Content
                          showArrow
                          placement="right"
                          offset={10}
                          className="max-w-[230px] rounded-xl border border-separator/80 bg-white px-3 py-2 text-foreground shadow-lg dark:bg-zinc-900"
                        >
                          <Tooltip.Arrow />
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-bold tracking-wide text-muted uppercase">
                                {agency.agencyCode}
                              </span>
                              <span className="rounded-full border border-separator/80 bg-background/80 px-1.5 py-0.5 text-[9px] font-semibold leading-none text-muted">
                                {agency.programCount} Prog · {agency.provinceCount} Prov
                              </span>
                            </div>
                            <p className="text-xs font-bold leading-snug text-foreground">
                              {agency.name}
                            </p>
                            <div className="flex items-center justify-between gap-3 pt-0.5 font-mono text-[10px] text-muted tabular-nums">
                              <span>
                                {formatCurrencyCompact(agency.budgetAmount)}
                              </span>
                              <span className="flex items-center gap-1 font-bold text-foreground">
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: statusMeta.dotHex }}
                                />
                                {agency.progress.toFixed(1)}%
                              </span>
                            </div>
                          </div>
                        </Tooltip.Content>
                      </Tooltip>
                    );
                  })
                : programs.map((program, idx) => {
                    const isFirstSupporting =
                      hasBothGroups &&
                      program.isSupporting &&
                      !programs[idx - 1]?.isSupporting;
                    const isSelected = selectedProgramId === program.id;
                    const isHovered = hoveredProgramId === program.id;
                    const statusMeta = PROGRAM_STATUS_META[program.status];
                    const categoryMeta = PROGRAM_CATEGORY_META[program.category];
                    const icon = getProgramIcon(
                      program.rawCode,
                      program.category,
                    );

                    return (
                      <div
                        key={program.id}
                        className="flex flex-col items-center gap-2"
                      >
                        {isFirstSupporting && (
                          <div className="my-0.5 h-px w-8 bg-separator/80" />
                        )}
                        <Tooltip delay={150}>
                          <Tooltip.Trigger
                            aria-label={`${program.code} · ${program.name} — Actual ${program.progress.toFixed(1)}%`}
                            onClick={() => handleToggleProgram(program)}
                            onPointerEnter={(e) => {
                              if (e.pointerType === "mouse") {
                                setHoveredProgram(program.id);
                              }
                            }}
                            onPointerLeave={(e) => {
                              if (e.pointerType === "mouse") {
                                setHoveredProgram(null);
                              }
                            }}
                            className={cn(
                              "group relative flex min-h-12 w-12 flex-col items-center justify-center gap-1 rounded-2xl border py-1.5 transition-all cursor-pointer outline-none active:scale-95",
                              "bg-surface/65 hover:bg-surface",
                              isSelected
                                ? "border-accent bg-surface shadow-sm ring-2 ring-accent/25"
                                : isHovered
                                  ? "border-accent/50"
                                  : "border-transparent",
                            )}
                          >
                            <span
                              className={cn(
                                "relative flex h-8 w-8 items-center justify-center rounded-xl border shadow-xs transition-transform group-hover:scale-105",
                                categoryMeta.softBadgeClass,
                              )}
                            >
                              <AppIcon icon={icon} size={15} />
                              <span
                                className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-surface"
                                style={{ backgroundColor: statusMeta.dotHex }}
                              />
                            </span>
                            <span className="font-mono text-[9px] font-bold leading-none text-foreground/85">
                              {program.code}
                            </span>
                          </Tooltip.Trigger>
                          <Tooltip.Content
                            showArrow
                            placement="right"
                            offset={10}
                            className="max-w-[230px] rounded-xl border border-separator/80 bg-white px-3 py-2 text-foreground shadow-lg dark:bg-zinc-900"
                          >
                            <Tooltip.Arrow />
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-[10px] font-bold tracking-wide text-muted uppercase">
                                  {program.code}
                                </span>
                                <span
                                  className={cn(
                                    "rounded-full border px-1.5 py-0.5 text-[9px] font-semibold leading-none",
                                    categoryMeta.softBadgeClass,
                                  )}
                                >
                                  {categoryMeta.shortLabel}
                                </span>
                              </div>
                              <p className="text-xs font-bold leading-snug text-foreground">
                                {program.name}
                              </p>
                              <div className="flex items-center justify-between gap-3 pt-0.5 font-mono text-[10px] text-muted tabular-nums">
                                <span>
                                  {formatCurrencyCompact(program.budgetAmount)}
                                </span>
                                <span className="flex items-center gap-1 font-bold text-foreground">
                                  <span
                                    className="h-1.5 w-1.5 rounded-full"
                                    style={{ backgroundColor: statusMeta.dotHex }}
                                  />
                                  {program.progress.toFixed(1)}%
                                </span>
                              </div>
                            </div>
                          </Tooltip.Content>
                        </Tooltip>
                      </div>
                    );
                  })}
            </div>
          </ScrollShadow>
        </>
      )}
    </aside>
  );
}
