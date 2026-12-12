import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bell,
  Database,
  IndianRupee,
  MapPin,
  Scale,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import tomatoHero from '../assets/tomato-hero.jpg';
import onionHero from '../assets/onion-hero.jpg';
import { MarketPriceComparisonChart } from '../components/charts/MarketPriceComparisonChart';
import { PriceTrendChart } from '../components/charts/PriceTrendChart';
import { SupplyDemandBarChart } from '../components/charts/SupplyDemandBarChart';
import { MetricCard } from '../components/common/MetricCard';
import { StatusPill } from '../components/common/StatusPill';
import {
  CropGraphic,
  SparklineMini,
} from '../components/illustrations/AgriculturalGraphics';
import {
  AnimatedButton,
  AnimatedCard,
  AnimatedCounter,
  CropTransition,
  FloatingElement,
  ParallaxHero,
} from '../components/motion/MotionPrimitives';
import {
  DEFAULT_RECOMMENDATION_QUANTITY_Q,
  DEFAULT_TRANSPORT_RATE_RS_PER_TONNE_KM,
  DEMO_RECORDS_COUNT,
  MARKETS,
} from '../data/demoData';
import {
  AlertItem,
  Commodity,
  HorizonDays,
  Market,
  NavPageId,
} from '../types/market';
import {
  formatIndianNumber,
  formatINR,
  formatSignedPct,
  formatSignedQuintals,
} from '../utils/formatters';
import {
  getMarketRecommendations,
  getModalPrice,
  getPredictedPriceForHorizon,
  getPriceSeries,
  getSupplyDemandMetrics,
} from '../utils/marketCalculations';

