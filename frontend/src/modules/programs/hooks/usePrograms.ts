import { useMemo } from "react";
import { getStatusFromActualPct } from "../data/category-meta";
import type {
  AgencySummary,
  CommandCenterDataset,
  PriorityProgram,
  ProgramFilters,
  ProgramKpiSummary,
  ProvinceMapSummary,
  ProvinceProgramSlice,
} from "../types";

export interface SpendingHeatmapGeoJson {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: {
      type: "Point";
      coordinates: [number, number];
    };
    properties: {
      provinceCode: string;
      provinceName: string;
      shareScore: number;
      sharePct: number;
      radiusScale: number;
      actualPct: number;
    };
  }>;
}

function safePct(actual: number, budget: number): number {
  if (budget <= 0) return 0;
  return Number(((actual / budget) * 100).toFixed(1));
}

export function usePrograms(
  dataset: CommandCenterDataset,
  filters: ProgramFilters,
  selectedProgramId: string | null,
  selectedAgencyCode: string | null = null,
  alwaysShowHeatmap = false,
) {
  const basePrograms = useMemo<PriorityProgram[]>(() => {
    if (filters.category === "supporting") {
      return dataset.supportingProgram ? [dataset.supportingProgram] : [];
    }
    if (filters.category === "all") {
      return dataset.supportingProgram
        ? [...dataset.priorityPrograms, dataset.supportingProgram]
        : dataset.priorityPrograms;
    }
    return dataset.priorityPrograms;
  }, [dataset, filters.category]);

  const filteredPrograms = useMemo<PriorityProgram[]>(() => {
    const query = filters.searchQuery.trim().toLowerCase();

    return basePrograms
      .filter((program) => {
        if (
          filters.category !== "all" &&
          filters.category !== "supporting" &&
          program.category !== filters.category
        ) {
          return false;
        }
        if (filters.status !== "all" && program.status !== filters.status) {
          return false;
        }
        if (filters.region !== "nasional") {
          const hasRegion = program.provinces.some(
            (p) =>
              p.region === filters.region &&
              (p.budgetAmount > 0 || p.actualAmount > 0),
          );
          if (!hasRegion) return false;
        }
        if (query.length > 0) {
          const searchable = [
            program.name,
            program.code,
            program.leadAgency,
            ...program.agencies,
          ]
            .join(" ")
            .toLowerCase();
          if (!searchable.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isSupporting !== b.isSupporting) {
          return a.isSupporting ? 1 : -1;
        }
        return a.code.localeCompare(b.code, undefined, { numeric: true });
      });
  }, [
    basePrograms,
    filters.searchQuery,
    filters.category,
    filters.status,
    filters.region,
  ]);

  const filteredAgencies = useMemo<AgencySummary[]>(() => {
    const query = filters.searchQuery.trim().toLowerCase();

    return dataset.agencies.filter((agency) => {
      if (filters.category !== "all") {
        const hasCat = agency.programs.some(
          (p) => p.category === filters.category,
        );
        if (!hasCat) return false;
      }
      if (filters.status !== "all" && agency.status !== filters.status) {
        return false;
      }
      if (filters.region !== "nasional") {
        const hasRegion = agency.provinces.some(
          (p) =>
            p.region === filters.region &&
            (p.budgetAmount > 0 || p.actualAmount > 0),
        );
        if (!hasRegion) return false;
      }
      if (query.length > 0) {
        const searchable = [
          agency.agencyCode,
          agency.name,
          ...agency.programs.map((p) => p.programName),
        ]
          .join(" ")
          .toLowerCase();
        if (!searchable.includes(query)) return false;
      }
      return true;
    });
  }, [
    dataset.agencies,
    filters.searchQuery,
    filters.category,
    filters.status,
    filters.region,
  ]);

  const selectedAgency = useMemo(() => {
    if (!selectedAgencyCode) return null;
    return (
      dataset.agencies.find((a) => a.agencyCode === selectedAgencyCode) ?? null
    );
  }, [dataset.agencies, selectedAgencyCode]);

  const provinceSummaries = useMemo<ProvinceMapSummary[]>(() => {
    if (selectedAgency && selectedProgramId) {
      const agencyProgram = selectedAgency.programs.find(
        (p) => p.programId === selectedProgramId,
      );
      if (agencyProgram) {
        const slice: ProvinceProgramSlice = {
          programId: agencyProgram.programId,
          programCode: agencyProgram.programCode,
          programRawCode: agencyProgram.programRawCode,
          programName: agencyProgram.programName,
          category: agencyProgram.category,
          budgetAmount: agencyProgram.budgetAmount,
          actualAmount: agencyProgram.actualAmount,
          actualPct: agencyProgram.actualPct,
          heldAmount: agencyProgram.heldAmount,
        };
        return agencyProgram.provinces
          .filter((pv) => {
            if (filters.region !== "nasional" && pv.region !== filters.region) {
              return false;
            }
            return pv.budgetAmount > 0 || pv.actualAmount > 0;
          })
          .map((pv) => ({
            provinceCode: pv.provinceCode,
            provinceName: pv.provinceName,
            provinceShortName: pv.provinceShortName,
            region: pv.region,
            coordinates: pv.coordinates,
            budgetAmount: pv.budgetAmount,
            actualAmount: pv.actualAmount,
            actualPct: pv.actualPct,
            heldAmount: pv.heldAmount,
            netAmount: pv.netAmount,
            status: getStatusFromActualPct(pv.actualPct),
            programCount: 1,
            monthlyActual: pv.monthlyActual,
            contractSummary: dataset.provinceContracts[pv.provinceCode],
            programs: [slice],
          }))
          .sort((a, b) => b.budgetAmount - a.budgetAmount);
      }
    }

    if (selectedAgency && !selectedProgramId) {
      const agencyPrograms: ProvinceProgramSlice[] =
        selectedAgency.programs.map((p) => ({
          programId: p.programId,
          programCode: p.programCode,
          programRawCode: p.programRawCode,
          programName: p.programName,
          category: p.category,
          budgetAmount: p.budgetAmount,
          actualAmount: p.actualAmount,
          actualPct: p.actualPct,
          heldAmount: p.heldAmount,
        }));

      return selectedAgency.provinces
        .filter((pv) => {
          if (filters.region !== "nasional" && pv.region !== filters.region) {
            return false;
          }
          return pv.budgetAmount > 0 || pv.actualAmount > 0;
        })
        .map((pv) => ({
          provinceCode: pv.provinceCode,
          provinceName: pv.provinceName,
          provinceShortName: pv.provinceShortName,
          region: pv.region,
          coordinates: pv.coordinates,
          budgetAmount: pv.budgetAmount,
          actualAmount: pv.actualAmount,
          actualPct: pv.actualPct,
          heldAmount: pv.heldAmount,
          netAmount: pv.netAmount,
          status: getStatusFromActualPct(pv.actualPct),
          programCount: agencyPrograms.length,
          monthlyActual: pv.monthlyActual,
          contractSummary: dataset.provinceContracts[pv.provinceCode],
          programs: agencyPrograms,
        }))
        .sort((a, b) => b.budgetAmount - a.budgetAmount);
    }

    const activeList = selectedProgramId
      ? filteredPrograms.filter((p) => p.id === selectedProgramId)
      : filteredPrograms;

    const map = new Map<
      string,
      {
        provinceCode: string;
        provinceName: string;
        provinceShortName: string;
        region: ProvinceMapSummary["region"];
        coordinates: [number, number];
        budgetAmount: number;
        actualAmount: number;
        heldAmount: number;
        netAmount: number;
        monthlyActual: number[];
        programs: ProvinceProgramSlice[];
      }
    >();

    for (const program of activeList) {
      for (const pv of program.provinces) {
        if (filters.region !== "nasional" && pv.region !== filters.region) {
          continue;
        }
        if (pv.budgetAmount <= 0 && pv.actualAmount <= 0) continue;

        let entry = map.get(pv.provinceCode);
        if (!entry) {
          entry = {
            provinceCode: pv.provinceCode,
            provinceName: pv.provinceName,
            provinceShortName: pv.provinceShortName,
            region: pv.region,
            coordinates: pv.coordinates,
            budgetAmount: 0,
            actualAmount: 0,
            heldAmount: 0,
            netAmount: 0,
            monthlyActual: [],
            programs: [],
          };
          map.set(pv.provinceCode, entry);
        }

        entry.budgetAmount += pv.budgetAmount;
        entry.actualAmount += pv.actualAmount;
        entry.heldAmount += pv.heldAmount;
        entry.netAmount += pv.netAmount;
        entry.programs.push({
          programId: program.id,
          programCode: program.code,
          programRawCode: program.rawCode,
          programName: program.name,
          category: program.category,
          budgetAmount: pv.budgetAmount,
          actualAmount: pv.actualAmount,
          actualPct: safePct(pv.actualAmount, pv.budgetAmount),
          heldAmount: pv.heldAmount,
          beneficiaryCount: pv.beneficiaryCount,
        });
      }
    }

    return [...map.values()]
      .map((entry) => {
        const actualPct = safePct(entry.actualAmount, entry.budgetAmount);
        entry.programs.sort((a, b) => b.budgetAmount - a.budgetAmount);
        return {
          ...entry,
          actualPct,
          status: getStatusFromActualPct(actualPct),
          programCount: entry.programs.length,
          contractSummary: dataset.provinceContracts[entry.provinceCode],
        };
      })
      .sort((a, b) => b.budgetAmount - a.budgetAmount);
  }, [
    filteredPrograms,
    selectedProgramId,
    selectedAgency,
    filters.region,
    dataset.provinceContracts,
  ]);

  const heatmapGeoJson = useMemo<SpendingHeatmapGeoJson>(() => {
    const showHeatmap =
      alwaysShowHeatmap ||
      filters.category !== "all" ||
      selectedProgramId !== null ||
      selectedAgencyCode !== null;
    if (!showHeatmap || provinceSummaries.length === 0) {
      return { type: "FeatureCollection", features: [] };
    }

    const totalActual = provinceSummaries.reduce(
      (sum, pv) => sum + Math.max(pv.actualAmount, 0),
      0,
    );
    const values = provinceSummaries.map((pv) => Math.max(pv.actualAmount, 0));
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values);
    const useRegionalMinMax =
      filters.region !== "nasional" &&
      provinceSummaries.length > 1 &&
      maxVal > minVal;

    return {
      type: "FeatureCollection",
      features: provinceSummaries.map((pv) => {
        const actual = Math.max(pv.actualAmount, 0);
        const sharePct =
          totalActual > 0
            ? Number(((actual / totalActual) * 100).toFixed(2))
            : 0;
        const normalized = useRegionalMinMax
          ? (actual - minVal) / (maxVal - minVal)
          : actual / maxVal;
        const exponent = useRegionalMinMax ? 0.65 : 0.45;
        const shareScore = Number(
          Math.max(0.05, Math.min(1, Math.pow(normalized, exponent))).toFixed(3),
        );
        const radiusScale = Number((0.55 + shareScore * 0.85).toFixed(3));

        return {
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: pv.coordinates,
          },
          properties: {
            provinceCode: pv.provinceCode,
            provinceName: pv.provinceName,
            shareScore,
            sharePct,
            radiusScale,
            actualPct: pv.actualPct,
          },
        };
      }),
    };
  }, [
    provinceSummaries,
    alwaysShowHeatmap,
    filters.category,
    filters.region,
    selectedProgramId,
    selectedAgencyCode,
  ]);

  const kpiSummary = useMemo<ProgramKpiSummary>(() => {
    let totalBudgetAmount = 0;
    let totalActualAmount = 0;
    let totalHeldAmount = 0;
    let onTrackCount = 0;
    let attentionCount = 0;
    let delayedCount = 0;

    for (const p of filteredPrograms) {
      totalBudgetAmount += p.budgetAmount;
      totalActualAmount += p.actualAmount;
      totalHeldAmount += p.heldAmount;
      if (p.status === "on_track") onTrackCount++;
      else if (p.status === "at_risk") attentionCount++;
      else delayedCount++;
    }

    let totalContractAmount = 0;
    let totalOutstandingAmount = 0;
    for (const pv of provinceSummaries) {
      if (pv.contractSummary) {
        totalContractAmount += pv.contractSummary.contractAmount;
        totalOutstandingAmount += pv.contractSummary.outstandingAmount;
      }
    }

    return {
      totalPrograms: filteredPrograms.length,
      totalBudgetAmount,
      totalActualAmount,
      actualPct: safePct(totalActualAmount, totalBudgetAmount),
      totalHeldAmount,
      totalContractAmount,
      totalOutstandingAmount,
      onTrackCount,
      attentionCount,
      delayedCount,
    };
  }, [filteredPrograms, provinceSummaries]);

  return {
    filteredPrograms,
    filteredAgencies,
    selectedAgency,
    provinceSummaries,
    heatmapGeoJson,
    kpiSummary,
    totalBaseCount:
      filters.category === "supporting"
        ? dataset.supportingProgram
          ? 1
          : 0
        : dataset.priorityPrograms.length,
    totalAgencyCount: dataset.agencies.length,
  };
}
