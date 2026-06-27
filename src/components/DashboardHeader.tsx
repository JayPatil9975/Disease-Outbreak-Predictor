import { MapPin, Calendar, RefreshCw, Shield } from 'lucide-react';
import type { MonitoredLocation } from '../lib/supabase';

interface DashboardHeaderProps {
  location: MonitoredLocation | null;
  lastUpdate: Date | null;
  onRefresh: () => void;
  isLoading: boolean;
}

export function DashboardHeader({ location, lastUpdate, onRefresh, isLoading }: DashboardHeaderProps) {
  return (
    <header className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white py-6 px-6 shadow-lg">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600 rounded-xl shadow-lg">
              <Shield className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Epidemic Warning System</h1>
              <p className="text-slate-400 text-sm flex items-center gap-2 mt-1">
                <MapPin className="w-4 h-4" />
                {location ? `${location.city}, ${location.state}` : 'Loading location...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-400 uppercase tracking-wide">Last Updated</p>
              <p className="text-sm font-medium flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                {lastUpdate ? lastUpdate.toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }) : 'Never'}
              </p>
            </div>

            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="p-2 bg-slate-700 rounded-lg hover:bg-slate-600 transition-colors disabled:opacity-50"
              title="Refresh data"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {location && (
          <div className="mt-4 flex flex-wrap gap-2">
            {location.zip_codes.map(zip => (
              <span key={zip} className="px-3 py-1 bg-slate-700/50 rounded-full text-xs text-slate-300">
                ZIP {zip}
              </span>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}
