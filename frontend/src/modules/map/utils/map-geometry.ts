import * as maplibregl from "maplibre-gl";
import { INDONESIA_PROVINCES_GEO } from "@/modules/programs/data/indonesia-provinces.geo";
import type {
  DistrictMapSummary,
  FieldFlowArc,
  FieldSitePoint,
  IndonesiaRegion,
} from "@/modules/programs/types";
import type { PolygonGeometry } from "./boundary-geo-cache";
import { getHudSafePadding } from "./map-styles";

export function getGeometryBounds(
  geometry: PolygonGeometry,
): maplibregl.LngLatBounds | null {
  const bounds = new maplibregl.LngLatBounds();

  const extendRing = (ring: number[][]) => {
    for (const coord of ring) {
      if (
        coord.length >= 2 &&
        Number.isFinite(coord[0]) &&
        Number.isFinite(coord[1])
      ) {
        bounds.extend([coord[0], coord[1]]);
      }
    }
  };

  if (geometry.type === "Polygon") {
    for (const ring of geometry.coordinates) {
      extendRing(ring);
    }
  } else {
    for (const poly of geometry.coordinates) {
      for (const ring of poly) {
        extendRing(ring);
      }
    }
  }

  return bounds.isEmpty() ? null : bounds;
}

export function computeBoundsFocusCamera(params: {
  bounds: maplibregl.LngLatBounds;
  pitch: number;
  maxZoom: number;
  minZoom?: number;
  containerEl?: HTMLElement | null;
  mode?: "region" | "focus" | "national";
}): {
  center: [number, number];
  zoom: number;
  padding: maplibregl.PaddingOptions;
} {
  const {
    bounds,
    pitch,
    maxZoom,
    minZoom = 4.2,
    containerEl,
    mode = "focus",
  } = params;

  const vw =
    containerEl?.clientWidth ||
    (typeof window !== "undefined" ? window.innerWidth : 1440);
  const vh =
    containerEl?.clientHeight ||
    (typeof window !== "undefined" ? window.innerHeight : 900);

  const padding = getHudSafePadding(mode, containerEl);
  const padLeft = padding.left ?? 0;
  const padRight = padding.right ?? 0;
  const padTop = padding.top ?? 0;
  const padBottom = padding.bottom ?? 0;

  const stageW = Math.max(220, vw - padLeft - padRight);
  const stageH = Math.max(180, vh - padTop - padBottom);

  const west = bounds.getWest();
  const east = bounds.getEast();
  const south = bounds.getSouth();
  const north = bounds.getNorth();
  const centerLon = (west + east) / 2;

  const lonSpan = Math.max(east - west, 0.01);
  const latSpan = Math.max(north - south, 0.01);

  const pitchRad = (Math.max(0, pitch) * Math.PI) / 180;
  const sinPitch = Math.sin(pitchRad);
  const centerLat = (south + north) / 2 - latSpan * 0.045 * sinPitch;
  const cosLat = Math.max(0.2, Math.cos((centerLat * Math.PI) / 180));
  const pitchVerticalFactor = 1.0 - 0.08 * sinPitch;

  const fillX = 0.85;
  const fillY = 0.82;

  const zLon = Math.log2((stageW * fillX * 360) / (512 * lonSpan));
  const zLat = Math.log2(
    (stageH * fillY * 360 * cosLat) / (512 * latSpan * pitchVerticalFactor),
  );
  const zoom = Math.max(minZoom, Math.min(maxZoom, zLon, zLat));

  return {
    center: [centerLon, centerLat],
    zoom,
    padding,
  };
}

export function buildCurvedArcCoords(
  src: [number, number],
  dst: [number, number],
  steps = 28,
): Array<[number, number]> {
  const dx = dst[0] - src[0];
  const dy = dst[1] - src[1];
  const dist = Math.hypot(dx, dy);
  if (dist < 0.05) return [src, dst];

  let nx = -dy / dist;
  let ny = dx / dist;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const curvature = Math.min(dist * 0.24, 5.2);
  const ctrlX = (src[0] + dst[0]) / 2 + nx * curvature;
  const ctrlY = (src[1] + dst[1]) / 2 + ny * curvature;

  const coords: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const x = u * u * src[0] + 2 * u * t * ctrlX + t * t * dst[0];
    const y = u * u * src[1] + 2 * u * t * ctrlY + t * t * dst[1];
    coords.push([x, y]);
  }
  return coords;
}

