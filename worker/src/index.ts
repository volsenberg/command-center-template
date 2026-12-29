import {
  parseProvinceRouteParams,
  validateDistrictCodeParam,
  validateLocationModeParam,
  validateProgramNameParam,
  validateProvinceCodeParam,
  validateYearParam,
} from "../../backend/src/lib/api-validation";
import { sanitizeExternalUrl } from "../../backend/src/lib/safe-url";
import {
  getStatusFromActualPct,
  normalizeCategory,
} from "../../backend/src/modules/programs/data/category-meta";
import {
  formatKabkotaDisplayName,
  getKabkotaCoordinates,
} from "../../backend/src/modules/programs/data/indonesia-kabkota.geo";
import { getProvinceGeo } from "../../backend/src/modules/programs/data/indonesia-provinces.geo";
import {
  appendToMapList,
  formatLeadAgency,
  formatShortProgramName,
  formatSyncTimestamp,
  mapOutputItemRow,
  mapProvinceMetricRow,
  safePct,
} from "../../backend/src/modules/programs/server/mappers";
import type {
  AgencyProgramSlice,
  AgencySummary,
  CommandCenterDataset,
  ContractSummary,
  DistrictMapSummary,
  FieldFlowArc,
  FieldSitePoint,
  FieldSourceSummary,
  FundingSourceSlice,
  PriorityProgram,
  ProgramIndicatorItem,
  ProgramOutputItem,
  ProgramProvinceMetric,
  ProgramYearComparison,
  ProvinceProgramSlice,
} from "../../backend/src/modules/programs/types";

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
}

const SECURITY_HEADERS: Record<string, string> = {
  "Content-Type": "application/json; charset=utf-8",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cache-Control": "public, max-age=60",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: SECURITY_HEADERS,
  });
}

async function resolveLatestYear(
  db: D1Database,
  table: "program_allocations" | "field_deployments",
  requestedYear?: string,
): Promise<{ year: string; availableYears: string[] }> {
  const { results } = await db
    .prepare(
      `SELECT DISTINCT fiscal_year FROM ${table} ORDER BY fiscal_year DESC`,
    )
    .all<{ fiscal_year: string }>();

  const availableYears =
    results.length > 0 ? results.map((r) => r.fiscal_year) : ["2026"];
  const currentYear = String(new Date().getFullYear());
  let year = requestedYear?.trim();
  if (!year || !availableYears.includes(year)) {
    year = availableYears.includes(currentYear)
      ? currentYear
      : availableYears[0];
  }
  return { year, availableYears };
}

