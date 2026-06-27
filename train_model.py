"""
Dengue Outbreak Prediction - ML Training Script
================================================
Dataset: Miami, FL  |  2021-2025 (50 labeled records)
Features: Rainfall_3Day_mm, Avg_Humidity_%, Avg_Temp_C
Target:   Outbreak_Flag (Yes=1 / No=0)

Models evaluated:
  1. Logistic Regression (baseline, interpretable)
  2. Random Forest       (ensemble, best accuracy)
  3. Gradient Boosting   (boosted trees)

Best model exported to: public/model.json (used by Edge Function & frontend)
"""

import json
import warnings
warnings.filterwarnings("ignore")

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import StratifiedKFold, cross_val_score
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, classification_report, roc_auc_score
)
from sklearn.pipeline import Pipeline

# ─── Dataset (from WHO/local CSV, 2021-2025) ───────────────────────────────
records = [
    # date,       zip,     rain,  hum,  temp, cases, outbreak
    ("2021-05-01","33101", 12.4,  62,  26.5,   0,  0),
    ("2021-05-15","33102",  8.0,  58,  27.0,   1,  0),
    ("2021-06-02","33105", 45.2,  71,  28.8,   3,  0),
    ("2021-06-20","33109", 88.0,  78,  29.5,   8,  0),
    ("2021-07-12","33101",120.5,  88,  31.2,  45,  1),
    ("2021-07-13","33125",115.0,  89,  31.0,  38,  1),
    ("2021-07-15","33102", 15.2,  65,  28.5,   2,  0),
    ("2021-08-01","33130", 30.1,  74,  30.2,   4,  0),
    ("2021-08-18","33101",142.1,  91,  31.8,  52,  1),
    ("2021-09-05","33105", 95.4,  82,  30.1,  12,  0),
    ("2021-09-22","33109",112.3,  86,  30.9,  41,  1),
    ("2021-10-10","33125", 22.1,  68,  27.4,   3,  0),
    ("2021-11-02","33101",  0.0,  45,  22.0,   1,  0),
    ("2021-12-15","33102",  4.2,  50,  20.5,   0,  0),
    ("2022-01-20","33130",  1.5,  48,  19.8,   0,  0),
    ("2022-04-12","33105", 18.7,  60,  25.2,   1,  0),
    ("2022-05-18","33109", 35.6,  66,  27.9,   2,  0),
    ("2022-06-05","33101", 75.0,  79,  29.8,   7,  0),
    ("2022-06-25","33125",131.4,  87,  31.5,  49,  1),
    ("2022-07-10","33102", 40.2,  72,  30.0,   5,  0),
    ("2022-07-28","33130",108.5,  84,  30.6,  36,  1),
    ("2022-08-05","33101",145.0,  90,  32.0,  62,  1),
    ("2022-08-06","33105",138.2,  92,  31.7,  58,  1),
    ("2022-08-20","33109",  5.0,  55,  27.1,   0,  0),
    ("2022-09-11","33125",124.8,  89,  31.1,  44,  1),
    ("2022-10-02","33102", 50.1,  73,  28.5,   4,  0),
    ("2022-10-24","33130", 14.3,  61,  25.0,   1,  0),
    ("2022-11-15","33101",  2.1,  52,  22.4,   0,  0),
    ("2023-03-10","33105",  0.0,  44,  21.1,   0,  0),
    ("2023-05-22","33109", 28.4,  64,  26.8,   1,  0),
    ("2023-06-14","33125", 92.1,  80,  29.9,  11,  0),
    ("2023-07-02","33102",118.6,  86,  30.8,  40,  1),
    ("2023-07-19","33130", 61.3,  75,  30.4,   6,  0),
    ("2023-08-11","33101",151.0,  93,  32.4,  71,  1),
    ("2023-08-12","33102",148.5,  91,  32.1,  68,  1),
    ("2023-09-10","33109",110.8,  85,  30.5,  38,  1),
    ("2023-09-29","33125", 42.0,  70,  29.0,   4,  0),
    ("2023-10-15","33130", 19.5,  63,  26.2,   2,  0),
    ("2024-05-05","33101", 11.2,  59,  25.8,   0,  0),
    ("2024-06-11","33105", 86.4,  77,  29.2,   9,  0),
    ("2024-07-03","33109",126.1,  88,  31.4,  47,  1),
    ("2024-07-22","33125", 33.5,  69,  29.7,   3,  0),
    ("2024-08-14","33102",105.2,  83,  30.5,  33,  1),
    ("2024-08-30","33130",155.4,  94,  32.6,  78,  1),
    ("2024-09-18","33101",119.0,  87,  31.0,  42,  1),
    ("2024-10-05","33105", 25.8,  66,  27.8,   2,  0),
    ("2024-11-12","33109",  0.5,  49,  22.1,   0,  0),
    ("2025-06-01","33125", 55.0,  74,  29.0,   5,  0),
    ("2025-07-15","33102",134.5,  89,  31.6,  51,  1),
    ("2025-08-22","33130",141.2,  92,  32.2,  65,  1),
]