export function buildFieldFlowGeoJson(flows: FieldFlowArc[]) {
  const arcFeatures: Array<{
    type: "Feature";
    geometry: { type: "LineString"; coordinates: Array<[number, number]> };
    properties: {
      weight: number;
      shareScore: number;
      actualAmount: number;
      sourceName: string;
      targetName: string;
    };
  }> = [];
  const targetShareMap = new Map<string, number>();
  const originMap = new Map<
    string,
    { coordinates: [number, number]; name: string; totalActual: number }
  >();

  const outgoingFlows = flows.filter(
    (f) => f.actualAmount > 0 && f.sourceProvinceCode !== f.targetProvinceCode,
  );
  const maxOutgoing = Math.max(
    ...outgoingFlows.map((f) => f.actualAmount),
    1,
  );

  for (const flow of flows) {
    if (flow.actualAmount <= 0) continue;

    const existingOrigin = originMap.get(flow.sourceProvinceCode);
    if (existingOrigin) {
      existingOrigin.totalActual += flow.actualAmount;
    } else {
      originMap.set(flow.sourceProvinceCode, {
        coordinates: flow.sourceCoordinates,
        name: flow.sourceProvinceName,
        totalActual: flow.actualAmount,
      });
    }

    if (flow.sourceProvinceCode === flow.targetProvinceCode) continue;

    const normalized = flow.actualAmount / maxOutgoing;
    const ratio = Math.max(0.15, Math.sqrt(normalized));
    const shareScore = Math.max(
      0.05,
      Math.min(0.95, Math.pow(normalized, 0.38)),
    );
    const prevScore = targetShareMap.get(flow.targetProvinceCode) ?? 0;
    if (shareScore > prevScore) {
      targetShareMap.set(flow.targetProvinceCode, shareScore);
    }
    arcFeatures.push({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: buildCurvedArcCoords(
          flow.sourceCoordinates,
          flow.targetCoordinates,
        ),
      },
      properties: {
        weight: ratio,
        shareScore,
        actualAmount: flow.actualAmount,
        sourceName: flow.sourceProvinceName,
        targetName: flow.targetProvinceName,
      },
    });
  }

  const originFeatures: Array<{
    type: "Feature";
    geometry: { type: "Point"; coordinates: [number, number] };
    properties: {
      provinceCode: string;
      provinceName: string;
      totalActual: number;
    };
  }> = [...originMap.entries()].map(([code, info]) => ({
    type: "Feature",
    geometry: {
      type: "Point",
      coordinates: info.coordinates,
    },
    properties: {
      provinceCode: code,
      provinceName: info.name,
      totalActual: info.totalActual,
    },
  }));

  return {
    arcCollection: {
      type: "FeatureCollection" as const,
      features: arcFeatures,
    },
    originCollection: {
      type: "FeatureCollection" as const,
      features: originFeatures,
    },
    targetShareMap,
    originCodes: new Set(originMap.keys()),
  };
}

export function getRegionBounds(region: IndonesiaRegion): maplibregl.LngLatBounds {
  const bounds = new maplibregl.LngLatBounds();
  const domesticProvinces = Object.values(INDONESIA_PROVINCES_GEO).filter(
    (p) => !p.isOverseas,
  );
  const matched =
    region === "nasional"
      ? domesticProvinces
      : domesticProvinces.filter((p) => p.region === region);

  for (const pv of matched) {
    bounds.extend(pv.coordinates);
  }
  return bounds;
}