async function getDashboardDataset(
  db: D1Database,
  requestedYear?: string,
): Promise<CommandCenterDataset> {
  const { year, availableYears } = await resolveLatestYear(
    db,
    "program_allocations",
    requestedYear,
  );

  const [
    summaryRes,
    provinceRes,
    outputRes,
    indicatorRes,
    contractRes,
    fundingRes,
    allYearsRes,
    agencySummaryRes,
    agencyProgramRes,
    agencyProvinceRes,
    agencyOutputRes,
    agencyProgProvRes,
    agencyProgOutRes,
  ] = await Promise.all([
    db
      .prepare(
        `SELECT
          program_code, program_name,
          MAX(category) AS category, MAX(is_supporting) AS is_supporting,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(held_amount) AS held_amount,
          SUM(refund_amount) AS refund_amount,
          SUM(actual_amount - refund_amount) AS net_amount,
          COUNT(DISTINCT province_code) AS province_count,
          COUNT(DISTINCT (province_code || '-' || district_code)) AS district_count,
          COUNT(DISTINCT unit_code) AS unit_count,
          GROUP_CONCAT(DISTINCT agency_name) AS agencies_csv,
          MAX(updated_at) AS latest_updated
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY program_code, program_name
        ORDER BY SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        program_code: string;
        program_name: string;
        category: string;
        is_supporting: number;
        budget_amount: number;
        actual_amount: number;
        held_amount: number;
        refund_amount: number;
        net_amount: number;
        province_count: number;
        district_count: number;
        unit_count: number;
        agencies_csv: string | null;
        latest_updated: string | null;
      }>(),
    db
      .prepare(
        `SELECT
          program_name, province_code, MIN(province_name) AS province_name,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(held_amount) AS held_amount,
          SUM(refund_amount) AS refund_amount,
          SUM(actual_amount - refund_amount) AS net_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY program_name, province_code
        ORDER BY SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        program_name: string;
        province_code: string;
        province_name: string;
        budget_amount: number;
        actual_amount: number;
        held_amount: number;
        refund_amount: number;
        net_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          program_name, output_code, output_name,
          MAX(output_unit) AS output_unit,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY program_name, output_code, output_name
        ORDER BY program_name, SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        program_name: string;
        output_code: string;
        output_name: string;
        output_unit: string | null;
        budget_amount: number;
        actual_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          program_name, indicator_name, unit,
          SUM(target_value) AS target_value,
          SUM(achieved_value) AS achieved_value,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(refund_amount) AS refund_amount
        FROM program_indicators
        WHERE fiscal_year = ?
        GROUP BY program_name, indicator_name, unit`,
      )
      .bind(year)
      .all<{
        program_name: string;
        indicator_name: string;
        unit: string;
        target_value: number;
        achieved_value: number;
        budget_amount: number;
        actual_amount: number;
        refund_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          province_code,
          SUM(contract_count) AS total_contracts,
          SUM(contract_amount) AS contract_amount,
          SUM(disbursed_amount) AS disbursed_amount,
          SUM(outstanding_amount) AS outstanding_amount,
          SUM(on_time_count) AS on_time_count,
          SUM(pending_count) AS pending_count,
          SUM(delayed_count) AS delayed_count
        FROM contract_summaries
        WHERE fiscal_year = ?
        GROUP BY province_code`,
      )
      .bind(year)
      .all<{
        province_code: string;
        total_contracts: number;
        contract_amount: number;
        disbursed_amount: number;
        outstanding_amount: number;
        on_time_count: number;
        pending_count: number;
        delayed_count: number;
      }>(),
    db
      .prepare(
        `SELECT
          source_name,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount) AS actual_amount,
          SUM(held_amount) AS held_amount
        FROM funding_sources
        WHERE fiscal_year = ?
        GROUP BY source_name
        ORDER BY SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        source_name: string;
        budget_amount: number;
        actual_amount: number;
        held_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          fiscal_year, program_code,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE is_supporting = 0
        GROUP BY fiscal_year, program_code
        ORDER BY fiscal_year ASC`,
      )
      .all<{
        fiscal_year: string;
        program_code: string;
        budget_amount: number;
        actual_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          agency_code, MAX(agency_name) AS agency_name,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(held_amount) AS held_amount,
          SUM(refund_amount) AS refund_amount,
          SUM(actual_amount - refund_amount) AS net_amount,
          COUNT(DISTINCT program_name) AS program_count,
          COUNT(DISTINCT province_code) AS province_count,
          COUNT(DISTINCT (province_code || '-' || district_code)) AS district_count,
          COUNT(DISTINCT unit_code) AS unit_count
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code
        ORDER BY SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        agency_code: string;
        agency_name: string;
        budget_amount: number;
        actual_amount: number;
        held_amount: number;
        refund_amount: number;
        net_amount: number;
        program_count: number;
        province_count: number;
        district_count: number;
        unit_count: number;
      }>(),
    db
      .prepare(
        `SELECT
          agency_code, program_name,
          MAX(is_supporting) AS is_supporting,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(held_amount) AS held_amount,
          COUNT(DISTINCT province_code) AS province_count,
          COUNT(DISTINCT (province_code || '-' || district_code)) AS district_count,
          COUNT(DISTINCT unit_code) AS unit_count
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code, program_name
        ORDER BY SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        agency_code: string;
        program_name: string;
        is_supporting: number;
        budget_amount: number;
        actual_amount: number;
        held_amount: number;
        province_count: number;
        district_count: number;
        unit_count: number;
      }>(),
    db
      .prepare(
        `SELECT
          agency_code, province_code, MIN(province_name) AS province_name,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(held_amount) AS held_amount,
          SUM(refund_amount) AS refund_amount,
          SUM(actual_amount - refund_amount) AS net_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code, province_code
        ORDER BY SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        agency_code: string;
        province_code: string;
        province_name: string;
        budget_amount: number;
        actual_amount: number;
        held_amount: number;
        refund_amount: number;
        net_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          agency_code, output_code, output_name,
          MAX(output_unit) AS output_unit,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code, output_code, output_name
        ORDER BY agency_code, SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        agency_code: string;
        output_code: string;
        output_name: string;
        output_unit: string | null;
        budget_amount: number;
        actual_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          agency_code, program_name, province_code,
          MIN(province_name) AS province_name,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(held_amount) AS held_amount,
          SUM(refund_amount) AS refund_amount,
          SUM(actual_amount - refund_amount) AS net_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code, program_name, province_code
        ORDER BY SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        agency_code: string;
        program_name: string;
        province_code: string;
        province_name: string;
        budget_amount: number;
        actual_amount: number;
        held_amount: number;
        refund_amount: number;
        net_amount: number;
      }>(),
    db
      .prepare(
        `SELECT
          agency_code, program_name, output_code, output_name,
          MAX(output_unit) AS output_unit,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code, program_name, output_code, output_name
        ORDER BY agency_code, program_name, SUM(budget_amount) DESC`,
      )
      .bind(year)
      .all<{
        agency_code: string;
        program_name: string;
        output_code: string;
        output_name: string;
        output_unit: string | null;
        budget_amount: number;
        actual_amount: number;
      }>(),
  ]);

  const provincesByProgram = new Map<string, ProgramProvinceMetric[]>();
  for (const row of provinceRes.results) {
    appendToMapList(provincesByProgram, row.program_name, mapProvinceMetricRow(row));
  }

  const outputsByProgram = new Map<string, ProgramOutputItem[]>();
  for (const row of outputRes.results) {
    appendToMapList(outputsByProgram, row.program_name, mapOutputItemRow(row));
  }

  const indicatorsByProgram = new Map<string, ProgramIndicatorItem[]>();
  for (const row of indicatorRes.results) {
    const target = Number(row.target_value) || 0;
    const achieved = Number(row.achieved_value) || 0;
    appendToMapList(indicatorsByProgram, row.program_name, {
      name: row.indicator_name,
      unit: row.unit,
      target,
      achieved,
      achievedPct: target > 0 ? Number(((achieved / target) * 100).toFixed(1)) : 0,
      budgetAmount: Number(row.budget_amount) || 0,
      actualAmount: Number(row.actual_amount) || 0,
      netAmount: Number(row.actual_amount) || 0,
      refundAmount: Number(row.refund_amount) || 0,
    });
  }

  const provinceContracts: Record<string, ContractSummary> = {};
  for (const row of contractRes.results) {
    provinceContracts[row.province_code.padStart(2, "0")] = {
      totalContracts: Number(row.total_contracts) || 0,
      contractAmount: Number(row.contract_amount) || 0,
      disbursedAmount: Number(row.disbursed_amount) || 0,
      outstandingAmount: Number(row.outstanding_amount) || 0,
      onTimeCount: Number(row.on_time_count) || 0,
      pendingCount: Number(row.pending_count) || 0,
      delayedCount: Number(row.delayed_count) || 0,
    };
  }

  const fundingSources: FundingSourceSlice[] = fundingRes.results.map((r) => ({
    sourceName: r.source_name,
    budgetAmount: Number(r.budget_amount) || 0,
    actualAmount: Number(r.actual_amount) || 0,
    heldAmount: Number(r.held_amount) || 0,
  }));

  const comparisonByCode = new Map<string, ProgramYearComparison[]>();
  for (const r of allYearsRes.results) {
    appendToMapList(comparisonByCode, r.program_code, {
      year: r.fiscal_year,
      budgetAmount: Number(r.budget_amount) || 0,
      actualAmount: Number(r.actual_amount) || 0,
      actualPct: safePct(Number(r.actual_amount) || 0, Number(r.budget_amount) || 0),
    });
  }

  const priorityPrograms: PriorityProgram[] = [];
  let supportingProgram: PriorityProgram | null = null;
  let latestUpdated: string | null = null;

  for (const row of summaryRes.results) {
    if (row.latest_updated && (!latestUpdated || row.latest_updated > latestUpdated)) {
      latestUpdated = row.latest_updated;
    }
    const isSupporting = Boolean(row.is_supporting);
    const budgetAmount = Number(row.budget_amount) || 0;
    const actualAmount = Number(row.actual_amount) || 0;
    const progress = safePct(actualAmount, budgetAmount);
    const provList = provincesByProgram.get(row.program_name) ?? [];
    const agencies = (row.agencies_csv ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const program: PriorityProgram = {
      id: `prog-${row.program_code.toLowerCase()}`,
      code: isSupporting ? "SUP" : `PR-${row.program_code}`,
      rawCode: row.program_code,
      name: row.program_name,
      shortName: formatShortProgramName(row.program_name),
      category: normalizeCategory(row.category, isSupporting),
      isSupporting,
      status: getStatusFromActualPct(progress),
      progress,
      budgetAmount,
      actualAmount,
      heldAmount: Number(row.held_amount) || 0,
      netAmount: Number(row.net_amount) || 0,
      refundAmount: Number(row.refund_amount) || 0,
      monthlyActual: [],
      provinceCount: Number(row.province_count) || 0,
      districtCount: Number(row.district_count) || 0,
      unitCount: Number(row.unit_count) || 0,
      leadAgency: formatLeadAgency(agencies),
      agencies,
      topOutputs: outputsByProgram.get(row.program_name) ?? [],
      indicators: indicatorsByProgram.get(row.program_name) ?? [],
      yearComparison: comparisonByCode.get(row.program_code) ?? [],
      provinces: provList,
      primaryCoordinates: provList[0]?.coordinates ?? [118.0, -2.5],
      periodLabel: `FY ${year}`,
    };

    if (isSupporting) supportingProgram = program;
    else priorityPrograms.push(program);
  }

  const provincesByAgencyProgram = new Map<string, ProgramProvinceMetric[]>();
  for (const row of agencyProgProvRes.results) {
    appendToMapList(
      provincesByAgencyProgram,
      `${row.agency_code}::${row.program_name}`,
      mapProvinceMetricRow(row),
    );
  }

  const outputsByAgencyProgram = new Map<string, ProgramOutputItem[]>();
  for (const row of agencyProgOutRes.results) {
    appendToMapList(
      outputsByAgencyProgram,
      `${row.agency_code}::${row.program_name}`,
      mapOutputItemRow(row),
    );
  }

  const programByName = new Map<string, PriorityProgram>();
  for (const p of priorityPrograms) programByName.set(p.name, p);
  if (supportingProgram) programByName.set(supportingProgram.name, supportingProgram);

  const programsByAgency = new Map<string, AgencyProgramSlice[]>();
  for (const row of agencyProgramRes.results) {
    const matched = programByName.get(row.program_name);
    const budgetAmount = Number(row.budget_amount) || 0;
    const actualAmount = Number(row.actual_amount) || 0;
    const sliceKey = `${row.agency_code}::${row.program_name}`;
    appendToMapList(programsByAgency, row.agency_code, {
      programId: matched?.id ?? row.program_name,
      programCode: matched?.code ?? (row.is_supporting ? "SUP" : "PR"),
      programRawCode: matched?.rawCode ?? "00",
      programName: row.program_name,
      category: matched?.category ?? "supporting",
      isSupporting: Boolean(row.is_supporting),
      budgetAmount,
      actualAmount,
      actualPct: safePct(actualAmount, budgetAmount),
      heldAmount: Number(row.held_amount) || 0,
      unitCount: Number(row.unit_count) || 0,
      provinceCount: Number(row.province_count) || 0,
      districtCount: Number(row.district_count) || 0,
      provinces: provincesByAgencyProgram.get(sliceKey) ?? [],
      topOutputs: outputsByAgencyProgram.get(sliceKey) ?? [],
    });
  }

  const provincesByAgency = new Map<string, ProgramProvinceMetric[]>();
  for (const row of agencyProvinceRes.results) {
    appendToMapList(provincesByAgency, row.agency_code, mapProvinceMetricRow(row));
  }

  const outputsByAgency = new Map<string, ProgramOutputItem[]>();
  for (const row of agencyOutputRes.results) {
    appendToMapList(outputsByAgency, row.agency_code, mapOutputItemRow(row));
  }

  const agencies: AgencySummary[] = agencySummaryRes.results.map((row) => {
    const budgetAmount = Number(row.budget_amount) || 0;
    const actualAmount = Number(row.actual_amount) || 0;
    const progress = safePct(actualAmount, budgetAmount);
    const provList = provincesByAgency.get(row.agency_code) ?? [];
    return {
      agencyCode: row.agency_code,
      name: row.agency_name,
      status: getStatusFromActualPct(progress),
      progress,
      budgetAmount,
      actualAmount,
      heldAmount: Number(row.held_amount) || 0,
      netAmount: Number(row.net_amount) || 0,
      refundAmount: Number(row.refund_amount) || 0,
      programCount: Number(row.program_count) || 0,
      provinceCount: Number(row.province_count) || 0,
      districtCount: Number(row.district_count) || 0,
      unitCount: Number(row.unit_count) || 0,
      programs: programsByAgency.get(row.agency_code) ?? [],
      provinces: provList,
      topOutputs: outputsByAgency.get(row.agency_code) ?? [],
      primaryCoordinates: provList[0]?.coordinates ?? [118.0, -2.5],
    };
  });

  return {
    periodLabel: `FY ${year}`,
    activeYear: year,
    availableYears,
    updatedAtLabel: formatSyncTimestamp(latestUpdated),
    priorityPrograms,
    supportingProgram,
    agencies,
    provinceContracts,
    fundingSources,
  };
}

async function getFieldDataset(
  db: D1Database,
  requestedYear?: string,
): Promise<CommandCenterDataset> {
  const { year, availableYears } = await resolveLatestYear(
    db,
    "field_deployments",
    requestedYear,
  );
  const [base, fieldProvRes, flowRes] = await Promise.all([
    getDashboardDataset(db, year),
    db
      .prepare(
        `SELECT
          program_name, province_code, MIN(province_name) AS province_name,
          SUM(actual_amount) AS actual_amount,
          SUM(beneficiary_count) AS beneficiary_count
        FROM field_deployments
        WHERE fiscal_year = ?
        GROUP BY program_name, province_code
        ORDER BY SUM(actual_amount) DESC`,
      )
      .bind(year)
      .all<{
        program_name: string;
        province_code: string;
        province_name: string;
        actual_amount: number;
        beneficiary_count: number;
      }>(),
    db
      .prepare(
        `SELECT
          program_name, source_province_code,
          province_code AS target_province_code,
          SUM(actual_amount) AS actual_amount
        FROM field_deployments
        WHERE fiscal_year = ? AND source_province_code <> province_code
        GROUP BY program_name, source_province_code, province_code
        HAVING SUM(actual_amount) > 0
        ORDER BY SUM(actual_amount) DESC`,
      )
      .bind(year)
      .all<{
        program_name: string;
        source_province_code: string;
        target_province_code: string;
        actual_amount: number;
      }>(),
  ]);

  const provsByProg = new Map<string, ProgramProvinceMetric[]>();
  for (const r of fieldProvRes.results) {
    const metric = mapProvinceMetricRow(r);
    const ben = Number(r.beneficiary_count) || 0;
    if (ben > 0) metric.beneficiaryCount = ben;
    appendToMapList(provsByProg, r.program_name, metric);
  }

  const flowsByProg = new Map<string, FieldFlowArc[]>();
  for (const r of flowRes.results) {
    const src = getProvinceGeo(r.source_province_code);
    const dst = getProvinceGeo(r.target_province_code);
    appendToMapList(flowsByProg, r.program_name, {
      sourceProvinceCode: src.code,
      sourceProvinceName: src.name,
      sourceCoordinates: src.coordinates,
      targetProvinceCode: dst.code,
      targetProvinceName: dst.name,
      targetCoordinates: dst.coordinates,
      actualAmount: Number(r.actual_amount) || 0,
    });
  }

  const enhanceProgram = (p: PriorityProgram): PriorityProgram => {
    const fieldProvs = provsByProg.get(p.name) ?? p.provinces;
    return {
      ...p,
      provinces: fieldProvs,
      fieldFlows: flowsByProg.get(p.name) ?? [],
      primaryCoordinates: fieldProvs[0]?.coordinates ?? p.primaryCoordinates,
    };
  };

  return {
    ...base,
    availableYears,
    priorityPrograms: base.priorityPrograms.map(enhanceProgram),
    supportingProgram: base.supportingProgram
      ? enhanceProgram(base.supportingProgram)
      : null,
    provinceContracts: {},
    fundingSources: [],
  };
}

function buildWhereClause(args: {
  year: string;
  provinceCode: string;
  programName?: string;
  category?: string;
  agencyCode?: string;
  districtCode?: string;
}): { whereSql: string; params: string[] } {
  const conditions = ["fiscal_year = ?", "province_code = ?"];
  const params: string[] = [args.year, args.provinceCode];
  if (args.programName) {
    conditions.push("program_name = ?");
    params.push(args.programName);
  }
  if (args.category && args.category !== "all") {
    conditions.push("category = ?");
    params.push(args.category);
  }
  if (args.agencyCode) {
    conditions.push("agency_code = ?");
    params.push(args.agencyCode);
  }
  if (args.districtCode) {
    conditions.push("district_code = ?");
    params.push(args.districtCode);
  }
  return { whereSql: conditions.join(" AND "), params };
}

async function computeSourceSummary(
  db: D1Database,
  targetProvinceCode: string,
  whereSql: string,
  params: string[],
): Promise<FieldSourceSummary> {
  const { results } = await db
    .prepare(
      `SELECT source_province_code, SUM(actual_amount) AS actual_amount
       FROM field_deployments
       WHERE ${whereSql}
       GROUP BY source_province_code
       HAVING SUM(actual_amount) > 0
       ORDER BY SUM(actual_amount) DESC`,
    )
    .bind(...params)
    .all<{ source_province_code: string; actual_amount: number }>();

  let localAmount = 0;
  let inflowAmount = 0;
  const inflowRows: Array<{
    provinceCode: string;
    provinceName: string;
    actualAmount: number;
  }> = [];

  for (const r of results) {
    const amt = Number(r.actual_amount) || 0;
    if (r.source_province_code === targetProvinceCode) {
      localAmount += amt;
    } else {
      inflowAmount += amt;
      const geo = getProvinceGeo(r.source_province_code);
      inflowRows.push({
        provinceCode: geo.code,
        provinceName: geo.shortName,
        actualAmount: amt,
      });
    }
  }

  const totalAmount = localAmount + inflowAmount;
  return {
    localAmount,
    inflowAmount,
    totalAmount,
    sources: inflowRows.map((s) => ({
      ...s,
      sharePct: safePct(s.actualAmount, totalAmount),
    })),
  };
}

function queryToRecord(url: URL): Record<string, string> {
  const rec: Record<string, string> = {};
  url.searchParams.forEach((v, k) => {
    rec[k] = v;
  });
  return rec;
}

async function handleApi(request: Request, env: Env, url: URL): Promise<Response> {
  if (
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    request.method !== "OPTIONS"
  ) {
    return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
      status: 405,
      headers: { ...SECURITY_HEADERS, Allow: "GET, HEAD, OPTIONS" },
    });
  }

  const path = url.pathname;

  if (path === "/health") {
    try {
      await env.DB.prepare("SELECT 1").first();
      return json({
        status: "ok",
        service: "command-center-worker",
        database: "cloudflare-d1",
        timestamp: new Date().toISOString(),
      });
    } catch {
      return json(
        { status: "degraded", service: "command-center-worker", database: "unreachable" },
        503,
      );
    }
  }

  if (path === "/api/dashboard") {
    const yearRes = validateYearParam(url.searchParams.get("year"));
    if (!yearRes.ok) return json({ error: yearRes.error }, yearRes.status);
    return json(await getDashboardDataset(env.DB, yearRes.value));
  }

  if (path === "/api/field") {
    const yearRes = validateYearParam(url.searchParams.get("year"));
    if (!yearRes.ok) return json({ error: yearRes.error }, yearRes.status);
    return json(await getFieldDataset(env.DB, yearRes.value));
  }

  if (path === "/api/locations") {
    const yearRes = validateYearParam(url.searchParams.get("year"));
    if (!yearRes.ok) return json({ error: yearRes.error }, yearRes.status);
    const modeRes = validateLocationModeParam(url.searchParams.get("mode"));
    if (!modeRes.ok) return json({ error: modeRes.error }, modeRes.status);

    const mode = modeRes.value;
    const table = mode === "field" ? "field_deployments" : "program_allocations";
    const { year } = await resolveLatestYear(env.DB, table, yearRes.value);

    const sql =
      mode === "field"
        ? `SELECT province_code, district_code, MAX(district_name) AS district_name,
                  0 AS budget_amount, SUM(actual_amount) AS actual_amount,
                  COUNT(DISTINCT program_name) AS program_count
           FROM field_deployments
           WHERE fiscal_year = ? AND district_code <> '00'
           GROUP BY province_code, district_code
           ORDER BY SUM(actual_amount) DESC`
        : `SELECT province_code, district_code, MAX(district_name) AS district_name,
                  SUM(budget_amount) AS budget_amount,
                  SUM(actual_amount - refund_amount) AS actual_amount,
                  COUNT(DISTINCT program_name) AS program_count
           FROM program_allocations
           WHERE fiscal_year = ? AND district_code <> '00'
           GROUP BY province_code, district_code
           ORDER BY SUM(actual_amount - refund_amount) DESC`;

    const { results } = await env.DB.prepare(sql).bind(year).all<{
      province_code: string;
      district_code: string;
      district_name: string;
      budget_amount: number;
      actual_amount: number;
      program_count: number;
    }>();

    const districts = results.map((r) => {
      const provGeo = getProvinceGeo(r.province_code);
      const budgetAmount = Number(r.budget_amount) || 0;
      const actualAmount = Number(r.actual_amount) || 0;
      return {
        provinceCode: provGeo.code,
        provinceName: provGeo.name,
        region: provGeo.region,
        districtCode: r.district_code,
        districtName: formatKabkotaDisplayName(
          r.district_name,
          r.district_code,
          provGeo.name,
        ),
        coordinates: getKabkotaCoordinates(
          provGeo.code,
          r.district_code,
          r.district_name,
        ),
        budgetAmount,
        actualAmount,
        actualPct: safePct(actualAmount, budgetAmount),
        programCount: Number(r.program_count) || 0,
      };
    });

    return json({ districts });
  }

  // /api/provinces/:code/(districts|outputs)
  const provMatch = path.match(/^\/api\/provinces\/([^/]+)\/(districts|outputs)$/);
  if (provMatch) {
    const [, codeParam, action] = provMatch;
    const parsed = parseProvinceRouteParams(codeParam, queryToRecord(url), {
      includeDistrictCode: action === "outputs",
    });
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
    const {
      provinceCode,
      programName,
      category,
      agencyCode,
      districtCode,
      requestedYear,
    } = parsed.value;
    const { year } = await resolveLatestYear(
      env.DB,
      "program_allocations",
      requestedYear,
    );
    const { whereSql, params } = buildWhereClause({
      year,
      provinceCode,
      programName,
      category,
      agencyCode,
      districtCode: action === "outputs" ? districtCode : undefined,
    });

    if (action === "outputs") {
      const { results } = await env.DB.prepare(
        `SELECT output_code, output_name, MAX(output_unit) AS output_unit,
                COUNT(DISTINCT unit_code) AS unit_count, MIN(district_name) AS district_name,
                SUM(budget_amount) AS budget_amount,
                SUM(actual_amount - refund_amount) AS actual_amount,
                SUM(held_amount) AS held_amount
         FROM program_allocations
         WHERE ${whereSql}
         GROUP BY output_code, output_name
         ORDER BY SUM(budget_amount) DESC
         LIMIT 20`,
      )
        .bind(...params)
        .all<{
          output_code: string;
          output_name: string;
          output_unit: string | null;
          unit_count: number;
          district_name: string;
          budget_amount: number;
          actual_amount: number;
          held_amount: number;
        }>();

      return json({
        outputs: results.map((r) => {
          const budgetAmount = Number(r.budget_amount) || 0;
          const actualAmount = Number(r.actual_amount) || 0;
          return {
            code: r.output_code,
            name: r.output_name,
            unit: r.output_unit ?? undefined,
            unitCount: Number(r.unit_count) || 0,
            districtName: r.district_name,
            budgetAmount,
            actualAmount,
            actualPct: safePct(actualAmount, budgetAmount),
            heldAmount: Number(r.held_amount) || 0,
          };
        }),
      });
    }

    const [distRes, progRes, contractRes] = await Promise.all([
      env.DB.prepare(
        `SELECT district_code, MAX(district_name) AS district_name,
                SUM(budget_amount) AS budget_amount,
                SUM(actual_amount - refund_amount) AS actual_amount,
                SUM(held_amount) AS held_amount,
                COUNT(DISTINCT program_name) AS program_count,
                COUNT(DISTINCT CASE WHEN is_supporting = 0 THEN program_name END) AS priority_program_count,
                COUNT(DISTINCT CASE WHEN is_supporting = 1 THEN program_name END) AS supporting_program_count,
                COUNT(DISTINCT unit_code) AS unit_count
         FROM program_allocations
         WHERE ${whereSql}
         GROUP BY district_code
         ORDER BY SUM(budget_amount) DESC`,
      )
        .bind(...params)
        .all<{
          district_code: string;
          district_name: string;
          budget_amount: number;
          actual_amount: number;
          held_amount: number;
          program_count: number;
          priority_program_count: number;
          supporting_program_count: number;
          unit_count: number;
        }>(),
      env.DB.prepare(
        `SELECT district_code, program_code, program_name,
                MAX(category) AS category, MAX(is_supporting) AS is_supporting,
                SUM(budget_amount) AS budget_amount,
                SUM(actual_amount - refund_amount) AS actual_amount,
                SUM(held_amount) AS held_amount
         FROM program_allocations
         WHERE ${whereSql}
         GROUP BY district_code, program_code, program_name
         ORDER BY district_code, SUM(budget_amount) DESC`,
      )
        .bind(...params)
        .all<{
          district_code: string;
          program_code: string;
          program_name: string;
          category: string;
          is_supporting: number;
          budget_amount: number;
          actual_amount: number;
          held_amount: number;
        }>(),
      env.DB.prepare(
        `SELECT district_code, SUM(contract_count) AS total_contracts,
                SUM(contract_amount) AS contract_amount,
                SUM(disbursed_amount) AS disbursed_amount,
                SUM(outstanding_amount) AS outstanding_amount,
                SUM(on_time_count) AS on_time_count,
                SUM(pending_count) AS pending_count,
                SUM(delayed_count) AS delayed_count
         FROM contract_summaries
         WHERE fiscal_year = ? AND province_code = ?
         GROUP BY district_code`,
      )
        .bind(year, provinceCode)
        .all<{
          district_code: string;
          total_contracts: number;
          contract_amount: number;
          disbursed_amount: number;
          outstanding_amount: number;
          on_time_count: number;
          pending_count: number;
          delayed_count: number;
        }>(),
    ]);

    const contractsByDist = new Map<string, ContractSummary>();
    for (const c of contractRes.results) {
      contractsByDist.set(c.district_code, {
        totalContracts: Number(c.total_contracts) || 0,
        contractAmount: Number(c.contract_amount) || 0,
        disbursedAmount: Number(c.disbursed_amount) || 0,
        outstandingAmount: Number(c.outstanding_amount) || 0,
        onTimeCount: Number(c.on_time_count) || 0,
        pendingCount: Number(c.pending_count) || 0,
        delayedCount: Number(c.delayed_count) || 0,
      });
    }

    const progsByDist = new Map<string, ProvinceProgramSlice[]>();
    for (const p of progRes.results) {
      const isSupporting = Boolean(p.is_supporting);
      const budgetAmount = Number(p.budget_amount) || 0;
      const actualAmount = Number(p.actual_amount) || 0;
      appendToMapList(progsByDist, p.district_code, {
        programId: `prog-${p.program_code.toLowerCase()}`,
        programCode: isSupporting ? "SUP" : `PR-${p.program_code}`,
        programRawCode: p.program_code,
        programName: p.program_name,
        category: normalizeCategory(p.category, isSupporting),
        budgetAmount,
        actualAmount,
        actualPct: safePct(actualAmount, budgetAmount),
        heldAmount: Number(p.held_amount) || 0,
      });
    }

    const provinceGeo = getProvinceGeo(provinceCode);
    const districts: DistrictMapSummary[] = distRes.results.map((r) => {
      const budgetAmount = Number(r.budget_amount) || 0;
      const actualAmount = Number(r.actual_amount) || 0;
      const actualPct = safePct(actualAmount, budgetAmount);
      const programs = progsByDist.get(r.district_code) ?? [];
      const lead = programs[0];
      return {
        provinceCode,
        districtCode: r.district_code,
        districtName: formatKabkotaDisplayName(
          r.district_name,
          r.district_code,
          provinceGeo.name,
        ),
        rawName: r.district_name,
        coordinates: getKabkotaCoordinates(
          provinceCode,
          r.district_code,
          r.district_name,
        ),
        budgetAmount,
        actualAmount,
        actualPct,
        heldAmount: Number(r.held_amount) || 0,
        netAmount: actualAmount,
        status: getStatusFromActualPct(actualPct),
        programCount: Number(r.program_count) || 0,
        priorityProgramCount: Number(r.priority_program_count) || 0,
        supportingProgramCount: Number(r.supporting_program_count) || 0,
        unitCount: Number(r.unit_count) || 0,
        leadProgramName: lead?.programName ?? "",
        leadProgramCategory: lead?.category ?? "supporting",
        leadProgramRawCode: lead?.programRawCode ?? "00",
        monthlyActual: [],
        contractSummary: contractsByDist.get(r.district_code),
        programs,
      };
    });

    return json({ districts });
  }

  // /api/field/provinces/:code/(districts|outputs|sites)
  const fieldMatch = path.match(
    /^\/api\/field\/provinces\/([^/]+)\/(districts|outputs|sites)$/,
  );
  if (fieldMatch) {
    const [, codeParam, action] = fieldMatch;

    if (action === "sites") {
      const provRes = validateProvinceCodeParam(codeParam);
      if (!provRes.ok) return json({ error: provRes.error }, provRes.status);
      const distRes = validateDistrictCodeParam(
        url.searchParams.get("districtCode"),
      );
      if (!distRes.ok) return json({ error: distRes.error }, distRes.status);
      const progRes = validateProgramNameParam(
        url.searchParams.get("programName"),
      );
      if (!progRes.ok) return json({ error: progRes.error }, progRes.status);

      const provinceCode = provRes.value;
      const districtCode = distRes.value;
      if (!districtCode || districtCode === "00") {
        return json({ points: [] satisfies FieldSitePoint[] });
      }

      const conditions = ["province_code = ?", "district_code = ?"];
      const params: string[] = [provinceCode, districtCode];
      if (progRes.value) {
        conditions.push("LOWER(program_name) = LOWER(?)");
        params.push(progRes.value);
      }

      const { results } = await env.DB.prepare(
        `SELECT id, site_type, program_name, site_name,
                province_code, province_name, district_code, district_name,
                address, latitude, longitude, status, inspection_date,
                output_code, output_name, estimated_value, beneficiary_capacity,
                photo_url, thumbnail_url
         FROM field_sites
         WHERE ${conditions.join(" AND ")}
         ORDER BY id ASC
         LIMIT 200`,
      )
        .bind(...params)
        .all<{
          id: number;
          site_type: string;
          program_name: string;
          site_name: string;
          province_code: string;
          province_name: string;
          district_code: string;
          district_name: string;
          address: string | null;
          latitude: number;
          longitude: number;
          status: string | null;
          inspection_date: string | null;
          output_code: string | null;
          output_name: string | null;
          estimated_value: number | null;
          beneficiary_capacity: number | null;
          photo_url: string | null;
          thumbnail_url: string | null;
        }>();

      const provGeo = getProvinceGeo(provinceCode);
      return json({
        points: results.map((r) => ({
          id: Number(r.id),
          siteType: r.site_type,
          programName: r.program_name,
          siteName: r.site_name,
          provinceCode,
          provinceName: provGeo.name,
          districtCode: r.district_code,
          districtName: formatKabkotaDisplayName(
            r.district_name,
            r.district_code,
            provGeo.name,
          ),
          coordinates: [Number(r.longitude), Number(r.latitude)],
          photoUrl: sanitizeExternalUrl(r.photo_url),
          thumbnailUrl: sanitizeExternalUrl(r.thumbnail_url),
          outputCode: r.output_code,
          outputName: r.output_name,
          status: r.status,
          inspectionDate: r.inspection_date,
          address: r.address,
          estimatedValue: r.estimated_value,
          beneficiaryCapacity: r.beneficiary_capacity,
        })),
      });
    }

    const parsed = parseProvinceRouteParams(codeParam, queryToRecord(url), {
      includeDistrictCode: action === "outputs",
    });
    if (!parsed.ok) return json({ error: parsed.error }, parsed.status);
    const {
      provinceCode,
      programName,
      category,
      agencyCode,
      districtCode,
      requestedYear,
    } = parsed.value;
    const { year } = await resolveLatestYear(
      env.DB,
      "field_deployments",
      requestedYear,
    );
    const { whereSql, params } = buildWhereClause({
      year,
      provinceCode,
      programName,
      category,
      agencyCode,
      districtCode: action === "outputs" ? districtCode : undefined,
    });

    if (action === "outputs") {
      const [outRes, sourceSummary] = await Promise.all([
        env.DB.prepare(
          `SELECT f.output_code,
                  COALESCE(
                    (SELECT MAX(a.output_name) FROM program_allocations a WHERE a.output_code = f.output_code),
                    f.output_code
                  ) AS output_name,
                  (SELECT MAX(a.output_unit) FROM program_allocations a WHERE a.output_code = f.output_code) AS output_unit,
                  SUM(f.unit_count) AS unit_count,
                  MIN(f.district_name) AS district_name,
                  SUM(f.actual_amount) AS actual_amount,
                  SUM(CASE WHEN f.source_province_code = ? THEN f.actual_amount ELSE 0 END) AS local_amount,
                  SUM(CASE WHEN f.source_province_code <> ? THEN f.actual_amount ELSE 0 END) AS inflow_amount,
                  SUM(f.beneficiary_count) AS beneficiary_count
           FROM field_deployments f
           WHERE ${whereSql}
           GROUP BY f.output_code
           ORDER BY SUM(f.actual_amount) DESC
           LIMIT 20`,
        )
          .bind(provinceCode, provinceCode, ...params)
          .all<{
            output_code: string;
            output_name: string;
            output_unit: string | null;
            unit_count: number;
            district_name: string;
            actual_amount: number;
            local_amount: number;
            inflow_amount: number;
            beneficiary_count: number;
          }>(),
        districtCode
          ? computeSourceSummary(env.DB, provinceCode, whereSql, params)
          : Promise.resolve(null),
      ]);

      return json({
        outputs: outRes.results.map((r) => ({
          code: r.output_code,
          name: r.output_name,
          unit: r.output_unit ?? undefined,
          unitCount: Number(r.unit_count) || 0,
          districtName: r.district_name,
          actualAmount: Number(r.actual_amount) || 0,
          localAmount: Math.max(0, Number(r.local_amount) || 0),
          inflowAmount: Math.max(0, Number(r.inflow_amount) || 0),
          beneficiaryCount: Number(r.beneficiary_count) || undefined,
        })),
        sourceSummary,
      });
    }

    const [distRes, progRes, flowRes, sourceSummary] = await Promise.all([
      env.DB.prepare(
        `SELECT district_code, MAX(district_name) AS district_name,
                SUM(actual_amount) AS actual_amount,
                COUNT(DISTINCT program_name) AS program_count,
                COUNT(DISTINCT CASE WHEN is_supporting = 0 THEN program_name END) AS priority_program_count,
                COUNT(DISTINCT CASE WHEN is_supporting = 1 THEN program_name END) AS supporting_program_count,
                SUM(unit_count) AS unit_count
         FROM field_deployments
         WHERE ${whereSql}
         GROUP BY district_code
         ORDER BY SUM(actual_amount) DESC`,
      )
        .bind(...params)
        .all<{
          district_code: string;
          district_name: string;
          actual_amount: number;
          program_count: number;
          priority_program_count: number;
          supporting_program_count: number;
          unit_count: number;
        }>(),
      env.DB.prepare(
        `SELECT district_code, program_code, program_name,
                MAX(category) AS category, MAX(is_supporting) AS is_supporting,
                SUM(actual_amount) AS actual_amount,
                SUM(beneficiary_count) AS beneficiary_count
         FROM field_deployments
         WHERE ${whereSql}
         GROUP BY district_code, program_code, program_name
         ORDER BY district_code, SUM(actual_amount) DESC`,
      )
        .bind(...params)
        .all<{
          district_code: string;
          program_code: string;
          program_name: string;
          category: string;
          is_supporting: number;
          actual_amount: number;
          beneficiary_count: number;
        }>(),
      env.DB.prepare(
        `SELECT source_province_code, district_code,
                MAX(district_name) AS district_name,
                SUM(actual_amount) AS actual_amount
         FROM field_deployments
         WHERE ${whereSql} AND source_province_code <> ?
         GROUP BY source_province_code, district_code
         HAVING SUM(actual_amount) > 0
         ORDER BY SUM(actual_amount) DESC`,
      )
        .bind(...params, provinceCode)
        .all<{
          source_province_code: string;
          district_code: string;
          district_name: string;
          actual_amount: number;
        }>(),
      computeSourceSummary(env.DB, provinceCode, whereSql, params),
    ]);

    const progsByDist = new Map<string, ProvinceProgramSlice[]>();
    for (const p of progRes.results) {
      const isSupporting = Boolean(p.is_supporting);
      appendToMapList(progsByDist, p.district_code, {
        programId: `prog-${p.program_code.toLowerCase()}`,
        programCode: isSupporting ? "SUP" : `PR-${p.program_code}`,
        programRawCode: p.program_code,
        programName: p.program_name,
        category: normalizeCategory(p.category, isSupporting),
        budgetAmount: 0,
        actualAmount: Number(p.actual_amount) || 0,
        actualPct: 0,
        heldAmount: 0,
        beneficiaryCount: Number(p.beneficiary_count) || undefined,
      });
    }

    const provinceGeo = getProvinceGeo(provinceCode);
    const districts: DistrictMapSummary[] = distRes.results.map((r) => {
      const programs = progsByDist.get(r.district_code) ?? [];
      const lead = programs[0];
      return {
        provinceCode,
        districtCode: r.district_code,
        districtName: formatKabkotaDisplayName(
          r.district_name,
          r.district_code,
          provinceGeo.name,
        ),
        rawName: r.district_name,
        coordinates: getKabkotaCoordinates(
          provinceCode,
          r.district_code,
          r.district_name,
        ),
        budgetAmount: 0,
        actualAmount: Number(r.actual_amount) || 0,
        actualPct: 0,
        heldAmount: 0,
        netAmount: 0,
        status: "on_track",
        programCount: Number(r.program_count) || 0,
        priorityProgramCount: Number(r.priority_program_count) || 0,
        supportingProgramCount: Number(r.supporting_program_count) || 0,
        unitCount: Number(r.unit_count) || 0,
        leadProgramName: lead?.programName ?? "",
        leadProgramCategory: lead?.category ?? "supporting",
        leadProgramRawCode: lead?.programRawCode ?? "00",
        monthlyActual: [],
        programs,
      };
    });

    const districtFlows: FieldFlowArc[] = flowRes.results.map((r) => {
      const src = getProvinceGeo(r.source_province_code);
      return {
        sourceProvinceCode: src.code,
        sourceProvinceName: src.shortName,
        sourceCoordinates: src.coordinates,
        targetProvinceCode: provinceCode,
        targetDistrictCode: r.district_code,
        targetProvinceName: formatKabkotaDisplayName(
          r.district_name,
          r.district_code,
          provinceGeo.name,
        ),
        targetCoordinates: getKabkotaCoordinates(
          provinceCode,
          r.district_code,
          r.district_name,
        ),
        actualAmount: Number(r.actual_amount) || 0,
      };
    });

    return json({ districts, sourceSummary, districtFlows });
  }

  return json({ error: "Endpoint not found" }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health" || url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url);
      } catch (err) {
        console.error(
          JSON.stringify({
            level: "error",
            msg: "Unhandled Worker API error",
            path: url.pathname,
            error: err instanceof Error ? err.message : String(err),
          }),
        );
        return json({ error: "Internal server error" }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
