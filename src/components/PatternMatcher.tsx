import { GitBranch, Target, Zap, BarChart3 } from 'lucide-react';
import type { HistoricalCase } from '../lib/supabase';

interface PatternMatcherProps {
  historicalData: HistoricalCase[];
  currentConditions: {
    humidity: number;
    precipitation72h: number;
    temperature: number;
  } | null;
}

interface Pattern {
  range: string;
  cases: number;
  count: number;
  match: boolean;
}

export function PatternMatcher({ historicalData, currentConditions }: PatternMatcherProps) {
  const analyzePatterns = (): Pattern[] => {
    if (!historicalData || historicalData.length === 0) return [];

    const humidityRanges = [
      { range: '70-75%', min: 70, max: 75 },
      { range: '75-80%', min: 75, max: 80 },
      { range: '80-85%', min: 80, max: 85 },
      { range: '85%+', min: 85, max: 100 },
    ];

    const humidityPatterns = humidityRanges.map(range => {
      const matchingDays = historicalData.filter(
        d => Number(d.humidity_avg_percent) >= range.min && Number(d.humidity_avg_percent) < range.max
      );
      const totalCases = matchingDays.reduce((sum, d) => sum + d.cases_reported, 0);

      return {
        range: `Humidity ${range.range}`,
        cases: totalCases,
        count: matchingDays.length,
        match: currentConditions
          ? Number(currentConditions.humidity) >= range.min && Number(currentConditions.humidity) < range.max
          : false,
      };
    });

    const rainfallRanges = [
      { range: '50-75mm', min: 50, max: 75 },
      { range: '75-100mm', min: 75, max: 100 },
      { range: '100-150mm', min: 100, max: 150 },
      { range: '150mm+', min: 150, max: 500 },
    ];

    const rainfallPatterns = rainfallRanges.map(range => {
      const matchingDays = historicalData.filter(
        d => Number(d.rainfall_3day_mm) >= range.min && Number(d.rainfall_3day_mm) < range.max
      );
      const totalCases = matchingDays.reduce((sum, d) => sum + d.cases_reported, 0);

      return {
        range: `Rainfall ${range.range}`,
        cases: totalCases,
        count: matchingDays.length,
        match: currentConditions
          ? Number(currentConditions.precipitation72h) >= range.min && Number(currentConditions.precipitation72h) < range.max
          : false,
      };
    });

    return [...humidityPatterns, ...rainfallPatterns];
  };

  const patterns = analyzePatterns();
  const maxCases = Math.max(...patterns.map(p => p.cases), 1);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-6">
        <GitBranch className="w-5 h-5 text-indigo-600" />
        <h3 className="text-lg font-semibold text-gray-800">Pattern Analysis</h3>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-4 h-4 text-gray-500" />
          <span className="text-sm text-gray-600">Historical outbreak correlations</span>
        </div>

        {patterns.map((pattern, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-lg border-2 transition-all ${
              pattern.match ? 'border-blue-500 bg-blue-50' : 'border-gray-200 bg-gray-50'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${pattern.match ? 'text-blue-700' : 'text-gray-700'}`}>
                {pattern.range}
              </span>
              <div className="flex items-center gap-2">
                {pattern.match && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-600 text-white text-xs rounded-full">
                    <Zap className="w-3 h-3" />
                    Current
                  </span>
                )}
                <span className="text-xs text-gray-500">{pattern.count} days</span>
              </div>
            </div>
            <div className="relative h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className={`absolute inset-y-0 left-0 rounded-full transition-all ${
                  pattern.match ? 'bg-blue-600' : 'bg-gray-400'
                }`}
                style={{ width: `${(pattern.cases / maxCases) * 100}%` }}
              />
            </div>
            <div className="flex justify-between mt-1 text-xs text-gray-500">
              <span>{pattern.cases} cases recorded</span>
            </div>
          </div>
        ))}
      </div>

      {!currentConditions && (
        <div className="mt-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
          <p className="text-sm text-yellow-700 flex items-center gap-2">
            <Zap className="w-4 h-4" />
            Fetching current weather data...
          </p>
        </div>
      )}

      {historicalData.length === 0 && (
        <div className="text-center py-6 text-gray-500">
          <BarChart3 className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No historical patterns available</p>
        </div>
      )}
    </div>
  );
}
