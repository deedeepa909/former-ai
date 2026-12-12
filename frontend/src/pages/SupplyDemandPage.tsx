import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowDownUp,
  Info,
  PackageCheck,
  ShoppingBasket,
  Truck,
  Warehouse,
} from 'lucide-react';
import { SupplyDemandBarChart } from '../components/charts/SupplyDemandBarChart';
import { MetricCard } from '../components/common/MetricCard';
import { StatusPill } from '../components/common/StatusPill';
import {
  BalanceGaugeIllustration,
  SupplyChainFlowIllustration,
} from '../components/illustrations/AgriculturalGraphics';
import {
  AnimatedCard,
  AnimatedCounter,
} from '../components/motion/MotionPrimitives';
import { BASE_DEMAND_Q, EXPECTED_ARRIVALS_Q, MARKETS } from '../data/demoData';
import {
  analyzeSupplyDemand,
  MarketBalanceResult,
} from '../services/scenarioService';
import { AlertItem, Commodity, Market, SupplyStatus } from '../types/market';
import {
  formatIndianNumber,
  formatSignedPct,
  formatSignedQuintals,
} from '../utils/formatters';
import { getSupplyDemandMetrics } from '../utils/marketCalculations';

interface SupplyDemandPageProps {
  commodity: Commodity;
  market: Market;
  alerts: AlertItem[];
}

