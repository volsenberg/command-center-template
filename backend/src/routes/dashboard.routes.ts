import { Router } from "express";
import { getDb } from "../db/sqlite";
import {
  extractQueryString,
  validateLocationModeParam,
  validateYearParam,
} from "../lib/api-validation";
import { getOrSetServerCache } from "../lib/server-cache";
import { createRateLimitMiddleware } from "../middleware/rate-limit";
import {
  formatKabkotaDisplayName,
  getKabkotaCoordinates,
} from "../modules/programs/data/indonesia-kabkota.geo";
import { getProvinceGeo } from "../modules/programs/data/indonesia-provinces.geo";
import {
  programRepository,
  resolveLatestYear,
} from "../modules/programs/repository";

const router = Router();

router.get(
  "/dashboard",
  createRateLimitMiddleware({ bucketKey: "dashboard", maxRequests: 60 }),
  async (req, res) => {
    const yearRes = validateYearParam(extractQueryString(req.query.year));
    if (!yearRes.ok) {
      res.status(yearRes.status).json({ error: yearRes.error });
      return;
    }
    const year = yearRes.value;

    try {
      const dataset = await getOrSetServerCache(
        `dashboard:${year ?? "latest"}`,
        async () => programRepository.getDashboardDataset(year),
        {
          namespace: "dataset",
          shouldCache: (data) => !year || data.activeYear === year,
        },
      );
      res.json(dataset);
    } catch (err) {
      console.error("Failed to fetch dashboard dataset:", err);
      res.status(500).json({ error: "Failed to load dashboard dataset." });
    }
  },
);

router.get(
  "/field",
  createRateLimitMiddleware({ bucketKey: "field", maxRequests: 60 }),
  async (req, res) => {
    const yearRes = validateYearParam(extractQueryString(req.query.year));
    if (!yearRes.ok) {
      res.status(yearRes.status).json({ error: yearRes.error });
      return;
    }
    const year = yearRes.value;

    try {
      const dataset = await getOrSetServerCache(
        `field:${year ?? "latest"}`,
        async () => programRepository.getFieldDataset(year),
        {
          namespace: "dataset",
          shouldCache: (data) => !year || data.activeYear === year,
        },
      );
      res.json(dataset);
    } catch (err) {
      console.error("Failed to fetch field dataset:", err);
      res.status(500).json({ error: "Failed to load field deployment dataset." });
    }
  },
);

router.get(
  "/locations",
  createRateLimitMiddleware({ bucketKey: "locations", maxRequests: 60 }),
  async (req, res) => {
    const yearRes = validateYearParam(extractQueryString(req.query.year));
    if (!yearRes.ok) {
      res.status(yearRes.status).json({ error: yearRes.error });
      return;
    }
    const modeRes = validateLocationModeParam(extractQueryString(req.query.mode));
    if (!modeRes.ok) {
      res.status(modeRes.status).json({ error: modeRes.error });
      return;
    }

    const requestedYear = yearRes.value;
    const mode = modeRes.value;

    try {
      const districts = await getOrSetServerCache(
        `locations:${mode}:${requestedYear ?? "latest"}`,
        async () => {
          const db = getDb();
          const table =
            mode === "field" ? "field_deployments" : "program_allocations";
          const { year } = resolveLatestYear(table, requestedYear);

          const rows =
            mode === "field"
              ? (db
                  .prepare(
                    `SELECT
                      province_code,
                      district_code,
                      MAX(district_name) AS district_name,
                      0 AS budget_amount,
                      SUM(actual_amount) AS actual_amount,
                      COUNT(DISTINCT program_name) AS program_count
                    FROM field_deployments
                    WHERE fiscal_year = ? AND district_code <> '00'
                    GROUP BY province_code, district_code
                    ORDER BY SUM(actual_amount) DESC`,
                  )
                  .all(year) as Array<{
                  province_code: string;
                  district_code: string;
                  district_name: string;
                  budget_amount: number;
                  actual_amount: number;
                  program_count: number;
                }>)
              : (db
                  .prepare(
                    `SELECT
                      province_code,
                      district_code,
                      MAX(district_name) AS district_name,
                      SUM(budget_amount) AS budget_amount,
                      SUM(actual_amount - refund_amount) AS actual_amount,
                      COUNT(DISTINCT program_name) AS program_count
                    FROM program_allocations
                    WHERE fiscal_year = ? AND district_code <> '00'
                    GROUP BY province_code, district_code
                    ORDER BY SUM(actual_amount - refund_amount) DESC`,
                  )
                  .all(year) as Array<{
                  province_code: string;
                  district_code: string;
                  district_name: string;
                  budget_amount: number;
                  actual_amount: number;
                  program_count: number;
                }>);

          return rows.map((r) => {
            const provGeo = getProvinceGeo(r.province_code);
            const budgetAmount = Number(r.budget_amount) || 0;
            const actualAmount = Number(r.actual_amount) || 0;
            const actualPct =
              budgetAmount > 0
                ? Number(((actualAmount / budgetAmount) * 100).toFixed(1))
                : 0;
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
              actualPct,
              programCount: Number(r.program_count) || 0,
            };
          });
        },
        {
          namespace: "dataset",
          shouldCache: (items) => !requestedYear || items.length > 0,
        },
      );

      res.json({ districts });
    } catch (err) {
      console.error("Failed to fetch location search index:", err);
      res.status(500).json({ error: "Failed to load location index." });
    }
  },
);

export default router;
