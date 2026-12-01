import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiError, fetchAnalytics } from '../services/api';
import type { AnalyticsResponse } from '../types/api';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';

const CLASSIFICATION_COLORS: Record<string, string> = {
  legitimate: '#34d399',
  suspicious: '#fbbf24',
  phishing: '#f87171',
};

const tooltipStyle = {
  backgroundColor: '#0B1120',
  border: '1px solid #1e293b',
  borderRadius: '0.5rem',
  fontSize: '0.75rem',
};

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAnalytics()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : 'Analytics could not be loaded.'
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
        <span>Loading analytics...</span>
      </div>
    );
  }

  if (error || !data) {
    return <BackendOfflineNotice message={error ?? undefined} />;
  }

  const classificationData = Object.entries(data.classification_counts).map(
    ([name, value]) => ({ name, value })
  );

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-400">Total Scans</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-100 tabular-nums">
            {data.total_scans.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-400">Average Risk Score</p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-100 tabular-nums">
            {data.average_risk_score.toFixed(1)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-400">Phishing Detected</p>
          <p className="mt-2 font-display text-3xl font-bold text-red-400 tabular-nums">
            {(data.classification_counts.phishing ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-400">Legitimate</p>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-400 tabular-nums">
            {(data.classification_counts.legitimate ?? 0).toLocaleString()}
          </p>
        </div>
      </section>

      {data.total_scans === 0 && (
        <p className="rounded-xl border border-slate-800 bg-[#111827] p-6 text-sm text-slate-400">
          No scans recorded yet. Charts populate automatically as URLs are
          analyzed through the scanner.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Daily Scan Activity (14 days)
          </h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.daily_activity}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  tickFormatter={(value: string) => value.slice(5)}
                />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="phishing" stroke="#f87171" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="suspicious" stroke="#fbbf24" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="legitimate" stroke="#34d399" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Classification Breakdown
          </h3>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={classificationData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                >
                  {classificationData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={CLASSIFICATION_COLORS[entry.name] ?? '#64748b'}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-[#111827] p-6 xl:col-span-2">
          <h3 className="font-display text-base font-semibold text-slate-100">
            Risk Score Distribution
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Scan counts per 10-point risk band (0 = low risk, 100 = high risk)
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.risk_distribution}>
                <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                <XAxis dataKey="band" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {data.risk_distribution.map((entry) => {
                    const low = parseInt(entry.band.split('-')[0], 10);
                    const color =
                      low >= 70 ? '#f87171' : low >= 30 ? '#fbbf24' : '#34d399';
                    return <Cell key={entry.band} fill={color} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
