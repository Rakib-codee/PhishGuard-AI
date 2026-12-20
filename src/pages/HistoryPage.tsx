import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ApiError,
  csvExportUrl,
  deleteScan,
  fetchScans,
} from '../services/api';
import type { ScanListResponse } from '../types/api';
import { BackendOfflineNotice } from '../components/BackendOfflineNotice';
import {
  classificationBadgeClasses,
  classificationLabel,
  formatScanTime,
  riskCategoryColor,
  truncateUrl,
} from '../utils/risk';

interface HistoryPageProps {
  onSelectScan: (scanId: number) => void;
}

const CLASSIFICATION_OPTIONS = [
  { value: '', label: 'All classifications' },
  { value: 'legitimate', label: 'Legitimate' },
  { value: 'suspicious', label: 'Suspicious' },
  { value: 'phishing', label: 'Phishing' },
];

const PAGE_SIZE = 10;

export function HistoryPage({ onSelectScan }: HistoryPageProps) {
  const [data, setData] = useState<ScanListResponse | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [classification, setClassification] = useState('');
  const [sort, setSort] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await fetchScans({
        search,
        classification,
        page,
        pageSize: PAGE_SIZE,
        sort,
      });
      setData(result);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Scan history could not be loaded.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [search, classification, page, sort]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleDelete = async (scanId: number) => {
    if (!window.confirm('Delete this scan record permanently?')) {
      return;
    }
    setDeletingId(scanId);
    try {
      await deleteScan(scanId);
      await load();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'The scan record could not be deleted.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (error && !data) {
    return <BackendOfflineNotice message={error} />;
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Scan History
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Persistent SQLite audit log — {data?.total ?? 0} record(s)
            </p>
          </div>
          <a
            href={csvExportUrl(search, classification)}
            download
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search URLs or domains..."
              className="w-full rounded-lg border border-slate-700 bg-[#0B1120] py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-600 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
          </form>
          <select
            value={classification}
            onChange={(event) => {
              setClassification(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          >
            {CLASSIFICATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              setSort((prev) => (prev === 'desc' ? 'asc' : 'desc'))
            }
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0B1120] px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {sort === 'desc' ? (
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{sort === 'desc' ? 'Newest first' : 'Oldest first'}</span>
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 text-sm text-amber-300">
            {error}
          </p>
        )}

        <div className="mt-5 overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-300">
              <Loader2 className="h-5 w-5 animate-spin text-blue-400" aria-hidden="true" />
              <span>Loading scan history...</span>
            </div>
          ) : !data || data.items.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-400">
              No scan records match the current filters.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                  <th className="py-3 pr-4">URL</th>
                  <th className="py-3 pr-4">Classification</th>
                  <th className="py-3 pr-4">Risk</th>
                  <th className="py-3 pr-4">Scanned</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {data.items.map((item) => (
                  <tr key={item.id} className="align-middle">
                    <td className="max-w-0 py-3.5 pr-4">
                      <button
                        type="button"
                        onClick={() => onSelectScan(item.id)}
                        className="block max-w-full truncate font-mono text-xs text-teal-400 hover:text-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                        title={item.url}
                      >
                        {truncateUrl(item.url)}
                      </button>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {item.domain}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${classificationBadgeClasses(item.classification)}`}
                      >
                        {classificationLabel(item.classification)}
                      </span>
                    </td>
                    <td
                      className={`py-3.5 pr-4 font-mono text-sm font-semibold tabular-nums ${riskCategoryColor(item.risk_category)}`}
                    >
                      {item.risk_score.toFixed(0)}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-slate-400 tabular-nums">
                      {formatScanTime(item.created_at)}
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        aria-label={`Delete scan ${item.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                      >
                        {deletingId === item.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {data && data.total > PAGE_SIZE && (
          <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
            <p className="text-xs text-slate-400 tabular-nums">
              Page {data.page} of {totalPages} · {data.total} records
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={page >= totalPages}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
