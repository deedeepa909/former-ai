import { Commodity } from '@/types/market';
import { apiClient, extractApiError } from './apiClient';
import { BackendMlMarket } from './marketService';
import { MlModelName } from './predictionService';

export interface ScenarioMarketInput {
  arrivals: number;
  demand: number;
  free_storage: number;
  transport: number;
  arrival_change_pct: number;
  demand_change_pct: number;
}

export interface ScenarioRequest {
  commodity: Commodity;
  day: number;
  quantity: number;
  model: MlModelName;
  inputs: Record<BackendMlMarket, ScenarioMarketInput>;
}

export interface ScenarioMarketResult {
  market: BackendMlMarket;
  date: string;
  price: number;
  excess_q: number;
  shortage_q: number;
  status: 'excess' | 'shortage' | 'within capacity';
  net_revenue: number;
}

export interface ScenarioResponse {
  historical: boolean;
  assumptions: string;
  baseline: ScenarioMarketResult[];
  scenario: ScenarioMarketResult[];
}

export type ScenarioOutcome =
  | { ok: true; data: ScenarioResponse }
  | { ok: false; reason: 'canceled' | 'http' | 'offline'; message: string };

export async function postScenario(
  payload: ScenarioRequest,
  signal?: AbortSignal
): Promise<ScenarioOutcome> {
  try {
    const { data } = await apiClient.post<ScenarioResponse>(
      '/scenario',
      payload,
      { signal }
    );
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
