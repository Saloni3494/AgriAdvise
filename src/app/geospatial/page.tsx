'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BrainCircuit,
  CloudRain,
  Compass,
  Droplets,
  ExternalLink,
  Loader2,
  MapPin,
  Mountain,
  Satellite,
  Search,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import {
  fetchLocationAndWeather,
  getGeospatialAdvisory,
  type LiveWeatherResult,
} from '@/app/actions';
import type { GeospatialAdvisoryFlowOutput } from '@/ai/flows/generate-geospatial-advisory';
import {
  computeVegetationIndices,
  PRESET_LOCATIONS,
  SOIL_TYPES,
  SPECTRAL_PRESETS,
  SUPPORTED_CROPS,
} from '@/lib/agri-data';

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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';

const priorityBadge = (priority: 'High' | 'Medium' | 'Low') => {
  if (priority === 'High') return 'destructive' as const;
  if (priority === 'Medium') return 'default' as const;
  return 'secondary' as const;
};

const indexBadgeVariant = (status: string) => {
  if (status === 'Dense / Healthy' || status === 'Well Hydrated') return 'default' as const;
  if (status === 'Sparse / Stressed' || status === 'Water Stress Risk' || status === 'Bare Soil / Water') {
    return 'destructive' as const;
  }
  return 'secondary' as const;
};

