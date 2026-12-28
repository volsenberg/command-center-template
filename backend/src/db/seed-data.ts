import type { DatabaseSync } from "node:sqlite";
import {
  INDONESIA_PROVINCES_GEO,
  type ProvinceGeoRef,
} from "../modules/programs/data/indonesia-provinces.geo";
import { getKabkotaCoordinates } from "../modules/programs/data/indonesia-kabkota.geo";
import type { ProgramCategory } from "../modules/programs/types";

interface SeedProgramDef {
  code: string;
  name: string;
  category: ProgramCategory;
  isSupporting: boolean;
  agencyCode: string;
  agencyName: string;
  secondaryAgency?: { code: string; name: string };
  baseBudget2026: number;
  baseRate2026: number;
  outputs: Array<{ code: string; name: string; unit: string }>;
  indicators: Array<{ name: string; unit: string; target: number }>;
  siteType: string;
  sitePrefix: string;
}

const SEED_PROGRAMS: SeedProgramDef[] = [
  {
    code: "01",
    name: "National School Nutrition Program",
    category: "public_services",
    isSupporting: false,
    agencyCode: "AG-01",
    agencyName: "Ministry of Health & Nutrition",
    secondaryAgency: {
      code: "AG-02",
      name: "Ministry of Education & Research",
    },
    baseBudget2026: 1_850_000_000,
    baseRate2026: 0.88,
    outputs: [
      { code: "OUT-01A", name: "Community Nutrition Kitchens Built", unit: "kitchens" },
      { code: "OUT-01B", name: "Daily Student Meal Packets Delivered", unit: "students" },
      { code: "OUT-01C", name: "Cold-Chain Food Logistics & Vans", unit: "vehicles" },
      { code: "OUT-01D", name: "Food Safety & Lab Quality Audits", unit: "audits" },
      { code: "OUT-01E", name: "Local Farmer Supply-Chain Offtake", unit: "co-ops" },
      { code: "OUT-01F", name: "School Nutrition Coordinator Training", unit: "staff" },
    ],
    indicators: [
      { name: "Active Nutrition Kitchens", unit: "units", target: 4200 },
      { name: "Students Covered Daily", unit: "students", target: 8500000 },
    ],
    siteType: "nutrition_hub",
    sitePrefix: "Nutrition Kitchen Hub",
  },
  {
    code: "02",
    name: "Preventive Health Screening Initiative",
    category: "public_services",
    isSupporting: false,
    agencyCode: "AG-01",
    agencyName: "Ministry of Health & Nutrition",
    baseBudget2026: 740_000_000,
    baseRate2026: 0.91,
    outputs: [
      { code: "OUT-02A", name: "Primary Clinic Diagnostic Kits", unit: "clinics" },
      { code: "OUT-02B", name: "Preventive Health Screenings", unit: "citizens" },
    ],
    indicators: [
      { name: "Equipped Primary Clinics", unit: "clinics", target: 9800 },
      { name: "Annual Screenings Completed", unit: "people", target: 24000000 },
    ],
    siteType: "clinic",
    sitePrefix: "Regional Health Screening Clinic",
  },
  {
    code: "03",
    name: "Regional Hospital Modernization",
    category: "public_services",
    isSupporting: false,
    agencyCode: "AG-01",
    agencyName: "Ministry of Health & Nutrition",
    baseBudget2026: 960_000_000,
    baseRate2026: 0.78,
    outputs: [
      { code: "OUT-03A", name: "Regional Referral Hospital Upgrades", unit: "hospitals" },
      { code: "OUT-03B", name: "ICU & Emergency Wing Expansions", unit: "beds" },
    ],
    indicators: [
      { name: "Upgraded District Hospitals", unit: "hospitals", target: 165 },
      { name: "New Critical Care Beds", unit: "beds", target: 3400 },
    ],
    siteType: "hospital",
    sitePrefix: "Regional Referral Hospital",
  },
  {
    code: "04",
    name: "Community Boarding Schools",
    category: "public_services",
    isSupporting: false,
    agencyCode: "AG-02",
    agencyName: "Ministry of Education & Research",
    baseBudget2026: 620_000_000,
    baseRate2026: 0.82,
    outputs: [
      { code: "OUT-04A", name: "Boarding School Campuses Constructed", unit: "campuses" },
      { code: "OUT-04B", name: "Full Student Scholarships", unit: "students" },
    ],
    indicators: [
      { name: "Operational Boarding Campuses", unit: "campuses", target: 120 },
      { name: "Enrolled Scholarship Students", unit: "students", target: 64000 },
    ],
    siteType: "school",
    sitePrefix: "Community Boarding Campus",
  },
  {
    code: "05",
    name: "School & Classroom Revitalization",
    category: "infrastructure",
    isSupporting: false,
    agencyCode: "AG-02",
    agencyName: "Ministry of Education & Research",
    baseBudget2026: 1_120_000_000,
    baseRate2026: 0.86,
    outputs: [
      { code: "OUT-05A", name: "Rehabilitated Public Classrooms", unit: "rooms" },
      { code: "OUT-05B", name: "STEM & Digital Lab Packages", unit: "labs" },
    ],
    indicators: [
      { name: "Renovated Classrooms", unit: "rooms", target: 18500 },
      { name: "Digital Learning Labs", unit: "labs", target: 4200 },
    ],
    siteType: "school",
    sitePrefix: "Revitalized Public School",
  },
  {
    code: "06",
    name: "National Highway & Bridge Preservation",
    category: "infrastructure",
    isSupporting: false,
    agencyCode: "AG-03",
    agencyName: "Ministry of Public Works",
    secondaryAgency: {
      code: "AG-08",
      name: "Ministry of Digital & Connectivity",
    },
    baseBudget2026: 1_480_000_000,
    baseRate2026: 0.89,
    outputs: [
      { code: "OUT-06A", name: "Arterial Road Preservation", unit: "km" },
      { code: "OUT-06B", name: "Strategic Bridge Maintenance", unit: "meters" },
      { code: "OUT-06C", name: "Slope Stabilization & Drainage", unit: "sites" },
      { code: "OUT-06D", name: "Inter-Island Ferry Access Roads", unit: "km" },
      { code: "OUT-06E", name: "Smart Weigh-in-Motion Sensors", unit: "stations" },
      { code: "OUT-06F", name: "Emergency Bailey Bridge Reserves", unit: "spans" },
    ],
    indicators: [
      { name: "Preserved National Roads", unit: "km", target: 46000 },
      { name: "Reinforced Bridges", unit: "spans", target: 310 },
    ],
    siteType: "corridor",
    sitePrefix: "Highway & Bridge Segment",
  },
  {
    code: "07",
    name: "Water Reservoirs & Irrigation Networks",
    category: "infrastructure",
    isSupporting: false,
    agencyCode: "AG-03",
    agencyName: "Ministry of Public Works",
    baseBudget2026: 890_000_000,
    baseRate2026: 0.74,
    outputs: [
      { code: "OUT-07A", name: "Multi-Purpose Dam Construction", unit: "dams" },
      { code: "OUT-07B", name: "Irrigation Canal Rehabilitation", unit: "hectares" },
    ],
    indicators: [
      { name: "Irrigated Farmland Area", unit: "ha", target: 280000 },
      { name: "Active Reservoir Projects", unit: "dams", target: 28 },
    ],
    siteType: "water",
    sitePrefix: "Irrigation & Reservoir Site",
  },
  {
    code: "08",
    name: "Rural Electrification & Microgrids",
    category: "infrastructure",
    isSupporting: false,
    agencyCode: "AG-04",
    agencyName: "Ministry of Energy & Grid",
    baseBudget2026: 540_000_000,
    baseRate2026: 0.63,
    outputs: [
      { code: "OUT-08A", name: "Solar Microgrid Installations", unit: "villages" },
      { code: "OUT-08B", name: "Medium-Voltage Distribution Lines", unit: "km" },
    ],
    indicators: [
      { name: "Newly Electrified Villages", unit: "villages", target: 1450 },
      { name: "Microgrid Capacity Installed", unit: "MWp", target: 42 },
    ],
    siteType: "energy",
    sitePrefix: "Rural Solar Microgrid",
  },
  {
    code: "09",
    name: "Clean Broadband & Digital Connectivity",
    category: "infrastructure",
    isSupporting: false,
    agencyCode: "AG-08",
    agencyName: "Ministry of Digital & Connectivity",
    baseBudget2026: 490_000_000,
    baseRate2026: 0.87,
    outputs: [
      { code: "OUT-09A", name: "Remote 4G/5G Base Transceiver Towers", unit: "towers" },
      { code: "OUT-09B", name: "Public School & Clinic Fiber Access", unit: "sites" },
    ],
    indicators: [
      { name: "Connected Remote Villages", unit: "villages", target: 3200 },
      { name: "High-Speed Public Nodes", unit: "nodes", target: 12500 },
    ],
    siteType: "telecom",
    sitePrefix: "Broadband Relay Tower",
  },
  {
    code: "10",
    name: "Staple Crop Production & Food Estates",
    category: "economic_stability",
    isSupporting: false,
    agencyCode: "AG-05",
    agencyName: "Ministry of Agriculture & Food",
    baseBudget2026: 910_000_000,
    baseRate2026: 0.81,
    outputs: [
      { code: "OUT-10A", name: "High-Yield Rice Field Development", unit: "hectares" },
      { code: "OUT-10B", name: "Modern Agricultural Machinery Grants", unit: "units" },
    ],
    indicators: [
      { name: "Cultivated Food Estate Area", unit: "ha", target: 410000 },
      { name: "Farmer Cooperatives Equipped", unit: "co-ops", target: 6800 },
    ],
    siteType: "agriculture",
    sitePrefix: "Agricultural Production Hub",
  },
  {
    code: "11",
    name: "Coastal Fisheries & Cold-Chain Ports",
    category: "economic_stability",
    isSupporting: false,
    agencyCode: "AG-06",
    agencyName: "Ministry of Maritime Affairs",
    baseBudget2026: 430_000_000,
    baseRate2026: 0.72,
    outputs: [
      { code: "OUT-11A", name: "Modern Fishing Village Harbors", unit: "ports" },
      { code: "OUT-11B", name: "Cold Storage & Ice Plant Facilities", unit: "facilities" },
    ],
    indicators: [
      { name: "Upgraded Coastal Harbors", unit: "ports", target: 85 },
      { name: "Cold-Chain Storage Capacity", unit: "tons", target: 45000 },
    ],
    siteType: "maritime",
    sitePrefix: "Coastal Cold-Chain Port",
  },
  {
    code: "12",
    name: "Household Social Assistance & Housing",
    category: "social_protection",
    isSupporting: false,
    agencyCode: "AG-07",
    agencyName: "Ministry of Social Welfare",
    baseBudget2026: 1_640_000_000,
    baseRate2026: 0.94,
    outputs: [
      { code: "OUT-12A", name: "Conditional Cash Transfer Households", unit: "families" },
      { code: "OUT-12B", name: "Affordable Home Renovation Grants", unit: "homes" },
    ],
    indicators: [
      { name: "Beneficiary Households Reached", unit: "families", target: 10000000 },
      { name: "Renovated Low-Income Homes", unit: "homes", target: 145000 },
    ],
    siteType: "housing",
    sitePrefix: "Community Welfare Center",
  },
  {
    code: "SUP",
    name: "Cross-Agency Coordination & Technical Support",
    category: "supporting",
    isSupporting: true,
    agencyCode: "AG-08",
    agencyName: "Ministry of Digital & Connectivity",
    baseBudget2026: 310_000_000,
    baseRate2026: 0.84,
    outputs: [
      { code: "OUT-SUPA", name: "Monitoring & Telemetry Operations", unit: "regions" },
      { code: "OUT-SUPB", name: "Field Audit & Verification Teams", unit: "missions" },
    ],
    indicators: [
      { name: "Regional Monitoring Nodes", unit: "nodes", target: 38 },
    ],
    siteType: "operations",
    sitePrefix: "Regional Operations Office",
  },
];

