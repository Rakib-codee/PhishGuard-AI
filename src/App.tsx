import { useCallback, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { useBackendHealth } from './hooks/useBackendHealth';
import { AboutPage } from './pages/AboutPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { ModelInfoPage } from './pages/ModelInfoPage';
import { ResultsPage } from './pages/ResultsPage';
import { ScannerPage } from './pages/ScannerPage';
import type { PageId, ScanResult } from './types/api';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [latestScan, setLatestScan] = useState<ScanResult | null>(null);
  const [selectedScanId, setSelectedScanId] = useState<number | null>(null);
  const { health, isRefreshing, checkHealth } = useBackendHealth();

  const handleScanComplete = useCallback((scan: ScanResult) => {
    setLatestScan(scan);
    setSelectedScanId(scan.id);
    setActivePage('results');
  }, []);

  const handleSelectScanFromHistory = useCallback((scanId: number) => {
    setLatestScan(null);
    setSelectedScanId(scanId);
    setActivePage('results');
  }, []);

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
                onSelectScan={handleSelectScanFromHistory}
              />
            )}

            {activePage === 'scanner' && (
              <ScannerPage onScanComplete={handleScanComplete} />
            )}

            {activePage === 'results' && (
              <ResultsPage
                scan={latestScan}
                scanId={selectedScanId}
                onNewScan={() => setActivePage('scanner')}
              />
            )}

            {activePage === 'history' && (
              <HistoryPage onSelectScan={handleSelectScanFromHistory} />
            )}

            {activePage === 'analytics' && <AnalyticsPage />}

            {activePage === 'model-info' && <ModelInfoPage />}

            {activePage === 'about' && <AboutPage />}
          </div>
        </main>
      </div>
    </div>
  );
}
