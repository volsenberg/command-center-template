import type * as maplibregl from "maplibre-gl";
import { useEffect, useRef } from "react";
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
  computeSitesFocusCamera,
  getRegionBounds,
} from "../utils/map-geometry";
import { getHudSafePadding } from "../utils/map-styles";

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

  const lastFittedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const map = mapRef.current;
    if (!showSiteMarkers || !selectedProvinceCode || !selectedDistrictCode) {
      lastFittedKeyRef.current = null;
      return;
    }
    if (!map || !isMapReady || sitePoints.length === 0) return;

    const fitKey = `${selectedProvinceCode}:${selectedDistrictCode}`;
    if (lastFittedKeyRef.current === fitKey) return;
    lastFittedKeyRef.current = fitKey;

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
      pitch: 28,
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

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cameraCommand) return;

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
            padding: getHudSafePadding("national"),
            duration: 1800,
            essential: true,
          });
        }
        break;
      case "region":
        if (cameraCommand.region) {
          const preset = REGION_CAMERA_PRESETS[cameraCommand.region];
          map.fitBounds(getRegionBounds(cameraCommand.region), {
            padding: getHudSafePadding("region"),
            pitch: preset.pitch,
            bearing: 0,
            maxZoom: 6.8,
            duration: 1500,
            essential: true,
          });
        }
        break;
      case "province":
        if (cameraCommand.coordinates) {
          map.flyTo({
            center: cameraCommand.coordinates,
            zoom: 7.0,
            pitch: 34,
            bearing: 0,
            padding: getHudSafePadding("focus"),
            duration: 1400,
            essential: true,
          });
        }
        break;
      case "district":
        if (cameraCommand.coordinates) {
          map.flyTo({
            center: cameraCommand.coordinates,
            zoom: 9.2,
            pitch: 36,
            bearing: 0,
            padding: getHudSafePadding("focus"),
            duration: 1100,
            essential: true,
          });
        }
        break;
      case "program":
        if (cameraCommand.coordinates) {
          map.flyTo({
            center: cameraCommand.coordinates,
            zoom: 5.6,
            pitch: 28,
            bearing: 0,
            padding: getHudSafePadding("focus"),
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
  }, [mapRef, cameraCommand]);
}
