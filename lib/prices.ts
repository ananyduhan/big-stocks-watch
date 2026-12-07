import { unstable_cache } from "next/cache";
import { WATCHLIST, computeMetrics, type Bar, type Stock } from "./stocks";

// Alpha Vantage's free key allows 25 requests a day and 1 request a second.
// Each stock's prices are cached (tag "prices") until the daily cron refreshes them,
// so visitors never spend the quota.

class AVError extends Error {
  constructor(message: string, public burst: boolean) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchDaily(symbol: string): Promise<{ bars: Bar[]; fetchedAt: number }> {
  const key = process.env.ALPHAVANTAGE_API_KEY;
  if (!key) throw new AVError("ALPHAVANTAGE_API_KEY is not set", false);
  const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(
    symbol
  )}&outputsize=compact&datatype=csv&apikey=${key}`;
  const res = await fetch(url, { cache: "no-store" });
  const text = await res.text();
  if (!res.ok) throw new AVError(`Alpha Vantage HTTP ${res.status}`, false);
  if (text.trim().startsWith("{")) {
    let msg = "Unexpected answer from Alpha Vantage";
    try {
      const j = JSON.parse(text);
      msg = String(j.Note || j.Information || j["Error Message"] || msg);
    } catch {}
    throw new AVError(msg, /per second/i.test(msg));
  }
  const lines = text.trim().split(/\r?\n/).slice(1);
  const bars: Bar[] = [];
  for (const l of lines) {
    const c = l.split(",");
    const close = Number(c[4]);
    if (c[0] && Number.isFinite(close)) bars.push({ date: c[0], close, high: Number(c[2]) });
  }
  if (!bars.length) throw new AVError("Alpha Vantage sent no prices", false);
  bars.sort((a, b) => (a.date < b.date ? -1 : 1));
  return { bars, fetchedAt: Date.now() };
}

// Errors are thrown, so they are never cached.
const cachedDaily = (symbol: string) =>
  unstable_cache(() => fetchDaily(symbol), ["daily-v1", symbol], { tags: ["prices"] })();

export async function getAllStocks(): Promise<{ stocks: Stock[]; problem: string | null }> {
  const stocks: Stock[] = [];
  let problem: string | null = null;
  let stop = false;
  for (const w of WATCHLIST) {
    let bars: Bar[] | null = null;
    if (!stop) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const r = await cachedDaily(w.symbol);
          bars = r.bars;
          // Only pause when we actually just called Alpha Vantage.
          if (Date.now() - r.fetchedAt < 5000) await sleep(1200);
          break;
        } catch (e) {
          const err = e as AVError;
          if (err.burst && attempt < 2) {
            await sleep(1500 * (attempt + 1));
            continue;
          }
          problem = err.message;
          if (!err.burst) stop = true; // daily limit or missing key: don't waste more calls
          break;
        }
      }
    }
    stocks.push({ ...w, bars, metrics: bars ? computeMetrics(bars) : null });
  }
  return { stocks, problem };
}
