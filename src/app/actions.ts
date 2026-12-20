'use server';

import {
  generateCropRecommendation,
  type GenerateCropRecommendationInput,
  type GenerateCropRecommendationOutput,
} from '@/ai/flows/generate-crop-recommendation';
import {
  diagnosePlant,
  type DiagnosePlantOutput,
} from '@/ai/flows/diagnose-plant';
import {
  generateFertilizerPlan,
  type GenerateFertilizerPlanOutput,
} from '@/ai/flows/generate-fertilizer-plan';
import {
  agriculturalChat,
  type AgriculturalChatOutput,
} from '@/ai/flows/agricultural-chat';
import {
  generateGeospatialAdvisory,
  type GeospatialAdvisoryFlowOutput,
} from '@/ai/flows/generate-geospatial-advisory';
import {
  analyzeAgriData,
  type AnalyzeAgriDataOutput,
} from '@/ai/flows/analyze-agri-data';
import {
  recommendationSchema,
  diagnosisSchema,
  soilFertilizerSchema,
  assistantRequestSchema,
  locationLookupSchema,
  geospatialAdvisorySchema,
  analyticsInsightSchema,
  type SoilFertilizerFormValues,
  type AssistantRequest,
  type GeospatialAdvisoryInput,
  type AnalyticsInsightRequest,
} from '@/lib/schema';
import {
  analyzeSoilMetrics,
  computeVegetationIndices,
  type SoilAnalysisResult,
  type VegetationIndicesResult,
} from '@/lib/agri-data';

// Helper function to convert file to data URI
async function fileToDataURI(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  return `data:${file.type};base64,${buffer.toString('base64')}`;
}

export async function getCropRecommendation(
  formData: GenerateCropRecommendationInput
): Promise<{ data?: GenerateCropRecommendationOutput; error?: string }> {
  const validatedFields = recommendationSchema.safeParse(formData);

  if (!validatedFields.success) {
    const errorMessage = validatedFields.error.issues
      .map((issue) => issue.message)
      .join(' ');
    return { error: `Invalid input: ${errorMessage}` };
  }

  try {
    const recommendation = await generateCropRecommendation(validatedFields.data);
    return { data: recommendation };
  } catch (e) {
    console.error('AI Flow Error:', e);
    return {
      error:
        'An unexpected error occurred while generating the recommendation. Please try again later.',
    };
  }
}

export async function getPestDiagnosis(
  formData: FormData
): Promise<{ data?: DiagnosePlantOutput; error?: string }> {
  const rawFormData = {
    description: formData.get('description'),
    photo: formData.get('photo'),
  };

  const validatedFields = diagnosisSchema.safeParse(rawFormData);
  if (!validatedFields.success) {
    const errorMessage = validatedFields.error.issues
      .map((issue) => issue.message)
      .join(' ');
    return { error: `Invalid input: ${errorMessage}` };
  }

  try {
    const { description, photo } = validatedFields.data;
    const photoDataUri = await fileToDataURI(photo as File);

    const diagnosis = await diagnosePlant({ description, photoDataUri });
    return { data: diagnosis };
  } catch (e: any) {
    console.error('AI Flow Error:', e);
    return {
      error:
        e.message || 'An unexpected error occurred while generating the diagnosis. Please try again later.',
    };
  }
}

