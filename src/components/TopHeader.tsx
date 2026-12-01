import { Menu, RefreshCw } from 'lucide-react';
import type { HealthConnectionStatus, PageId } from '../types/api';

const PAGE_TITLES: Record<PageId, string> = {
  dashboard: 'Security Platform Overview',
  scanner: 'URL Scanner',
  results: 'Scan Results',
  history: 'Scan History',
  analytics: 'Analytics',
  'model-info': 'Model Information',
  about: 'About PhishGuard AI',
};

interface TopHeaderProps {
  activePage: PageId;
  connectionStatus: HealthConnectionStatus;
  isRefreshing: boolean;
  onRefreshHealth: () => void;
  onOpenMobileMenu: () => void;
}

export function TopHeader({
  activePage,
  connectionStatus,
  isRefreshing,
  onRefreshHealth,
  onOpenMobileMenu,
}: TopHeaderProps) {
  const statusLabel =
    connectionStatus === 'connected'
      ? 'API Connected'
      : connectionStatus === 'degraded'
        ? 'API Degraded'
        : connectionStatus === 'checking'
          ? 'Checking API'
          : 'API Offline';

  const statusTone =
    connectionStatus === 'connected'
      ? 'text-emerald-400'
      : connectionStatus === 'degraded'
        ? 'text-amber-400'
        : connectionStatus === 'checking'
          ? 'text-blue-400'
          : 'text-amber-400';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-800 bg-[#0F172A]/90 px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-slate-100 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="truncate">PhishGuard AI</span>
            <span aria-hidden="true">/</span>
            <span className="truncate text-slate-300">Full Platform</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium whitespace-nowrap ${statusTone}`}>
              {statusLabel}
            </span>
          </div>
          <h1 className="truncate font-display text-base font-semibold text-slate-100 sm:text-lg">
            {PAGE_TITLES[activePage]}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={onRefreshHealth}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-blue-500 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Checking...' : 'Check API Health'}</span>
        </button>
      </div>
    </header>
  );
}
