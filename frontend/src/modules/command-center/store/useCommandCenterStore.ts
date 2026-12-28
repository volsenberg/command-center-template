import { create } from "zustand";
import type {
  IndonesiaRegion,
  ProgramCategory,
  ProgramStatus,
} from "@/modules/programs/types";

function isCompactTabletViewport(): boolean {
  return typeof window !== "undefined" && window.innerWidth < 1180;
}

export type CameraCommandType =
  | "globe"
  | "indonesia"
  | "region"
  | "program"
  | "province"
  | "district"
  | "zoom_in"
  | "zoom_out"
  | "toggle_pitch";

export interface CameraCommand {
  type: CameraCommandType;
  region?: IndonesiaRegion;
  coordinates?: [number, number];
  nonce: number;
}

export type SidebarMode = "program" | "agency";
export type MapViewMode = "office" | "field";

interface CommandCenterState {
  sidebarMode: SidebarMode;
  mapViewMode: MapViewMode;
  selectedProgramId: string | null;
  selectedAgencyCode: string | null;
  selectedProvinceCode: string | null;
  selectedDistrictCode: string | null;
  selectedSourceProvinceCode: string | null;
  hoveredProgramId: string | null;
  hoveredAgencyCode: string | null;
  hoveredProvinceCode: string | null;
  hoveredDistrictCode: string | null;
  searchQuery: string;
  selectedCategory: ProgramCategory | "all";
  selectedStatus: ProgramStatus | "all";
  activeRegion: IndonesiaRegion;
  isSidebarOpen: boolean;
  isDetailPanelHidden: boolean;
  isDetailPanelExpanded: boolean;
  isGlobeMode: boolean;
  is3DPitch: boolean;
  isSatelliteMode: boolean;
  programFromProvince: boolean;
  agencyFromProgram: boolean;
  cameraCommand: CameraCommand | null;

