import type { SoilFertilizerFormValues } from '@/lib/schema';

export type NutrientTarget = {
  n: number;
  p: number;
  k: number;
  phMin: number;
  phMax: number;
  optimalOrganicCarbon: number;
  optimalMoisture: number;
};

export const CROP_NUTRIENT_TARGETS: Record<string, NutrientTarget> = {
  Rice: { n: 120, p: 60, k: 40, phMin: 5.5, phMax: 6.8, optimalOrganicCarbon: 0.75, optimalMoisture: 70 },
  Wheat: { n: 120, p: 60, k: 40, phMin: 6.0, phMax: 7.5, optimalOrganicCarbon: 0.65, optimalMoisture: 50 },
  Maize: { n: 150, p: 75, k: 50, phMin: 5.8, phMax: 7.2, optimalOrganicCarbon: 0.65, optimalMoisture: 55 },
  Cotton: { n: 100, p: 50, k: 50, phMin: 6.0, phMax: 8.0, optimalOrganicCarbon: 0.6, optimalMoisture: 45 },
  Soybean: { n: 30, p: 60, k: 40, phMin: 6.0, phMax: 7.0, optimalOrganicCarbon: 0.7, optimalMoisture: 50 },
  Sugarcane: { n: 250, p: 115, k: 115, phMin: 6.0, phMax: 7.8, optimalOrganicCarbon: 0.8, optimalMoisture: 65 },
  Tomato: { n: 120, p: 80, k: 100, phMin: 6.0, phMax: 7.0, optimalOrganicCarbon: 0.8, optimalMoisture: 60 },
  Onion: { n: 100, p: 50, k: 50, phMin: 6.0, phMax: 7.5, optimalOrganicCarbon: 0.7, optimalMoisture: 55 },
  Groundnut: { n: 25, p: 50, k: 75, phMin: 5.8, phMax: 6.8, optimalOrganicCarbon: 0.6, optimalMoisture: 45 },
  Chickpea: { n: 25, p: 50, k: 30, phMin: 6.0, phMax: 7.8, optimalOrganicCarbon: 0.6, optimalMoisture: 40 },
};

export const SUPPORTED_CROPS = Object.keys(CROP_NUTRIENT_TARGETS);

export const SOIL_TYPES = [
  'Alluvial',
  'Black',
  'Red',
  'Laterite',
  'Sandy',
  'Clay',
  'Loam',
] as const;

export type NutrientStatus = 'Deficient' | 'Optimal' | 'Excess';

export type NutrientAssessment = {
  nutrient: 'Nitrogen (N)' | 'Phosphorus (P)' | 'Potassium (K)';
  symbol: 'N' | 'P' | 'K';
  current: number;
  target: number;
  deficit: number;
  status: NutrientStatus;
};

export type FertilizerDosageEstimate = {
  product: 'Urea (46% N)' | 'DAP (18% N, 46% P₂O₅)' | 'MOP (60% K₂O)';
  perHectareKg: number;
  totalFieldKg: number;
  purpose: string;
};

export type SoilAnalysisResult = {
  soilHealthScore: number;
  rating: 'Poor' | 'Fair' | 'Good' | 'Excellent';
  nutrients: NutrientAssessment[];
  phStatus: 'Acidic' | 'Optimal' | 'Alkaline';
  phGuidance: string;
  organicStatus: 'Low' | 'Moderate' | 'High';
  moistureStatus: 'Dry' | 'Optimal' | 'Waterlogged';
  dosages: FertilizerDosageEstimate[];
  target: NutrientTarget;
};

