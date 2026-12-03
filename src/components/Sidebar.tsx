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
  ChevronRight,
  Terminal,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
    milestoneNote: 'Active',
    icon: Activity,
  },
  {
    id: 'results',
    label: 'Scan Results',
    milestoneNote: 'Active',
    icon: FileSearch,
  },
  {
    id: 'history',
    label: 'Scan History',
    milestoneNote: 'Active',
    icon: History,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    milestoneNote: 'Active',
    icon: BarChart3,
  },
  {
    id: 'model-info',
    label: 'Model Info',
    milestoneNote: 'Active',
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
  const [hoveredPage, setHoveredPage] = useState<PageId | null>(null);

  const handleSelect = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  // Prevent background scrolling when mobile navigation is open.
  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-all duration-300 lg:hidden ${
          mobileOpen
            ? 'visible opacity-100'
            : 'invisible opacity-0 pointer-events-none'
        }`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      {/* Main Sidebar */}
      <aside
        aria-label="Primary Navigation"
        aria-hidden={!mobileOpen && undefined}
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-64 flex-col
          overflow-hidden
          border-r border-emerald-500/10
          bg-[#080E18]
          shadow-[10px_0_40px_rgba(0,0,0,0.35)]
          transition-transform duration-300 ease-out
          lg:static lg:translate-x-0
          lg:shadow-none
          ${
            mobileOpen
              ? 'translate-x-0'
              : '-translate-x-full'
          }
        `}
      >
        {/* Ambient background effects */}
        <div
          className="pointer-events-none absolute -left-24 top-20 h-64 w-64 rounded-full bg-emerald-500/[0.07] blur-[100px]"
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute -right-24 bottom-20 h-64 w-64 rounded-full bg-blue-500/[0.06] blur-[100px]"
          aria-hidden="true"
        />

        {/* Brand Header */}
        <div className="relative flex h-20 shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="group flex items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-400/20 bg-emerald-400/[0.08] transition-all duration-300 group-hover:border-emerald-400/50 group-hover:bg-emerald-400/15 group-hover:shadow-[0_0_20px_rgba(52,211,153,0.15)]">
              <img
                src="/src/logo/logo.png"
                alt="PhishGuard AI Logo"
                className="h-full w-full object-contain"
              />

              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#080E18] bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
            </span>

            <span className="flex flex-col">
              <span className="font-display text-[15px] font-bold tracking-wide text-slate-100">
                PhishGuard
                <span className="text-emerald-400"> AI</span>
              </span>

              <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">
                Threat Intelligence
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.06] text-slate-400 transition-all duration-200 hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* System Status */}
        <div className="relative mx-4 mt-5 rounded-xl border border-emerald-400/10 bg-emerald-400/[0.035] px-3.5 py-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-slate-500">
              System Status
            </span>

            <span className="flex items-center gap-1.5 font-mono text-[10px] font-medium text-emerald-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              ONLINE
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-emerald-400/70" />
            <span className="font-mono text-[10px] text-slate-400">
              Security engine initialized
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="relative mt-6 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          <div className="mb-3 flex items-center justify-between px-3">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              Main Menu
            </span>

            <span className="font-mono text-[9px] text-slate-600">
              07 MODULES
            </span>
          </div>

          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            const isHovered = hoveredPage === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                onMouseEnter={() => setHoveredPage(item.id)}
                onMouseLeave={() => setHoveredPage(null)}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  animationDelay: `${index * 45}ms`,
                }}
                className={`
                  group relative flex w-full items-center
                  justify-between gap-2 overflow-hidden
                  rounded-xl px-3 py-3
                  text-sm font-medium
                  transition-all duration-200
                  animate-[sidebarEnter_0.4s_ease-out_both]
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-emerald-400
                  ${
                    isActive
                      ? 'border border-emerald-400/15 bg-emerald-400/[0.09] text-emerald-300 shadow-[inset_0_0_20px_rgba(16,185,129,0.04)]'
                      : 'border border-transparent text-slate-400 hover:border-white/[0.05] hover:bg-white/[0.035] hover:text-slate-100'
                  }
                `}
              >
                {/* Active indicator */}
                {isActive && (
                  <>
                    <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />

                    <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-emerald-400/[0.07] to-transparent" />
                  </>
                )}

                {/* Navigation icon and label */}
                <span className="relative z-10 flex min-w-0 items-center gap-3">
                  <span
                    className={`
                      flex h-8 w-8 shrink-0 items-center justify-center
                      rounded-lg transition-all duration-200
                      ${
                        isActive
                          ? 'bg-emerald-400/10 text-emerald-400'
                          : 'bg-white/[0.025] text-slate-500 group-hover:bg-white/[0.06] group-hover:text-emerald-300'
                      }
                    `}
                  >
                    <Icon
                      className={`
                        h-[17px] w-[17px]
                        transition-transform duration-300
                        ${
                          isHovered && !isActive
                            ? 'scale-110'
                            : ''
                        }
                      `}
                      aria-hidden="true"
                    />
                  </span>

                  <span className="truncate tracking-wide">
                    {item.label}
                  </span>
                </span>

                {/* Right-side indicator */}
                <span className="relative z-10 flex shrink-0 items-center gap-2">
                  {isActive ? (
                    <span className="font-mono text-[9px] uppercase tracking-wider text-emerald-400">
                      Current
                    </span>
                  ) : (
                    <span
                      className={`
                        h-1.5 w-1.5 rounded-full
                        transition-all duration-200
                        ${
                          isHovered
                            ? 'bg-emerald-400 shadow-[0_0_7px_rgba(52,211,153,0.8)]'
                            : 'bg-slate-700'
                        }
                      `}
                    />
                  )}

                  <ChevronRight
                    className={`
                      h-3.5 w-3.5 transition-all duration-200
                      ${
                        isActive
                          ? 'translate-x-0 text-emerald-400 opacity-100'
                          : 'text-slate-500 opacity-0 group-hover:translate-x-0.5 group-hover:opacity-100'
                      }
                    `}
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom Security Information */}
        <div className="relative border-t border-white/[0.06] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-emerald-400/70" />

            <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-slate-500">
              Security Protocol
            </span>
          </div>

          <div className="rounded-xl border border-white/[0.05] bg-white/[0.025] p-3">
            <div className="flex items-center justify-between">
              <span className="font-display text-xs font-semibold text-slate-300">
                PhishGuard AI
              </span>

              <span className="rounded-md border border-emerald-400/15 bg-emerald-400/[0.08] px-1.5 py-0.5 font-mono text-[9px] text-emerald-400">
                v1.0
              </span>
            </div>

            <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
              Risk estimator only. Website safety is never guaranteed.
            </p>

            <div className="mt-3 flex items-center justify-between border-t border-white/[0.05] pt-2">
              <span className="font-mono text-[9px] text-slate-600">
                ENCRYPTED INTERFACE
              </span>

              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/60" />
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}