import * as maplibregl from "maplibre-gl";
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "@/core/theme-context";
import { useCommandCenterStore } from "@/modules/command-center/store/useCommandCenterStore";
import {
  getCategoryHeatmapRamp,
  type HeatmapRamp,
} from "@/modules/programs/data/category-meta";
import type { SpendingHeatmapGeoJson } from "@/modules/programs/hooks/usePrograms";
import type {
  DistrictMapSummary,
  FieldFlowArc,
  FieldSitePoint,
  ProgramCategory,
  ProvinceMapSummary,
} from "@/modules/programs/types";
import {
  GLOBE_INITIAL_CAMERA,
  INDONESIA_FOCUS_CAMERA,
  OPENFREEMAP_DARK_STYLE,
  OPENFREEMAP_LIBERTY_STYLE,
} from "../constants";
import { useMapCameraCommands } from "../hooks/useMapCameraCommands";
import { useMapMarkers } from "../hooks/useMapMarkers";
import {
  setupCommandMapLayers,
  syncSatelliteLayerVisibility,
  updateCommandMapLayerPaint,
  updateHoveredKabkotaHighlight,
  updateHoveredProvinceHighlight,
  updateKabkotaGeoJsonSource,
} from "../layers/commandMapLayers";
import type { BoundaryWall3dLayer } from "../layers/boundaryWall3dLayer";
import type { FieldArc3dLayer } from "../layers/fieldArc3dLayer";
import {
  EMPTY_FEATURE_COLLECTION,
  ensureProvinceFeaturesLoaded,
  findKabkotaFeatureNormName,
  findKabkotaGeometry,
  getKabkotaGeoJsonSync,
  getProvinceGeometrySync,
  loadKabkotaGeoJson,
} from "../utils/boundary-geo-cache";
import {
  buildFieldFlowGeoJson,
  getRegionBounds,
} from "../utils/map-geometry";
import {
  getHudSafePadding,
  getShareGlowColor,
  KABKOTA_GLOW_FILL_ID,
  normalizeKabkotaName,
  PROVINCE_GLOW_FILL_ID,
  stripKabkotaPrefix,
} from "../utils/map-styles";
import { FieldSitePin } from "./FieldSitePin";
import { MapMarkerPin } from "./MapMarkerPin";

interface CommandMapProps {
  provinces: ProvinceMapSummary[];
  districts: DistrictMapSummary[];
  sitePoints?: FieldSitePoint[];
  heatmapGeoJson: SpendingHeatmapGeoJson;
  activeCategory?: ProgramCategory | null;
  isFieldMode?: boolean;
  fieldFlows?: FieldFlowArc[];
}

