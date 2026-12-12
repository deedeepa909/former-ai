import { useMemo, useState } from 'react';
import { Header } from './components/layout/Header';
import { MobileNav } from './components/layout/MobileNav';
import { Sidebar } from './components/layout/Sidebar';
import { AnimatedPage } from './components/motion/MotionPrimitives';
import { DEFAULT_COMMODITY, DEFAULT_MARKET } from './data/demoData';
import { DataManagementPage } from './pages/DataManagementPage';
import { MarketRecommendationPage } from './pages/MarketRecommendationPage';
import { OverviewPage } from './pages/OverviewPage';
import { PriceForecastingPage } from './pages/PriceForecastingPage';
import { SupplyDemandPage } from './pages/SupplyDemandPage';
import { WhatIfSimulationPage } from './pages/WhatIfSimulationPage';
import { Commodity, HorizonDays, Market, NavPageId } from './types/market';
import { getContextualAlerts } from './utils/marketCalculations';

export function App() {
  const [activePage, setActivePage] = useState<NavPageId>('overview');
  const [commodity, setCommodity] = useState<Commodity>(DEFAULT_COMMODITY);
  const [market, setMarket] = useState<Market>(DEFAULT_MARKET);
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(7);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const alerts = useMemo(
    () => getContextualAlerts(commodity, market),
    [commodity, market]
  );

  const handleSelectSearchMatch = (c: Commodity, m: Market) => {
    setCommodity(c);
    setMarket(m);
    setActivePage('overview');
  };

  return (
    <div className="min-h-screen bg-[#F7F9F5] text-[#192C22]">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />

      <div
        className={`flex min-h-screen flex-col transition-[padding-left] duration-250 ease-out ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <Header
          activePage={activePage}
          commodity={commodity}
          market={market}
          alerts={alerts}
          onChangeCommodity={setCommodity}
          onChangeMarket={setMarket}
          onSelectSearchMatch={handleSelectSearchMatch}
          onOpenMobileDrawer={() => setMobileDrawerOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-24 sm:px-6 lg:pb-8">
          <AnimatedPage pageKey={activePage}>
            {activePage === 'overview' && (
              <OverviewPage
                commodity={commodity}
                market={market}
                horizonDays={horizonDays}
                onChangeHorizon={setHorizonDays}
                onNavigate={setActivePage}
                alerts={alerts}
              />
            )}
            {activePage === 'data-management' && <DataManagementPage />}
            {activePage === 'price-forecasting' && (
              <PriceForecastingPage
                commodity={commodity}
                market={market}
                horizonDays={horizonDays}
                onChangeHorizon={setHorizonDays}
              />
            )}
            {activePage === 'supply-demand' && (
              <SupplyDemandPage
                commodity={commodity}
                market={market}
                alerts={alerts}
              />
            )}
            {activePage === 'market-recommendation' && (
              <MarketRecommendationPage
                commodity={commodity}
                originMarket={market}
              />
            )}
            {activePage === 'what-if' && (
              <WhatIfSimulationPage commodity={commodity} market={market} />
            )}
          </AnimatedPage>
        </main>
      </div>

      <MobileNav
        activePage={activePage}
        onSelectPage={setActivePage}
        drawerOpen={mobileDrawerOpen}
        onCloseDrawer={() => setMobileDrawerOpen(false)}
      />
    </div>
  );
}

export default App;