export default function GeospatialPage() {
  const [locationQuery, setLocationQuery] = useState('Pune');
  const [crop, setCrop] = useState('Sugarcane');
  const [soilType, setSoilType] = useState('Black');

  const [weather, setWeather] = useState<LiveWeatherResult | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);

  // Remote sensing surface reflectance bands (0–1)
  const [activePresetId, setActivePresetId] = useState<string>('healthy');
  const [redBand, setRedBand] = useState(0.05);
  const [nirBand, setNirBand] = useState(0.56);
  const [greenBand, setGreenBand] = useState(0.08);
  const [swirBand, setSwirBand] = useState(0.16);

  const [advisory, setAdvisory] = useState<GeospatialAdvisoryFlowOutput | null>(null);
  const [advisoryError, setAdvisoryError] = useState<string | null>(null);
  const [isGeneratingAdvisory, setIsGeneratingAdvisory] = useState(false);

  const indices = useMemo(
    () =>
      computeVegetationIndices({
        red: redBand,
        nir: nirBand,
        green: greenBand,
        swir: swirBand,
      }),
    [redBand, nirBand, greenBand, swirBand]
  );

  const spectralChartData = [
    { name: 'Green (B3)', Reflectance: greenBand },
    { name: 'Red (B4)', Reflectance: redBand },
    { name: 'NIR (B8)', Reflectance: nirBand },
    { name: 'SWIR (B11)', Reflectance: swirBand },
  ];

  const handleApplySpectralPreset = (presetId: string) => {
    const preset = SPECTRAL_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    setRedBand(preset.red);
    setNirBand(preset.nir);
    setGreenBand(preset.green);
    setSwirBand(preset.swir);
  };

  const handleFetchWeather = async (params: {
    locationQuery?: string;
    latitude?: number;
    longitude?: number;
    overrideCrop?: string;
    overrideSoil?: string;
  }) => {
    setIsFetchingWeather(true);
    setWeatherError(null);
    setAdvisory(null);
    setAdvisoryError(null);

    if (params.overrideCrop) setCrop(params.overrideCrop);
    if (params.overrideSoil) setSoilType(params.overrideSoil);
    if (params.locationQuery) setLocationQuery(params.locationQuery);

    const res = await fetchLocationAndWeather({
      locationQuery: params.locationQuery,
      latitude: params.latitude,
      longitude: params.longitude,
    });
    if (res.error) {
      setWeatherError(res.error);
      setWeather(null);
    } else if (res.data) {
      setWeather(res.data);
    }
    setIsFetchingWeather(false);
  };

  const handleGenerateAdvisory = async () => {
    if (!weather) return;
    setIsGeneratingAdvisory(true);
    setAdvisoryError(null);
    setAdvisory(null);

    const res = await getGeospatialAdvisory({
      locationName: [weather.locationName, weather.adminRegion].filter(Boolean).join(', '),
      latitude: weather.latitude,
      longitude: weather.longitude,
      crop,
      soilType,
      redBand,
      nirBand,
      greenBand,
      swirBand,
      weather: {
        temperatureC: weather.current.temperatureC,
        humidityPct: weather.current.humidityPct,
        windSpeedKmh: weather.current.windSpeedKmh,
        precipitation7dMm: weather.totals7d.precipitationMm,
        evapotranspiration7dMm: weather.totals7d.evapotranspirationMm,
        soilMoisturePct: weather.current.soilMoisturePct,
        soilTemperatureC: weather.current.soilTemperatureC,
        elevationM: weather.elevationM,
      },
    });

    if (res.error) setAdvisoryError(res.error);
    else if (res.data) setAdvisory(res.data.advisory);
    setIsGeneratingAdvisory(false);
  };

  const mapEmbedUrl = weather
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${weather.longitude - 0.08}%2C${
        weather.latitude - 0.05
      }%2C${weather.longitude + 0.08}%2C${weather.latitude + 0.05}&layer=mapnik&marker=${
        weather.latitude
      }%2C${weather.longitude}`
    : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Satellite className="h-8 w-8 text-primary" />
          Geospatial AI &amp; Remote Sensing
        </h1>
        <p className="text-muted-foreground mt-1">
          Combine live location-specific weather, evapotranspiration (ET₀), and surface soil telemetry (Open-Meteo API) with spectral vegetation indices (NDVI, SAVI, NDWI, NDMI).
        </p>
      </div>

      <Card className="shadow-md">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Field Location &amp; Live Weather Telemetry
          </CardTitle>
          <CardDescription>
            Search any village, city, or district—or select a preset farming region below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2 flex gap-2">
              <Input
                value={locationQuery}
                onChange={(e) => setLocationQuery(e.target.value)}
                placeholder="Enter district or city (e.g., Nashik)"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleFetchWeather({ locationQuery });
                }}
              />
              <Button
                onClick={() => handleFetchWeather({ locationQuery })}
                disabled={isFetchingWeather || !locationQuery.trim()}
              >
                {isFetchingWeather ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                Fetch Weather
              </Button>
            </div>

            <Select value={crop} onValueChange={setCrop}>
              <SelectTrigger>
                <SelectValue placeholder="Crop" />
              </SelectTrigger>
              <SelectContent>
                {SUPPORTED_CROPS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={soilType} onValueChange={setSoilType}>
              <SelectTrigger>
                <SelectValue placeholder="Soil" />
              </SelectTrigger>
              <SelectContent>
                {SOIL_TYPES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_LOCATIONS.map((loc) => (
              <Button
                key={loc.name}
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                disabled={isFetchingWeather}
                onClick={() =>
                  handleFetchWeather({
                    locationQuery: `${loc.name}, ${loc.state}`,
                    latitude: loc.latitude,
                    longitude: loc.longitude,
                    overrideCrop: loc.defaultCrop,
                    overrideSoil: loc.defaultSoil,
                  })
                }
              >
                <Compass className="mr-1 h-3 w-3" />
                {loc.name}
              </Button>
            ))}
          </div>

          {weatherError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Weather Fetch Error</AlertTitle>
              <AlertDescription>{weatherError}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {weather && (
        <div className="space-y-6 animate-in fade-in-50 duration-500">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">Live: Open-Meteo API</Badge>
              <Badge variant="outline">
                {weather.locationName}
                {weather.adminRegion ? `, ${weather.adminRegion}` : ''}
              </Badge>
              <Badge variant="secondary">
                {weather.latitude}, {weather.longitude}
              </Badge>
              {weather.elevationM !== null && (
                <Badge variant="outline" className="gap-1">
                  <Mountain className="h-3 w-3" />
                  {weather.elevationM} m
                </Badge>
              )}
            </div>
            <a
              href={`https://www.openstreetmap.org/?mlat=${weather.latitude}&mlon=${weather.longitude}#map=12/${weather.latitude}/${weather.longitude}`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              Open Full Map <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card>
              <CardHeader className="p-4 pb-1">
                <CardDescription className="flex items-center gap-1 text-xs">
                  <Thermometer className="h-3.5 w-3.5" /> Temp
                </CardDescription>
                <CardTitle className="text-2xl">{weather.current.temperatureC}°C</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="p-4 pb-1">
                <CardDescription className="flex items-center gap-1 text-xs">
                  <Droplets className="h-3.5 w-3.5" /> Humidity
                </CardDescription>
                <CardTitle className="text-2xl">{weather.current.humidityPct}%</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="p-4 pb-1">
                <CardDescription className="flex items-center gap-1 text-xs">
                  <Wind className="h-3.5 w-3.5" /> Wind
                </CardDescription>
                <CardTitle className="text-2xl">{weather.current.windSpeedKmh} <span className="text-xs font-normal">km/h</span></CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="p-4 pb-1">
                <CardDescription className="flex items-center gap-1 text-xs">
                  <CloudRain className="h-3.5 w-3.5" /> 7d Rain
                </CardDescription>
                <CardTitle className="text-2xl">{weather.totals7d.precipitationMm} <span className="text-xs font-normal">mm</span></CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="p-4 pb-1">
                <CardDescription className="text-xs">7d ET₀</CardDescription>
                <CardTitle className="text-2xl">{weather.totals7d.evapotranspirationMm} <span className="text-xs font-normal">mm</span></CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="p-4 pb-1">
                <CardDescription className="text-xs">Soil Moist (0–7cm)</CardDescription>
                <CardTitle className="text-2xl">
                  {weather.current.soilMoisturePct !== null
                    ? `${weather.current.soilMoisturePct}%`
                    : 'N/A'}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-lg">7-Day Rainfall vs. ET₀ &amp; Max Temp</CardTitle>
                <CardDescription>
                  Water balance: <strong>{weather.totals7d.waterBalanceMm > 0 ? `+${weather.totals7d.waterBalanceMm}` : weather.totals7d.waterBalanceMm} mm</strong> (Rain − ET₀)
                </CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={weather.daily}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="mm" />
                    <YAxis yAxisId="temp" orientation="right" />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="mm" dataKey="precipitationMm" name="Rain (mm)" fill="hsl(var(--primary))" />
                    <Bar yAxisId="mm" dataKey="et0Mm" name="ET₀ (mm)" fill="hsl(var(--chart-3))" />
                    <Line yAxisId="temp" type="monotone" dataKey="tempMaxC" name="Max Temp (°C)" stroke="hsl(var(--destructive))" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-md overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Field Map View (OpenStreetMap)</CardTitle>
                <CardDescription>Centered on {weather.latitude}, {weather.longitude}</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {mapEmbedUrl && (
                  <iframe
                    title="Field Location Map"
                    src={mapEmbedUrl}
                    className="w-full h-64 border-t"
                    loading="lazy"
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Satellite className="h-5 w-5 text-primary" />
                Remote Sensing Vegetation Index Calculator (Sentinel-2 Bands)
              </CardTitle>
              <CardDescription>
                Adjust surface reflectance bands (0–1) or choose a preset canopy profile to compute NDVI, SAVI, NDWI, and NDMI.
              </CardDescription>
            </div>
            <Badge variant="outline">Preset / User Band Inputs (No Live Satellite Key)</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {SPECTRAL_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                size="sm"
                variant={activePresetId === preset.id ? 'default' : 'outline'}
                onClick={() => handleApplySpectralPreset(preset.id)}
              >
                {preset.label}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">Green (B3 — 560 nm)</span>
                  <span className="text-muted-foreground">{greenBand.toFixed(2)}</span>
                </div>
                <Slider
                  value={[greenBand]}
                  min={0}
                  max={1}
                  step={0.01}
                  onValueChange={([v]) => {
                    setActivePresetId('custom');
                    setGreenBand(v);
                  }}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">Red (B4 — 665 nm)</span>
                  <span className="text-muted-foreground">{redBand.toFixed(2)}</span>
                </div>
                <Slider
                  value={[redBand]}
                  min={0}
                  max={1}
                  step={0.01}
                  onValueChange={([v]) => {
                    setActivePresetId('custom');
                    setRedBand(v);
                  }}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">NIR (B8 — 842 nm)</span>
                  <span className="text-muted-foreground">{nirBand.toFixed(2)}</span>
                </div>
                <Slider
                  value={[nirBand]}
                  min={0}
                  max={1}
                  step={0.01}
                  onValueChange={([v]) => {
                    setActivePresetId('custom');
                    setNirBand(v);
                  }}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">SWIR (B11 — 1610 nm)</span>
                  <span className="text-muted-foreground">{swirBand.toFixed(2)}</span>
                </div>
                <Slider
                  value={[swirBand]}
                  min={0}
                  max={1}
                  step={0.01}
                  onValueChange={([v]) => {
                    setActivePresetId('custom');
                    setSwirBand(v);
                  }}
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3 bg-background">
                  <p className="text-xs text-muted-foreground">NDVI (Vigor)</p>
                  <p className="text-2xl font-bold text-primary">{indices.ndvi}</p>
                  <Badge variant={indexBadgeVariant(indices.canopyStatus)} className="mt-1">
                    {indices.canopyStatus}
                  </Badge>
                </div>
                <div className="rounded-lg border p-3 bg-background">
                  <p className="text-xs text-muted-foreground">NDMI (Canopy Moisture)</p>
                  <p className="text-2xl font-bold text-primary">{indices.ndmi}</p>
                  <Badge variant={indexBadgeVariant(indices.moistureStatus)} className="mt-1">
                    {indices.moistureStatus}
                  </Badge>
                </div>
                <div className="rounded-lg border p-3 bg-background">
                  <p className="text-xs text-muted-foreground">SAVI (Soil-Adjusted)</p>
                  <p className="text-2xl font-bold">{indices.savi}</p>
                </div>
                <div className="rounded-lg border p-3 bg-background">
                  <p className="text-xs text-muted-foreground">NDWI (Water Index)</p>
                  <p className="text-2xl font-bold">{indices.ndwi}</p>
                </div>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={spectralChartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 1]} />
                    <Tooltip />
                    <Bar dataKey="Reflectance" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t pt-4">
            <p className="text-xs text-muted-foreground">
              {weather
                ? `Ready to synthesize live Open-Meteo weather for ${weather.locationName} with NDVI ${indices.ndvi} & NDMI ${indices.ndmi}.`
                : 'Fetch live location weather above to enable the combined AI geospatial advisory.'}
            </p>
            <Button
              onClick={handleGenerateAdvisory}
              disabled={!weather || isGeneratingAdvisory}
            >
              {isGeneratingAdvisory ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <BrainCircuit className="mr-2 h-4 w-4" />
              )}
              Generate AI Field Advisory
            </Button>
          </div>
        </CardContent>
      </Card>

      {advisoryError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Advisory Error</AlertTitle>
          <AlertDescription>{advisoryError}</AlertDescription>
        </Alert>
      )}

      {advisory && (
        <Card className="shadow-lg border-primary/40 animate-in fade-in-50 duration-500">
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-primary" />
              AI Geospatial &amp; Remote Sensing Advisory
            </CardTitle>
            <CardDescription>{advisory.fieldHealthSummary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="rounded-lg border p-4 bg-background space-y-1">
                <h4 className="font-semibold">Stress Assessment</h4>
                <p className="text-muted-foreground">{advisory.stressAssessment}</p>
              </div>
              <div className="rounded-lg border p-4 bg-background space-y-1">
                <h4 className="font-semibold">Irrigation Advice</h4>
                <p className="text-muted-foreground">{advisory.irrigationAdvice}</p>
              </div>
              <div className="rounded-lg border p-4 bg-background space-y-1">
                <h4 className="font-semibold">Weather Disease Risk</h4>
                <p className="text-muted-foreground">{advisory.diseaseWeatherRisk}</p>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-3">Prioritized Action Plan</h4>
              <div className="space-y-2.5">
                {advisory.actionPlan.map((step, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-start gap-2 rounded-lg border p-3 bg-card"
                  >
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge variant={priorityBadge(step.priority)}>{step.priority}</Badge>
                      <span className="text-xs text-muted-foreground">{step.timeframe}</span>
                    </div>
                    <div className="text-sm">
                      <p className="font-medium">{step.action}</p>
                      <p className="text-xs text-muted-foreground">{step.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
