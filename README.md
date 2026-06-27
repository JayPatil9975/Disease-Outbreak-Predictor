# Dengue Outbreak Prediction Dashboard

## Project Overview

This project is a Vite + React + TypeScript dashboard for dengue outbreak risk monitoring.
It combines:
- a **frontend React app** (`src/`) that displays location weather, historical dengue cases, risk alerts, and an ML-based outbreak predictor
- a **Supabase backend** for storing monitored locations, historical case data, weather readings, and risk alerts
- a **Python ML training script** (`train_model.py`) that exports a trained model to `public/model.json`

The app uses both:
- a **heuristic risk analysis** from `src/lib/riskAnalysis.ts`
- a **trained ML model** from `src/lib/mlModel.ts`

## Key Files

- `train_model.py` - trains scikit-learn models on historical dengue/weather data and exports `public/model.json`
- `public/model.json` - exported model archive used by the browser for ML inference
- `src/App.tsx` - main dashboard app
- `src/components/MLPredictor.tsx` - loads the exported ML model and computes outbreak probability
- `src/lib/mlModel.ts` - parses `model.json` and runs inference in the browser
- `src/lib/supabase.ts` - Supabase client setup and type definitions
- `src/lib/weather.ts` - fetches weather data from Open-Meteo and saves readings in Supabase
- `src/lib/riskAnalysis.ts` - computes risk score, alerts, and recommendations from weather + history

## Project Flow

1. **Train and export ML model**
   - Run `python train_model.py`
   - This generates `public/model.json`
2. **Start frontend**
   - Install dependencies with `npm install`
   - Run development server with `npm run dev`
3. **Frontend behavior**
   - Loads active monitored location from Supabase
   - Loads historical dengue cases from Supabase
   - Fetches live weather from Open-Meteo
   - Saves weather readings to Supabase
   - Computes heuristic risk assessment and alerts
   - Loads ML model from `/model.json`
   - Predicts outbreak probability from current weather

## Requirements

- Node.js (recommended 18+)
- Python 3.11+ with these packages installed:
  - `numpy`
  - `pandas`
  - `scikit-learn`

## Setup and Run

### 1. Install Node dependencies

```bash
npm install
```

### 2. Create `public/model.json`

The frontend depends on the exported ML model file.

```bash
python train_model.py
```

If this completes successfully, `public/model.json` will be created.

### 3. Start the React app

```bash
npm run dev
```

Open the app in your browser at:

```text
http://localhost:5173/
```

## Environment Variables

The React app requires Supabase settings in a `.env` file or environment.

Add the following to `.env` if needed:

```env
VITE_SUPABASE_URL=https://YOUR_SUPABASE_URL
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

## Notes

- If `public/model.json` is missing, the ML predictor panel will show an error and the model will not load.
- The ML model is used only for the browser-based outbreak probability prediction.
- The app still runs with Supabase and weather data even if the ML model is unavailable.

## Optional

- `npm run build` - build the production application
- `npm run preview` - preview the production build locally
- `npm run lint` - run ESLint checks
- `npm run typecheck` - run TypeScript type checks