  setSidebarMode: (mode: SidebarMode) => void;
  setMapViewMode: (mode: MapViewMode) => void;
  selectProgram: (
    id: string | null,
    coordinates?: [number, number],
    options?: { preserveProvince?: boolean; preserveAgency?: boolean },
  ) => void;
  selectAgency: (
    agencyCode: string | null,
    coordinates?: [number, number],
    options?: { preserveProvince?: boolean; preserveProgram?: boolean },
  ) => void;
  selectProvince: (
    code: string | null,
    coordinates?: [number, number],
  ) => void;
  selectDistrict: (
    code: string | null,
    coordinates?: [number, number],
  ) => void;
  selectProvinceAndDistrict: (
    provinceCode: string,
    districtCode: string,
    coordinates: [number, number],
  ) => void;
  selectSourceProvince: (code: string | null) => void;
  clearDistrictSelection: (provinceCoordinates?: [number, number]) => void;
  clearProvinceSelection: () => void;
  clearSelection: () => void;
  setHoveredProgram: (id: string | null) => void;
  setHoveredAgency: (agencyCode: string | null) => void;
  setHoveredProvince: (code: string | null) => void;
  setHoveredDistrict: (code: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSelectedCategory: (category: ProgramCategory | "all") => void;
  setSelectedStatus: (status: ProgramStatus | "all") => void;
  setActiveRegion: (region: IndonesiaRegion) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setDetailPanelHidden: (hidden: boolean) => void;
  toggleDetailPanelHidden: () => void;
  setDetailPanelExpanded: (expanded: boolean) => void;
  toggleDetailPanelExpanded: () => void;
  setIsGlobeMode: (isGlobe: boolean) => void;
  setIs3DPitch: (is3D: boolean) => void;
  toggleSatelliteMode: () => void;
  dispatchCamera: (
    type: CameraCommandType,
    payload?: { region?: IndonesiaRegion; coordinates?: [number, number] },
  ) => void;
  resetFilters: () => void;
}

export const useCommandCenterStore = create<CommandCenterState>((set) => ({
  sidebarMode: "program",
  mapViewMode: "office",
  selectedProgramId: null,
  selectedAgencyCode: null,
  selectedProvinceCode: null,
  selectedDistrictCode: null,
  selectedSourceProvinceCode: null,
  hoveredProgramId: null,
  hoveredAgencyCode: null,
  hoveredProvinceCode: null,
  hoveredDistrictCode: null,
  searchQuery: "",
  selectedCategory: "all",
  selectedStatus: "all",
  activeRegion: "nasional",
  isSidebarOpen: false,
  isDetailPanelHidden: false,
  isDetailPanelExpanded: false,
  isGlobeMode: true,
  is3DPitch: true,
  isSatelliteMode: false,
  programFromProvince: false,
  agencyFromProgram: false,
  cameraCommand: null,

  setSidebarMode: (sidebarMode) => set({ sidebarMode }),
  setMapViewMode: (mapViewMode) =>
    set((state) => ({
      mapViewMode,
      sidebarMode: mapViewMode === "field" ? "program" : state.sidebarMode,
      selectedAgencyCode: mapViewMode === "field" ? null : state.selectedAgencyCode,
      hoveredAgencyCode: mapViewMode === "field" ? null : state.hoveredAgencyCode,
      selectedSourceProvinceCode: null,
    })),

  selectProgram: (id, coordinates, options) =>
    set((state) => {
      const keepProvince = Boolean(options?.preserveProvince && id);
      const keepAgency = Boolean(options?.preserveAgency && id) || !id;
      const shouldCollapseSidebar = Boolean(id) && isCompactTabletViewport();
      return {
        selectedProgramId: id,
        selectedAgencyCode: keepAgency ? state.selectedAgencyCode : null,
        hoveredAgencyCode: keepAgency ? state.hoveredAgencyCode : null,
        selectedProvinceCode:
          id && !keepProvince ? null : state.selectedProvinceCode,
        selectedDistrictCode:
          id && !keepProvince ? null : state.selectedDistrictCode,
        hoveredProvinceCode: id ? null : state.hoveredProvinceCode,
        hoveredDistrictCode: id ? null : state.hoveredDistrictCode,
        programFromProvince: keepProvince,
        agencyFromProgram: false,
        isSidebarOpen: shouldCollapseSidebar ? false : state.isSidebarOpen,
        isDetailPanelHidden: id ? false : state.isDetailPanelHidden,
        isGlobeMode: id ? false : state.isGlobeMode,
        cameraCommand:
          id && !keepProvince
            ? coordinates
              ? { type: "program", coordinates, nonce: Date.now() }
              : state.activeRegion !== "nasional"
                ? { type: "region", region: state.activeRegion, nonce: Date.now() }
                : { type: "indonesia", nonce: Date.now() }
            : !id && !state.selectedProvinceCode
              ? coordinates
                ? { type: "program", coordinates, nonce: Date.now() }
                : state.activeRegion !== "nasional"
                  ? { type: "region", region: state.activeRegion, nonce: Date.now() }
                  : { type: "indonesia", nonce: Date.now() }
              : state.cameraCommand,
      };
    }),

  selectAgency: (agencyCode, coordinates, options) =>
    set((state) => {
      const keepProvince = Boolean(options?.preserveProvince && agencyCode);
      const keepProgram = Boolean(options?.preserveProgram && agencyCode) || !agencyCode;
      const shouldCollapseSidebar = Boolean(agencyCode) && isCompactTabletViewport();
      return {
        selectedAgencyCode: agencyCode,
        selectedProgramId: keepProgram ? state.selectedProgramId : null,
        hoveredProgramId: keepProgram ? state.hoveredProgramId : null,
        selectedProvinceCode:
          agencyCode && !keepProvince ? null : state.selectedProvinceCode,
        selectedDistrictCode:
          agencyCode && !keepProvince ? null : state.selectedDistrictCode,
        hoveredProvinceCode: agencyCode ? null : state.hoveredProvinceCode,
        hoveredDistrictCode: agencyCode ? null : state.hoveredDistrictCode,
        programFromProvince: keepProvince,
        agencyFromProgram: Boolean(options?.preserveProgram && agencyCode),
        isSidebarOpen: shouldCollapseSidebar ? false : state.isSidebarOpen,
        isDetailPanelHidden: agencyCode ? false : state.isDetailPanelHidden,
        isGlobeMode: agencyCode ? false : state.isGlobeMode,
        cameraCommand:
          agencyCode && !keepProvince
            ? coordinates
              ? { type: "program", coordinates, nonce: Date.now() }
              : state.activeRegion !== "nasional"
                ? { type: "region", region: state.activeRegion, nonce: Date.now() }
                : { type: "indonesia", nonce: Date.now() }
            : !agencyCode && !state.selectedProvinceCode
              ? coordinates
                ? { type: "program", coordinates, nonce: Date.now() }
                : state.activeRegion !== "nasional"
                  ? { type: "region", region: state.activeRegion, nonce: Date.now() }
                  : { type: "indonesia", nonce: Date.now() }
              : state.cameraCommand,
      };
    }),

  selectProvince: (code, coordinates) =>
    set((state) => ({
      selectedProvinceCode: code,
      selectedDistrictCode: null,
      selectedSourceProvinceCode: null,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      programFromProvince: false,
      isSidebarOpen:
        code && isCompactTabletViewport() ? false : state.isSidebarOpen,
      isDetailPanelHidden: code ? false : state.isDetailPanelHidden,
      isGlobeMode: code ? false : state.isGlobeMode,
      cameraCommand:
        code && coordinates
          ? { type: "province", coordinates, nonce: Date.now() }
          : state.cameraCommand,
    })),

  selectDistrict: (code, coordinates) =>
    set((state) => ({
      selectedDistrictCode: code,
      selectedSourceProvinceCode: null,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      isSidebarOpen:
        code && isCompactTabletViewport() ? false : state.isSidebarOpen,
      isDetailPanelHidden: code ? false : state.isDetailPanelHidden,
      isGlobeMode: code ? false : state.isGlobeMode,
      cameraCommand:
        code && coordinates
          ? { type: "district", coordinates, nonce: Date.now() }
          : state.cameraCommand,
    })),

  selectProvinceAndDistrict: (provinceCode, districtCode, coordinates) =>
    set((state) => ({
      activeRegion: "nasional",
      selectedProvinceCode: provinceCode,
      selectedDistrictCode: districtCode,
      selectedSourceProvinceCode: null,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      programFromProvince: false,
      isSidebarOpen: isCompactTabletViewport() ? false : state.isSidebarOpen,
      isDetailPanelHidden: false,
      isGlobeMode: false,
      cameraCommand: { type: "district", coordinates, nonce: Date.now() },
    })),

  selectSourceProvince: (code) =>
    set((state) => ({
      selectedSourceProvinceCode:
        code && state.selectedSourceProvinceCode === code ? null : code,
    })),

  clearDistrictSelection: (provinceCoordinates) =>
    set((state) => ({
      selectedDistrictCode: null,
      selectedSourceProvinceCode: null,
      hoveredDistrictCode: null,
      isDetailPanelHidden: false,
      cameraCommand: provinceCoordinates
        ? { type: "province", coordinates: provinceCoordinates, nonce: Date.now() }
        : state.cameraCommand,
    })),

  clearProvinceSelection: () =>
    set((state) => ({
      selectedProvinceCode: null,
      selectedDistrictCode: null,
      selectedSourceProvinceCode: null,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      programFromProvince: false,
      agencyFromProgram: false,
      isDetailPanelHidden: false,
      isDetailPanelExpanded: false,
      cameraCommand:
        state.activeRegion !== "nasional"
          ? { type: "region", region: state.activeRegion, nonce: Date.now() }
          : { type: "indonesia", nonce: Date.now() },
    })),

  clearSelection: () =>
    set((state) => ({
      selectedProgramId: null,
      selectedAgencyCode: null,
      selectedProvinceCode: null,
      selectedDistrictCode: null,
      selectedSourceProvinceCode: null,
      hoveredProgramId: null,
      hoveredAgencyCode: null,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      programFromProvince: false,
      agencyFromProgram: false,
      isDetailPanelHidden: false,
      isDetailPanelExpanded: false,
      cameraCommand:
        state.activeRegion !== "nasional"
          ? { type: "region", region: state.activeRegion, nonce: Date.now() }
          : { type: "indonesia", nonce: Date.now() },
    })),

  setHoveredProgram: (hoveredProgramId) => set({ hoveredProgramId }),
  setHoveredAgency: (hoveredAgencyCode) => set({ hoveredAgencyCode }),
  setHoveredProvince: (hoveredProvinceCode) => set({ hoveredProvinceCode }),
  setHoveredDistrict: (hoveredDistrictCode) => set({ hoveredDistrictCode }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSelectedCategory: (selectedCategory) =>
    set({
      selectedCategory,
      selectedProgramId: null,
      selectedAgencyCode: null,
      selectedProvinceCode: null,
      selectedDistrictCode: null,
      selectedSourceProvinceCode: null,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      programFromProvince: false,
      agencyFromProgram: false,
      isDetailPanelExpanded: false,
    }),
  setSelectedStatus: (selectedStatus) => set({ selectedStatus }),

  setActiveRegion: (region) =>
    set({
      activeRegion: region,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      isGlobeMode: false,
      cameraCommand: {
        type: region === "nasional" ? "indonesia" : "region",
        region,
        nonce: Date.now(),
      },
    }),

  toggleSidebar: () =>
    set((s) => {
      const nextOpen = !s.isSidebarOpen;
      const shouldHideDetail =
        nextOpen &&
        isCompactTabletViewport() &&
        Boolean(s.selectedProgramId || s.selectedAgencyCode || s.selectedProvinceCode);
      return {
        isSidebarOpen: nextOpen,
        isDetailPanelHidden: shouldHideDetail ? true : s.isDetailPanelHidden,
      };
    }),
  setSidebarOpen: (isSidebarOpen) =>
    set((s) => ({
      isSidebarOpen,
      isDetailPanelHidden:
        isSidebarOpen &&
        isCompactTabletViewport() &&
        Boolean(s.selectedProgramId || s.selectedAgencyCode || s.selectedProvinceCode)
          ? true
          : s.isDetailPanelHidden,
    })),
  setDetailPanelHidden: (isDetailPanelHidden) =>
    set((s) => ({
      isDetailPanelHidden,
      isDetailPanelExpanded: isDetailPanelHidden ? false : s.isDetailPanelExpanded,
      isSidebarOpen:
        !isDetailPanelHidden && isCompactTabletViewport()
          ? false
          : s.isSidebarOpen,
    })),
  toggleDetailPanelHidden: () =>
    set((s) => {
      const nextHidden = !s.isDetailPanelHidden;
      return {
        isDetailPanelHidden: nextHidden,
        isDetailPanelExpanded: nextHidden ? false : s.isDetailPanelExpanded,
        isSidebarOpen:
          !nextHidden && isCompactTabletViewport() ? false : s.isSidebarOpen,
      };
    }),
  setDetailPanelExpanded: (isDetailPanelExpanded) =>
    set((s) => ({
      isDetailPanelExpanded,
      isDetailPanelHidden: isDetailPanelExpanded ? false : s.isDetailPanelHidden,
    })),
  toggleDetailPanelExpanded: () =>
    set((s) => {
      const nextExpanded = !s.isDetailPanelExpanded;
      return {
        isDetailPanelExpanded: nextExpanded,
        isDetailPanelHidden: nextExpanded ? false : s.isDetailPanelHidden,
      };
    }),
  setIsGlobeMode: (isGlobeMode) => set({ isGlobeMode }),
  setIs3DPitch: (is3DPitch) => set({ is3DPitch }),
  toggleSatelliteMode: () =>
    set((state) => ({ isSatelliteMode: !state.isSatelliteMode })),

  dispatchCamera: (type, payload) =>
    set((state) => ({
      isGlobeMode:
        type === "globe"
          ? true
          : type === "indonesia" ||
              type === "region" ||
              type === "program" ||
              type === "province" ||
              type === "district"
            ? false
            : state.isGlobeMode,
      is3DPitch: type === "toggle_pitch" ? !state.is3DPitch : state.is3DPitch,
      cameraCommand: {
        type,
        region: payload?.region,
        coordinates: payload?.coordinates,
        nonce: Date.now(),
      },
    })),

  resetFilters: () =>
    set({
      searchQuery: "",
      selectedCategory: "all",
      selectedStatus: "all",
      activeRegion: "nasional",
      selectedProgramId: null,
      selectedAgencyCode: null,
      selectedProvinceCode: null,
      selectedDistrictCode: null,
      hoveredProvinceCode: null,
      hoveredDistrictCode: null,
      programFromProvince: false,
      agencyFromProgram: false,
      isDetailPanelExpanded: false,
      cameraCommand: { type: "indonesia", nonce: Date.now() },
    }),
}));
