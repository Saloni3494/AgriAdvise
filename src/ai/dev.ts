import { config } from 'dotenv';
config();

import '@/ai/flows/generate-crop-recommendation.ts';
import '@/ai/flows/diagnose-plant.ts';
import '@/ai/flows/generate-fertilizer-plan.ts';
import '@/ai/flows/agricultural-chat.ts';
import '@/ai/flows/generate-geospatial-advisory.ts';
import '@/ai/flows/analyze-agri-data.ts';
