import type { BulkScanItemResult } from '../types/api';

export const MAX_BULK_URLS = 50;

/**
 * Parse pasted text or an uploaded .txt/.csv file into a URL list.
 * Accepts one URL per line, comma/semicolon separated values, and CSV
 * files whose first column holds the URL (a `url` header row is skipped).
 * Duplicates and blank lines are removed, order is preserved.
 */
export function parseBulkUrls(text: string): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    // Only the first column of a CSV row is a URL; later columns are
    // usually labels/notes.
    const firstField = line.split(/[,;]/)[0] ?? '';
    const candidate = firstField.trim().replace(/^["']|["']$/g, '').trim();
    if (!candidate || candidate.toLowerCase() === 'url') continue;
    if (!seen.has(candidate)) {
      seen.add(candidate);
      urls.push(candidate);
    }
  }
  return urls;
}

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Build a downloadable CSV report for a finished bulk scan. */
export function buildBulkCsv(results: BulkScanItemResult[]): string {
  const header = [
    'url',
    'success',
    'classification',
    'risk_score',
    'risk_category',
    'domain',
    'scan_id',
    'error',
  ];
  const rows = results.map((item) =>
    [
      item.scan?.url ?? item.url,
      item.success ? 'yes' : 'no',
      item.scan?.classification ?? '',
      item.scan?.risk_score ?? '',
      item.scan?.risk_category ?? '',
      item.scan?.domain ?? '',
      item.scan?.id ?? '',
      item.error ?? '',
    ]
      .map(csvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

/** Sort bulk results highest-risk first; failures go last. */
export function sortBulkResults(
  results: BulkScanItemResult[]
): BulkScanItemResult[] {
  return [...results].sort((a, b) => {
    if (a.success !== b.success) return a.success ? -1 : 1;
    return (b.scan?.risk_score ?? 0) - (a.scan?.risk_score ?? 0);
  });
}
