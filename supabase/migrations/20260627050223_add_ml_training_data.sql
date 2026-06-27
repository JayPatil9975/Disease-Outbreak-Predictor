/*
# ML Training Data Table

1. New Tables
- `ml_training_data` — Labeled dengue outbreak records used to train the logistic regression model.
  Columns: date, zip_code, rainfall_3day_mm, avg_humidity_percent, avg_temp_c, dengue_cases, outbreak_flag (bool)
- `ml_model_metrics` — Stores model accuracy, weights, and evaluation results after training.

2. Security
- Single-tenant public health data; anon + authenticated allowed.
*/

CREATE TABLE IF NOT EXISTS ml_training_data (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_date date NOT NULL,
  zip_code text NOT NULL,
  rainfall_3day_mm decimal(8,2) NOT NULL,
  avg_humidity_percent decimal(5,2) NOT NULL,
  avg_temp_c decimal(5,2) NOT NULL,
  dengue_cases integer NOT NULL DEFAULT 0,
  outbreak_flag boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ml_model_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trained_at timestamptz NOT NULL DEFAULT now(),
  accuracy decimal(6,4),
  precision_score decimal(6,4),
  recall_score decimal(6,4),
  f1_score decimal(6,4),
  weight_rainfall decimal(10,6),
  weight_humidity decimal(10,6),
  weight_temperature decimal(10,6),
  bias decimal(10,6),
  training_samples integer,
  true_positives integer,
  true_negatives integer,
  false_positives integer,
  false_negatives integer
);

ALTER TABLE ml_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_model_metrics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_read_ml_data" ON ml_training_data;
CREATE POLICY "anon_read_ml_data" ON ml_training_data FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_write_ml_data" ON ml_training_data;
CREATE POLICY "anon_write_ml_data" ON ml_training_data FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_ml_data" ON ml_training_data;
CREATE POLICY "anon_update_ml_data" ON ml_training_data FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_read_ml_metrics" ON ml_model_metrics;
CREATE POLICY "anon_read_ml_metrics" ON ml_model_metrics FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_write_ml_metrics" ON ml_model_metrics;
CREATE POLICY "anon_write_ml_metrics" ON ml_model_metrics FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_ml_training_date ON ml_training_data(record_date DESC);
CREATE INDEX IF NOT EXISTS idx_ml_model_trained ON ml_model_metrics(trained_at DESC);