export async function getSoilFertilizerPlan(
  formData: SoilFertilizerFormValues
): Promise<{
  data?: {
    metrics: SoilAnalysisResult;
    aiPlan?: GenerateFertilizerPlanOutput;
    aiWarning?: string;
  };
  error?: string;
}> {
  const validated = soilFertilizerSchema.safeParse(formData);
  if (!validated.success) {
    const errorMessage = validated.error.issues.map((i) => i.message).join(' ');
    return { error: `Invalid input: ${errorMessage}` };
  }

  const values = validated.data;
  const metrics = analyzeSoilMetrics(values);

  try {
    const aiPlan = await generateFertilizerPlan({
      crop: values.crop,
      region: values.region,
      season: values.season,
      soilType: values.soilType,
      areaHectares: values.areaHectares,
      nitrogen: values.nitrogen,
      phosphorus: values.phosphorus,
      potassium: values.potassium,
      ph: values.ph,
      organicCarbon: values.organicCarbon,
      moisture: values.moisture,
      soilHealthScore: metrics.soilHealthScore,
      phStatus: metrics.phStatus,
      targetN: metrics.target.n,
      targetP: metrics.target.p,
      targetK: metrics.target.k,
      baselineUreaKgHa: metrics.dosages[0].perHectareKg,
      baselineDapKgHa: metrics.dosages[1].perHectareKg,
      baselineMopKgHa: metrics.dosages[2].perHectareKg,
    });
    return { data: { metrics, aiPlan } };
  } catch (e) {
    console.error('Fertilizer AI Flow Error:', e);
    return {
      data: {
        metrics,
        aiWarning:
          'Quantitative soil analysis and baseline NPK dosage calculations succeeded, but the Gemini advisory plan could not be generated right now. Verify GEMINI_API_KEY and network access.',
      },
    };
  }
}

const LANGUAGE_LABELS: Record<AssistantRequest['language'], string> = {
  en: 'English',
  mr: 'Marathi',
  hi: 'Hindi',
};

export async function sendAssistantMessage(
  payload: AssistantRequest
): Promise<{ data?: AgriculturalChatOutput; error?: string }> {
  const validated = assistantRequestSchema.safeParse(payload);
  if (!validated.success) {
    const errorMessage = validated.error.issues.map((i) => i.message).join(' ');
    return { error: `Invalid input: ${errorMessage}` };
  }

  const { language, messages, context } = validated.data;
  const latestUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!latestUser) {
    return { error: 'Please enter a question.' };
  }

  const history = messages.slice(-10, -1);
  const transcript =
    history.length > 0
      ? history.map((m) => `${m.role === 'user' ? 'Farmer' : 'Advisor'}: ${m.content}`).join('\n')
      : 'None (start of conversation).';

  try {
    const response = await agriculturalChat({
      language,
      languageLabel: LANGUAGE_LABELS[language],
      conversationTranscript: transcript,
      latestUserMessage: latestUser.content,
      region: context?.region || 'Not specified',
      crop: context?.crop || 'Not specified',
      soilType: context?.soilType || 'Not specified',
    });
    return { data: response };
  } catch (e) {
    console.error('Assistant AI Flow Error:', e);
    return {
      error:
        'Could not reach the multilingual AI assistant. Please check your GEMINI_API_KEY and try again.',
    };
  }
}

export type LiveWeatherResult = {
  locationName: string;
  adminRegion?: string;
  country?: string;
  latitude: number;
  longitude: number;
  elevationM: number | null;
  fetchedAt: string;
  current: {
    temperatureC: number;
    humidityPct: number;
    windSpeedKmh: number;
    precipitationMm: number;
    soilMoisturePct: number | null;
    soilTemperatureC: number | null;
  };
  totals7d: {
    precipitationMm: number;
    evapotranspirationMm: number;
    waterBalanceMm: number;
  };
  daily: Array<{
    date: string;
    tempMaxC: number;
    tempMinC: number;
    precipitationMm: number;
    et0Mm: number;
  }>;
};

