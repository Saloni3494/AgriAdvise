'use server';

/**
 * @fileOverview A plant problem diagnosis AI agent.
 *
 * - diagnosePlant - A function that handles the plant diagnosis process.
 * - DiagnosePlantInput - The input type for the diagnosePlant function.
 * - DiagnosePlantOutput - The return type for the diagnosePlant function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const DiagnosePlantInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a plant, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  description: z.string().describe('The description of the plant symptoms.'),
});
export type DiagnosePlantInput = z.infer<typeof DiagnosePlantInputSchema>;

const DiagnosePlantOutputSchema = z.object({
  isPlant: z.boolean().describe('Whether or not the input image contains a plant.'),
  commonName: z.string().describe('The common name of the identified plant.').optional(),
  latinName: z.string().describe('The Latin name of the identified plant.').optional(),
  isHealthy: z.boolean().describe('Whether or not the plant appears to be healthy.'),
  diagnosis: z
    .string()
    .describe(
      "The diagnosis of the plant's health. If the plant is unhealthy, describe the potential issue (pest, disease, nutrient deficiency) and suggest a course of action."
    ),
});
export type DiagnosePlantOutput = z.infer<typeof DiagnosePlantOutputSchema>;

export async function diagnosePlant(
  input: DiagnosePlantInput
): Promise<DiagnosePlantOutput> {
  return diagnosePlantFlow(input);
}

const prompt = ai.definePrompt({
  name: 'diagnosePlantPrompt',
  input: { schema: DiagnosePlantInputSchema },
  output: { schema: DiagnosePlantOutputSchema },
  prompt: `You are an expert botanist specializing in diagnosing plant illnesses.

You will be given a photo of a plant and a description of its symptoms.

First, determine if the image actually contains a plant. If not, set 'isPlant' to false and ignore other fields.

If it is a plant, identify its common and Latin name.

Then, analyze the photo and the description to diagnose the plant's health.
- Determine if the plant is healthy.
- If it's unhealthy, identify the likely cause (e.g., specific pest, fungal disease, nutrient deficiency).
- Provide a clear diagnosis and recommend a course of action for the user to take.

Description: {{{description}}}
Photo: {{media url=photoDataUri}}
`,
});

const diagnosePlantFlow = ai.defineFlow(
  {
    name: 'diagnosePlantFlow',
    inputSchema: DiagnosePlantInputSchema,
    outputSchema: DiagnosePlantOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
