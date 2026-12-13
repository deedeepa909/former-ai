import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  Database,
  Download,
  IndianRupee,
  Scale,
  TrendingUp,
} from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { generateAndDownloadFarmerReport } from '@/utils/farmerReportGenerator';
import {
  fetchHistorical,
  fetchPrediction,
  HistoricalResponse,
  MlPredictResponse,
} from '@/services/predictionService';
import { MarketPriceComparisonChart } from '@/components/charts/MarketPriceComparisonChart';
import { PriceTrendChart } from '@/components/charts/PriceTrendChart';
import { SupplyDemandBarChart } from '@/components/charts/SupplyDemandBarChart';
import { LiveMarketBoard } from '@/components/mandi/LiveMarketBoard';
import { MetricCard } from '@/components/common/MetricCard';
import { CinematicHero } from '@/components/hero/CinematicHero';
import {
  AnimatedCard,
} from '@/components/motion/MotionPrimitives';
import {
  MARKETS,
} from '@/data/demoData';
import {
  AlertItem,
  Commodity,
  HorizonDays,
  Market,
  NavPageId,
  PriceSeriesPoint,
} from '@/types/market';
import {
  formatIndianNumber,
  formatINR,
  formatSignedPct,
  formatSignedQuintals,
} from '@/utils/formatters';
import {
  getSupplyDemandMetrics,
} from '@/utils/marketCalculations';

