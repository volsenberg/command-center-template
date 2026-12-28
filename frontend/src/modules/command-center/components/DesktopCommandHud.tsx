import { Button } from "@heroui/react";
import { Calendar03Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/core/components/AppIcon";
import { MapControlsHud } from "@/modules/map/components/MapControlsHud";
import {
  CategoryFilterOverlay,
  CategoryFilterRail,
} from "@/modules/programs/components/CategoryFilterRail";
import { KpiOverviewStrip } from "@/modules/programs/components/KpiOverviewStrip";
import { ProgramDetailPanel } from "@/modules/programs/components/ProgramDetailPanel";
import { ProgramListPanel } from "@/modules/programs/components/ProgramListPanel";
import type {
  AgencySummary,
  CommandCenterDataset,
  DistrictMapSummary,
  FieldSourceSummary,
  PriorityProgram,
  ProgramKpiSummary,
  ProvinceMapSummary,
} from "@/modules/programs/types";
import { useCommandCenterStore } from "../store/useCommandCenterStore";
import { TopCommandBar } from "./TopCommandBar";
import {
  MapModeDropdownButton,
  YearDropdownButton,
} from "./YearModeDropdown";

interface DesktopCommandHudProps {
  activeDataset: CommandCenterDataset;
  displayDataset: CommandCenterDataset;
  activeYear: string;
  loadingYear: string | null;
  isDatasetLoading: boolean;
  onSelectYear: (year: string) => void;
  isFieldMode: boolean;
  kpiSummary: ProgramKpiSummary;
  filteredPrograms: PriorityProgram[];
  totalBaseCount: number;
  filteredAgencies: AgencySummary[];
  totalAgencyCount: number;
  selectedProgram: PriorityProgram | null;
  selectedAgency: AgencySummary | null;
  selectedProvince: ProvinceMapSummary | null;
  districts: DistrictMapSummary[];
  selectedDistrict: DistrictMapSummary | null;
  isLoadingDistricts: boolean;
  provinceSourceSummary: FieldSourceSummary | null;
  onOpenGlossary: () => void;
  onOpenLocationSearch: () => void;
}

export function DesktopCommandHud({
  activeDataset,
  displayDataset,
  activeYear,
  loadingYear,
  isDatasetLoading,
  onSelectYear,
  isFieldMode,
  kpiSummary,
  filteredPrograms,
  totalBaseCount,
  filteredAgencies,
  totalAgencyCount,
  selectedProgram,
  selectedAgency,
  selectedProvince,
  districts,
  selectedDistrict,
  isLoadingDistricts,
  provinceSourceSummary,
  onOpenGlossary,
  onOpenLocationSearch,
}: DesktopCommandHudProps) {
  const mapViewMode = useCommandCenterStore((s) => s.mapViewMode);
  const setMapViewMode = useCommandCenterStore((s) => s.setMapViewMode);
  const clearSelection = useCommandCenterStore((s) => s.clearSelection);
  const isDetailPanelHidden = useCommandCenterStore(
    (s) => s.isDetailPanelHidden,
  );
  const isDetailPanelExpanded = useCommandCenterStore(
    (s) => s.isDetailPanelExpanded,
  );

  const hasActiveDetail = Boolean(
    selectedProgram || selectedAgency || selectedProvince,
  );
  const isExpandedDetail =
    isDetailPanelExpanded && !isDetailPanelHidden && hasActiveDetail;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 hidden md:flex flex-col justify-between gap-2.5 lg:gap-3 px-3 lg:px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* ROW 1: Top Command Bar */}
      <TopCommandBar>
        <div className="pointer-events-auto flex max-w-full min-w-0 items-center gap-2">
          <div className="2xl:hidden">
            <YearDropdownButton
              availableYears={activeDataset.availableYears}
              activeYear={activeDataset.activeYear}
              loadingYear={loadingYear}
              onSelectYear={onSelectYear}
            />
          </div>

          {activeDataset.availableYears.length > 0 && (
            <div
              role="group"
              aria-label="Filter Fiscal Year"
              className="hidden 2xl:flex h-[48px] xl:h-[56px] shrink-0 items-center gap-1 rounded-2xl hud-glass p-1 xl:p-1.5 select-none"
            >
              <span className="hidden xl:flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-muted">
                <AppIcon icon={Calendar03Icon} size={15} />
              </span>
              {activeDataset.availableYears.map((yr) => {
                const isActive = activeDataset.activeYear === yr;
                const isLoading = loadingYear === yr;
                return (
                  <Button
                    key={yr}
                    size="sm"
                    variant={isActive ? "primary" : "ghost"}
                    isDisabled={loadingYear !== null && !isLoading}
                    onPress={() => onSelectYear(yr)}
                    className="h-9 xl:h-11 min-w-[50px] xl:min-w-[58px] rounded-xl px-2.5 xl:px-3 font-mono text-xs font-bold active:scale-95"
                  >
                    {isLoading ? "…" : yr}
                  </Button>
                );
              })}
            </div>
          )}

          <KpiOverviewStrip
            kpi={kpiSummary}
            isFieldMode={isFieldMode}
            updatedAtLabel={
              displayDataset.updatedAtLabel ?? activeDataset.updatedAtLabel
            }
          />

          <div className="2xl:hidden">
            <MapModeDropdownButton
              mapViewMode={mapViewMode}
              onSelectMapMode={(nextMode) => {
                if (nextMode !== mapViewMode) {
                  clearSelection();
                  setMapViewMode(nextMode);
                }
              }}
            />
          </div>

          <div
            role="group"
            aria-label="Map View Mode"
            className="hidden 2xl:flex h-[48px] xl:h-[56px] shrink-0 items-center gap-1 rounded-2xl hud-glass p-1 xl:p-1.5 select-none"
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
              className="h-9 xl:h-11 rounded-xl px-2.5 xl:px-3 text-xs font-bold active:scale-95"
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
              className="h-9 xl:h-11 rounded-xl px-2.5 xl:px-3 text-xs font-bold active:scale-95"
            >
              Field Sites
            </Button>
          </div>
        </div>
      </TopCommandBar>

      {/* Viewport-centered Overlays */}
      {!isExpandedDetail && (
        <CategoryFilterOverlay selectedProgram={selectedProgram} />
      )}

      {/* ROW 2: Middle Stage */}
      <div className="pointer-events-none flex min-h-0 flex-1 items-stretch justify-between gap-2.5 lg:gap-3">
        <ProgramListPanel
          programs={filteredPrograms}
          totalCount={totalBaseCount}
          agencies={filteredAgencies}
          totalAgencyCount={totalAgencyCount}
          isLoading={isDatasetLoading}
          isFieldMode={isFieldMode}
          variant="desktop"
          updatedAtLabel={
            displayDataset.updatedAtLabel ?? activeDataset.updatedAtLabel
          }
        />

        <div className="pointer-events-none relative flex min-w-0 flex-1 items-stretch justify-end">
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
            variant="desktop"
          />
        </div>

        <CategoryFilterRail
          hasSupportingProgram={Boolean(displayDataset.supportingProgram)}
        />
      </div>

      {/* ROW 3: Bottom Bar */}
      <MapControlsHud
        onOpenGlossary={onOpenGlossary}
        onOpenLocationSearch={onOpenLocationSearch}
      />
    </div>
  );
}
