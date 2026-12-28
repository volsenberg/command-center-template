import { getProvinceGeo } from "../data/indonesia-provinces.geo";
import type { ProgramOutputItem, ProgramProvinceMetric } from "../types";

export function safePct(actual: number, budget: number): number {
  return budget > 0 ? Number(((actual / budget) * 100).toFixed(1)) : 0;
}

export function appendToMapList<K, V>(map: Map<K, V[]>, key: K, item: V): void {
  const list = map.get(key);
  if (list) {
    list.push(item);
  } else {
    map.set(key, [item]);
  }
}

export function formatShortProgramName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 42) return trimmed;
  return `${trimmed.slice(0, 39).trimEnd()}…`;
}

export function formatLeadAgency(agencies: string[]): string {
  if (agencies.length === 0) return "Cross-Agency";
  if (agencies.length === 1) return agencies[0];
  return `${agencies[0]} +${agencies.length - 1}`;
}

export function formatSyncTimestamp(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }) + " UTC";
}

export function mapProvinceMetricRow(row: {
  province_code: string;
  province_name?: string | null;
  budget_amount?: number | string | null;
  actual_amount: number | string;
  held_amount?: number | string | null;
  refund_amount?: number | string | null;
  net_amount?: number | string | null;
}): ProgramProvinceMetric {
  const geo = getProvinceGeo(row.province_code, row.province_name ?? undefined);
  const budgetAmount = Number(row.budget_amount ?? 0) || 0;
  const actualAmount = Number(row.actual_amount ?? 0) || 0;
  return {
    provinceCode: geo.code,
    provinceName: geo.name,
    provinceShortName: geo.shortName,
    region: geo.region,
    coordinates: geo.coordinates,
    budgetAmount,
    actualAmount,
    actualPct: safePct(actualAmount, budgetAmount),
    heldAmount: Number(row.held_amount ?? 0) || 0,
    netAmount: Number(row.net_amount ?? actualAmount) || 0,
    refundAmount: Number(row.refund_amount ?? 0) || 0,
    monthlyActual: [],
  };
}

export function mapOutputItemRow(row: {
  output_code: string;
  output_name: string;
  output_unit?: string | null;
  budget_amount: number | string;
  actual_amount: number | string;
  beneficiary_count?: number | string | null;
}): ProgramOutputItem {
  const budgetAmount = Number(row.budget_amount) || 0;
  const actualAmount = Number(row.actual_amount) || 0;
  const beneficiaries = Number(row.beneficiary_count ?? 0) || 0;
  return {
    code: row.output_code,
    name: row.output_name,
    unit: row.output_unit ?? undefined,
    budgetAmount,
    actualAmount,
    actualPct: safePct(actualAmount, budgetAmount),
    beneficiaryCount: beneficiaries > 0 ? beneficiaries : undefined,
  };
}
