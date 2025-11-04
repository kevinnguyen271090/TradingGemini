import React, { useState, useEffect, useMemo } from 'react';
import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { CandlestickDataPoint, Timeframe, TIMEZONE_OPTIONS } from '../types';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface PriceChartProps {
  predictions: Partial<Record<Timeframe, CandlestickDataPoint[]>>;
  selectedTimeframe: Timeframe;
  onTimeframeChange: (timeframe: Timeframe) => void;
}

const SMA_PERIOD = 7;

// A custom shape for the candlestick body
const Candlestick = (props: any) => {
    const { x, y, width, height, payload } = props;
    const { open, close } = payload;
    const isBullish = close >= open;
    const fill = isBullish ? '#10B981' : '#EF4444';
    return <rect x={x} y={y} width={width} height={height} fill={fill} />;
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
            <div className="p-3 bg-gray-800 border border-gray-600 rounded-lg shadow-lg text-sm">
                <p className="font-bold text-gray-200 mb-2">{label}</p>
                <p className="text-gray-400">Open: <span className="font-medium text-white">${data.open.toLocaleString()}</span></p>
                <p className="text-gray-400">High: <span className="font-medium text-white">${data.high.toLocaleString()}</span></p>
                <p className="text-gray-400">Low: <span className="font-medium text-white">${data.low.toLocaleString()}</span></p>
                <p className="text-gray-400">Close: <span className="font-medium text-white">${data.close.toLocaleString()}</span></p>
                {data.sma && (
                     <p className="text-yellow-400">SMA({SMA_PERIOD}): <span className="font-medium text-yellow-300">${data.sma.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span></p>
                )}
            </div>
        );
    }
    return null;
};


const PriceChart: React.FC<PriceChartProps> = ({ predictions, selectedTimeframe, onTimeframeChange }) => {
  const [showSMA, setShowSMA] = useState(true);

  const availableTimeframes = TIMEZONE_OPTIONS.filter(option => 
    predictions[option.key] && predictions[option.key]!.length > 0
  );

  const rawChartData = predictions[selectedTimeframe] || [];

  const chartData = useMemo(() => {
    if (!rawChartData || rawChartData.length === 0) return [];

    return rawChartData.map((d, i, arr) => {
      const sma = i >= SMA_PERIOD - 1
        ? arr.slice(i - SMA_PERIOD + 1, i + 1).reduce((acc, curr) => acc + curr.close, 0) / SMA_PERIOD
        : undefined;
      
      return {
        ...d,
        // For Recharts Bar component, it needs a range for the body.
        body: [d.open, d.close],
        // For the wick, we can use an invisible bar with an error bar, but a simpler
        // approach is to render two bars. A thin one for the wick, and a thick one for the body.
        wick: [d.low, d.high],
        sma,
      };
    });
  }, [rawChartData]);

  if (availableTimeframes.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-800/50 rounded-lg">
        <p className="text-gray-400">Not enough data to display chart.</p>
      </div>
    );
  }

  const yDomain = [
    Math.min(...chartData.map(d => d.low)) * 0.98,
    Math.max(...chartData.map(d => d.high)) * 1.02
  ];

  return (
    <div className="h-96 md:h-[500px] w-full flex flex-col">
      <div className="flex justify-center items-center mb-4 flex-wrap gap-1">
        {availableTimeframes.map((timeframe) => (
          <button
            key={timeframe.key}
            onClick={() => onTimeframeChange(timeframe.key)}
            className={`px-3 py-2 text-xs md:text-sm font-medium transition rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 ${
              selectedTimeframe === timeframe.key
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {timeframe.name}
          </button>
        ))}
         <button
            onClick={() => setShowSMA(!showSMA)}
            className={`ml-4 px-3 py-2 text-xs md:text-sm font-medium transition rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 ${
              showSMA
                ? 'bg-yellow-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            SMA ({SMA_PERIOD})
          </button>
      </div>
      <div className="flex-grow">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{
              top: 5,
              right: 30,
              left: 20,
              bottom: 20,
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
            <XAxis dataKey="date" stroke="#A0AEC0" angle={-20} textAnchor="end" height={60} tick={{ fontSize: 12 }} />
            <YAxis
              stroke="#A0AEC0"
              orientation="right"
              domain={yDomain}
              tickFormatter={(value) => `$${Number(value).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`}
              tick={{ fontSize: 12 }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            
            {/* Wick Bar */}
            <Bar dataKey="wick" fill="#A0AEC0" barSize={1} legendType="none" />

            {/* Body Bar */}
            <Bar dataKey="body" shape={<Candlestick />} legendType="none" />
            
            {showSMA && (
              <Line
                type="monotone"
                dataKey="sma"
                name={`SMA(${SMA_PERIOD})`}
                stroke="#FFC658"
                strokeWidth={2}
                dot={false}
              />
            )}

          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default PriceChart;