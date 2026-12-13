import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  CloudRain,
  CloudSun,
  Minus,
  Sun,
  TrendingDown,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  fetchMultiModelForecast,
  fetchWeatherImpact,
  MultiModelForecastResponse,
  optimizeRedistribution,
  RedistributionOptimizeResponse,
  WeatherImpactResponse,
} from '@/services/intelligenceService';
import { formatINR } from '@/utils/formatters';

const SUPPORTED_CROPS = ['Tomato', 'Onion'] as const;
const SUPPORTED_MARKETS = [
  { value: 'Davangere', label: 'Davanagere' },
  { value: 'Chikkamagalore', label: 'Chikkamagaluru' },
  { value: 'Mysore (Bandipalya)', label: 'Mysuru (Bandipalya)' },
] as const;

export const SmarterDecisionsSection: React.FC = () => {
  const { t } = useLanguage();
  const reduced = useReducedMotion();

  const [crop, setCrop] = useState<'Tomato' | 'Onion'>('Tomato');
  const [market, setMarket] = useState<string>('Davangere');
  const [weatherScenario, setWeatherScenario] = useState<string>('heavy_rain');

  const [weather, setWeather] = useState<WeatherImpactResponse | null>(null);
  const [forecast, setForecast] = useState<MultiModelForecastResponse | null>(null);
  const [quantityQ, setQuantityQ] = useState<number>(20);
  const [budgetInr, setBudgetInr] = useState<number>(3000);
  const [redistribution, setRedistribution] = useState<RedistributionOptimizeResponse | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [loadingCards, setLoadingCards] = useState(true);

  const runOptimizer = useCallback(
    async (c: string, m: string, q: number, b: number, signal?: AbortSignal) => {
      setOptimizing(true);
      try {
        const res = await optimizeRedistribution(
          {
            commodity: c,
            source_market: m,
            available_quantity_q: Math.max(1, q),
            transport_budget_inr: Math.max(0, b),
          },
          signal
        );
        if (!signal?.aborted) setRedistribution(res);
      } catch {
        // handled cleanly in UI
      } finally {
        if (!signal?.aborted) setOptimizing(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoadingCards(true);
    void Promise.all([
      fetchWeatherImpact(crop, market, weatherScenario, controller.signal)
        .then((d) => {
          if (!controller.signal.aborted) setWeather(d);
        })
        .catch(() => {}),
      fetchMultiModelForecast(crop, market, 7, controller.signal)
        .then((d) => {
          if (!controller.signal.aborted) setForecast(d);
        })
        .catch(() => {}),
      runOptimizer(crop, market, quantityQ, budgetInr, controller.signal),
    ]).finally(() => {
      if (!controller.signal.aborted) setLoadingCards(false);
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crop, market, weatherScenario]);

  const chartSeries =
    forecast && Array.isArray(forecast.recent_history) && Array.isArray(forecast.forecast)
      ? [
          ...forecast.recent_history.slice(-7).map((r) => ({
            day: r.date.slice(5),
            observed: r.price,
            predicted: undefined as number | undefined,
          })),
          ...forecast.forecast.map((f) => ({
            day: f.date.slice(5),
            observed: undefined as number | undefined,
            predicted: f.predicted_price,
          })),
        ]
      : [];

  const WeatherIcon =
    weatherScenario === 'heavy_rain'
      ? CloudRain
      : weatherScenario === 'dry_spell'
        ? Sun
        : CloudSun;

  return (
    <section
      id="decisions"
      tabIndex={-1}
      aria-labelledby="decisions-title"
      className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6E6D0] bg-[#EEF7F1] px-3 py-1 text-xs font-semibold text-[#174D35]">
            {t('decisions.badge')}
          </span>
          <h2
            id="decisions-title"
            className="mt-2.5 text-2xl font-bold tracking-tight text-[#192C22] sm:text-3xl"
          >
            {t('decisions.title')}
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#65756B]">{t('decisions.subtitle')}</p>
        </div>

        {/* Shared Crop & Market Selectors */}
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="decisions-crop" className="sr-only">
            {t('decisions.selectCrop')}
          </label>
          <select
            id="decisions-crop"
            value={crop}
            onChange={(e) => setCrop(e.target.value as 'Tomato' | 'Onion')}
            className="h-10 cursor-pointer rounded-full border border-[#192C22]/15 bg-white px-4 text-xs font-semibold text-[#174D35] shadow-2xs focus:border-[#174D35] focus:outline-none"
          >
            {SUPPORTED_CROPS.map((c) => (
              <option key={c} value={c}>
                {c === 'Tomato' ? t('common.tomato') : t('common.onion')}
              </option>
            ))}
          </select>

          <label htmlFor="decisions-market" className="sr-only">
            {t('decisions.selectMarket')}
          </label>
          <select
            id="decisions-market"
            value={market}
            onChange={(e) => setMarket(e.target.value)}
            className="h-10 cursor-pointer rounded-full border border-[#192C22]/15 bg-white px-4 text-xs font-semibold text-[#174D35] shadow-2xs focus:border-[#174D35] focus:outline-none"
          >
            {SUPPORTED_MARKETS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {/* CARD 1: Weather Impact */}
        <motion.article
          initial={reduced ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="flex flex-col justify-between rounded-[24px] border border-[#192C22]/10 bg-white/95 p-5 shadow-[0_12px_36px_rgba(23,77,53,0.08)]"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EEF7F1] text-[#247A4B]">
                  <WeatherIcon size={20} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#192C22]">{t('decisions.weather.title')}</h3>
                  <span className="inline-block rounded-full bg-[#FFF8ED] px-2 py-0.5 text-[10px] font-semibold text-[#B87520]">
                    {t('decisions.weather.simLabel')}
                  </span>
                </div>
              </div>
              <select
                aria-label={t('decisions.weather.scenario')}
                value={weatherScenario}
                onChange={(e) => setWeatherScenario(e.target.value)}
                className="cursor-pointer rounded-full border border-[#192C22]/12 bg-[#F5F8F5] px-2.5 py-1 text-[11px] font-semibold text-[#174D35] focus:outline-none"
              >
                <option value="heavy_rain">{t('decisions.weather.heavy')}</option>
                <option value="moderate_rain">{t('decisions.weather.moderate')}</option>
                <option value="dry_spell">{t('decisions.weather.dry')}</option>
                <option value="normal">{t('decisions.weather.normal')}</option>
              </select>
            </div>

            {weather ? (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[#F5F8F5] p-3">
                    <div className="text-[11px] text-[#65756B]">{t('decisions.weather.supplyImpact')}</div>
                    <div className="mt-0.5 text-xl font-bold text-[#192C22] tabular-nums">
                      {weather.supply_impact_pct > 0 ? '+' : ''}
                      {weather.supply_impact_pct}%
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#FFF8ED] p-3">
                    <div className="text-[11px] text-[#65756B]">{t('decisions.weather.priceDirection')}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-xl font-bold text-[#174D35] tabular-nums">
                      {weather.price_direction === 'upward' ? (
                        <TrendingUp size={18} className="text-[#247A4B]" />
                      ) : weather.price_direction === 'downward' ? (
                        <TrendingDown size={18} className="text-[#DC5B52]" />
                      ) : (
                        <Minus size={18} />
                      )}
                      {weather.expected_price_delta_pct > 0 ? '+' : ''}
                      {weather.expected_price_delta_pct}%
                    </div>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-[#192C22]">{weather.explanation}</p>

                <details className="rounded-xl border border-[#192C22]/8 bg-[#F5F8F5]/70 px-3 py-2 text-[11px] text-[#65756B]">
                  <summary className="flex cursor-pointer items-center justify-between font-semibold text-[#174D35]">
                    <span>{t('decisions.technicalDetails')}</span>
                    <ChevronDown size={14} />
                  </summary>
                  <div className="mt-2 space-y-1">
                    <div>
                      {t('decisions.weather.season')}: <strong>{weather.season}</strong> ·{' '}
                      {weather.weather_indicators.rainfall_mm} mm · {weather.weather_indicators.temperature_c}°C ·{' '}
                      {weather.weather_indicators.humidity_pct}% RH
                    </div>
                    <div>
                      Rain vs Arrivals corr: <strong>{weather.historical_correlations.rainfall_vs_arrivals_corr}</strong> ·
                      Seed: <strong>{weather.seed}</strong>
                    </div>
                  </div>
                </details>
              </div>
            ) : (
              <p className="mt-6 text-xs text-[#65756B]">{loadingCards ? t('common.loading') : '—'}</p>
            )}
          </div>
        </motion.article>

        {/* CARD 2: Price Prediction */}
        <motion.article
          initial={reduced ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.06 }}
          className="flex flex-col justify-between rounded-[24px] border border-[#192C22]/10 bg-white/95 p-5 shadow-[0_12px_36px_rgba(23,77,53,0.08)]"
        >
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF8ED] text-[#B87520]">
                  <TrendingUp size={20} />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#192C22]">{t('decisions.forecast.title')}</h3>
                  <span className="inline-block rounded-full bg-[#F5F8F5] px-2 py-0.5 text-[10px] font-semibold text-[#174D35]">
                    {forecast ? `${forecast.selected_model} · ${forecast.latest_observed_date}` : t('header.mlForecastBadge')}
                  </span>
                </div>
              </div>
            </div>

            {forecast ? (
              <div className="mt-4 space-y-2.5">
                <div className="flex items-baseline justify-between gap-2 rounded-2xl bg-[#EEF7F1]/70 px-3.5 py-2.5">
                  <div>
                    <div className="text-[11px] text-[#65756B]">{t('decisions.forecast.expected7d')}</div>
                    <div className="text-2xl font-bold text-[#174D35] tabular-nums">
                      {formatINR(forecast.expected_price)}/q
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-[#65756B]">
                    <div>{t('decisions.forecast.range')}</div>
                    <strong className="text-[#192C22] tabular-nums">
                      {formatINR(forecast.price_range.min)} – {formatINR(forecast.price_range.max)}
                    </strong>
                  </div>
                </div>

                <div className="h-[110px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartSeries} margin={{ top: 6, right: 8, bottom: 0, left: -12 }}>
                      <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={2} />
                      <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={44} />
                      <Tooltip formatter={(v) => formatINR(Number(v))} />
                      <Line type="monotone" dataKey="observed" stroke="#247A4B" strokeWidth={2.5} dot={false} isAnimationActive={false} />
                      <Line type="monotone" dataKey="predicted" stroke="#B87520" strokeWidth={2.5} strokeDasharray="5 3" dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <p className="text-[11px] leading-relaxed text-[#65756B]">
                  {forecast.historical_model_notice}
                </p>

                <details className="rounded-xl border border-[#192C22]/8 bg-[#F5F8F5]/70 px-3 py-2 text-[11px]">
                  <summary className="flex cursor-pointer items-center justify-between font-semibold text-[#174D35]">
                    <span>{t('decisions.forecast.viewComparison')}</span>
                    <ChevronDown size={14} />
                  </summary>
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full text-left text-[10px]">
                      <thead>
                        <tr className="border-b border-[#192C22]/10 text-[#65756B]">
                          <th className="py-1">Model</th>
                          <th className="py-1">MAE</th>
                          <th className="py-1">RMSE</th>
                        </tr>
                      </thead>
                      <tbody>
                        {forecast.model_comparison.map((m) => (
                          <tr key={m.model} className={m.selected ? 'font-bold text-[#174D35]' : 'text-[#192C22]'}>
                            <td className="py-1">
                              {m.model} {m.selected ? '★' : ''}
                            </td>
                            <td className="py-1 tabular-nums">₹{m.test_mae}</td>
                            <td className="py-1 tabular-nums">₹{m.test_rmse}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="mt-1 text-[10px] text-[#65756B]">{forecast.evaluation_period}</div>
                  </div>
                </details>
              </div>
            ) : (
              <p className="mt-6 text-xs text-[#65756B]">{loadingCards ? t('common.loading') : '—'}</p>
            )}
          </div>
        </motion.article>

        {/* CARD 3: Smart Redistribution */}
        <motion.article
          initial={reduced ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.12 }}
          className="flex flex-col justify-between rounded-[24px] border border-[#192C22]/10 bg-white/95 p-5 shadow-[0_12px_36px_rgba(23,77,53,0.08)] md:col-span-2 lg:col-span-1"
        >
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#174D35] text-[#FFE2AD]">
                <Truck size={20} />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#192C22]">{t('decisions.redist.title')}</h3>
                <span className="inline-block rounded-full bg-[#EEF7F1] px-2 py-0.5 text-[10px] font-semibold text-[#174D35]">
                  {t('decisions.redist.lpLabel')}
                </span>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <label className="text-[11px] font-medium text-[#65756B]">
                {t('decisions.redist.qtyLabel')}
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={quantityQ}
                  onChange={(e) => setQuantityQ(Number(e.target.value) || 1)}
                  className="mt-1 w-full rounded-xl border border-[#192C22]/15 bg-[#F5F8F5] px-2.5 py-1.5 text-xs font-bold text-[#192C22] tabular-nums focus:border-[#174D35] focus:outline-none"
                />
              </label>
              <label className="text-[11px] font-medium text-[#65756B]">
                {t('decisions.redist.budgetLabel')}
                <input
                  type="number"
                  min={0}
                  step={250}
                  value={budgetInr}
                  onChange={(e) => setBudgetInr(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded-xl border border-[#192C22]/15 bg-[#F5F8F5] px-2.5 py-1.5 text-xs font-bold text-[#192C22] tabular-nums focus:border-[#174D35] focus:outline-none"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => void runOptimizer(crop, market, quantityQ, budgetInr)}
              disabled={optimizing}
              className="mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#174D35] px-4 py-2 text-xs font-semibold text-[#FFE2AD] hover:bg-[#103D29] disabled:opacity-60"
            >
              {optimizing ? t('common.loading') : t('decisions.redist.findBtn')}
              <ArrowRight size={14} />
            </button>

            {redistribution && (
              <div className="mt-3.5 space-y-2.5">
                <div className="flex items-center justify-between rounded-2xl bg-[#FFF8ED] px-3.5 py-2.5 text-xs font-bold text-[#174D35]">
                  <span>{redistribution.source_market}</span>
                  <ArrowRight size={15} className="text-[#B87520]" />
                  <span>{redistribution.recommended.destination}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-[#F5F8F5] p-2.5">
                    <div className="text-[#65756B]">{t('decisions.redist.allocated')}</div>
                    <strong className="text-sm text-[#192C22] tabular-nums">
                      {redistribution.total_allocated_q} q
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[#EEF7F1] p-2.5">
                    <div className="text-[#65756B]">{t('decisions.redist.netProceeds')}</div>
                    <strong className="text-sm text-[#174D35] tabular-nums">
                      {formatINR(redistribution.total_estimated_net_proceeds_inr)}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[#F5F8F5] p-2.5">
                    <div className="text-[#65756B]">{t('decisions.redist.transportCost')}</div>
                    <strong className="text-xs text-[#192C22] tabular-nums">
                      {formatINR(redistribution.total_transportation_cost_inr)}
                    </strong>
                  </div>
                  <div className="rounded-xl bg-[#F5F8F5] p-2.5">
                    <div className="text-[#65756B]">{t('decisions.redist.remBudget')}</div>
                    <strong className="text-xs text-[#192C22] tabular-nums">
                      {formatINR(redistribution.remaining_budget_inr)}
                    </strong>
                  </div>
                </div>

                <p className="text-[11px] leading-relaxed text-[#192C22]">{redistribution.reason}</p>
              </div>
            )}
          </div>
        </motion.article>
      </div>
    </section>
  );
};