export async function fetchLocationAndWeather(rawInput: {
  locationQuery?: string;
  latitude?: number;
  longitude?: number;
}): Promise<{ data?: LiveWeatherResult; error?: string }> {
  const validated = locationLookupSchema.safeParse(rawInput);
  if (!validated.success) {
    return { error: 'Please enter a valid location name or latitude/longitude coordinates.' };
  }

  let lat = validated.data.latitude;
  let lon = validated.data.longitude;
  let locationName = validated.data.locationQuery || 'Selected Field';
  let adminRegion: string | undefined;
  let country: string | undefined;

  try {
    if (validated.data.locationQuery && (lat === undefined || lon === undefined)) {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        validated.data.locationQuery
      )}&count=1&language=en&format=json`;
      const geoRes = await fetch(geoUrl, {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!geoRes.ok) {
        return { error: `Geocoding service returned status ${geoRes.status}.` };
      }
      const geoJson = await geoRes.json();
      const first = geoJson?.results?.[0];
      if (!first) {
        return {
          error: `Location "${validated.data.locationQuery}" was not found. Try a nearby city or enter coordinates.`,
        };
      }
      lat = Number(first.latitude);
      lon = Number(first.longitude);
      locationName = first.name || locationName;
      adminRegion = first.admin1;
      country = first.country;
    }

    if (lat === undefined || lon === undefined) {
      return { error: 'Provide either a location name or both latitude and longitude.' };
    }

    const weatherUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m` +
      `&hourly=soil_moisture_0_to_7cm,soil_temperature_0_to_7cm` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration` +
      `&forecast_days=7&timezone=auto`;

    const weatherRes = await fetch(weatherUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!weatherRes.ok) {
      return { error: `Weather service returned status ${weatherRes.status}.` };
    }
    const w = await weatherRes.json();

    const dailyDates: string[] = w?.daily?.time ?? [];
    const dailyMax: number[] = w?.daily?.temperature_2m_max ?? [];
    const dailyMin: number[] = w?.daily?.temperature_2m_min ?? [];
    const dailyRain: number[] = w?.daily?.precipitation_sum ?? [];
    const dailyEt0: number[] = w?.daily?.et0_fao_evapotranspiration ?? [];

    const daily = dailyDates.map((date, idx) => ({
      date: date.slice(5),
      tempMaxC: Math.round((dailyMax[idx] ?? 0) * 10) / 10,
      tempMinC: Math.round((dailyMin[idx] ?? 0) * 10) / 10,
      precipitationMm: Math.round((dailyRain[idx] ?? 0) * 10) / 10,
      et0Mm: Math.round((dailyEt0[idx] ?? 0) * 10) / 10,
    }));

    const precipitation7d =
      Math.round(daily.reduce((sum, d) => sum + d.precipitationMm, 0) * 10) / 10;
    const et07d = Math.round(daily.reduce((sum, d) => sum + d.et0Mm, 0) * 10) / 10;

    // Pick first available hourly soil reading near current time
    const hourlyMoisture: Array<number | null> = w?.hourly?.soil_moisture_0_to_7cm ?? [];
    const hourlySoilTemp: Array<number | null> = w?.hourly?.soil_temperature_0_to_7cm ?? [];
    const firstMoisture = hourlyMoisture.find((v) => typeof v === 'number') ?? null;
    const firstSoilTemp = hourlySoilTemp.find((v) => typeof v === 'number') ?? null;

    return {
      data: {
        locationName,
        adminRegion,
        country,
        latitude: Math.round(lat * 10000) / 10000,
        longitude: Math.round(lon * 10000) / 10000,
        elevationM: typeof w?.elevation === 'number' ? Math.round(w.elevation) : null,
        fetchedAt: new Date().toISOString(),
        current: {
          temperatureC: Math.round((w?.current?.temperature_2m ?? 0) * 10) / 10,
          humidityPct: Math.round(w?.current?.relative_humidity_2m ?? 0),
          windSpeedKmh: Math.round((w?.current?.wind_speed_10m ?? 0) * 10) / 10,
          precipitationMm: Math.round((w?.current?.precipitation ?? 0) * 10) / 10,
          soilMoisturePct:
            typeof firstMoisture === 'number' ? Math.round(firstMoisture * 1000) / 10 : null,
          soilTemperatureC:
            typeof firstSoilTemp === 'number' ? Math.round(firstSoilTemp * 10) / 10 : null,
        },
        totals7d: {
          precipitationMm: precipitation7d,
          evapotranspirationMm: et07d,
          waterBalanceMm: Math.round((precipitation7d - et07d) * 10) / 10,
        },
        daily,
      },
    };
  } catch (e) {
    console.error('Geospatial Weather Error:', e);
    return {
      error:
        'Failed to fetch live weather data from Open-Meteo. Check internet connectivity and try again.',
    };
  }
}

export async function getGeospatialAdvisory(
  payload: GeospatialAdvisoryInput
): Promise<{
  data?: { indices: VegetationIndicesResult; advisory: GeospatialAdvisoryFlowOutput };
  error?: string;
}> {
  const validated = geospatialAdvisorySchema.safeParse(payload);
  if (!validated.success) {
    const errorMessage = validated.error.issues.map((i) => i.message).join(' ');
    return { error: `Invalid input: ${errorMessage}` };
  }

  const v = validated.data;
  const indices = computeVegetationIndices({
    red: v.redBand,
    nir: v.nirBand,
    green: v.greenBand,
    swir: v.swirBand,
  });

  try {
    const advisory = await generateGeospatialAdvisory({
      locationName: v.locationName,
      latitude: v.latitude,
      longitude: v.longitude,
      crop: v.crop,
      soilType: v.soilType,
      temperatureC: v.weather.temperatureC,
      humidityPct: v.weather.humidityPct,
      windSpeedKmh: v.weather.windSpeedKmh,
      precipitation7dMm: v.weather.precipitation7dMm,
      evapotranspiration7dMm: v.weather.evapotranspiration7dMm,
      soilMoistureText:
        v.weather.soilMoisturePct !== null
          ? `${v.weather.soilMoisturePct}%`
          : 'Unavailable',
      soilTemperatureText:
        v.weather.soilTemperatureC !== null
          ? `${v.weather.soilTemperatureC} °C`
          : 'Unavailable',
      elevationText:
        v.weather.elevationM !== null ? `${v.weather.elevationM} m` : 'Unavailable',
      ndvi: indices.ndvi,
      savi: indices.savi,
      ndwi: indices.ndwi,
      ndmi: indices.ndmi,
      canopyStatus: indices.canopyStatus,
      moistureStatus: indices.moistureStatus,
    });
    return { data: { indices, advisory } };
  } catch (e) {
    console.error('Geospatial AI Flow Error:', e);
    return {
      error:
        'Could not generate the geospatial AI advisory. Please verify GEMINI_API_KEY and try again.',
    };
  }
}

export async function getAnalyticsInsight(
  payload: AnalyticsInsightRequest
): Promise<{ data?: AnalyzeAgriDataOutput; error?: string }> {
  const validated = analyticsInsightSchema.safeParse(payload);
  if (!validated.success) {
    return { error: 'Invalid analytics summary payload.' };
  }

  const v = validated.data;
  const topCropsText =
    v.topCrops.length > 0
      ? v.topCrops
          .map(
            (c) =>
              `- ${c.crop}: ${c.avgYield} t/ha${c.avgRoiPct !== undefined ? ` (avg ROI ${c.avgRoiPct}%)` : ''}`
          )
          .join('\n')
      : '- None';
  const topRegionsText =
    v.topRegions.length > 0
      ? v.topRegions.map((r) => `- ${r.region}: ${r.avgYield} t/ha`).join('\n')
      : '- None';

  try {
    const insight = await analyzeAgriData({
      datasetSource: v.datasetSource,
      filtersSummary: v.filtersSummary,
      recordCount: v.recordCount,
      averageYieldTHa: v.averageYieldTHa,
      averageRainfallMm: v.averageRainfallMm,
      averageSoilHealth: v.averageSoilHealth,
      rainfallYieldCorrelation: v.rainfallYieldCorrelation,
      topCropsText,
      topRegionsText,
    });
    return { data: insight };
  } catch (e) {
    console.error('Analytics AI Flow Error:', e);
    return {
      error: 'Could not generate AI data insights right now. Verify GEMINI_API_KEY and try again.',
    };
  }
}
