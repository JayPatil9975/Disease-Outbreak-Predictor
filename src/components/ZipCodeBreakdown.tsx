import { MapPin, Users, TrendingUp, AlertCircle } from 'lucide-react';
import type { HistoricalCase } from '../lib/supabase';

interface ZipCodeBreakdownProps {
  historicalData: HistoricalCase[];
}

interface ZipCodeStats {
  zipCode: string;
  totalCases: number;
  totalHospitalizations: number;
  totalDeaths: number;
  lastOutbreak: string;
}

export function ZipCodeBreakdown({ historicalData }: ZipCodeBreakdownProps) {
  const getZipCodeStats = (): ZipCodeStats[] => {
    if (!historicalData || historicalData.length === 0) return [];

    const zipMap = new Map<string, ZipCodeStats>();

    for (const record of historicalData) {
      const existing = zipMap.get(record.zip_code) || {
        zipCode: record.zip_code,
        totalCases: 0,
        totalHospitalizations: 0,
        totalDeaths: 0,
        lastOutbreak: '',
      };

      existing.totalCases += record.cases_reported;
      existing.totalHospitalizations += record.hospitalizations;
      existing.totalDeaths += record.deaths;

      if (record.cases_reported > 0) {
        if (!existing.lastOutbreak || new Date(record.case_date) > new Date(existing.lastOutbreak)) {
          existing.lastOutbreak = record.case_date;
        }
      }

      zipMap.set(record.zip_code, existing);
    }

    return Array.from(zipMap.values()).sort((a, b) => b.totalCases - a.totalCases);
  };

  const stats = getZipCodeStats();
  const maxCases = Math.max(...stats.map(s => s.totalCases), 1);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getRiskIndicator = (cases: number) => {
    if (cases >= maxCases * 0.75) return { color: 'bg-red-500', label: 'High' };
    if (cases >= maxCases * 0.5) return { color: 'bg-orange-500', label: 'Medium' };
    if (cases >= maxCases * 0.25) return { color: 'bg-yellow-500', label: 'Low' };
    return { color: 'bg-emerald-500', label: 'Minimal' };
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-6">
        <MapPin className="w-5 h-5 text-teal-600" />
        <h3 className="text-lg font-semibold text-gray-800">Cases by ZIP Code</h3>
      </div>

      <div className="space-y-4">
        {stats.map((stat, idx) => {
          const risk = getRiskIndicator(stat.totalCases);
          const barWidth = (stat.totalCases / maxCases) * 100;

          return (
            <div key={idx} className="relative">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-gray-900">ZIP {stat.zipCode}</span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white ${risk.color}`}>
                    {risk.label}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-gray-900">{stat.totalCases.toLocaleString()}</span>
                  <span className="text-xs text-gray-500 ml-1">cases</span>
                </div>
              </div>

              <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${risk.color}`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>

              <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {stat.totalHospitalizations} hospitalized
                </div>
                <div className="flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {stat.totalDeaths} deaths
                </div>
                <div className="flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  Last outbreak: {formatDate(stat.lastOutbreak)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {stats.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No ZIP code data available</p>
        </div>
      )}
    </div>
  );
}
