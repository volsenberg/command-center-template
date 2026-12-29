import type * as maplibregl from "maplibre-gl";
import {
  normalizeKabkotaName,
  PROVINCE_GEOJSON_URL,
  stripKabkotaPrefix,
} from "./map-styles";

export type PolygonGeometry =
  | { type: "Polygon"; coordinates: number[][][] }
  | { type: "MultiPolygon"; coordinates: number[][][][] };

export type KabkotaGeoJsonData = Parameters<
  maplibregl.GeoJSONSource["setData"]
>[0];

export const EMPTY_FEATURE_COLLECTION: KabkotaGeoJsonData = {
  type: "FeatureCollection",
  features: [],
};

interface CachedProvinceFeature {
  dipaCode: string;
  geometry: PolygonGeometry;
}

let provinceFeaturesCache: CachedProvinceFeature[] | null = null;
let provinceFeaturesPromise: Promise<void> | null = null;

const kabkotaGeoJsonCache = new Map<string, KabkotaGeoJsonData>();
const kabkotaInflightPromises = new Map<string, Promise<KabkotaGeoJsonData>>();

function isPolygonGeometry(
  geometry: unknown,
): geometry is PolygonGeometry {
  if (!geometry || typeof geometry !== "object") return false;
  const g = geometry as { type?: string; coordinates?: unknown };
  return (
    (g.type === "Polygon" || g.type === "MultiPolygon") &&
    Array.isArray(g.coordinates)
  );
}

export function ensureProvinceFeaturesLoaded(): Promise<void> {
  if (provinceFeaturesCache) return Promise.resolve();
  if (provinceFeaturesPromise) return provinceFeaturesPromise;

  provinceFeaturesPromise = fetch(PROVINCE_GEOJSON_URL)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data?.features || !Array.isArray(data.features)) return;
      provinceFeaturesCache = data.features
        .filter(
          (f: { properties?: { dipaCode?: string }; geometry?: unknown }) =>
            Boolean(f.properties?.dipaCode) && isPolygonGeometry(f.geometry),
        )
        .map(
          (f: {
            properties: { dipaCode: string };
            geometry: PolygonGeometry;
          }) => ({
            dipaCode: f.properties.dipaCode,
            geometry: f.geometry,
          }),
        );
    })
    .catch(() => {
      provinceFeaturesPromise = null;
    });

  return provinceFeaturesPromise;
}

export function getProvinceGeometrySync(
  dipaCode: string,
): PolygonGeometry | null {
  if (!provinceFeaturesCache) return null;
  const match = provinceFeaturesCache.find((f) => f.dipaCode === dipaCode);
  return match ? match.geometry : null;
}

export async function loadProvinceGeometry(
  dipaCode: string,
): Promise<PolygonGeometry | null> {
  await ensureProvinceFeaturesLoaded();
  return getProvinceGeometrySync(dipaCode);
}

export function getKabkotaGeoJsonSync(
  provinceCode: string,
): KabkotaGeoJsonData | undefined {
  return kabkotaGeoJsonCache.get(provinceCode);
}

export function loadKabkotaGeoJson(
  provinceCode: string,
): Promise<KabkotaGeoJsonData> {
  const cached = kabkotaGeoJsonCache.get(provinceCode);
  if (cached) return Promise.resolve(cached);

  const inflight = kabkotaInflightPromises.get(provinceCode);
  if (inflight) return inflight;

  const promise = fetch(
    `${import.meta.env.BASE_URL}geo/kabkota/${provinceCode}.geojson`,
  )
    .then((res) => (res.ok ? res.json() : EMPTY_FEATURE_COLLECTION))
    .then((data: KabkotaGeoJsonData) => {
      kabkotaGeoJsonCache.set(provinceCode, data);
      kabkotaInflightPromises.delete(provinceCode);
      return data;
    })
    .catch(() => {
      kabkotaInflightPromises.delete(provinceCode);
      return EMPTY_FEATURE_COLLECTION;
    });

  kabkotaInflightPromises.set(provinceCode, promise);
  return promise;
}

interface KabkotaGeoFeature {
  properties?: { normName?: string; name?: string; cityName?: string };
  geometry?: unknown;
}

function findKabkotaFeature(
  data: KabkotaGeoJsonData | undefined,
  normName: string,
): KabkotaGeoFeature | null {
  if (!data || typeof data !== "object" || !("features" in data)) return null;
  const features = (data as { features?: KabkotaGeoFeature[] }).features;
  if (!Array.isArray(features)) return null;

  const target = normalizeKabkotaName(normName);
  if (!target) return null;

  const exact = features.find(
    (f) =>
      f.properties?.normName === normName ||
      normalizeKabkotaName(f.properties?.normName ?? "") === target ||
      normalizeKabkotaName(f.properties?.name ?? "") === target,
  );
  if (exact) return exact;

  const targetBare = stripKabkotaPrefix(target);
  if (!targetBare) return null;

  const targetIsKota = target.startsWith("KOTA");
  const targetIsKab = target.startsWith("KAB");

  return (
    features.find((f) => {
      const fNorm = normalizeKabkotaName(
        f.properties?.normName ?? f.properties?.name ?? "",
      );
      const fBare = stripKabkotaPrefix(
        f.properties?.cityName
          ? normalizeKabkotaName(f.properties.cityName)
          : fNorm,
      );
      if (fBare !== targetBare) return false;
      if (targetIsKota && fNorm.startsWith("KAB")) return false;
      if (targetIsKab && fNorm.startsWith("KOTA")) return false;
      return true;
    }) ?? null
  );
}

export function findKabkotaFeatureNormName(
  data: KabkotaGeoJsonData | undefined,
  normName: string,
): string | null {
  const feat = findKabkotaFeature(data, normName);
  return feat?.properties?.normName ?? null;
}

export function findKabkotaGeometry(
  data: KabkotaGeoJsonData | undefined,
  normName: string,
): PolygonGeometry | null {
  const feat = findKabkotaFeature(data, normName);
  return feat && isPolygonGeometry(feat.geometry) ? feat.geometry : null;
}

export async function loadKabkotaGeometry(
  provinceCode: string,
  normName: string,
): Promise<PolygonGeometry | null> {
  const data = await loadKabkotaGeoJson(provinceCode);
  return findKabkotaGeometry(data, normName);
}
