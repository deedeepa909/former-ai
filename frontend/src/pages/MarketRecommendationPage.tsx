import React, { useState } from 'react';
import { Award, Check, Info, MapPin, Truck } from 'lucide-react';
import { SchematicRouteMap } from '../components/illustrations/AgriculturalGraphics';
import {
  AnimatedCard,
  AnimatedCounter,
} from '../components/motion/MotionPrimitives';
import {
  DEFAULT_RECOMMENDATION_QUANTITY_Q,
  DEFAULT_TRANSPORT_RATE_RS_PER_TONNE_KM,
  MARKETS,
} from '../data/demoData';
import { Commodity, Market } from '../types/market';
import { formatIndianNumber, formatINR } from '../utils/formatters';
import { getMarketRecommendations } from '../utils/marketCalculations';

interface MarketRecommendationPageProps {
  commodity: Commodity;
  originMarket: Market;
}

export const MarketRecommendationPage: React.FC<
  MarketRecommendationPageProps
> = ({ commodity, originMarket }) => {
  const [quantityInput, setQuantityInput] = useState<string>(
    String(DEFAULT_RECOMMENDATION_QUANTITY_Q)
  );
  const [rateInput, setRateInput] = useState<string>(
    String(DEFAULT_TRANSPORT_RATE_RS_PER_TONNE_KM)
  );
  const [selectedDestinations, setSelectedDestinations] = useState<Market[]>([
    ...MARKETS,
  ]);

  const parsedQty = Number(quantityInput);
  const parsedRate = Number(rateInput);

  const qtyValid =
    quantityInput.trim() !== '' && Number.isFinite(parsedQty) && parsedQty > 0;
  const rateValid =
    rateInput.trim() !== '' && Number.isFinite(parsedRate) && parsedRate >= 0;

  const toggleDestination = (m: Market) => {
    setSelectedDestinations((prev) =>
      prev.includes(m) ? prev.filter((item) => item !== m) : [...prev, m]
    );
  };

  const rows =
    qtyValid && rateValid
      ? getMarketRecommendations({
          commodity,
          origin: originMarket,
          destinations: selectedDestinations,
          quantityQuintals: parsedQty,
          transportRatePerTonneKm: parsedRate,
        })
      : [];

  const bestRow = rows[0];
  const secondRow = rows[1];
  const hasTieAtTop =
    rows.length >= 2 &&
    Math.abs(rows[0].netRevenue - rows[1].netRevenue) < 1e-6;

  return (
    <div className="space-y-5">
      {/* Parameter Controls */}
      <AnimatedCard
        index={0}
        hoverLift={false}
        className="card-surface p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#192C22]/8 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#192C22] sm:text-lg">
              Net Revenue Market Ranking — {commodity}
            </h2>
            <p className="mt-0.5 text-xs text-[#65756B]">
              Origin market:{' '}
              <strong className="text-[#192C22]">{originMarket}</strong>{' '}
              (controlled by header selector) · 1 tonne = 10 quintals
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8ED] px-3 py-1 text-xs font-semibold text-[#B87520]">
            <MapPin className="h-3.5 w-3.5" />
            Origin: {originMarket}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Quantity Input */}
          <div>
            <label
              htmlFor="rec-quantity"
              className="block text-xs font-semibold text-[#192C22]"
            >
              Quantity (quintals)
            </label>
            <input
              id="rec-quantity"
              type="number"
              step="any"
              min="0.1"
              value={quantityInput}
              onChange={(e) => setQuantityInput(e.target.value)}
              className={`mt-1.5 h-10 w-full rounded-xl border px-3 text-sm font-semibold tabular-nums focus:outline-none ${
                qtyValid
                  ? 'border-[#192C22]/15 bg-[#F7F9F5] focus:border-[#174D35] focus:bg-white'
                  : 'border-[#DC5B52] bg-[#FEF1F0] text-[#DC5B52]'
              }`}
            />
            {!qtyValid ? (
              <p className="mt-1 text-[11px] font-medium text-[#DC5B52]">
                Enter a valid quantity greater than 0 quintals.
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-[#65756B] tabular-nums">
                Load weight: {formatIndianNumber(parsedQty / 10, 3)} tonnes
              </p>
            )}
          </div>

          {/* Transport Rate Input */}
          <div>
            <label
              htmlFor="rec-rate"
              className="block text-xs font-semibold text-[#192C22]"
            >
              Transport Rate (₹ / tonne-km)
            </label>
            <input
              id="rec-rate"
              type="number"
              step="any"
              min="0"
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              className={`mt-1.5 h-10 w-full rounded-xl border px-3 text-sm font-semibold tabular-nums focus:outline-none ${
                rateValid
                  ? 'border-[#192C22]/15 bg-[#F7F9F5] focus:border-[#174D35] focus:bg-white'
                  : 'border-[#DC5B52] bg-[#FEF1F0] text-[#DC5B52]'
              }`}
            />
            {!rateValid ? (
              <p className="mt-1 text-[11px] font-medium text-[#DC5B52]">
                Transport rate cannot be negative (0 is allowed).
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-[#65756B]">
                Set 0 for own-vehicle / zero transport cost
              </p>
            )}
          </div>

          {/* Destination Selection */}
          <div>
            <span className="block text-xs font-semibold text-[#192C22]">
              Candidate Destinations
            </span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {MARKETS.map((m) => {
                const checked = selectedDestinations.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleDestination(m)}
                    aria-pressed={checked}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold ${
                      checked
                        ? 'border-[#174D35] bg-[#174D35] text-white'
                        : 'border-[#192C22]/15 bg-[#F7F9F5] text-[#192C22]/70 hover:bg-[#FFF8ED]'
                    }`}
                  >
                    {checked && (
                      <Check className="h-3.5 w-3.5 text-[#FFE2AD]" />
                    )}
                    <span>
                      {m}
                      {m === originMarket ? ' (Local)' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            {selectedDestinations.length === 0 && (
              <p className="mt-1 text-[11px] font-medium text-[#DC5B52]">
                Select at least one destination market to compare.
              </p>
            )}
          </div>
        </div>
      </AnimatedCard>

      {/* Top Recommendation + Schematic Route Visualization */}
      {bestRow && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <AnimatedCard
            index={1}
            className="card-surface flex flex-col justify-center border-[#C6E6D0] bg-gradient-to-br from-[#174D35] to-[#103D29] p-5 text-white lg:col-span-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFE2AD] text-[#174D35]">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFE2AD]">
                  {hasTieAtTop
                    ? 'Tied Top Net Revenue'
                    : 'Recommended Destination'}
                </span>
                <h3 className="mt-1 text-xl font-bold text-white">
                  {bestRow.destination}
                </h3>
                <div className="mt-1 text-2xl font-bold text-[#FFE2AD] tabular-nums">
                  <AnimatedCounter
                    value={bestRow.netRevenue}
                    format={(n) => formatINR(n, true)}
                  />{' '}
                  <span className="text-xs font-medium text-white/75">
                    net revenue
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-white/85">
                  {hasTieAtTop && secondRow ? (
                    <>
                      <strong>{bestRow.destination}</strong> and{' '}
                      <strong>{secondRow.destination}</strong> tie at{' '}
                      {formatINR(bestRow.netRevenue, true)} net revenue.
                    </>
                  ) : secondRow ? (
                    <>
                      Nets{' '}
                      <strong className="text-[#FFE2AD] tabular-nums">
                        {formatINR(
                          bestRow.netRevenue - secondRow.netRevenue,
                          true
                        )}
                      </strong>{' '}
                      more than #{secondRow.rank} {secondRow.destination} (gross{' '}
                      {formatINR(bestRow.grossRevenue)} minus{' '}
                      {formatINR(bestRow.transportCost)} transport over{' '}
                      {bestRow.distanceKm} km vs {secondRow.destination}&apos;s{' '}
                      {formatINR(secondRow.transportCost)} transport over{' '}
                      {secondRow.distanceKm} km).
                    </>
                  ) : (
                    <>
                      Gross {formatINR(bestRow.grossRevenue)} minus{' '}
                      {formatINR(bestRow.transportCost)} transport over{' '}
                      {bestRow.distanceKm} km.
                    </>
                  )}
                </p>
              </div>
            </div>
          </AnimatedCard>

          <div className="lg:col-span-7">
            <SchematicRouteMap
              origin={originMarket}
              bestDestination={bestRow.destination}
              rows={rows}
            />
          </div>
        </div>
      )}

      {/* Ranked Table */}
      <div className="card-surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#192C22]/8 px-5 py-3.5">
          <h3 className="text-sm font-bold text-[#192C22]">
            Ranked Destination Comparison
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#65756B]">
            <Truck className="h-3.5 w-3.5" />
            Sorted descending by unrounded net revenue
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#65756B]">
            Adjust quantity, transport rate, or select at least one destination
            to view net revenue rankings.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead className="bg-[#F7F9F5] text-[#65756B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Rank</th>
                  <th className="px-4 py-3 font-semibold">Destination</th>
                  <th className="px-4 py-3 font-semibold">Price / q</th>
                  <th className="px-4 py-3 font-semibold">Gross Revenue</th>
                  <th className="px-4 py-3 font-semibold">Distance</th>
                  <th className="px-4 py-3 font-semibold">Transport Cost</th>
                  <th className="px-4 py-3 font-semibold">Net Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#192C22]/6">
                {rows.map((row) => (
                  <tr
                    key={row.destination}
                    className={
                      row.isBest ? 'bg-[#EEF7F1]/75' : 'hover:bg-[#FFF8ED]/40'
                    }
                  >
                    <td className="px-4 py-3 font-bold tabular-nums">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                          row.isBest
                            ? 'bg-[#174D35] text-[#FFE2AD]'
                            : 'bg-[#F7F9F5] text-[#192C22]'
                        }`}
                      >
                        {row.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#192C22]">
                      {row.destination}
                      {row.isOrigin && (
                        <span className="ml-1.5 rounded-full bg-[#FFF8ED] px-2 py-0.5 text-[10px] font-semibold text-[#B87520]">
                          Local (0 km)
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatINR(row.pricePerQuintal)} / q
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {formatINR(row.grossRevenue)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {row.distanceKm} km
                    </td>
                    <td className="px-4 py-3 text-[#B87520] tabular-nums">
                      {formatINR(row.transportCost)}
                    </td>
                    <td className="px-4 py-3 text-sm font-bold text-[#174D35] tabular-nums">
                      <AnimatedCounter
                        value={row.netRevenue}
                        format={(n) => formatINR(n)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Scope Disclaimer */}
      <div className="card-surface flex items-start gap-3 border-[#FFE2AD] bg-[#FFF8ED] p-4 text-xs text-[#192C22]/85">
        <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-[#B87520]" />
        <p className="leading-relaxed">
          <strong>Cost Scope Notice:</strong> Net revenue reflects gross
          realization minus fictional road transport cost only. Mandi
          commissions, loading/unloading charges, weighing fees, packaging, and
          transit spoilage or weight loss are excluded.
        </p>
      </div>
    </div>
  );
};
