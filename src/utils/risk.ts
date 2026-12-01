import type { RiskCategory, ScanClassification } from '../types/api';

export function riskCategoryColor(category: RiskCategory): string {
  switch (category) {
    case 'High':
      return 'text-red-400';
    case 'Medium':
      return 'text-amber-400';
    default:
      return 'text-emerald-400';
  }
}

export function classificationBadgeClasses(
  classification: ScanClassification
): string {
  switch (classification) {
    case 'phishing':
      return 'bg-red-500/15 text-red-400 border border-red-500/30';
    case 'suspicious':
      return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
    default:
      return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
  }
}

export function classificationLabel(
  classification: ScanClassification
): string {
  switch (classification) {
    case 'phishing':
      return 'Phishing';
    case 'suspicious':
      return 'Suspicious';
    default:
      return 'Legitimate';
  }
}

export function riskGaugeColor(riskScore: number): string {
  if (riskScore >= 70) {
    return '#f87171';
  }
  if (riskScore >= 30) {
    return '#fbbf24';
  }
  return '#34d399';
}

export function formatScanTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatProbability(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatFeatureName(feature: string): string {
  return feature
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function truncateUrl(url: string, maxLength = 72): string {
  if (url.length <= maxLength) {
    return url;
  }
  return `${url.slice(0, maxLength - 1)}…`;
}
