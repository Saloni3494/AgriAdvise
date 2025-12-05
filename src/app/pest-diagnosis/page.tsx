'use client';

import { useState, useRef } from 'react';
import Image from 'next/image';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import {
  AlertCircle,
  BrainCircuit,
  Bug,
  Upload,
  Loader2,
  X,
  Stethoscope,
} from 'lucide-react';
import { diagnosisSchema } from '@/lib/schema';
import { getPestDiagnosis } from '@/app/actions';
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
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

type DiagnosisFormValues = z.infer<typeof diagnosisSchema>;
type DiagnosisResult = {
  isPlant: boolean;
  commonName?: string;
  latinName?: string;
  isHealthy: boolean;
  diagnosis: string;
};

export default function PestDiagnosisPage() {
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<DiagnosisFormValues>({
    resolver: zodResolver(diagnosisSchema),
    defaultValues: {
      description: '',
      photo: undefined,
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      form.setValue('photo', file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setPreview(null);
    form.setValue('photo', undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  async function onSubmit(values: DiagnosisFormValues) {
    setIsLoading(true);
    setResult(null);
    setError(null);

    const formData = new FormData();
    formData.append('description', values.description);
    if (values.photo) {
      formData.append('photo', values.photo);
    }

    const res = await getPestDiagnosis(formData);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setResult(res.data);
    }

    setIsLoading(false);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-7xl mx-auto">
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bug />
            Pest & Disease Diagnosis
          </CardTitle>
          <CardDescription>
            Upload a photo and describe the issue to get an AI diagnosis for your plant.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="photo"
                render={() => (
                  <FormItem>
                    <FormLabel>Plant Photo</FormLabel>
                    <FormControl>
                      <div>
                        <Input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          ref={fileInputRef}
                          onChange={handleFileChange}
                          name="photo"
                        />
                        <div
                          className="border-2 border-dashed border-muted-foreground/50 rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {preview ? (
                            <div className="relative">
                              <Image
                                src={preview}
                                alt="Plant preview"
                                width={200}
                                height={200}
                                className="rounded-md mx-auto object-cover max-h-48 w-auto"
                              />
                              <Button
                                variant="destructive"
                                size="icon"
                                className="absolute top-1 right-1 h-7 w-7"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveImage();
                                }}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                              <Upload className="h-8 w-8" />
                              <p>Click to upload an image</p>
                              <p className="text-xs">PNG, JPG, or WEBP</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description of Symptoms</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="e.g., 'Yellow spots on leaves, stems seem weak...'"
                        className="resize-none"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Provide as much detail as possible for a better diagnosis.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <BrainCircuit className="mr-2 h-4 w-4" />
                )}
                Diagnose Plant
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
      <div className="flex flex-col">
        {isLoading ? (
          <DiagnosisSkeleton />
        ) : error ? (
          <ErrorDisplay message={error} />
        ) : result ? (
          <DiagnosisResultCard result={result} />
        ) : (
          <InitialState />
        )}
      </div>
    </div>
  );
}

const DiagnosisSkeleton = () => (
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
        <Stethoscope className="h-12 w-12" />
        Diagnosis will appear here
      </CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-muted-foreground">
        Fill out the form to get started.
      </p>
    </CardContent>
  </Card>
);

const DiagnosisResultCard = ({ result }: { result: DiagnosisResult }) => {
  if (!result.isPlant) {
    return (
      <Card className="shadow-lg animate-in fade-in-50 duration-500">
        <CardHeader>
          <CardTitle>Not a Plant</CardTitle>
        </CardHeader>
        <CardContent>
          <p>The AI could not identify a plant in the image. Please try again with a clearer picture of a plant.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-lg animate-in fade-in-50 duration-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Stethoscope className="text-primary" />
          AI Diagnosis
        </CardTitle>
        <CardDescription>
          For: <span className="font-semibold text-foreground">{result.commonName}</span> ({result.latinName})
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-lg">Health Status</h3>
            <p className={result.isHealthy ? 'text-green-600' : 'text-amber-600'}>
              {result.isHealthy ? 'The plant appears to be healthy.' : 'The plant may have a health issue.'}
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-lg">Diagnosis Details</h3>
            <div className="prose prose-sm max-w-none text-foreground leading-relaxed">
              {result.diagnosis.split('\n').map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
