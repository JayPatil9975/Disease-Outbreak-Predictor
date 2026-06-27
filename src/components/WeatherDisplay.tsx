import {
  CloudRain, Droplets, Wind, Gauge, Calendar,
  CloudSun, CloudFog, CloudLightning, Sun
} from 'lucide-react';
import type { WeatherReading } from '../lib/supabase';

interface WeatherDisplayProps {
  weather: WeatherReading | null;
  isLoading?: boolean;
}

function getWeatherDescription(code: number): { desc: string; Icon: React.ComponentType<{ className?: string }> } {
  if (code === 0) return { desc: 'Clear sky', Icon: Sun };
  if (code <= 3) return { desc: 'Partly cloudy', Icon: CloudSun };
  if (code <= 49) return { desc: 'Foggy', Icon: CloudFog };
  if (code <= 69) return { desc: 'Rainy', Icon: CloudRain };
  if (code <= 79) return { desc: 'Snowy', Icon: CloudRain };
  if (code <= 99) return { desc: 'Thunderstorm', Icon: CloudLightning };
  return { desc: 'Unknown', Icon: CloudSun };
}

export function WeatherDisplay({ weather, isLoading }: WeatherDisplayProps) {
  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-sky-50 to-blue-50 rounded-xl p-6 animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-1/3 mb-4" />
        <div className="grid grid-cols-2 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-16 bg-gray-200 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (!weather) {
    return (
      <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border border-gray-200">
        <p className="text-center text-gray-500">No weather data available</p>
      </div>
    );
  }

  const { desc, Icon } = getWeatherDescription(weather.weather_code || 0);
  const readingTime = new Date(weather.reading_time);

  return (
    <div className="bg-gradient-to-br from-sky-50 to-blue-50 rounded-xl p-6 shadow-sm border border-sky-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Current Weather</h3>
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <Calendar className="w-3 h-3" />
          {readingTime.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className="p-4 bg-white/60 rounded-xl">
          <Icon className="w-10 h-10 text-blue-600" />
        </div>
        <div>
          <p className="text-4xl font-bold text-gray-900">{Math.round(weather.temperature_c)}°C</p>
          <p className="text-sm text-gray-600">{desc}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white/60 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Droplets className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-gray-500">Humidity</span>
          </div>
          <p className={`text-xl font-semibold ${
            Number(weather.humidity_percent) >= 80 ? 'text-red-600' :
            Number(weather.humidity_percent) >= 70 ? 'text-orange-500' :
            'text-gray-700'
          }`}>
            {Math.round(Number(weather.humidity_percent))}%
          </p>
        </div>

        <div className="bg-white/60 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <CloudRain className="w-4 h-4 text-cyan-500" />
            <span className="text-xs text-gray-500">24h Rainfall</span>
          </div>
          <p className="text-xl font-semibold text-gray-700">
            {Number(weather.precipitation_24h_mm).toFixed(1)}mm
          </p>
        </div>

        <div className="bg-white/60 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <CloudRain className="w-4 h-4 text-teal-500" />
            <span className="text-xs text-gray-500">72h Rainfall</span>
          </div>
          <p className={`text-xl font-semibold ${
            Number(weather.precipitation_72h_mm) >= 100 ? 'text-red-600' :
            Number(weather.precipitation_72h_mm) >= 75 ? 'text-orange-500' :
            'text-gray-700'
          }`}>
            {Number(weather.precipitation_72h_mm).toFixed(1)}mm
          </p>
        </div>

        <div className="bg-white/60 rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Wind className="w-4 h-4 text-gray-400" />
            <span className="text-xs text-gray-500">Wind Speed</span>
          </div>
          <p className="text-xl font-semibold text-gray-700">
            {Number(weather.wind_speed_kmh).toFixed(1)} km/h
          </p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-sky-200">
        <div className="flex items-center gap-2 mb-2">
          <Gauge className="w-5 h-5 text-orange-500" />
          <span className="text-sm font-medium text-gray-700">Mosquito Risk Index</span>
        </div>
        <div className="relative h-3 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`absolute inset-y-0 left-0 rounded-full transition-all duration-500 ${
              Number(weather.mosquito_risk_index) >= 80 ? 'bg-red-500' :
              Number(weather.mosquito_risk_index) >= 60 ? 'bg-orange-500' :
              Number(weather.mosquito_risk_index) >= 40 ? 'bg-yellow-500' :
              'bg-emerald-500'
            }`}
            style={{ width: `${Math.min(Number(weather.mosquito_risk_index) || 0, 100)}%` }}
          />
        </div>
        <div className="flex justify-between mt-1 text-xs text-gray-500">
          <span>Low</span>
          <span className="font-semibold text-gray-700">
            {Math.round(Number(weather.mosquito_risk_index) || 0)}%
          </span>
          <span>Extreme</span>
        </div>
      </div>
    </div>
  );
}