function classifyLevel(current: number, target: number): NutrientStatus {
  if (target <= 0) return 'Optimal';
  const ratio = current / target;
  if (ratio < 0.85) return 'Deficient';
  if (ratio > 1.25) return 'Excess';
  return 'Optimal';
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function analyzeSoilMetrics(input: SoilFertilizerFormValues): SoilAnalysisResult {
  const target = CROP_NUTRIENT_TARGETS[input.crop] ?? CROP_NUTRIENT_TARGETS.Wheat;

  const nDeficit = Math.max(0, target.n - input.nitrogen);
  const pDeficit = Math.max(0, target.p - input.phosphorus);
  const kDeficit = Math.max(0, target.k - input.potassium);

  // Commercial fertilizer estimation (kg/ha):
  // DAP provides 46% P2O5 and 18% N; Urea covers remaining N at 46% N; MOP covers K2O at 60%.
  const dapPerHa = pDeficit > 0 ? pDeficit / 0.46 : 0;
  const nFromDap = dapPerHa * 0.18;
  const remainingN = Math.max(0, nDeficit - nFromDap);
  const ureaPerHa = remainingN > 0 ? remainingN / 0.46 : 0;
  const mopPerHa = kDeficit > 0 ? kDeficit / 0.6 : 0;

  let phStatus: 'Acidic' | 'Optimal' | 'Alkaline' = 'Optimal';
  let phGuidance = `pH ${input.ph.toFixed(1)} is within the optimal range (${target.phMin}–${target.phMax}) for ${input.crop}.`;
  if (input.ph < target.phMin) {
    phStatus = 'Acidic';
    phGuidance = `Soil is acidic (pH ${input.ph.toFixed(1)} vs. ${target.phMin}–${target.phMax}). Consider agricultural lime to improve nutrient availability.`;
  } else if (input.ph > target.phMax) {
    phStatus = 'Alkaline';
    phGuidance = `Soil is alkaline (pH ${input.ph.toFixed(1)} vs. ${target.phMin}–${target.phMax}). Consider gypsum and organic matter to reduce lock-up.`;
  }

  let organicStatus: 'Low' | 'Moderate' | 'High' = 'Moderate';
  if (input.organicCarbon < 0.5) organicStatus = 'Low';
  else if (input.organicCarbon >= 0.75) organicStatus = 'High';

  let moistureStatus: 'Dry' | 'Optimal' | 'Waterlogged' = 'Optimal';
  if (input.moisture < target.optimalMoisture - 15) moistureStatus = 'Dry';
  else if (input.moisture > target.optimalMoisture + 18) moistureStatus = 'Waterlogged';

  // Deterministic 0–100 soil health index
  const scorePart = (current: number, goal: number, weight: number) => {
    if (goal <= 0) return weight;
    const ratio = current / goal;
    if (ratio >= 0.85 && ratio <= 1.2) return weight;
    const distance = ratio < 0.85 ? 0.85 - ratio : Math.min(1, ratio - 1.2);
    return Math.max(0, weight * (1 - distance * 1.15));
  };

  const nScore = scorePart(input.nitrogen, target.n, 22);
  const pScore = scorePart(input.phosphorus, target.p, 18);
  const kScore = scorePart(input.potassium, target.k, 16);
  const ocScore = Math.min(18, (input.organicCarbon / target.optimalOrganicCarbon) * 18);

  let phScore = 16;
  if (input.ph < target.phMin) phScore = Math.max(0, 16 - (target.phMin - input.ph) * 7);
  else if (input.ph > target.phMax) phScore = Math.max(0, 16 - (input.ph - target.phMax) * 7);

  const moistureDiff = Math.abs(input.moisture - target.optimalMoisture);
  const moistureScore = Math.max(0, 10 - moistureDiff * 0.28);

  const soilHealthScore = Math.round(
    Math.min(100, Math.max(0, nScore + pScore + kScore + ocScore + phScore + moistureScore))
  );

  let rating: SoilAnalysisResult['rating'] = 'Fair';
  if (soilHealthScore >= 82) rating = 'Excellent';
  else if (soilHealthScore >= 66) rating = 'Good';
  else if (soilHealthScore < 45) rating = 'Poor';

  return {
    soilHealthScore,
    rating,
    nutrients: [
      {
        nutrient: 'Nitrogen (N)',
        symbol: 'N',
        current: input.nitrogen,
        target: target.n,
        deficit: round1(nDeficit),
        status: classifyLevel(input.nitrogen, target.n),
      },
      {
        nutrient: 'Phosphorus (P)',
        symbol: 'P',
        current: input.phosphorus,
        target: target.p,
        deficit: round1(pDeficit),
        status: classifyLevel(input.phosphorus, target.p),
      },
      {
        nutrient: 'Potassium (K)',
        symbol: 'K',
        current: input.potassium,
        target: target.k,
        deficit: round1(kDeficit),
        status: classifyLevel(input.potassium, target.k),
      },
    ],
    phStatus,
    phGuidance,
    organicStatus,
    moistureStatus,
    dosages: [
      {
        product: 'Urea (46% N)',
        perHectareKg: round1(ureaPerHa),
        totalFieldKg: round1(ureaPerHa * input.areaHectares),
        purpose: 'Supplies remaining Nitrogen for vegetative growth (apply in split doses).',
      },
      {
        product: 'DAP (18% N, 46% P₂O₅)',
        perHectareKg: round1(dapPerHa),
        totalFieldKg: round1(dapPerHa * input.areaHectares),
        purpose: 'Meets Phosphorus demand for root establishment (apply as basal dose).',
      },
      {
        product: 'MOP (60% K₂O)',
        perHectareKg: round1(mopPerHa),
        totalFieldKg: round1(mopPerHa * input.areaHectares),
        purpose: 'Replenishes Potassium for grain filling and stress tolerance.',
      },
    ],
    target,
  };
}

// ---------- Agricultural Data Analysis Reference Dataset ----------

export type AgriRecord = {
  id: string;
  region: string;
  season: 'Kharif' | 'Rabi' | 'Zaid';
  year: number;
  crop: string;
  soilType: string;
  rainfallMm: number;
  avgTempC: number;
  fertilizerKgHa: number;
  yieldTHa: number;
  soilHealthIndex: number;
  roiPct: number;
};

export const REFERENCE_AGRI_DATASET: AgriRecord[] = [
  { id: '1', region: 'Maharashtra', season: 'Kharif', year: 2023, crop: 'Soybean', soilType: 'Black', rainfallMm: 790, avgTempC: 27.4, fertilizerKgHa: 135, yieldTHa: 2.1, soilHealthIndex: 74, roiPct: 48 },
  { id: '2', region: 'Maharashtra', season: 'Kharif', year: 2024, crop: 'Soybean', soilType: 'Black', rainfallMm: 860, avgTempC: 26.8, fertilizerKgHa: 128, yieldTHa: 2.4, soilHealthIndex: 79, roiPct: 58 },
  { id: '3', region: 'Maharashtra', season: 'Kharif', year: 2023, crop: 'Cotton', soilType: 'Black', rainfallMm: 710, avgTempC: 28.9, fertilizerKgHa: 185, yieldTHa: 1.9, soilHealthIndex: 66, roiPct: 41 },
  { id: '4', region: 'Maharashtra', season: 'Kharif', year: 2024, crop: 'Cotton', soilType: 'Black', rainfallMm: 755, avgTempC: 28.2, fertilizerKgHa: 170, yieldTHa: 2.2, soilHealthIndex: 72, roiPct: 52 },
  { id: '5', region: 'Maharashtra', season: 'Rabi', year: 2024, crop: 'Onion', soilType: 'Loam', rainfallMm: 140, avgTempC: 23.1, fertilizerKgHa: 190, yieldTHa: 19.4, soilHealthIndex: 76, roiPct: 68 },
  { id: '6', region: 'Maharashtra', season: 'Rabi', year: 2023, crop: 'Chickpea', soilType: 'Black', rainfallMm: 120, avgTempC: 22.4, fertilizerKgHa: 95, yieldTHa: 1.5, soilHealthIndex: 73, roiPct: 46 },
  { id: '7', region: 'Maharashtra', season: 'Kharif', year: 2024, crop: 'Sugarcane', soilType: 'Alluvial', rainfallMm: 1020, avgTempC: 27.6, fertilizerKgHa: 320, yieldTHa: 84.0, soilHealthIndex: 70, roiPct: 64 },
  { id: '8', region: 'Punjab', season: 'Rabi', year: 2023, crop: 'Wheat', soilType: 'Alluvial', rainfallMm: 210, avgTempC: 18.2, fertilizerKgHa: 230, yieldTHa: 4.8, soilHealthIndex: 80, roiPct: 54 },
  { id: '9', region: 'Punjab', season: 'Rabi', year: 2024, crop: 'Wheat', soilType: 'Alluvial', rainfallMm: 235, avgTempC: 17.8, fertilizerKgHa: 218, yieldTHa: 5.1, soilHealthIndex: 83, roiPct: 61 },
  { id: '10', region: 'Punjab', season: 'Kharif', year: 2023, crop: 'Rice', soilType: 'Alluvial', rainfallMm: 680, avgTempC: 29.5, fertilizerKgHa: 255, yieldTHa: 6.2, soilHealthIndex: 72, roiPct: 49 },
  { id: '11', region: 'Punjab', season: 'Kharif', year: 2024, crop: 'Rice', soilType: 'Alluvial', rainfallMm: 740, avgTempC: 28.9, fertilizerKgHa: 240, yieldTHa: 6.6, soilHealthIndex: 77, roiPct: 56 },
  { id: '12', region: 'Punjab', season: 'Zaid', year: 2024, crop: 'Maize', soilType: 'Loam', rainfallMm: 290, avgTempC: 30.8, fertilizerKgHa: 175, yieldTHa: 5.4, soilHealthIndex: 78, roiPct: 52 },
  { id: '13', region: 'Madhya Pradesh', season: 'Kharif', year: 2023, crop: 'Soybean', soilType: 'Black', rainfallMm: 820, avgTempC: 27.1, fertilizerKgHa: 120, yieldTHa: 1.8, soilHealthIndex: 71, roiPct: 43 },
  { id: '14', region: 'Madhya Pradesh', season: 'Kharif', year: 2024, crop: 'Soybean', soilType: 'Black', rainfallMm: 910, avgTempC: 26.5, fertilizerKgHa: 118, yieldTHa: 2.3, soilHealthIndex: 78, roiPct: 57 },
  { id: '15', region: 'Madhya Pradesh', season: 'Rabi', year: 2023, crop: 'Wheat', soilType: 'Alluvial', rainfallMm: 165, avgTempC: 19.6, fertilizerKgHa: 205, yieldTHa: 3.9, soilHealthIndex: 74, roiPct: 47 },
  { id: '16', region: 'Madhya Pradesh', season: 'Rabi', year: 2024, crop: 'Chickpea', soilType: 'Black', rainfallMm: 145, avgTempC: 19.1, fertilizerKgHa: 88, yieldTHa: 1.7, soilHealthIndex: 79, roiPct: 53 },
  { id: '17', region: 'Karnataka', season: 'Kharif', year: 2023, crop: 'Maize', soilType: 'Red', rainfallMm: 690, avgTempC: 26.2, fertilizerKgHa: 190, yieldTHa: 4.5, soilHealthIndex: 67, roiPct: 44 },
  { id: '18', region: 'Karnataka', season: 'Kharif', year: 2024, crop: 'Maize', soilType: 'Red', rainfallMm: 780, avgTempC: 25.8, fertilizerKgHa: 180, yieldTHa: 5.2, soilHealthIndex: 74, roiPct: 55 },
  { id: '19', region: 'Karnataka', season: 'Rabi', year: 2024, crop: 'Tomato', soilType: 'Red', rainfallMm: 195, avgTempC: 22.9, fertilizerKgHa: 240, yieldTHa: 28.5, soilHealthIndex: 75, roiPct: 72 },
  { id: '20', region: 'Karnataka', season: 'Zaid', year: 2023, crop: 'Groundnut', soilType: 'Sandy', rainfallMm: 260, avgTempC: 28.4, fertilizerKgHa: 115, yieldTHa: 2.0, soilHealthIndex: 64, roiPct: 39 },
  { id: '21', region: 'Gujarat', season: 'Kharif', year: 2023, crop: 'Groundnut', soilType: 'Sandy', rainfallMm: 560, avgTempC: 29.3, fertilizerKgHa: 120, yieldTHa: 2.2, soilHealthIndex: 69, roiPct: 49 },
  { id: '22', region: 'Gujarat', season: 'Kharif', year: 2024, crop: 'Groundnut', soilType: 'Sandy', rainfallMm: 640, avgTempC: 28.8, fertilizerKgHa: 115, yieldTHa: 2.6, soilHealthIndex: 74, roiPct: 59 },
  { id: '23', region: 'Gujarat', season: 'Kharif', year: 2024, crop: 'Cotton', soilType: 'Black', rainfallMm: 610, avgTempC: 29.7, fertilizerKgHa: 195, yieldTHa: 2.4, soilHealthIndex: 71, roiPct: 51 },
  { id: '24', region: 'Gujarat', season: 'Zaid', year: 2024, crop: 'Onion', soilType: 'Loam', rainfallMm: 95, avgTempC: 31.2, fertilizerKgHa: 185, yieldTHa: 18.2, soilHealthIndex: 70, roiPct: 54 },
  { id: '25', region: 'Uttar Pradesh', season: 'Rabi', year: 2023, crop: 'Wheat', soilType: 'Alluvial', rainfallMm: 180, avgTempC: 19.0, fertilizerKgHa: 215, yieldTHa: 4.1, soilHealthIndex: 75, roiPct: 46 },
  { id: '26', region: 'Uttar Pradesh', season: 'Rabi', year: 2024, crop: 'Wheat', soilType: 'Alluvial', rainfallMm: 205, avgTempC: 18.5, fertilizerKgHa: 205, yieldTHa: 4.5, soilHealthIndex: 79, roiPct: 53 },
  { id: '27', region: 'Uttar Pradesh', season: 'Kharif', year: 2024, crop: 'Rice', soilType: 'Alluvial', rainfallMm: 880, avgTempC: 29.0, fertilizerKgHa: 235, yieldTHa: 5.4, soilHealthIndex: 76, roiPct: 50 },
  { id: '28', region: 'Uttar Pradesh', season: 'Kharif', year: 2024, crop: 'Sugarcane', soilType: 'Loam', rainfallMm: 920, avgTempC: 28.4, fertilizerKgHa: 300, yieldTHa: 79.5, soilHealthIndex: 73, roiPct: 60 },
  { id: '29', region: 'Tamil Nadu', season: 'Kharif', year: 2024, crop: 'Rice', soilType: 'Clay', rainfallMm: 940, avgTempC: 28.7, fertilizerKgHa: 225, yieldTHa: 5.9, soilHealthIndex: 78, roiPct: 55 },
  { id: '30', region: 'Tamil Nadu', season: 'Zaid', year: 2024, crop: 'Tomato', soilType: 'Loam', rainfallMm: 240, avgTempC: 29.1, fertilizerKgHa: 230, yieldTHa: 26.8, soilHealthIndex: 77, roiPct: 67 },
];

export function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  if (den === 0) return 0;
  return Math.round((num / den) * 100) / 100;
}

