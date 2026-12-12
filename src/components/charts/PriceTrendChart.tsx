import React from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PriceSeriesPoint } from '../../types/market';
import { formatINR } from '../../utils/formatters';

interface PriceTrendChartProps {
  data: PriceSeriesPoint[];
  height?: number;
}

export const PriceTrendChart: React.FC<PriceTrendChartProps> = ({
  data,
  height = 260,
}) => {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 12, right: 14, left: 4, bottom: 4 }}
        >
          <defs>
            <linearGradient id="histFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#63B77A" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#63B77A" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="forecastFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F4A340" stopOpacity={0.26} />
              <stop offset="95%" stopColor="#FFE2AD" stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(29,48,37,0.08)"
          />
          <XAxis
            dataKey="dateLabel"
            tick={{ fontSize: 11, fill: '#829187' }}
            tickLine={false}
            axisLine={{ stroke: 'rgba(29,48,37,0.12)' }}
            minTickGap={16}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#829187' }}
            tickLine={false}
            axisLine={false}
            width={62}
            domain={['dataMin - 120', 'dataMax + 120']}
            tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '1px solid rgba(29,48,37,0.1)',
              boxShadow: '0 8px 20px rgba(23,77,53,0.08)',
              fontSize: '12px',
            }}
            formatter={(value: unknown, name: string) => {
              if (typeof value !== 'number') return ['—', name];
              return [
                `${formatINR(value)} / q`,
                name === 'historicalPrice'
                  ? 'Sample History'
                  : 'Illustrative Forecast',
              ];
            }}
            labelFormatter={(label) =>
              label === 'Jun 13' ? `${label} (Last Sample Date)` : String(label)
            }
          />
          <ReferenceLine
            x="Jun 13"
            stroke="#829187"
            strokeDasharray="4 4"
            label={{
              value: 'Jun 13',
              position: 'top',
              fill: '#829187',
              fontSize: 10,
            }}
          />
          <Area
            type="monotone"
            dataKey="historicalPrice"
            name="historicalPrice"
            stroke="#247A4B"
            strokeWidth={2.5}
            fill="url(#histFill)"
            connectNulls={false}
            dot={{ r: 2.5, fill: '#247A4B', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#174D35' }}
          />
          <Area
            type="monotone"
            dataKey="forecastPrice"
            name="forecastPrice"
            stroke="#F4A340"
            strokeWidth={2.5}
            strokeDasharray="6 4"
            fill="url(#forecastFill)"
            connectNulls={false}
            dot={{ r: 2.5, fill: '#F4A340', strokeWidth: 0 }}
            activeDot={{ r: 5, fill: '#B87520' }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
