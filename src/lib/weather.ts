import { supabase } from './supabase';

const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';

export interface CurrentWeather {
  time: string;
  temperature: number;
  humidity: number;
  precipitation24h: number;
  precipitation72h: number;
  windspeed: number;
  weathercode: number;
}

export async function fetchWeatherData(
  latitude: number,
  longitude: number,
  timezone: string = 'America/New_York'
): Promise<CurrentWeather | null> {
  try {
    const params = new URLSearchParams({
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      timezone,
      current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m',
      hourly: 'precipitation',
      forecast_days: '3',
    });

    const response = await fetch(`${OPEN_METEO_URL}?${params}`);
    if (!response.ok) {
      throw new Error(`Weather API error: ${response.status}`);
    }

    const data = await response.json();

    const hourlyPrecip = data.hourly?.precipitation || [];
    const now = new Date();
    const hourIndex = hourlyPrecip.findIndex((_: number, i: number) => {
      const hourTime = new Date(data.hourly.time[i]);
      return hourTime >= now;
    });

    const next24hPrecip = hourlyPrecip.slice(hourIndex, hourIndex + 24).reduce((a: number, b: number) => a + b, 0);
    const next72hPrecip = hourlyPrecip.slice(hourIndex, hourIndex + 72).reduce((a: number, b: number) => a + b, 0);

    const currentPrecip = data.current?.precipitation || 0;

    return {
      time: data.current?.time || new Date().toISOString(),
      temperature: data.current?.temperature_2m || 0,
      humidity: data.current?.relative_humidity_2m || 0,
      precipitation24h: Math.max(currentPrecip, next24hPrecip),
      precipitation72h: next72hPrecip,
      windspeed: data.current?.wind_speed_10m || 0,
      weathercode: data.current?.weather_code || 0,
    };
  } catch (error) {
    console.error('Error fetching weather data:', error);
    return null;
  }
}

export async function getLatestWeatherReading(locationId: string) {
  const { data, error } = await supabase
    .from('weather_readings')
    .select('*')
    .eq('location_id', locationId)
    .order('reading_time', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching weather reading:', error);
    return null;
  }

  return data;
}

export async function saveWeatherReading(locationId: string, weather: CurrentWeather) {
  const { data, error } = await supabase
    .from('weather_readings')
    .insert({
      location_id: locationId,
      reading_time: weather.time,
      temperature_c: weather.temperature,
      humidity_percent: weather.humidity,
      precipitation_24h_mm: weather.precipitation24h,
      precipitation_72h_mm: weather.precipitation72h,
      wind_speed_kmh: weather.windspeed,
      weather_code: weather.weathercode,
    })
    .select()
    .single();

  if (error) {
    console.error('Error saving weather reading:', error);
    return null;
  }

  return data;
}

export function calculateMosquitoRiskIndex(
  humidity: number,
  precipitation72h: number,
  temperature: number
): number {
  let riskIndex = 0;

  if (humidity >= 80) riskIndex += 35;
  else if (humidity >= 75) riskIndex += 25;
  else if (humidity >= 70) riskIndex += 15;

  if (precipitation72h >= 100) riskIndex += 35;
  else if (precipitation72h >= 75) riskIndex += 25;
  else if (precipitation72h >= 50) riskIndex += 15;

  if (temperature >= 30 && temperature <= 35) riskIndex += 20;
  else if (temperature >= 28 && temperature < 30) riskIndex += 15;
  else if (temperature >= 25 && temperature < 28) riskIndex += 10;

  if (precipitation72h >= 75 && humidity >= 80 && temperature >= 28) riskIndex += 10;

  return Math.min(riskIndex, 100);
}
