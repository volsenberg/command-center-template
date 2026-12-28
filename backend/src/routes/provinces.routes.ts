import { Router } from "express";
import { getDb } from "../db/sqlite";
import {
  extractQueryString,
  parseProvinceRouteParams,
  validateDistrictCodeParam,
  validateProgramNameParam,
  validateProvinceCodeParam,
  validateYearParam,
} from "../lib/api-validation";
import { sanitizeExternalUrl } from "../lib/safe-url";
import { getOrSetServerCache } from "../lib/server-cache";
import { createRateLimitMiddleware } from "../middleware/rate-limit";
import {
  getStatusFromActualPct,
  normalizeCategory,
} from "../modules/programs/data/category-meta";
import {
  formatKabkotaDisplayName,
  getKabkotaCoordinates,
} from "../modules/programs/data/indonesia-kabkota.geo";
import { getProvinceGeo } from "../modules/programs/data/indonesia-provinces.geo";
import { resolveLatestYear } from "../modules/programs/repository";
import { safePct } from "../modules/programs/server/mappers";
import type {
  ContractSummary,
  DistrictMapSummary,
  FieldFlowArc,
  FieldSitePoint,
  FieldSourceSummary,
  ProvinceProgramSlice,
} from "../modules/programs/types";

const router = Router();
const drilldownLimiter = createRateLimitMiddleware();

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

