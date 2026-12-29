import type * as maplibregl from "maplibre-gl";
import { useCallback, useEffect, useRef } from "react";
import {
  type CameraCommand,
  useCommandCenterStore,
} from "@/modules/command-center/store/useCommandCenterStore";
import type {
  DistrictMapSummary,
  FieldSitePoint,
} from "@/modules/programs/types";
import {
  GLOBE_OVERVIEW_CAMERA,
  INDONESIA_FOCUS_CAMERA,
  REGION_CAMERA_PRESETS,
} from "../constants";
import {
  loadKabkotaGeometry,
  loadProvinceGeometry,
} from "../utils/boundary-geo-cache";
import {
  computeBoundsFocusCamera,
  computeSitesFocusCamera,
  getGeometryBounds,
  getRegionBounds,
} from "../utils/map-geometry";
import {
  getHudSafePadding,
  normalizeKabkotaName,
} from "../utils/map-styles";

const PROVINCE_FIT_MAX_ZOOM = 10.2;
const DISTRICT_FIT_MAX_ZOOM = 12.6;

export function useMapCameraCommands(params: {
  mapRef: { current: maplibregl.Map | null };
  isMapReady: boolean;
  cameraCommand: CameraCommand | null;
  showSiteMarkers: boolean;
  selectedProvinceCode: string | null;
  selectedDistrictCode: string | null;
  districts: DistrictMapSummary[];
  sitePoints: FieldSitePoint[];
}) {
  const {
    mapRef,
    isMapReady,
    cameraCommand,
    showSiteMarkers,
    selectedProvinceCode,
    selectedDistrictCode,
    districts,
    sitePoints,
  } = params;

  const isSidebarOpen = useCommandCenterStore((s) => s.isSidebarOpen);
  const isDetailPanelHidden = useCommandCenterStore(
    (s) => s.isDetailPanelHidden,
  );
  const isDetailPanelExpanded = useCommandCenterStore(
    (s) => s.isDetailPanelExpanded,
  );
  const isGlobeMode = useCommandCenterStore((s) => s.isGlobeMode);
  const activeRegion = useCommandCenterStore((s) => s.activeRegion);

  const lastFittedDistrictKeyRef = useRef<string | null>(null);
  const lastFittedSitesKeyRef = useRef<string | null>(null);
  const districtsRef = useRef(districts);

  useEffect(() => {
    districtsRef.current = districts;
  }, [districts]);

  const resolveProvinceBounds = useCallback(
    async (provinceCode: string): Promise<maplibregl.LngLatBounds | null> => {
      const geom = await loadProvinceGeometry(provinceCode);
      return geom ? getGeometryBounds(geom) : null;
    },
    [],
  );

  const resolveDistrictBounds = useCallback(
    async (
      provinceCode: string,
      districtCode: string,
    ): Promise<maplibregl.LngLatBounds | null> => {
      const dist = districtsRef.current.find(
        (d) => d.districtCode === districtCode,
      );
      if (!dist) return null;
      const normName =
        normalizeKabkotaName(dist.rawName) ||
        normalizeKabkotaName(dist.districtName);
      if (!normName) return null;
      const geom = await loadKabkotaGeometry(provinceCode, normName);
      return geom ? getGeometryBounds(geom) : null;
    },
    [],
  );

  // Refit the active boundary (or smoothly shift padding) into the live HUD screen zone
  const refitToCurrentScreenZone = useCallback(
    async (duration: number, isCancelled: () => boolean) => {
      const map = mapRef.current;
      if (!map || !isMapReady) return;

      const state = useCommandCenterStore.getState();
      if (state.isGlobeMode || state.isDetailPanelExpanded) return;

      const containerEl = map.getContainer();

      // 1. Selected district polygon bounds
      if (state.selectedProvinceCode && state.selectedDistrictCode) {
        const distBounds = await resolveDistrictBounds(
          state.selectedProvinceCode,
          state.selectedDistrictCode,
        );
        if (isCancelled() || !mapRef.current) return;

        if (distBounds) {
          const pitch = mapRef.current.getPitch();
          const { center, zoom, padding } = computeBoundsFocusCamera({
            bounds: distBounds,
            pitch,
            maxZoom: DISTRICT_FIT_MAX_ZOOM,
            minZoom: 7.2,
            containerEl: mapRef.current.getContainer(),
          });
          mapRef.current.easeTo({
            center,
            zoom,
            pitch,
            bearing: mapRef.current.getBearing(),
            padding,
            duration,
            essential: true,
          });
          return;
        }
      }

      // 2. Selected province polygon bounds
      if (state.selectedProvinceCode && !state.selectedDistrictCode) {
        const provBounds = await resolveProvinceBounds(
          state.selectedProvinceCode,
        );
        if (isCancelled() || !mapRef.current) return;

        if (provBounds) {
          const pitch = mapRef.current.getPitch();
          const { center, zoom, padding } = computeBoundsFocusCamera({
            bounds: provBounds,
            pitch,
            maxZoom: PROVINCE_FIT_MAX_ZOOM,
            minZoom: 5.0,
            containerEl: mapRef.current.getContainer(),
          });
          mapRef.current.easeTo({
            center,
            zoom,
            pitch,
            bearing: mapRef.current.getBearing(),
            padding,
            duration,
            essential: true,
          });
          return;
        }
      }

      // 3. Regional view: cleanly refit region bounds into live safe stage
      if (state.activeRegion !== "nasional") {
        const pitch = map.getPitch();
        const { center, zoom, padding } = computeBoundsFocusCamera({
          bounds: getRegionBounds(state.activeRegion),
          pitch,
          maxZoom: 6.8,
          minZoom: 4.5,
          containerEl,
          mode: "region",
        });
        map.easeTo({
          center,
          zoom,
          pitch,
          bearing: map.getBearing(),
          padding,
          duration: Math.min(duration, 450),
          essential: true,
        });
        return;
      }

      // 4. Free / National view: shift focal padding without altering manual zoom
      map.easeTo({
        padding: getHudSafePadding("national", containerEl),
        duration: Math.min(duration, 400),
        essential: true,
      });
    },
    [mapRef, isMapReady, resolveDistrictBounds, resolveProvinceBounds],
  );

  // Fit selected district polygon once district metadata arrives (e.g. from Location Search)
  useEffect(() => {
    const map = mapRef.current;
    if (!selectedProvinceCode || !selectedDistrictCode) {
      lastFittedDistrictKeyRef.current = null;
      return;
    }
    if (!map || !isMapReady || districts.length === 0) return;

    const fitKey = `${selectedProvinceCode}:${selectedDistrictCode}`;
    if (lastFittedDistrictKeyRef.current === fitKey) return;

    let cancelled = false;
    resolveDistrictBounds(selectedProvinceCode, selectedDistrictCode).then(
      (bounds) => {
        if (cancelled || !mapRef.current || !bounds) return;
        lastFittedDistrictKeyRef.current = fitKey;
        const targetPitch = useCommandCenterStore.getState().is3DPitch ? 36 : 0;
        const { center, zoom, padding } = computeBoundsFocusCamera({
          bounds,
          pitch: targetPitch,
          maxZoom: DISTRICT_FIT_MAX_ZOOM,
          minZoom: 7.2,
          containerEl: mapRef.current.getContainer(),
        });
        mapRef.current.flyTo({
          center,
          zoom,
          pitch: targetPitch,
          bearing: 0,
          padding,
          duration: 900,
          essential: true,
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [
    mapRef,
    isMapReady,
    selectedProvinceCode,
    selectedDistrictCode,
    districts,
    resolveDistrictBounds,
  ]);

  // Focus field site markers when no district polygon was fitted yet
  useEffect(() => {
    const map = mapRef.current;
    if (!showSiteMarkers || !selectedProvinceCode || !selectedDistrictCode) {
      lastFittedSitesKeyRef.current = null;
      return;
    }
    if (!map || !isMapReady || sitePoints.length === 0) return;

    const fitKey = `${selectedProvinceCode}:${selectedDistrictCode}`;
    if (
      lastFittedSitesKeyRef.current === fitKey ||
      lastFittedDistrictKeyRef.current === fitKey
    ) {
      return;
    }
    lastFittedSitesKeyRef.current = fitKey;

    const selectedDistrict = districts.find(
      (d) => d.districtCode === selectedDistrictCode,
    );
    const state = useCommandCenterStore.getState();
    const { center, zoom, padding } = computeSitesFocusCamera({
      sitePoints,
      selectedDistrict,
      isSidebarOpen: state.isSidebarOpen,
      isDetailPanelHidden: state.isDetailPanelHidden,
    });

    map.flyTo({
      center,
      zoom,
      pitch: state.is3DPitch ? 28 : 0,
      bearing: 0,
      padding,
      duration: 1100,
      essential: true,
    });
  }, [
    mapRef,
    showSiteMarkers,
    selectedProvinceCode,
    selectedDistrictCode,
    districts,
    sitePoints,
    isMapReady,
  ]);

  // Respond to camera commands with dynamic live HUD safe-area padding & polygon fitBounds
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cameraCommand) return;

    let cancelled = false;
    const containerEl = map.getContainer();

    switch (cameraCommand.type) {
      case "globe":
        map.flyTo({
          ...GLOBE_OVERVIEW_CAMERA,
          padding: { top: 0, bottom: 0, left: 0, right: 0 },
          duration: 2200,
          essential: true,
        });
        break;
      case "indonesia":
        if (typeof window !== "undefined" && window.innerWidth < 768) {
          map.fitBounds(getRegionBounds("nasional"), {
            padding: { top: 20, bottom: 20, left: 12, right: 12 },
            pitch: 12,
            bearing: 0,
            maxZoom: 3.1,
            duration: 1600,
            essential: true,
          });
        } else {
          map.flyTo({
            ...INDONESIA_FOCUS_CAMERA,
            padding: getHudSafePadding("national", containerEl),
            duration: 1800,
            essential: true,
          });
        }
        break;
      case "region":
        if (cameraCommand.region) {
          const preset = REGION_CAMERA_PRESETS[cameraCommand.region];
          const targetPitch = useCommandCenterStore.getState().is3DPitch
            ? preset.pitch
            : 0;
          const { center, zoom, padding } = computeBoundsFocusCamera({
            bounds: getRegionBounds(cameraCommand.region),
            pitch: targetPitch,
            maxZoom: 6.8,
            minZoom: 4.5,
            containerEl,
            mode: "region",
          });
          map.flyTo({
            center,
            zoom,
            pitch: targetPitch,
            bearing: 0,
            padding,
            duration: 1500,
            essential: true,
          });
        }
        break;
      case "province": {
        const state = useCommandCenterStore.getState();
        const provinceCode = state.selectedProvinceCode;
        const targetPitch = state.is3DPitch ? 34 : 0;

        if (provinceCode) {
          loadProvinceGeometry(provinceCode).then((geom) => {
            if (cancelled || !mapRef.current) return;
            const bounds = geom ? getGeometryBounds(geom) : null;
            const padding = getHudSafePadding(
              "focus",
              mapRef.current.getContainer(),
            );
            if (bounds) {
              const { center, zoom, padding: focusPadding } =
                computeBoundsFocusCamera({
                  bounds,
                  pitch: targetPitch,
                  maxZoom: PROVINCE_FIT_MAX_ZOOM,
                  minZoom: 5.0,
                  containerEl: mapRef.current.getContainer(),
                });
              mapRef.current.flyTo({
                center,
                zoom,
                pitch: targetPitch,
                bearing: 0,
                padding: focusPadding,
                duration: 1350,
                essential: true,
              });
            } else if (cameraCommand.coordinates) {
              mapRef.current.flyTo({
                center: cameraCommand.coordinates,
                zoom: 7.0,
                pitch: targetPitch,
                bearing: 0,
                padding,
                duration: 1350,
                essential: true,
              });
            }
          });
        } else if (cameraCommand.coordinates) {
          map.flyTo({
            center: cameraCommand.coordinates,
            zoom: 7.0,
            pitch: targetPitch,
            bearing: 0,
            padding: getHudSafePadding("focus", containerEl),
            duration: 1350,
            essential: true,
          });
        }
        break;
      }
      case "district": {
        const state = useCommandCenterStore.getState();
        const provinceCode = state.selectedProvinceCode;
        const districtCode = state.selectedDistrictCode;
        const targetPitch = state.is3DPitch ? 36 : 0;

        if (provinceCode && districtCode) {
          const fitKey = `${provinceCode}:${districtCode}`;
          resolveDistrictBounds(provinceCode, districtCode).then((bounds) => {
            if (cancelled || !mapRef.current) return;
            const padding = getHudSafePadding(
              "focus",
              mapRef.current.getContainer(),
            );
            if (bounds) {
              lastFittedDistrictKeyRef.current = fitKey;
              const { center, zoom, padding: focusPadding } =
                computeBoundsFocusCamera({
                  bounds,
                  pitch: targetPitch,
                  maxZoom: DISTRICT_FIT_MAX_ZOOM,
                  minZoom: 7.2,
                  containerEl: mapRef.current.getContainer(),
                });
              mapRef.current.flyTo({
                center,
                zoom,
                pitch: targetPitch,
                bearing: 0,
                padding: focusPadding,
                duration: 1100,
                essential: true,
              });
            } else if (cameraCommand.coordinates) {
              mapRef.current.flyTo({
                center: cameraCommand.coordinates,
                zoom: 9.2,
                pitch: targetPitch,
                bearing: 0,
                padding,
                duration: 1100,
                essential: true,
              });
            }
          });
        } else if (cameraCommand.coordinates) {
          map.flyTo({
            center: cameraCommand.coordinates,
            zoom: 9.2,
            pitch: targetPitch,
            bearing: 0,
            padding: getHudSafePadding("focus", containerEl),
            duration: 1100,
            essential: true,
          });
        }
        break;
      }
      case "program":
        if (cameraCommand.coordinates) {
          map.flyTo({
            center: cameraCommand.coordinates,
            zoom: 5.6,
            pitch: useCommandCenterStore.getState().is3DPitch ? 28 : 0,
            bearing: 0,
            padding: getHudSafePadding("focus", containerEl),
            duration: 1400,
            essential: true,
          });
        }
        break;
      case "zoom_in":
        map.zoomIn({ duration: 350 });
        break;
      case "zoom_out":
        map.zoomOut({ duration: 350 });
        break;
      case "toggle_pitch": {
        const nextPitch = map.getPitch() > 10 ? 0 : 38;
        map.easeTo({ pitch: nextPitch, duration: 550 });
        break;
      }
    }

    return () => {
      cancelled = true;
    };
  }, [mapRef, cameraCommand, resolveDistrictBounds]);

  // Refit active boundary smoothly whenever HUD panels open, collapse, or restore
  const prevHudLayoutRef = useRef<{
    isSidebarOpen: boolean;
    isDetailPanelHidden: boolean;
    isDetailPanelExpanded: boolean;
    commandNonce: number | null;
  } | null>(null);

  useEffect(() => {
    const currentNonce = cameraCommand?.nonce ?? null;
    const prev = prevHudLayoutRef.current;
    prevHudLayoutRef.current = {
      isSidebarOpen,
      isDetailPanelHidden,
      isDetailPanelExpanded,
      commandNonce: currentNonce,
    };

    if (!prev || !isMapReady || isGlobeMode || isDetailPanelExpanded) return;
    if (prev.commandNonce !== currentNonce) return;

    const layoutChanged =
      prev.isSidebarOpen !== isSidebarOpen ||
      prev.isDetailPanelHidden !== isDetailPanelHidden ||
      prev.isDetailPanelExpanded !== isDetailPanelExpanded;

    if (!layoutChanged) return;

    let cancelled = false;
    const rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      void refitToCurrentScreenZone(480, () => cancelled);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [
    isSidebarOpen,
    isDetailPanelHidden,
    isDetailPanelExpanded,
    isGlobeMode,
    isMapReady,
    activeRegion,
    cameraCommand,
    refitToCurrentScreenZone,
  ]);

  // Refit active boundary when the viewport / map container resizes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady || typeof ResizeObserver === "undefined") return;

    const container = map.getContainer();
    let lastWidth = container.clientWidth;
    let lastHeight = container.clientHeight;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.round(entry.contentRect.width);
      const nextHeight = Math.round(entry.contentRect.height);

      if (
        Math.abs(nextWidth - lastWidth) < 6 &&
        Math.abs(nextHeight - lastHeight) < 6
      ) {
        return;
      }

      lastWidth = nextWidth;
      lastHeight = nextHeight;

      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(() => {
        if (cancelled) return;
        void refitToCurrentScreenZone(380, () => cancelled);
      }, 160);
    });

    observer.observe(container);

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
      observer.disconnect();
    };
  }, [mapRef, isMapReady, refitToCurrentScreenZone]);
}