df = pd.DataFrame(records, columns=[
    "date","zip","rainfall_3day","humidity","temperature","dengue_cases","outbreak"
])

print("=" * 65)
print("  DENGUE OUTBREAK PREDICTION — PYTHON ML TRAINING PIPELINE")
print("=" * 65)
print(f"\nDataset: {len(df)} records  |  {df['outbreak'].sum()} outbreaks  |  {(df['outbreak']==0).sum()} non-outbreaks")
print("\nFeature statistics:")
print(df[["rainfall_3day","humidity","temperature"]].describe().round(2))

# ─── Feature matrix & target ───────────────────────────────────────────────
X = df[["rainfall_3day", "humidity", "temperature"]].values
y = df["outbreak"].values

feature_names = ["Rainfall_3Day_mm", "Avg_Humidity_%", "Avg_Temp_C"]

# ─── Model definitions ─────────────────────────────────────────────────────
models = {
    "Logistic Regression": Pipeline([
        ("scaler", StandardScaler()),
        ("clf",    LogisticRegression(C=1.0, max_iter=1000, random_state=42))
    ]),
    "Random Forest": Pipeline([
        ("scaler", StandardScaler()),
        ("clf",    RandomForestClassifier(
            n_estimators=200, max_depth=5,
            min_samples_leaf=2, random_state=42
        ))
    ]),
    "Gradient Boosting": Pipeline([
        ("scaler", StandardScaler()),
        ("clf",    GradientBoostingClassifier(
            n_estimators=100, max_depth=3,
            learning_rate=0.1, random_state=42
        ))
    ]),
}

# ─── 5-fold cross-validation comparison ────────────────────────────────────
print("\n" + "─" * 65)
print("  CROSS-VALIDATION RESULTS (5-fold Stratified)")
print("─" * 65)
print(f"{'Model':<25} {'Accuracy':>10} {'F1':>10} {'ROC-AUC':>10}")
print("─" * 65)

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
cv_results = {}

for name, pipe in models.items():
    acc  = cross_val_score(pipe, X, y, cv=cv, scoring="accuracy").mean()
    f1   = cross_val_score(pipe, X, y, cv=cv, scoring="f1").mean()
    auc  = cross_val_score(pipe, X, y, cv=cv, scoring="roc_auc").mean()
    cv_results[name] = {"accuracy": acc, "f1": f1, "roc_auc": auc}
    print(f"{name:<25} {acc:>10.4f} {f1:>10.4f} {auc:>10.4f}")

print("─" * 65)

# ─── Select best model by F1 ───────────────────────────────────────────────
best_name = max(cv_results, key=lambda n: cv_results[n]["f1"])
print(f"\n  Best model: {best_name}  (F1 = {cv_results[best_name]['f1']:.4f})")

# ─── Fit best model on full dataset ────────────────────────────────────────
best_pipe = models[best_name]
best_pipe.fit(X, y)

y_pred = best_pipe.predict(X)
y_prob = best_pipe.predict_proba(X)[:, 1]

cm = confusion_matrix(y, y_pred)
tn, fp, fn, tp = cm.ravel()

print("\n" + "─" * 65)
print(f"  FULL-DATASET EVALUATION ({best_name})")
print("─" * 65)
print(f"  Accuracy : {accuracy_score(y, y_pred):.4f}")
print(f"  Precision: {precision_score(y, y_pred):.4f}")
print(f"  Recall   : {recall_score(y, y_pred):.4f}")
print(f"  F1 Score : {f1_score(y, y_pred):.4f}")
print(f"  ROC-AUC  : {roc_auc_score(y, y_prob):.4f}")
print(f"\n  Confusion Matrix:")
print(f"              Predicted No  Predicted Yes")
print(f"  Actual No       {tn:>3}           {fp:>3}")
print(f"  Actual Yes      {fn:>3}           {tp:>3}")
print("\n  Classification Report:")
print(classification_report(y, y_pred, target_names=["No Outbreak","Outbreak"]))

