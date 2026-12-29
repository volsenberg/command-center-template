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
export const PROVINCE_HOVER_FILL_ID = "province-hover-fill";
export const PROVINCE_HOVER_HALO_ID = "province-hover-halo";
export const PROVINCE_HOVER_RIM_ID = "province-hover-rim";
export const KABKOTA_GLOW_SOURCE_ID = "kabkota-glow-source";
export const KABKOTA_GLOW_FILL_ID = "kabkota-glow-fill";
export const KABKOTA_BORDER_ID = "kabkota-border";
export const KABKOTA_HOVER_FILL_ID = "kabkota-hover-fill";
export const KABKOTA_HOVER_HALO_ID = "kabkota-hover-halo";
export const KABKOTA_HOVER_RIM_ID = "kabkota-hover-rim";
export const HEAT_CORE_SOURCE_ID = "province-heat-core-source";
export const HEAT_CORE_LAYER_ID = "province-heat-core-layer";
export const FIELD_ARC_3D_LAYER_ID = "field-arc-3d-layer";
export const FIELD_FLOW_ORIGIN_SOURCE_ID = "field-flow-origin-source";
export const FIELD_FLOW_ORIGIN_RING_LAYER_ID = "field-flow-origin-ring-layer";
export const FIELD_FLOW_ORIGIN_CORE_LAYER_ID = "field-flow-origin-core-layer";
export const BOUNDARY_WALL_3D_LAYER_ID = "boundary-wall-3d-layer";
export const PROVINCE_GEOJSON_URL = provinceGeoJsonUrl;

export function normalizeKabkotaName(name: string): string {
  return String(name || "")
    .toUpperCase()
    .replace(/KABUPATEN/g, "KAB")
    .replace(/KOTA\s*ADM(?:INISTRASI)?\.?\s*/g, "KOTA")
    .replace(/KAB\.?\s*ADM(?:INISTRASI)?\.?\s*/g, "KAB")
    .replace(/[^A-Z0-9]/g, "");
}

export function stripKabkotaPrefix(normalized: string): string {
  return normalized.replace(/^(KAB|KOTA)/, "");
}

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

function resolveHudTargetWidth(hint: string | null, vw: number): number | null {
  if (!hint) return null;
  if (hint === "sidebar-open") {
    return Math.min(340, Math.max(264, vw * 0.23));
  }
  if (hint === "detail-normal") {
    return Math.min(360, Math.max(284, vw * 0.25)) + 24;
  }
  const parsed = Number(hint);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function getHudSafePadding(
  mode: "region" | "focus" | "national",
  containerEl?: HTMLElement | null,
): maplibregl.PaddingOptions {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;

  if (vw < 768) {
    return { top: 20, bottom: 20, left: 16, right: 16 };
  }

  if (typeof document !== "undefined") {
    const hudNodes = document.querySelectorAll<HTMLElement>("[data-hud-edge]");
    const containerRect = containerEl?.getBoundingClientRect() ?? {
      top: 0,
      left: 0,
      right: vw,
      bottom: vh,
      width: vw,
      height: vh,
    };

    const marginX = mode === "focus" ? 18 : mode === "region" ? 20 : 16;
    const marginY = mode === "focus" ? 16 : mode === "region" ? 18 : 16;

    let top = 0;
    let bottom = 0;
    let left = 0;
    let right = 0;
    let measuredCount = 0;

    for (const el of hudNodes) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const edge = el.getAttribute("data-hud-edge");
      const extra = Number(el.getAttribute("data-hud-pad-extra") || "0") || 0;
      const targetW = resolveHudTargetWidth(
        el.getAttribute("data-hud-target-width"),
        vw,
      );

      measuredCount++;
      if (edge === "top") {
        top = Math.max(top, rect.bottom - containerRect.top + extra);
      } else if (edge === "bottom") {
        bottom = Math.max(bottom, containerRect.bottom - rect.top + extra);
      } else if (edge === "left") {
        const effectiveRight =
          targetW !== null ? rect.left + targetW : rect.right;
        left = Math.max(left, effectiveRight - containerRect.left + extra);
      } else if (edge === "right") {
        const effectiveLeft =
          targetW !== null ? rect.right - targetW : rect.left;
        right = Math.max(right, containerRect.right - effectiveLeft + extra);
      }
    }

    if (measuredCount > 0) {
      let padTop = Math.round(top + marginY);
      let padBottom = Math.round(bottom + marginY);
      let padLeft = Math.round(left + marginX);
      let padRight = Math.round(right + marginX);

      const width = Math.max(containerRect.width, 320);
      const height = Math.max(containerRect.height, 240);
      const minStageW = Math.min(280, Math.floor(width * 0.36));
      const minStageH = Math.min(200, Math.floor(height * 0.36));
      const maxHoriz = Math.max(0, width - minStageW);
      const maxVert = Math.max(0, height - minStageH);

      if (padLeft + padRight > maxHoriz && padLeft + padRight > 0) {
        const scale = maxHoriz / (padLeft + padRight);
        padLeft = Math.floor(padLeft * scale);
        padRight = Math.floor(padRight * scale);
      }
      if (padTop + padBottom > maxVert && padTop + padBottom > 0) {
        const scale = maxVert / (padTop + padBottom);
        padTop = Math.floor(padTop * scale);
        padBottom = Math.floor(padBottom * scale);
      }

      return {
        top: Math.max(0, padTop),
        bottom: Math.max(0, padBottom),
        left: Math.max(0, padLeft),
        right: Math.max(0, padRight),
      };
    }
  }

  const state = useCommandCenterStore.getState();
  const hasVisibleDetailPanel =
    Boolean(state.selectedProgramId || state.selectedProvinceCode) &&
    !state.isDetailPanelHidden;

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
