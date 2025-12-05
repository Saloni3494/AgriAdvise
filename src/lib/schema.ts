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
