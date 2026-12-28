import { INDONESIA_PROVINCES_GEO } from "../modules/programs/data/indonesia-provinces.geo";

const ALLOWED_CATEGORIES = new Set([
  "all",
  "public_services",
  "infrastructure",
  "economic_stability",
  "social_protection",
  "supporting",
]);

const VALID_PROVINCE_CODES = new Set(Object.keys(INDONESIA_PROVINCES_GEO));
const ALLOWED_LOCATION_MODES = new Set(["office", "field"] as const);

export type LocationModeParam = "office" | "field";

const MIN_FISCAL_YEAR = 2020;
const YEAR_REGEX = /^20\d{2}$/;
const PROVINCE_CODE_REGEX = /^\d{1,2}$/;
const DISTRICT_CODE_REGEX = /^\d{2,4}$/;
const SHORT_CODE_REGEX = /^[0-9A-Za-z_-]{1,16}$/;

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; status: 400; error: string };

function badRequest(error: string): ValidationResult<never> {
  return { ok: false, status: 400, error };
}

export function extractQueryString(raw: unknown): string | null {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  return null;
}

export function validateYearParam(
  raw: string | null | undefined,
): ValidationResult<string | undefined> {
  const trimmed = raw?.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (!YEAR_REGEX.test(trimmed)) {
    return badRequest("Invalid year parameter (expected 4-digit year, e.g. 2026).");
  }
  const yearNum = Number.parseInt(trimmed, 10);
  const maxYear = new Date().getFullYear() + 1;
  if (yearNum < MIN_FISCAL_YEAR || yearNum > maxYear) {
    return badRequest(
      `Year parameter out of supported range (${MIN_FISCAL_YEAR}-${maxYear}).`,
    );
  }
  return { ok: true, value: trimmed };
}

export function validateProvinceCodeParam(
  raw: string | undefined,
): ValidationResult<string> {
  const trimmed = (raw ?? "").trim();
  if (!PROVINCE_CODE_REGEX.test(trimmed)) {
    return badRequest("Invalid province code.");
  }
  const padded = trimmed.padStart(2, "0");
  if (!VALID_PROVINCE_CODES.has(padded)) {
    return badRequest("Unknown province code.");
  }
  return { ok: true, value: padded };
}

export function validateDistrictCodeParam(
  raw: string | null | undefined,
): ValidationResult<string | undefined> {
  const trimmed = raw?.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (!DISTRICT_CODE_REGEX.test(trimmed)) {
    return badRequest("Invalid districtCode parameter.");
  }
  return { ok: true, value: trimmed };
}

export function validateOptionalShortCode(
  raw: string | null | undefined,
  label: string,
): ValidationResult<string | undefined> {
  const trimmed = raw?.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (!SHORT_CODE_REGEX.test(trimmed)) {
    return badRequest(`Invalid ${label} parameter.`);
  }
  return { ok: true, value: trimmed };
}

export function validateCategoryParam(
  raw: string | null | undefined,
): ValidationResult<string | undefined> {
  const trimmed = raw?.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (!ALLOWED_CATEGORIES.has(trimmed)) {
    return badRequest("Invalid category parameter.");
  }
  return { ok: true, value: trimmed };
}

export function validateProgramNameParam(
  raw: string | null | undefined,
): ValidationResult<string | undefined> {
  const trimmed = raw?.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 200 || hasControlChars(trimmed)) {
    return badRequest("Invalid programName parameter.");
  }
  return { ok: true, value: trimmed };
}

export function validateLocationModeParam(
  raw: string | null | undefined,
): ValidationResult<LocationModeParam> {
  const trimmed = raw?.trim().toLowerCase();
  if (!trimmed) return { ok: true, value: "office" };
  if (!ALLOWED_LOCATION_MODES.has(trimmed as LocationModeParam)) {
    return badRequest("Invalid mode parameter (expected 'office' or 'field').");
  }
  return { ok: true, value: trimmed as LocationModeParam };
}

export interface ParsedProvinceRouteParams {
  provinceCode: string;
  programName?: string;
  category?: string;
  agencyCode?: string;
  districtCode?: string;
  requestedYear?: string;
}

export function parseProvinceRouteParams(
  code: string | undefined,
  query: Record<string, unknown>,
  options?: { includeDistrictCode?: boolean },
): ValidationResult<ParsedProvinceRouteParams> {
  const provinceCodeRes = validateProvinceCodeParam(code);
  if (!provinceCodeRes.ok) return provinceCodeRes;

  const programNameRes = validateProgramNameParam(
    extractQueryString(query.programName),
  );
  if (!programNameRes.ok) return programNameRes;

  const categoryRes = validateCategoryParam(extractQueryString(query.category));
  if (!categoryRes.ok) return categoryRes;

  const agencyCodeRes = validateOptionalShortCode(
    extractQueryString(query.agencyCode),
    "agencyCode",
  );
  if (!agencyCodeRes.ok) return agencyCodeRes;

  let districtCode: string | undefined;
  if (options?.includeDistrictCode) {
    const districtCodeRes = validateDistrictCodeParam(
      extractQueryString(query.districtCode),
    );
    if (!districtCodeRes.ok) return districtCodeRes;
    districtCode = districtCodeRes.value;
  }

  const yearRes = validateYearParam(extractQueryString(query.year));
  if (!yearRes.ok) return yearRes;

  return {
    ok: true,
    value: {
      provinceCode: provinceCodeRes.value,
      programName: programNameRes.value,
      category: categoryRes.value,
      agencyCode: agencyCodeRes.value,
      districtCode,
      requestedYear: yearRes.value,
    },
  };
}