export function parseAgriCsv(csvText: string): { rows: AgriRecord[]; error?: string } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { rows: [], error: 'CSV must include a header row and at least one data row.' };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idx = (names: string[]) => headers.findIndex((h) => names.includes(h));

  const regionI = idx(['region', 'state', 'location']);
  const seasonI = idx(['season']);
  const yearI = idx(['year']);
  const cropI = idx(['crop']);
  const soilI = idx(['soiltype', 'soil_type', 'soil']);
  const rainI = idx(['rainfallmm', 'rainfall_mm', 'rainfall']);
  const tempI = idx(['avgtempc', 'avg_temp_c', 'temperature', 'temp']);
  const fertI = idx(['fertilizerkgha', 'fertilizer_kg_ha', 'fertilizer']);
  const yieldI = idx(['yieldtha', 'yield_t_ha', 'yield']);
  const soilHealthI = idx(['soilhealthindex', 'soil_health_index', 'soil_health']);
  const roiI = idx(['roipct', 'roi_pct', 'roi']);

  if (cropI === -1 || yieldI === -1) {
    return {
      rows: [],
      error: 'CSV must include at least "crop" and "yield" (or "yieldTHa") columns.',
    };
  }

  const rows: AgriRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const crop = cols[cropI];
    const yieldVal = Number(cols[yieldI]);
    if (!crop || Number.isNaN(yieldVal)) continue;

    const rawSeason = (seasonI >= 0 ? cols[seasonI] : 'Kharif') || 'Kharif';
    const season: AgriRecord['season'] =
      rawSeason.toLowerCase() === 'rabi'
        ? 'Rabi'
        : rawSeason.toLowerCase() === 'zaid'
        ? 'Zaid'
        : 'Kharif';

    rows.push({
      id: `csv-${i}`,
      region: (regionI >= 0 && cols[regionI]) || 'Uploaded Region',
      season,
      year: yearI >= 0 && !Number.isNaN(Number(cols[yearI])) ? Number(cols[yearI]) : 2024,
      crop,
      soilType: (soilI >= 0 && cols[soilI]) || 'Loam',
      rainfallMm: rainI >= 0 && !Number.isNaN(Number(cols[rainI])) ? Number(cols[rainI]) : 500,
      avgTempC: tempI >= 0 && !Number.isNaN(Number(cols[tempI])) ? Number(cols[tempI]) : 26,
      fertilizerKgHa: fertI >= 0 && !Number.isNaN(Number(cols[fertI])) ? Number(cols[fertI]) : 150,
      yieldTHa: yieldVal,
      soilHealthIndex:
        soilHealthI >= 0 && !Number.isNaN(Number(cols[soilHealthI]))
          ? Number(cols[soilHealthI])
          : 70,
      roiPct: roiI >= 0 && !Number.isNaN(Number(cols[roiI])) ? Number(cols[roiI]) : 45,
    });
  }

  if (rows.length === 0) {
    return { rows: [], error: 'No valid data rows were found in the uploaded CSV.' };
  }
  return { rows };
}

