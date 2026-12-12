import { Commodity, Market, NavPageId } from '../types/market';

export const MARKETS: readonly Market[] = ['Davanagere', 'Bengaluru', 'Mysuru'];
export const COMMODITIES: readonly Commodity[] = ['Tomato', 'Onion'];

export const DEFAULT_COMMODITY: Commodity = 'Tomato';
export const DEFAULT_MARKET: Market = 'Davanagere';

export const DEMO_BANNER_TEXT = 'DEMO DATA – Not Live Government Market Data';
export const DEMO_RECORDS_COUNT = 2450;

export const SAMPLE_MAE_RS_PER_Q = 48;
export const SAMPLE_RMSE_RS_PER_Q = 63;

export const MODAL_PRICES: Record<Commodity, Record<Market, number>> = {
  Tomato: {
    Davanagere: 2450,
    Bengaluru: 2780,
    Mysuru: 2610,
  },
  Onion: {
    Davanagere: 1900,
    Bengaluru: 2050,
    Mysuru: 2120,
  },
};

export const EXPECTED_ARRIVALS_Q: Record<Commodity, Record<Market, number>> = {
  Tomato: {
    Davanagere: 1200,
    Bengaluru: 860,
    Mysuru: 1000,
  },
  Onion: {
    Davanagere: 1250,
    Bengaluru: 910,
    Mysuru: 1050,
  },
};

export const BASE_DEMAND_Q = 1000;
export const OPENING_STOCK_Q = 100;
export const TARGET_CLOSING_STOCK_Q = 100;

/** June 1–13 historical offsets relative to the selected modal price */
export const HISTORICAL_OFFSETS: readonly number[] = [
  -420, -350, -375, -235, -290, -200, -180, -240, -90, -65, -165, -85, 0,
];

/** June 14–20 illustrative forecast offsets relative to the selected modal price */
export const FORECAST_OFFSETS: readonly number[] = [
  45, 28, 90, 65, 105, 155, 130,
];

/** Symmetric fictional road distances in km indexed by MARKETS order */
export const DISTANCE_MATRIX_KM: readonly (readonly number[])[] = [
  [0, 265, 310],
  [265, 0, 145],
  [310, 145, 0],
];

export const NAV_ITEMS: readonly {
  id: NavPageId;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview' },
  { id: 'data-management', label: 'Data Management', shortLabel: 'Data' },
  { id: 'price-forecasting', label: 'Price Forecasting', shortLabel: 'Forecast' },
  { id: 'supply-demand', label: 'Supply-Demand Intelligence', shortLabel: 'Supply' },
  { id: 'market-recommendation', label: 'Market Recommendation', shortLabel: 'Markets' },
  { id: 'what-if', label: 'What-If Simulation', shortLabel: 'What-If' },
];

export const DEFAULT_RECOMMENDATION_QUANTITY_Q = 10;
export const DEFAULT_TRANSPORT_RATE_RS_PER_TONNE_KM = 4;
