/**
 * ML inference engine for the Python-trained model.
 *
 * Loads public/model.json (exported by train_model.py via scikit-learn).
 * Supports Random Forest, Gradient Boosting, and Logistic Regression
 * by traversing the exported tree structures natively in the browser.
 */

export interface ModelMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  rocAuc: number;
  truePositives: number;
  trueNegatives: number;
  falsePositives: number;
  falseNegatives: number;
  trainingSamples: number;
  cvAccuracy: number;
  cvF1: number;
  cvRocAuc: number;
}

export interface FeatureImportance {
  name: string;
  importance: number;
}

export interface MLPrediction {
  probability: number;
  outbreak: boolean;
  confidence: 'low' | 'medium' | 'high';
  riskBand: 'Safe' | 'Caution' | 'High Risk' | 'Critical';
  modelName: string;
}

export interface LoadedModel {
  modelName: string;
  modelType: string;
  metrics: ModelMetrics;
  featureImportance: FeatureImportance[];
  trainedAt: string;
  datasetSize: number;
  bestModel: string;
  allModels: string[];
  allModelMetrics: Record<string, ModelMetrics>;
  // Internal inference data
  _data: ModelData;
}

interface TreeNode {
  children_left: number[];
  children_right: number[];
  feature: number[];
  threshold: number[];
  value: number[][][];
}

interface ModelData {
  type: string;
  scalerMean: number[];
  scalerStd: number[];
  // Logistic Regression
  coef?: number[];
  intercept?: number;
  // Tree-based (RF / GB)
  trees?: TreeNode[];
  learningRate?: number;
  initPrediction?: number;
  nClasses?: number;
}

// ── Tree traversal (shared by RF and GB) ─────────────────────────────────
function traverseTree(tree: TreeNode, sample: number[]): number[] {
  let node = 0;
  while (tree.children_left[node] !== -1) {
    const feat = tree.feature[node];
    const threshold = tree.threshold[node];
    node = sample[feat] <= threshold
      ? tree.children_left[node]
      : tree.children_right[node];
  }
  return tree.value[node][0];
}

// ── Random Forest inference ──────────────────────────────────────────────
function rfPredict(data: ModelData, normalizedSample: number[]): number {
  if (!data.trees) return 0.5;
  let probSum = 0;
  for (const tree of data.trees) {
    const leafValues = traverseTree(tree, normalizedSample);
    const total = leafValues.reduce((a, b) => a + b, 0);
    probSum += total > 0 ? leafValues[1] / total : 0;
  }
  return probSum / data.trees.length;
}

// ── Gradient Boosting inference ──────────────────────────────────────────
function gbPredict(data: ModelData, normalizedSample: number[]): number {
  if (!data.trees) return 0.5;
  let score = data.initPrediction ?? 0;
  const lr = data.learningRate ?? 0.1;
  for (const tree of data.trees) {
    const leafValues = traverseTree(tree, normalizedSample);
    score += lr * leafValues[0];
  }
  return 1 / (1 + Math.exp(-score));  // sigmoid
}

// ── Logistic Regression inference ────────────────────────────────────────
function lrPredict(data: ModelData, normalizedSample: number[]): number {
  if (!data.coef) return 0.5;
  let z = data.intercept ?? 0;
  for (let i = 0; i < data.coef.length; i++) {
    z += data.coef[i] * normalizedSample[i];
  }
  return 1 / (1 + Math.exp(-z));
}

// ── Normalize a sample using scaler parameters ────────────────────────────
function normalize(sample: number[], mean: number[], std: number[]): number[] {
  return sample.map((v, i) => (v - mean[i]) / std[i]);
}

// ── Parse raw JSON into LoadedModel ──────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseModel(json: any): LoadedModel {
  const bestName: string = json.best_model;
  const allModelMetrics: Record<string, ModelMetrics> = {};
  const allModels = Object.keys(json.models);

  for (const name of allModels) {
    const m = json.models[name];
    allModelMetrics[name] = {
      accuracy: m.accuracy,
      precision: m.precision,
      recall: m.recall,
      f1: m.f1,
      rocAuc: m.roc_auc,
      truePositives: m.tp,
      trueNegatives: m.tn,
      falsePositives: m.fp,
      falseNegatives: m.fn,
      trainingSamples: m.training_samples,
      cvAccuracy: m.cv_accuracy,
      cvF1: m.cv_f1,
      cvRocAuc: m.cv_roc_auc,
    };
  }

  const bestRaw = json.models[bestName];
  const data: ModelData = {
    type: bestRaw.model_type,
    scalerMean: bestRaw.scaler_mean,
    scalerStd: bestRaw.scaler_std,
  };

  if (bestRaw.model_type === 'logistic_regression') {
    data.coef = bestRaw.coef;
    data.intercept = bestRaw.intercept;
  } else if (bestRaw.model_type === 'random_forest') {
    data.trees = bestRaw.trees;
    data.nClasses = bestRaw.n_classes;
  } else if (bestRaw.model_type === 'gradient_boosting') {
    data.trees = bestRaw.trees;
    data.learningRate = bestRaw.learning_rate;
    data.initPrediction = bestRaw.init_prediction;
  }

  const featureImportance: FeatureImportance[] = (bestRaw.feature_names as string[]).map(
    (name: string, i: number) => ({ name, importance: bestRaw.feature_importance[i] })
  );

  return {
    modelName: bestName,
    modelType: bestRaw.model_type,
    metrics: allModelMetrics[bestName],
    featureImportance,
    trainedAt: json.trained_at,
    datasetSize: json.dataset_size,
    bestModel: bestName,
    allModels,
    allModelMetrics,
    _data: data,
  };
}

// ── Public API ────────────────────────────────────────────────────────────
let _cachedModel: LoadedModel | null = null;

export async function loadModel(): Promise<LoadedModel | null> {
  if (_cachedModel) return _cachedModel;

  try {
    const res = await fetch('/model.json');
    if (!res.ok) throw new Error(`Failed to fetch model.json: ${res.status}`);
    const json = await res.json();
    _cachedModel = parseModel(json);
    return _cachedModel;
  } catch (err) {
    console.error('Error loading model:', err);
    return null;
  }
}

export function runInference(
  rainfall72h: number,
  humidity: number,
  temperature: number,
  model: LoadedModel
): MLPrediction {
  const raw = [rainfall72h, humidity, temperature];
  const normalized = normalize(raw, model._data.scalerMean, model._data.scalerStd);

  let probability: number;
  switch (model._data.type) {
    case 'random_forest':
      probability = rfPredict(model._data, normalized);
      break;
    case 'gradient_boosting':
      probability = gbPredict(model._data, normalized);
      break;
    case 'logistic_regression':
      probability = lrPredict(model._data, normalized);
      break;
    default:
      probability = 0.5;
  }

  probability = Math.max(0, Math.min(1, probability));
  const outbreak = probability >= 0.5;
  const confidence: MLPrediction['confidence'] =
    probability < 0.25 || probability > 0.75 ? 'high' :
    probability < 0.35 || probability > 0.65 ? 'medium' : 'low';

  const riskBand: MLPrediction['riskBand'] =
    probability >= 0.75 ? 'Critical' :
    probability >= 0.5  ? 'High Risk' :
    probability >= 0.25 ? 'Caution' : 'Safe';

  return { probability, outbreak, confidence, riskBand, modelName: model.modelName };
}
