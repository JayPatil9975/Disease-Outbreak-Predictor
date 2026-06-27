import { useEffect, useState, useCallback } from 'react';
import { supabase, type MonitoredLocation, type HistoricalCase, type WeatherReading, type RiskAlert } from './lib/supabase';
import { fetchWeatherData, saveWeatherReading, calculateMosquitoRiskIndex } from './lib/weather';
import { calculateRiskAssessment, getActiveAlert, saveRiskAlert, acknowledgeAlert } from './lib/riskAnalysis';
import { DashboardHeader } from './components/DashboardHeader';
import { RiskGauge } from './components/RiskGauge';
import { WeatherDisplay } from './components/WeatherDisplay';
import { AlertPanel } from './components/AlertPanel';
import { TrendChart } from './components/TrendChart';
import { PatternMatcher } from './components/PatternMatcher';
import { ZipCodeBreakdown } from './components/ZipCodeBreakdown';
import { MethodologyCard } from './components/MethodologyCard';
import { MLPredictor } from './components/MLPredictor';
import { Activity, Database, Zap } from 'lucide-react';

function App() {
  const [location, setLocation] = useState<MonitoredLocation | null>(null);
  const [weather, setWeather] = useState<WeatherReading | null>(null);
  const [historicalData, setHistoricalData] = useState<HistoricalCase[]>([]);
  const [activeAlert, setActiveAlert] = useState<RiskAlert | null>(null);
  const [riskAssessment, setRiskAssessment] = useState<{
    riskScore: number;
    riskLevel: 'low' | 'moderate' | 'high' | 'critical';
    patternMatch: number;
    expectedCasesMin: number;
    expectedCasesMax: number;
    recommendations: string[];
  } | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data: locations, error: locationError } = await supabase
        .from('monitored_locations')
        .select('*')
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (locationError) throw locationError;
      if (!locations) {
        setError('No monitored locations found');
        setIsLoading(false);
        return;
      }

      const currentLocation = locations as MonitoredLocation;
      setLocation(currentLocation);

      const { data: historical } = await supabase
        .from('historical_cases')
        .select('*')
        .eq('location_id', currentLocation.id)
        .order('case_date', { ascending: false })
        .limit(500);

      setHistoricalData((historical || []) as HistoricalCase[]);

      const liveWeather = await fetchWeatherData(
        currentLocation.latitude,
        currentLocation.longitude,
        currentLocation.timezone
      );

      let currentWeather: WeatherReading | null = null;

      if (liveWeather) {
        const mosquitoIndex = calculateMosquitoRiskIndex(
          liveWeather.humidity,
          liveWeather.precipitation72h,
          liveWeather.temperature
        );

        const savedWeather = await saveWeatherReading(currentLocation.id, {
          ...liveWeather,
          time: new Date().toISOString(),
        });

        if (savedWeather) {
          currentWeather = {
            ...savedWeather,
            mosquito_risk_index: mosquitoIndex,
          } as WeatherReading;
        } else {
          currentWeather = {
            id: 'temp',
            location_id: currentLocation.id,
            reading_time: new Date().toISOString(),
            temperature_c: liveWeather.temperature,
            humidity_percent: liveWeather.humidity,
            precipitation_24h_mm: liveWeather.precipitation24h,
            precipitation_72h_mm: liveWeather.precipitation72h,
            wind_speed_kmh: liveWeather.windspeed,
            weather_code: liveWeather.weathercode,
            mosquito_risk_index: mosquitoIndex,
            created_at: new Date().toISOString(),
          };
        }
      }

      setWeather(currentWeather);

      if (currentWeather) {
        const assessment = await calculateRiskAssessment(currentLocation.id, {
          humidity: Number(currentWeather.humidity_percent),
          precipitation72h: Number(currentWeather.precipitation_72h_mm),
          temperature: Number(currentWeather.temperature_c),
        });

        setRiskAssessment({
          riskScore: assessment.riskScore,
          riskLevel: assessment.riskLevel,
          patternMatch: assessment.patternMatch,
          expectedCasesMin: assessment.expectedCasesMin,
          expectedCasesMax: assessment.expectedCasesMax,
          recommendations: assessment.recommendations,
        });

        const existingAlert = await getActiveAlert(currentLocation.id);

        if (!existingAlert && assessment.riskScore >= 50) {
          const newAlert = await saveRiskAlert(currentLocation.id, assessment);
          if (newAlert) {
            setActiveAlert(newAlert);
          }
        } else if (existingAlert) {
          setActiveAlert(existingAlert);
        } else {
          setActiveAlert(null);
        }
      }

      setLastUpdate(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleAcknowledge = async () => {
    if (!activeAlert) return;
    const success = await acknowledgeAlert(activeAlert.id);
    if (success) {
      setActiveAlert({ ...activeAlert, acknowledged_at: new Date().toISOString() });
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <DashboardHeader
        location={location}
        lastUpdate={lastUpdate}
        onRefresh={fetchAllData}
        isLoading={isLoading}
      />

      <main className="max-w-7xl mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-1">
            <RiskGauge
              riskScore={riskAssessment?.riskScore || 0}
              riskLevel={riskAssessment?.riskLevel || 'low'}
              patternMatch={riskAssessment?.patternMatch || 0}
            />

            {riskAssessment && riskAssessment.expectedCasesMax > 0 && (
              <div className="mt-4 bg-white rounded-xl p-4 shadow-sm border border-gray-200">
                <div className="flex items-center gap-2 mb-3">
                  <Activity className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-800">Predicted Cases</h3>
                </div>
                <p className="text-3xl font-bold text-gray-900">
                  {riskAssessment.expectedCasesMin} - {riskAssessment.expectedCasesMax}
                </p>
                <p className="text-sm text-gray-500 mt-1">Expected cases in next 48-72 hours</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2">
            <WeatherDisplay weather={weather} isLoading={isLoading} />

            {activeAlert && (
              <div className="mt-6">
                <AlertPanel alert={activeAlert} onAcknowledge={handleAcknowledge} />
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <TrendChart historicalData={historicalData} />
          </div>
          <div className="lg:col-span-1">
            <ZipCodeBreakdown historicalData={historicalData} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PatternMatcher
            historicalData={historicalData}
            currentConditions={weather ? {
              humidity: Number(weather.humidity_percent),
              precipitation72h: Number(weather.precipitation_72h_mm),
              temperature: Number(weather.temperature_c),
            } : null}
          />
          <MLPredictor
            currentConditions={weather ? {
              humidity: Number(weather.humidity_percent),
              precipitation72h: Number(weather.precipitation_72h_mm),
              temperature: Number(weather.temperature_c),
            } : null}
          />
        </div>

        <div className="mt-6">
          <MethodologyCard />
        </div>

        {riskAssessment && riskAssessment.recommendations.length > 0 && !activeAlert && (
          <div className="mt-6 bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-6 border border-amber-200">
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-5 h-5 text-amber-600" />
              <h3 className="text-lg font-semibold text-gray-800">Action Recommendations</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {riskAssessment.recommendations.map((rec, idx) => (
                <div key={idx} className="flex items-start gap-2 p-3 bg-white/60 rounded-lg">
                  <span className="flex-shrink-0 w-6 h-6 bg-amber-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
                    {idx + 1}
                  </span>
                  <p className="text-sm text-gray-700">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 bg-white rounded-xl p-4 shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Database className="w-4 h-4" />
            <span>
              Using historical data from {historicalData.length} outbreak records
              {historicalData.length > 0 && (
                <span>
                  {' '}({new Date(historicalData[historicalData.length - 1]?.case_date).getFullYear()} - {new Date(historicalData[0]?.case_date).getFullYear()})
                </span>
              )}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
