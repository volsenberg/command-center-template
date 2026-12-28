import { useEffect, useMemo, useRef, useState } from "react";
import { fetchApiJson } from "@/core/api-client";
import { usePrograms } from "@/modules/programs/hooks/usePrograms";
import type {
  CommandCenterDataset,
  DistrictMapSummary,
  FieldFlowArc,
  FieldSitePoint,
  FieldSourceSummary,
} from "@/modules/programs/types";
import { useCommandCenterStore } from "../store/useCommandCenterStore";

export function useCommandCenterData(initialDataset: CommandCenterDataset) {
  const [activeDataset, setActiveDataset] =
    useState<CommandCenterDataset>(initialDataset);
  const [loadingYear, setLoadingYear] = useState<string | null>(null);
  const [fieldFetchState, setFieldFetchState] = useState<{
    year: string;
    dataset: CommandCenterDataset | null;
  }>({ year: "", dataset: null });

  const fieldCacheRef = useRef<Map<string, CommandCenterDataset>>(new Map());
  const datasetCacheRef = useRef<Map<string, CommandCenterDataset>>(
    new Map([[initialDataset.activeYear, initialDataset]]),
  );

  const mapViewMode = useCommandCenterStore((s) => s.mapViewMode);
  const isFieldMode = mapViewMode === "field";
  const searchQuery = useCommandCenterStore((s) => s.searchQuery);
  const selectedCategory = useCommandCenterStore((s) => s.selectedCategory);
  const selectedStatus = useCommandCenterStore((s) => s.selectedStatus);
  const activeRegion = useCommandCenterStore((s) => s.activeRegion);
  const selectedProgramId = useCommandCenterStore((s) => s.selectedProgramId);
  const selectedAgencyCode = useCommandCenterStore((s) => s.selectedAgencyCode);
  const selectedProvinceCode = useCommandCenterStore(
    (s) => s.selectedProvinceCode,
  );
  const selectedDistrictCode = useCommandCenterStore(
    (s) => s.selectedDistrictCode,
  );
  const selectedSourceProvinceCode = useCommandCenterStore(
    (s) => s.selectedSourceProvinceCode,
  );
  const clearSelection = useCommandCenterStore((s) => s.clearSelection);

  const handleSelectYear = async (year: string) => {
    if (year === activeDataset.activeYear || loadingYear === year) return;
    const cached = datasetCacheRef.current.get(year);
    if (cached) {
      clearSelection();
      setActiveDataset(cached);
      return;
    }

    setLoadingYear(year);
    try {
      const next = await fetchApiJson<CommandCenterDataset>(
        `/api/dashboard?year=${encodeURIComponent(year)}`,
      );
      datasetCacheRef.current.set(year, next);
      clearSelection();
      setActiveDataset(next);
    } catch {
      // ignore transient errors
    } finally {
      setLoadingYear(null);
    }
  };

  const activeYear = activeDataset.activeYear;

  useEffect(() => {
    if (!isFieldMode) return;
    const cached = fieldCacheRef.current.get(activeYear);
    if (cached) {
      setFieldFetchState({ year: activeYear, dataset: cached });
      return;
    }

    const controller = new AbortController();
    fetchApiJson<CommandCenterDataset>(
      `/api/field?year=${encodeURIComponent(activeYear)}`,
      { signal: controller.signal },
    )
      .then((next) => {
        fieldCacheRef.current.set(activeYear, next);
        setFieldFetchState({ year: activeYear, dataset: next });
      })
      .catch(() => {
        // ignore aborts
      });

    return () => controller.abort();
  }, [isFieldMode, activeYear]);

  const displayDataset = useMemo<CommandCenterDataset>(() => {
    if (!isFieldMode) return activeDataset;
    if (fieldFetchState.year === activeYear && fieldFetchState.dataset) {
      return fieldFetchState.dataset;
    }
    return {
      ...activeDataset,
      priorityPrograms: [],
      supportingProgram: null,
      agencies: [],
    };
  }, [isFieldMode, activeDataset, activeYear, fieldFetchState]);

  const {
    filteredPrograms,
    filteredAgencies,
    selectedAgency,
    provinceSummaries,
    heatmapGeoJson,
    kpiSummary,
    totalBaseCount,
    totalAgencyCount,
  } = usePrograms(
    displayDataset,
    {
      searchQuery,
      category: selectedCategory,
      status: selectedStatus,
      region: activeRegion,
    },
    selectedProgramId,
    selectedAgencyCode,
    isFieldMode,
  );

  const selectedProgram = useMemo(() => {
    if (!selectedProgramId) return null;
    const fromFiltered = filteredPrograms.find(
      (p) => p.id === selectedProgramId,
    );
    if (fromFiltered) return fromFiltered;
    if (displayDataset.supportingProgram?.id === selectedProgramId) {
      return displayDataset.supportingProgram;
    }
    return (
      displayDataset.priorityPrograms.find((p) => p.id === selectedProgramId) ??
      null
    );
  }, [filteredPrograms, displayDataset, selectedProgramId]);

  const selectedProvince = useMemo(() => {
    if (!selectedProvinceCode) return null;
    return (
      provinceSummaries.find((p) => p.provinceCode === selectedProvinceCode) ??
      null
    );
  }, [provinceSummaries, selectedProvinceCode]);

  const [districtCache, setDistrictCache] = useState<
    Record<
      string,
      {
        items: DistrictMapSummary[];
        sourceSummary: FieldSourceSummary | null;
        districtFlows: FieldFlowArc[];
      }
    >
  >({});

  const activeCategoryForFetch =
    !selectedProgram && !selectedAgency && selectedCategory !== "all"
      ? selectedCategory
      : "";
  const districtRequestKey = selectedProvince
    ? `${mapViewMode}:${activeYear}:${selectedProvince.provinceCode}:${selectedProgram?.name ?? ""}:${selectedAgency?.agencyCode ?? ""}:${activeCategoryForFetch}`
    : "";

  const selectedProvinceCodeForFetch = selectedProvince?.provinceCode;
  const selectedProgramNameForFetch = selectedProgram?.name;
  const selectedAgencyCodeForFetch = selectedAgency?.agencyCode;
  const cachedDistrictEntry = districtRequestKey
    ? districtCache[districtRequestKey]
    : undefined;

  useEffect(() => {
    if (
      !selectedProvinceCodeForFetch ||
      !districtRequestKey ||
      cachedDistrictEntry !== undefined
    ) {
      return;
    }

    const controller = new AbortController();
    const qs = new URLSearchParams({ year: activeYear });
    if (selectedProgramNameForFetch) {
      qs.set("programName", selectedProgramNameForFetch);
    }
    if (selectedAgencyCodeForFetch) {
      qs.set("agencyCode", selectedAgencyCodeForFetch);
    }
    if (
      !selectedProgramNameForFetch &&
      !selectedAgencyCodeForFetch &&
      activeCategoryForFetch
    ) {
      qs.set("category", activeCategoryForFetch);
    }

    const endpoint = isFieldMode
      ? `/api/field/provinces/${selectedProvinceCodeForFetch}/districts`
      : `/api/provinces/${selectedProvinceCodeForFetch}/districts`;

    fetchApiJson<{
      districts?: DistrictMapSummary[];
      sourceSummary?: FieldSourceSummary | null;
      districtFlows?: FieldFlowArc[];
    }>(`${endpoint}?${qs.toString()}`, {
      signal: controller.signal,
    })
      .then((data) => {
        setDistrictCache((prev) => ({
          ...prev,
          [districtRequestKey]: {
            items: data.districts ?? [],
            sourceSummary: data.sourceSummary ?? null,
            districtFlows: data.districtFlows ?? [],
          },
        }));
      })
      .catch(() => {
        // ignore aborts
      });

    return () => controller.abort();
  }, [
    isFieldMode,
    activeYear,
    selectedProvinceCodeForFetch,
    selectedProgramNameForFetch,
    selectedAgencyCodeForFetch,
    activeCategoryForFetch,
    districtRequestKey,
    cachedDistrictEntry,
  ]);

  const districts = useMemo(
    () => cachedDistrictEntry?.items ?? [],
    [cachedDistrictEntry],
  );
  const provinceSourceSummary = useMemo(
    () => cachedDistrictEntry?.sourceSummary ?? null,
    [cachedDistrictEntry],
  );
  const districtFlows = useMemo(
    () => cachedDistrictEntry?.districtFlows ?? [],
    [cachedDistrictEntry],
  );
  const isLoadingDistricts =
    Boolean(districtRequestKey) && cachedDistrictEntry === undefined;

  const selectedDistrict = useMemo(() => {
    if (!selectedDistrictCode) return null;
    return (
      districts.find((d) => d.districtCode === selectedDistrictCode) ?? null
    );
  }, [districts, selectedDistrictCode]);

  const [sitesCache, setSitesCache] = useState<
    Record<string, FieldSitePoint[]>
  >({});

  const shouldFetchSites = Boolean(
    isFieldMode && selectedProvinceCode && selectedDistrictCode,
  );
  const sitesRequestKey = shouldFetchSites
    ? `${activeYear}:${selectedProvinceCode}:${selectedDistrictCode}:${selectedProgram?.name ?? ""}`
    : "";
  const cachedSitePoints = sitesRequestKey
    ? sitesCache[sitesRequestKey]
    : undefined;

  useEffect(() => {
    if (
      !sitesRequestKey ||
      cachedSitePoints !== undefined ||
      !selectedProvinceCode ||
      !selectedDistrictCode
    ) {
      return;
    }

    const controller = new AbortController();
    const qs = new URLSearchParams({
      year: activeYear,
      districtCode: selectedDistrictCode,
    });
    if (selectedProgram?.name) {
      qs.set("programName", selectedProgram.name);
    }

    fetchApiJson<{ points?: FieldSitePoint[] }>(
      `/api/field/provinces/${selectedProvinceCode}/sites?${qs.toString()}`,
      { signal: controller.signal },
    )
      .then((data) => {
        setSitesCache((prev) => ({
          ...prev,
          [sitesRequestKey]: data.points ?? [],
        }));
      })
      .catch(() => {
        // ignore aborts
      });

    return () => controller.abort();
  }, [
    activeYear,
    selectedProvinceCode,
    selectedDistrictCode,
    selectedProgram?.name,
    sitesRequestKey,
    cachedSitePoints,
  ]);

  const sitePoints = useMemo(
    () => cachedSitePoints ?? [],
    [cachedSitePoints],
  );

  const activeFieldFlows = useMemo(() => {
    if (!isFieldMode) return [];
    if (selectedProvince) {
      let flows = districtFlows;
      if (selectedDistrictCode) {
        flows = flows.filter(
          (f) => f.targetDistrictCode === selectedDistrictCode,
        );
      }
      if (selectedSourceProvinceCode) {
        flows = flows.filter(
          (f) => f.sourceProvinceCode === selectedSourceProvinceCode,
        );
      }
      return flows;
    }
    if (selectedProgram) return selectedProgram.fieldFlows ?? [];
    if (!selectedAgency && selectedCategory === "all") return [];

    const sourcePrograms = selectedAgency
      ? filteredPrograms.filter((p) =>
          selectedAgency.programs.some((ap) => ap.programId === p.id),
        )
      : filteredPrograms;

    const merged = new Map<string, FieldFlowArc>();
    for (const prog of sourcePrograms) {
      for (const flow of prog.fieldFlows ?? []) {
        const key = `${flow.sourceProvinceCode}->${flow.targetProvinceCode}`;
        const existing = merged.get(key);
        if (existing) {
          existing.actualAmount += flow.actualAmount;
        } else {
          merged.set(key, { ...flow });
        }
      }
    }
    return [...merged.values()];
  }, [
    isFieldMode,
    selectedProvince,
    selectedDistrictCode,
    selectedSourceProvinceCode,
    districtFlows,
    selectedProgram,
    selectedAgency,
    selectedCategory,
    filteredPrograms,
  ]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1180) {
        const state = useCommandCenterStore.getState();
        const detailVisible =
          !state.isDetailPanelHidden &&
          Boolean(
            state.selectedProgramId ||
              state.selectedAgencyCode ||
              state.selectedProvinceCode,
          );
        if (state.isSidebarOpen && detailVisible) {
          state.setSidebarOpen(false);
        }
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isDatasetLoading =
    Boolean(loadingYear) ||
    (isFieldMode &&
      (fieldFetchState.year !== activeYear || !fieldFetchState.dataset));

  return {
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
    hasDetailSelection: Boolean(
      selectedProgram || selectedAgency || selectedProvince,
    ),
  };
}
