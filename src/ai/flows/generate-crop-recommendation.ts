'use server';

/**
 * @fileOverview A crop recommendation AI agent.
 *
 * - generateCropRecommendation - A function that generates crop recommendations based on user input.
 * - GenerateCropRecommendationInput - The input type for the generateCropRecommendation function.
 * - GenerateCropRecommendationOutput - The return type for the generateCropRecommendation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateCropRecommendationInputSchema = z.object({
  stateRegion: z.string().describe('The state or region for crop recommendation.'),
  season: z.enum(['Kharif', 'Rabi', 'Zaid']).describe('The season for crop recommendation (Kharif, Rabi, or Zaid).'),
  soilType: z.string().describe('The soil type (e.g., alluvial, black, red, sandy).'),
  irrigationAvailable: z.boolean().describe('Whether irrigation facilities are available.'),
  cropPreference: z.string().describe('Preferred crop type (cereals, pulses, oilseeds, fruits, vegetables).'),
});
export type GenerateCropRecommendationInput = z.infer<typeof GenerateCropRecommendationInputSchema>;

const GenerateCropRecommendationOutputSchema = z.object({
  recommendation: z.string().describe('The AI-powered crop recommendation.'),
});
export type GenerateCropRecommendationOutput = z.infer<typeof GenerateCropRecommendationOutputSchema>;

export async function generateCropRecommendation(input: GenerateCropRecommendationInput): Promise<GenerateCropRecommendationOutput> {
  return generateCropRecommendationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateCropRecommendationPrompt',
  input: {schema: GenerateCropRecommendationInputSchema},
  output: {schema: GenerateCropRecommendationOutputSchema},
  prompt: `You are an expert agricultural advisor. Based on the following information, provide a tailored crop recommendation for the user.

State/Region: {{{stateRegion}}}
Season: {{{season}}}
Soil Type: {{{soilType}}}
Irrigation Available: {{{irrigationAvailable}}}
Crop Preference: {{{cropPreference}}}

Consider optimal yield and suitability to the provided conditions. Explain your reasoning.
`,
});

const generateCropRecommendationFlow = ai.defineFlow(
  {
    name: 'generateCropRecommendationFlow',
    inputSchema: GenerateCropRecommendationInputSchema,
    outputSchema: GenerateCropRecommendationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
