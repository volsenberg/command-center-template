export type ProgramCategory =
  | "public_services"
  | "infrastructure"
  | "economic_stability"
  | "social_protection"
  | "supporting";

export type PriorityPillar = Exclude<ProgramCategory, "supporting">;

export type ProgramStatus = "on_track" | "at_risk" | "delayed";

export type IndonesiaRegion =
  | "nasional"
  | "sumatera"
  | "jawa"
  | "kalimantan"
  | "sulawesi"
  | "bali_nusra"
  | "maluku_papua";

export interface ProgramOutputItem {
  code: string;
  name: string;
  unit?: string;
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  beneficiaryCount?: number;
}

export interface ProgramIndicatorItem {
  name: string;
  unit: string;
  target: number;
  achieved: number;
  achievedPct: number;
  budgetAmount: number;
  actualAmount: number;
  netAmount: number;
  refundAmount: number;
}

export interface ContractSummary {
  totalContracts: number;
  contractAmount: number;
  disbursedAmount: number;
  outstandingAmount: number;
  onTimeCount: number;
  pendingCount: number;
  delayedCount: number;
}

export interface FundingSourceSlice {
  sourceName: string;
  budgetAmount: number;
  actualAmount: number;
  heldAmount: number;
}

export interface ProgramYearComparison {
  year: string;
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
}

export interface ProgramProvinceMetric {
  provinceCode: string;
  provinceName: string;
  provinceShortName: string;
  region: Exclude<IndonesiaRegion, "nasional">;
  coordinates: [number, number];
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  heldAmount: number;
  netAmount: number;
  refundAmount: number;
  monthlyActual: number[];
  beneficiaryCount?: number;
}

export interface FieldFlowArc {
  sourceProvinceCode: string;
  sourceProvinceName: string;
  sourceCoordinates: [number, number];
  targetProvinceCode: string;
  targetDistrictCode?: string;
  targetProvinceName: string;
  targetCoordinates: [number, number];
  actualAmount: number;
}

export interface FieldSourceSummary {
  localAmount: number;
  inflowAmount: number;
  totalAmount: number;
  sources: Array<{
    provinceCode: string;
    provinceName: string;
    actualAmount: number;
    sharePct: number;
  }>;
}

export interface FieldSitePoint {
  id: number;
  siteType: string;
  programName: string;
  siteName: string;
  provinceCode: string;
  provinceName: string;
  districtCode: string;
  districtName: string;
  /** [longitude, latitude] */
  coordinates: [number, number];
  photoUrl: string | null;
  thumbnailUrl: string | null;
  outputCode?: string | null;
  outputName?: string | null;
  status?: string | null;
  inspectionDate?: string | null;
  address?: string | null;
  estimatedValue?: number | null;
  beneficiaryCapacity?: number | null;
}

export interface PriorityProgram {
  id: string;
  code: string;
  rawCode: string;
  name: string;
  shortName: string;
  category: ProgramCategory;
  isSupporting: boolean;
  status: ProgramStatus;
  /** Execution percentage 0 - 100 (1 decimal) */
  progress: number;
  budgetAmount: number;
  actualAmount: number;
  heldAmount: number;
  netAmount: number;
  refundAmount: number;
  monthlyActual: number[];
  provinceCount: number;
  districtCount: number;
  unitCount: number;
  leadAgency: string;
  agencies: string[];
  topOutputs: ProgramOutputItem[];
  indicators: ProgramIndicatorItem[];
  yearComparison: ProgramYearComparison[];
  provinces: ProgramProvinceMetric[];
  fieldFlows?: FieldFlowArc[];
  primaryCoordinates: [number, number];
  periodLabel: string;
}

export interface ProvinceProgramSlice {
  programId: string;
  programCode: string;
  programRawCode: string;
  programName: string;
  category: ProgramCategory;
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  heldAmount: number;
  beneficiaryCount?: number;
}

export interface ProvinceMapSummary {
  provinceCode: string;
  provinceName: string;
  provinceShortName: string;
  region: Exclude<IndonesiaRegion, "nasional">;
  coordinates: [number, number];
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  heldAmount: number;
  netAmount: number;
  status: ProgramStatus;
  programCount: number;
  monthlyActual: number[];
  contractSummary?: ContractSummary;
  programs: ProvinceProgramSlice[];
}

export interface DistrictMapSummary {
  provinceCode: string;
  districtCode: string;
  districtName: string;
  rawName: string;
  coordinates: [number, number];
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  heldAmount: number;
  netAmount: number;
  status: ProgramStatus;
  programCount: number;
  priorityProgramCount?: number;
  supportingProgramCount?: number;
  unitCount: number;
  leadProgramName: string;
  leadProgramCategory: ProgramCategory;
  leadProgramRawCode: string;
  monthlyActual: number[];
  contractSummary?: ContractSummary;
  programs?: ProvinceProgramSlice[];
}

export interface AgencyProgramSlice {
  programId: string;
  programCode: string;
  programRawCode: string;
  programName: string;
  category: ProgramCategory;
  isSupporting: boolean;
  budgetAmount: number;
  actualAmount: number;
  actualPct: number;
  heldAmount: number;
  unitCount: number;
  provinceCount: number;
  districtCount: number;
  provinces: ProgramProvinceMetric[];
  topOutputs: ProgramOutputItem[];
}

export interface AgencySummary {
  agencyCode: string;
  name: string;
  status: ProgramStatus;
  progress: number;
  budgetAmount: number;
  actualAmount: number;
  heldAmount: number;
  netAmount: number;
  refundAmount: number;
  programCount: number;
  provinceCount: number;
  districtCount: number;
  unitCount: number;
  programs: AgencyProgramSlice[];
  provinces: ProgramProvinceMetric[];
  topOutputs: ProgramOutputItem[];
  primaryCoordinates: [number, number];
}

export interface CommandCenterDataset {
  periodLabel: string;
  activeYear: string;
  availableYears: string[];
  updatedAtLabel: string | null;
  priorityPrograms: PriorityProgram[];
  supportingProgram: PriorityProgram | null;
  agencies: AgencySummary[];
  provinceContracts: Record<string, ContractSummary>;
  fundingSources: FundingSourceSlice[];
}

export interface ProgramFilters {
  searchQuery: string;
  category: ProgramCategory | "all";
  status: ProgramStatus | "all";
  region: IndonesiaRegion;
}

export interface ProgramKpiSummary {
  totalPrograms: number;
  totalBudgetAmount: number;
  totalActualAmount: number;
  actualPct: number;
  totalHeldAmount: number;
  totalContractAmount: number;
  totalOutstandingAmount: number;
  onTrackCount: number;
  attentionCount: number;
  delayedCount: number;
}