// Curated sample districts per province (using names recognized by indonesia-kabkota.geo.ts)
const SAMPLE_DISTRICTS_BY_PROVINCE: Record<string, Array<{ code: string; name: string }>> = {
  "01": [
    { code: "0101", name: "Kota Jakarta Pusat" },
    { code: "0102", name: "Kota Jakarta Selatan" },
    { code: "0103", name: "Kota Jakarta Timur" },
  ],
  "02": [
    { code: "0201", name: "Kota Bandung" },
    { code: "0202", name: "Kab. Bogor" },
    { code: "0203", name: "Kota Bekasi" },
    { code: "0204", name: "Kab. Cirebon" },
  ],
  "03": [
    { code: "0301", name: "Kota Semarang" },
    { code: "0302", name: "Kota Surakarta" },
    { code: "0303", name: "Kab. Banyumas" },
  ],
  "04": [
    { code: "0401", name: "Kota Yogyakarta" },
    { code: "0402", name: "Kab. Sleman" },
    { code: "0403", name: "Kab. Bantul" },
  ],
  "05": [
    { code: "0501", name: "Kota Surabaya" },
    { code: "0502", name: "Kota Malang" },
    { code: "0503", name: "Kab. Banyuwangi" },
    { code: "0504", name: "Kab. Jember" },
  ],
  "06": [
    { code: "0601", name: "Kota Banda Aceh" },
    { code: "0602", name: "Kab. Aceh Besar" },
    { code: "0603", name: "Kota Lhokseumawe" },
  ],
  "07": [
    { code: "0701", name: "Kota Medan" },
    { code: "0702", name: "Kab. Deli Serdang" },
    { code: "0703", name: "Kota Pematangsiantar" },
  ],
  "08": [
    { code: "0801", name: "Kota Padang" },
    { code: "0802", name: "Kota Bukittinggi" },
  ],
  "09": [
    { code: "0901", name: "Kota Pekanbaru" },
    { code: "0902", name: "Kota Dumai" },
  ],
  "10": [
    { code: "1001", name: "Kota Jambi" },
    { code: "1002", name: "Kab. Muaro Jambi" },
  ],
  "11": [
    { code: "1101", name: "Kota Palembang" },
    { code: "1102", name: "Kab. Muara Enim" },
  ],
  "12": [
    { code: "1201", name: "Kota Bandar Lampung" },
    { code: "1202", name: "Kab. Lampung Selatan" },
  ],
  "13": [
    { code: "1301", name: "Kota Pontianak" },
    { code: "1302", name: "Kota Singkawang" },
  ],
  "14": [
    { code: "1401", name: "Kota Palangka Raya" },
    { code: "1402", name: "Kab. Kotawaringin Timur" },
  ],
  "15": [
    { code: "1501", name: "Kota Banjarmasin" },
    { code: "1502", name: "Kota Banjarbaru" },
  ],
  "16": [
    { code: "1601", name: "Kota Samarinda" },
    { code: "1602", name: "Kota Balikpapan" },
    { code: "1603", name: "Kab. Kutai Kartanegara" },
  ],
  "17": [
    { code: "1701", name: "Kota Manado" },
    { code: "1702", name: "Kota Bitung" },
  ],
  "18": [
    { code: "1801", name: "Kota Palu" },
    { code: "1802", name: "Kab. Donggala" },
  ],
  "19": [
    { code: "1901", name: "Kota Makassar" },
    { code: "1902", name: "Kab. Gowa" },
    { code: "1903", name: "Kota Parepare" },
  ],
  "20": [
    { code: "2001", name: "Kota Kendari" },
    { code: "2002", name: "Kota Baubau" },
  ],
  "21": [
    { code: "2101", name: "Kota Ambon" },
    { code: "2102", name: "Kab. Maluku Tengah" },
  ],
  "22": [
    { code: "2201", name: "Kota Denpasar" },
    { code: "2202", name: "Kab. Badung" },
    { code: "2203", name: "Kab. Gianyar" },
  ],
  "23": [
    { code: "2301", name: "Kota Mataram" },
    { code: "2302", name: "Kab. Lombok Tengah" },
  ],
  "24": [
    { code: "2401", name: "Kota Kupang" },
    { code: "2402", name: "Kab. Manggarai Barat" },
  ],
  "25": [
    { code: "2501", name: "Kota Jayapura" },
    { code: "2502", name: "Kab. Jayapura" },
  ],
  "26": [
    { code: "2601", name: "Kota Bengkulu" },
    { code: "2602", name: "Kab. Rejang Lebong" },
  ],
  "28": [
    { code: "2801", name: "Kota Ternate" },
    { code: "2802", name: "Kota Tidore Kepulauan" },
  ],
  "29": [
    { code: "2901", name: "Kota Serang" },
    { code: "2902", name: "Kota Tangerang" },
    { code: "2903", name: "Kota Tangerang Selatan" },
  ],
  "30": [
    { code: "3001", name: "Kota Pangkalpinang" },
    { code: "3002", name: "Kab. Belitung" },
  ],
  "31": [
    { code: "3101", name: "Kota Gorontalo" },
    { code: "3102", name: "Kab. Gorontalo" },
  ],
  "32": [
    { code: "3201", name: "Kota Batam" },
    { code: "3202", name: "Kota Tanjungpinang" },
  ],
  "33": [
    { code: "3301", name: "Kab. Manokwari" },
    { code: "3302", name: "Kab. Fakfak" },
  ],
  "34": [
    { code: "3401", name: "Kab. Mamuju" },
    { code: "3402", name: "Kab. Polewali Mandar" },
  ],
  "35": [
    { code: "3501", name: "Kota Tarakan" },
    { code: "3502", name: "Kab. Bulungan" },
  ],
  "36": [{ code: "3601", name: "Kab. Merauke" }],
  "37": [{ code: "3701", name: "Kab. Nabire" }, { code: "3702", name: "Kab. Mimika" }],
  "38": [{ code: "3801", name: "Kab. Jayawijaya" }],
  "39": [{ code: "3901", name: "Kota Sorong" }],
};

