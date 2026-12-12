import React from 'react';
import { Calendar, Info, TrendingDown, TrendingUp } from 'lucide-react';
import { PriceTrendChart } from '../components/charts/PriceTrendChart';
import { CropGraphic } from '../components/illustrations/AgriculturalGraphics';
import {
  AnimatedCard,
  AnimatedCounter,
  CropTransition,
} from '../components/motion/MotionPrimitives';
import { SAMPLE_MAE_RS_PER_Q, SAMPLE_RMSE_RS_PER_Q } from '../data/demoData';
import { Commodity, HorizonDays, Market } from '../types/market';
import { formatINR } from '../utils/formatters';
import {
  getForecastCards,
  getModalPrice,
  getPriceSeries,
} from '../utils/marketCalculations';

interface PriceForecastingPageProps {
  commodity: Commodity;
  market: Market;
  horizonDays: HorizonDays;
  onChangeHorizon: (h: HorizonDays) => void;
}

export const PriceForecastingPage: React.FC<PriceForecastingPageProps> = ({
  commodity,
  market,
  horizonDays,
  onChangeHorizon,
}) => {
  const modalPrice = getModalPrice(commodity, market);
  const series = getPriceSeries(commodity, market, horizonDays);
  const cards = getForecastCards(commodity, market, horizonDays);

  return (
    <div className="space-y-5">
      {/* Crop-Specific Hero Strip & Controls */}
      <AnimatedCard
        index={0}
        hoverLift={false}
        className="card-surface flex flex-wrap items-center justify-between gap-4 border-[#FFE2AD] bg-gradient-to-r from-[#FFF8ED] via-white to-white p-4 sm:p-5"
      >
        <div className="flex items-center gap-3.5">
          <CropTransition cropKey={commodity}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF8ED] ring-1 ring-[#FFE2AD]">
              <CropGraphic commodity={commodity} className="h-9 w-9" />
            </div>
          </CropTransition>
          <div>
            <h2 className="text-base font-bold text-[#192C22] sm:text-lg">
              {commodity} Price Forecast — {market}
            </h2>
            <p className="mt-0.5 text-xs text-[#65756B]">
              Current modal price ({formatINR(modalPrice)}/q) at last sample
              date Jun 13 connected to {horizonDays}-day outlook
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-full border border-[#FFE2AD] bg-[#FFF8ED] px-3.5 py-1.5 text-xs">
            <span className="font-medium text-[#65756B]">Sample MAE:</span>
            <span className="font-bold text-[#192C22] tabular-nums">
              ₹{SAMPLE_MAE_RS_PER_Q}/q
            </span>
            <span className="text-[#65756B]">·</span>
            <span className="font-medium text-[#65756B]">RMSE:</span>
            <span className="font-bold text-[#192C22] tabular-nums">
              ₹{SAMPLE_RMSE_RS_PER_Q}/q
            </span>
          </div>

          <div
            role="group"
            aria-label="Forecast horizon selector"
            className="inline-flex rounded-full border border-[#192C22]/12 bg-[#F7F9F5] p-1"
          >
            {([3, 5, 7] as HorizonDays[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => onChangeHorizon(h)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  horizonDays === h
                    ? 'bg-[#174D35] text-white shadow-xs'
                    : 'text-[#192C22]/75 hover:text-[#192C22]'
                }`}
              >
                {h} Days
              </button>
            ))}
          </div>
        </div>
      </AnimatedCard>

      {/* Connected Historical & Forecast Chart */}
      <AnimatedCard index={1} hoverLift={false} className="card-surface p-4 sm:p-6">
        <PriceTrendChart data={series} height={310} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#192C22]/6 pt-3 text-xs text-[#65756B]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-5 rounded-full bg-[#247A4B]" />
              Sample History (Jun 1–13)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-5 border-t-2 border-dashed border-[#E9A23B]" />
              Illustrative Forecast (Jun 14–Jun {13 + horizonDays})
            </span>
          </div>
          <span>Connected at Jun 13 boundary</span>
        </div>
      </AnimatedCard>

      {/* Per-Date Forecast Cards */}
      <section aria-label="Per-date forecast cards">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#192C22]">
            Daily Outlook ({cards.length} Forecast Days)
          </h3>
          <span className="text-xs text-[#65756B]">
            Compared against Jun 13 modal ({formatINR(modalPrice)}/q)
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {cards.map((card, idx) => {
            const isUp = card.deltaFromCurrent >= 0;
            return (
              <AnimatedCard
                key={card.dateLabel}
                index={idx}
                className="card-surface flex flex-col justify-between p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#65756B]">
                    <Calendar className="h-3.5 w-3.5 text-[#B87520]" />
                    {card.dateLabel} (Day +{card.dayIndex})
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isUp
                        ? 'bg-[#EEF7F1] text-[#174D35]'
                        : 'bg-[#FEF1F0] text-[#DC5B52]'
                    }`}
                  >
                    {isUp ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {isUp ? '+' : ''}
                    {formatINR(card.deltaFromCurrent)}
                  </span>
                </div>
                <div className="mt-3 text-xl font-bold text-[#192C22] tabular-nums">
                  <AnimatedCounter
                    value={card.predictedPrice}
                    format={(n) => formatINR(n)}
                  />{' '}
                  <span className="text-xs font-medium text-[#65756B]">
                    / q
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#65756B] tabular-nums">
                  {card.deltaPct >= 0 ? '+' : ''}
                  {card.deltaPct.toFixed(2)}% vs Jun 13
                </p>
              </AnimatedCard>
            );
          })}
        </div>
      </section>

      {/* Methodology & Sample Error Metrics */}
      <div className="card-surface flex items-start gap-3 border-[#FFE2AD] bg-[#FFF8ED] p-4 text-xs text-[#192C22]/85">
        <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#B87520]" />
        <p className="leading-relaxed">
          <strong>Illustrative Forecast Notice:</strong> Fixed sample offsets
          are added to the selected modal price to demonstrate the forecasting
          workflow. Sample MAE (₹{SAMPLE_MAE_RS_PER_Q}/q) and RMSE (₹
          {SAMPLE_RMSE_RS_PER_Q}/q) are illustrative only. No trained ML model
          runs in this frontend-only demo, and weather shocks, arrival surges,
          and other market factors are excluded.
        </p>
      </div>
    </div>
  );
};