export function exportAgriCsv(rows: AgriRecord[]): string {
  const header =
    'region,season,year,crop,soilType,rainfallMm,avgTempC,fertilizerKgHa,yieldTHa,soilHealthIndex,roiPct';
  const body = rows.map((r) =>
    [
      r.region,
      r.season,
      r.year,
      r.crop,
      r.soilType,
      r.rainfallMm,
      r.avgTempC,
      r.fertilizerKgHa,
      r.yieldTHa,
      r.soilHealthIndex,
      r.roiPct,
    ].join(',')
  );
  return [header, ...body].join('\n');
}

// ---------- Geospatial & Remote Sensing Helpers ----------

export type PresetLocation = {
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  defaultSoil: string;
  defaultCrop: string;
};

export const PRESET_LOCATIONS: PresetLocation[] = [
  { name: 'Pune', state: 'Maharashtra', latitude: 18.5204, longitude: 73.8567, defaultSoil: 'Black', defaultCrop: 'Sugarcane' },
  { name: 'Nashik', state: 'Maharashtra', latitude: 19.9975, longitude: 73.7898, defaultSoil: 'Loam', defaultCrop: 'Onion' },
  { name: 'Nagpur', state: 'Maharashtra', latitude: 21.1458, longitude: 79.0882, defaultSoil: 'Black', defaultCrop: 'Cotton' },
  { name: 'Ludhiana', state: 'Punjab', latitude: 30.901, longitude: 75.8573, defaultSoil: 'Alluvial', defaultCrop: 'Wheat' },
  { name: 'Indore', state: 'Madhya Pradesh', latitude: 22.7196, longitude: 75.8577, defaultSoil: 'Black', defaultCrop: 'Soybean' },
  { name: 'Bengaluru', state: 'Karnataka', latitude: 12.9716, longitude: 77.5946, defaultSoil: 'Red', defaultCrop: 'Tomato' },
  { name: 'Ahmedabad', state: 'Gujarat', latitude: 23.0225, longitude: 72.5714, defaultSoil: 'Sandy', defaultCrop: 'Groundnut' },
  { name: 'Lucknow', state: 'Uttar Pradesh', latitude: 26.8467, longitude: 80.9462, defaultSoil: 'Alluvial', defaultCrop: 'Rice' },
];

