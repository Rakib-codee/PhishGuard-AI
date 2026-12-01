import {
  Activity,
  BarChart3,
  Cpu,
  FileSearch,
  History,
  Info,
  LayoutDashboard,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { PageId } from '../types/api';

interface NavItem {
  id: PageId;
  label: string;
  milestoneNote: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    milestoneNote: 'Active',
    icon: LayoutDashboard,
  },
  {
    id: 'scanner',
    label: 'URL Scanner',
    milestoneNote: 'Weeks 3–5',
    icon: Activity,
  },
  {
    id: 'results',
    label: 'Scan Results',
    milestoneNote: 'Weeks 5–6',
    icon: FileSearch,
  },
  {
    id: 'history',
    label: 'Scan History',
    milestoneNote: 'Weeks 5–6',
    icon: History,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    milestoneNote: 'Week 6',
    icon: BarChart3,
  },
  {
    id: 'model-info',
    label: 'Model Info',
    milestoneNote: 'Week 4',
    icon: Cpu,
  },
  {
    id: 'about',
    label: 'About',
    milestoneNote: 'Active',
    icon: Info,
  },
];

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Primary Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800 bg-[#0F172A] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-100 whitespace-nowrap">
              PhishGuard AI
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-md text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-blue-400' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <span
                  className={`text-xs tabular-nums whitespace-nowrap ${
                    item.milestoneNote === 'Active'
                      ? 'text-teal-400'
                      : 'text-slate-500'
                  }`}
                >
                  {item.milestoneNote}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 px-5 py-4 text-xs leading-relaxed text-slate-400">
          <p className="font-medium text-slate-300">Milestone 1 Baseline</p>
          <p className="mt-1">
            Risk estimator only. Never guarantees that any website is safe.
          </p>
        </div>
      </aside>
    </>
  );
}
