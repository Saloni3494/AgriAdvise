'use server';

/**
 * @fileOverview Geospatial AI and remote sensing advisory flow combining live weather
 * metrics with computed spectral vegetation indices (NDVI, SAVI, NDWI, NDMI).
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GeospatialAdvisoryFlowInputSchema = z.object({
  locationName: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  crop: z.string(),
  soilType: z.string(),
  temperatureC: z.number(),
  humidityPct: z.number(),
  windSpeedKmh: z.number(),
  precipitation7dMm: z.number(),
  evapotranspiration7dMm: z.number(),
  soilMoistureText: z.string(),
  soilTemperatureText: z.string(),
  elevationText: z.string(),
  ndvi: z.number(),
  savi: z.number(),
  ndwi: z.number(),
  ndmi: z.number(),
  canopyStatus: z.string(),
  moistureStatus: z.string(),
});
export type GeospatialAdvisoryFlowInput = z.infer<typeof GeospatialAdvisoryFlowInputSchema>;

const GeospatialAdvisoryFlowOutputSchema = z.object({
  fieldHealthSummary: z.string().describe('High-level synthesis of canopy vigor, moisture, and local weather.'),
  stressAssessment: z.string().describe('Assessment of water, heat, or vegetative stress indicated by NDVI/NDMI/weather.'),
  irrigationAdvice: z.string().describe('Practical irrigation scheduling guidance factoring in 7-day rain vs. ET0.'),
  diseaseWeatherRisk: z.string().describe('Fungal/pest risk derived from humidity, temperature, and recent rainfall.'),
  actionPlan: z.array(
    z.object({
      priority: z.enum(['High', 'Medium', 'Low']),
      timeframe: z.string().describe('e.g., Next 24–48 hours, This week, Monitor'),
      action: z.string(),
      reason: z.string(),
    })
  ),
});
export type GeospatialAdvisoryFlowOutput = z.infer<typeof GeospatialAdvisoryFlowOutputSchema>;

export async function generateGeospatialAdvisory(
  input: GeospatialAdvisoryFlowInput
): Promise<GeospatialAdvisoryFlowOutput> {
  return generateGeospatialAdvisoryFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateGeospatialAdvisoryPrompt',
  input: { schema: GeospatialAdvisoryFlowInputSchema },
  output: { schema: GeospatialAdvisoryFlowOutputSchema },
  prompt: `You are a precision agriculture and remote sensing specialist.

Combine the location-specific weather telemetry and spectral vegetation indices below into an actionable field advisory.

Field Location & Crop:
- Location: {{{locationName}}} ({{{latitude}}}, {{{longitude}}})
- Crop: {{{crop}}}
- Soil Type: {{{soilType}}}
- Elevation: {{{elevationText}}}

Live Weather & Soil Conditions (Open-Meteo):
- Current Temperature: {{{temperatureC}}} °C
- Relative Humidity: {{{humidityPct}}}%
- Wind Speed: {{{windSpeedKmh}}} km/h
- 7-Day Forecast Precipitation: {{{precipitation7dMm}}} mm
- 7-Day Reference Evapotranspiration (ET₀): {{{evapotranspiration7dMm}}} mm
- Surface Soil Moisture: {{{soilMoistureText}}}
- Surface Soil Temperature: {{{soilTemperatureText}}}

Remote Sensing Vegetation Indices (user/preset reflectance bands):
- NDVI: {{{ndvi}}} (Canopy Status: {{{canopyStatus}}})
- SAVI: {{{savi}}}
- NDWI: {{{ndwi}}}
- NDMI: {{{ndmi}}} (Moisture Status: {{{moistureStatus}}})

Instructions:
1. Explicitly compare 7-day precipitation vs. ET₀ water balance when recommending irrigation.
2. Interpret NDVI/SAVI alongside NDMI to distinguish healthy cover from water stress or bare soil.
3. Highlight weather-driven disease or pest risks (e.g., high humidity + warm temperatures).
4. Return a prioritized 3–5 item action plan with clear reasons.
`,
});

const generateGeospatialAdvisoryFlow = ai.defineFlow(
  {
    name: 'generateGeospatialAdvisoryFlow',
    inputSchema: GeospatialAdvisoryFlowInputSchema,
    outputSchema: GeospatialAdvisoryFlowOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