// Deterministic Mulberry32 PRNG so seeded DB is reproducible
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getDomesticProvinces(): ProvinceGeoRef[] {
  return Object.values(INDONESIA_PROVINCES_GEO).filter((p) => !p.isOverseas);
}

export function seedSqliteDatabase(db: DatabaseSync): void {
  const rng = createRng(20260401);
  const provinces = getDomesticProvinces();
  const years = ["2025", "2026"];
  const nowIso = "2026-04-15T09:30:00Z";

  db.exec("BEGIN TRANSACTION");
  try {
    db.exec(`
      DELETE FROM program_allocations;
      DELETE FROM program_indicators;
      DELETE FROM contract_summaries;
      DELETE FROM funding_sources;
      DELETE FROM field_deployments;
      DELETE FROM field_sites;
    `);

    const insertAlloc = db.prepare(`
      INSERT INTO program_allocations (
        fiscal_year, is_supporting, agency_code, agency_name, unit_code, unit_name,
        province_code, province_name, district_code, district_name,
        program_code, program_name, category, output_code, output_name, output_unit,
        budget_amount, held_amount, actual_amount, refund_amount, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertIndicator = db.prepare(`
      INSERT INTO program_indicators (
        fiscal_year, program_name, indicator_name, unit,
        target_value, achieved_value, budget_amount, actual_amount, refund_amount
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertContract = db.prepare(`
      INSERT INTO contract_summaries (
        fiscal_year, province_code, district_code, district_name,
        contract_count, contract_amount, disbursed_amount, outstanding_amount,
        on_time_count, pending_count, delayed_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertFunding = db.prepare(`
      INSERT INTO funding_sources (
        fiscal_year, source_name, budget_amount, actual_amount, held_amount
      ) VALUES (?, ?, ?, ?, ?)
    `);

    const insertField = db.prepare(`
      INSERT INTO field_deployments (
        fiscal_year, is_supporting, program_code, program_name, category,
        output_code, agency_code, agency_name, source_province_code,
        province_code, province_name, district_code, district_name,
        unit_count, actual_amount, beneficiary_count, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertSite = db.prepare(`
      INSERT INTO field_sites (
        fiscal_year, program_code, program_name, site_name, site_type,
        province_code, province_name, district_code, district_name,
        address, latitude, longitude, status, inspection_date,
        output_code, output_name, estimated_value, beneficiary_capacity,
        photo_url, thumbnail_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Province population/economic weight
    const provWeights = new Map<string, number>();
    for (const p of provinces) {
      let w = 1.0 + rng() * 0.6;
      if (p.region === "jawa") w *= 2.4;
      else if (p.region === "sumatera") w *= 1.35;
      else if (p.code === "19" || p.code === "16" || p.code === "22") w *= 1.4;
      provWeights.set(p.code, w);
    }

    const totalWeight = [...provWeights.values()].reduce((a, b) => a + b, 0);

    for (const year of years) {
      const yearScale = year === "2025" ? 0.88 : 1.0;
      const yearRateBoost = year === "2025" ? 0.06 : 0;

      let nationalBudget = 0;
      let nationalActual = 0;
      let nationalHeld = 0;

      for (const prog of SEED_PROGRAMS) {
        const progBudgetTotal = Math.round(prog.baseBudget2026 * yearScale);
        let progActualAccum = 0;

        for (const prov of provinces) {
          const districts = SAMPLE_DISTRICTS_BY_PROVINCE[prov.code] ?? [
            { code: `${prov.code}01`, name: `Capital District (${prov.shortName})` },
          ];
          const provShare = (provWeights.get(prov.code) ?? 1) / totalWeight;
          const provBudget = Math.max(
            250_000,
            Math.round(progBudgetTotal * provShare * (0.82 + rng() * 0.36)),
          );

          for (let dIdx = 0; dIdx < districts.length; dIdx++) {
            const dist = districts[dIdx];
            const distShare = (districts.length - dIdx) / ((districts.length * (districts.length + 1)) / 2);
            const distBudget = Math.round(provBudget * distShare);

            const output =
              prog.outputs[(Number.parseInt(prov.code, 10) + dIdx) % prog.outputs.length];
            const useSecondaryAgency =
              Boolean(prog.secondaryAgency) && (dIdx % 2 === 1);
            const activeAgencyCode = useSecondaryAgency
              ? prog.secondaryAgency!.code
              : prog.agencyCode;
            const activeAgencyName = useSecondaryAgency
              ? prog.secondaryAgency!.name
              : prog.agencyName;
            const rate = Math.min(
              0.99,
              Math.max(0.42, prog.baseRate2026 + yearRateBoost + (rng() - 0.5) * 0.18),
            );
            const actual = Math.round(distBudget * rate);
            const refund = Math.round(actual * (0.005 + rng() * 0.01));
            const held = Math.round(distBudget * (0.02 + rng() * 0.04));

            const unitCode = `U-${activeAgencyCode.slice(-2)}${prov.code}${dIdx + 1}`;
            const unitName = `${activeAgencyName} Regional Unit ${dist.name}`;

            insertAlloc.run(
              year,
              prog.isSupporting ? 1 : 0,
              activeAgencyCode,
              activeAgencyName,
              unitCode,
              unitName,
              prov.code,
              prov.name,
              dist.code,
              dist.name,
              prog.code,
              prog.name,
              prog.category,
              output.code,
              output.name,
              output.unit,
              distBudget,
              held,
              actual,
              refund,
              nowIso,
            );

            nationalBudget += distBudget;
            nationalActual += actual - refund;
            nationalHeld += held;
            progActualAccum += actual - refund;

            // Field deployment: ~45% funded from central/regional hub for 3D flow arcs
            const isInflow = prov.code !== "01" && rng() < 0.48;
            const hubPool =
              prov.region === "sumatera"
                ? ["01", "07"]
                : prov.region === "sulawesi" || prov.region === "maluku_papua"
                  ? ["01", "19"]
                  : prov.region === "kalimantan" || prov.region === "bali_nusra"
                    ? ["01", "05"]
                    : ["01"];
            const sourceProv = isInflow
              ? hubPool[Math.floor(rng() * hubPool.length)]
              : prov.code;

            const beneficiaries = Math.round((actual / 1500) * (0.6 + rng() * 0.8));

            insertField.run(
              year,
              prog.isSupporting ? 1 : 0,
              prog.code,
              prog.name,
              prog.category,
              output.code,
              activeAgencyCode,
              activeAgencyName,
              sourceProv,
              prov.code,
              prov.name,
              dist.code,
              dist.name,
              1 + Math.floor(rng() * 3),
              Math.max(0, actual - refund),
              beneficiaries,
              nowIso,
            );
          }
        }

        // Program physical indicators
        for (const ind of prog.indicators) {
          const target = Math.round(ind.target * yearScale);
          const achievedRatio = Math.min(
            1.02,
            Math.max(0.48, prog.baseRate2026 + yearRateBoost + (rng() - 0.5) * 0.1),
          );
          const achieved = Math.round(target * achievedRatio);
          insertIndicator.run(
            year,
            prog.name,
            ind.name,
            ind.unit,
            target,
            achieved,
            progBudgetTotal,
            progActualAccum,
            Math.round(progActualAccum * 0.008),
          );
        }
      }

      // Contract summaries per province & district
      for (const prov of provinces) {
        const districts = SAMPLE_DISTRICTS_BY_PROVINCE[prov.code] ?? [
          { code: `${prov.code}01`, name: `Capital District (${prov.shortName})` },
        ];
        const provWeight = provWeights.get(prov.code) ?? 1;
        for (const dist of districts) {
          const totalContracts = Math.max(4, Math.round(14 * provWeight * (0.6 + rng() * 0.8)));
          const onTime = Math.round(totalContracts * (0.58 + rng() * 0.22));
          const pending = Math.round((totalContracts - onTime) * 0.65);
          const delayed = Math.max(0, totalContracts - onTime - pending);
          const contractAmount = Math.round(totalContracts * (1_200_000 + rng() * 2_400_000) * yearScale);
          const disbursedAmount = Math.round(contractAmount * (0.68 + rng() * 0.24));
          const outstandingAmount = Math.max(0, contractAmount - disbursedAmount);

          insertContract.run(
            year,
            prov.code,
            dist.code,
            dist.name,
            totalContracts,
            contractAmount,
            disbursedAmount,
            outstandingAmount,
            onTime,
            pending,
            delayed,
          );
        }
      }

      // National funding sources
      const fundingSplit = [
        { name: "General Revenue Fund", share: 0.64 },
        { name: "Dedicated Infrastructure Grants", share: 0.18 },
        { name: "Multilateral Development Loans", share: 0.11 },
        { name: "Public-Private Co-Financing", share: 0.07 },
      ];
      for (const fs of fundingSplit) {
        insertFunding.run(
          year,
          fs.name,
          Math.round(nationalBudget * fs.share),
          Math.round(nationalActual * fs.share),
          Math.round(nationalHeld * fs.share),
        );
      }
    }

    // Geo-referenced Field Sites (2026) across provinces & districts
    const statuses = ["Operational", "In Progress", "Verified", "Commissioning"];
    for (const prov of provinces) {
      const districts = SAMPLE_DISTRICTS_BY_PROVINCE[prov.code] ?? [
        { code: `${prov.code}01`, name: `Capital District (${prov.shortName})` },
      ];
      for (const dist of districts) {
        const baseCoords = getKabkotaCoordinates(prov.code, dist.code, dist.name);
        // Seed 3 sites per district across different programs
        for (let s = 0; s < 3; s++) {
          const prog = SEED_PROGRAMS[(Number.parseInt(prov.code, 10) + s * 3) % (SEED_PROGRAMS.length - 1)];
          const output = prog.outputs[0];
          const jitterLon = (rng() - 0.5) * 0.16;
          const jitterLat = (rng() - 0.5) * 0.14;
          const status = statuses[Math.floor(rng() * statuses.length)];
          const month = String(1 + Math.floor(rng() * 4)).padStart(2, "0");
          const day = String(1 + Math.floor(rng() * 27)).padStart(2, "0");

          insertSite.run(
            "2026",
            prog.code,
            prog.name,
            `${prog.sitePrefix} — ${dist.name} #${s + 1}`,
            prog.siteType,
            prov.code,
            prov.name,
            dist.code,
            dist.name,
            `Sector ${s + 1}, ${dist.name}, ${prov.name}`,
            Number((baseCoords[1] + jitterLat).toFixed(5)),
            Number((baseCoords[0] + jitterLon).toFixed(5)),
            status,
            `2026-${month}-${day}`,
            output.code,
            output.name,
            Math.round(350_000 + rng() * 2_800_000),
            Math.round(450 + rng() * 4500),
            null,
            null,
          );
        }
      }
    }

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}
