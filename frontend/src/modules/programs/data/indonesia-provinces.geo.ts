import type { IndonesiaRegion } from "../types";

export interface ProvinceGeoRef {
  code: string;
  name: string;
  shortName: string;
  region: Exclude<IndonesiaRegion, "nasional">;
  /** [longitude, latitude] of provincial capital / visual centroid */
  coordinates: [number, number];
  /** True for overseas regions (51-59) */
  isOverseas?: boolean;
}

export const INDONESIA_PROVINCES_GEO: Record<string, ProvinceGeoRef> = {
  "01": { code: "01", name: "DKI Jakarta", shortName: "DKI Jakarta", region: "jawa", coordinates: [106.845, -6.208] },
  "02": { code: "02", name: "Jawa Barat", shortName: "Jawa Barat", region: "jawa", coordinates: [107.619, -6.917] },
  "03": { code: "03", name: "Jawa Tengah", shortName: "Jawa Tengah", region: "jawa", coordinates: [110.42, -7.005] },
  "04": { code: "04", name: "DI Yogyakarta", shortName: "DI Yogyakarta", region: "jawa", coordinates: [110.369, -7.795] },
  "05": { code: "05", name: "Jawa Timur", shortName: "Jawa Timur", region: "jawa", coordinates: [112.752, -7.257] },
  "06": { code: "06", name: "Aceh", shortName: "Aceh", region: "sumatera", coordinates: [95.323, 5.548] },
  "07": { code: "07", name: "Sumatera Utara", shortName: "Sumut", region: "sumatera", coordinates: [98.672, 3.595] },
  "08": { code: "08", name: "Sumatera Barat", shortName: "Sumbar", region: "sumatera", coordinates: [100.354, -0.947] },
  "09": { code: "09", name: "Riau", shortName: "Riau", region: "sumatera", coordinates: [101.447, 0.507] },
  "10": { code: "10", name: "Jambi", shortName: "Jambi", region: "sumatera", coordinates: [103.613, -1.61] },
  "11": { code: "11", name: "Sumatera Selatan", shortName: "Sumsel", region: "sumatera", coordinates: [104.745, -2.99] },
  "12": { code: "12", name: "Lampung", shortName: "Lampung", region: "sumatera", coordinates: [105.266, -5.429] },
  "13": { code: "13", name: "Kalimantan Barat", shortName: "Kalbar", region: "kalimantan", coordinates: [109.342, -0.026] },
  "14": { code: "14", name: "Kalimantan Tengah", shortName: "Kalteng", region: "kalimantan", coordinates: [113.921, -2.21] },
  "15": { code: "15", name: "Kalimantan Selatan", shortName: "Kalsel", region: "kalimantan", coordinates: [114.59, -3.319] },
  "16": { code: "16", name: "Kalimantan Timur", shortName: "Kaltim", region: "kalimantan", coordinates: [117.153, -0.502] },
  "17": { code: "17", name: "Sulawesi Utara", shortName: "Sulut", region: "sulawesi", coordinates: [124.842, 1.474] },
  "18": { code: "18", name: "Sulawesi Tengah", shortName: "Sulteng", region: "sulawesi", coordinates: [119.87, -0.891] },
  "19": { code: "19", name: "Sulawesi Selatan", shortName: "Sulsel", region: "sulawesi", coordinates: [119.432, -5.147] },
  "20": { code: "20", name: "Sulawesi Tenggara", shortName: "Sultra", region: "sulawesi", coordinates: [122.515, -3.998] },
  "21": { code: "21", name: "Maluku", shortName: "Maluku", region: "maluku_papua", coordinates: [128.181, -3.695] },
  "22": { code: "22", name: "Bali", shortName: "Bali", region: "bali_nusra", coordinates: [115.212, -8.67] },
  "23": { code: "23", name: "Nusa Tenggara Barat", shortName: "NTB", region: "bali_nusra", coordinates: [116.116, -8.583] },
  "24": { code: "24", name: "Nusa Tenggara Timur", shortName: "NTT", region: "bali_nusra", coordinates: [123.607, -10.177] },
  "25": { code: "25", name: "Papua", shortName: "Papua", region: "maluku_papua", coordinates: [140.718, -2.533] },
  "26": { code: "26", name: "Bengkulu", shortName: "Bengkulu", region: "sumatera", coordinates: [102.265, -3.792] },
  "28": { code: "28", name: "Maluku Utara", shortName: "Malut", region: "maluku_papua", coordinates: [127.384, 0.789] },
  "29": { code: "29", name: "Banten", shortName: "Banten", region: "jawa", coordinates: [106.15, -6.12] },
  "30": { code: "30", name: "Kep. Bangka Belitung", shortName: "Babel", region: "sumatera", coordinates: [106.116, -2.129] },
  "31": { code: "31", name: "Gorontalo", shortName: "Gorontalo", region: "sulawesi", coordinates: [123.059, 0.543] },
  "32": { code: "32", name: "Kepulauan Riau", shortName: "Kepri", region: "sumatera", coordinates: [104.458, 0.918] },
  "33": { code: "33", name: "Papua Barat", shortName: "Papua Barat", region: "maluku_papua", coordinates: [134.064, -0.861] },
  "34": { code: "34", name: "Sulawesi Barat", shortName: "Sulbar", region: "sulawesi", coordinates: [118.888, -2.677] },
  "35": { code: "35", name: "Kalimantan Utara", shortName: "Kaltara", region: "kalimantan", coordinates: [117.365, 2.844] },
  "36": { code: "36", name: "Papua Selatan", shortName: "Papua Selatan", region: "maluku_papua", coordinates: [140.401, -8.493] },
  "37": { code: "37", name: "Papua Tengah", shortName: "Papua Tengah", region: "maluku_papua", coordinates: [135.496, -3.363] },
  "38": { code: "38", name: "Papua Pegunungan", shortName: "Papua Pegunungan", region: "maluku_papua", coordinates: [138.948, -4.098] },
  "39": { code: "39", name: "Papua Barat Daya", shortName: "Papua Barat Daya", region: "maluku_papua", coordinates: [131.261, -0.876] },
  // Overseas regions — globe coordinates [lon, lat]
  "51": { code: "51", name: "Amerika Utara", shortName: "Amerika Utara", region: "jawa", coordinates: [-98.579, 39.828], isOverseas: true },
  "52": { code: "52", name: "Amerika Selatan", shortName: "Amerika Selatan", region: "jawa", coordinates: [-58.381, -15.793], isOverseas: true },
  "53": { code: "53", name: "Eropa Barat", shortName: "Eropa Barat", region: "jawa", coordinates: [2.352, 48.856], isOverseas: true },
  "54": { code: "54", name: "Eropa Timur", shortName: "Eropa Timur", region: "jawa", coordinates: [21.012, 52.229], isOverseas: true },
  "55": { code: "55", name: "Afrika", shortName: "Afrika", region: "jawa", coordinates: [20.0, 2.0], isOverseas: true },
  "56": { code: "56", name: "Asia Tengah dan Timur", shortName: "Asia Timur", region: "jawa", coordinates: [116.407, 39.904], isOverseas: true },
  "57": { code: "57", name: "Asia Barat & Timur Tengah", shortName: "Timur Tengah", region: "jawa", coordinates: [46.675, 24.713], isOverseas: true },
  "58": { code: "58", name: "Asia Tenggara", shortName: "Asia Tenggara", region: "jawa", coordinates: [100.501, 13.756], isOverseas: true },
  "59": { code: "59", name: "Oseania & Pasifik", shortName: "Oseania", region: "jawa", coordinates: [133.775, -25.274], isOverseas: true },
};

export function getProvinceGeo(code: string, fallbackName?: string): ProvinceGeoRef {
  const padded = code.padStart(2, "0");
  if (INDONESIA_PROVINCES_GEO[padded]) {
    return INDONESIA_PROVINCES_GEO[padded];
  }
  return {
    code: padded,
    name: fallbackName || `Province ${padded}`,
    shortName: fallbackName || padded,
    region: "jawa",
    coordinates: [118.0, -2.5],
  };
}
