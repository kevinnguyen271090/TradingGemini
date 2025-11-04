export enum RiskAppetite {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
}

export type Timeframe = '15m' | '1h' | '4h' | '1d' | '1w';

export const TIMEZONE_OPTIONS: { name: string; key: Timeframe }[] = [
    { name: '15 Minute', key: '15m' },
    { name: '1 Hour', key: '1h' },
    { name: '4 Hour', key: '4h' },
    { name: '1 Day', key: '1d' },
    { name: '1 Week', key: '1w' },
];

export interface AnalysisResult {
  summary: string;
  newsAndSentiment: string;
  predictions: Partial<Record<Timeframe, CandlestickDataPoint[]>>;
  strategy: string;
  sources: Source[];
}

export interface CandlestickDataPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Source {
  uri: string;
  title: string;
}