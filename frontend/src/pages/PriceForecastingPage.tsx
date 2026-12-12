import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Cpu,
  Info,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { PriceTrendChart } from '../components/charts/PriceTrendChart';
import { CropGraphic } from '../components/illustrations/AgriculturalGraphics';
import {
  AnimatedCard,
  AnimatedCounter,
  CropTransition,
} from '../components/motion/MotionPrimitives';
import {
  fetchHistorical,
  fetchMetrics,
  fetchPrediction,
  HistoricalResponse,
  ML_MODELS,
  MlMetricRecord,
  MlModelName,
  MlPredictResponse,
} from '../services/predictionService';
import { normalizeToBackendMarket } from '../services/marketService';
import {
  Commodity,
  ForecastDayCard,
  HorizonDays,
  Market,
  PriceSeriesPoint,
} from '../types/market';
import { formatINR } from '../utils/formatters';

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
  const [selectedModel, setSelectedModel] = useState<MlModelName>('ARIMA');
  const [mlForecast, setMlForecast] = useState<MlPredictResponse | null>(null);
  const [historicalData, setHistoricalData] = useState<HistoricalResponse | null>(null);
  const [mlMetrics, setMlMetrics] = useState<MlMetricRecord[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    kind: 'unsupported_market' | 'offline' | 'http';
    message: string;
  } | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchMetrics(controller.signal).then((m) => {
      if (m) setMlMetrics(m);
    });
    return () => controller.abort();
  }, [reloadTick]);

  useEffect(() => {
    const controller = new AbortController();
    const backendMarket = normalizeToBackendMarket(market);

    if (!backendMarket) {
      setMlForecast(null);
      setHistoricalData(null);
      setLoading(false);
      setErrorState({
        kind: 'unsupported_market',
        message: 'Forecast unavailable for this market.',
      });
      return () => controller.abort();
    }

    setLoading(true);
    setErrorState(null);

    void Promise.all([
      fetchPrediction(commodity, market, horizonDays, selectedModel, controller.signal),
      fetchHistorical(commodity, market, 14, controller.signal),
    ])
      .then(([predRes, histRes]) => {
        if (controller.signal.aborted) return;
        setLoading(false);
        if (predRes.ok) {
          setMlForecast(predRes.data);
          setHistoricalData(histRes);
          setErrorState(null);
        } else if (predRes.reason !== 'canceled') {
          setMlForecast(null);
          setHistoricalData(null);
          setErrorState({
            kind: predRes.reason,
            message: predRes.message,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [commodity, market, horizonDays, selectedModel, reloadTick]);

  const activeMetric = useMemo(() => {
    const backendMarket = normalizeToBackendMarket(market);
    if (!mlMetrics || !backendMarket) return null;
    return (
      mlMetrics.find(
        (m) =>
          m.commodity === commodity &&
          m.market === backendMarket &&
          m.model === selectedModel
      ) ?? null
    );
  }, [mlMetrics, commodity, market, selectedModel]);

  const latestHistoricalPrice = useMemo(() => {
    if (!historicalData || historicalData.records.length === 0) {
      return mlForecast?.predicted_prices[0] ?? 0;
    }
    return historicalData.records[historicalData.records.length - 1].modal_price;
  }, [historicalData, mlForecast]);

  const series: PriceSeriesPoint[] = useMemo(() => {
    if (!mlForecast) return [];
    const points: PriceSeriesPoint[] = [];
    const histRecords = historicalData?.records ?? [];

    histRecords.forEach((rec, idx) => {
      const isLast = idx === histRecords.length - 1;
      points.push({
        dateLabel: rec.date.slice(5),
        isoDay: idx + 1,
        historicalPrice: rec.modal_price,
        forecastPrice: isLast ? rec.modal_price : null,
        isBoundary: isLast,
      });
    });

    mlForecast.dates.forEach((dt, idx) => {
      const pred = Math.round(mlForecast.predicted_prices[idx] ?? 0);
      points.push({
        dateLabel: dt.slice(5),
        isoDay: histRecords.length + idx + 1,
        historicalPrice: null,
        forecastPrice: pred,
      });
    });

    return points;
  }, [mlForecast, historicalData]);

  const cards: ForecastDayCard[] = useMemo(() => {
    if (!mlForecast) return [];
    const basePrice = latestHistoricalPrice || mlForecast.predicted_prices[0] || 0;
    return mlForecast.dates.map((dt, idx) => {
      const pred = Math.round(mlForecast.predicted_prices[idx] ?? 0);
      const delta = pred - Math.round(basePrice);
      const deltaPct = basePrice === 0 ? 0 : (delta / basePrice) * 100;
      return {
        dateLabel: dt,
        dayIndex: idx + 1,
        offset: delta,
        predictedPrice: pred,
        deltaFromCurrent: delta,
        deltaPct,
      };
    });
  }, [mlForecast, latestHistoricalPrice]);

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
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#192C22] sm:text-lg">
                {commodity} Price Forecast — {market}
              </h2>
              {mlForecast && (
                <span className="rounded-full bg-[#EEF7F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#174D35]">
                  Historical ML Forecast · as of {mlForecast.as_of}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#65756B]">
              {mlForecast
                ? `Last observed price (${formatINR(latestHistoricalPrice)}/q on ${historicalData?.as_of ?? mlForecast.as_of}) → ${horizonDays}-day ${selectedModel} forecast`
                : 'Connected to /predict, /metrics, and /historical on unified FastAPI backend'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeMetric && (
            <div className="flex items-center gap-2 rounded-full border border-[#FFE2AD] bg-[#FFF8ED] px-3.5 py-1.5 text-xs">
              <span className="font-medium text-[#65756B]">
                {selectedModel} MAE:
              </span>
              <span className="font-bold text-[#192C22] tabular-nums">
                ₹{Math.round(activeMetric.MAE)}/q
              </span>
              <span className="text-[#65756B]">·</span>
              <span className="font-medium text-[#65756B]">RMSE:</span>
              <span className="font-bold text-[#192C22] tabular-nums">
                ₹{Math.round(activeMetric.RMSE)}/q
              </span>
            </div>
          )}

          <div
            role="group"
            aria-label="ML model selector"
            className="inline-flex items-center gap-0.5 rounded-full border border-[#192C22]/12 bg-[#F7F9F5] p-1"
          >
            <Cpu className="ml-2 mr-1 h-3.5 w-3.5 text-[#174D35]" />
            {ML_MODELS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedModel(m)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  selectedModel === m
                    ? 'bg-[#174D35] text-white shadow-xs'
                    : 'text-[#192C22]/75 hover:text-[#192C22]'
                }`}
              >
                {m}
              </button>
            ))}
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

      {/* Unavailable / Offline / Loading States */}
      {loading && (
        <div className="card-surface p-6 text-center text-xs font-medium text-[#65756B]">
          Loading {selectedModel} forecast and historical dataset observations...
        </div>
      )}

      {!loading && errorState && (
        <div
          role="alert"
          className="card-surface flex flex-wrap items-center justify-between gap-3 border-[#F7C6C2] bg-[#FEF1F0] p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#DC5B52]" />
            <div>
              <p className="text-sm font-bold text-[#DC5B52]">
                {errorState.kind === 'unsupported_market'
                  ? 'Forecast unavailable for this market.'
                  : 'ML Forecast Service Unavailable'}
              </p>
              <p className="mt-0.5 text-xs text-[#192C22]/85">
                {errorState.kind === 'unsupported_market'
                  ? `${market} does not have a trained 2023–2024 ML model (supported markets: Davangere, Chikkamagalore, Mysore (Bandipalya)). Bengaluru is never conflated with Chikkamagalore.`
                  : errorState.message}
              </p>
            </div>
          </div>
          {errorState.kind !== 'unsupported_market' && (
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#192C22] shadow-xs hover:bg-[#F7F9F5]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          )}
        </div>
      )}

      {/* Connected Historical & Forecast Chart */}
      {!loading && mlForecast && series.length > 0 && (
        <>
          <AnimatedCard index={1} hoverLift={false} className="card-surface p-4 sm:p-6">
            <PriceTrendChart data={series} height={310} />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#192C22]/6 pt-3 text-xs text-[#65756B]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-5 rounded-full bg-[#247A4B]" />
                  Historical Dataset (up to {historicalData?.as_of ?? mlForecast.as_of})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-5 border-t-2 border-dashed border-[#E9A23B]" />
                  {selectedModel} Forecast ({mlForecast.dates[0]} to{' '}
                  {mlForecast.dates[mlForecast.dates.length - 1]})
                </span>
              </div>
              <span>
                Cutoff: {mlForecast.as_of} · Unit: {mlForecast.unit}
              </span>
            </div>
          </AnimatedCard>

          {/* Per-Date Forecast Cards */}
          <section aria-label="Per-date forecast cards">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#192C22]">
                Daily Outlook ({cards.length} Forecast Days)
              </h3>
              <span className="text-xs text-[#65756B]">
                Compared against {mlForecast.as_of} price ({formatINR(latestHistoricalPrice)}/q)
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
                      {card.deltaPct.toFixed(2)}% vs {mlForecast.as_of}
                    </p>
                  </AnimatedCard>
                );
              })}
            </div>
          </section>

          {/* Methodology & Metrics */}
          <div className="card-surface flex items-start gap-3 border-[#FFE2AD] bg-[#FFF8ED] p-4 text-xs text-[#192C22]/85">
            <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#B87520]" />
            <p className="leading-relaxed">
              <strong>Historical ML Forecast ({mlForecast.model}):</strong>{' '}
              Displaying Jan 1–7, 2025 forecast snapshot for {mlForecast.commodity} in{' '}
              {mlForecast.market} (as of {mlForecast.as_of}). Uses arrival
              features: {mlForecast.uses_arrivals ? 'Yes (Onion RandomForest)' : 'No'}.
              {activeMetric &&
                ` Backtest score (N=${activeMetric.N}): MAE ₹${activeMetric.MAE.toFixed(1)}/q, RMSE ₹${activeMetric.RMSE.toFixed(1)}/q.`}
            </p>
          </div>
        </>
      )}
    </div>
  );
};
