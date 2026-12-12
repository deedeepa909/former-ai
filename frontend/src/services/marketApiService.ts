import { Commodity, HorizonDays, Market } from '@/types/market';

export type MlModelName = 'ARIMA' | 'RandomForest' | 'MA7' | 'Naive';

export const ML_MODELS: readonly MlModelName[] = [
  'ARIMA',
  'RandomForest',
  'MA7',
  'Naive',
];

const ML_BACKEND_BASE_URL =
  import.meta.env.VITE_ML_BACKEND_URL?.trim() || 'http://localhost:8001';

/**
 * Safe canonical mapping between frontend market labels and backend ML_MODULE labels.
 * Note: Bengaluru is intentionally NOT mapped to Chikkamagalore (they are distinct physical markets).
 */
const FRONTEND_TO_BACKEND_MARKET: Partial<Record<Market, string>> = {
  Davanagere: 'Davangere',
  Mysuru: 'Mysore (Bandipalya)',
};

export function toBackendMarket(market: Market): string | null {
  return FRONTEND_TO_BACKEND_MARKET[market] ?? null;
}

export interface MlPredictResponse {
  commodity: Commodity;
  market: string;
  model: MlModelName;
  as_of: string;
  dates: string[];
  predicted_prices: number[];
  unit: string;
  interval95: [number, number][] | null;
  historical: boolean;
  uses_arrivals: boolean;
}

export interface MlMetricRecord {
  commodity: string;
  market: string;
  model: MlModelName;
  N: number;
  MAE: number;
  RMSE: number;
}

export interface LiveMandiRecord {
  market: string;
  matched_market: string | null;
  variety: string | null;
  grade: string | null;
  report_date: string;
  modal_price: number;
  reported_today: boolean;
}

export interface LiveMandiResponse {
  source: string;
  commodity: string;
  unit: string;
  fetched_at: string;
  fallback: boolean;
  records: LiveMandiRecord[];
}

export async function fetchMlForecast(
  commodity: Commodity,
  market: Market,
  days: HorizonDays,
  model: MlModelName,
  signal?: AbortSignal
): Promise<
  | { ok: true; data: MlPredictResponse }
  | { ok: false; reason: 'unsupported_market' | 'offline'; message: string }
> {
  const backendMarket = toBackendMarket(market);
  if (!backendMarket) {
    return {
      ok: false,
      reason: 'unsupported_market',
      message: `${market} is not in the 2023–2024 ML model registry (Davangere, Chikkamagalore, Mysore (Bandipalya)). Showing illustrative demo forecast.`,
    };
  }

  try {
    const params = new URLSearchParams({
      commodity,
      market: backendMarket,
      days: String(days),
      model,
    });
    const res = await fetch(`${ML_BACKEND_BASE_URL}/predict?${params}`, {
      signal,
    });
    if (!res.ok) {
      return {
        ok: false,
        reason: 'offline',
        message: `ML backend returned HTTP ${res.status}`,
      };
    }
    const data = (await res.json()) as MlPredictResponse;
    return { ok: true, data };
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw err;
    }
    return {
      ok: false,
      reason: 'offline',
      message: `ML backend unreachable at ${ML_BACKEND_BASE_URL}. Showing illustrative demo forecast.`,
    };
  }
}

export async function fetchMlMetrics(
  signal?: AbortSignal
): Promise<MlMetricRecord[] | null> {
  try {
    const res = await fetch(`${ML_BACKEND_BASE_URL}/metrics`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as MlMetricRecord[];
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    return null;
  }
}

export async function fetchLiveMandiPrices(
  commodity: Commodity,
  signal?: AbortSignal
): Promise<LiveMandiResponse | null> {
  try {
    const params = new URLSearchParams({ commodity });
    const res = await fetch(`${ML_BACKEND_BASE_URL}/market-prices?${params}`, {
      signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as LiveMandiResponse;
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    return null;
  }
}
