import type { RiskCategory } from '../types/api';
import { riskGaugeColor } from '../utils/risk';

interface RiskGaugeProps {
  riskScore: number;
  riskCategory: RiskCategory;
}

export function RiskGauge({ riskScore, riskCategory }: RiskGaugeProps) {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, riskScore));
  const filled = (clamped / 100) * circumference;
  const color = riskGaugeColor(clamped);

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke="#1e293b"
            strokeWidth="12"
          />
          <circle
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-display text-4xl font-bold tabular-nums"
            style={{ color }}
          >
            {clamped.toFixed(0)}
          </span>
          <span className="mt-0.5 text-xs text-slate-400">/ 100 risk</span>
        </div>
      </div>
      <p className="mt-3 text-sm font-semibold" style={{ color }}>
        {riskCategory} Risk
      </p>
    </div>
  );
}
