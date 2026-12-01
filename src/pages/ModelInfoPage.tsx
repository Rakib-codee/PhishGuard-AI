import { useEffect, useState } from 'react';
import { Cpu, Loader2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, fetchModelInfo, fetchModelMetrics } from '../services/api';
import type { ModelInfo, ModelMetrics } from '../types/api';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import { formatFeatureName } from '../utils/risk';

const MODEL_LABELS: Record<string, string> = {
  random_forest: 'Random Forest',
  xgboost: 'XGBoost',
};

const tooltipStyle = {
  backgroundColor: '#0B1120',
  border: '1px solid #1e293b',
  borderRadius: '0.5rem',
  fontSize: '0.75rem',
};

function metricPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

export function ModelInfoPage() {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchModelInfo(), fetchModelMetrics()])
      .then(([infoResult, metricsResult]) => {
        if (!cancelled) {
          setInfo(infoResult);
          setMetrics(metricsResult);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Model information could not be loaded.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-3 py-24 text-sm text-slate-300">
        <Loader2 className="h-5 w-5 animate-spin text-blue-400" aria-hidden="true" />
        <span>Loading model information...</span>
      </div>
    );
  }

  if (error || !info) {
    return <BackendOfflineNotice message={error ?? undefined} />;
  }

  const importanceData =
    metrics?.top_feature_importances.random_forest?.map((item) => ({
      feature: formatFeatureName(item.feature),
      percentage: item.percentage,
    })) ?? [];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Trained Model Artifacts
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Joblib-serialized classifiers loaded by the inference engine
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              info.ml_engine_status === 'ready'
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-amber-500/15 text-amber-400'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            {info.ml_engine_status === 'ready' ? 'Models Ready' : 'Not Trained'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {Object.entries(info.models).map(([key, model]) => (
            <div
              key={key}
              className="rounded-lg border border-slate-800 bg-[#0B1120] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  {MODEL_LABELS[key] ?? key}
                </h3>
                {info.best_model === key && (
                  <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-xs font-medium text-blue-400">
                    Best ROC-AUC
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-xs text-slate-400">
                {model.algorithm} · {model.artifact}
              </p>
              {metrics?.evaluations[key] && (
                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Accuracy</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {metricPercent(metrics.evaluations[key].accuracy)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Precision</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {metricPercent(metrics.evaluations[key].precision)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Recall</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {metricPercent(metrics.evaluations[key].recall)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">F1 Score</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {metricPercent(metrics.evaluations[key].f1_score)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">ROC-AUC</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {metricPercent(metrics.evaluations[key].roc_auc)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">FPR</dt>
                    <dd className="font-mono text-slate-100 tabular-nums">
                      {metricPercent(metrics.evaluations[key].false_positive_rate)}
                    </dd>
                  </div>
                </dl>
              )}
            </div>
          ))}
        </div>

        {info.dataset && (
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-800 pt-5 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-slate-400">Training Rows</dt>
              <dd className="mt-1 font-mono text-sm text-slate-100 tabular-nums">
                {Number(info.dataset.train_rows ?? 0).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Held-Out Test Rows</dt>
              <dd className="mt-1 font-mono text-sm text-slate-100 tabular-nums">
                {Number(info.dataset.test_rows ?? 0).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Feature Count</dt>
              <dd className="mt-1 font-mono text-sm text-slate-100 tabular-nums">
                {info.feature_count}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-400">Split Strategy</dt>
              <dd className="mt-1 text-xs text-slate-300">
                {String(info.dataset.split_strategy ?? 'domain-grouped')}
              </dd>
            </div>
          </dl>
        )}
      </section>

      {metrics?.available && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Confusion Matrices (held-out test set)
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Object.entries(metrics.evaluations).map(([key, evaluation]) => (
                <div
                  key={key}
                  className="rounded-lg border border-slate-800 bg-[#0B1120] p-4"
                >
                  <p className="text-xs font-semibold text-slate-200">
                    {MODEL_LABELS[key] ?? key}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center text-xs">
                    <div className="rounded-md bg-emerald-500/10 p-2.5">
                      <p className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                        {evaluation.confusion_matrix.true_negative.toLocaleString()}
                      </p>
                      <p className="mt-0.5 text-slate-400">True Negative</p>
                    </div>
                    <div className="rounded-md bg-amber-500/10 p-2.5">
                      <p className="font-mono text-sm font-bold text-amber-400 tabular-nums">
                        {evaluation.confusion_matrix.false_positive.toLocaleString()}
                      </p>
                      <p className="mt-0.5 text-slate-400">False Positive</p>
                    </div>
                    <div className="rounded-md bg-red-500/10 p-2.5">
                      <p className="font-mono text-sm font-bold text-red-400 tabular-nums">
                        {evaluation.confusion_matrix.false_negative.toLocaleString()}
                      </p>
                      <p className="mt-0.5 text-slate-400">False Negative</p>
                    </div>
                    <div className="rounded-md bg-emerald-500/10 p-2.5">
                      <p className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                        {evaluation.confusion_matrix.true_positive.toLocaleString()}
                      </p>
                      <p className="mt-0.5 text-slate-400">True Positive</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
            <h3 className="font-display text-base font-semibold text-slate-100">
              Top Feature Importances (Random Forest)
            </h3>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={importanceData} layout="vertical">
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} unit="%" />
                  <YAxis
                    type="category"
                    dataKey="feature"
                    width={150}
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="percentage" radius={[0, 4, 4, 0]}>
                    {importanceData.map((entry, index) => (
                      <Cell
                        key={entry.feature}
                        fill={index < 3 ? '#38bdf8' : '#2dd4bf'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <h3 className="font-display text-base font-semibold text-slate-100">
          Ordered Feature Schema ({info.feature_count} features)
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Shared contract between offline training and live inference
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {info.feature_names.map((name, index) => (
            <div
              key={name}
              className="rounded-md border border-slate-800 bg-[#0B1120] px-3 py-2 font-mono text-xs text-slate-300"
            >
              <span className="mr-2 text-slate-500 tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              {name}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
