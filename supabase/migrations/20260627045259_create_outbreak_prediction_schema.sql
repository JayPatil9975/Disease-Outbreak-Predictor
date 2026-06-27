/*
# Outbreak Prediction System Schema

1. New Tables
- `historical_cases` - Stores 10 years of disease outbreak records with dates, zip codes, and case counts
- `weather_readings` - Stores live weather data fetched from Open-Meteo API
- `risk_alerts` - Generated alerts based on pattern matching
- `outbreak_predictions` - Risk predictions for specific time periods
- `monitored_locations` - Geographic areas being monitored

2. Security
- Enable RLS on all tables
- Single-tenant app (no auth) - allow anon + authenticated access
- Data is intentionally public for health transparency

3. Notes
- Tables support real-time monitoring of Miami, Florida
- Risk levels: low (<30%), moderate (30-60%), high (60-85%), critical (>85%)
*/

-- Monitored locations for outbreak tracking
CREATE TABLE IF NOT EXISTS monitored_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city text NOT NULL,
  state text NOT NULL,
  latitude decimal(9,6) NOT NULL,
  longitude decimal(9,6) NOT NULL,
  zip_codes text[] NOT NULL,
  timezone text NOT NULL DEFAULT 'America/New_York',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Historical disease cases from CSV data
CREATE TABLE IF NOT EXISTS historical_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid REFERENCES monitored_locations(id) ON DELETE CASCADE,
  disease_type text NOT NULL DEFAULT 'Dengue Fever',
  case_date date NOT NULL,
  zip_code text NOT NULL,
  cases_reported integer NOT NULL DEFAULT 0,
  hospitalizations integer DEFAULT 0,
  deaths integer DEFAULT 0,
  rainfall_3day_mm decimal(8,2),
  humidity_avg_percent decimal(5,2),
  temperature_avg_c decimal(5,2),
  created_at timestamptz DEFAULT now()
);

-- Live weather readings from Open-Meteo API
CREATE TABLE IF NOT EXISTS weather_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid REFERENCES monitored_locations(id) ON DELETE CASCADE,
  reading_time timestamptz NOT NULL,
  temperature_c decimal(5,2) NOT NULL,
  humidity_percent decimal(5,2) NOT NULL,
  precipitation_24h_mm decimal(8,2) NOT NULL DEFAULT 0,
  precipitation_72h_mm decimal(8,2) NOT NULL DEFAULT 0,
  wind_speed_kmh decimal(5,2),
  weather_code integer,
  mosquito_risk_index decimal(5,2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Generated risk alerts
CREATE TABLE IF NOT EXISTS risk_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid REFERENCES monitored_locations(id) ON DELETE CASCADE,
  alert_type text NOT NULL, -- 'warning', 'watch', 'advisory'
  risk_level text NOT NULL, -- 'low', 'moderate', 'high', 'critical'
  risk_score decimal(5,2) NOT NULL, -- 0-100 percentage
  disease_type text NOT NULL DEFAULT 'Dengue Fever',
  trigger_conditions jsonb, -- Weather conditions that triggered alert
  recommendations text[],
  valid_from timestamptz NOT NULL,
  valid_until timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  acknowledged_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Outbreak predictions with probability calculations
CREATE TABLE IF NOT EXISTS outbreak_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id uuid REFERENCES monitored_locations(id) ON DELETE CASCADE,
  prediction_date date NOT NULL,
  disease_type text NOT NULL DEFAULT 'Dengue Fever',
  probability_percent decimal(5,2) NOT NULL,
  expected_cases_min integer,
  expected_cases_max integer,
  confidence_interval decimal(5,2),
  weather_factors jsonb,
  historical_pattern_match decimal(5,2),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE monitored_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE historical_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE weather_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE outbreak_predictions ENABLE ROW LEVEL SECURITY;

-- Policies for monitored_locations (single-tenant, public health data)
DROP POLICY IF EXISTS "anon_read_locations" ON monitored_locations;
CREATE POLICY "anon_read_locations" ON monitored_locations FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_write_locations" ON monitored_locations;
CREATE POLICY "anon_write_locations" ON monitored_locations FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_locations" ON monitored_locations;
CREATE POLICY "anon_update_locations" ON monitored_locations FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Policies for historical_cases
DROP POLICY IF EXISTS "anon_read_cases" ON historical_cases;
CREATE POLICY "anon_read_cases" ON historical_cases FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_write_cases" ON historical_cases;
CREATE POLICY "anon_write_cases" ON historical_cases FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_cases" ON historical_cases;
CREATE POLICY "anon_update_cases" ON historical_cases FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Policies for weather_readings
DROP POLICY IF EXISTS "anon_read_weather" ON weather_readings;
CREATE POLICY "anon_read_weather" ON weather_readings FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_write_weather" ON weather_readings;
CREATE POLICY "anon_write_weather" ON weather_readings FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_weather" ON weather_readings;
CREATE POLICY "anon_update_weather" ON weather_readings FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Policies for risk_alerts
DROP POLICY IF EXISTS "anon_read_alerts" ON risk_alerts;
CREATE POLICY "anon_read_alerts" ON risk_alerts FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_write_alerts" ON risk_alerts;
CREATE POLICY "anon_write_alerts" ON risk_alerts FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_alerts" ON risk_alerts;
CREATE POLICY "anon_update_alerts" ON risk_alerts FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_alerts" ON risk_alerts;
CREATE POLICY "anon_delete_alerts" ON risk_alerts FOR DELETE
  TO anon, authenticated USING (true);

-- Policies for outbreak_predictions
DROP POLICY IF EXISTS "anon_read_predictions" ON outbreak_predictions;
CREATE POLICY "anon_read_predictions" ON outbreak_predictions FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_write_predictions" ON outbreak_predictions;
CREATE POLICY "anon_write_predictions" ON outbreak_predictions FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_predictions" ON outbreak_predictions;
CREATE POLICY "anon_update_predictions" ON outbreak_predictions FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

-- Create indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_historical_cases_date ON historical_cases(case_date DESC);
CREATE INDEX IF NOT EXISTS idx_historical_cases_location ON historical_cases(location_id);
CREATE INDEX IF NOT EXISTS idx_weather_readings_time ON weather_readings(reading_time DESC);
CREATE INDEX IF NOT EXISTS idx_weather_readings_location ON weather_readings(location_id);
CREATE INDEX IF NOT EXISTS idx_risk_alerts_active ON risk_alerts(is_active, valid_until);
CREATE INDEX IF NOT EXISTS idx_predictions_date ON outbreak_predictions(prediction_date DESC);