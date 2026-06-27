import { useEffect, useState } from 'react';
import { TrendingUp, Users, Activity, AlertCircle } from 'lucide-react';
import type { HistoricalCase } from '../lib/supabase';

interface TrendChartProps {
  historicalData: HistoricalCase[];
}

interface MonthlyData {
  month: string;
  year: number;
  cases: number;
  hospitalizations: number;
}

export function TrendChart({ historicalData }: TrendChartProps) {
  const [viewMode, setViewMode] = useState<'cases' | 'hospitalizations'>('cases');
  const [chartData, setChartData] = useState<MonthlyData[]>([]);

  useEffect(() => {
    if (!historicalData || historicalData.length === 0) return;

    const monthlyMap = new Map<string, { cases: number; hospitalizations: number }>();

    for (const record of historicalData) {
      const date = new Date(record.case_date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const existing = monthlyMap.get(key) || { cases: 0, hospitalizations: 0 };
      existing.cases += record.cases_reported;
      existing.hospitalizations += record.hospitalizations;
      monthlyMap.set(key, existing);
    }

    const data = Array.from(monthlyMap.entries())
      .map(([key, stats]) => ({
        month: key.split('-')[1],
        year: parseInt(key.split('-')[0]),
        cases: stats.cases,
        hospitalizations: stats.hospitalizations,
      }))
      .sort((a, b) => {
        if (a.year !== b.year) return a.year - b.year;
        return parseInt(a.month) - parseInt(b.month);
      });

    setChartData(data.slice(-12));
  }, [historicalData]);

  const maxValue = Math.max(...chartData.map(d => viewMode === 'cases' ? d.cases : d.hospitalizations), 1);

  const getBarHeight = (value: number) => {
    return Math.max((value / maxValue) * 100, 2);
  };

  const getMonthName = (month: string) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[parseInt(month) - 1] || month;
  };

  const totalCases = chartData.reduce((sum, d) => sum + d.cases, 0);
  const totalHospitalizations = chartData.reduce((sum, d) => sum + d.hospitalizations, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-800">Historical Trends</h3>
        </div>
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('cases')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'cases' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Cases
          </button>
          <button
            onClick={() => setViewMode('hospitalizations')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'hospitalizations' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Hospitalizations
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-gray-500">Total Cases</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{totalCases.toLocaleString()}</p>
        </div>
        <div className="bg-orange-50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-4 h-4 text-orange-500" />
            <span className="text-xs text-gray-500">Hospitalizations</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">{totalHospitalizations.toLocaleString()}</p>
        </div>
        <div className="bg-purple-50 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <AlertCircle className="w-4 h-4 text-purple-500" />
            <span className="text-xs text-gray-500">Years Covered</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">
            {chartData.length > 0 ? `${chartData[0].year}-${chartData[chartData.length - 1].year}` : 'N/A'}
          </p>
        </div>
      </div>

      <div className="h-48">
        <div className="flex items-end justify-between h-40 gap-2">
          {chartData.slice(-12).map((data, idx) => (
            <div key={idx} className="flex-1 flex flex-col items-center group">
              <div
                className={`w-full rounded-t transition-all duration-300 group-hover:opacity-80 ${
                  viewMode === 'cases'
                    ? 'bg-gradient-to-t from-blue-600 to-blue-400'
                    : 'bg-gradient-to-t from-orange-500 to-orange-300'
                }`}
                style={{ height: `${getBarHeight(viewMode === 'cases' ? data.cases : data.hospitalizations)}%` }}
              />
              <div className="opacity-0 group-hover:opacity-100 absolute -translate-y-10 bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
                {viewMode === 'cases' ? data.cases : data.hospitalizations}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-gray-500">
          {chartData.slice(-12).map((data, idx) => (
            <div key={idx} className="flex-1 text-center">
              {getMonthName(data.month)}{data.year.toString().slice(-2)}
            </div>
          ))}
        </div>
      </div>

      {chartData.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No historical data available
        </div>
      )}
    </div>
  );
}
