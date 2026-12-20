import { z } from 'zod';

export const recommendationSchema = z.object({
  stateRegion: z.string().min(2, {
    message: 'State/Region must be at least 2 characters.',
  }),
  season: z.enum(['Kharif', 'Rabi', 'Zaid'], {
    required_error: 'You need to select a season.',
  }),
  soilType: z.string({
    required_error: 'Please select a soil type.',
  }),
  irrigationAvailable: z.boolean().default(false),
  cropPreference: z.string({
    required_error: 'Please select a crop preference.',
  }),
});

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export const diagnosisSchema = z.object({
  description: z.string().min(10, {
    message: 'Description must be at least 10 characters.',
  }),
  photo: z
    .any()
    .refine((file) => file, 'An image is required.')
    .refine((file) => file?.size <= MAX_FILE_SIZE, `Max image size is 5MB.`)
    .refine(
      (file) => ACCEPTED_IMAGE_TYPES.includes(file?.type),
      'Only .jpg, .jpeg, .png and .webp formats are supported.'
    ),
});

export const soilFertilizerSchema = z.object({
  crop: z.string().min(1, { message: 'Please select a target crop.' }),
  region: z.string().min(2, { message: 'Region must be at least 2 characters.' }),
  season: z.enum(['Kharif', 'Rabi', 'Zaid'], {
    required_error: 'Please select a season.',
  }),
  soilType: z.string().min(1, { message: 'Please select a soil type.' }),
  areaHectares: z.coerce
    .number()
    .positive({ message: 'Field area must be greater than 0.' })
    .max(10000, { message: 'Please enter a realistic area (≤ 10,000 ha).' }),
  nitrogen: z.coerce
    .number()
    .min(0, { message: 'Nitrogen cannot be negative.' })
    .max(500, { message: 'Nitrogen must be ≤ 500 kg/ha.' }),
  phosphorus: z.coerce
    .number()
    .min(0, { message: 'Phosphorus cannot be negative.' })
    .max(300, { message: 'Phosphorus must be ≤ 300 kg/ha.' }),
  potassium: z.coerce
    .number()
    .min(0, { message: 'Potassium cannot be negative.' })
    .max(400, { message: 'Potassium must be ≤ 400 kg/ha.' }),
  ph: z.coerce
    .number()
    .min(3.5, { message: 'Soil pH must be between 3.5 and 10.0.' })
    .max(10.0, { message: 'Soil pH must be between 3.5 and 10.0.' }),
  organicCarbon: z.coerce
    .number()
    .min(0, { message: 'Organic carbon cannot be negative.' })
    .max(10, { message: 'Organic carbon must be ≤ 10%.' }),
  moisture: z.coerce
    .number()
    .min(0, { message: 'Moisture cannot be negative.' })
    .max(100, { message: 'Moisture must be between 0% and 100%.' }),
});

export type SoilFertilizerFormValues = z.infer<typeof soilFertilizerSchema>;

export const supportedLanguages = ['en', 'mr', 'hi'] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

export const assistantMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(4000),
});

export const assistantRequestSchema = z.object({
  language: z.enum(supportedLanguages),
  messages: z.array(assistantMessageSchema).min(1).max(30),
  context: z
    .object({
      region: z.string().max(100).optional(),
      crop: z.string().max(100).optional(),
      soilType: z.string().max(100).optional(),
    })
    .optional(),
});

export type AssistantRequest = z.infer<typeof assistantRequestSchema>;

export const locationLookupSchema = z.object({
  locationQuery: z.string().trim().min(2).max(120).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});

export const geospatialAdvisorySchema = z.object({
  locationName: z.string().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  crop: z.string().min(1),
  soilType: z.string().min(1),
  redBand: z.number().min(0).max(1),
  nirBand: z.number().min(0).max(1),
  greenBand: z.number().min(0).max(1),
  swirBand: z.number().min(0).max(1),
  weather: z.object({
    temperatureC: z.number(),
    humidityPct: z.number(),
    windSpeedKmh: z.number(),
    precipitation7dMm: z.number(),
    evapotranspiration7dMm: z.number(),
    soilMoisturePct: z.number().nullable(),
    soilTemperatureC: z.number().nullable(),
    elevationM: z.number().nullable(),
  }),
});

export type GeospatialAdvisoryInput = z.infer<typeof geospatialAdvisorySchema>;

export const analyticsInsightSchema = z.object({
  datasetSource: z.string().min(1),
  filtersSummary: z.string().min(1),
  recordCount: z.number().int().positive(),
  averageYieldTHa: z.number(),
  averageRainfallMm: z.number(),
  averageSoilHealth: z.number(),
  rainfallYieldCorrelation: z.number(),
  topCrops: z.array(
    z.object({
      crop: z.string(),
      avgYield: z.number(),
      avgRoiPct: z.number().optional(),
    })
  ),
  topRegions: z.array(
    z.object({
      region: z.string(),
      avgYield: z.number(),
    })
  ),
});

export type AnalyticsInsightRequest = z.infer<typeof analyticsInsightSchema>;
