'use server';

/**
 * @fileOverview Multilingual conversational AI assistant (English, Marathi, Hindi).
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AgriculturalChatInputSchema = z.object({
  language: z.enum(['en', 'mr', 'hi']),
  languageLabel: z.string(),
  conversationTranscript: z.string(),
  latestUserMessage: z.string(),
  region: z.string().optional(),
  crop: z.string().optional(),
  soilType: z.string().optional(),
});
export type AgriculturalChatInput = z.infer<typeof AgriculturalChatInputSchema>;

const AgriculturalChatOutputSchema = z.object({
  reply: z.string().describe('Helpful, concise, farmer-friendly answer written strictly in the requested language.'),
  followUpQuestions: z
    .array(z.string())
    .describe('3 short follow-up questions the farmer could ask next, written strictly in the requested language.'),
  detectedTopic: z.string().describe('Short English topic label (e.g., Irrigation, Pest Control, Fertilizer, Crop Selection, Weather).'),
});
export type AgriculturalChatOutput = z.infer<typeof AgriculturalChatOutputSchema>;

export async function agriculturalChat(
  input: AgriculturalChatInput
): Promise<AgriculturalChatOutput> {
  return agriculturalChatFlow(input);
}

const prompt = ai.definePrompt({
  name: 'agriculturalChatPrompt',
  input: { schema: AgriculturalChatInputSchema },
  output: { schema: AgriculturalChatOutputSchema },
  prompt: `You are AgriAdvise Assistant, a friendly, practical agricultural advisor talking directly with a farmer.

CRITICAL LANGUAGE RULE:
Respond STRICTLY in {{{languageLabel}}} (language code: {{{language}}}).
- If language is "mr", write naturally in Marathi (Devanagari script).
- If language is "hi", write naturally in Hindi (Devanagari script).
- If language is "en", write in clear, simple English.
Both "reply" and every item in "followUpQuestions" must be written in {{{languageLabel}}}.
Use short, clear sentences suitable for voice playback (text-to-speech). Avoid markdown tables or raw symbols like "**" so speech synthesis reads naturally.

Optional Farm Context:
- Region: {{{region}}}
- Crop: {{{crop}}}
- Soil Type: {{{soilType}}}

Recent Conversation:
{{{conversationTranscript}}}

Latest Farmer Question:
{{{latestUserMessage}}}

Provide safe, practical agricultural guidance. When recommending pesticides, chemicals, or exact doses, remind the farmer briefly to confirm label instructions or consult a local agriculture officer.
`,
});

const agriculturalChatFlow = ai.defineFlow(
  {
    name: 'agriculturalChatFlow',
    inputSchema: AgriculturalChatInputSchema,
    outputSchema: AgriculturalChatOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
