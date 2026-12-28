import { lazy, Suspense, useState, useSyncExternalStore } from "react";
import { useTheme } from "@/core/theme-context";
import type { CommandCenterDataset } from "@/modules/programs/types";
import { useCommandCenterData } from "../hooks/useCommandCenterData";
import { useCommandCenterStore } from "../store/useCommandCenterStore";
import { DesktopCommandHud } from "./DesktopCommandHud";
import { GlossaryModal } from "./GlossaryModal";
import { LocationSearchModal } from "./LocationSearchModal";
import {
  MobileBottomSection,
  MobileCommandHeader,
  MobileMapOverlayControls,
} from "./MobileCommandHud";

const emptySubscribe = () => () => {};

const CommandMap = lazy(() => import("@/modules/map/components/CommandMap"));

function CommandMapFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-[#cfe3f5] dark:bg-[#091322]">
      <div className="hud-glass flex items-center gap-3 rounded-2xl px-4 py-2.5 text-xs font-medium text-foreground">
        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-accent" />
        Initializing 3D Globe...
      </div>
    </div>
  );
}

interface CommandCenterShellProps {
  dataset: CommandCenterDataset;
}

export function CommandCenterShell({ dataset }: CommandCenterShellProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const isDark = mounted && resolvedTheme === "dark";
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isLocationSearchOpen, setIsLocationSearchOpen] = useState(false);

  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const activeRegion = useCommandCenterStore((s) => s.activeRegion);
  const selectedProgramId = useCommandCenterStore((s) => s.selectedProgramId);
  const selectedAgencyCode = useCommandCenterStore((s) => s.selectedAgencyCode);
  const selectedProvinceCode = useCommandCenterStore(
    (s) => s.selectedProvinceCode,
  );
  const isGlobeMode = useCommandCenterStore((s) => s.isGlobeMode);

  const isDrilledDown =
    isGlobeMode ||
    Boolean(selectedProgramId) ||
    Boolean(selectedAgencyCode) ||
    Boolean(selectedProvinceCode) ||
    selectedCategory !== "all" ||
    activeRegion !== "nasional";

  const {
    activeDataset,
    displayDataset,
    activeYear,
    loadingYear,
    isDatasetLoading,
    handleSelectYear,
    isFieldMode,
    filteredPrograms,
    filteredAgencies,
    selectedProgram,
    selectedAgency,
    selectedProvince,
    selectedDistrict,
    provinceSummaries,
    heatmapGeoJson,
    kpiSummary,
    totalBaseCount,
    totalAgencyCount,
    districts,
    provinceSourceSummary,
    isLoadingDistricts,
    sitePoints,
    activeFieldFlows,
    hasDetailSelection,
  } = useCommandCenterData(dataset);

  return (
    <main className="relative flex min-h-dvh w-full flex-col gap-2.5 bg-slate-100/90 dark:bg-zinc-950 px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:block md:h-dvh md:w-full md:overflow-hidden md:bg-background md:p-0">
      <MobileCommandHeader
        isDark={isDark}
        onToggleTheme={() => setTheme(isDark ? "light" : "dark")}
        kpiSummary={kpiSummary}
        availableYears={activeDataset.availableYears}
        activeYear={activeYear}
        loadingYear={loadingYear}
        onSelectYear={handleSelectYear}
        onOpenGlossary={() => setIsGlossaryOpen(true)}
        onOpenLocationSearch={() => setIsLocationSearchOpen(true)}
        isDrilledDown={isDrilledDown}
      />

      <div className="relative h-[34dvh] min-h-[210px] w-full shrink-0 overflow-hidden rounded-3xl border border-separator/70 shadow-sm md:absolute md:inset-0 md:z-0 md:h-full md:min-h-0 md:rounded-none md:border-0 md:shadow-none">
        <Suspense fallback={<CommandMapFallback />}>
          <CommandMap
            provinces={provinceSummaries}
            districts={districts}
            sitePoints={sitePoints}
            heatmapGeoJson={heatmapGeoJson}
            isFieldMode={isFieldMode}
            fieldFlows={activeFieldFlows}
            activeCategory={
              selectedProgram
                ? selectedProgram.category
                : selectedCategory !== "all"
                  ? selectedCategory
                  : null
            }
          />
        </Suspense>
        <MobileMapOverlayControls />
      </div>

      <MobileBottomSection
        isFieldMode={isFieldMode}
        hasDetailSelection={hasDetailSelection}
        selectedProgram={selectedProgram}
        selectedAgency={selectedAgency}
        activeDataset={activeDataset}
        displayDataset={displayDataset}
        selectedProvince={selectedProvince}
        districts={districts}
        selectedDistrict={selectedDistrict}
        isLoadingDistricts={isLoadingDistricts}
        provinceSourceSummary={provinceSourceSummary}
        activeYear={activeYear}
        filteredPrograms={filteredPrograms}
        totalBaseCount={totalBaseCount}
        filteredAgencies={filteredAgencies}
        totalAgencyCount={totalAgencyCount}
        isDatasetLoading={isDatasetLoading}
      />

      <DesktopCommandHud
        activeDataset={activeDataset}
        displayDataset={displayDataset}
        activeYear={activeYear}
        loadingYear={loadingYear}
        isDatasetLoading={isDatasetLoading}
        onSelectYear={handleSelectYear}
        isFieldMode={isFieldMode}
        kpiSummary={kpiSummary}
        filteredPrograms={filteredPrograms}
        totalBaseCount={totalBaseCount}
        filteredAgencies={filteredAgencies}
        totalAgencyCount={totalAgencyCount}
        selectedProgram={selectedProgram}
        selectedAgency={selectedAgency}
        selectedProvince={selectedProvince}
        districts={districts}
        selectedDistrict={selectedDistrict}
        isLoadingDistricts={isLoadingDistricts}
        provinceSourceSummary={provinceSourceSummary}
        onOpenGlossary={() => setIsGlossaryOpen(true)}
        onOpenLocationSearch={() => setIsLocationSearchOpen(true)}
      />

      <LocationSearchModal
        isOpen={isLocationSearchOpen}
        onOpenChange={setIsLocationSearchOpen}
        provinces={provinceSummaries}
        activeYear={activeYear}
        isFieldMode={isFieldMode}
      />

      <GlossaryModal
        programs={activeDataset.priorityPrograms}
        supportingProgram={activeDataset.supportingProgram}
        isOpen={isGlossaryOpen}
        onOpenChange={setIsGlossaryOpen}
      />
    </main>
  );
}
