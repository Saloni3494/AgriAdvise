'use server';

/**
 * @fileOverview Agricultural data analysis insight generation flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AnalyzeAgriDataInputSchema = z.object({
  datasetSource: z.string(),
  filtersSummary: z.string(),
  recordCount: z.number(),
  averageYieldTHa: z.number(),
  averageRainfallMm: z.number(),
  averageSoilHealth: z.number(),
  rainfallYieldCorrelation: z.number(),
  topCropsText: z.string(),
  topRegionsText: z.string(),
});
export type AnalyzeAgriDataInput = z.infer<typeof AnalyzeAgriDataInputSchema>;

const AnalyzeAgriDataOutputSchema = z.object({
  executiveSummary: z.string(),
  keyPatterns: z.array(z.string()),
  recommendations: z.array(z.string()),
  dataCaveat: z.string(),
});
export type AnalyzeAgriDataOutput = z.infer<typeof AnalyzeAgriDataOutputSchema>;

export async function analyzeAgriData(
  input: AnalyzeAgriDataInput
): Promise<AnalyzeAgriDataOutput> {
  return analyzeAgriDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeAgriDataPrompt',
  input: { schema: AnalyzeAgriDataInputSchema },
  output: { schema: AnalyzeAgriDataOutputSchema },
  prompt: `You are an agricultural data analyst. Summarize the filtered dataset metrics clearly and conservatively without inventing numbers that are not provided.

Dataset Source: {{{datasetSource}}}
Applied Filters: {{{filtersSummary}}}
Records Analyzed: {{{recordCount}}}
Average Yield: {{{averageYieldTHa}}} t/ha
Average Rainfall: {{{averageRainfallMm}}} mm
Average Soil Health Index: {{{averageSoilHealth}}}/100
Rainfall–Yield Pearson Correlation (r): {{{rainfallYieldCorrelation}}}

Top Crops by Average Yield:
{{{topCropsText}}}

Top Regions by Average Yield:
{{{topRegionsText}}}

Provide:
1. A concise executive summary noting what drives performance (remember different crops like sugarcane or vegetables naturally have higher raw t/ha than grains/pulses!).
2. 3–4 key analytical patterns grounded strictly in these metrics.
3. 3 actionable recommendations for resource allocation or further analysis.
4. A short data caveat mentioning sample size, correlation vs. causation, or dataset source.
`,
});

const analyzeAgriDataFlow = ai.defineFlow(
  {
    name: 'analyzeAgriDataFlow',
    inputSchema: AnalyzeAgriDataInputSchema,
    outputSchema: AnalyzeAgriDataOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
