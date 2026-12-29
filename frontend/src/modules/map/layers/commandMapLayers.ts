import type * as maplibregl from "maplibre-gl";
import type { HeatmapRamp } from "@/modules/programs/data/category-meta";
import type { SpendingHeatmapGeoJson } from "@/modules/programs/hooks/usePrograms";
import type { FieldFlowArc } from "@/modules/programs/types";
import { ESRI_WORLD_IMAGERY_TILES, OPENFREEMAP_DARK_STYLE } from "../constants";
import { buildFieldFlowGeoJson } from "../utils/map-geometry";
import {
  BOUNDARY_WALL_3D_LAYER_ID,
  buildProvinceGlowColorExpression,
  buildShareCoreColorExpression,
  FIELD_ARC_3D_LAYER_ID,
  FIELD_FLOW_ORIGIN_CORE_LAYER_ID,
  FIELD_FLOW_ORIGIN_RING_LAYER_ID,
  FIELD_FLOW_ORIGIN_SOURCE_ID,
  HEAT_CORE_LAYER_ID,
  HEAT_CORE_SOURCE_ID,
  KABKOTA_BORDER_ID,
  KABKOTA_GLOW_FILL_ID,
  KABKOTA_GLOW_SOURCE_ID,
  KABKOTA_HOVER_FILL_ID,
  KABKOTA_HOVER_HALO_ID,
  KABKOTA_HOVER_RIM_ID,
  PROVINCE_GEOJSON_URL,
  PROVINCE_GLOW_FILL_ID,
  PROVINCE_GLOW_HALO_ID,
  PROVINCE_GLOW_RIM_ID,
  PROVINCE_GLOW_SOURCE_ID,
  PROVINCE_HOVER_FILL_ID,
  PROVINCE_HOVER_HALO_ID,
  PROVINCE_HOVER_RIM_ID,
  SATELLITE_LAYER_ID,
  SATELLITE_SOURCE_ID,
} from "../utils/map-styles";
import { BoundaryWall3dLayer } from "./boundaryWall3dLayer";
import { FieldArc3dLayer } from "./fieldArc3dLayer";

export function syncSatelliteLayerVisibility(
  map: maplibregl.Map,
  isSatelliteMode: boolean,
) {
  if (map.getLayer(SATELLITE_LAYER_ID)) {
    map.setLayoutProperty(
      SATELLITE_LAYER_ID,
      "visibility",
      isSatelliteMode ? "visible" : "none",
    );
  }
  for (const layer of map.getStyle()?.layers ?? []) {
    if (
      layer.id === PROVINCE_GLOW_FILL_ID ||
      layer.id === PROVINCE_HOVER_FILL_ID ||
      layer.id === KABKOTA_GLOW_FILL_ID ||
      layer.id === KABKOTA_HOVER_FILL_ID
    ) {
      continue;
    }
    if (layer.type === "fill-extrusion" || layer.type === "fill") {
      map.setLayoutProperty(
        layer.id,
        "visibility",
        isSatelliteMode ? "none" : "visible",
      );
    }
  }
}