export type SpectralPreset = {
  id: string;
  label: string;
  description: string;
  red: number;
  nir: number;
  green: number;
  swir: number;
};

export const SPECTRAL_PRESETS: SpectralPreset[] = [
  {
    id: 'healthy',
    label: 'Lush Healthy Canopy',
    description: 'Dense chlorophyll absorption (low Red) & strong cell-structure reflection (high NIR).',
    red: 0.05,
    nir: 0.56,
    green: 0.08,
    swir: 0.16,
  },
  {
    id: 'moderate',
    label: 'Moderate Canopy / Early Growth',
    description: 'Developing crop cover with partial soil background.',
    red: 0.12,
    nir: 0.38,
    green: 0.11,
    swir: 0.24,
  },
  {
    id: 'stress',
    label: 'Moisture / Crop Stress',
    description: 'Elevated Red & SWIR reflectance indicating reduced chlorophyll and canopy water.',
    red: 0.22,
    nir: 0.33,
    green: 0.17,
    swir: 0.36,
  },
  {
    id: 'bare',
    label: 'Bare Soil / Newly Sown',
    description: 'Minimal green cover prior to emergence or post-harvest.',
    red: 0.28,
    nir: 0.31,
    green: 0.22,
    swir: 0.39,
  },
];

export type VegetationIndicesResult = {
  ndvi: number;
  savi: number;
  ndwi: number;
  ndmi: number;
  canopyStatus: 'Dense / Healthy' | 'Moderate / Developing' | 'Sparse / Stressed' | 'Bare Soil / Water';
  moistureStatus: 'Well Hydrated' | 'Moderate Moisture' | 'Water Stress Risk';
};

