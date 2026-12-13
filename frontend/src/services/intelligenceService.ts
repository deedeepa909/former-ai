import axios from 'axios';

export interface WeatherImpactResponse {
  is_synthetic_weather: boolean;
  label: string;
  disclaimer: string;
  seed: number;
  commodity: string;
  market: string;
  scenario: string;
  scenario_label: string;
  season: string;
  reference_date: string;
  weather_indicators: {
    rainfall_mm: number;
    temperature_c: number;
    humidity_pct: number;
  };
  baseline_price_inr_per_q: number;
  projected_price_inr_per_q: number;
  expected_price_delta_pct: number;
  price_direction: 'upward' | 'downward' | 'stable';
  baseline_arrivals_q: number;
  projected_arrivals_q: number;
  supply_impact_pct: number;
  historical_correlations: {
    rainfall_vs_arrivals_corr: number;
    rainfall_vs_price_corr: number;
    observations: number;
  };
  explanation: string;
}

export interface MultiModelForecastResponse {
  commodity: string;
  market: string;
  latest_observed_date: string;
  latest_observed_price: number;
  horizon_days: number;
  selected_model: string;
  expected_price: number;
  price_range: { min: number; max: number };
  trend: 'upward' | 'downward' | 'stable';
  trend_pct: number;
  evaluation_period: string;
  historical_cutoff: string;
  historical_model_notice: string;
  recent_history: { date: string; price: number }[];
  forecast: {
    date: string;
    predicted_price: number;
    lower_80: number;
    upper_80: number;
  }[];
  model_comparison: {
    model: string;
    validation_mae: number;
    validation_rmse: number;
    test_mae: number;
    test_rmse: number;
    selected: boolean;
  }[];
}

export interface RedistributionOption {
  destination: string;
  distance_km: number;
  expected_price_inr_per_q: number;
  transport_cost_per_q: number;
  handling_spoilage_per_q: number;
  net_proceeds_per_q: number;
  destination_demand_q: number;
  is_local: boolean;
  allocated_quantity_q?: number;
  feasible_quantity_q?: number;
  transportation_cost_inr: number;
  handling_spoilage_inr: number;
  expected_selling_value_inr: number;
  estimated_net_proceeds_inr: number;
}

export interface RedistributionOptimizeResponse {
  commodity: string;
  source_market: string;
  source_mandi_surplus_q: number;
  available_quantity_q: number;
  transport_budget_inr: number;
  remaining_budget_inr: number;
  total_allocated_q: number;
  total_transportation_cost_inr: number;
  total_estimated_net_proceeds_inr: number;
  optimization_method: string;
  is_feasible: boolean;
  recommended: RedistributionOption;
  alternative: RedistributionOption;
  allocations: RedistributionOption[];
  all_options: RedistributionOption[];
  reason: string;
  disclaimer: string;
}

export async function fetchWeatherImpact(
  commodity: string,
  market: string,
  scenario: string,
  signal?: AbortSignal
): Promise<WeatherImpactResponse> {
  const { data } = await axios.get<WeatherImpactResponse>('/api/weather/impact', {
    params: { commodity, market, scenario },
    timeout: 15000,
    signal,
  });
  return data;
}

export async function fetchMultiModelForecast(
  commodity: string,
  market: string,
  horizon = 7,
  signal?: AbortSignal
): Promise<MultiModelForecastResponse> {
  const { data } = await axios.get<MultiModelForecastResponse>('/api/forecast/multimodel', {
    params: { commodity, market, horizon },
    timeout: 20000,
    signal,
  });
  return data;
}

export async function optimizeRedistribution(
  payload: {
    commodity: string;
    source_market: string;
    available_quantity_q: number;
    transport_budget_inr: number;
  },
  signal?: AbortSignal
): Promise<RedistributionOptimizeResponse> {
  const { data } = await axios.post<RedistributionOptimizeResponse>(
    '/api/redistribution/optimize',
    payload,
    { timeout: 20000, signal }
  );
  return data;
}
