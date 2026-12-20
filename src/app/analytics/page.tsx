'use client';

import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BrainCircuit,
  Download,
  Loader2,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';

import {
  exportAgriCsv,
  parseAgriCsv,
  pearsonCorrelation,
  REFERENCE_AGRI_DATASET,
  type AgriRecord,
} from '@/lib/agri-data';
import { getAnalyticsInsight } from '@/app/actions';
import type { AnalyzeAgriDataOutput } from '@/ai/flows/analyze-agri-data';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function AnalyticsPage() {
  const [records, setRecords] = useState<AgriRecord[]>(REFERENCE_AGRI_DATASET);
  const [datasetSource, setDatasetSource] = useState<string>('Reference Dataset (Demo)');
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [selectedSeason, setSelectedSeason] = useState<string>('ALL');
  const [selectedCrop, setSelectedCrop] = useState<string>('ALL');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [insight, setInsight] = useState<AnalyzeAgriDataOutput | null>(null);
  const [insightError, setInsightError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);

  const regions = useMemo(
    () => Array.from(new Set(records.map((r) => r.region))).sort(),
    [records]
  );
  const crops = useMemo(
    () => Array.from(new Set(records.map((r) => r.crop))).sort(),
    [records]
  );

  const filtered = useMemo(
    () =>
      records.filter((r) => {
        if (selectedRegion !== 'ALL' && r.region !== selectedRegion) return false;
        if (selectedSeason !== 'ALL' && r.season !== selectedSeason) return false;
        if (selectedCrop !== 'ALL' && r.crop !== selectedCrop) return false;
        return true;
      }),
    [records, selectedRegion, selectedSeason, selectedCrop]
  );

  const stats = useMemo(() => {
    if (filtered.length === 0) {
      return {
        avgYield: 0,
        avgRainfall: 0,
        avgSoilHealth: 0,
        avgRoi: 0,
        rainYieldCorr: 0,
        soilYieldCorr: 0,
        byCrop: [] as Array<{ crop: string; avgYield: number; avgRoiPct: number }>,
        byRegion: [] as Array<{ region: string; avgYield: number; avgSoilHealth: number }>,
        byYearSeason: [] as Array<{ period: string; avgYield: number; avgSoilHealth: number }>,
      };
    }

    const round = (v: number) => Math.round(v * 100) / 100;
    const avgYield = round(filtered.reduce((s, r) => s + r.yieldTHa, 0) / filtered.length);
    const avgRainfall = Math.round(
      filtered.reduce((s, r) => s + r.rainfallMm, 0) / filtered.length
    );
    const avgSoilHealth = Math.round(
      filtered.reduce((s, r) => s + r.soilHealthIndex, 0) / filtered.length
    );
    const avgRoi = Math.round(filtered.reduce((s, r) => s + r.roiPct, 0) / filtered.length);

    const rainYieldCorr = pearsonCorrelation(
      filtered.map((r) => r.rainfallMm),
      filtered.map((r) => r.yieldTHa)
    );
    const soilYieldCorr = pearsonCorrelation(
      filtered.map((r) => r.soilHealthIndex),
      filtered.map((r) => r.yieldTHa)
    );

    const cropMap = new Map<string, { sumY: number; sumRoi: number; count: number }>();
    const regionMap = new Map<string, { sumY: number; sumSoil: number; count: number }>();
    const periodMap = new Map<string, { sumY: number; sumSoil: number; count: number }>();

    for (const r of filtered) {
      const c = cropMap.get(r.crop) ?? { sumY: 0, sumRoi: 0, count: 0 };
      c.sumY += r.yieldTHa;
      c.sumRoi += r.roiPct;
      c.count += 1;
      cropMap.set(r.crop, c);

      const rg = regionMap.get(r.region) ?? { sumY: 0, sumSoil: 0, count: 0 };
      rg.sumY += r.yieldTHa;
      rg.sumSoil += r.soilHealthIndex;
      rg.count += 1;
      regionMap.set(r.region, rg);

      const key = `${r.year} ${r.season}`;
      const p = periodMap.get(key) ?? { sumY: 0, sumSoil: 0, count: 0 };
      p.sumY += r.yieldTHa;
      p.sumSoil += r.soilHealthIndex;
      p.count += 1;
      periodMap.set(key, p);
    }

    const byCrop = Array.from(cropMap.entries())
      .map(([crop, v]) => ({
        crop,
        avgYield: round(v.sumY / v.count),
        avgRoiPct: Math.round(v.sumRoi / v.count),
      }))
      .sort((a, b) => b.avgYield - a.avgYield);

    const byRegion = Array.from(regionMap.entries())
      .map(([region, v]) => ({
        region,
        avgYield: round(v.sumY / v.count),
        avgSoilHealth: Math.round(v.sumSoil / v.count),
      }))
      .sort((a, b) => b.avgYield - a.avgYield);

    const seasonOrder: Record<string, number> = { Kharif: 1, Rabi: 2, Zaid: 3 };
    const byYearSeason = Array.from(periodMap.entries())
      .map(([period, v]) => ({
        period,
        avgYield: round(v.sumY / v.count),
        avgSoilHealth: Math.round(v.sumSoil / v.count),
      }))
      .sort((a, b) => {
        const [ya, sa] = a.period.split(' ');
        const [yb, sb] = b.period.split(' ');
        return Number(ya) - Number(yb) || (seasonOrder[sa] ?? 9) - (seasonOrder[sb] ?? 9);
      });

    return {
      avgYield,
      avgRainfall,
      avgSoilHealth,
      avgRoi,
      rainYieldCorr,
      soilYieldCorr,
      byCrop,
      byRegion,
      byYearSeason,
    };
  }, [filtered]);

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setInsight(null);

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseAgriCsv(text);
      if (parsed.error) {
        setUploadError(parsed.error);
      } else {
        setRecords(parsed.rows);
        setDatasetSource(`Uploaded CSV: ${file.name}`);
        setSelectedRegion('ALL');
        setSelectedSeason('ALL');
        setSelectedCrop('ALL');
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    setRecords(REFERENCE_AGRI_DATASET);
    setDatasetSource('Reference Dataset (Demo)');
    setSelectedRegion('ALL');
    setSelectedSeason('ALL');
    setSelectedCrop('ALL');
    setUploadError(null);
    setInsight(null);
    setInsightError(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleExportCsv = () => {
    const csv = exportAgriCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'agriadvise-filtered-data.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateInsight = async () => {
    if (filtered.length === 0) return;
    setIsAnalyzing(true);
    setInsightError(null);
    setInsight(null);

    const filtersSummary = `Region: ${selectedRegion}, Season: ${selectedSeason}, Crop: ${selectedCrop}`;
    const res = await getAnalyticsInsight({
      datasetSource,
      filtersSummary,
      recordCount: filtered.length,
      averageYieldTHa: stats.avgYield,
      averageRainfallMm: stats.avgRainfall,
      averageSoilHealth: stats.avgSoilHealth,
      rainfallYieldCorrelation: stats.rainYieldCorr,
      topCrops: stats.byCrop.slice(0, 5),
      topRegions: stats.byRegion.slice(0, 5).map((r) => ({
        region: r.region,
        avgYield: r.avgYield,
      })),
    });

    if (res.error) setInsightError(res.error);
    else if (res.data) setInsight(res.data);

    setIsAnalyzing(false);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <BarChart3 className="h-8 w-8 text-primary" />
            Agricultural Data Analysis
          </h1>
          <p className="text-muted-foreground mt-1">
            Explore crop yield, rainfall, soil health, and ROI trends across regions and seasons—or upload your own CSV dataset.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={datasetSource.startsWith('Uploaded') ? 'default' : 'secondary'}>
            {datasetSource}
          </Badge>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleCsvUpload}
          />
          <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="mr-2 h-4 w-4" />
            Upload CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="ghost" size="sm" onClick={handleReset}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      </div>

      {uploadError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>CSV Upload Error</AlertTitle>
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      )}

      <Card className="shadow-sm">
        <CardContent className="pt-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Region</label>
            <Select value={selectedRegion} onValueChange={setSelectedRegion}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Regions</SelectItem>
                {regions.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Season</label>
            <Select value={selectedSeason} onValueChange={setSelectedSeason}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Seasons</SelectItem>
                <SelectItem value="Kharif">Kharif</SelectItem>
                <SelectItem value="Rabi">Rabi</SelectItem>
                <SelectItem value="Zaid">Zaid</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Crop</label>
            <Select value={selectedCrop} onValueChange={setSelectedCrop}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Crops</SelectItem>
                {crops.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            onClick={handleGenerateInsight}
            disabled={isAnalyzing || filtered.length === 0}
            className="w-full"
          >
            {isAnalyzing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <BrainCircuit className="mr-2 h-4 w-4" />
            )}
            AI Data Insights
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Records Analyzed</CardDescription>
            <CardTitle className="text-3xl">{filtered.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Avg ROI: {stats.avgRoi}%
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Yield</CardDescription>
            <CardTitle className="text-3xl">{stats.avgYield} <span className="text-base font-normal text-muted-foreground">t/ha</span></CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Top: {stats.byCrop[0]?.crop ?? '—'}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg Soil Health</CardDescription>
            <CardTitle className="text-3xl">{stats.avgSoilHealth}<span className="text-base font-normal text-muted-foreground">/100</span></CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Soil–Yield r: {stats.soilYieldCorr}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg Rainfall</CardDescription>
            <CardTitle className="text-3xl">{stats.avgRainfall} <span className="text-base font-normal text-muted-foreground">mm</span></CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground flex items-center gap-1">
            <TrendingUp className="h-3.5 w-3.5" />
            Rain–Yield r: {stats.rainYieldCorr}
          </CardContent>
        </Card>
      </div>

      {insightError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>AI Insight Error</AlertTitle>
          <AlertDescription>{insightError}</AlertDescription>
        </Alert>
      )}

      {insight && (
        <Card className="shadow-md border-primary/40 animate-in fade-in-50 duration-500">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Sparkles className="h-5 w-5 text-primary" />
              AI Analytical Summary
            </CardTitle>
            <CardDescription>{insight.executiveSummary}</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div>
              <h4 className="font-semibold mb-2">Key Patterns</h4>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                {insight.keyPatterns.map((p, idx) => (
                  <li key={idx}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Recommendations</h4>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                {insight.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
            <p className="md:col-span-2 text-xs text-muted-foreground border-t pt-3">
              <strong>Data note:</strong> {insight.dataCaveat}
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Average Yield by Crop (t/ha)</CardTitle>
            <CardDescription>Filtered crop productivity comparison.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byCrop}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                <XAxis dataKey="crop" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="avgYield" name="Avg Yield (t/ha)" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardHeader>
            <CardTitle className="text-lg">Rainfall vs. Yield Correlation</CardTitle>
            <CardDescription>Each dot represents a field/season record (r = {stats.rainYieldCorr}).</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                <XAxis type="number" dataKey="rainfallMm" name="Rainfall" unit=" mm" />
                <YAxis type="number" dataKey="yieldTHa" name="Yield" unit=" t/ha" />
                <ZAxis type="number" dataKey="soilHealthIndex" range={[40, 200]} name="Soil Index" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Records" data={filtered} fill="hsl(var(--chart-3))" />
              </ScatterChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Seasonal Trend (Yield &amp; Soil Health Index)</CardTitle>
          <CardDescription>Aggregated across seasons and years.</CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats.byYearSeason}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
              <XAxis dataKey="period" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" domain={[0, 100]} />
              <Tooltip />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="avgYield"
                name="Avg Yield (t/ha)"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="avgSoilHealth"
                name="Soil Health Index"
                stroke="hsl(var(--chart-3))"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Records Table</CardTitle>
          <CardDescription>
            CSV upload supports columns: <code>region,season,year,crop,soilType,rainfallMm,avgTempC,fertilizerKgHa,yieldTHa,soilHealthIndex,roiPct</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto max-h-96 rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Region</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Crop</TableHead>
                  <TableHead>Soil</TableHead>
                  <TableHead className="text-right">Rain (mm)</TableHead>
                  <TableHead className="text-right">Fert (kg/ha)</TableHead>
                  <TableHead className="text-right">Yield (t/ha)</TableHead>
                  <TableHead className="text-right">Soil Idx</TableHead>
                  <TableHead className="text-right">ROI (%)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.region}</TableCell>
                    <TableCell>{r.year} {r.season}</TableCell>
                    <TableCell>{r.crop}</TableCell>
                    <TableCell>{r.soilType}</TableCell>
                    <TableCell className="text-right">{r.rainfallMm}</TableCell>
                    <TableCell className="text-right">{r.fertilizerKgHa}</TableCell>
                    <TableCell className="text-right font-semibold">{r.yieldTHa}</TableCell>
                    <TableCell className="text-right">{r.soilHealthIndex}</TableCell>
                    <TableCell className="text-right">{r.roiPct}%</TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                      No records match the current filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
