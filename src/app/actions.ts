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
import { recommendationSchema, diagnosisSchema } from '@/lib/schema';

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
