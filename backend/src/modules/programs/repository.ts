import { getDb } from "../../db/sqlite";
import {
  getStatusFromActualPct,
  normalizeCategory,
} from "./data/category-meta";
import { getProvinceGeo } from "./data/indonesia-provinces.geo";
import {
  appendToMapList,
  formatLeadAgency,
  formatShortProgramName,
  formatSyncTimestamp,
  mapOutputItemRow,
  mapProvinceMetricRow,
  safePct,
} from "./server/mappers";
import type {
  AgencyProgramSlice,
  AgencySummary,
  CommandCenterDataset,
  ContractSummary,
  FieldFlowArc,
  FundingSourceSlice,
  PriorityProgram,
  ProgramIndicatorItem,
  ProgramOutputItem,
  ProgramProvinceMetric,
  ProgramYearComparison,
} from "./types";

export function resolveLatestYear(
  table: "program_allocations" | "field_deployments",
  requestedYear?: string,
): { year: string; availableYears: string[] } {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT DISTINCT fiscal_year FROM ${table} ORDER BY fiscal_year DESC`,
    )
    .all() as Array<{ fiscal_year: string }>;

  const availableYears =
    rows.length > 0 ? rows.map((r) => r.fiscal_year) : ["2026"];
  const currentYear = String(new Date().getFullYear());
  let year = requestedYear?.trim();
  if (!year || !availableYears.includes(year)) {
    year = availableYears.includes(currentYear)
      ? currentYear
      : availableYears[0];
  }
  return { year, availableYears };
}

export class SqliteProgramRepository {
  getDashboardDataset(requestedYear?: string): CommandCenterDataset {
    const db = getDb();
    const { year, availableYears } = resolveLatestYear(
      "program_allocations",
      requestedYear,
    );

    const summaryRows = db
      .prepare(
        `SELECT
          program_code,
          program_name,
          MAX(category) AS category,
          MAX(is_supporting) AS is_supporting,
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
      .all(year) as Array<{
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
    }>;

    const provinceRows = db
      .prepare(
        `SELECT
          program_name,
          province_code,
          MIN(province_name) AS province_name,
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
      .all(year) as Array<{
      program_name: string;
      province_code: string;
      province_name: string;
      budget_amount: number;
      actual_amount: number;
      held_amount: number;
      refund_amount: number;
      net_amount: number;
    }>;

    const outputRows = db
      .prepare(
        `SELECT
          program_name,
          output_code,
          output_name,
          MAX(output_unit) AS output_unit,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY program_name, output_code, output_name
        ORDER BY program_name, SUM(budget_amount) DESC`,
      )
      .all(year) as Array<{
      program_name: string;
      output_code: string;
      output_name: string;
      output_unit: string | null;
      budget_amount: number;
      actual_amount: number;
    }>;

    const indicatorRows = db
      .prepare(
        `SELECT
          program_name,
          indicator_name,
          unit,
          SUM(target_value) AS target_value,
          SUM(achieved_value) AS achieved_value,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount,
          SUM(refund_amount) AS refund_amount
        FROM program_indicators
        WHERE fiscal_year = ?
        GROUP BY program_name, indicator_name, unit`,
      )
      .all(year) as Array<{
      program_name: string;
      indicator_name: string;
      unit: string;
      target_value: number;
      achieved_value: number;
      budget_amount: number;
      actual_amount: number;
      refund_amount: number;
    }>;

    const contractRows = db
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
      .all(year) as Array<{
      province_code: string;
      total_contracts: number;
      contract_amount: number;
      disbursed_amount: number;
      outstanding_amount: number;
      on_time_count: number;
      pending_count: number;
      delayed_count: number;
    }>;

    const fundingRows = db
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
      .all(year) as Array<{
      source_name: string;
      budget_amount: number;
      actual_amount: number;
      held_amount: number;
    }>;

    const allYearsRows = db
      .prepare(
        `SELECT
          fiscal_year,
          program_code,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE is_supporting = 0
        GROUP BY fiscal_year, program_code
        ORDER BY fiscal_year ASC`,
      )
      .all() as Array<{
      fiscal_year: string;
      program_code: string;
      budget_amount: number;
      actual_amount: number;
    }>;

    const agencySummaryRows = db
      .prepare(
        `SELECT
          agency_code,
          MAX(agency_name) AS agency_name,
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
      .all(year) as Array<{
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
    }>;

    const agencyProgramRows = db
      .prepare(
        `SELECT
          agency_code,
          program_name,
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
      .all(year) as Array<{
      agency_code: string;
      program_name: string;
      is_supporting: number;
      budget_amount: number;
      actual_amount: number;
      held_amount: number;
      province_count: number;
      district_count: number;
      unit_count: number;
    }>;

    const agencyProvinceRows = db
      .prepare(
        `SELECT
          agency_code,
          province_code,
          MIN(province_name) AS province_name,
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
      .all(year) as Array<{
      agency_code: string;
      province_code: string;
      province_name: string;
      budget_amount: number;
      actual_amount: number;
      held_amount: number;
      refund_amount: number;
      net_amount: number;
    }>;

    const agencyOutputRows = db
      .prepare(
        `SELECT
          agency_code,
          output_code,
          output_name,
          MAX(output_unit) AS output_unit,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code, output_code, output_name
        ORDER BY agency_code, SUM(budget_amount) DESC`,
      )
      .all(year) as Array<{
      agency_code: string;
      output_code: string;
      output_name: string;
      output_unit: string | null;
      budget_amount: number;
      actual_amount: number;
    }>;

    const provincesByProgram = new Map<string, ProgramProvinceMetric[]>();
    for (const row of provinceRows) {
      appendToMapList(
        provincesByProgram,
        row.program_name,
        mapProvinceMetricRow(row),
      );
    }

    const outputsByProgram = new Map<string, ProgramOutputItem[]>();
    for (const row of outputRows) {
      appendToMapList(outputsByProgram, row.program_name, mapOutputItemRow(row));
    }

    const indicatorsByProgram = new Map<string, ProgramIndicatorItem[]>();
    for (const row of indicatorRows) {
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
    for (const row of contractRows) {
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

    const fundingSources: FundingSourceSlice[] = fundingRows.map((r) => ({
      sourceName: r.source_name,
      budgetAmount: Number(r.budget_amount) || 0,
      actualAmount: Number(r.actual_amount) || 0,
      heldAmount: Number(r.held_amount) || 0,
    }));

    const comparisonByCode = new Map<string, ProgramYearComparison[]>();
    for (const r of allYearsRows) {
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

    for (const row of summaryRows) {
      if (row.latest_updated && (!latestUpdated || row.latest_updated > latestUpdated)) {
        latestUpdated = row.latest_updated;
      }
      const isSupporting = Boolean(row.is_supporting);
      const budgetAmount = Number(row.budget_amount) || 0;
      const actualAmount = Number(row.actual_amount) || 0;
      const progress = safePct(actualAmount, budgetAmount);
      const provList = provincesByProgram.get(row.program_name) ?? [];
      const topProv = provList[0];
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
        primaryCoordinates: topProv?.coordinates ?? [118.0, -2.5],
        periodLabel: `FY ${year}`,
      };

      if (isSupporting) {
        supportingProgram = program;
      } else {
        priorityPrograms.push(program);
      }
    }

    const agencyProgramProvinceRows = db
      .prepare(
        `SELECT
          agency_code,
          program_name,
          province_code,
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
      .all(year) as Array<{
      agency_code: string;
      program_name: string;
      province_code: string;
      province_name: string;
      budget_amount: number;
      actual_amount: number;
      held_amount: number;
      refund_amount: number;
      net_amount: number;
    }>;

    const agencyProgramOutputRows = db
      .prepare(
        `SELECT
          agency_code,
          program_name,
          output_code,
          output_name,
          MAX(output_unit) AS output_unit,
          SUM(budget_amount) AS budget_amount,
          SUM(actual_amount - refund_amount) AS actual_amount
        FROM program_allocations
        WHERE fiscal_year = ?
        GROUP BY agency_code, program_name, output_code, output_name
        ORDER BY agency_code, program_name, SUM(budget_amount) DESC`,
      )
      .all(year) as Array<{
      agency_code: string;
      program_name: string;
      output_code: string;
      output_name: string;
      output_unit: string | null;
      budget_amount: number;
      actual_amount: number;
    }>;

    const provincesByAgencyProgram = new Map<string, ProgramProvinceMetric[]>();
    for (const row of agencyProgramProvinceRows) {
      appendToMapList(
        provincesByAgencyProgram,
        `${row.agency_code}::${row.program_name}`,
        mapProvinceMetricRow(row),
      );
    }

    const outputsByAgencyProgram = new Map<string, ProgramOutputItem[]>();
    for (const row of agencyProgramOutputRows) {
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
    for (const row of agencyProgramRows) {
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
    for (const row of agencyProvinceRows) {
      appendToMapList(provincesByAgency, row.agency_code, mapProvinceMetricRow(row));
    }

    const outputsByAgency = new Map<string, ProgramOutputItem[]>();
    for (const row of agencyOutputRows) {
      appendToMapList(outputsByAgency, row.agency_code, mapOutputItemRow(row));
    }

    const agencies: AgencySummary[] = agencySummaryRows.map((row) => {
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

  getFieldDataset(requestedYear?: string): CommandCenterDataset {
    const db = getDb();
    const { year, availableYears } = resolveLatestYear(
      "field_deployments",
      requestedYear,
    );

    // Start from the dashboard dataset for budget metadata, then replace geographic
    // distribution & flows with physical field_deployments data
    const base = this.getDashboardDataset(year);

    const fieldProvRows = db
      .prepare(
        `SELECT
          program_name,
          province_code,
          MIN(province_name) AS province_name,
          SUM(actual_amount) AS actual_amount,
          SUM(beneficiary_count) AS beneficiary_count
        FROM field_deployments
        WHERE fiscal_year = ?
        GROUP BY program_name, province_code
        ORDER BY SUM(actual_amount) DESC`,
      )
      .all(year) as Array<{
      program_name: string;
      province_code: string;
      province_name: string;
      actual_amount: number;
      beneficiary_count: number;
    }>;

    const flowRows = db
      .prepare(
        `SELECT
          program_name,
          source_province_code,
          province_code AS target_province_code,
          SUM(actual_amount) AS actual_amount
        FROM field_deployments
        WHERE fiscal_year = ?
          AND source_province_code <> province_code
        GROUP BY program_name, source_province_code, province_code
        HAVING SUM(actual_amount) > 0
        ORDER BY SUM(actual_amount) DESC`,
      )
      .all(year) as Array<{
      program_name: string;
      source_province_code: string;
      target_province_code: string;
      actual_amount: number;
    }>;

    const provsByProg = new Map<string, ProgramProvinceMetric[]>();
    for (const r of fieldProvRows) {
      const metric = mapProvinceMetricRow(r);
      const ben = Number(r.beneficiary_count) || 0;
      if (ben > 0) metric.beneficiaryCount = ben;
      appendToMapList(provsByProg, r.program_name, metric);
    }

    const flowsByProg = new Map<string, FieldFlowArc[]>();
    for (const r of flowRows) {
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
}

export const programRepository = new SqliteProgramRepository();
