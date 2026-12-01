import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { useBackendHealth } from './hooks/useBackendHealth';
import { AboutPage } from './pages/AboutPage';
import { DashboardPage } from './pages/DashboardPage';
import { MilestonePlaceholderPage } from './pages/MilestonePlaceholderPage';
import type { PageId } from './types/api';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { health, isRefreshing, checkHealth } = useBackendHealth();

  return (
    <div className="flex min-h-screen bg-[#0B1120] text-slate-100">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          activePage={activePage}
          connectionStatus={health.connectionStatus}
          isRefreshing={isRefreshing}
          onRefreshHealth={() => void checkHealth()}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {activePage === 'dashboard' && (
              <DashboardPage
                health={health}
                isRefreshing={isRefreshing}
                onRefreshHealth={() => void checkHealth()}
                onNavigate={setActivePage}
              />
            )}

            {activePage === 'about' && <AboutPage />}

            {activePage !== 'dashboard' && activePage !== 'about' && (
              <MilestonePlaceholderPage
                pageId={activePage}
                onBackToDashboard={() => setActivePage('dashboard')}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