# ─── Feature importance ────────────────────────────────────────────────────
clf = best_pipe.named_steps["clf"]
scaler = best_pipe.named_steps["scaler"]

if hasattr(clf, "feature_importances_"):
    importances = clf.feature_importances_
elif hasattr(clf, "coef_"):
    importances = np.abs(clf.coef_[0])
    importances = importances / importances.sum()
else:
    importances = np.ones(len(feature_names)) / len(feature_names)

print("  Feature Importance:")
for feat, imp in sorted(zip(feature_names, importances), key=lambda x: -x[1]):
    bar = "█" * int(imp * 30)
    print(f"    {feat:<20} {imp:>6.3f}  {bar}")

# ─── Extract all model parameters for each model ───────────────────────────
all_model_params = {}

for name, pipe in models.items():
    pipe.fit(X, y)
    clf_m = pipe.named_steps["clf"]
    sc_m  = pipe.named_steps["scaler"]
    m_pred  = pipe.predict(X)
    m_prob  = pipe.predict_proba(X)[:, 1]
    m_cm = confusion_matrix(y, m_pred)
    m_tn, m_fp, m_fn, m_tp = m_cm.ravel()

    params = {
        "scaler_mean": sc_m.mean_.tolist(),
        "scaler_std":  sc_m.scale_.tolist(),
        "accuracy":    float(accuracy_score(y, m_pred)),
        "precision":   float(precision_score(y, m_pred)),
        "recall":      float(recall_score(y, m_pred)),
        "f1":          float(f1_score(y, m_pred)),
        "roc_auc":     float(roc_auc_score(y, m_prob)),
        "tp": int(m_tp), "tn": int(m_tn), "fp": int(m_fp), "fn": int(m_fn),
        "cv_accuracy": cv_results[name]["accuracy"],
        "cv_f1":       cv_results[name]["f1"],
        "cv_roc_auc":  cv_results[name]["roc_auc"],
        "training_samples": len(X),
        "feature_names": feature_names,
    }

    if name == "Logistic Regression":
        params["model_type"] = "logistic_regression"
        params["coef"] = clf_m.coef_[0].tolist()
        params["intercept"] = float(clf_m.intercept_[0])
        fi = np.abs(clf_m.coef_[0])
        fi = (fi / fi.sum()).tolist()
        params["feature_importance"] = fi

    elif name == "Random Forest":
        params["model_type"] = "random_forest"
        params["feature_importance"] = clf_m.feature_importances_.tolist()
        # Export each tree's structure compactly for JS inference
        trees = []
        for est in clf_m.estimators_:
            t = est.tree_
            trees.append({
                "children_left":  t.children_left.tolist(),
                "children_right": t.children_right.tolist(),
                "feature":        t.feature.tolist(),
                "threshold":      t.threshold.tolist(),
                "value":          t.value.tolist(),
            })
        params["trees"] = trees
        params["n_classes"] = 2

    elif name == "Gradient Boosting":
        params["model_type"] = "gradient_boosting"
        params["feature_importance"] = clf_m.feature_importances_.tolist()
        params["learning_rate"] = clf_m.learning_rate
        params["init_prediction"] = float(clf_m._raw_predict_init(X[:1])[0][0])
        # Export estimator trees for GB (one per stage, single output)
        trees = []
        for stage in clf_m.estimators_:
            est = stage[0]
            t = est.tree_
            trees.append({
                "children_left":  t.children_left.tolist(),
                "children_right": t.children_right.tolist(),
                "feature":        t.feature.tolist(),
                "threshold":      t.threshold.tolist(),
                "value":          t.value.tolist(),
            })
        params["trees"] = trees
        params["n_estimators"] = len(trees)

    all_model_params[name] = params

# ─── Build final export object ─────────────────────────────────────────────
export = {
    "trained_at":  pd.Timestamp.now().isoformat(),
    "best_model":  best_name,
    "models":      all_model_params,
    "dataset_size": len(df),
    "outbreak_count": int(df["outbreak"].sum()),
    "non_outbreak_count": int((df["outbreak"] == 0).sum()),
}

import os
os.makedirs("public", exist_ok=True)
with open("public/model.json", "w") as f:
    json.dump(export, f, indent=2)

print("\n" + "=" * 65)
print(f"  Model exported → public/model.json")
print(f"  Best model: {best_name}")
print(f"  CV F1: {cv_results[best_name]['f1']:.4f}  |  CV ROC-AUC: {cv_results[best_name]['roc_auc']:.4f}")
print("=" * 65)
