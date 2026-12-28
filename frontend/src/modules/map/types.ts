import type { IndonesiaRegion } from "@/modules/programs/types";

export interface CameraPreset {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface RegionCameraPreset extends CameraPreset {
  id: IndonesiaRegion;
  label: string;
}
