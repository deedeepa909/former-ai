import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowDownUp,
  Info,
  PackageCheck,
  ShoppingBasket,
  Truck,
} from 'lucide-react';
import { postScenario, ScenarioResponse } from '../services/scenarioService';
import { ML_SUPPORTED_MARKETS, normalizeToBackendMarket } from '../services/marketService';
import { BASE_DEMAND_Q, EXPECTED_ARRIVALS_Q } from '../data/demoData';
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
import { MARKETS } from '../data/demoData';
import { AlertItem, Commodity, Market } from '../types/market';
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
  const current = getSupplyDemandMetrics(commodity, market);
  const allMarkets = MARKETS.map((m) => getSupplyDemandMetrics(commodity, m));
  const [backendScenario, setBackendScenario] = useState<ScenarioResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const inputs = Object.fromEntries(
      ML_SUPPORTED_MARKETS.map((m) => [
        m,
        {
          arrivals: EXPECTED_ARRIVALS_Q[commodity][m],
          demand: BASE_DEMAND_Q,
          free_storage: 100,
          transport: 50,
          arrival_change_pct: 0,
          demand_change_pct: 0,
        },
      ])
    ) as Record<(typeof ML_SUPPORTED_MARKETS)[number], {
      arrivals: number;
      demand: number;
      free_storage: number;
      transport: number;
      arrival_change_pct: number;
      demand_change_pct: number;
    }>;

    void postScenario(
      { commodity, day: 1, quantity: 10, model: 'ARIMA', inputs },
      controller.signal
    ).then((res) => {
      if (!controller.signal.aborted && res.ok) {
        setBackendScenario(res.data);
      }
    });
    return () => controller.abort();
  }, [commodity]);

  return (
    <div className="space-y-5">
      {/* Header Summary */}
      <AnimatedCard
        index={0}
        hoverLift={false}
        className="card-surface flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"
      >
        <div>
          <h2 className="text-base font-bold text-[#192C22] sm:text-lg">
            {commodity} Supply-Demand Balance — {market}
          </h2>
          <p className="mt-0.5 text-xs text-[#65756B]">
            Includes opening stock ({current.openingStock} q) and target closing
            stock ({current.targetClosingStock} q)
          </p>
        </div>
        <StatusPill status={current.status} />
      </AnimatedCard>

      {/* Illustrated Supply Chain Flow */}
      <SupplyChainFlowIllustration
        arrivalsQ={current.expectedArrivals}
        demandQ={current.estimatedDemand}
        status={current.status}
      />

      {/* 8-Metric Breakdown Grid */}
      <section
        aria-label="Supply and demand breakdown"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <MetricCard
          index={0}
          label="Expected Arrivals"
          value={
            <AnimatedCounter
              value={current.expectedArrivals}
              format={(n) => `${formatIndianNumber(n)} q`}
            />
          }
          annotation="Incoming mandi arrivals"
          icon={Truck}
          tone="amber"
        />
        <MetricCard
          index={1}
          label="Opening Stock"
          value={`${formatIndianNumber(current.openingStock)} q`}
          annotation="Carry-in inventory"
          icon={Archive}
          tone="olive"
        />
        <MetricCard
          index={2}
          label="Available Supply"
          value={
            <AnimatedCounter
              value={current.availableSupply}
              format={(n) => `${formatIndianNumber(n)} q`}
            />
          }
          annotation="Arrivals + Opening Stock"
          icon={PackageCheck}
          tone="forest"
        />
        <MetricCard
          index={3}
          label="Estimated Demand"
          value={`${formatIndianNumber(current.estimatedDemand)} q`}
          annotation="Market consumption"
          icon={ShoppingBasket}
          tone="amber"
        />
        <MetricCard
          index={4}
          label="Target Closing Stock"
          value={`${formatIndianNumber(current.targetClosingStock)} q`}
          annotation="Buffer reserve target"
          icon={Archive}
          tone="olive"
        />
        <MetricCard
          index={5}
          label="Net Market Requirement"
          value={`${formatIndianNumber(current.netRequirement)} q`}
          annotation="Demand + Target Closing"
          icon={ShoppingBasket}
          tone="forest"
        />
        <MetricCard
          index={6}
          label="Mismatch Quantity"
          value={
            <AnimatedCounter
              value={current.mismatch}
              format={(n) => formatSignedQuintals(n)}
            />
          }
          annotation="Available Supply − Net Req."
          icon={ArrowDownUp}
          tone={
            current.status === 'Shortage'
              ? 'danger'
              : current.status === 'Surplus'
                ? 'amber'
                : 'forest'
          }
        />
        <MetricCard
          index={7}
          label="Mismatch Percentage"
          value={formatSignedPct(current.mismatchPct)}
          annotation="100 × Mismatch / Net Req."
          icon={ArrowDownUp}
          tone={
            current.status === 'Shortage'
              ? 'danger'
              : current.status === 'Surplus'
                ? 'amber'
                : 'forest'
          }
          badge={<StatusPill status={current.status} size="sm" />}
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
          <SupplyDemandBarChart rows={allMarkets} height={270} />
        </AnimatedCard>

        <AnimatedCard
          index={3}
          hoverLift={false}
          className="card-surface flex flex-col justify-between gap-4 p-4 sm:p-5 lg:col-span-5"
        >
          <BalanceGaugeIllustration
            supply={current.availableSupply}
            requirement={current.netRequirement}
            status={current.status}
          />

          <div>
            <h3 className="text-sm font-bold text-[#192C22]">
              Market-Specific Alerts
            </h3>
            <ul className="mt-2 space-y-2">
              {alerts.map((alert) => (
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

          <div className="rounded-2xl border border-[#192C22]/8 bg-[#F7F9F5] p-3.5 text-xs text-[#192C22]/85">
            <div className="flex items-center gap-1.5 font-bold text-[#174D35]">
              <Info className="h-4 w-4" />
              How Stocks Enter the Calculation
            </div>
            <p className="mt-1 leading-relaxed text-[#65756B]">
              <strong>Available Supply</strong> = Expected Arrivals + Opening
              Stock ({current.openingStock} q).{' '}
              <strong>Net Requirement</strong> = Estimated Demand + Target
              Closing Stock ({current.targetClosingStock} q).
              {backendScenario && normalizeToBackendMarket(market) && (
                <>
                  {' '}
                  <strong>Backend /scenario ({normalizeToBackendMarket(market)}):</strong>{' '}
                  {(() => {
                    const row = backendScenario.baseline.find(
                      (r) => r.market === normalizeToBackendMarket(market)
                    );
                    return row
                      ? `Status "${row.status}" (excess ${row.excess_q} q, shortage ${row.shortage_q} q assuming 100 q free storage; demand is an assumed input).`
                      : '';
                  })()}
                </>
              )}
            </p>
          </div>
        </AnimatedCard>
      </section>

      {/* All-Markets Comparison Table */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-[#192C22]/8 px-5 py-3.5">
          <h3 className="text-sm font-bold text-[#192C22]">
            All-Market {commodity} Balance Table
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead className="bg-[#F7F9F5] text-[#65756B]">
              <tr>
                <th className="px-4 py-3 font-semibold">Market</th>
                <th className="px-4 py-3 font-semibold">Arrivals</th>
                <th className="px-4 py-3 font-semibold">Avail. Supply</th>
                <th className="px-4 py-3 font-semibold">Demand</th>
                <th className="px-4 py-3 font-semibold">Net Req.</th>
                <th className="px-4 py-3 font-semibold">Mismatch</th>
                <th className="px-4 py-3 font-semibold">Mismatch %</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#192C22]/6">
              {allMarkets.map((row) => (
                <tr
                  key={row.market}
                  className={
                    row.market === market ? 'bg-[#FFF8ED]/70' : 'hover:bg-[#F7F9F5]'
                  }
                >
                  <td className="px-4 py-3 font-bold text-[#192C22]">
                    {row.market}
                    {row.market === market && (
                      <span className="ml-1.5 text-[10px] font-semibold text-[#B87520]">
                        (Selected)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatIndianNumber(row.expectedArrivals)} q
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {formatIndianNumber(row.availableSupply)} q
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatIndianNumber(row.estimatedDemand)} q
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {formatIndianNumber(row.netRequirement)} q
                  </td>
                  <td className="px-4 py-3 font-bold tabular-nums">
                    {formatSignedQuintals(row.mismatch)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {formatSignedPct(row.mismatchPct)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={row.status} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
