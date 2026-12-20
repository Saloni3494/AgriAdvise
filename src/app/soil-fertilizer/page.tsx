'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  FlaskConical,
  Leaf,
  Loader2,
  Sprout,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import {
  soilFertilizerSchema,
  type SoilFertilizerFormValues,
} from '@/lib/schema';
import {
  SOIL_TYPES,
  SUPPORTED_CROPS,
  type SoilAnalysisResult,
} from '@/lib/agri-data';
import { getSoilFertilizerPlan } from '@/app/actions';
import type { GenerateFertilizerPlanOutput } from '@/ai/flows/generate-fertilizer-plan';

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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const statusBadgeVariant = (status: string) => {
  if (status === 'Optimal' || status === 'High' || status === 'Excellent' || status === 'Good') {
    return 'default' as const;
  }
  if (status === 'Deficient' || status === 'Dry' || status === 'Low' || status === 'Acidic' || status === 'Poor') {
    return 'destructive' as const;
  }
  return 'secondary' as const;
};

export default function SoilFertilizerPage() {
  const [metrics, setMetrics] = useState<SoilAnalysisResult | null>(null);
  const [aiPlan, setAiPlan] = useState<GenerateFertilizerPlanOutput | null>(null);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SoilFertilizerFormValues>({
    resolver: zodResolver(soilFertilizerSchema),
    defaultValues: {
      crop: 'Wheat',
      region: 'Maharashtra',
      season: 'Rabi',
      soilType: 'Black',
      areaHectares: 2,
      nitrogen: 70,
      phosphorus: 35,
      potassium: 30,
      ph: 6.5,
      organicCarbon: 0.55,
      moisture: 48,
    },
  });

  async function onSubmit(values: SoilFertilizerFormValues) {
    setIsLoading(true);
    setError(null);
    setAiWarning(null);
    setAiPlan(null);

    const res = await getSoilFertilizerPlan(values);
    if (res.error) {
      setError(res.error);
      setMetrics(null);
    } else if (res.data) {
      setMetrics(res.data.metrics);
      setAiPlan(res.data.aiPlan ?? null);
      setAiWarning(res.data.aiWarning ?? null);
    }
    setIsLoading(false);
  }

  const chartData = metrics
    ? metrics.nutrients.map((n) => ({
        name: n.symbol,
        Current: n.current,
        Target: n.target,
      }))
    : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <FlaskConical className="h-8 w-8 text-primary" />
          Fertilizer &amp; Soil Intelligence
        </h1>
        <p className="text-muted-foreground mt-1">
          Analyze soil NPK, pH, organic carbon, and moisture to calculate baseline fertilizer doses and generate an AI-assisted nutrient schedule.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-8">
        <Card className="shadow-lg xl:col-span-2 h-fit">
          <CardHeader>
            <CardTitle className="text-xl">Soil Test Profile</CardTitle>
            <CardDescription>
              Enter lab soil test readings (kg/ha) or field estimates.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="crop"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Crop</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select crop" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SUPPORTED_CROPS.map((crop) => (
                              <SelectItem key={crop} value={crop}>
                                {crop}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="season"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Season</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select season" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Kharif">Kharif</SelectItem>
                            <SelectItem value="Rabi">Rabi</SelectItem>
                            <SelectItem value="Zaid">Zaid</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="region"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Region / State</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Maharashtra" {...field} />
                        </FormControl>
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select soil" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {SOIL_TYPES.map((soil) => (
                              <SelectItem key={soil} value={soil}>
                                {soil}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="areaHectares"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Field Area (hectares)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.1" min="0.1" {...field} />
                      </FormControl>
                      <FormDescription>Used to compute total field fertilizer quantities.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-3 gap-3">
                  <FormField
                    control={form.control}
                    name="nitrogen"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>N (kg/ha)</FormLabel>
                        <FormControl>
                          <Input type="number" step="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phosphorus"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>P (kg/ha)</FormLabel>
                        <FormControl>
                          <Input type="number" step="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="potassium"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>K (kg/ha)</FormLabel>
                        <FormControl>
                          <Input type="number" step="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <FormField
                    control={form.control}
                    name="ph"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Soil pH</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="organicCarbon"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Org. C (%)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.05" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="moisture"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Moisture (%)</FormLabel>
                        <FormControl>
                          <Input type="number" step="1" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button type="submit" disabled={isLoading} className="w-full">
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <BrainCircuit className="mr-2 h-4 w-4" />
                  )}
                  Analyze Soil &amp; Generate Plan
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="xl:col-span-3 space-y-6" role="status" aria-live="polite">
          {isLoading ? (
            <Card className="shadow-lg">
              <CardHeader>
                <Skeleton className="h-7 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-48 w-full" />
              </CardContent>
            </Card>
          ) : error ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : !metrics ? (
            <Card className="shadow-lg h-full min-h-[380px] flex flex-col items-center justify-center text-center bg-accent/30 border-dashed">
              <CardHeader>
                <CardTitle className="flex flex-col items-center gap-2 text-muted-foreground">
                  <Sprout className="h-12 w-12" />
                  Soil intelligence report awaits
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground max-w-md">
                  Submit your NPK, pH, organic carbon, and moisture readings to view nutrient balance charts, baseline Urea/DAP/MOP doses, and a tailored AI application schedule.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {aiWarning && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>AI Advisory Unavailable</AlertTitle>
                  <AlertDescription>{aiWarning}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <Card className="sm:col-span-2">
                  <CardHeader className="pb-2">
                    <CardDescription>Soil Health Index</CardDescription>
                    <CardTitle className="text-3xl flex items-center gap-2">
                      {metrics.soilHealthScore}/100
                      <Badge variant={statusBadgeVariant(metrics.rating)}>
                        {metrics.rating}
                      </Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Progress value={metrics.soilHealthScore} className="h-3" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>pH Balance</CardDescription>
                    <CardTitle className="text-2xl">{form.getValues('ph')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Badge variant={statusBadgeVariant(metrics.phStatus)}>
                      {metrics.phStatus}
                    </Badge>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardDescription>Organic / Moisture</CardDescription>
                    <CardTitle className="text-sm font-semibold space-y-1.5 pt-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">OC:</span>
                        <Badge variant={statusBadgeVariant(metrics.organicStatus)}>
                          {metrics.organicStatus}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Moist:</span>
                        <Badge variant={statusBadgeVariant(metrics.moistureStatus)}>
                          {metrics.moistureStatus}
                        </Badge>
                      </div>
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>

              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg">NPK Current vs. Crop Target (kg/ha)</CardTitle>
                  <CardDescription>{metrics.phGuidance}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                        <XAxis dataKey="name" />
                        <YAxis unit=" kg" />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="Current" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="Target" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {metrics.nutrients.map((n) => (
                      <div key={n.symbol} className="rounded-lg border p-3 bg-background">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm">{n.nutrient}</span>
                          <Badge variant={statusBadgeVariant(n.status)}>{n.status}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Current: {n.current} | Target: {n.target} kg/ha
                        </p>
                        {n.deficit > 0 && (
                          <p className="text-xs font-medium text-destructive mt-0.5">
                            Deficit: {n.deficit} kg/ha
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="text-lg">Baseline Fertilizer Dosage Estimate</CardTitle>
                  <CardDescription>
                    Deterministic NPK stoichiometric estimate for {form.getValues('areaHectares')} ha (confirm with local soil lab).
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {metrics.dosages.map((d) => (
                      <div key={d.product} className="rounded-lg border p-4 bg-card space-y-1">
                        <p className="font-semibold text-sm">{d.product}</p>
                        <p className="text-2xl font-bold text-primary">
                          {d.perHectareKg} <span className="text-sm font-normal text-muted-foreground">kg/ha</span>
                        </p>
                        <p className="text-xs font-medium">
                          Total field: {d.totalFieldKg} kg
                        </p>
                        <p className="text-xs text-muted-foreground">{d.purpose}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {aiPlan && (
                <Card className="shadow-md animate-in fade-in-50 duration-500">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Leaf className="h-5 w-5 text-primary" />
                      AI Precision Nutrient Plan
                    </CardTitle>
                    <CardDescription>{aiPlan.overallSummary}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Tabs defaultValue="schedule" className="w-full">
                      <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="schedule">Schedule</TabsTrigger>
                        <TabsTrigger value="organic">Organic &amp; Amendments</TabsTrigger>
                        <TabsTrigger value="tips">Actions &amp; Warnings</TabsTrigger>
                      </TabsList>

                      <TabsContent value="schedule" className="mt-4">
                        <div className="overflow-x-auto rounded-md border">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Stage</TableHead>
                                <TableHead>Timing</TableHead>
                                <TableHead>Fertilizer</TableHead>
                                <TableHead>Dose / ha</TableHead>
                                <TableHead>Method</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {aiPlan.fertilizerSchedule.map((row, idx) => (
                                <TableRow key={idx}>
                                  <TableCell className="font-medium">{row.stage}</TableCell>
                                  <TableCell>{row.timing}</TableCell>
                                  <TableCell>{row.fertilizer}</TableCell>
                                  <TableCell>{row.dosagePerHa}</TableCell>
                                  <TableCell className="text-muted-foreground">{row.applicationMethod}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </TabsContent>

                      <TabsContent value="organic" className="mt-4 space-y-4">
                        <div>
                          <h4 className="font-semibold text-sm mb-2">Organic Alternatives</h4>
                          <ul className="space-y-1.5 text-sm text-muted-foreground">
                            {aiPlan.organicAlternatives.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm mb-2">Soil Amendments &amp; Micronutrients</h4>
                          <ul className="space-y-1.5 text-sm text-muted-foreground">
                            {aiPlan.soilAmendments.map((item, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <Sprout className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </TabsContent>

                      <TabsContent value="tips" className="mt-4 space-y-4">
                        <div>
                          <h4 className="font-semibold text-sm mb-2">Priority Actions</h4>
                          <ul className="list-disc pl-5 text-sm space-y-1">
                            {aiPlan.priorityActions.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h4 className="font-semibold text-sm mb-2">Efficiency Tips</h4>
                          <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                            {aiPlan.efficiencyTips.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        {aiPlan.warnings.length > 0 && (
                          <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertTitle>Precautions</AlertTitle>
                            <AlertDescription>
                              <ul className="list-disc pl-4 space-y-1 mt-1">
                                {aiPlan.warnings.map((w, idx) => (
                                  <li key={idx}>{w}</li>
                                ))}
                              </ul>
                            </AlertDescription>
                          </Alert>
                        )}
                      </TabsContent>
                    </Tabs>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
