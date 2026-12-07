export type Group = "tech" | "defensive";

export const WATCHLIST: { symbol: string; name: string; group: Group }[] = [
  { symbol: "AAPL", name: "Apple", group: "tech" },
  { symbol: "MSFT", name: "Microsoft", group: "tech" },
  { symbol: "NVDA", name: "Nvidia", group: "tech" },
  { symbol: "AMZN", name: "Amazon", group: "tech" },
  { symbol: "GOOGL", name: "Alphabet", group: "tech" },
  { symbol: "META", name: "Meta", group: "tech" },
  { symbol: "TSLA", name: "Tesla", group: "tech" },
  { symbol: "JPM", name: "JPMorgan", group: "defensive" },
  { symbol: "WMT", name: "Walmart", group: "defensive" },
  { symbol: "MCD", name: "McDonald's", group: "defensive" },
  { symbol: "KO", name: "Coca-Cola", group: "defensive" },
  { symbol: "JNJ", name: "Johnson & Johnson", group: "defensive" },
];

export type Bar = { date: string; close: number; high: number };

export type Metrics = {
  close: number;
  date: string;
  d1: number | null;
  w1: number | null;
  m1: number | null;
  m3: number | null;
  high: number;
  below: number;
  ma50: number;
  vs50: number;
};

export type Stock = {
  symbol: string;
  name: string;
  group: Group;
  bars: Bar[] | null; // oldest first; null when it didn't load
  metrics: Metrics | null;
};

export type NewsItem = {
  date: string;
  ticker: string;
  impact: "high" | "medium" | "low";
  headline: string;
  summary: string;
  source: string;
  url: string;
};

const r1 = (x: number) => Math.round(x * 10) / 10;
const r2 = (x: number) => Math.round(x * 100) / 100;

export function computeMetrics(bars: Bar[]): Metrics | null {
  const n = bars.length;
  if (n < 2) return null;
  const last = bars[n - 1];
  const chg = (k: number) => (n > k ? r1((last.close / bars[n - 1 - k].close - 1) * 100) : null);
  const high = Math.max(...bars.map((b) => b.high));
  const tail = bars.slice(-50);
  const ma50 = tail.reduce((s, b) => s + b.close, 0) / tail.length;
  return {
    close: r2(last.close),
    date: last.date,
    d1: chg(1),
    w1: chg(5),
    m1: chg(21),
    m3: chg(63),
    high: r2(high),
    below: r1((last.close / high - 1) * 100),
    ma50: r2(ma50),
    vs50: r1((last.close / ma50 - 1) * 100),
  };
}