export function setupCommandMapLayers(params: {
  map: maplibregl.Map;
  currentStyle: string;
  isSatelliteMode: boolean;
  heatmapGeoJson: SpendingHeatmapGeoJson;
  heatmapRamp: HeatmapRamp;
  fieldFlows: FieldFlowArc[];
  fieldArc3dLayerRef: { current: FieldArc3dLayer | null };
  boundaryWall3dLayerRef: { current: BoundaryWall3dLayer | null };
}) {
  const {
    map,
    currentStyle,
    isSatelliteMode,
    heatmapGeoJson,
    heatmapRamp,
    fieldFlows,
    fieldArc3dLayerRef,
    boundaryWall3dLayerRef,
  } = params;

  map.setProjection({ type: "globe" });

  const isDarkStyle = currentStyle === OPENFREEMAP_DARK_STYLE;

  map.setSky(
    isDarkStyle
      ? {
          "sky-color": "#091526",
          "horizon-color": "#1d3b61",
          "fog-color": "#0d1f36",
          "sky-horizon-blend": 0.45,
          "horizon-fog-blend": 0.4,
          "fog-ground-blend": 0.06,
          "atmosphere-blend": 0.65,
        }
      : {
          "sky-color": "#88c6fa",
          "horizon-color": "#e0f0ff",
          "fog-color": "#eef6ff",
          "sky-horizon-blend": 0.5,
          "horizon-fog-blend": 0.5,
          "fog-ground-blend": 0.04,
          "atmosphere-blend": 0.6,
        },
  );

  if (isDarkStyle) {
    if (map.getLayer("background")) {
      map.setPaintProperty("background", "background-color", "#26384d");
    }
    if (map.getLayer("water")) {
      map.setPaintProperty("water", "fill-color", "#0d1e33");
    }
    if (map.getLayer("boundary_country_outline")) {
      map.setPaintProperty(
        "boundary_country_outline",
        "line-color",
        "#4c6f96",
      );
    }
  }

  const firstSymbolLayerId = map
    .getStyle()
    ?.layers?.find((layer) => layer.type === "symbol")?.id;

  if (!map.getSource(SATELLITE_SOURCE_ID)) {
    map.addSource(SATELLITE_SOURCE_ID, {
      type: "raster",
      tiles: [ESRI_WORLD_IMAGERY_TILES],
      tileSize: 256,
      maxzoom: 18,
      attribution:
        "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics",
    });
  }
  if (!map.getLayer(SATELLITE_LAYER_ID)) {
    map.addLayer(
      {
        id: SATELLITE_LAYER_ID,
        type: "raster",
        source: SATELLITE_SOURCE_ID,
        layout: {
          visibility: isSatelliteMode ? "visible" : "none",
        },
        paint: {
          "raster-opacity": 1,
          "raster-fade-duration": 200,
        },
      },
      firstSymbolLayerId,
    );
  }

  syncSatelliteLayerVisibility(map, isSatelliteMode);

  const activeGlow = heatmapGeoJson.features.length > 0;
  const colorExpr = buildProvinceGlowColorExpression(
    heatmapGeoJson,
    heatmapRamp,
  );

  if (!map.getSource(PROVINCE_GLOW_SOURCE_ID)) {
    map.addSource(PROVINCE_GLOW_SOURCE_ID, {
      type: "geojson",
      data: PROVINCE_GEOJSON_URL,
      tolerance: 0.5,
    });
  }

  if (!map.getLayer(PROVINCE_GLOW_FILL_ID)) {
    map.addLayer(
      {
        id: PROVINCE_GLOW_FILL_ID,
        type: "fill",
        source: PROVINCE_GLOW_SOURCE_ID,
        paint: {
          "fill-color": colorExpr,
          "fill-opacity": activeGlow ? (isDarkStyle ? 0.34 : 0.28) : 0,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(PROVINCE_GLOW_HALO_ID)) {
    map.addLayer(
      {
        id: PROVINCE_GLOW_HALO_ID,
        type: "line",
        source: PROVINCE_GLOW_SOURCE_ID,
        layout: {
          "line-join": "bevel",
          "line-cap": "round",
        },
        paint: {
          "line-color": colorExpr,
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            4,
            5,
            6,
            8,
            8,
          ],
          "line-blur": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            4,
            5,
            6,
            8,
            8,
          ],
          "line-opacity": activeGlow ? (isDarkStyle ? 0.28 : 0.22) : 0,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(PROVINCE_GLOW_RIM_ID)) {
    map.addLayer(
      {
        id: PROVINCE_GLOW_RIM_ID,
        type: "line",
        source: PROVINCE_GLOW_SOURCE_ID,
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": isDarkStyle
            ? "rgba(226, 232, 240, 0.28)"
            : "rgba(255, 255, 255, 0.55)",
          "line-width": 0.9,
          "line-blur": 0.6,
          "line-opacity": activeGlow ? 0.85 : 0,
        },
      },
      firstSymbolLayerId,
    );
  }

  const hoverFilter: maplibregl.FilterSpecification = [
    "==",
    ["get", "dipaCode"],
    "",
  ];
  const hoverHaloColor = heatmapRamp[1];
  const hoverRimColor = isDarkStyle ? heatmapRamp[1] : heatmapRamp[2];

  if (!map.getLayer(PROVINCE_HOVER_FILL_ID)) {
    map.addLayer(
      {
        id: PROVINCE_HOVER_FILL_ID,
        type: "fill",
        source: PROVINCE_GLOW_SOURCE_ID,
        filter: hoverFilter,
        paint: {
          "fill-color": hoverHaloColor,
          "fill-opacity": isDarkStyle ? 0.16 : 0.12,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(PROVINCE_HOVER_HALO_ID)) {
    map.addLayer(
      {
        id: PROVINCE_HOVER_HALO_ID,
        type: "line",
        source: PROVINCE_GLOW_SOURCE_ID,
        filter: hoverFilter,
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": hoverHaloColor,
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            8,
            5,
            12,
            8,
            16,
          ],
          "line-blur": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            6,
            5,
            9,
            8,
            12,
          ],
          "line-opacity": isDarkStyle ? 0.72 : 0.55,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(PROVINCE_HOVER_RIM_ID)) {
    map.addLayer(
      {
        id: PROVINCE_HOVER_RIM_ID,
        type: "line",
        source: PROVINCE_GLOW_SOURCE_ID,
        filter: hoverFilter,
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": hoverRimColor,
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            1.6,
            5,
            2.2,
            8,
            2.8,
          ],
          "line-opacity": 0.95,
        },
      },
      firstSymbolLayerId,
    );
  }

  const kabEmpty = {
    type: "FeatureCollection" as const,
    features: [],
  };
  const kabHoverFilter: maplibregl.FilterSpecification = [
    "==",
    ["get", "normName"],
    "",
  ];

  if (!map.getSource(KABKOTA_GLOW_SOURCE_ID)) {
    map.addSource(KABKOTA_GLOW_SOURCE_ID, {
      type: "geojson",
      data: kabEmpty,
    });
  }

  if (!map.getLayer(KABKOTA_GLOW_FILL_ID)) {
    map.addLayer(
      {
        id: KABKOTA_GLOW_FILL_ID,
        type: "fill",
        source: KABKOTA_GLOW_SOURCE_ID,
        paint: {
          "fill-color": "rgba(0,0,0,0.001)",
          "fill-opacity": 1,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(KABKOTA_BORDER_ID)) {
    map.addLayer(
      {
        id: KABKOTA_BORDER_ID,
        type: "line",
        source: KABKOTA_GLOW_SOURCE_ID,
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": isDarkStyle
            ? "rgba(226, 232, 240, 0.14)"
            : "rgba(15, 23, 42, 0.09)",
          "line-width": 0.7,
          "line-opacity": 0.8,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(KABKOTA_HOVER_FILL_ID)) {
    map.addLayer(
      {
        id: KABKOTA_HOVER_FILL_ID,
        type: "fill",
        source: KABKOTA_GLOW_SOURCE_ID,
        filter: kabHoverFilter,
        paint: {
          "fill-color": hoverHaloColor,
          "fill-opacity": isDarkStyle ? 0.18 : 0.14,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(KABKOTA_HOVER_HALO_ID)) {
    map.addLayer(
      {
        id: KABKOTA_HOVER_HALO_ID,
        type: "line",
        source: KABKOTA_GLOW_SOURCE_ID,
        filter: kabHoverFilter,
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": hoverHaloColor,
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            8,
            8,
            12,
            11,
            16,
          ],
          "line-blur": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            6,
            8,
            9,
            11,
            12,
          ],
          "line-opacity": isDarkStyle ? 0.78 : 0.6,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getLayer(KABKOTA_HOVER_RIM_ID)) {
    map.addLayer(
      {
        id: KABKOTA_HOVER_RIM_ID,
        type: "line",
        source: KABKOTA_GLOW_SOURCE_ID,
        filter: kabHoverFilter,
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": hoverRimColor,
          "line-width": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            1.6,
            8,
            2.2,
            11,
            2.8,
          ],
          "line-opacity": 0.96,
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!map.getSource(HEAT_CORE_SOURCE_ID)) {
    map.addSource(HEAT_CORE_SOURCE_ID, {
      type: "geojson",
      data: heatmapGeoJson,
    });
  }

  if (!map.getLayer(HEAT_CORE_LAYER_ID)) {
    map.addLayer(
      {
        id: HEAT_CORE_LAYER_ID,
        type: "circle",
        source: HEAT_CORE_SOURCE_ID,
        paint: {
          "circle-color": buildShareCoreColorExpression(heatmapRamp),
          "circle-blur": 1.0,
          "circle-opacity": [
            "interpolate",
            ["linear"],
            ["get", "shareScore"],
            0.05,
            0.22,
            0.5,
            isDarkStyle ? 0.5 : 0.42,
            1.0,
            isDarkStyle ? 0.78 : 0.68,
          ],
          "circle-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            2,
            ["*", ["get", "radiusScale"], 20],
            4.5,
            ["*", ["get", "radiusScale"], 52],
            7,
            ["*", ["get", "radiusScale"], 92],
            10,
            ["*", ["get", "radiusScale"], 140],
          ],
        },
      },
      firstSymbolLayerId,
    );
  }

  const initialFlowData = buildFieldFlowGeoJson(fieldFlows);
  if (!fieldArc3dLayerRef.current) {
    fieldArc3dLayerRef.current = new FieldArc3dLayer(FIELD_ARC_3D_LAYER_ID);
  }
  fieldArc3dLayerRef.current.updateData(fieldFlows, heatmapRamp);
  if (!map.getLayer(FIELD_ARC_3D_LAYER_ID)) {
    map.addLayer(fieldArc3dLayerRef.current, firstSymbolLayerId);
  }

  if (!map.getSource(FIELD_FLOW_ORIGIN_SOURCE_ID)) {
    map.addSource(FIELD_FLOW_ORIGIN_SOURCE_ID, {
      type: "geojson",
      data: initialFlowData.originCollection,
    });
  }
  if (!map.getLayer(FIELD_FLOW_ORIGIN_RING_LAYER_ID)) {
    map.addLayer(
      {
        id: FIELD_FLOW_ORIGIN_RING_LAYER_ID,
        type: "circle",
        source: FIELD_FLOW_ORIGIN_SOURCE_ID,
        paint: {
          "circle-radius": 15,
          "circle-color": heatmapRamp[2],
          "circle-opacity": 0.2,
          "circle-stroke-width": 2,
          "circle-stroke-color": heatmapRamp[3],
        },
      },
      firstSymbolLayerId,
    );
  }
  if (!map.getLayer(FIELD_FLOW_ORIGIN_CORE_LAYER_ID)) {
    map.addLayer(
      {
        id: FIELD_FLOW_ORIGIN_CORE_LAYER_ID,
        type: "circle",
        source: FIELD_FLOW_ORIGIN_SOURCE_ID,
        paint: {
          "circle-radius": 5.5,
          "circle-color": heatmapRamp[3],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff",
        },
      },
      firstSymbolLayerId,
    );
  }

  if (!boundaryWall3dLayerRef.current) {
    boundaryWall3dLayerRef.current = new BoundaryWall3dLayer(
      BOUNDARY_WALL_3D_LAYER_ID,
    );
  }
  if (!map.getLayer(BOUNDARY_WALL_3D_LAYER_ID)) {
    map.addLayer(boundaryWall3dLayerRef.current, firstSymbolLayerId);
  } else if (firstSymbolLayerId) {
    map.moveLayer(BOUNDARY_WALL_3D_LAYER_ID, firstSymbolLayerId);
  }
}

export function updateCommandMapLayerPaint(params: {
  map: maplibregl.Map;
  currentStyle: string;
  heatmapGeoJson: SpendingHeatmapGeoJson;
  heatmapRamp: HeatmapRamp;
  fieldFlows: FieldFlowArc[];
  fieldArc3dLayer: FieldArc3dLayer | null;
}) {
  const {
    map,
    currentStyle,
    heatmapGeoJson,
    heatmapRamp,
    fieldFlows,
    fieldArc3dLayer,
  } = params;

  const isDarkStyle = currentStyle === OPENFREEMAP_DARK_STYLE;
  const activeGlow = heatmapGeoJson.features.length > 0;
  const colorExpr = buildProvinceGlowColorExpression(
    heatmapGeoJson,
    heatmapRamp,
  );

  if (map.getLayer(PROVINCE_GLOW_FILL_ID)) {
    map.setPaintProperty(PROVINCE_GLOW_FILL_ID, "fill-color", colorExpr);
    map.setPaintProperty(
      PROVINCE_GLOW_FILL_ID,
      "fill-opacity",
      activeGlow ? (isDarkStyle ? 0.34 : 0.28) : 0,
    );
  }

  if (map.getLayer(PROVINCE_GLOW_HALO_ID)) {
    map.setPaintProperty(PROVINCE_GLOW_HALO_ID, "line-color", colorExpr);
    map.setPaintProperty(
      PROVINCE_GLOW_HALO_ID,
      "line-opacity",
      activeGlow ? (isDarkStyle ? 0.28 : 0.22) : 0,
    );
  }

  if (map.getLayer(PROVINCE_GLOW_RIM_ID)) {
    map.setPaintProperty(
      PROVINCE_GLOW_RIM_ID,
      "line-color",
      isDarkStyle
        ? "rgba(226, 232, 240, 0.28)"
        : "rgba(255, 255, 255, 0.55)",
    );
    map.setPaintProperty(
      PROVINCE_GLOW_RIM_ID,
      "line-opacity",
      activeGlow ? 0.85 : 0,
    );
  }

  if (map.getLayer(HEAT_CORE_LAYER_ID)) {
    map.setPaintProperty(
      HEAT_CORE_LAYER_ID,
      "circle-color",
      buildShareCoreColorExpression(heatmapRamp),
    );
  }

  if (map.getLayer(FIELD_FLOW_ORIGIN_RING_LAYER_ID)) {
    map.setPaintProperty(
      FIELD_FLOW_ORIGIN_RING_LAYER_ID,
      "circle-color",
      heatmapRamp[2],
    );
    map.setPaintProperty(
      FIELD_FLOW_ORIGIN_RING_LAYER_ID,
      "circle-stroke-color",
      heatmapRamp[3],
    );
  }
  if (map.getLayer(FIELD_FLOW_ORIGIN_CORE_LAYER_ID)) {
    map.setPaintProperty(
      FIELD_FLOW_ORIGIN_CORE_LAYER_ID,
      "circle-color",
      heatmapRamp[3],
    );
  }

  const coreSource = map.getSource(HEAT_CORE_SOURCE_ID) as
    | maplibregl.GeoJSONSource
    | undefined;
  if (coreSource) {
    coreSource.setData(heatmapGeoJson);
  }

  fieldArc3dLayer?.updateData(fieldFlows, heatmapRamp);

  const flowData = buildFieldFlowGeoJson(fieldFlows);
  const originSource = map.getSource(FIELD_FLOW_ORIGIN_SOURCE_ID) as
    | maplibregl.GeoJSONSource
    | undefined;
  if (originSource) {
    originSource.setData(flowData.originCollection);
  }
}

export function updateHoveredProvinceHighlight(
  map: maplibregl.Map,
  dipaCode: string | null,
  heatmapRamp: HeatmapRamp,
  currentStyle: string,
) {
  const isDarkStyle = currentStyle === OPENFREEMAP_DARK_STYLE;
  const filter: maplibregl.FilterSpecification = [
    "==",
    ["get", "dipaCode"],
    dipaCode ?? "",
  ];
  const haloColor = isDarkStyle ? heatmapRamp[0] : heatmapRamp[2];
  const rimColor = isDarkStyle ? "#ffffff" : heatmapRamp[4];

  if (map.getLayer(PROVINCE_HOVER_FILL_ID)) {
    map.setFilter(PROVINCE_HOVER_FILL_ID, filter);
    map.setPaintProperty(PROVINCE_HOVER_FILL_ID, "fill-color", "#ffffff");
    map.setPaintProperty(
      PROVINCE_HOVER_FILL_ID,
      "fill-opacity",
      isDarkStyle ? 0.13 : 0.2,
    );
  }
  if (map.getLayer(PROVINCE_HOVER_HALO_ID)) {
    map.setFilter(PROVINCE_HOVER_HALO_ID, filter);
    map.setPaintProperty(PROVINCE_HOVER_HALO_ID, "line-color", haloColor);
    map.setPaintProperty(
      PROVINCE_HOVER_HALO_ID,
      "line-opacity",
      isDarkStyle ? 0.55 : 0.45,
    );
  }
  if (map.getLayer(PROVINCE_HOVER_RIM_ID)) {
    map.setFilter(PROVINCE_HOVER_RIM_ID, filter);
    map.setPaintProperty(PROVINCE_HOVER_RIM_ID, "line-color", rimColor);
    map.setPaintProperty(
      PROVINCE_HOVER_RIM_ID,
      "line-opacity",
      isDarkStyle ? 0.82 : 0.85,
    );
    map.setPaintProperty(
      PROVINCE_HOVER_RIM_ID,
      "line-blur",
      isDarkStyle ? 0.4 : 0.25,
    );
  }
}

export function updateKabkotaGeoJsonSource(
  map: maplibregl.Map,
  data: Parameters<maplibregl.GeoJSONSource["setData"]>[0],
) {
  const source = map.getSource(KABKOTA_GLOW_SOURCE_ID) as
    | maplibregl.GeoJSONSource
    | undefined;
  if (source) {
    source.setData(data);
  }
}

export function updateHoveredKabkotaHighlight(
  map: maplibregl.Map,
  normName: string | null,
  heatmapRamp: HeatmapRamp,
  currentStyle: string,
) {
  const isDarkStyle = currentStyle === OPENFREEMAP_DARK_STYLE;
  const filter: maplibregl.FilterSpecification = [
    "==",
    ["get", "normName"],
    normName ?? "",
  ];
  const haloColor = isDarkStyle ? heatmapRamp[0] : heatmapRamp[2];
  const rimColor = isDarkStyle ? "#ffffff" : heatmapRamp[4];

  if (map.getLayer(KABKOTA_HOVER_FILL_ID)) {
    map.setFilter(KABKOTA_HOVER_FILL_ID, filter);
    map.setPaintProperty(KABKOTA_HOVER_FILL_ID, "fill-color", "#ffffff");
    map.setPaintProperty(
      KABKOTA_HOVER_FILL_ID,
      "fill-opacity",
      isDarkStyle ? 0.16 : 0.24,
    );
  }
  if (map.getLayer(KABKOTA_HOVER_HALO_ID)) {
    map.setFilter(KABKOTA_HOVER_HALO_ID, filter);
    map.setPaintProperty(KABKOTA_HOVER_HALO_ID, "line-color", haloColor);
    map.setPaintProperty(
      KABKOTA_HOVER_HALO_ID,
      "line-opacity",
      isDarkStyle ? 0.62 : 0.5,
    );
  }
  if (map.getLayer(KABKOTA_HOVER_RIM_ID)) {
    map.setFilter(KABKOTA_HOVER_RIM_ID, filter);
    map.setPaintProperty(KABKOTA_HOVER_RIM_ID, "line-color", rimColor);
    map.setPaintProperty(
      KABKOTA_HOVER_RIM_ID,
      "line-opacity",
      isDarkStyle ? 0.88 : 0.88,
    );
    map.setPaintProperty(
      KABKOTA_HOVER_RIM_ID,
      "line-blur",
      isDarkStyle ? 0.35 : 0.25,
    );
  }
}