export default function CommandMap({
  provinces,
  districts,
  sitePoints = [],
  heatmapGeoJson,
  activeCategory = null,
  isFieldMode = false,
  fieldFlows = [],
}: CommandMapProps) {
  const heatmapRamp = getCategoryHeatmapRamp(activeCategory);
  const { resolvedTheme } = useTheme();
  const targetStyle =
    resolvedTheme === "dark"
      ? OPENFREEMAP_DARK_STYLE
      : OPENFREEMAP_LIBERTY_STYLE;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const currentStyleRef = useRef<string>(targetStyle);
  const hasPlayedIntroRef = useRef<boolean>(false);
  const provincesRef = useRef<ProvinceMapSummary[]>(provinces);
  const heatmapRef = useRef<SpendingHeatmapGeoJson>(heatmapGeoJson);
  const heatmapRampRef = useRef<HeatmapRamp>(heatmapRamp);
  const fieldFlowsRef = useRef<FieldFlowArc[]>(fieldFlows);
  const fieldArc3dLayerRef = useRef<FieldArc3dLayer | null>(null);
  const boundaryWall3dLayerRef = useRef<BoundaryWall3dLayer | null>(null);
  const markersRef = useRef<
    Map<string, { marker: maplibregl.Marker; element: HTMLDivElement }>
  >(new Map());
  const siteMarkersRef = useRef<
    Map<string, { marker: maplibregl.Marker; element: HTMLDivElement }>
  >(new Map());

  const [isMapReady, setIsMapReady] = useState(false);
  const [styleVersion, setStyleVersion] = useState(0);
  const [kabkotaDataVersion, setKabkotaDataVersion] = useState(0);
  const [hoveredKabkotaNormName, setHoveredKabkotaNormName] = useState<
    string | null
  >(null);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [hoveredSiteId, setHoveredSiteId] = useState<string | null>(null);

  const selectedProvinceCode = useCommandCenterStore(
    (s) => s.selectedProvinceCode,
  );
  const selectedProvinceCodeRef = useRef<string | null>(selectedProvinceCode);
  const districtsRef = useRef<DistrictMapSummary[]>(districts);
  const selectedDistrictCode = useCommandCenterStore(
    (s) => s.selectedDistrictCode,
  );
  const isSatelliteMode = useCommandCenterStore((s) => s.isSatelliteMode);
  const isSatelliteModeRef = useRef<boolean>(isSatelliteMode);
  const hoveredProvinceCode = useCommandCenterStore(
    (s) => s.hoveredProvinceCode,
  );
  const hoveredDistrictCode = useCommandCenterStore(
    (s) => s.hoveredDistrictCode,
  );
  const selectProvince = useCommandCenterStore((s) => s.selectProvince);
  const selectDistrict = useCommandCenterStore((s) => s.selectDistrict);
  const setHoveredProvince = useCommandCenterStore((s) => s.setHoveredProvince);
  const setHoveredDistrict = useCommandCenterStore((s) => s.setHoveredDistrict);
  const setIsGlobeMode = useCommandCenterStore((s) => s.setIsGlobeMode);
  const cameraCommand = useCommandCenterStore((s) => s.cameraCommand);

  const useDotMarkers =
    isFieldMode && (fieldFlows.length > 0 || Boolean(selectedDistrictCode));
  const dotColorByProvince = new Map<string, string>();
  if (useDotMarkers) {
    const { targetShareMap, originCodes } = buildFieldFlowGeoJson(fieldFlows);
    for (const [code, score] of targetShareMap.entries()) {
      dotColorByProvince.set(code, getShareGlowColor(score, heatmapRamp));
    }
    for (const code of originCodes) {
      dotColorByProvince.set(code, heatmapRamp[4]);
    }
  }

  const showDistrictMarkers =
    Boolean(selectedProvinceCode) && districts.length > 0;
  const showSiteMarkers =
    isFieldMode &&
    sitePoints.length > 0 &&
    Boolean(selectedProvinceCode) &&
    Boolean(selectedDistrictCode);

  useEffect(() => {
    provincesRef.current = provinces;
    districtsRef.current = districts;
    selectedProvinceCodeRef.current = selectedProvinceCode;
    heatmapRef.current = heatmapGeoJson;
    heatmapRampRef.current = heatmapRamp;
    fieldFlowsRef.current = fieldFlows;
    isSatelliteModeRef.current = isSatelliteMode;
  }, [
    provinces,
    districts,
    selectedProvinceCode,
    heatmapGeoJson,
    heatmapRamp,
    fieldFlows,
    isSatelliteMode,
  ]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    maplibregl.setWorkerUrl(maplibreWorkerUrl);

    const isMobileViewport =
      typeof window !== "undefined" && window.innerWidth < 768;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: currentStyleRef.current,
      center: GLOBE_INITIAL_CAMERA.center,
      zoom: GLOBE_INITIAL_CAMERA.zoom,
      pitch: GLOBE_INITIAL_CAMERA.pitch,
      bearing: GLOBE_INITIAL_CAMERA.bearing,
      maxPitch: 60,
      cooperativeGestures: true,
      attributionControl: false,
    });

    const mobileMedia = window.matchMedia("(max-width: 767px)");
    const syncCooperativeGestures = () => {
      if (mobileMedia.matches) {
        map.cooperativeGestures?.enable();
      } else {
        map.cooperativeGestures?.disable();
      }
      map.resize();
    };
    syncCooperativeGestures();
    mobileMedia.addEventListener("change", syncCooperativeGestures);

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      isMobileViewport ? "bottom-left" : "bottom-right",
    );

    const collapseAttribution = () => {
      const el = containerRef.current?.querySelector(".maplibregl-ctrl-attrib");
      if (el) {
        el.classList.remove("maplibregl-compact-show");
        el.removeAttribute("open");
      }
    };
    collapseAttribution();
    map.once("load", collapseAttribution);
    map.on("style.load", collapseAttribution);

    mapRef.current = map;
    let introTimer: ReturnType<typeof setTimeout> | null = null;
    let lastHoveredPolyCode: string | null = null;
    let lastHoveredKabNorm: string | null = null;
    let lastHoveredKabCode: string | null = null;

    map.on("style.load", () => {
      setupCommandMapLayers({
        map,
        currentStyle: currentStyleRef.current,
        isSatelliteMode: isSatelliteModeRef.current,
        heatmapGeoJson: heatmapRef.current,
        heatmapRamp: heatmapRampRef.current,
        fieldFlows: fieldFlowsRef.current,
        fieldArc3dLayerRef,
        boundaryWall3dLayerRef,
      });

      lastHoveredPolyCode = null;
      lastHoveredKabNorm = null;
      lastHoveredKabCode = null;
      setIsMapReady(true);
      setStyleVersion((v) => v + 1);

      if (!hasPlayedIntroRef.current) {
        hasPlayedIntroRef.current = true;
        introTimer = setTimeout(() => {
          if (!mapRef.current) return;
          if (typeof window !== "undefined" && window.innerWidth < 768) {
            map.fitBounds(getRegionBounds("nasional"), {
              padding: { top: 20, bottom: 20, left: 12, right: 12 },
              pitch: 12,
              bearing: 0,
              maxZoom: 3.1,
              duration: 2400,
              essential: true,
            });
          } else {
            map.flyTo({
              ...INDONESIA_FOCUS_CAMERA,
              padding: getHudSafePadding("national"),
              duration: 2800,
              essential: true,
            });
          }
          setIsGlobeMode(false);
        }, 850);
      }
    });

    map.on("click", PROVINCE_GLOW_FILL_ID, (e) => {
      const dipaCode = e.features?.[0]?.properties?.dipaCode as
        | string
        | undefined;
      if (!dipaCode || dipaCode === selectedProvinceCodeRef.current) return;
      const match = provincesRef.current.find(
        (p) => p.provinceCode === dipaCode,
      );
      if (match) {
        selectProvince(match.provinceCode, match.coordinates);
      }
    });

    const findDistrictByProps = (
      props:
        | { normName?: string; name?: string; cityName?: string }
        | undefined,
    ) => {
      if (!props) return undefined;
      const targetNorm = normalizeKabkotaName(
        props.normName ?? props.name ?? "",
      );
      if (!targetNorm) return undefined;

      const exact = districtsRef.current.find(
        (d) =>
          normalizeKabkotaName(d.rawName) === targetNorm ||
          normalizeKabkotaName(d.districtName) === targetNorm,
      );
      if (exact) return exact;

      const targetBare = stripKabkotaPrefix(
        props.cityName ? normalizeKabkotaName(props.cityName) : targetNorm,
      );
      if (!targetBare) return undefined;
      const targetIsKota = targetNorm.startsWith("KOTA");
      const targetIsKab = targetNorm.startsWith("KAB");

      return districtsRef.current.find((d) => {
        const dRaw = normalizeKabkotaName(d.rawName);
        const dDisp = normalizeKabkotaName(d.districtName);
        const matchesBare =
          stripKabkotaPrefix(dRaw) === targetBare ||
          stripKabkotaPrefix(dDisp) === targetBare;
        if (!matchesBare) return false;
        if (targetIsKota && (dRaw.startsWith("KAB") || dDisp.startsWith("KAB")))
          return false;
        if (
          targetIsKab &&
          (dRaw.startsWith("KOTA") || dDisp.startsWith("KOTA"))
        )
          return false;
        return true;
      });
    };

    map.on("mousemove", KABKOTA_GLOW_FILL_ID, (e) => {
      if (!selectedProvinceCodeRef.current) return;
      const props = e.features?.[0]?.properties as
        | { normName?: string; name?: string; cityName?: string }
        | undefined;
      const normName = props?.normName ?? null;
      const match = findDistrictByProps(props);
      const nextNorm = match ? normName : null;
      const nextCode = match ? match.districtCode : null;
      map.getCanvas().style.cursor = match ? "pointer" : "";
      if (nextNorm !== lastHoveredKabNorm || nextCode !== lastHoveredKabCode) {
        lastHoveredKabNorm = nextNorm;
        lastHoveredKabCode = nextCode;
        setHoveredKabkotaNormName(nextNorm);
        setHoveredDistrict(nextCode);
      }
      if (lastHoveredPolyCode !== null) {
        lastHoveredPolyCode = null;
        setHoveredProvince(null);
      }
    });

    map.on("mouseleave", KABKOTA_GLOW_FILL_ID, () => {
      map.getCanvas().style.cursor = "";
      if (lastHoveredKabNorm !== null || lastHoveredKabCode !== null) {
        lastHoveredKabNorm = null;
        lastHoveredKabCode = null;
        setHoveredKabkotaNormName(null);
        setHoveredDistrict(null);
      }
    });

    map.on("click", KABKOTA_GLOW_FILL_ID, (e) => {
      if (!selectedProvinceCodeRef.current) return;
      const props = e.features?.[0]?.properties as
        | { normName?: string; name?: string; cityName?: string }
        | undefined;
      const match = findDistrictByProps(props);
      if (match) {
        selectDistrict(match.districtCode, match.coordinates);
      }
    });

    map.on("mousemove", PROVINCE_GLOW_FILL_ID, (e) => {
      if (selectedProvinceCodeRef.current) {
        const dipaCode =
          (e.features?.[0]?.properties?.dipaCode as string | undefined) ?? null;
        if (dipaCode === selectedProvinceCodeRef.current) {
          if (lastHoveredPolyCode !== null) {
            lastHoveredPolyCode = null;
            setHoveredProvince(null);
          }
          return;
        }
      }
      const dipaCode =
        (e.features?.[0]?.properties?.dipaCode as string | undefined) ?? null;
      const hasProvince =
        Boolean(dipaCode) &&
        provincesRef.current.some((p) => p.provinceCode === dipaCode);
      map.getCanvas().style.cursor = hasProvince ? "pointer" : "";
      if (dipaCode !== lastHoveredPolyCode) {
        lastHoveredPolyCode = dipaCode;
        setHoveredProvince(hasProvince ? dipaCode : null);
      }
    });

    map.on("mouseleave", PROVINCE_GLOW_FILL_ID, () => {
      map.getCanvas().style.cursor = "";
      if (lastHoveredPolyCode !== null) {
        lastHoveredPolyCode = null;
        setHoveredProvince(null);
      }
    });

    map.on("click", () => {
      setSelectedSiteId(null);
    });

    map.on("zoomend", () => {
      setIsGlobeMode(map.getZoom() < 2.6);
    });

    const markersSnapshot = markersRef.current;
    const siteMarkersSnapshot = siteMarkersRef.current;

    return () => {
      mobileMedia.removeEventListener("change", syncCooperativeGestures);
      if (introTimer) clearTimeout(introTimer);
      markersSnapshot.forEach(({ marker }) => marker.remove());
      markersSnapshot.clear();
      siteMarkersSnapshot.forEach(({ marker }) => marker.remove());
      siteMarkersSnapshot.clear();
      map.remove();
      mapRef.current = null;
      hasPlayedIntroRef.current = false;
    };
  }, [
    setIsGlobeMode,
    selectProvince,
    selectDistrict,
    setHoveredProvince,
    setHoveredDistrict,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || targetStyle === currentStyleRef.current) return;
    currentStyleRef.current = targetStyle;
    map.setStyle(targetStyle, { diff: false });
  }, [targetStyle]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    syncSatelliteLayerVisibility(map, isSatelliteMode);
  }, [isSatelliteMode, isMapReady, styleVersion]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    updateCommandMapLayerPaint({
      map,
      currentStyle: currentStyleRef.current,
      heatmapGeoJson,
      heatmapRamp,
      fieldFlows,
      fieldArc3dLayer: fieldArc3dLayerRef.current,
    });
  }, [heatmapGeoJson, heatmapRamp, fieldFlows, isMapReady, styleVersion]);

  // Highlight hovered or selected province polygon with glowing edges
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    const activeProvince = hoveredProvinceCode ?? selectedProvinceCode;
    updateHoveredProvinceHighlight(
      map,
      activeProvince,
      heatmapRamp,
      currentStyleRef.current,
    );
  }, [
    hoveredProvinceCode,
    selectedProvinceCode,
    heatmapRamp,
    isMapReady,
    styleVersion,
  ]);

  // Lazy-load district boundaries for the selected province
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    if (!selectedProvinceCode) {
      updateKabkotaGeoJsonSource(map, EMPTY_FEATURE_COLLECTION);
      setHoveredKabkotaNormName(null);
      return;
    }

    const cached = getKabkotaGeoJsonSync(selectedProvinceCode);
    if (cached) {
      updateKabkotaGeoJsonSource(map, cached);
      return;
    }

    let cancelled = false;
    loadKabkotaGeoJson(selectedProvinceCode).then((data) => {
      if (cancelled) return;
      if (
        mapRef.current &&
        selectedProvinceCodeRef.current === selectedProvinceCode
      ) {
        updateKabkotaGeoJsonSource(mapRef.current, data);
        setKabkotaDataVersion((v) => v + 1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [selectedProvinceCode, isMapReady, styleVersion]);

  // Highlight hovered or selected district polygon with glowing edges
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;
    let activeNorm = hoveredKabkotaNormName;
    const targetDistCode = hoveredDistrictCode ?? selectedDistrictCode;
    if (!activeNorm && targetDistCode) {
      const dist = districts.find((d) => d.districtCode === targetDistCode);
      if (dist) {
        const candidate =
          normalizeKabkotaName(dist.rawName) ||
          normalizeKabkotaName(dist.districtName);
        activeNorm =
          (selectedProvinceCode
            ? findKabkotaFeatureNormName(
                getKabkotaGeoJsonSync(selectedProvinceCode),
                candidate,
              )
            : null) ?? candidate;
      }
    }
    updateHoveredKabkotaHighlight(
      map,
      selectedProvinceCode ? activeNorm : null,
      heatmapRamp,
      currentStyleRef.current,
    );
  }, [
    hoveredKabkotaNormName,
    hoveredDistrictCode,
    selectedDistrictCode,
    selectedProvinceCode,
    districts,
    heatmapRamp,
    isMapReady,
    styleVersion,
    kabkotaDataVersion,
  ]);

  // 3D glowing boundary wall on active/hovered province or district
  useEffect(() => {
    const wallLayer = boundaryWall3dLayerRef.current;
    if (!wallLayer || !isMapReady) return;
    const isDark = currentStyleRef.current === OPENFREEMAP_DARK_STYLE;
    const glowHex = isDark ? heatmapRamp[1] : heatmapRamp[3];

    if (selectedProvinceCode) {
      let activeNorm = hoveredKabkotaNormName;
      const targetDistCode = hoveredDistrictCode ?? selectedDistrictCode;
      if (!activeNorm && targetDistCode) {
        const dist = districts.find((d) => d.districtCode === targetDistCode);
        if (dist) {
          activeNorm =
            normalizeKabkotaName(dist.rawName) ||
            normalizeKabkotaName(dist.districtName);
        }
      }
      if (activeNorm) {
        const geom = findKabkotaGeometry(
          getKabkotaGeoJsonSync(selectedProvinceCode),
          activeNorm,
        );
        if (geom) {
          wallLayer.updateGeometry(
            `kab:${selectedProvinceCode}:${activeNorm}`,
            geom,
            glowHex,
            isDark,
          );
          return;
        }
      }
    }

    const targetProvinceCode = hoveredProvinceCode ?? selectedProvinceCode;
    if (!targetProvinceCode) {
      wallLayer.clear();
      return;
    }

    let cancelled = false;
    const applyProvinceWall = () => {
      if (cancelled || !boundaryWall3dLayerRef.current) return;
      const geom = getProvinceGeometrySync(targetProvinceCode);
      if (geom) {
        boundaryWall3dLayerRef.current.updateGeometry(
          `prov:${targetProvinceCode}`,
          geom,
          glowHex,
          isDark,
        );
      } else {
        boundaryWall3dLayerRef.current.clear();
      }
    };

    if (getProvinceGeometrySync(targetProvinceCode)) {
      applyProvinceWall();
    } else {
      ensureProvinceFeaturesLoaded().then(applyProvinceWall);
    }

    return () => {
      cancelled = true;
    };
  }, [
    isMapReady,
    heatmapRamp,
    selectedProvinceCode,
    selectedDistrictCode,
    hoveredProvinceCode,
    hoveredDistrictCode,
    hoveredKabkotaNormName,
    districts,
    styleVersion,
    kabkotaDataVersion,
  ]);

  const { markerElements, siteMarkerElements } = useMapMarkers({
    mapRef,
    markersRef,
    siteMarkersRef,
    isMapReady,
    provinces,
    districts,
    sitePoints,
    showDistrictMarkers,
    showSiteMarkers,
    useDotMarkers,
    selectedProvinceCode,
    hoveredProvinceCode,
    selectedDistrictCode,
    hoveredDistrictCode,
    selectedSiteId,
    hoveredSiteId,
    setSelectedSiteId,
    setHoveredSiteId,
  });

  useMapCameraCommands({
    mapRef,
    isMapReady,
    cameraCommand,
    showSiteMarkers,
    selectedProvinceCode,
    selectedDistrictCode,
    districts,
    sitePoints,
  });

  return (
    <div className="relative h-full w-full bg-[#cfe3f5] dark:bg-[#091322]">
      <div ref={containerRef} className="h-full w-full" />

      {!isMapReady && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/40 backdrop-blur-xs">
          <div className="hud-glass flex items-center gap-3 rounded-2xl px-4 py-2.5 text-xs font-medium text-foreground">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-accent" />
            Loading 3D Globe &amp; OpenFreeMap...
          </div>
        </div>
      )}

      {showDistrictMarkers
        ? districts.map((dist) => {
            const key = `dist:${dist.provinceCode}:${dist.districtCode}`;
            const hostEl = markerElements[key];
            if (!hostEl) return null;

            return createPortal(
              <MapMarkerPin
                key={key}
                item={{ kind: "district", data: dist }}
                isFieldMode={isFieldMode}
                useDotMarker={useDotMarkers}
                isSelected={selectedDistrictCode === dist.districtCode}
                isHovered={hoveredDistrictCode === dist.districtCode}
                suppressSelectedTooltip={
                  hoveredSiteId !== null ||
                  selectedSiteId !== null ||
                  (hoveredDistrictCode !== null &&
                    hoveredDistrictCode !== dist.districtCode)
                }
                onSelect={() => selectDistrict(dist.districtCode, dist.coordinates)}
                onHoverChange={(hovered) =>
                  setHoveredDistrict(hovered ? dist.districtCode : null)
                }
              />,
              hostEl,
              key,
            );
          })
        : provinces.map((province) => {
            const key = `prov:${province.provinceCode}`;
            const hostEl = markerElements[key];
            if (!hostEl) return null;

            return createPortal(
              <MapMarkerPin
                key={key}
                item={{ kind: "province", data: province }}
                isFieldMode={isFieldMode}
                useDotMarker={useDotMarkers}
                dotColor={dotColorByProvince.get(province.provinceCode)}
                isSelected={selectedProvinceCode === province.provinceCode}
                isHovered={hoveredProvinceCode === province.provinceCode}
                suppressSelectedTooltip={
                  hoveredProvinceCode !== null &&
                  hoveredProvinceCode !== province.provinceCode
                }
                onSelect={() =>
                  selectProvince(province.provinceCode, province.coordinates)
                }
                onHoverChange={(hovered) =>
                  setHoveredProvince(hovered ? province.provinceCode : null)
                }
              />,
              hostEl,
              key,
            );
          })}

      {showSiteMarkers &&
        sitePoints.map((pt) => {
          const k = `site:${pt.id}`;
          const hostEl = siteMarkerElements[k];
          if (!hostEl) return null;

          return createPortal(
            <FieldSitePin
              key={k}
              point={pt}
              isSelected={selectedSiteId === k}
              isHovered={hoveredSiteId === k}
              suppressSelectedTooltip={
                hoveredSiteId !== null && hoveredSiteId !== k
              }
              onSelect={() =>
                setSelectedSiteId((prev) => (prev === k ? null : k))
              }
              onClose={() => setSelectedSiteId(null)}
              onHoverChange={(hovered) =>
                setHoveredSiteId(hovered ? k : null)
              }
            />,
            hostEl,
            k,
          );
        })}
    </div>
  );
}
