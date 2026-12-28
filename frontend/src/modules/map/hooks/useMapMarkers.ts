import * as maplibregl from "maplibre-gl";
import { useEffect, useState } from "react";
import type {
  DistrictMapSummary,
  FieldSitePoint,
  ProvinceMapSummary,
} from "@/modules/programs/types";
import { computeMarkerOffsets } from "../utils/map-geometry";

interface MarkerEntry {
  marker: maplibregl.Marker;
  element: HTMLDivElement;
}

export function useMapMarkers(params: {
  mapRef: { current: maplibregl.Map | null };
  markersRef: { current: Map<string, MarkerEntry> };
  siteMarkersRef: { current: Map<string, MarkerEntry> };
  isMapReady: boolean;
  provinces: ProvinceMapSummary[];
  districts: DistrictMapSummary[];
  sitePoints: FieldSitePoint[];
  showDistrictMarkers: boolean;
  showSiteMarkers: boolean;
  useDotMarkers: boolean;
  selectedProvinceCode: string | null;
  hoveredProvinceCode: string | null;
  selectedDistrictCode: string | null;
  hoveredDistrictCode: string | null;
  selectedSiteId: string | null;
  hoveredSiteId: string | null;
  setSelectedSiteId: React.Dispatch<React.SetStateAction<string | null>>;
  setHoveredSiteId: React.Dispatch<React.SetStateAction<string | null>>;
}) {
  const {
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
  } = params;

  const [markerElements, setMarkerElements] = useState<
    Record<string, HTMLDivElement>
  >({});
  const [siteMarkerElements, setSiteMarkerElements] = useState<
    Record<string, HTMLDivElement>
  >({});

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    const markerEntries: Array<{ key: string; coordinates: [number, number] }> =
      showDistrictMarkers
        ? districts.map((d) => ({
            key: `dist:${d.provinceCode}:${d.districtCode}`,
            coordinates: d.coordinates,
          }))
        : provinces.map((p) => ({
            key: `prov:${p.provinceCode}`,
            coordinates: p.coordinates,
          }));

    const activeKeys = new Set(markerEntries.map((m) => m.key));
    const offsets = useDotMarkers
      ? new Map<string, [number, number]>()
      : computeMarkerOffsets(markerEntries);

    for (const [key, entry] of markersRef.current.entries()) {
      if (!activeKeys.has(key)) {
        entry.marker.remove();
        markersRef.current.delete(key);
      }
    }

    for (const item of markerEntries) {
      const offset = offsets.get(item.key) ?? [0, 0];
      const existing = markersRef.current.get(item.key);
      if (existing) {
        existing.marker.setLngLat(item.coordinates);
        existing.marker.setOffset(offset);
      } else {
        const el = document.createElement("div");
        el.className = "command-map-marker";
        const marker = new maplibregl.Marker({
          element: el,
          anchor: "bottom",
          offset,
        })
          .setLngLat(item.coordinates)
          .addTo(map);
        markersRef.current.set(item.key, { marker, element: el });
      }
    }

    const nextElements: Record<string, HTMLDivElement> = {};
    for (const [key, entry] of markersRef.current.entries()) {
      nextElements[key] = entry.element;
    }
    setMarkerElements(nextElements);
  }, [
    mapRef,
    markersRef,
    provinces,
    districts,
    showDistrictMarkers,
    useDotMarkers,
    isMapReady,
  ]);

  useEffect(() => {
    for (const [key, entry] of markersRef.current.entries()) {
      const isHoveredMarker =
        (!showDistrictMarkers && key === `prov:${hoveredProvinceCode}`) ||
        (showDistrictMarkers &&
          key === `dist:${selectedProvinceCode}:${hoveredDistrictCode}`);
      const isSelectedMarker =
        (!showDistrictMarkers && key === `prov:${selectedProvinceCode}`) ||
        (showDistrictMarkers &&
          key === `dist:${selectedProvinceCode}:${selectedDistrictCode}`);
      entry.element.style.zIndex = isHoveredMarker
        ? "40"
        : isSelectedMarker
          ? "30"
          : "10";
    }
  }, [
    markersRef,
    showDistrictMarkers,
    selectedProvinceCode,
    hoveredProvinceCode,
    selectedDistrictCode,
    hoveredDistrictCode,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    const activePoints = showSiteMarkers ? sitePoints : [];
    const pointKey = (p: FieldSitePoint) => `site:${p.id}`;
    const activeIds = new Set(activePoints.map(pointKey));

    for (const [id, entry] of siteMarkersRef.current.entries()) {
      if (!activeIds.has(id)) {
        entry.marker.remove();
        siteMarkersRef.current.delete(id);
      }
    }

    for (const pt of activePoints) {
      const k = pointKey(pt);
      const existing = siteMarkersRef.current.get(k);
      if (existing) {
        existing.marker.setLngLat(pt.coordinates);
      } else {
        const el = document.createElement("div");
        el.className = "command-map-marker";
        const marker = new maplibregl.Marker({
          element: el,
          anchor: "bottom",
        })
          .setLngLat(pt.coordinates)
          .addTo(map);
        siteMarkersRef.current.set(k, { marker, element: el });
      }
    }

    const nextElements: Record<string, HTMLDivElement> = {};
    for (const [id, entry] of siteMarkersRef.current.entries()) {
      nextElements[id] = entry.element;
    }
    setSiteMarkerElements(nextElements);

    setSelectedSiteId((prev) =>
      prev !== null && activeIds.has(prev) ? prev : null,
    );
    setHoveredSiteId((prev) =>
      prev !== null && activeIds.has(prev) ? prev : null,
    );
  }, [
    mapRef,
    siteMarkersRef,
    sitePoints,
    showSiteMarkers,
    isMapReady,
    setSelectedSiteId,
    setHoveredSiteId,
  ]);

  useEffect(() => {
    for (const [id, entry] of siteMarkersRef.current.entries()) {
      entry.element.style.zIndex =
        id === hoveredSiteId ? "60" : id === selectedSiteId ? "50" : "20";
    }
  }, [siteMarkersRef, hoveredSiteId, selectedSiteId, siteMarkerElements]);

  return { markerElements, siteMarkerElements };
}
