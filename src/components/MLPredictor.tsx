import { useEffect, useState } from 'react';
import { Brain, CheckCircle, XCircle, BarChart2, Sliders, RefreshCw, FlaskConical, Trophy } from 'lucide-react';
import { loadModel, runInference, type LoadedModel, type MLPrediction } from '../lib/mlModel';

interface MLPredictorProps {
  currentConditions: { humidity: number; precipitation72h: number; temperature: number } | null;
}

type TabId = 'prediction' | 'training' | 'explorer';

const MODEL_COLORS: Record<string, string> = {
  'Random Forest':      'text-emerald-700 bg-emerald-50 border-emerald-300',
  'Gradient Boosting':  'text-blue-700 bg-blue-50 border-blue-300',
  'Logistic Regression':'text-slate-700 bg-slate-50 border-slate-300',
};

export function MLPredictor({ currentConditions }: MLPredictorProps) {
  const [model, setModel] = useState<LoadedModel | null>(null);
  const [prediction, setPrediction] = useState<MLPrediction | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('prediction');
  const [explorer, setExplorer] = useState({ rainfall: 120, humidity: 88, temperature: 31 });
  const [explorerPred, setExplorerPred] = useState<MLPrediction | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    const loaded = await loadModel();
    if (!loaded) {
      setError('Could not load model.json. Run train_model.py first.');
      setIsLoading(false);
      return;
    }
    setModel(loaded);
    setIsLoading(false);
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!model || !currentConditions) return;
    setPrediction(runInference(currentConditions.precipitation72h, currentConditions.humidity, currentConditions.temperature, model));
  }, [model, currentConditions]);

  useEffect(() => {
    if (!model) return;
    setExplorerPred(runInference(explorer.rainfall, explorer.humidity, explorer.temperature, model));
  }, [model, explorer]);

  const getRiskStyle = (band: string) => {
    switch (band) {
      case 'Critical':  return { bg: 'bg-red-500',     text: 'text-red-700',     light: 'bg-red-50 border-red-300' };
      case 'High Risk': return { bg: 'bg-orange-500',  text: 'text-orange-700',  light: 'bg-orange-50 border-orange-300' };
      case 'Caution':   return { bg: 'bg-yellow-500',  text: 'text-yellow-700',  light: 'bg-yellow-50 border-yellow-300' };
      default:          return { bg: 'bg-emerald-500', text: 'text-emerald-700', light: 'bg-emerald-50 border-emerald-300' };
    }
  };

  const ProbBar = ({ prob, band }: { prob: number; band: string }) => {
    const s = getRiskStyle(band);
    return (
      <div className="space-y-1.5">
        <div className="flex justify-between text-sm">
          <span className="text-gray-500">Outbreak Probability</span>
          <span className={`font-bold ${s.text}`}>{(prob * 100).toFixed(1)}%</span>
        </div>
        <div className="relative h-4 bg-gray-100 rounded-full overflow-hidden">
          <div className={`absolute inset-y-0 left-0 rounded-full transition-all duration-700 ${s.bg}`} style={{ width: `${prob * 100}%` }} />
          <div className="absolute inset-y-0 left-1/2 w-0.5 bg-gray-400 opacity-60" title="50% threshold" />
        </div>
        <div className="flex justify-between text-xs text-gray-400">
          <span>0% Safe</span><span>50% Threshold</span><span>100% Critical</span>
        </div>
      </div>
    );
  };

  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'prediction', label: 'Live Prediction',   icon: <Brain className="w-4 h-4" /> },
    { id: 'training',   label: 'Training Report',   icon: <FlaskConical className="w-4 h-4" /> },
    { id: 'explorer',   label: 'Scenario Explorer', icon: <Sliders className="w-4 h-4" /> },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 rounded-lg">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                Python ML Model
                {model && (
                  <span className="ml-2 text-xs font-normal text-slate-300">
                    ({model.modelName})
                  </span>
                )}
              </h3>
              <p className="text-slate-400 text-xs mt-0.5">
                scikit-learn · train_model.py · {model ? `${model.datasetSize} training records` : 'Loading...'}
              </p>
            </div>
          </div>
          <button
            onClick={load}
            disabled={isLoading}
            className="p-2 bg-slate-600 hover:bg-slate-500 text-white rounded-lg transition-colors disabled:opacity-50"
            title="Reload model"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex gap-1 mt-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900'
                  : 'text-slate-300 hover:text-white hover:bg-slate-600'
              }`}
            >
              {tab.icon}{tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {/* Loading */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Brain className="w-10 h-10 text-emerald-500 animate-pulse mb-3" />
            <p className="text-gray-700 font-medium">Loading Python-trained model...</p>
            <p className="text-gray-400 text-sm mt-1">Fetching model.json from scikit-learn export</p>
          </div>
        )}

        {/* Error */}
        {!isLoading && error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* ── LIVE PREDICTION TAB ── */}
        {!isLoading && model && prediction && activeTab === 'prediction' && (
          <div className="space-y-6">
            <div className={`rounded-xl p-5 border-2 ${getRiskStyle(prediction.riskBand).light}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  {prediction.outbreak
                    ? <XCircle className="w-8 h-8 text-red-600" />
                    : <CheckCircle className="w-8 h-8 text-emerald-600" />}
                  <div>
                    <p className={`text-2xl font-bold ${getRiskStyle(prediction.riskBand).text}`}>
                      {prediction.riskBand}
                    </p>
                    <p className="text-sm text-gray-500">
                      {prediction.outbreak ? 'Outbreak likely in 48–72h' : 'No outbreak expected'}
                    </p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${getRiskStyle(prediction.riskBand).bg}`}>
                  {prediction.confidence.toUpperCase()} CONFIDENCE
                </span>
              </div>
              <ProbBar prob={prediction.probability} band={prediction.riskBand} />
            </div>

            {/* Input features */}
            {currentConditions && (
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-3">Features passed to model:</p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: '72h Rainfall', value: `${currentConditions.precipitation72h.toFixed(1)} mm`, sub: 'X₁' },
                    { label: 'Humidity',     value: `${currentConditions.humidity.toFixed(0)}%`,          sub: 'X₂' },
                    { label: 'Temperature',  value: `${currentConditions.temperature.toFixed(1)}°C`,       sub: 'X₃' },
                  ].map(f => (
                    <div key={f.label} className="bg-gray-50 rounded-lg p-3 text-center border border-gray-200">
                      <p className="text-xs text-gray-400 font-mono">{f.sub}</p>
                      <p className="text-lg font-bold text-gray-900 mt-0.5">{f.value}</p>
                      <p className="text-xs text-gray-500 mt-1">{f.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Feature importance */}
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-3">Feature Importance (from scikit-learn):</p>
              <div className="space-y-3">
                {[...model.featureImportance]
                  .sort((a, b) => b.importance - a.importance)
                  .map(f => (
                    <div key={f.name}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-700 font-mono text-xs">{f.name}</span>
                        <span className="font-semibold text-gray-900">{(f.importance * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                          style={{ width: `${f.importance * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* ── TRAINING REPORT TAB ── */}
        {!isLoading && model && activeTab === 'training' && (
          <div className="space-y-6">
            {/* Model selection summary */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Trophy className="w-5 h-5 text-amber-600" />
                <p className="font-semibold text-amber-800">Best Model Selected: {model.bestModel}</p>
              </div>
              <p className="text-sm text-amber-700">
                Selected by highest 5-fold cross-validated F1 score from 3 scikit-learn models.
                Trained via <code className="bg-amber-100 px-1 rounded">train_model.py</code> using
                StandardScaler + {model.modelType.replace(/_/g, ' ')}.
              </p>
            </div>

            {/* CV comparison table */}
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <BarChart2 className="w-4 h-4" />
                5-Fold Cross-Validation Comparison
              </p>
              <div className="overflow-hidden border border-gray-200 rounded-xl">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left py-2.5 px-4 font-semibold text-gray-700">Model</th>
                      <th className="text-right py-2.5 px-4 font-semibold text-gray-700">Accuracy</th>
                      <th className="text-right py-2.5 px-4 font-semibold text-gray-700">F1</th>
                      <th className="text-right py-2.5 px-4 font-semibold text-gray-700">ROC-AUC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {model.allModels.map(name => {
                      const m = model.allModelMetrics[name];
                      const isBest = name === model.bestModel;
                      return (
                        <tr key={name} className={`border-b border-gray-100 ${isBest ? 'bg-emerald-50' : ''}`}>
                          <td className="py-2.5 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium ${MODEL_COLORS[name] || 'text-gray-700 bg-gray-50 border-gray-300'}`}>
                              {isBest && <Trophy className="w-3 h-3" />}
                              {name}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono text-gray-800">{(m.cvAccuracy * 100).toFixed(2)}%</td>
                          <td className={`py-2.5 px-4 text-right font-mono font-semibold ${isBest ? 'text-emerald-700' : 'text-gray-800'}`}>
                            {(m.cvF1 * 100).toFixed(2)}%
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono text-gray-800">{(m.cvRocAuc * 100).toFixed(2)}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Best model metrics */}
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-3">
                Full-Dataset Evaluation — {model.modelName}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Accuracy',  value: model.metrics.accuracy,  desc: 'Overall correct predictions' },
                  { label: 'Precision', value: model.metrics.precision, desc: 'Alerted outbreaks that were real' },
                  { label: 'Recall',    value: model.metrics.recall,    desc: 'Real outbreaks caught' },
                  { label: 'F1 Score',  value: model.metrics.f1,        desc: 'Harmonic mean' },
                  { label: 'ROC-AUC',   value: model.metrics.rocAuc,    desc: 'Area under ROC curve' },
                ].map(m => (
                  <div key={m.label} className="bg-gray-50 rounded-xl p-4 text-center border border-gray-100">
                    <p className="text-3xl font-bold text-gray-900">{(m.value * 100).toFixed(1)}%</p>
                    <p className="font-semibold text-gray-700 mt-1 text-sm">{m.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{m.desc}</p>
                    <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${m.value >= 0.9 ? 'bg-emerald-500' : m.value >= 0.75 ? 'bg-yellow-500' : 'bg-red-500'}`}
                        style={{ width: `${m.value * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Confusion matrix */}
            <div>
              <p className="text-sm font-semibold text-gray-700 mb-3">Confusion Matrix</p>
              <div className="border border-gray-200 rounded-xl overflow-hidden">
                <div className="grid grid-cols-3 text-xs">
                  <div className="bg-gray-100 p-2 border-b border-r border-gray-200" />
                  <div className="bg-gray-100 p-2 font-semibold text-gray-700 text-center border-b border-r border-gray-200">Predicted: No</div>
                  <div className="bg-gray-100 p-2 font-semibold text-gray-700 text-center border-b border-gray-200">Predicted: Yes</div>
                  <div className="bg-gray-100 p-2 font-semibold text-gray-700 text-center border-r border-b border-gray-200">Actual: No</div>
                  <div className="bg-emerald-50 p-4 text-center border-r border-b border-gray-200">
                    <p className="text-2xl font-bold text-emerald-700">{model.metrics.trueNegatives}</p>
                    <p className="text-xs text-emerald-600 mt-1">True Negative</p>
                  </div>
                  <div className="bg-red-50 p-4 text-center border-b border-gray-200">
                    <p className="text-2xl font-bold text-red-700">{model.metrics.falsePositives}</p>
                    <p className="text-xs text-red-600 mt-1">False Positive</p>
                  </div>
                  <div className="bg-gray-100 p-2 font-semibold text-gray-700 text-center border-r border-gray-200">Actual: Yes</div>
                  <div className="bg-orange-50 p-4 text-center border-r border-gray-200">
                    <p className="text-2xl font-bold text-orange-700">{model.metrics.falseNegatives}</p>
                    <p className="text-xs text-orange-600 mt-1">False Negative</p>
                  </div>
                  <div className="bg-emerald-50 p-4 text-center">
                    <p className="text-2xl font-bold text-emerald-700">{model.metrics.truePositives}</p>
                    <p className="text-xs text-emerald-600 mt-1">True Positive</p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-2 text-center">
                Trained on {model.datasetSize} records · Miami, FL 2021–2025
              </p>
            </div>
          </div>
        )}

        {/* ── SCENARIO EXPLORER TAB ── */}
        {!isLoading && model && activeTab === 'explorer' && (
          <div className="space-y-6">
            <p className="text-sm text-gray-600">
              Drag sliders to test any weather scenario against the {model.modelName} model in real time.
            </p>

            <div className="space-y-5">
              {[
                { key: 'rainfall',    label: '72h Rainfall (mm)',  min: 0,  max: 200, step: 0.5, unit: 'mm', color: 'accent-cyan-600' },
                { key: 'humidity',    label: 'Humidity (%)',        min: 40, max: 100, step: 1,   unit: '%',  color: 'accent-blue-600' },
                { key: 'temperature', label: 'Temperature (°C)',    min: 15, max: 40,  step: 0.5, unit: '°C', color: 'accent-red-500' },
              ].map(s => (
                <div key={s.key}>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-medium text-gray-700">{s.label}</label>
                    <span className="text-xl font-bold text-gray-900 tabular-nums">
                      {explorer[s.key as keyof typeof explorer]}{s.unit}
                    </span>
                  </div>
                  <input
                    type="range" min={s.min} max={s.max} step={s.step}
                    value={explorer[s.key as keyof typeof explorer]}
                    onChange={e => setExplorer(prev => ({ ...prev, [s.key]: parseFloat(e.target.value) }))}
                    className={`w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer ${s.color}`}
                  />
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>{s.min}{s.unit}</span><span>{s.max}{s.unit}</span>
                  </div>
                </div>
              ))}
            </div>

            {explorerPred && (
              <div className={`rounded-xl p-5 border-2 ${getRiskStyle(explorerPred.riskBand).light}`}>
                <div className="flex items-center gap-3 mb-4">
                  {explorerPred.outbreak
                    ? <XCircle className="w-7 h-7 text-red-600" />
                    : <CheckCircle className="w-7 h-7 text-emerald-600" />}
                  <div>
                    <p className={`text-xl font-bold ${getRiskStyle(explorerPred.riskBand).text}`}>
                      {explorerPred.riskBand}
                    </p>
                    <p className="text-sm text-gray-500">
                      {explorerPred.outbreak ? 'Outbreak predicted' : 'No outbreak predicted'}
                    </p>
                  </div>
                </div>
                <ProbBar prob={explorerPred.probability} band={explorerPred.riskBand} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
