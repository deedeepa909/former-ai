import { Commodity, HorizonDays, Market } from '@/types/market';
import { apiClient, extractApiError } from './apiClient';
import { BackendMlMarket, normalizeToBackendMarket } from './marketService';

export type MlModelName = 'ARIMA' | 'RandomForest' | 'MA7' | 'Naive';

export const ML_MODELS: readonly MlModelName[] = [
  'ARIMA',
  'RandomForest',
  'MA7',
  'Naive',
];

export interface MlPredictResponse {
  commodity: Commodity;
  market: BackendMlMarket;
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

export interface HistoricalObservation {
  date: string;
  modal_price: number;
  arrival_quantity_q: number | null;
}

export interface HistoricalResponse {
  commodity: Commodity;
  market: BackendMlMarket;
  unit: string;
  dataset_total_records: number;
  pair_total_records: number;
  as_of: string;
  records: HistoricalObservation[];
}

export type PredictOutcome =
  | { ok: true; data: MlPredictResponse }
  | {
      ok: false;
      reason: 'unsupported_market' | 'offline' | 'http' | 'canceled';
      message: string;
    };

export async function fetchPrediction(
  commodity: Commodity,
  market: Market | string,
  days: HorizonDays,
  model: MlModelName,
  signal?: AbortSignal
): Promise<PredictOutcome> {
  const backendMarket = normalizeToBackendMarket(market);
  if (!backendMarket) {
    return {
      ok: false,
      reason: 'unsupported_market',
      message: 'Forecast unavailable for this market.',
    };
  }

  try {
    const { data } = await apiClient.get<MlPredictResponse>('/predict', {
      params: { commodity, market: backendMarket, days, model },
      signal,
    });
    return { ok: true, data };
  } catch (err) {
    const info = extractApiError(err);
    if (info.kind === 'canceled') {
      return { ok: false, reason: 'canceled', message: info.message };
    }
    return {
      ok: false,
      reason: info.kind === 'http' ? 'http' : 'offline',
      message: info.message,
    };
  }
}

export async function fetchMetrics(
  signal?: AbortSignal
): Promise<MlMetricRecord[] | null> {
  try {
    const { data } = await apiClient.get<MlMetricRecord[]>('/metrics', {
      signal,
    });
    return data;
  } catch {
    return null;
  }
}

export async function fetchHistorical(
  commodity: Commodity,
  market: Market | string,
  days = 14,
  signal?: AbortSignal
): Promise<HistoricalResponse | null> {
  const backendMarket = normalizeToBackendMarket(market);
  if (!backendMarket) return null;
  try {
    const { data } = await apiClient.get<HistoricalResponse>('/historical', {
      params: { commodity, market: backendMarket, days },
      signal,
    });
    return data;
  } catch {
    return null;
  }
}