export function computeMarkerOffsets(
  entries: Array<{ key: string; coordinates: [number, number] }>,
): Map<string, [number, number]> {
  const offsets = new Map<string, [number, number]>();
  const visited = new Set<number>();
  const thresholdDeg = 0.04;

  for (let i = 0; i < entries.length; i++) {
    if (visited.has(i)) continue;
    const cluster = [i];
    visited.add(i);

    for (let j = i + 1; j < entries.length; j++) {
      if (visited.has(j)) continue;
      const dx = Math.abs(entries[i].coordinates[0] - entries[j].coordinates[0]);
      const dy = Math.abs(entries[i].coordinates[1] - entries[j].coordinates[1]);
      if (dx <= thresholdDeg && dy <= thresholdDeg) {
        cluster.push(j);
        visited.add(j);
      }
    }

    if (cluster.length === 1) {
      offsets.set(entries[i].key, [0, 0]);
    } else if (cluster.length === 2) {
      offsets.set(entries[cluster[0]].key, [-36, 0]);
      offsets.set(entries[cluster[1]].key, [36, 0]);
    } else {
      const radius = 42 + Math.min(cluster.length, 8) * 3.5;
      for (let k = 0; k < cluster.length; k++) {
        const angle = (2 * Math.PI * k) / cluster.length - Math.PI / 2;
        const ox = Math.round(Math.cos(angle) * radius);
        const oy = Math.round(Math.sin(angle) * radius * 0.74);
        offsets.set(entries[cluster[k]].key, [ox, oy]);
      }
    }
  }

  return offsets;
}

export function computeSitesFocusCamera(params: {
  sitePoints: FieldSitePoint[];
  selectedDistrict?: DistrictMapSummary;
  isSidebarOpen: boolean;
  isDetailPanelHidden: boolean;
}) {
  const { sitePoints, selectedDistrict, isSidebarOpen, isDetailPanelHidden } =
    params;

  let ptsForBounds = sitePoints;
  if (sitePoints.length >= 3) {
    const sortedLons = [...sitePoints.map((p) => p.coordinates[0])].sort(
      (a, b) => a - b,
    );
    const sortedLats = [...sitePoints.map((p) => p.coordinates[1])].sort(
      (a, b) => a - b,
    );
    const mid = Math.floor(sitePoints.length / 2);
    const medLon = sortedLons[mid];
    const medLat = sortedLats[mid];
    const inliers = sitePoints.filter(
      (p) =>
        Math.abs(p.coordinates[0] - medLon) <= 1.5 &&
        Math.abs(p.coordinates[1] - medLat) <= 1.5,
    );
    if (inliers.length > 0) {
      ptsForBounds = inliers;
    }
  }

  let minLon = Infinity;
  let maxLon = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  const extendPoint = ([lon, lat]: [number, number]) => {
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  };

  if (selectedDistrict) {
    extendPoint(selectedDistrict.coordinates);
  }
  for (const pt of ptsForBounds) {
    extendPoint(pt.coordinates);
  }

  const centerLon = (minLon + maxLon) / 2;
  const centerLat = (minLat + maxLat) / 2;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  const isMobileViewport = vw < 768;

  const padding = isMobileViewport
    ? { top: 44, bottom: 44, left: 32, right: 32 }
    : {
        top: 104,
        bottom: 88,
        left: isSidebarOpen ? 360 : 88,
        right: isDetailPanelHidden ? 88 : Math.min(440, Math.round(vw * 0.34)),
      };

  const stageWidth = Math.max(200, vw - padding.left - padding.right);
  const stageHeight = Math.max(180, vh - padding.top - padding.bottom);
  const lonSpan = Math.max(maxLon - minLon, 0.008);
  const latSpan = Math.max(maxLat - minLat, 0.008);
  const cosLat = Math.max(0.2, Math.cos((centerLat * Math.PI) / 180));

  const zLon = Math.log2((stageWidth * 0.7 * 360) / (512 * lonSpan));
  const zLat = Math.log2((stageHeight * 0.68 * 360 * cosLat) / (512 * latSpan));
  const zoom = Math.max(8.5, Math.min(13.2, zLon, zLat));

  return {
    center: [centerLon, centerLat] as [number, number],
    zoom,
    padding,
  };
}
