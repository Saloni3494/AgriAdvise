'use server';

/**
 * @fileOverview Soil nutrient analysis and fertilizer recommendation AI flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateFertilizerPlanInputSchema = z.object({
  crop: z.string(),
  region: z.string(),
  season: z.enum(['Kharif', 'Rabi', 'Zaid']),
  soilType: z.string(),
  areaHectares: z.number(),
  nitrogen: z.number(),
  phosphorus: z.number(),
  potassium: z.number(),
  ph: z.number(),
  organicCarbon: z.number(),
  moisture: z.number(),
  soilHealthScore: z.number(),
  phStatus: z.string(),
  targetN: z.number(),
  targetP: z.number(),
  targetK: z.number(),
  baselineUreaKgHa: z.number(),
  baselineDapKgHa: z.number(),
  baselineMopKgHa: z.number(),
});
export type GenerateFertilizerPlanInput = z.infer<typeof GenerateFertilizerPlanInputSchema>;

const GenerateFertilizerPlanOutputSchema = z.object({
  overallSummary: z.string().describe('Concise soil health and nutrient balance summary.'),
  priorityActions: z.array(z.string()).describe('Top 3-5 immediate soil management actions.'),
  fertilizerSchedule: z.array(
    z.object({
      stage: z.string().describe('Crop growth stage (e.g., Basal, Vegetative, Flowering).'),
      timing: z.string().describe('Approximate timing (e.g., At sowing, 30 days after sowing).'),
      fertilizer: z.string().describe('Fertilizer product name.'),
      dosagePerHa: z.string().describe('Recommended dose per hectare.'),
      applicationMethod: z.string().describe('How to apply efficiently.'),
    })
  ),
  organicAlternatives: z.array(z.string()).describe('Organic inputs such as FYM, vermicompost, biofertilizers.'),
  soilAmendments: z.array(z.string()).describe('pH correction, micronutrient, or moisture-retention measures.'),
  efficiencyTips: z.array(z.string()).describe('Tips to prevent leaching, runoff, and overuse.'),
  warnings: z.array(z.string()).describe('Risks of over-fertilization, salt buildup, or pH lock-up.'),
});
export type GenerateFertilizerPlanOutput = z.infer<typeof GenerateFertilizerPlanOutputSchema>;

export async function generateFertilizerPlan(
  input: GenerateFertilizerPlanInput
): Promise<GenerateFertilizerPlanOutput> {
  return generateFertilizerPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateFertilizerPlanPrompt',
  input: { schema: GenerateFertilizerPlanInputSchema },
  output: { schema: GenerateFertilizerPlanOutputSchema },
  prompt: `You are an expert agronomist and soil scientist specializing in precision nutrient management.

Analyze this soil test profile and generate a practical, safe, stage-wise fertilizer and soil management plan.

Farm & Crop Context:
- Crop: {{{crop}}}
- Region: {{{region}}}
- Season: {{{season}}}
- Soil Type: {{{soilType}}}
- Field Area: {{{areaHectares}}} ha

Soil Test Readings (vs. Target):
- Nitrogen (N): {{{nitrogen}}} kg/ha (Target: {{{targetN}}} kg/ha)
- Phosphorus (P): {{{phosphorus}}} kg/ha (Target: {{{targetP}}} kg/ha)
- Potassium (K): {{{potassium}}} kg/ha (Target: {{{targetK}}} kg/ha)
- Soil pH: {{{ph}}} (Status: {{{phStatus}}})
- Organic Carbon: {{{organicCarbon}}}%
- Soil Moisture: {{{moisture}}}%
- Calculated Soil Health Score: {{{soilHealthScore}}}/100

Baseline Commercial Fertilizer Estimates (kg/ha):
- Urea (46% N): {{{baselineUreaKgHa}}} kg/ha
- DAP (18% N, 46% P2O5): {{{baselineDapKgHa}}} kg/ha
- MOP (60% K2O): {{{baselineMopKgHa}}} kg/ha

Instructions:
1. Align the split-application schedule with the baseline estimates (adjusting for soil type, organic carbon, and season).
2. Avoid recommending unnecessary fertilizer for nutrients already at Optimal or Excess levels.
3. Include realistic organic alternatives (FYM, vermicompost, green manure, biofertilizers appropriate to the crop).
4. Mention relevant micronutrients (e.g., zinc, boron, iron) if typical for the crop/soil pH.
5. Note clearly where local lab testing or extension advice should confirm exact field doses.
`,
});

const generateFertilizerPlanFlow = ai.defineFlow(
  {
    name: 'generateFertilizerPlanFlow',
    inputSchema: GenerateFertilizerPlanInputSchema,
    outputSchema: GenerateFertilizerPlanOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
