import type { IndonesiaRegion } from "@/modules/programs/types";
import type { CameraPreset, RegionCameraPreset } from "./types";

export const OPENFREEMAP_LIBERTY_STYLE =
  "https://tiles.openfreemap.org/styles/liberty";

/** OpenFreeMap Fiord: crisp deep-navy tactical dark style with strong land/sea contrast */
export const OPENFREEMAP_DARK_STYLE =
  "https://tiles.openfreemap.org/styles/fiord";

/** Esri World Imagery hybrid satellite raster tiles */
export const ESRI_WORLD_IMAGERY_TILES =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

/** Dramatic orbital view on initial load before flying into Indonesia */
export const GLOBE_INITIAL_CAMERA: CameraPreset = {
  center: [52, 16],
  zoom: 1.55,
  pitch: 0,
  bearing: 0,
};

/** Orbital view centered on Asia-Pacific / Indonesia when user toggles Globe Mode */
export const GLOBE_OVERVIEW_CAMERA: CameraPreset = {
  center: [115, 4],
  zoom: 1.7,
  pitch: 0,
  bearing: 0,
};

/** National Indonesia framing from Sumatra to Papua with HUD clearance */
export const INDONESIA_FOCUS_CAMERA: CameraPreset = {
  center: [118.0, -2.5],
  zoom: 4.38,
  pitch: 22,
  bearing: 0,
};

export const REGION_CAMERA_PRESETS: Record<IndonesiaRegion, RegionCameraPreset> =
  {
    nasional: {
      id: "nasional",
      label: "National",
      ...INDONESIA_FOCUS_CAMERA,
    },
    sumatera: {
      id: "sumatera",
      label: "Sumatra",
      center: [101.8, -0.4],
      zoom: 5.8,
      pitch: 28,
      bearing: 0,
    },
    jawa: {
      id: "jawa",
      label: "Java",
      center: [110.2, -7.1],
      zoom: 6.7,
      pitch: 32,
      bearing: 0,
    },
    kalimantan: {
      id: "kalimantan",
      label: "Kalimantan",
      center: [115.4, -0.5],
      zoom: 5.9,
      pitch: 30,
      bearing: 0,
    },
    sulawesi: {
      id: "sulawesi",
      label: "Sulawesi",
      center: [121.0, -1.8],
      zoom: 6.1,
      pitch: 30,
      bearing: 0,
    },
    bali_nusra: {
      id: "bali_nusra",
      label: "Bali & Nusa Tenggara",
      center: [120.4, -9.1],
      zoom: 6.4,
      pitch: 28,
      bearing: 0,
    },
    maluku_papua: {
      id: "maluku_papua",
      label: "Maluku & Papua",
      center: [134.8, -4.6],
      zoom: 5.5,
      pitch: 28,
      bearing: 0,
    },
  };

export const REGION_LIST: RegionCameraPreset[] = Object.values(
  REGION_CAMERA_PRESETS,
);
