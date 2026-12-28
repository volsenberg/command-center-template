import { useEffect, useState } from "react";
import { fetchApiJson } from "@/core/api-client";
import type { FieldSourceSummary, ProgramCategory } from "../types";

export interface ProvinceOutputItem {
  code: string;
  name: string;
  unit?: string;
  unitCount: number;
  districtName: string;
  budgetAmount?: number;
  actualAmount: number;
  actualPct?: number;
  heldAmount?: number;
  localAmount?: number;
  inflowAmount?: number;
  beneficiaryCount?: number;
}

interface UseProvinceOutputsParams {
  mode: "office" | "field";
  activeYear: string;
  provinceCode?: string;
  programName?: string;
  agencyCode?: string;
  selectedCategory: ProgramCategory | "all";
  districtCode?: string;
}

interface CachedOutputEntry {
  items: ProvinceOutputItem[];
  sourceSummary: FieldSourceSummary | null;
}

const MAX_CACHE_ENTRIES = 200;
const responseCache = new Map<string, CachedOutputEntry>();

function setCacheEntry(key: string, entry: CachedOutputEntry) {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) {
      responseCache.delete(oldestKey);
    }
  }
  responseCache.set(key, entry);
}

export function useProvinceOutputs({
  mode,
  activeYear,
  provinceCode,
  programName,
  agencyCode,
  selectedCategory,
  districtCode,
}: UseProvinceOutputsParams) {
  const [, setCacheVersion] = useState(0);

  const activeCategoryForFetch =
    !programName && selectedCategory !== "all" ? selectedCategory : "";

  const shouldFetch = Boolean(
    provinceCode && (programName || agencyCode || districtCode),
  );

  const requestKey =
    shouldFetch && provinceCode
      ? `${mode}:${activeYear}:${provinceCode}:${programName ?? ""}:${agencyCode ?? ""}:${activeCategoryForFetch}:${districtCode ?? ""}`
      : "";

  const cachedEntry = requestKey ? responseCache.get(requestKey) : undefined;

  useEffect(() => {
    if (!shouldFetch || !provinceCode || !requestKey) return;
    if (responseCache.has(requestKey)) return;

    const controller = new AbortController();
    const qs = new URLSearchParams({ year: activeYear });
    if (programName) qs.set("programName", programName);
    if (agencyCode) qs.set("agencyCode", agencyCode);
    if (!programName && !agencyCode && activeCategoryForFetch) {
      qs.set("category", activeCategoryForFetch);
    }
    if (districtCode) qs.set("districtCode", districtCode);

    const endpoint =
      mode === "field"
        ? `/api/field/provinces/${provinceCode}/outputs`
        : `/api/provinces/${provinceCode}/outputs`;

    fetchApiJson<{
      outputs?: ProvinceOutputItem[];
      sourceSummary?: FieldSourceSummary | null;
    }>(`${endpoint}?${qs.toString()}`, { signal: controller.signal })
      .then((data) => {
        setCacheEntry(requestKey, {
          items: data.outputs ?? [],
          sourceSummary: data.sourceSummary ?? null,
        });
        setCacheVersion((v) => v + 1);
      })
      .catch(() => {
        // Ignore abort errors
      });

    return () => controller.abort();
  }, [
    mode,
    activeYear,
    shouldFetch,
    provinceCode,
    programName,
    agencyCode,
    activeCategoryForFetch,
    districtCode,
    requestKey,
  ]);

  return {
    provinceOutputs: cachedEntry?.items ?? [],
    districtSourceSummary: cachedEntry?.sourceSummary ?? null,
    isLoadingOutputs: Boolean(requestKey) && cachedEntry === undefined,
  };
}