interface OverviewPageProps {
  commodity: Commodity;
  market: Market;
  horizonDays: HorizonDays;
  onChangeHorizon: (h: HorizonDays) => void;
  onNavigate: (page: NavPageId) => void;
  alerts: AlertItem[];
  datasetId?: string;
  datasetLabel?: string;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  commodity,
  market,
  horizonDays,
  onChangeHorizon,
  onNavigate,
  alerts,
  datasetId = 'bundled',
  datasetLabel = 'Karnataka 2023–2024 Historical Dataset',
}) => {
  const { language, t } = useLanguage();
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [mlForecast, setMlForecast] = useState<MlPredictResponse | null>(null);
  const [histories, setHistories] = useState<Partial<Record<Market, HistoricalResponse | null>>>({});
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setHistories({});
    void Promise.all(MARKETS.map(async m => {
      const data = await fetchHistorical(commodity, m, 14, controller.signal, datasetId);
      return [m, data] as const;
    })).then(entries => {
      if (!controller.signal.aborted) setHistories(Object.fromEntries(entries.filter(([,data]) => data)));
    });
    return () => controller.abort();
  }, [commodity, datasetId]);

  const historicalData = histories[market];
  const prices = MARKETS.flatMap(m => {
    const last = histories[m]?.records.slice(-1)[0];
    return last ? [{ market: m, price: last.modal_price, date: last.date }] : [];
  });

  useEffect(() => {
    const controller = new AbortController();
    setMlForecast(null);
    setLoading(true);
    void fetchPrediction(commodity, market, horizonDays, 'SeasonalMA', controller.signal, datasetId)
      .then((res) => {
        if (!controller.signal.aborted && res.ok) {
          setMlForecast(res.data);
        }
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });

    return () => controller.abort();
  }, [commodity, market, horizonDays, datasetId]);

  const latest = historicalData?.records.slice(-1)[0];
  const forecastPrice = mlForecast?.predicted_prices.slice(-1)[0];
  const source = datasetId === 'bundled' ? 'Historical prices' : datasetId === 'synthetic' ? 'Synthetic prices' : 'Imported prices';

  const supplyMetrics = getSupplyDemandMetrics(commodity, market);
  const allMarketSupply = MARKETS.map((m) =>
    getSupplyDemandMetrics(commodity, m)
  );

  const priceSeries = useMemo(() => {
    if (historicalData && historicalData.records.length > 0) {
      const pts: PriceSeriesPoint[] = historicalData.records.map((rec, idx) => {
        const isLast = idx === historicalData.records.length - 1;
        return {
          dateLabel: rec.date.slice(5),
          isoDay: idx + 1,
          historicalPrice: rec.modal_price,
          forecastPrice: isLast ? rec.modal_price : null,
          isBoundary: isLast,
        };
      });
      mlForecast?.dates.forEach((dt, idx) => {
        pts.push({
          dateLabel: dt.slice(5),
          isoDay: historicalData.records.length + idx + 1,
          historicalPrice: null as number | null,
          forecastPrice: Math.round(mlForecast.predicted_prices[idx] ?? 0),
          isBoundary: false,
        });
      });
      return pts;
    }
    return [];
  }, [mlForecast, historicalData]);

  const recentActivity = priceSeries
    .filter((p) => p.historicalPrice !== null)
    .slice(-5)
    .reverse();

  return (
    <div className="space-y-5">
      {/* Cinematic Glassmorphism Hero */}
      <CinematicHero
        commodity={commodity}
        market={market}
        source={latest ? source+' · '+latest.date : source}
        onNavigate={onNavigate}
      />

      {/* Four Redesigned KPI Cards */}
      <section
        aria-label="Key market indicators"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <MetricCard
          index={0}
          label="Dataset records"
          value={historicalData ? formatIndianNumber(historicalData.dataset_total_records, 0) : '—'}
          annotation={datasetLabel}
          icon={Database}
          tone="olive"
        />

        <MetricCard
          index={1}
          label="Last modal price"
          value={latest ? formatINR(latest.modal_price) + ' / q' : '—'}
          annotation={latest?.date ?? 'No price available'}
          icon={IndianRupee}
          tone="amber"
        />

        <MetricCard
          index={2}
          label={`Day ${horizonDays} forecast`}
          value={forecastPrice != null ? formatINR(forecastPrice) + ' / q' : '—'}
          annotation={mlForecast ? mlForecast.model+' · '+mlForecast.dates.slice(-1)[0] : loading ? 'Calculating…' : 'No forecast available'}
          icon={TrendingUp}
          tone="forest"
        />

        <MetricCard
          index={3}
          label="Sample supply gap"
          value={supplyMetrics.status}
          annotation={`Mismatch ${formatSignedQuintals(supplyMetrics.mismatch)} (${formatSignedPct(supplyMetrics.mismatchPct)})`}
          icon={Scale}
          tone={
            supplyMetrics.status === 'Shortage'
              ? 'danger'
              : supplyMetrics.status === 'Surplus'
                ? 'amber'
                : 'forest'
          }

        />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C6E6D0] bg-white/90 px-4 py-2.5 text-xs shadow-2xs">
        <span className="font-semibold text-[#174D35]">
          {commodity} · {market} · {datasetLabel}
        </span>
        <button
          type="button"
          disabled={downloadingReport}
          onClick={() => {
            setDownloadingReport(true);
            void generateAndDownloadFarmerReport({
              language,
              commodity,
              market,
              datasetLabel,
            }).finally(() => setDownloadingReport(false));
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#174D35] px-3.5 py-1.5 font-semibold text-[#FFE2AD] hover:bg-[#103D29] disabled:opacity-60"
        >
          <Download className="h-3.5 w-3.5" />
          {downloadingReport ? t('common.loading') : t('report.download')}
        </button>
      </div>

      {/* Live Mandi Market Price Board (AGMARKNET) */}
      <LiveMarketBoard />

      {/* Primary Charts Row: Trend + Market Comparison */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <AnimatedCard
          index={4}
          hoverLift={false}
          className="card-surface p-4 sm:p-5 lg:col-span-7"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#192C22] sm:text-base">
                {commodity} Price Trend &amp; Forecast — {market}
              </h3>
              <p className="text-xs text-[#65756B]">
                {mlForecast ? source+' through '+mlForecast.as_of+' · Forecasts are estimates' : loading ? 'Calculating…' : 'No forecast for this selection'}
              </p>
            </div>
            <div
              role="group"
              aria-label="Forecast horizon"
              className="inline-flex rounded-full border border-[#192C22]/10 bg-[#F5F8F5] p-0.5"
            >
              {([3, 5, 7, 10, 14] as HorizonDays[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => onChangeHorizon(h)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${horizonDays === h
                    ? 'bg-[#174D35] text-white shadow-xs'
                    : 'text-[#192C22]/70 hover:text-[#192C22]'
                    }`}
                >
                  {h}d
                </button>
              ))}
            </div>
          </div>

          {priceSeries.length ? <PriceTrendChart data={priceSeries} height={240} /> :
            <p className="py-8 text-sm">{loading ? 'Loading price history…' : 'Try another market or dataset.'}</p>}

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#65756B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-[#247A4B]" />
              {source}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#F4A340]" />
              Model forecast ({horizonDays}d)
            </span>
          </div>
        </AnimatedCard>

        <AnimatedCard
          index={5}
          hoverLift={false}
          className="card-surface flex flex-col justify-between p-4 sm:p-5 lg:col-span-5"
        >
          <div>
            <h3 className="text-sm font-bold text-[#192C22] sm:text-base">
              Market Price Comparison ({commodity})
            </h3>
            <p className="text-xs text-[#65756B]">
              Last recorded price per market · Dates may vary
            </p>
          </div>
          <div className="mt-2">
            {prices.length ? <MarketPriceComparisonChart
              data={prices}
              selectedMarket={market}
              height={235}
            /> : <p className="text-sm">No market prices available.</p>}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-[#65756B]">
            <span>Units: ₹ / quintal</span>
            <button
              type="button"
              onClick={() => onNavigate('market-recommendation')}
              className="inline-flex items-center gap-1 font-semibold text-[#174D35] hover:underline"
            >
              Net revenue ranking <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </AnimatedCard>
      </section>

      {/* Secondary Row: Supply-Demand Chart + Best Route + Alerts + Recent Activity */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <AnimatedCard
          index={6}
          hoverLift={false}
          className="card-surface p-4 sm:p-5 lg:col-span-6"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#192C22] sm:text-base">
                Available Supply vs Net Requirement
              </h3>
              <p className="text-xs text-[#65756B]">
                Sample · 100 q opening &amp; 100 q target closing stock
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('supply-demand')}
              className="text-xs font-semibold text-[#174D35] hover:underline"
            >
              Details
            </button>
          </div>
          <SupplyDemandBarChart rows={allMarketSupply} height={235} />
        </AnimatedCard>

        <div className="flex flex-col gap-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AnimatedCard index={8} className="card-surface p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#B87520]" />
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#192C22]">
                  Sample alerts
                </h3>
              </div>
              <ul className="space-y-2">
                {alerts.slice(0, 2).map((alert) => (
                  <li
                    key={alert.id}
                    className="rounded-xl bg-[#FFF8ED] px-3 py-2 text-xs"
                  >
                    <p className="font-semibold text-[#192C22]">
                      {alert.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#65756B]">
                      {alert.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </AnimatedCard>

            <AnimatedCard index={9} className="card-surface p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#247A4B]" />
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#192C22]">
                  Recent prices
                </h3>
              </div>
              <ul className="divide-y divide-[#192C22]/6 text-xs">
                {recentActivity.map((pt) => (
                  <li
                    key={pt.dateLabel}
                    className="flex items-center justify-between py-1.5"
                  >
                    <span className="text-[#65756B]">
                      {pt.dateLabel} · {market}
                    </span>
                    <span className="font-semibold text-[#192C22] tabular-nums">
                      {formatINR(pt.historicalPrice ?? 0)} / q
                    </span>
                  </li>
                ))}
              </ul>
            </AnimatedCard>
          </div>
        </div>
      </section>
    </div>
  );
};
