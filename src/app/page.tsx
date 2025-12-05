'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import {
  AlertCircle,
  BrainCircuit,
  Calendar,
  Carrot,
  Leaf,
  Loader2,
  MapPin,
  Waves,
} from 'lucide-react';

import { recommendationSchema } from '@/lib/schema';
import { getCropRecommendation } from '@/app/actions';
import { PlaceHolderImages } from '@/lib/placeholder-images';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

type RecommendationFormValues = z.infer<typeof recommendationSchema>;

const soilTypes = [
  'Alluvial',
  'Black',
  'Red',
  'Laterite',
  'Sandy',
  'Clay',
  'Loam',
];
const cropPreferences = [
  'Cereals',
  'Pulses',
  'Oilseeds',
  'Fruits',
  'Vegetables',
];

export default function Home() {
  const [recommendation, setRecommendation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const heroImage = PlaceHolderImages.find((img) => img.id === 'hero-background');

  const form = useForm<RecommendationFormValues>({
    resolver: zodResolver(recommendationSchema),
    defaultValues: {
      stateRegion: '',
      irrigationAvailable: false,
    },
  });

  async function onSubmit(values: RecommendationFormValues) {
    setIsLoading(true);
    setRecommendation(null);
    setError(null);

    const result = await getCropRecommendation(values);

    if (result.error) {
      setError(result.error);
    } else if (result.data) {
      setRecommendation(result.data.recommendation);
    }

    setIsLoading(false);
  }

  return (
    <>
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Carrot />
                Find Your Perfect Crop
              </CardTitle>
              <CardDescription>
                Fill in your farm's details to get a personalized crop
                recommendation from our AI.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="space-y-6"
                >
                  <FormField
                    control={form.control}
                    name="stateRegion"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State / Region</FormLabel>
                        <div className="flex items-center gap-2">
                          <MapPin className="text-muted-foreground" />
                          <FormControl>
                            <Input placeholder="e.g., Punjab" {...field} />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="season"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Season</FormLabel>
                          <div className="flex items-center gap-2">
                            <Calendar className="text-muted-foreground" />
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a season" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Kharif">Kharif</SelectItem>
                                <SelectItem value="Rabi">Rabi</SelectItem>
                                <SelectItem value="Zaid">Zaid</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="soilType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Soil Type</FormLabel>
                          <div className="flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-layers-3 text-muted-foreground h-5 w-5"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.84l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.84Z"/><path d="m22 17.65-8.58-3.9a2 2 0 0 0-1.66 0L3.2 17.65a1 1 0 0 0 0 1.84l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.84Z"/><path d="m22 12.65-8.58-3.9a2 2 0 0 0-1.66 0L3.2 12.65a1 1 0 0 0 0 1.84l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.84Z"/></svg>
                             <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select soil type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {soilTypes.map((soil) => (
                                  <SelectItem key={soil} value={soil}>
                                    {soil}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                           </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="cropPreference"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Crop Preference</FormLabel>
                        <div className="flex items-center gap-2">
                           <Carrot className="text-muted-foreground" />
                           <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a crop type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {cropPreferences.map((pref) => (
                                  <SelectItem key={pref} value={pref}>
                                    {pref}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="irrigationAvailable"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm bg-background">
                        <div className="space-y-0.5">
                          <FormLabel className="flex items-center gap-2"><Waves />Irrigation Access</FormLabel>
                          <FormDescription>
                            Do you have access to irrigation facilities?
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <Button type="submit" disabled={isLoading} className="w-full">
                    {isLoading ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <BrainCircuit className="mr-2 h-4 w-4" />
                    )}
                    Generate Recommendation
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <div
            className="flex flex-col"
            role="status"
            aria-live="polite"
            aria-busy={isLoading}
          >
            {isLoading ? (
              <RecommendationSkeleton />
            ) : error ? (
              <ErrorDisplay message={error} />
            ) : recommendation ? (
              <RecommendationResult result={recommendation} />
            ) : (
              <InitialState />
            )}
          </div>
        </div>
    </>
  );
}

const RecommendationSkeleton = () => (
  <Card className="shadow-lg h-full">
    <CardHeader>
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </CardHeader>
    <CardContent className="space-y-4">
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-3/4" />
    </CardContent>
  </Card>
);

const ErrorDisplay = ({ message }: { message: string }) => (
  <Alert variant="destructive" className="h-full shadow-lg">
    <AlertCircle className="h-4 w-4" />
    <AlertTitle>Error</AlertTitle>
    <AlertDescription>{message}</AlertDescription>
  </Alert>
);

const InitialState = () => (
  <Card className="shadow-lg h-full flex flex-col items-center justify-center text-center bg-accent/30 border-dashed">
    <CardHeader>
      <CardTitle className="flex flex-col items-center gap-2 text-muted-foreground">
        <Leaf className="h-12 w-12" />
        Your recommendation awaits
      </CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-muted-foreground">
        Fill out the form to get started.
      </p>
    </CardContent>
  </Card>
);

const RecommendationResult = ({ result }: { result: string }) => (
  <Card className="shadow-lg animate-in fade-in-50 duration-500">
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <Leaf className="text-primary" />
        AI Recommendation
      </CardTitle>
      <CardDescription>
        Based on your inputs, here is our suggestion.
      </CardDescription>
    </CardHeader>
    <CardContent>
      <div className="prose prose-sm max-w-none text-foreground leading-relaxed">
        {result.split('\n').map((paragraph, index) => (
          <p key={index}>{paragraph}</p>
        ))}
      </div>
    </CardContent>
  </Card>
);