export const SupplyDemandPage: React.FC<SupplyDemandPageProps> = ({
  commodity,
  market,
  alerts,
}) => {
  const [useAdvancedStock, setUseAdvancedStock] = useState(false);
  const [inputsByMarket, setInputsByMarket] = useState<
    Record<
      Market,
      {
        arrivals: number;
        demand: number;
        freeStorage: number;
        openingStock: number;
        targetClosingStock: number;
      }
    >
  >(() =>
    Object.fromEntries(
      MARKETS.map((m) => [
        m,
        {
          arrivals: EXPECTED_ARRIVALS_Q[commodity][m],
          demand: BASE_DEMAND_Q,
          freeStorage: 100,
          openingStock: 100,
          targetClosingStock: 100,
        },
      ])
    ) as Record<
      Market,
      {
        arrivals: number;
        demand: number;
        freeStorage: number;
        openingStock: number;
        targetClosingStock: number;
      }
    >
  );

  useEffect(() => {
    setInputsByMarket((prev) => {
      const next = { ...prev };
      for (const m of MARKETS) {
        next[m] = {
          ...prev[m],
          arrivals: EXPECTED_ARRIVALS_Q[commodity][m],
        };
      }
      return next;
    });
  }, [commodity]);

  const [backendResults, setBackendResults] = useState<MarketBalanceResult[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void analyzeSupplyDemand(
        {
          use_advanced_stock: useAdvancedStock,
          shortage_alert_pct: 10,
          markets: MARKETS.map((m) => ({
            market: m,
            arrivals_q: Math.max(0, inputsByMarket[m].arrivals),
            demand_q: Math.max(0, inputsByMarket[m].demand),
            free_storage_q: Math.max(0, inputsByMarket[m].freeStorage),
            opening_stock_q: Math.max(0, inputsByMarket[m].openingStock),
            target_closing_stock_q: Math.max(0, inputsByMarket[m].targetClosingStock),
          })),
        },
        controller.signal
      )
        .then((res) => {
          if (!controller.signal.aborted) {
            setBackendResults(res.results);
            setApiError(null);
          }
        })
        .catch((err) => {
          if (!controller.signal.aborted && (err as { name?: string })?.name !== 'CanceledError') {
            setApiError(err instanceof Error ? err.message : 'Supply-demand API unavailable.');
          }
        });
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [inputsByMarket, useAdvancedStock]);

  const activeInput = inputsByMarket[market];
  const activeBackend = useMemo(
    () => backendResults.find((r) => r.market === market) ?? null,
    [backendResults, market]
  );

  const fallbackCurrent = getSupplyDemandMetrics(commodity, market);
  const allMarketsFallback = MARKETS.map((m) => getSupplyDemandMetrics(commodity, m));

  const chartRows = useMemo(() => {
    if (backendResults.length === 0) return allMarketsFallback;
    return backendResults.map((r) => ({
      market: r.market as Market,
      commodity,
      expectedArrivals: r.arrivals_q,
      estimatedDemand: r.demand_q,
      openingStock: r.opening_stock_q,
      targetClosingStock: r.target_closing_stock_q,
      availableSupply: r.available_supply_q,
      netRequirement: r.net_requirement_q,
      mismatch: r.raw_gap_q,
      mismatchPct: r.mismatch_pct ?? 0,
      status: (r.status === 'Shortage'
        ? 'Shortage'
        : r.status === 'Balanced'
          ? 'Balanced'
          : 'Surplus') as SupplyStatus,
    }));
  }, [backendResults, allMarketsFallback, commodity]);

  const updateMarketField = (
    field: 'arrivals' | 'demand' | 'freeStorage' | 'openingStock' | 'targetClosingStock',
    raw: string
  ) => {
    const val = Math.max(0, Number(raw) || 0);
    setInputsByMarket((prev) => ({
      ...prev,
      [market]: {
        ...prev[market],
        [field]: val,
      },
    }));
  };

  const displayStatus: SupplyStatus = activeBackend
    ? activeBackend.status === 'Shortage'
      ? 'Shortage'
      : activeBackend.status === 'Balanced'
        ? 'Balanced'
        : 'Surplus'
    : fallbackCurrent.status;

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <AnimatedCard
        index={0}
        hoverLift={false}
        className="card-surface flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-[#192C22] sm:text-lg">
              {commodity} Storage-Aware Supply-Demand — {market}
            </h2>
            <span className="rounded-full bg-[#EEF7F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#174D35]">
              {activeBackend ? 'Backend Engine Connected' : 'Local Fallback'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#65756B]">
            {activeBackend
              ? `${activeBackend.status} · ${activeBackend.explanation}`
              : 'All quantities in quintals (q). Demand and storage are user-editable assumptions.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#192C22]/12 bg-[#F7F9F5] px-3 py-1.5 text-xs font-semibold text-[#192C22]">
            <input
              type="checkbox"
              checked={useAdvancedStock}
              onChange={(e) => setUseAdvancedStock(e.target.checked)}
              className="accent-[#174D35]"
            />
            Advanced Stock Mode
          </label>
          <StatusPill status={displayStatus} />
        </div>
      </AnimatedCard>

      {apiError && (
        <div className="rounded-2xl border border-[#F7C6C2] bg-[#FEF1F0] px-4 py-2.5 text-xs text-[#DC5B52]">
          {apiError}
        </div>
      )}

      {/* Editable Market Inputs */}
      <AnimatedCard index={1} hoverLift={false} className="card-surface p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#192C22]">
            Editable Balance &amp; Storage Parameters ({market})
          </h3>
          <span className="text-[11px] text-[#65756B]">
            Provenance: Arrivals (Sample/User-provided) · Demand &amp; Storage (Assumed/User-provided)
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label className="block text-[11px] font-semibold text-[#65756B]">
              Expected Arrivals (q)
            </label>
            <input
              type="number"
              min={0}
              value={activeInput.arrivals}
              onChange={(e) => updateMarketField('arrivals', e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-[#192C22]/15 bg-[#F7F9F5] px-3 text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#65756B]">
              Estimated Demand (q)
            </label>
            <input
              type="number"
              min={0}
              value={activeInput.demand}
              onChange={(e) => updateMarketField('demand', e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-[#192C22]/15 bg-[#F7F9F5] px-3 text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#65756B]">
              Free Storage Capacity (q)
            </label>
            <input
              type="number"
              min={0}
              value={activeInput.freeStorage}
              onChange={(e) => updateMarketField('freeStorage', e.target.value)}
              className="mt-1 h-9 w-full rounded-xl border border-[#192C22]/15 bg-[#F7F9F5] px-3 text-xs font-bold tabular-nums"
            />
          </div>
          {useAdvancedStock && (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-[#65756B]">
                  Opening Stock (q)
                </label>
                <input
                  type="number"
                  min={0}
                  value={activeInput.openingStock}
                  onChange={(e) => updateMarketField('openingStock', e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#192C22]/15 bg-[#F7F9F5] px-3 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#65756B]">
                  Target Closing Stock (q)
                </label>
                <input
                  type="number"
                  min={0}
                  value={activeInput.targetClosingStock}
                  onChange={(e) => updateMarketField('targetClosingStock', e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[#192C22]/15 bg-[#F7F9F5] px-3 text-xs font-bold tabular-nums"
                />
              </div>
            </>
          )}
        </div>
      </AnimatedCard>

      {/* Illustrated Supply Chain Flow */}
      <SupplyChainFlowIllustration
        arrivalsQ={activeBackend?.available_supply_q ?? activeInput.arrivals}
        demandQ={activeBackend?.net_requirement_q ?? activeInput.demand}
        status={displayStatus}
      />

      {/* 8-Metric Breakdown Grid */}
      <section
        aria-label="Supply and demand breakdown"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <MetricCard
          index={0}
          label="Raw Gap (Supply − Req.)"
          value={
            <AnimatedCounter
              value={activeBackend?.raw_gap_q ?? fallbackCurrent.mismatch}
              format={(n) => formatSignedQuintals(n)}
            />
          }
          annotation={
            activeBackend?.mismatch_pct !== null && activeBackend?.mismatch_pct !== undefined
              ? `Mismatch ${formatSignedPct(activeBackend.mismatch_pct)}`
              : 'Mismatch % unavailable (0 demand)'
          }
          icon={ArrowDownUp}
          tone={displayStatus === 'Shortage' ? 'danger' : displayStatus === 'Surplus' ? 'amber' : 'forest'}
        />
        <MetricCard
          index={1}
          label="Storable Surplus"
          value={`${formatIndianNumber(activeBackend?.storable_surplus_q ?? 0)} q`}
          annotation={`Storage utilization: ${activeBackend?.storage_utilization_pct ?? 0}%`}
          icon={Warehouse}
          tone="olive"
        />
        <MetricCard
          index={2}
          label="Excess Beyond Capacity"
          value={`${formatIndianNumber(activeBackend?.excess_beyond_capacity_q ?? 0)} q`}
          annotation={`Wastage risk: ${activeBackend?.wastage_risk ?? 'None'}`}
          icon={PackageCheck}
          tone={(activeBackend?.excess_beyond_capacity_q ?? 0) > 0 ? 'danger' : 'forest'}
        />
        <MetricCard
          index={3}
          label="Market Shortage"
          value={`${formatIndianNumber(activeBackend?.shortage_q ?? 0)} q`}
          annotation={`Shortage risk: ${activeBackend?.shortage_risk ?? 'Low'}`}
          icon={ShoppingBasket}
          tone={(activeBackend?.shortage_q ?? 0) > 0 ? 'danger' : 'forest'}
        />
        <MetricCard
          index={4}
          label="Available Supply"
          value={`${formatIndianNumber(activeBackend?.available_supply_q ?? activeInput.arrivals)} q`}
          annotation={useAdvancedStock ? 'Arrivals + Opening Stock' : 'Expected Arrivals'}
          icon={Truck}
          tone="amber"
        />
        <MetricCard
          index={5}
          label="Net Requirement"
          value={`${formatIndianNumber(activeBackend?.net_requirement_q ?? activeInput.demand)} q`}
          annotation={useAdvancedStock ? 'Demand + Target Closing' : 'Estimated Demand'}
          icon={ShoppingBasket}
          tone="olive"
        />
        <MetricCard
          index={6}
          label="Supply Ratio & Utilization"
          value={
            activeBackend?.supply_ratio !== null && activeBackend?.supply_ratio !== undefined
              ? `${activeBackend.supply_ratio.toFixed(2)}×`
              : 'N/A'
          }
          annotation={`Projected storage util: ${activeBackend?.projected_storage_utilization_pct ?? 0}% (Curr: ${activeBackend?.current_storage_utilization_pct ?? 0}%)`}
          icon={Archive}
          tone="forest"
        />
        <MetricCard
          index={7}
          label="Price Pressure Signal"
          value={activeBackend?.price_pressure ?? 'Neutral'}
          annotation={activeBackend?.status ?? displayStatus}
          icon={Info}
          tone={displayStatus === 'Shortage' ? 'danger' : displayStatus === 'Surplus' ? 'amber' : 'forest'}
          badge={<StatusPill status={displayStatus} size="sm" />}
        />
      </section>

      {/* Chart + Balance Scale + Alerts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <AnimatedCard
          index={2}
          hoverLift={false}
          className="card-surface p-4 sm:p-5 lg:col-span-7"
        >
          <h3 className="text-sm font-bold text-[#192C22] sm:text-base">
            Supply vs Net Requirement Across Markets ({commodity})
          </h3>
          <p className="mb-3 text-xs text-[#65756B]">
            Grouped comparison in quintals (q)
          </p>
          <SupplyDemandBarChart rows={chartRows} height={270} />
        </AnimatedCard>

        <AnimatedCard
          index={3}
          hoverLift={false}
          className="card-surface flex flex-col justify-between gap-4 p-4 sm:p-5 lg:col-span-5"
        >
          <BalanceGaugeIllustration
            supply={activeBackend?.available_supply_q ?? fallbackCurrent.availableSupply}
            requirement={activeBackend?.net_requirement_q ?? fallbackCurrent.netRequirement}
            status={displayStatus}
          />

          <div>
            <h3 className="text-sm font-bold text-[#192C22]">
              Rule-Based Market &amp; Storage Alerts
            </h3>
            <ul className="mt-2 space-y-2">
              {(activeBackend?.alerts && activeBackend.alerts.length > 0
                ? activeBackend.alerts.map((a, i) => ({
                    id: `${a.type}-${i}`,
                    severity: a.severity,
                    title: a.type,
                    detail: a.rule,
                  }))
                : alerts
              ).map((alert) => (
                <li
                  key={alert.id}
                  className={`rounded-2xl border p-3 text-xs ${
                    alert.severity === 'danger'
                      ? 'border-[#F7C6C2] bg-[#FEF1F0]'
                      : alert.severity === 'warning'
                        ? 'border-[#FFE2AD] bg-[#FFF8ED]'
                        : 'border-[#C6E6D0] bg-[#EEF7F1]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-[#192C22]">
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 ${
                        alert.severity === 'danger'
                          ? 'text-[#DC5B52]'
                          : alert.severity === 'warning'
                            ? 'text-[#B87520]'
                            : 'text-[#174D35]'
                      }`}
                    />
                    <span>{alert.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#192C22]/80">
                    {alert.detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </AnimatedCard>
      </section>

      {/* All-Markets Storage-Aware Comparison Table */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-[#192C22]/8 px-5 py-3.5">
          <h3 className="text-sm font-bold text-[#192C22]">
            All-Market Storage-Aware Balance Table ({commodity})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead className="bg-[#F7F9F5] text-[#65756B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Market</th>
                <th className="px-4 py-3 font-semibold">Supply</th>
                <th className="px-4 py-3 font-semibold">Demand</th>
                <th className="px-4 py-3 font-semibold">Free Storage</th>
                <th className="px-4 py-3 font-semibold">Storable Surplus</th>
                <th className="px-4 py-3 font-semibold">Uncovered Excess</th>
                <th className="px-4 py-3 font-semibold">Shortage</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#192C22]/6">
              {backendResults.map((row) => (
                <tr
                  key={row.market}
                  className={row.market === market ? 'bg-[#FFF8ED]/70' : 'hover:bg-[#F7F9F5]'}
                >
                  <td className="px-4 py-3 font-bold text-[#192C22]">{row.market}</td>
                  <td className="px-4 py-3 tabular-nums">{formatIndianNumber(row.available_supply_q)} q</td>
                  <td className="px-4 py-3 tabular-nums">{formatIndianNumber(row.net_requirement_q)} q</td>
                  <td className="px-4 py-3 tabular-nums">{formatIndianNumber(row.free_storage_q)} q</td>
                  <td className="px-4 py-3 tabular-nums text-[#174D35]">{formatIndianNumber(row.storable_surplus_q)} q</td>
                  <td className="px-4 py-3 font-bold tabular-nums text-[#DC5B52]">{formatIndianNumber(row.excess_beyond_capacity_q)} q</td>
                  <td className="px-4 py-3 font-bold tabular-nums text-[#B87520]">{formatIndianNumber(row.shortage_q)} q</td>
                  <td className="px-4 py-3 font-semibold">{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
