import type * as maplibregl from "maplibre-gl";
import provinceGeoJsonUrl from "@/assets/geo/indonesia-38-provinces.geojson?url";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";
import type { HeatmapRamp } from "@/modules/programs/data/category-meta";
import type { SpendingHeatmapGeoJson } from "@/modules/programs/hooks/usePrograms";

export const SATELLITE_SOURCE_ID = "satellite-imagery-source";
export const SATELLITE_LAYER_ID = "satellite-imagery-layer";
export const PROVINCE_GLOW_SOURCE_ID = "province-glow-source";
export const PROVINCE_GLOW_FILL_ID = "province-glow-fill";
export const PROVINCE_GLOW_HALO_ID = "province-glow-halo";
export const PROVINCE_GLOW_RIM_ID = "province-glow-rim";
export const HEAT_CORE_SOURCE_ID = "province-heat-core-source";
export const HEAT_CORE_LAYER_ID = "province-heat-core-layer";
export const FIELD_ARC_3D_LAYER_ID = "field-arc-3d-layer";
export const FIELD_FLOW_ORIGIN_SOURCE_ID = "field-flow-origin-source";
export const FIELD_FLOW_ORIGIN_RING_LAYER_ID = "field-flow-origin-ring-layer";
export const FIELD_FLOW_ORIGIN_CORE_LAYER_ID = "field-flow-origin-core-layer";
export const PROVINCE_GEOJSON_URL = provinceGeoJsonUrl;

export function buildShareCoreColorExpression(
  ramp: HeatmapRamp,
): maplibregl.ExpressionSpecification {
  return [
    "interpolate",
    ["linear"],
    ["get", "shareScore"],
    0.05,
    ramp[0],
    0.32,
    ramp[1],
    0.55,
    ramp[2],
    0.76,
    ramp[3],
    0.94,
    ramp[4],
  ];
}

export function getShareGlowColor(
  shareScore: number,
  ramp: HeatmapRamp,
): string {
  if (shareScore >= 0.82) return ramp[4];
  if (shareScore >= 0.66) return ramp[3];
  if (shareScore >= 0.48) return ramp[2];
  if (shareScore >= 0.28) return ramp[1];
  return ramp[0];
}

export function buildProvinceGlowColorExpression(
  heatmapGeoJson: SpendingHeatmapGeoJson,
  ramp: HeatmapRamp,
): maplibregl.ExpressionSpecification | string {
  const features = heatmapGeoJson.features;
  if (features.length === 0) {
    return "rgba(0, 0, 0, 0)";
  }

  const expr: unknown[] = ["match", ["get", "dipaCode"]];
  for (const f of features) {
    expr.push(
      f.properties.provinceCode,
      getShareGlowColor(f.properties.shareScore, ramp),
    );
  }
  expr.push("rgba(0, 0, 0, 0)");
  return expr as maplibregl.ExpressionSpecification;
}

export function getHudSafePadding(
  mode: "region" | "focus" | "national",
): maplibregl.PaddingOptions {
  const state = useCommandCenterStore.getState();
  const hasVisibleDetailPanel =
    Boolean(state.selectedProgramId || state.selectedProvinceCode) &&
    !state.isDetailPanelHidden;

  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  if (vw < 768) {
    return { top: 16, bottom: 16, left: 16, right: 16 };
  }

  if (vw < 1100) {
    const maxSide = Math.floor(vw * 0.36);
    const leftPad = state.isSidebarOpen ? Math.min(360, maxSide) : 88;
    const rightPad = hasVisibleDetailPanel ? Math.min(380, maxSide) : 88;
    return {
      top: 120,
      bottom: 96,
      left: leftPad,
      right: rightPad,
    };
  }

  if (mode === "national") {
    return {
      top: 96,
      bottom: 84,
      left: state.isSidebarOpen ? 230 : 88,
      right: hasVisibleDetailPanel ? 260 : 88,
    };
  }

  const maxSide = Math.floor(vw * 0.28);
  const rawLeft = state.isSidebarOpen ? 390 : 140;
  const rawRight = hasVisibleDetailPanel ? 460 : 140;

  return {
    top: 135,
    bottom: 110,
    left: Math.min(rawLeft, maxSide),
    right: Math.min(rawRight, maxSide),
  };
}