interface OverviewPageProps {
  commodity: Commodity;
  market: Market;
  horizonDays: HorizonDays;
  onChangeHorizon: (h: HorizonDays) => void;
  onNavigate: (page: NavPageId) => void;
  alerts: AlertItem[];
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  commodity,
  market,
  horizonDays,
  onChangeHorizon,
  onNavigate,
  alerts,
}) => {
  const prefersReduced = useReducedMotion();
  const modalPrice = getModalPrice(commodity, market);
  const sevenDayPrice = getPredictedPriceForHorizon(commodity, market, 7);
  const sevenDayDelta = sevenDayPrice - modalPrice;
  const sevenDayPct = modalPrice > 0 ? (sevenDayDelta / modalPrice) * 100 : 0;

  const supplyMetrics = getSupplyDemandMetrics(commodity, market);
  const allMarketSupply = MARKETS.map((m) =>
    getSupplyDemandMetrics(commodity, m)
  );
  const priceSeries = getPriceSeries(commodity, market, horizonDays);

  const histSpark = priceSeries
    .filter((p) => p.historicalPrice !== null)
    .slice(-7)
    .map((p) => p.historicalPrice ?? 0);

  const forecastSpark = priceSeries
    .filter((p) => p.forecastPrice !== null)
    .map((p) => p.forecastPrice ?? 0);

  const recommendations = getMarketRecommendations({
    commodity,
    origin: market,
    destinations: [...MARKETS],
    quantityQuintals: DEFAULT_RECOMMENDATION_QUANTITY_Q,
    transportRatePerTonneKm: DEFAULT_TRANSPORT_RATE_RS_PER_TONNE_KM,
  });
  const bestRoute = recommendations[0];
  const localRoute = recommendations.find((r) => r.destination === market);

  const recentActivity = priceSeries
    .filter((p) => p.historicalPrice !== null)
    .slice(-5)
    .reverse();

  const heroImage = commodity === 'Tomato' ? tomatoHero : onionHero;

  return (
    <div className="space-y-5">
      {/* Cinematic Multi-Layered Hero Banner */}
      <ParallaxHero className="relative overflow-hidden rounded-[26px] border border-[#FFE2AD] bg-[#FFF8ED] shadow-sm">
        {({ x, y }) => (
          <section
            aria-label="Market overview hero"
            className="relative flex flex-col md:min-h-[250px] md:flex-row md:items-center"
          >
            {/* Layer 2: Soft Morning Sunlight Atmospheric Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/3 h-72 w-72 rounded-full bg-[#FFE2AD]/65 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 left-10 h-48 w-48 rounded-full bg-[#63B77A]/15 blur-2xl"
            />

            {/* Layer 1 & 3: Blended Farm Photography (Desktop Full-Bleed Mask, Mobile Below Text) */}
            <div className="relative order-2 h-52 w-full overflow-hidden md:order-none md:absolute md:inset-y-0 md:right-0 md:h-full md:w-[68%]">
              <CropTransition cropKey={commodity} className="h-full w-full">
                <motion.div
                  style={{ x, y }}
                  animate={
                    prefersReduced
                      ? undefined
                      : { scale: [1, 1.035, 1] }
                  }
                  transition={{
                    duration: 21,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="h-full w-full"
                >
                  <img
                    src={heroImage}
                    alt={
                      commodity === 'Tomato'
                        ? 'Sunlit ripe red tomatoes on the vine'
                        : 'Sunlit freshly harvested purple onions'
                    }
                    className="hero-photo-mask-mobile md:hero-photo-mask-desktop h-full w-full object-cover object-center"
                  />
                </motion.div>
              </CropTransition>

              {/* Layer 4: Subtle Floating Sunlight Particles */}
              {!prefersReduced && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                >
                  {[
                    { left: '42%', top: '24%', delay: 0 },
                    { left: '64%', top: '18%', delay: 1.4 },
                    { left: '78%', top: '52%', delay: 0.7 },
                    { left: '55%', top: '68%', delay: 2.1 },
                  ].map((dot, i) => (
                    <motion.span
                      key={i}
                      style={{ left: dot.left, top: dot.top }}
                      animate={{
                        y: [-5, 5, -5],
                        opacity: [0.35, 0.85, 0.35],
                      }}
                      transition={{
                        duration: 5 + i,
                        delay: dot.delay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="absolute h-2 w-2 rounded-full bg-[#FFE2AD] shadow-[0_0_8px_rgba(233,162,59,0.8)]"
                    />
                  ))}
                </div>
              )}

              {/* Layer 5b: Floating Glass Information Chips */}
              <div className="absolute right-3 bottom-3 left-3 z-20 flex flex-wrap items-end justify-end gap-2 sm:right-5 sm:bottom-5">
                <FloatingElement duration={5.5} yOffset={4}>
                  <button
                    type="button"
                    onClick={() => onNavigate('price-forecasting')}
                    className="flex items-center gap-2 rounded-2xl border border-white/65 bg-white/82 px-3 py-2 text-left shadow-md backdrop-blur-md hover:bg-white"
                  >
                    <CropGraphic commodity={commodity} className="h-7 w-7 shrink-0" />
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#65756B]">
                        {commodity} · {market}
                      </div>
                      <div className="text-xs font-bold text-[#192C22] tabular-nums">
                        <AnimatedCounter
                          value={modalPrice}
                          format={(n) => `${formatINR(n)} / q`}
                        />
                      </div>
                    </div>
                  </button>
                </FloatingElement>

                <FloatingElement duration={6.2} yOffset={5}>
                  <button
                    type="button"
                    onClick={() => onNavigate('price-forecasting')}
                    className="flex items-center gap-2 rounded-2xl border border-white/65 bg-white/82 px-3 py-2 text-left shadow-md backdrop-blur-md hover:bg-white"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF7F1] text-[#247A4B]">
                      <TrendingUp className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#65756B]">
                        7-Day Outlook
                      </div>
                      <div className="text-xs font-bold text-[#174D35] tabular-nums">
                        {sevenDayPct >= 0 ? '+' : ''}
                        {sevenDayPct.toFixed(2)}%
                      </div>
                    </div>
                  </button>
                </FloatingElement>

                <FloatingElement duration={6.8} yOffset={4}>
                  <button
                    type="button"
                    onClick={() => onNavigate('supply-demand')}
                    className="hidden sm:flex items-center gap-2 rounded-2xl border border-white/65 bg-white/82 px-3 py-2 text-left shadow-md backdrop-blur-md hover:bg-white"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFF8ED] text-[#B87520]">
                      <Scale className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-[#65756B]">
                        Market Status
                      </div>
                      <div className="text-xs font-bold text-[#192C22]">
                        {supplyMetrics.status}
                      </div>
                    </div>
                  </button>
                </FloatingElement>
              </div>
            </div>

            {/* Layer 5a: Hero Copy & Actions */}
            <div className="relative z-10 order-1 flex flex-col justify-center px-5 py-6 sm:px-8 sm:py-7 md:max-w-[54%]">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#FFE2AD] bg-white/80 px-3 py-1 text-[10px] font-bold tracking-widest text-[#B87520] uppercase shadow-2xs backdrop-blur-xs">
                <Sparkles className="h-3 w-3 text-[#E9A23B]" />
                Agricultural Market Intelligence
              </div>

              <p className="mt-3 text-sm font-medium text-[#65756B]">
                Good morning,
              </p>
              <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[#192C22] sm:text-3xl">
                Welcome to{' '}
                <span className="text-[#174D35]">AgriPulse</span>{' '}
                <span className="text-[#658000]">AI</span>
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#65756B]">
                Your agricultural market intelligence at a glance.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <AnimatedButton
                  type="button"
                  onClick={() => onNavigate('price-forecasting')}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#174D35] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#103D29]"
                >
                  <span>Explore Forecast</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#FFE2AD] transition-transform group-hover:translate-x-0.5" />
                </AnimatedButton>

                <AnimatedButton
                  type="button"
                  onClick={() => onNavigate('market-recommendation')}
                  className="inline-flex items-center gap-2 rounded-full border border-[#192C22]/15 bg-white/90 px-5 py-2.5 text-xs font-semibold text-[#192C22] shadow-2xs backdrop-blur-xs hover:bg-white"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#B87520]" />
                  <span>Compare Markets</span>
                </AnimatedButton>
              </div>
            </div>
          </section>
        )}
      </ParallaxHero>

      {/* Four Redesigned KPI Cards */}
      <section
        aria-label="Key market indicators"
        className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
      >
        <MetricCard
          index={0}
          label="Total Market Records"
          value={
            <AnimatedCounter
              value={DEMO_RECORDS_COUNT}
              format={(n) => formatIndianNumber(n, 0)}
            />
          }
          annotation="Illustrative dataset records"
          icon={Database}
          tone="olive"
        />

        <MetricCard
          index={1}
          label="Current Modal Price"
          value={
            <>
              <AnimatedCounter
                value={modalPrice}
                format={(n) => formatINR(n)}
              />{' '}
              <span className="text-xs font-medium text-[#65756B]">
                / quintal
              </span>
            </>
          }
          annotation={`${commodity} in ${market}`}
          icon={IndianRupee}
          tone="amber"
          accentGraphic={
            <SparklineMini
              points={histSpark}
              strokeColor="#247A4B"
              fillColor="#63B77A"
            />
          }
        />

        <MetricCard
          index={2}
          label="Predicted Price (7 days)"
          value={
            <>
              <AnimatedCounter
                value={sevenDayPrice}
                format={(n) => formatINR(n)}
              />{' '}
              <span className="text-xs font-medium text-[#65756B]">
                / quintal
              </span>
            </>
          }
          annotation={`Jun 20 (${sevenDayDelta >= 0 ? '+' : ''}${formatINR(sevenDayDelta)})`}
          icon={TrendingUp}
          tone="forest"
          accentGraphic={
            <SparklineMini
              points={forecastSpark}
              strokeColor="#E9A23B"
              fillColor="#FFE2AD"
            />
          }
        />

        <MetricCard
          index={3}
          label="Market Status"
          value={`${supplyMetrics.status} Detected`}
          annotation={`Mismatch ${formatSignedQuintals(supplyMetrics.mismatch)} (${formatSignedPct(supplyMetrics.mismatchPct)})`}
          icon={Scale}
          tone={
            supplyMetrics.status === 'Shortage'
              ? 'danger'
              : supplyMetrics.status === 'Surplus'
                ? 'amber'
                : 'forest'
          }
          badge={<StatusPill status={supplyMetrics.status} size="sm" />}
        />
      </section>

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
                Sample Jun 1–13 history connected to {horizonDays}-day
                illustrative outlook
              </p>
            </div>
            <div
              role="group"
              aria-label="Forecast horizon"
              className="inline-flex rounded-full border border-[#192C22]/10 bg-[#F7F9F5] p-0.5"
            >
              {([3, 5, 7] as HorizonDays[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => onChangeHorizon(h)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    horizonDays === h
                      ? 'bg-[#174D35] text-white shadow-xs'
                      : 'text-[#192C22]/70 hover:text-[#192C22]'
                  }`}
                >
                  {h}d
                </button>
              ))}
            </div>
          </div>

          <PriceTrendChart data={priceSeries} height={240} />

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#65756B]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-[#247A4B]" />
              Sample History (Jun 1–13)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#E9A23B]" />
              Illustrative Forecast ({horizonDays}d)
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
              Highest modal price highlighted in forest green
            </p>
          </div>
          <div className="mt-2">
            <MarketPriceComparisonChart
              commodity={commodity}
              selectedMarket={market}
              height={235}
            />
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
                Includes 100 q opening &amp; 100 q target closing stock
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
          {bestRoute && (
            <AnimatedCard
              index={7}
              className="card-surface border-[#C6E6D0] bg-gradient-to-br from-white to-[#EEF7F1]/60 p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center rounded-full bg-[#174D35] px-2.5 py-0.5 text-[11px] font-semibold text-[#FFE2AD]">
                    Best Net Market · 10 q @ ₹4/t-km
                  </span>
                  <h3 className="mt-2 text-base font-bold text-[#192C22]">
                    {bestRoute.destination} —{' '}
                    <span className="text-[#174D35] tabular-nums">
                      <AnimatedCounter
                        value={bestRoute.netRevenue}
                        format={(n) => formatINR(n)}
                      />
                    </span>{' '}
                    net
                  </h3>
                  <p className="mt-1 text-xs text-[#192C22]/75">
                    Gross {formatINR(bestRoute.grossRevenue)} minus{' '}
                    {formatINR(bestRoute.transportCost)} transport (
                    {bestRoute.distanceKm} km from {market}).
                    {localRoute && bestRoute.destination !== market
                      ? ` Nets ${formatINR(bestRoute.netRevenue - localRoute.netRevenue)} more than selling locally.`
                      : ' Local sale avoids transport cost.'}
                  </p>
                </div>
                <AnimatedButton
                  type="button"
                  onClick={() => onNavigate('market-recommendation')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#174D35] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#103D29]"
                >
                  Compare markets
                  <ArrowRight className="h-3.5 w-3.5 text-[#FFE2AD]" />
                </AnimatedButton>
              </div>
            </AnimatedCard>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <AnimatedCard index={8} className="card-surface p-4">
              <div className="mb-2.5 flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#B87520]" />
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#192C22]">
                  Market Alerts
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
                  Recent Sample Prices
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
