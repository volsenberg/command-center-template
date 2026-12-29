import { Button, Chip, ProgressBar, ScrollShadow } from "@heroui/react";
import {
  ArrowDown01Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Building03Icon,
  Cancel01Icon,
  Location01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { AppIcon } from "@/core/components/AppIcon";
import { cn } from "@/core/utils/cn";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";
import {
  formatCurrencyCompact,
  getStatusFromActualPct,
  PROGRAM_CATEGORY_META,
  PROGRAM_STATUS_META,
} from "../data/category-meta";
import { useProvinceOutputs } from "../hooks/useProvinceOutputs";
import type {
  AgencyProgramSlice,
  AgencySummary,
  ContractSummary,
  DistrictMapSummary,
  FieldSourceSummary,
  FundingSourceSlice,
  PriorityProgram,
  ProvinceMapSummary,
} from "../types";
import { getProgramIcon } from "../utils/category-icons";
import { DetailPanelShell } from "./detail-panel/DetailPanelShell";
import { OutputsListModal } from "./OutputsListModal";
import { YearComparisonChart } from "./YearComparisonChart";

interface ProgramDetailPanelProps {
  program: PriorityProgram | null;
  agency: AgencySummary | null;
  agencies: AgencySummary[];
  province: ProvinceMapSummary | null;
  districts: DistrictMapSummary[];
  selectedDistrict: DistrictMapSummary | null;
  isLoadingDistricts: boolean;
  provinceSourceSummary: FieldSourceSummary | null;
  fundingSources: FundingSourceSlice[];
  activeYear: string;
  isFieldMode: boolean;
  variant?: "desktop" | "mobile";
}

function ExpandableToggleButton({
  expanded,
  totalCount,
  itemLabel,
  onToggle,
}: {
  expanded: boolean;
  totalCount: number;
  itemLabel: string;
  onToggle: () => void;
}) {
  if (totalCount <= 5) return null;
  return (
    <Button
      size="sm"
      variant="secondary"
      aria-expanded={expanded}
      onPress={onToggle}
      className="mt-2.5 h-10 w-full justify-between rounded-xl px-3.5 text-xs font-semibold active:scale-[0.985]"
    >
      <span>
        {expanded ? "Show Top 5" : `Show All ${itemLabel} (${totalCount})`}
      </span>
      <AppIcon
        icon={ArrowDown01Icon}
        size={15}
        className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
      />
    </Button>
  );
}

function SectionDivider({ label, meta }: { label: string; meta?: string }) {
  return (
    <div
      title={meta ? `${label} · ${meta}` : label}
      className="mb-2 flex min-w-0 items-center gap-2 px-1 select-none"
    >
      <div className="h-px min-w-2 flex-1 bg-separator/80" />
      <div className="flex min-w-0 items-center gap-1 font-mono text-[10px] xl:text-[11px] font-bold uppercase tracking-wide xl:tracking-wider text-muted">
        <span className="truncate">{label}</span>
        {meta && <span className="shrink-0 whitespace-nowrap">· {meta}</span>}
      </div>
      <div className="h-px min-w-2 flex-1 bg-separator/80" />
    </div>
  );
}

function DetailPanelHeaderActions({
  onHide,
  onClose,
  closeLabel,
  showHide = true,
}: {
  onHide: () => void;
  onClose: () => void;
  closeLabel: string;
  showHide?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <Button
        size="sm"
        isIconOnly
        variant="ghost"
        aria-label={closeLabel}
        onPress={onClose}
        className="h-11 w-11 rounded-xl bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400 dark:hover:bg-rose-500/25 active:scale-95"
      >
        <AppIcon icon={Cancel01Icon} size={18} />
      </Button>
      {showHide && (
        <Button
          size="sm"
          isIconOnly
          variant="ghost"
          aria-label="Hide detail panel"
          onPress={onHide}
          className="h-11 w-11 rounded-xl bg-accent/12 text-accent hover:bg-accent/20 dark:bg-accent/15 dark:hover:bg-accent/25 active:scale-95"
        >
          <AppIcon icon={ArrowRight01Icon} size={18} />
        </Button>
      )}
    </div>
  );
}

function ContractCard({ summary }: { summary: ContractSummary }) {
  const disbursedPct =
    summary.contractAmount > 0
      ? ((summary.disbursedAmount / summary.contractAmount) * 100).toFixed(1)
      : "0.0";
  return (
    <div className="rounded-2xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3.5 shadow-2xs space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          Contract Performance
        </span>
        <span className="font-mono text-[10px] font-semibold text-muted">
          {summary.totalContracts} contracts · {disbursedPct}%
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-[11px]">
        <div>
          <span className="text-muted">Contracted</span>
          <p className="font-mono font-bold text-foreground">
            {formatCurrencyCompact(summary.contractAmount)}
          </p>
        </div>
        <div>
          <span className="text-muted">Disbursed</span>
          <p className="font-mono font-bold text-foreground">
            {formatCurrencyCompact(summary.disbursedAmount)}
          </p>
        </div>
        <div>
          <span className="text-muted">Outstanding</span>
          <p className="font-mono font-bold text-foreground">
            {formatCurrencyCompact(summary.outstandingAmount)}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-1 text-[10px] pt-1 border-t border-separator/60">
        <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-400">
          On Time: {summary.onTimeCount}
        </span>
        <span className="rounded-md bg-amber-500/12 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-400">
          Pending: {summary.pendingCount}
        </span>
        <span className="rounded-md bg-rose-500/12 px-2 py-0.5 font-semibold text-rose-700 dark:text-rose-400">
          Delayed: {summary.delayedCount}
        </span>
      </div>
    </div>
  );
}

function BeneficiaryReachSection({
  items,
}: {
  items: Array<{ code: string; name: string; unit?: string; count: number }>;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <SectionDivider
        label="Beneficiary Reach"
        meta={`${items.length} ${items.length === 1 ? "output" : "outputs"}`}
      />
      <div className="space-y-2">
        {items.slice(0, 5).map((item) => (
          <div
            key={item.code}
            className="rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground">
                {item.name}
              </p>
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                <AppIcon icon={UserGroupIcon} size={11} />
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[13px] font-bold text-foreground/90 tabular-nums">
              {item.count.toLocaleString("en-US")}{" "}
              <span className="text-[11px] font-normal text-muted">
                {item.unit || "beneficiaries"}
              </span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function FieldSourceBreakdownCard({
  label,
  totalActualAmount,
  sourceSummary,
  defaultExpanded = false,
}: {
  label: string;
  totalActualAmount: number;
  sourceSummary: FieldSourceSummary | null;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const selectedSourceProvinceCode = useCommandCenterStore(
    (s) => s.selectedSourceProvinceCode,
  );
  const selectSourceProvince = useCommandCenterStore(
    (s) => s.selectSourceProvince,
  );

  const localAmt = sourceSummary?.localAmount ?? 0;
  const inflowAmt = sourceSummary?.inflowAmount ?? 0;
  const sumAmt = localAmt + inflowAmt;
  const localPct = sumAmt > 0 ? (localAmt / sumAmt) * 100 : 0;
  const inflowPct = sumAmt > 0 ? (inflowAmt / sumAmt) * 100 : 0;
  const inflowSources = sourceSummary?.sources ?? [];
  const activeSource = selectedSourceProvinceCode
    ? inflowSources.find((s) => s.provinceCode === selectedSourceProvinceCode) ??
      null
    : null;

  return (
    <div className="rounded-2xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3.5 shadow-2xs">
      <span className="text-xs font-medium text-muted">{label}</span>
      <p className="mt-1 font-mono text-lg font-bold text-foreground">
        {formatCurrencyCompact(totalActualAmount)}
      </p>

      {sourceSummary && sumAmt > 0 && (
        <div className="mt-3 space-y-2">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-background/80">
            {localPct > 0 && (
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{ width: `${localPct}%` }}
              />
            )}
            {inflowPct > 0 && (
              <div
                className="h-full bg-sky-500 transition-all"
                style={{ width: `${inflowPct}%` }}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-muted">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                <span className="truncate">Local Units</span>
              </div>
              <p className="mt-0.5 font-mono text-[13px] font-bold text-foreground tabular-nums">
                {formatCurrencyCompact(localAmt)}{" "}
                <span className="text-xs font-normal text-muted">
                  ({localPct.toFixed(0)}%)
                </span>
              </p>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-muted">
                <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                <span className="truncate">Other Regions</span>
              </div>
              <p className="mt-0.5 font-mono text-[13px] font-bold text-foreground tabular-nums">
                {formatCurrencyCompact(inflowAmt)}{" "}
                <span className="text-xs font-normal text-muted">
                  ({inflowPct.toFixed(0)}%)
                </span>
              </p>
            </div>
          </div>

          {inflowSources.length > 0 && (
            <div className="border-t border-separator/60 pt-2.5">
              <Button
                size="sm"
                variant="secondary"
                aria-expanded={expanded}
                onPress={() => setExpanded((prev) => !prev)}
                className="h-10 w-full justify-between rounded-xl px-3 text-xs font-semibold active:scale-[0.985]"
              >
                <span>Funding Origin Hubs ({inflowSources.length})</span>
                <AppIcon
                  icon={ArrowDown01Icon}
                  size={15}
                  className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
                />
              </Button>
              {activeSource && (
                <div className="mt-2 flex min-h-11 items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs">
                  <span className="flex min-w-0 items-center gap-2 font-semibold text-sky-700 dark:text-sky-300">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                    <span className="truncate">
                      Flow from {activeSource.provinceName}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => selectSourceProvince(null)}
                    className="min-h-9 shrink-0 rounded-lg bg-sky-500/15 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-500/25 active:scale-95 dark:text-sky-300 cursor-pointer"
                  >
                    Show All
                  </button>
                </div>
              )}
              {expanded && (
                <div
                  className={cn(
                    "mt-2 space-y-2 pr-0.5",
                    !defaultExpanded &&
                      "max-h-56 overflow-y-auto no-scrollbar touch-scroll",
                  )}
                >
                  {inflowSources.map((src) => {
                    const pct =
                      sumAmt > 0 ? (src.actualAmount / sumAmt) * 100 : 0;
                    const isSelected =
                      selectedSourceProvinceCode === src.provinceCode;
                    return (
                      <button
                        key={src.provinceCode}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectSourceProvince(src.provinceCode)}
                        className={cn(
                          "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition-all cursor-pointer active:scale-[0.985]",
                          isSelected
                            ? "border border-sky-500/60 bg-sky-500/12 text-sky-900 dark:text-sky-100 shadow-2xs"
                            : "border border-transparent bg-background/60 hover:bg-background/95 hover:border-separator/70",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={cn(
                              "h-2 w-2 shrink-0 rounded-full transition-colors",
                              isSelected ? "bg-sky-500" : "bg-muted/40",
                            )}
                          />
                          <span className="truncate font-medium text-foreground">
                            {src.provinceName}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-[11px] font-bold text-foreground tabular-nums">
                          {formatCurrencyCompact(src.actualAmount)}{" "}
                          <span className="font-normal text-muted">
                            ({pct.toFixed(1)}%)
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ProgramDetailPanel({
  program,
  agency,
  agencies,
  province,
  districts,
  selectedDistrict,
  isLoadingDistricts,
  provinceSourceSummary,
  activeYear,
  isFieldMode,
  variant = "desktop",
}: ProgramDetailPanelProps) {
  const isDetailPanelHidden = useCommandCenterStore(
    (s) => s.isDetailPanelHidden,
  );
  const toggleDetailPanelHidden = useCommandCenterStore(
    (s) => s.toggleDetailPanelHidden,
  );
  const isDetailPanelExpanded = useCommandCenterStore(
    (s) => s.isDetailPanelExpanded,
  );
  const toggleDetailPanelExpanded = useCommandCenterStore(
    (s) => s.toggleDetailPanelExpanded,
  );
  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const programFromProvince = useCommandCenterStore(
    (s) => s.programFromProvince,
  );
  const agencyFromProgram = useCommandCenterStore((s) => s.agencyFromProgram);
  const selectProvince = useCommandCenterStore((s) => s.selectProvince);
  const selectDistrict = useCommandCenterStore((s) => s.selectDistrict);
  const setHoveredDistrict = useCommandCenterStore((s) => s.setHoveredDistrict);
  const selectProgram = useCommandCenterStore((s) => s.selectProgram);
  const selectAgency = useCommandCenterStore((s) => s.selectAgency);
  const clearDistrictSelection = useCommandCenterStore(
    (s) => s.clearDistrictSelection,
  );
  const clearProvinceSelection = useCommandCenterStore(
    (s) => s.clearProvinceSelection,
  );
  const clearSelection = useCommandCenterStore((s) => s.clearSelection);

  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({});
  const [isOutputsModalOpen, setIsOutputsModalOpen] = useState(false);

  const isSectionExpanded = (key: string) => Boolean(expandedSections[key]);
  const toggleSection = (key: string) =>
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const { provinceOutputs, districtSourceSummary, isLoadingOutputs } =
    useProvinceOutputs({
      mode: isFieldMode ? "field" : "office",
      activeYear,
      provinceCode: province?.provinceCode,
      programName: program?.name,
      agencyCode: agency?.agencyCode,
      selectedCategory,
      districtCode: selectedDistrict?.districtCode,
    });

  // Resolve Program × Agency slice when both are active
  const agencyProgramSlice = useMemo<AgencyProgramSlice | null>(() => {
    if (!program || !agency) return null;
    return agency.programs.find((p) => p.programId === program.id) ?? null;
  }, [program, agency]);

  const effectiveProgram = useMemo<PriorityProgram | null>(() => {
    if (!program) return null;
    if (!agencyProgramSlice) return program;
    return {
      ...program,
      budgetAmount: agencyProgramSlice.budgetAmount,
      actualAmount: agencyProgramSlice.actualAmount,
      heldAmount: agencyProgramSlice.heldAmount,
      progress: agencyProgramSlice.actualPct,
      status: getStatusFromActualPct(agencyProgramSlice.actualPct),
      provinceCount: agencyProgramSlice.provinceCount,
      districtCount: agencyProgramSlice.districtCount,
      unitCount: agencyProgramSlice.unitCount,
      provinces: agencyProgramSlice.provinces,
      topOutputs: agencyProgramSlice.topOutputs,
    };
  }, [program, agencyProgramSlice]);

  // Agencies executing the currently selected program
  const programAgencies = useMemo(() => {
    if (!program || agency) return [];
    const list: Array<{ agency: AgencySummary; slice: AgencyProgramSlice }> = [];
    for (const ag of agencies) {
      const slice = ag.programs.find((p) => p.programId === program.id);
      if (slice) list.push({ agency: ag, slice });
    }
    return list.sort((a, b) =>
      isFieldMode
        ? b.slice.actualAmount - a.slice.actualAmount
        : b.slice.budgetAmount - a.slice.budgetAmount,
    );
  }, [program, agency, agencies, isFieldMode]);

  const embedded = variant === "mobile";
  const hasSelection = Boolean(program || agency || province);
  if (!hasSelection) return null;

  // Priority: District > Province > Program (including Program × Agency) > Agency
  const activeMode = selectedDistrict
    ? "district"
    : province
      ? "province"
      : effectiveProgram
        ? "program"
        : "agency";

  const title =
    activeMode === "district"
      ? selectedDistrict!.districtName
      : activeMode === "province"
        ? province!.provinceName
        : activeMode === "agency"
          ? agency!.name
          : effectiveProgram!.name;

  const subtitle =
    activeMode === "district"
      ? `${province?.provinceName ?? ""} · ${
          isFieldMode
            ? `${selectedDistrict!.programCount} ${selectedDistrict!.programCount === 1 ? "Program" : "Programs"}`
            : `${selectedDistrict!.unitCount} Units`
        }`
      : activeMode === "province"
        ? `${province!.programCount} ${province!.programCount === 1 ? "Program" : "Programs"} · FY ${activeYear}`
        : activeMode === "agency"
          ? `${agency!.agencyCode} · ${agency!.programCount} Programs · ${agency!.provinceCount} Provinces`
          : `${effectiveProgram!.code} · ${effectiveProgram!.leadAgency}`;

  const dotHex = selectedDistrict
    ? PROGRAM_STATUS_META[selectedDistrict.status].dotHex
    : province
      ? PROGRAM_STATUS_META[province.status].dotHex
      : effectiveProgram
        ? PROGRAM_CATEGORY_META[effectiveProgram.category].badgeHex
        : agency
          ? PROGRAM_STATUS_META[agency.status].dotHex
          : "#2563eb";

  if (!embedded && isDetailPanelHidden) {
    return (
      <div className="pointer-events-auto flex shrink-0 self-start items-center gap-1 rounded-2xl hud-glass p-1.5 select-none">
        <Button
          size="sm"
          variant="ghost"
          onPress={toggleDetailPanelHidden}
          aria-label="Show detail panel"
          className="h-auto min-h-11 gap-2.5 rounded-xl px-3 py-1.5 text-left active:scale-95"
        >
          <AppIcon icon={ArrowLeft01Icon} size={15} className="shrink-0 text-muted" />
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ backgroundColor: dotHex }}
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="max-w-[175px] truncate text-xs font-bold text-foreground">
              {title}
            </span>
            <span className="truncate text-[10px] font-medium text-accent">
              Click to open info panel
            </span>
          </span>
        </Button>
        <Button
          size="sm"
          isIconOnly
          variant="ghost"
          aria-label="Close selection"
          onPress={clearSelection}
          className="h-11 w-11 shrink-0 rounded-xl bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400 dark:hover:bg-rose-500/25 active:scale-95"
        >
          <AppIcon icon={Cancel01Icon} size={17} />
        </Button>
      </div>
    );
  }

  const activeSourceSummary =
    selectedDistrict && districtSourceSummary
      ? districtSourceSummary
      : provinceSourceSummary;

  const isExpandedDesktop = !embedded && isDetailPanelExpanded;

  const canBackToDistrict = Boolean(
    activeMode === "district" && program && programFromProvince,
  );

  const backBarProps: {
    label: string;
    onPress: () => void;
    rightBadge?: string;
  } | null =
    activeMode === "district" && selectedDistrict && province
      ? canBackToDistrict
        ? {
            label: `Back to ${selectedDistrict.districtName}`,
            onPress: () => selectProgram(null),
            rightBadge: program?.code,
          }
        : {
            label: `Back to ${province.provinceShortName}`,
            onPress: () => clearDistrictSelection(province.coordinates),
            rightBadge: program?.code ?? `FY ${activeYear}`,
          }
      : activeMode === "province" && programFromProvince && program && province
        ? {
            label: `Back to All Programs in ${province.provinceShortName}`,
            onPress: () => selectProgram(null),
            rightBadge: program.code,
          }
        : activeMode === "province" && (program || agency)
          ? {
              label: program
                ? `Back to ${program.code}`
                : `Back to ${agency!.agencyCode}`,
              onPress: clearProvinceSelection,
              rightBadge: `FY ${activeYear}`,
            }
          : activeMode === "program" && agency && agencyProgramSlice && program
            ? {
                label: agencyFromProgram
                  ? `Back to ${program.code} · ${program.shortName}`
                  : `Back to ${agency.agencyCode} · ${agency.name}`,
                onPress: agencyFromProgram
                  ? () =>
                      selectAgency(
                        null,
                        program.provinceCount <= 1
                          ? program.primaryCoordinates
                          : undefined,
                      )
                  : () =>
                      selectProgram(
                        null,
                        agency.provinceCount <= 1
                          ? agency.primaryCoordinates
                          : undefined,
                      ),
              }
            : null;

  const headerCloseAction =
    activeMode === "district" && province
      ? () => clearDistrictSelection(province.coordinates)
      : clearSelection;

  const beneficiaryItems =
    isFieldMode && (activeMode === "province" || activeMode === "district")
      ? provinceOutputs
          .filter((o) => (o.beneficiaryCount ?? 0) > 0)
          .map((o) => ({
            code: o.code,
            name: o.name,
            unit: o.unit,
            count: o.beneficiaryCount ?? 0,
          }))
      : [];

  const modalOutputs =
    activeMode === "program" && effectiveProgram
      ? effectiveProgram.topOutputs
      : activeMode === "agency" && agency
        ? agency.topOutputs
        : [];
  const modalTitle =
    activeMode === "program" && effectiveProgram
      ? `${effectiveProgram.code} · ${effectiveProgram.shortName}`
      : agency?.name ?? "";
  const modalSubtitle =
    activeMode === "program" && agency
      ? agency.name
      : activeMode === "agency" && agency
        ? `${agency.agencyCode} · FY ${activeYear}`
        : `FY ${activeYear}`;

  const renderHeaderIcon = () => {
    if (activeMode === "district" || activeMode === "province") {
      const st =
        activeMode === "district" && selectedDistrict
          ? PROGRAM_STATUS_META[selectedDistrict.status]
          : PROGRAM_STATUS_META[province!.status];
      return (
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm",
            isFieldMode && "bg-emerald-600",
          )}
          style={isFieldMode ? undefined : { backgroundColor: st.dotHex }}
        >
          <AppIcon icon={Location01Icon} size={20} />
        </span>
      );
    }
    if (activeMode === "agency") {
      return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300 shadow-sm">
          <AppIcon icon={Building03Icon} size={20} />
        </span>
      );
    }
    const catMeta = PROGRAM_CATEGORY_META[effectiveProgram!.category];
    const icon = getProgramIcon(
      effectiveProgram!.rawCode,
      effectiveProgram!.category,
    );
    return (
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border shadow-sm",
          catMeta.softBadgeClass,
        )}
      >
        <AppIcon icon={icon} size={20} />
      </span>
    );
  };

  const renderHeaderBadge = () => {
    if (activeMode === "district" && selectedDistrict) {
      const st = PROGRAM_STATUS_META[selectedDistrict.status];
      return (
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-muted uppercase">
            DIST-{selectedDistrict.districtCode}
          </span>
          <Chip
            size="sm"
            variant="soft"
            color={isFieldMode ? "accent" : st.chipColor}
            className="h-5 px-2 text-[10px] font-semibold"
          >
            {isFieldMode ? "Field" : st.label}
          </Chip>
        </div>
      );
    }
    if (activeMode === "province" && province) {
      const st = PROGRAM_STATUS_META[province.status];
      return (
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-muted uppercase">
            PROV-{province.provinceCode}
          </span>
          <Chip
            size="sm"
            variant="soft"
            color={isFieldMode ? "accent" : st.chipColor}
            className="h-5 px-2 text-[10px] font-semibold"
          >
            {isFieldMode ? "Field" : st.label}
          </Chip>
        </div>
      );
    }
    if (activeMode === "agency" && agency) {
      const st = PROGRAM_STATUS_META[agency.status];
      return (
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-bold tracking-wider text-muted uppercase">
            {agency.agencyCode}
          </span>
          <Chip
            size="sm"
            variant="soft"
            color={isFieldMode ? "accent" : st.chipColor}
            className="h-5 px-2 text-[10px] font-semibold"
          >
            {isFieldMode ? "Field" : st.label}
          </Chip>
        </div>
      );
    }
    if (effectiveProgram) {
      const st = PROGRAM_STATUS_META[effectiveProgram.status];
      return (
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-semibold tracking-wider text-muted uppercase">
            {effectiveProgram.code}
          </span>
          <Chip
            size="sm"
            variant="soft"
            color={st.chipColor}
            className="h-5 px-2 text-[10px] font-semibold"
          >
            {st.label}
          </Chip>
        </div>
      );
    }
    return null;
  };

  return (
    <DetailPanelShell
      embedded={embedded}
      isExpanded={isExpandedDesktop}
      onToggleExpand={toggleDetailPanelExpanded}
      disableEscape={isOutputsModalOpen}
    >
      {/* Dedicated Top Back & Hide Bar */}
      {(backBarProps || !embedded) && (
        <div className="flex items-center gap-2 border-b border-separator/60 px-3 py-2">
          {backBarProps && (
            <Button
              size="sm"
              variant="ghost"
              onPress={backBarProps.onPress}
              className="h-10 min-w-0 flex-1 justify-center gap-1.5 rounded-xl bg-rose-500/12 px-3 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400 dark:hover:bg-rose-500/25 active:scale-95"
            >
              <AppIcon icon={ArrowLeft01Icon} size={15} className="shrink-0" />
              <span className="truncate">{backBarProps.label}</span>
            </Button>
          )}
          {!embedded && (
            <Button
              size="sm"
              variant="ghost"
              aria-label="Hide detail panel"
              onPress={toggleDetailPanelHidden}
              className="h-10 min-w-0 flex-1 justify-center gap-1.5 rounded-xl bg-accent/12 px-3 text-xs font-semibold text-accent hover:bg-accent/20 dark:bg-accent/15 dark:hover:bg-accent/25 active:scale-95"
            >
              <span className="truncate">Hide</span>
              <AppIcon icon={ArrowRight01Icon} size={15} className="shrink-0" />
            </Button>
          )}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-2.5 border-b border-separator/70 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {renderHeaderIcon()}
            <div className="min-w-0">
              {renderHeaderBadge()}
              <h2 className="mt-1 text-sm font-bold leading-snug tracking-tight text-foreground">
                {title}
              </h2>
              <p className="mt-0.5 truncate text-[11px] text-muted">
                {subtitle}
              </p>
            </div>
          </div>

          <DetailPanelHeaderActions
            onHide={toggleDetailPanelHidden}
            onClose={headerCloseAction}
            closeLabel={
              activeMode === "district"
                ? "Back to province"
                : "Close inspector"
            }
            showHide={false}
          />
        </div>

        {/* Agency context pill when viewing Program × Agency */}
        {activeMode === "program" && agency && agencyProgramSlice && (
          <div className="flex w-full min-w-0 items-center gap-1.5 rounded-xl border border-sky-200/80 bg-sky-50/90 px-2.5 py-1.5 text-[11px] font-semibold text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200">
            <AppIcon icon={Building03Icon} size={13} className="shrink-0" />
            <span className="font-mono shrink-0">{agency.agencyCode}</span>
            <span className="text-sky-500/70 shrink-0">·</span>
            <span className="min-w-0 truncate">{agency.name}</span>
          </div>
        )}
      </div>

      {/* Scrollable Body */}
      <ScrollShadow className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 no-scrollbar touch-scroll">
        <div
          className={cn(
            isExpandedDesktop
              ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start"
              : "space-y-4",
          )}
        >
          {/* 1. DISTRICT INSPECTOR */}
          {activeMode === "district" && selectedDistrict && (
            <>
              <div className="space-y-4">
                {isFieldMode ? (
                  <>
                    <FieldSourceBreakdownCard
                      key={isExpandedDesktop ? "dist-exp" : "dist-cmp"}
                      label="District Field Spend"
                      totalActualAmount={selectedDistrict.actualAmount}
                      sourceSummary={activeSourceSummary}
                      defaultExpanded={isExpandedDesktop}
                    />
                    <BeneficiaryReachSection items={beneficiaryItems} />
                  </>
                ) : (
                  <div className="rounded-2xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3.5 shadow-2xs">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-muted">
                        Budget Execution
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {selectedDistrict.actualPct.toFixed(1)}%
                      </span>
                    </div>
                    <ProgressBar
                      aria-label="District Execution"
                      value={Math.min(selectedDistrict.actualPct, 100)}
                      color={
                        PROGRAM_STATUS_META[selectedDistrict.status].chipColor
                      }
                      size="md"
                      className="w-full"
                    >
                      <ProgressBar.Track className="h-2 rounded-full">
                        <ProgressBar.Fill />
                      </ProgressBar.Track>
                    </ProgressBar>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-muted">Budget</span>
                        <p className="font-mono font-bold text-foreground">
                          {formatCurrencyCompact(selectedDistrict.budgetAmount)}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted">Actual</span>
                        <p className="font-mono font-bold text-foreground">
                          {formatCurrencyCompact(selectedDistrict.actualAmount)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {!isFieldMode && selectedDistrict.contractSummary && (
                  <ContractCard summary={selectedDistrict.contractSummary} />
                )}
              </div>

              <div
                className={cn(
                  "space-y-4",
                  isExpandedDesktop && "md:col-span-1 xl:col-span-2",
                )}
              >
                <div>
                  <SectionDivider
                    label="Top Deliverables"
                    meta={
                      isLoadingOutputs
                        ? "Loading…"
                        : provinceOutputs.length > 5
                          ? `Top 5 of ${provinceOutputs.length}`
                          : `${provinceOutputs.length}`
                    }
                  />
                  {isLoadingOutputs ? (
                    <div className="h-16 animate-pulse rounded-xl bg-foreground/8" />
                  ) : provinceOutputs.length === 0 ? (
                    <p className="text-xs text-muted px-1">
                      No deliverable records.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2">
                        {(isSectionExpanded("dist-outputs")
                          ? provinceOutputs
                          : provinceOutputs.slice(0, 5)
                        ).map((o) => (
                          <div
                            key={o.code}
                            className="rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3 shadow-2xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-semibold text-foreground/70">
                                {o.code}
                              </span>
                              <span className="font-mono text-xs font-bold text-foreground">
                                {formatCurrencyCompact(o.actualAmount)}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs font-bold text-foreground">
                              {o.name}
                            </p>
                          </div>
                        ))}
                      </div>
                      <ExpandableToggleButton
                        expanded={isSectionExpanded("dist-outputs")}
                        totalCount={provinceOutputs.length}
                        itemLabel="Deliverables"
                        onToggle={() => toggleSection("dist-outputs")}
                      />
                    </>
                  )}
                </div>

                {!program &&
                  selectedDistrict.programs &&
                  selectedDistrict.programs.length > 0 && (
                    <div>
                      <SectionDivider
                        label="Active Programs"
                        meta={
                          selectedDistrict.programs.length > 5
                            ? `Top 5 of ${selectedDistrict.programs.length}`
                            : `${selectedDistrict.programs.length}`
                        }
                      />
                      <div className="space-y-2">
                        {(isSectionExpanded("dist-programs")
                          ? selectedDistrict.programs
                          : selectedDistrict.programs.slice(0, 5)
                        ).map((p) => (
                          <button
                            key={p.programId}
                            type="button"
                            onClick={() =>
                              selectProgram(p.programId, undefined, {
                                preserveProvince: true,
                              })
                            }
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 px-3 py-2.5 text-left shadow-2xs transition-colors hover:border-accent/60 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-foreground">
                                {p.programName}
                              </p>
                              <p className="font-mono text-[10px] text-muted">
                                {p.programCode}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-xs font-bold text-foreground">
                              {formatCurrencyCompact(p.actualAmount)}
                            </span>
                          </button>
                        ))}
                      </div>
                      <ExpandableToggleButton
                        expanded={isSectionExpanded("dist-programs")}
                        totalCount={selectedDistrict.programs.length}
                        itemLabel="Programs"
                        onToggle={() => toggleSection("dist-programs")}
                      />
                    </div>
                  )}
              </div>
            </>
          )}

          {/* 2. PROVINCE INSPECTOR */}
          {activeMode === "province" && province && (
            <>
              <div className="space-y-4">
                {isFieldMode ? (
                  <>
                    <FieldSourceBreakdownCard
                      key={isExpandedDesktop ? "prov-exp" : "prov-cmp"}
                      label="Province Field Spend"
                      totalActualAmount={province.actualAmount}
                      sourceSummary={activeSourceSummary}
                      defaultExpanded={isExpandedDesktop}
                    />
                    <BeneficiaryReachSection items={beneficiaryItems} />
                  </>
                ) : (
                  <div className="rounded-2xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3.5 shadow-2xs">
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-muted">
                        Budget Execution
                      </span>
                      <span className="font-mono font-bold text-foreground">
                        {province.actualPct.toFixed(1)}%
                      </span>
                    </div>
                    <ProgressBar
                      aria-label="Province Execution"
                      value={Math.min(province.actualPct, 100)}
                      color={PROGRAM_STATUS_META[province.status].chipColor}
                      size="md"
                      className="w-full"
                    >
                      <ProgressBar.Track className="h-2 rounded-full">
                        <ProgressBar.Fill />
                      </ProgressBar.Track>
                    </ProgressBar>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-muted">Budget</span>
                        <p className="font-mono font-bold text-foreground">
                          {formatCurrencyCompact(province.budgetAmount)}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted">Actual</span>
                        <p className="font-mono font-bold text-foreground">
                          {formatCurrencyCompact(province.actualAmount)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {!isFieldMode && province.contractSummary && (
                  <ContractCard summary={province.contractSummary} />
                )}
              </div>

              <div>
                <SectionDivider
                  label="District Breakdown"
                  meta={
                    districts.length > 5
                      ? `Top 5 of ${districts.length}`
                      : `${districts.length}`
                  }
                />
                {isLoadingDistricts ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-14 animate-pulse rounded-xl bg-foreground/8"
                      />
                    ))}
                  </div>
                ) : districts.length === 0 ? (
                  <p className="text-xs text-muted px-1">
                    No district data available.
                  </p>
                ) : (
                  <>
                    <div className="space-y-2">
                      {(isSectionExpanded("prov-districts")
                        ? districts
                        : districts.slice(0, 5)
                      ).map((dist) => {
                        const st = PROGRAM_STATUS_META[dist.status];
                        const pctText = isFieldMode
                          ? `${((dist.actualAmount / Math.max(province.actualAmount, 1)) * 100).toFixed(1)}%`
                          : `${dist.actualPct.toFixed(1)}%`;
                        return (
                          <button
                            key={dist.districtCode}
                            type="button"
                            onClick={() =>
                              selectDistrict(
                                dist.districtCode,
                                dist.coordinates,
                              )
                            }
                            onPointerEnter={(e) => {
                              if (e.pointerType === "mouse") {
                                setHoveredDistrict(dist.districtCode);
                              }
                            }}
                            onPointerLeave={(e) => {
                              if (e.pointerType === "mouse") {
                                setHoveredDistrict(null);
                              }
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 px-3 py-2.5 text-left shadow-2xs transition-all hover:border-accent/60 cursor-pointer active:scale-[0.985]"
                          >
                            <span className="flex min-w-0 flex-1 items-center gap-2 text-xs font-bold text-foreground">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: isFieldMode
                                    ? "#10b981"
                                    : st.dotHex,
                                }}
                              />
                              <span className="truncate">
                                {dist.districtName}
                              </span>
                            </span>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="rounded-lg border border-separator/80 bg-background/80 px-2 py-1 font-mono text-[11px] font-bold text-foreground tabular-nums whitespace-nowrap">
                                {formatCurrencyCompact(dist.actualAmount)}
                              </span>
                              <span className="min-w-[48px] rounded-lg bg-accent/12 px-2 py-1 text-center font-mono text-[11px] font-bold text-accent tabular-nums whitespace-nowrap">
                                {pctText}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <ExpandableToggleButton
                      expanded={isSectionExpanded("prov-districts")}
                      totalCount={districts.length}
                      itemLabel="Districts"
                      onToggle={() => toggleSection("prov-districts")}
                    />
                  </>
                )}
              </div>

              <div>
                {program ? (
                  <>
                    <SectionDivider
                      label={`Deliverables · ${program.code}`}
                      meta={
                        isLoadingOutputs
                          ? "Loading…"
                          : provinceOutputs.length > 5
                            ? `Top 5 of ${provinceOutputs.length}`
                            : `${provinceOutputs.length}`
                      }
                    />
                    {isLoadingOutputs ? (
                      <div className="space-y-2">
                        {[1, 2, 3].map((n) => (
                          <div
                            key={n}
                            className="h-16 animate-pulse rounded-xl bg-foreground/8"
                          />
                        ))}
                      </div>
                    ) : provinceOutputs.length === 0 ? (
                      <p className="rounded-xl border border-separator/60 bg-background/50 p-3 text-center text-[11px] text-muted">
                        No deliverables for this program in{" "}
                        {province.provinceShortName}.
                      </p>
                    ) : (
                      <>
                        <div className="space-y-2">
                          {(isSectionExpanded("prov-outputs")
                            ? provinceOutputs
                            : provinceOutputs.slice(0, 5)
                          ).map((o) => {
                            const hasBudget =
                              !isFieldMode &&
                              o.budgetAmount != null &&
                              o.budgetAmount > 0;
                            const pct = o.actualPct ?? 0;
                            const st =
                              PROGRAM_STATUS_META[getStatusFromActualPct(pct)];
                            return (
                              <div
                                key={o.code}
                                className="rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3 shadow-2xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[11px] font-semibold text-foreground/70">
                                    {o.code}
                                  </span>
                                  {o.unitCount > 0 && (
                                    <span className="rounded-full border border-separator/80 bg-background/80 px-2 py-0.5 text-[10px] font-semibold text-muted">
                                      {o.unitCount}{" "}
                                      {o.unitCount === 1 ? "unit" : "units"}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 line-clamp-2 text-xs font-bold text-foreground">
                                  {o.name}
                                </p>
                                <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                                  <span className="font-mono font-bold text-foreground">
                                    {formatCurrencyCompact(o.actualAmount)}
                                    {hasBudget && (
                                      <span className="font-normal text-muted">
                                        {" "}
                                        /{" "}
                                        {formatCurrencyCompact(o.budgetAmount!)}
                                      </span>
                                    )}
                                  </span>
                                  {hasBudget ? (
                                    <Chip
                                      size="sm"
                                      variant="soft"
                                      color={st.chipColor}
                                      className="h-5 shrink-0 px-1.5 font-mono text-[10px] font-bold"
                                    >
                                      {pct.toFixed(1)}%
                                    </Chip>
                                  ) : (
                                    o.beneficiaryCount != null &&
                                    o.beneficiaryCount > 0 && (
                                      <span className="font-mono text-[10px] text-muted">
                                        {o.beneficiaryCount.toLocaleString(
                                          "en-US",
                                        )}{" "}
                                        reached
                                      </span>
                                    )
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <ExpandableToggleButton
                          expanded={isSectionExpanded("prov-outputs")}
                          totalCount={provinceOutputs.length}
                          itemLabel="Deliverables"
                          onToggle={() => toggleSection("prov-outputs")}
                        />
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <SectionDivider
                      label={`Programs in ${province.provinceShortName}`}
                      meta={
                        province.programs.length > 5
                          ? `Top 5 of ${province.programs.length}`
                          : `${province.programs.length}`
                      }
                    />
                    <div className="space-y-2">
                      {(isSectionExpanded("prov-programs")
                        ? province.programs
                        : province.programs.slice(0, 5)
                      ).map((p) => {
                        const catMeta = PROGRAM_CATEGORY_META[p.category];
                        const pIcon = getProgramIcon(
                          p.programRawCode,
                          p.category,
                        );
                        return (
                          <button
                            key={p.programId}
                            type="button"
                            onClick={() =>
                              selectProgram(p.programId, undefined, {
                                preserveProvince: true,
                              })
                            }
                            className={cn(
                              "w-full text-left rounded-xl border p-3 transition-all cursor-pointer active:scale-[0.985]",
                              catMeta.softCardClass,
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-muted">
                                <span
                                  className={cn(
                                    "flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
                                    catMeta.softBadgeClass,
                                  )}
                                >
                                  <AppIcon icon={pIcon} size={10} />
                                </span>
                                {p.programCode} · {catMeta.shortLabel}
                              </span>
                              <span className="font-mono text-[11px] font-bold text-foreground">
                                {isFieldMode
                                  ? formatCurrencyCompact(p.actualAmount)
                                  : `${p.actualPct.toFixed(1)}%`}
                              </span>
                            </div>
                            <p className="mt-1 line-clamp-1 text-xs font-semibold text-foreground">
                              {p.programName}
                            </p>
                            {!isFieldMode && (
                              <p className="mt-0.5 font-mono text-[10px] text-muted">
                                {formatCurrencyCompact(p.actualAmount)} /{" "}
                                {formatCurrencyCompact(p.budgetAmount)}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <ExpandableToggleButton
                      expanded={isSectionExpanded("prov-programs")}
                      totalCount={province.programs.length}
                      itemLabel="Programs"
                      onToggle={() => toggleSection("prov-programs")}
                    />
                  </>
                )}
              </div>
            </>
          )}

          {/* 3. AGENCY INSPECTOR */}
          {activeMode === "agency" && agency && (
            <>
              <div className="space-y-4">
                <div className="rounded-2xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3.5 shadow-2xs">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-muted">
                      Agency Execution
                    </span>
                    <span className="font-mono font-bold text-foreground">
                      {agency.progress.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar
                    aria-label="Agency Execution"
                    value={Math.min(agency.progress, 100)}
                    color={PROGRAM_STATUS_META[agency.status].chipColor}
                    size="md"
                    className="w-full"
                  >
                    <ProgressBar.Track className="h-2 rounded-full">
                      <ProgressBar.Fill />
                    </ProgressBar.Track>
                  </ProgressBar>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <span className="text-muted">Budget</span>
                      <p className="font-mono font-bold text-foreground">
                        {formatCurrencyCompact(agency.budgetAmount)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted">Actual</span>
                      <p className="font-mono font-bold text-foreground">
                        {formatCurrencyCompact(agency.actualAmount)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted">On Hold</span>
                      <p className="font-mono font-bold text-foreground">
                        {formatCurrencyCompact(agency.heldAmount)}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <SectionDivider
                    label="Managed Programs"
                    meta={`${agency.programs.length}`}
                  />
                  <div className="space-y-2">
                    {agency.programs.map((p) => {
                      const catMeta = PROGRAM_CATEGORY_META[p.category];
                      const pIcon = getProgramIcon(
                        p.programRawCode,
                        p.category,
                      );
                      return (
                        <button
                          key={p.programId}
                          type="button"
                          onClick={() =>
                            selectProgram(p.programId, undefined, {
                              preserveAgency: true,
                            })
                          }
                          className={cn(
                            "w-full text-left rounded-xl border p-3 transition-all cursor-pointer active:scale-[0.985]",
                            catMeta.softCardClass,
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-muted">
                              <span
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
                                  catMeta.softBadgeClass,
                                )}
                              >
                                <AppIcon icon={pIcon} size={10} />
                              </span>
                              {p.programCode} · {catMeta.shortLabel}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-foreground">
                              {p.actualPct.toFixed(1)}%
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-xs font-semibold text-foreground">
                            {p.programName}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-muted">
                            {formatCurrencyCompact(p.actualAmount)} /{" "}
                            {formatCurrencyCompact(p.budgetAmount)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {agency.topOutputs.length > 0 && (
                <div>
                  <SectionDivider
                    label="Top Deliverables"
                    meta={
                      agency.topOutputs.length > 5
                        ? `Top 5 of ${agency.topOutputs.length}`
                        : `${agency.topOutputs.length}`
                    }
                  />
                  <div className="space-y-2">
                    {agency.topOutputs.slice(0, 5).map((out) => {
                      const st =
                        PROGRAM_STATUS_META[
                          getStatusFromActualPct(out.actualPct)
                        ];
                      return (
                        <div
                          key={out.code}
                          className="rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3 shadow-2xs"
                        >
                          <span className="font-mono text-[11px] font-semibold text-foreground/70">
                            {out.code}
                          </span>
                          <p className="mt-1 line-clamp-2 text-xs font-bold text-foreground">
                            {out.name}
                          </p>
                          <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                            <span className="font-mono font-semibold text-foreground/85">
                              {formatCurrencyCompact(out.actualAmount)}{" "}
                              <span className="font-normal text-foreground/55">
                                / {formatCurrencyCompact(out.budgetAmount)}
                              </span>
                            </span>
                            <Chip
                              size="sm"
                              variant="soft"
                              color={st.chipColor}
                              className="h-5 shrink-0 px-1.5 text-[10px] font-bold"
                            >
                              {out.actualPct.toFixed(1)}%
                            </Chip>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {agency.topOutputs.length > 5 && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onPress={() => setIsOutputsModalOpen(true)}
                      className="mt-2.5 h-10 w-full rounded-xl text-xs font-semibold active:scale-[0.985]"
                    >
                      View All Deliverables ({agency.topOutputs.length})
                    </Button>
                  )}
                </div>
              )}

              <div>
                <SectionDivider
                  label="Top Provinces"
                  meta={
                    agency.provinces.length > 5
                      ? `Top 5 of ${agency.provinces.length}`
                      : `${agency.provinces.length}`
                  }
                />
                <div className="space-y-2">
                  {(isSectionExpanded("agency-provinces")
                    ? agency.provinces
                    : agency.provinces.slice(0, 5)
                  ).map((pv) => (
                    <button
                      key={pv.provinceCode}
                      type="button"
                      onClick={() =>
                        selectProvince(pv.provinceCode, pv.coordinates)
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 px-3 py-2.5 text-left shadow-2xs transition-colors hover:border-accent/60 cursor-pointer"
                    >
                      <span className="truncate text-xs font-bold text-foreground">
                        {pv.provinceName}
                      </span>
                      <span className="font-mono text-xs font-bold text-foreground">
                        {formatCurrencyCompact(pv.actualAmount)}
                      </span>
                    </button>
                  ))}
                </div>
                <ExpandableToggleButton
                  expanded={isSectionExpanded("agency-provinces")}
                  totalCount={agency.provinces.length}
                  itemLabel="Provinces"
                  onToggle={() => toggleSection("agency-provinces")}
                />
              </div>
            </>
          )}

          {/* 4. PROGRAM INSPECTOR (standalone OR Program × Agency) */}
          {activeMode === "program" && effectiveProgram && (
            <>
              <div className="space-y-4">
                <div className="rounded-2xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3.5 shadow-2xs">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-muted">
                      Execution Progress
                    </span>
                    <span className="font-mono font-bold text-foreground">
                      {effectiveProgram.progress.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar
                    aria-label="Program Execution"
                    value={Math.min(effectiveProgram.progress, 100)}
                    color={
                      PROGRAM_STATUS_META[effectiveProgram.status].chipColor
                    }
                    size="md"
                    className="w-full"
                  >
                    <ProgressBar.Track className="h-2 rounded-full">
                      <ProgressBar.Fill />
                    </ProgressBar.Track>
                  </ProgressBar>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
                    <div>
                      <span className="text-muted">Budget</span>
                      <p className="font-mono font-bold text-foreground">
                        {formatCurrencyCompact(effectiveProgram.budgetAmount)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted">Actual</span>
                      <p className="font-mono font-bold text-foreground">
                        {formatCurrencyCompact(effectiveProgram.actualAmount)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted">On Hold</span>
                      <p className="font-mono font-bold text-foreground">
                        {formatCurrencyCompact(effectiveProgram.heldAmount)}
                      </p>
                    </div>
                  </div>
                </div>

                {!isFieldMode && effectiveProgram.yearComparison.length >= 2 && (
                  <YearComparisonChart
                    items={effectiveProgram.yearComparison}
                    activeYear={activeYear}
                  />
                )}
              </div>

              <div className="space-y-4">
                {programAgencies.length > 0 && (
                  <div>
                    <SectionDivider
                      label="Executing Agencies"
                      meta={`${programAgencies.length}`}
                    />
                    <div className="space-y-2">
                      {programAgencies.map(({ agency: ag, slice }) => (
                        <button
                          key={ag.agencyCode}
                          type="button"
                          onClick={() =>
                            selectAgency(
                              ag.agencyCode,
                              slice.provinceCount <= 1
                                ? slice.provinces[0]?.coordinates
                                : undefined,
                              { preserveProgram: true },
                            )
                          }
                          className="w-full text-left rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3 shadow-2xs transition-all hover:border-accent/60 cursor-pointer active:scale-[0.985]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-muted">
                              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-md border border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-300">
                                <AppIcon icon={Building03Icon} size={10} />
                              </span>
                              {ag.agencyCode} · {slice.provinceCount} Prov
                            </span>
                            <span className="font-mono text-[11px] font-bold text-foreground">
                              {isFieldMode
                                ? `${((slice.actualAmount / Math.max(effectiveProgram.actualAmount, 1)) * 100).toFixed(1)}%`
                                : `${slice.actualPct.toFixed(1)}%`}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-1 text-xs font-semibold text-foreground">
                            {ag.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-muted">
                            {isFieldMode
                              ? `Field Spend ${formatCurrencyCompact(slice.actualAmount)}`
                              : `${formatCurrencyCompact(slice.actualAmount)} / ${formatCurrencyCompact(slice.budgetAmount)}`}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!isFieldMode && effectiveProgram.indicators.length > 0 && (
                  <div>
                    <SectionDivider
                      label="Physical Output KPIs"
                      meta={`${effectiveProgram.indicators.length}`}
                    />
                    <div className="space-y-2">
                      {effectiveProgram.indicators.map((ind) => {
                        const st =
                          PROGRAM_STATUS_META[
                            getStatusFromActualPct(ind.achievedPct)
                          ];
                        return (
                          <div
                            key={ind.name}
                            className="rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3 shadow-2xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="line-clamp-2 text-xs font-bold leading-snug text-foreground">
                                {ind.name}
                              </p>
                              <Chip
                                size="sm"
                                variant="soft"
                                color={st.chipColor}
                                className="h-5 shrink-0 px-1.5 text-[10px] font-bold tabular-nums"
                              >
                                {ind.achievedPct.toFixed(1)}%
                              </Chip>
                            </div>
                            <p className="mt-1.5 font-mono text-[11px] font-semibold text-foreground/90 tabular-nums">
                              {ind.achieved.toLocaleString("en-US")}{" "}
                              <span className="font-normal text-muted">
                                / {ind.target.toLocaleString("en-US")}{" "}
                                {ind.unit}
                              </span>
                            </p>
                            <ProgressBar
                              aria-label={ind.name}
                              value={Math.min(ind.achievedPct, 100)}
                              color={st.chipColor}
                              size="sm"
                              className="mt-1.5 w-full"
                            >
                              <ProgressBar.Track className="h-1.5 rounded-full">
                                <ProgressBar.Fill />
                              </ProgressBar.Track>
                            </ProgressBar>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {effectiveProgram.topOutputs.length > 0 && (
                  <div>
                    <SectionDivider
                      label="Key Deliverables"
                      meta={
                        effectiveProgram.topOutputs.length > 5
                          ? `Top 5 of ${effectiveProgram.topOutputs.length}`
                          : `${effectiveProgram.topOutputs.length}`
                      }
                    />
                    <div className="space-y-2">
                      {effectiveProgram.topOutputs.slice(0, 5).map((out) => {
                        const st =
                          PROGRAM_STATUS_META[
                            getStatusFromActualPct(out.actualPct)
                          ];
                        return (
                          <div
                            key={out.code}
                            className="rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 p-3 shadow-2xs"
                          >
                            <span className="font-mono text-[11px] font-semibold text-foreground/70">
                              {out.code}
                            </span>
                            <p className="mt-1 line-clamp-2 text-xs font-bold text-foreground">
                              {out.name}
                            </p>
                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                              <span className="font-mono font-semibold text-foreground/85">
                                {formatCurrencyCompact(out.actualAmount)}{" "}
                                <span className="font-normal text-foreground/55">
                                  / {formatCurrencyCompact(out.budgetAmount)}
                                </span>
                              </span>
                              <Chip
                                size="sm"
                                variant="soft"
                                color={st.chipColor}
                                className="h-5 shrink-0 px-1.5 text-[10px] font-bold"
                              >
                                {out.actualPct.toFixed(1)}%
                              </Chip>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {effectiveProgram.topOutputs.length > 5 && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onPress={() => setIsOutputsModalOpen(true)}
                        className="mt-2.5 h-10 w-full rounded-xl text-xs font-semibold active:scale-[0.985]"
                      >
                        View All Deliverables ({effectiveProgram.topOutputs.length})
                      </Button>
                    )}
                  </div>
                )}

                <div>
                  <SectionDivider
                    label="Provincial Breakdown"
                    meta={
                      effectiveProgram.provinces.length > 5
                        ? `Top 5 of ${effectiveProgram.provinces.length}`
                        : `${effectiveProgram.provinces.length}`
                    }
                  />
                  <div className="space-y-2">
                    {(isSectionExpanded("prog-provinces")
                      ? effectiveProgram.provinces
                      : effectiveProgram.provinces.slice(0, 5)
                    ).map((pv) => {
                      const pctText = isFieldMode
                        ? `${((pv.actualAmount / Math.max(effectiveProgram.actualAmount, 1)) * 100).toFixed(1)}%`
                        : `${pv.actualPct.toFixed(1)}%`;
                      const pvSt =
                        PROGRAM_STATUS_META[
                          getStatusFromActualPct(pv.actualPct)
                        ];
                      return (
                        <button
                          key={pv.provinceCode}
                          type="button"
                          onClick={() =>
                            selectProvince(pv.provinceCode, pv.coordinates)
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-xl border border-separator/80 bg-white dark:bg-zinc-900/95 px-3 py-2.5 text-left shadow-2xs transition-all hover:border-accent/60 cursor-pointer active:scale-[0.985]"
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-2 text-xs font-bold text-foreground">
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{
                                backgroundColor: isFieldMode
                                  ? "#10b981"
                                  : pvSt.dotHex,
                              }}
                            />
                            <span className="truncate">{pv.provinceName}</span>
                          </span>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <span className="rounded-lg border border-separator/80 bg-background/80 px-2 py-1 font-mono text-[11px] font-bold text-foreground tabular-nums whitespace-nowrap">
                              {formatCurrencyCompact(pv.actualAmount)}
                            </span>
                            <span className="min-w-[48px] rounded-lg bg-accent/12 px-2 py-1 text-center font-mono text-[11px] font-bold text-accent tabular-nums whitespace-nowrap">
                              {pctText}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <ExpandableToggleButton
                    expanded={isSectionExpanded("prog-provinces")}
                    totalCount={effectiveProgram.provinces.length}
                    itemLabel="Provinces"
                    onToggle={() => toggleSection("prog-provinces")}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </ScrollShadow>

      {modalOutputs.length > 0 && (
        <OutputsListModal
          isOpen={isOutputsModalOpen}
          onOpenChange={setIsOutputsModalOpen}
          title={modalTitle}
          subtitle={modalSubtitle}
          outputs={modalOutputs}
        />
      )}
    </DetailPanelShell>
  );
}
