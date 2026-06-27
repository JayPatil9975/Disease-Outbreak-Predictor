import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type MonitoredLocation = {
  id: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  zip_codes: string[];
  timezone: string;
  is_active: boolean;
  created_at: string;
};

export type HistoricalCase = {
  id: string;
  location_id: string;
  disease_type: string;
  case_date: string;
  zip_code: string;
  cases_reported: number;
  hospitalizations: number;
  deaths: number;
  rainfall_3day_mm: number;
  humidity_avg_percent: number;
  temperature_avg_c: number;
  created_at: string;
};

export type WeatherReading = {
  id: string;
  location_id: string;
  reading_time: string;
  temperature_c: number;
  humidity_percent: number;
  precipitation_24h_mm: number;
  precipitation_72h_mm: number;
  wind_speed_kmh: number;
  weather_code: number;
  mosquito_risk_index: number;
  created_at: string;
};

export type RiskAlert = {
  id: string;
  location_id: string;
  alert_type: 'warning' | 'watch' | 'advisory';
  risk_level: 'low' | 'moderate' | 'high' | 'critical';
  risk_score: number;
  disease_type: string;
  trigger_conditions: Record<string, unknown>;
  recommendations: string[];
  valid_from: string;
  valid_until: string;
  is_active: boolean;
  acknowledged_at: string | null;
  created_at: string;
};

export type OutbreakPrediction = {
  id: string;
  location_id: string;
  prediction_date: string;
  disease_type: string;
  probability_percent: number;
  expected_cases_min: number;
  expected_cases_max: number;
  confidence_interval: number;
  weather_factors: Record<string, unknown>;
  historical_pattern_match: number;
  created_at: string;
};