export function computeVegetationIndices(bands: {
  red: number;
  nir: number;
  green: number;
  swir: number;
}): VegetationIndicesResult {
  const safeDiv = (num: number, den: number) => (Math.abs(den) < 1e-6 ? 0 : num / den);
  const clamp = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * 1000) / 1000;

  const ndvi = clamp(safeDiv(bands.nir - bands.red, bands.nir + bands.red));
  const L = 0.5; // Standard soil adjustment factor for SAVI
  const savi = clamp(safeDiv((bands.nir - bands.red) * (1 + L), bands.nir + bands.red + L));
  const ndwi = clamp(safeDiv(bands.green - bands.nir, bands.green + bands.nir));
  const ndmi = clamp(safeDiv(bands.nir - bands.swir, bands.nir + bands.swir));

  let canopyStatus: VegetationIndicesResult['canopyStatus'] = 'Bare Soil / Water';
  if (ndvi >= 0.6) canopyStatus = 'Dense / Healthy';
  else if (ndvi >= 0.35) canopyStatus = 'Moderate / Developing';
  else if (ndvi >= 0.15) canopyStatus = 'Sparse / Stressed';

  let moistureStatus: VegetationIndicesResult['moistureStatus'] = 'Well Hydrated';
  if (ndmi < 0.05) moistureStatus = 'Water Stress Risk';
  else if (ndmi < 0.25) moistureStatus = 'Moderate Moisture';

  return { ndvi, savi, ndwi, ndmi, canopyStatus, moistureStatus };
}