router.get("/provinces/:code/districts", drilldownLimiter, async (req, res) => {
  const codeParam = Array.isArray(req.params.code)
    ? req.params.code[0]
    : req.params.code;
  const parsed = parseProvinceRouteParams(
    codeParam,
    req.query as Record<string, unknown>,
  );
  if (!parsed.ok) {
    res.status(parsed.status).json({ error: parsed.error });
    return;
  }

  const { provinceCode, programName, category, agencyCode, requestedYear } =
    parsed.value;

  try {
    const cacheKey = `prov-dist:${requestedYear ?? "latest"}:${provinceCode}:${programName ?? ""}:${category ?? ""}:${agencyCode ?? ""}`;
    const payload = await getOrSetServerCache(
      cacheKey,
      async () => {
        const db = getDb();
        const { year } = resolveLatestYear("program_allocations", requestedYear);
        const { whereSql, params } = buildWhereClause({
          year,
          provinceCode,
          programName,
          category,
          agencyCode,
        });

        const distRows = db
          .prepare(
            `SELECT
              district_code,
              MAX(district_name) AS district_name,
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
          .all(...params) as Array<{
          district_code: string;
          district_name: string;
          budget_amount: number;
          actual_amount: number;
          held_amount: number;
          program_count: number;
          priority_program_count: number;
          supporting_program_count: number;
          unit_count: number;
        }>;

        const progRows = db
          .prepare(
            `SELECT
              district_code,
              program_code,
              program_name,
              MAX(category) AS category,
              MAX(is_supporting) AS is_supporting,
              SUM(budget_amount) AS budget_amount,
              SUM(actual_amount - refund_amount) AS actual_amount,
              SUM(held_amount) AS held_amount
            FROM program_allocations
            WHERE ${whereSql}
            GROUP BY district_code, program_code, program_name
            ORDER BY district_code, SUM(budget_amount) DESC`,
          )
          .all(...params) as Array<{
          district_code: string;
          program_code: string;
          program_name: string;
          category: string;
          is_supporting: number;
          budget_amount: number;
          actual_amount: number;
          held_amount: number;
        }>;

        const contractRows = db
          .prepare(
            `SELECT
              district_code,
              SUM(contract_count) AS total_contracts,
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
          .all(year, provinceCode) as Array<{
          district_code: string;
          total_contracts: number;
          contract_amount: number;
          disbursed_amount: number;
          outstanding_amount: number;
          on_time_count: number;
          pending_count: number;
          delayed_count: number;
        }>;

        const contractsByDist = new Map<string, ContractSummary>();
        for (const c of contractRows) {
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
        for (const p of progRows) {
          const isSupporting = Boolean(p.is_supporting);
          const budgetAmount = Number(p.budget_amount) || 0;
          const actualAmount = Number(p.actual_amount) || 0;
          const slice: ProvinceProgramSlice = {
            programId: `prog-${p.program_code.toLowerCase()}`,
            programCode: isSupporting ? "SUP" : `PR-${p.program_code}`,
            programRawCode: p.program_code,
            programName: p.program_name,
            category: normalizeCategory(p.category, isSupporting),
            budgetAmount,
            actualAmount,
            actualPct: safePct(actualAmount, budgetAmount),
            heldAmount: Number(p.held_amount) || 0,
          };
          const list = progsByDist.get(p.district_code);
          if (list) list.push(slice);
          else progsByDist.set(p.district_code, [slice]);
        }

        const provinceGeo = getProvinceGeo(provinceCode);
        const districts: DistrictMapSummary[] = distRows.map((r) => {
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

        return { districts };
      },
      {
        namespace: "drilldown",
        shouldCache: (data) => !programName || data.districts.length > 0,
      },
    );

    res.json(payload);
  } catch (err) {
    console.error("Failed to fetch province districts:", err);
    res.status(500).json({ error: "Failed to load province district breakdown." });
  }
});

router.get("/provinces/:code/outputs", drilldownLimiter, async (req, res) => {
  const codeParam = Array.isArray(req.params.code)
    ? req.params.code[0]
    : req.params.code;
  const parsed = parseProvinceRouteParams(
    codeParam,
    req.query as Record<string, unknown>,
    { includeDistrictCode: true },
  );
  if (!parsed.ok) {
    res.status(parsed.status).json({ error: parsed.error });
    return;
  }

  const {
    provinceCode,
    programName,
    category,
    agencyCode,
    districtCode,
    requestedYear,
  } = parsed.value;

  try {
    const cacheKey = `prov-outputs:${requestedYear ?? "latest"}:${provinceCode}:${programName ?? ""}:${category ?? ""}:${agencyCode ?? ""}:${districtCode ?? ""}`;
    const payload = await getOrSetServerCache(
      cacheKey,
      async () => {
        const db = getDb();
        const { year } = resolveLatestYear("program_allocations", requestedYear);
        const { whereSql, params } = buildWhereClause({
          year,
          provinceCode,
          programName,
          category,
          agencyCode,
          districtCode,
        });

        const rows = db
          .prepare(
            `SELECT
              output_code,
              output_name,
              MAX(output_unit) AS output_unit,
              COUNT(DISTINCT unit_code) AS unit_count,
              MIN(district_name) AS district_name,
              SUM(budget_amount) AS budget_amount,
              SUM(actual_amount - refund_amount) AS actual_amount,
              SUM(held_amount) AS held_amount
            FROM program_allocations
            WHERE ${whereSql}
            GROUP BY output_code, output_name
            ORDER BY SUM(budget_amount) DESC
            LIMIT 20`,
          )
          .all(...params) as Array<{
          output_code: string;
          output_name: string;
          output_unit: string | null;
          unit_count: number;
          district_name: string;
          budget_amount: number;
          actual_amount: number;
          held_amount: number;
        }>;

        const outputs = rows.map((r) => {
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
        });

        return { outputs };
      },
      {
        namespace: "drilldown",
        shouldCache: (data) => !programName || data.outputs.length > 0,
      },
    );

    res.json(payload);
  } catch (err) {
    console.error("Failed to fetch province outputs:", err);
    res.status(500).json({ error: "Failed to load province deliverables." });
  }
});

function computeSourceSummary(
  targetProvinceCode: string,
  whereSql: string,
  params: string[],
): FieldSourceSummary {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        source_province_code,
        SUM(actual_amount) AS actual_amount
      FROM field_deployments
      WHERE ${whereSql}
      GROUP BY source_province_code
      HAVING SUM(actual_amount) > 0
      ORDER BY SUM(actual_amount) DESC`,
    )
    .all(...params) as Array<{
    source_province_code: string;
    actual_amount: number;
  }>;

  let localAmount = 0;
  let inflowAmount = 0;
  const inflowRows: Array<{ provinceCode: string; provinceName: string; actualAmount: number }> = [];

  for (const r of rows) {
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

router.get(
  "/field/provinces/:code/districts",
  drilldownLimiter,
  async (req, res) => {
    const codeParam = Array.isArray(req.params.code)
      ? req.params.code[0]
      : req.params.code;
    const parsed = parseProvinceRouteParams(
      codeParam,
      req.query as Record<string, unknown>,
    );
    if (!parsed.ok) {
      res.status(parsed.status).json({ error: parsed.error });
      return;
    }

    const { provinceCode, programName, category, agencyCode, requestedYear } =
      parsed.value;

    try {
      const cacheKey = `field-dist:${requestedYear ?? "latest"}:${provinceCode}:${programName ?? ""}:${category ?? ""}:${agencyCode ?? ""}`;
      const payload = await getOrSetServerCache(
        cacheKey,
        async () => {
          const db = getDb();
          const { year } = resolveLatestYear("field_deployments", requestedYear);
          const { whereSql, params } = buildWhereClause({
            year,
            provinceCode,
            programName,
            category,
            agencyCode,
          });

          const distRows = db
            .prepare(
              `SELECT
                district_code,
                MAX(district_name) AS district_name,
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
            .all(...params) as Array<{
            district_code: string;
            district_name: string;
            actual_amount: number;
            program_count: number;
            priority_program_count: number;
            supporting_program_count: number;
            unit_count: number;
          }>;

          const progRows = db
            .prepare(
              `SELECT
                district_code,
                program_code,
                program_name,
                MAX(category) AS category,
                MAX(is_supporting) AS is_supporting,
                SUM(actual_amount) AS actual_amount,
                SUM(beneficiary_count) AS beneficiary_count
              FROM field_deployments
              WHERE ${whereSql}
              GROUP BY district_code, program_code, program_name
              ORDER BY district_code, SUM(actual_amount) DESC`,
            )
            .all(...params) as Array<{
            district_code: string;
            program_code: string;
            program_name: string;
            category: string;
            is_supporting: number;
            actual_amount: number;
            beneficiary_count: number;
          }>;

          const flowRows = db
            .prepare(
              `SELECT
                source_province_code,
                district_code,
                MAX(district_name) AS district_name,
                SUM(actual_amount) AS actual_amount
              FROM field_deployments
              WHERE ${whereSql} AND source_province_code <> ?
              GROUP BY source_province_code, district_code
              HAVING SUM(actual_amount) > 0
              ORDER BY SUM(actual_amount) DESC`,
            )
            .all(...params, provinceCode) as Array<{
            source_province_code: string;
            district_code: string;
            district_name: string;
            actual_amount: number;
          }>;

          const progsByDist = new Map<string, ProvinceProgramSlice[]>();
          for (const p of progRows) {
            const isSupporting = Boolean(p.is_supporting);
            const slice: ProvinceProgramSlice = {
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
            };
            const list = progsByDist.get(p.district_code);
            if (list) list.push(slice);
            else progsByDist.set(p.district_code, [slice]);
          }

          const provinceGeo = getProvinceGeo(provinceCode);
          const districts: DistrictMapSummary[] = distRows.map((r) => {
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

          const districtFlows: FieldFlowArc[] = flowRows.map((r) => {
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

          const sourceSummary = computeSourceSummary(
            provinceCode,
            whereSql,
            params,
          );

          return { districts, sourceSummary, districtFlows };
        },
        {
          namespace: "drilldown",
          shouldCache: (data) => !programName || data.districts.length > 0,
        },
      );

      res.json(payload);
    } catch (err) {
      console.error("Failed to fetch field districts:", err);
      res.status(500).json({ error: "Failed to load field district breakdown." });
    }
  },
);

router.get(
  "/field/provinces/:code/outputs",
  drilldownLimiter,
  async (req, res) => {
    const codeParam = Array.isArray(req.params.code)
      ? req.params.code[0]
      : req.params.code;
    const parsed = parseProvinceRouteParams(
      codeParam,
      req.query as Record<string, unknown>,
      { includeDistrictCode: true },
    );
    if (!parsed.ok) {
      res.status(parsed.status).json({ error: parsed.error });
      return;
    }

    const {
      provinceCode,
      programName,
      category,
      agencyCode,
      districtCode,
      requestedYear,
    } = parsed.value;

    try {
      const cacheKey = `field-outputs:${requestedYear ?? "latest"}:${provinceCode}:${programName ?? ""}:${category ?? ""}:${agencyCode ?? ""}:${districtCode ?? ""}`;
      const payload = await getOrSetServerCache(
        cacheKey,
        async () => {
          const db = getDb();
          const { year } = resolveLatestYear("field_deployments", requestedYear);
          const { whereSql, params } = buildWhereClause({
            year,
            provinceCode,
            programName,
            category,
            agencyCode,
            districtCode,
          });

          const rows = db
            .prepare(
              `SELECT
                f.output_code,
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
            .all(provinceCode, provinceCode, ...params) as Array<{
            output_code: string;
            output_name: string;
            output_unit: string | null;
            unit_count: number;
            district_name: string;
            actual_amount: number;
            local_amount: number;
            inflow_amount: number;
            beneficiary_count: number;
          }>;

          const outputs = rows.map((r) => ({
            code: r.output_code,
            name: r.output_name,
            unit: r.output_unit ?? undefined,
            unitCount: Number(r.unit_count) || 0,
            districtName: r.district_name,
            actualAmount: Number(r.actual_amount) || 0,
            localAmount: Math.max(0, Number(r.local_amount) || 0),
            inflowAmount: Math.max(0, Number(r.inflow_amount) || 0),
            beneficiaryCount: Number(r.beneficiary_count) || undefined,
          }));

          const sourceSummary = districtCode
            ? computeSourceSummary(provinceCode, whereSql, params)
            : null;

          return { outputs, sourceSummary };
        },
        {
          namespace: "drilldown",
          shouldCache: (data) => !programName || data.outputs.length > 0,
        },
      );

      res.json(payload);
    } catch (err) {
      console.error("Failed to fetch field outputs:", err);
      res.status(500).json({ error: "Failed to load field deliverables." });
    }
  },
);

router.get(
  "/field/provinces/:code/sites",
  drilldownLimiter,
  async (req, res) => {
    const codeParam = Array.isArray(req.params.code)
      ? req.params.code[0]
      : req.params.code;
    const provinceCodeRes = validateProvinceCodeParam(codeParam);
    if (!provinceCodeRes.ok) {
      res.status(provinceCodeRes.status).json({ error: provinceCodeRes.error });
      return;
    }
    const districtRes = validateDistrictCodeParam(
      extractQueryString(req.query.districtCode),
    );
    if (!districtRes.ok) {
      res.status(districtRes.status).json({ error: districtRes.error });
      return;
    }
    const yearRes = validateYearParam(extractQueryString(req.query.year));
    if (!yearRes.ok) {
      res.status(yearRes.status).json({ error: yearRes.error });
      return;
    }
    const programNameRes = validateProgramNameParam(
      extractQueryString(req.query.programName),
    );
    if (!programNameRes.ok) {
      res.status(programNameRes.status).json({ error: programNameRes.error });
      return;
    }

    const provinceCode = provinceCodeRes.value;
    const districtCode = districtRes.value;
    const programName = programNameRes.value;

    if (!districtCode || districtCode === "00") {
      res.json({ points: [] satisfies FieldSitePoint[] });
      return;
    }

    try {
      const cacheKey = `field-sites:${provinceCode}:${districtCode}:${programName ?? ""}`;
      const payload = await getOrSetServerCache(
        cacheKey,
        async () => {
          const db = getDb();
          const conditions = ["province_code = ?", "district_code = ?"];
          const params: string[] = [provinceCode, districtCode];
          if (programName) {
            conditions.push("LOWER(program_name) = LOWER(?)");
            params.push(programName);
          }

          const rows = db
            .prepare(
              `SELECT
                id, site_type, program_name, site_name,
                province_code, province_name, district_code, district_name,
                address, latitude, longitude, status, inspection_date,
                output_code, output_name, estimated_value, beneficiary_capacity,
                photo_url, thumbnail_url
              FROM field_sites
              WHERE ${conditions.join(" AND ")}
              ORDER BY id ASC
              LIMIT 200`,
            )
            .all(...params) as Array<{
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
          }>;

          const provGeo = getProvinceGeo(provinceCode);
          const points: FieldSitePoint[] = rows.map((r) => ({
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
          }));

          return { points };
        },
        {
          namespace: "drilldown",
          shouldCache: (data) => data.points.length > 0,
        },
      );

      res.json(payload);
    } catch (err) {
      console.error("Failed to fetch field sites:", err);
      res.status(500).json({ error: "Failed to load field site markers." });
    }
  },
);

export default router;
