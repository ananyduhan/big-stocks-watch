"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Metrics, NewsItem, Stock } from "@/lib/stocks";

type Period = "d1" | "w1" | "m1" | "m3" | "below";
const PERIODS: { id: Period; label: string; cap: number; note: string }[] = [
  { id: "d1", label: "1 day", cap: 3, note: "Change from the previous close. Full colour at ±3%." },
  { id: "w1", label: "1 week", cap: 6, note: "Change over the last 5 trading days. Full colour at ±6%." },
  { id: "m1", label: "1 month", cap: 12, note: "Change over the last 21 trading days. Full colour at ±12%." },
  { id: "m3", label: "3 months", cap: 20, note: "Change over the last 63 trading days. Full colour at ±20%." },
  { id: "below", label: "Below high", cap: 25, note: "How far each stock sits under its highest price of the last 100 trading days. Deeper red = bigger dip." },
];

const pct = (v: number | null | undefined) => (v == null || !Number.isFinite(v) ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(1)}%`);
const usd = (v: number | null | undefined) => (v == null ? "—" : `$${v.toFixed(2)}`);
const tone = (v: number | null | undefined) => (v == null ? "" : v >= 0 ? "up" : "down");
const tint = (v: number | null, cap: number) => {
  if (v == null) return "var(--bg)";
  const k = Math.min(Math.abs(v) / cap, 1) * 72 + 6;
  return `color-mix(in srgb, var(${v >= 0 ? "--up" : "--down"}) ${k.toFixed(0)}%, var(--panel))`;
};
const fmtDay = (iso: string, withYear = false) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-AU", { day: "numeric", month: "short", ...(withYear ? { year: "numeric", weekday: "short" } : {}), timeZone: "UTC" });
const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x != null);
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};

export default function Dashboard({ stocks, problem, news, newsUpdatedAt }: { stocks: Stock[]; problem: string | null; news: NewsItem[]; newsUpdatedAt: string | null }) {
  const [period, setPeriod] = useState<Period>("m1");
  const [sel, setSel] = useState("NVDA");
  const [onlySel, setOnlySel] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem("bsw-sel");
      const p = localStorage.getItem("bsw-period") as Period | null;
      if (s && stocks.some((x) => x.symbol === s)) setSel(s);
      if (p && PERIODS.some((x) => x.id === p)) setPeriod(p);
    } catch {}
  }, [stocks]);
  useEffect(() => {
    try {
      localStorage.setItem("bsw-sel", sel);
      localStorage.setItem("bsw-period", period);
    } catch {}
  }, [sel, period]);

  const loaded = stocks.filter((s) => s.metrics);
  const techM1 = avg(loaded.filter((s) => s.group === "tech").map((s) => s.metrics!.m1));
  const defM1 = avg(loaded.filter((s) => s.group === "defensive").map((s) => s.metrics!.m1));
  const dip = loaded.slice().sort((a, b) => a.metrics!.below - b.metrics!.below)[0];
  const cur = stocks.find((s) => s.symbol === sel) ?? stocks[0];
  const P = PERIODS.find((p) => p.id === period)!;
  const lastDate = loaded[0]?.metrics?.date;

  const newsShown = useMemo(
    () =>
      news
        .filter((n) => !onlySel || n.ticker === sel)
        .slice()
        .sort((a, b) => Number(b.ticker === sel) - Number(a.ticker === sel) || (a.date < b.date ? 1 : -1)),
    [news, onlySel, sel]
  );

  return (
    <main className="wrap">
      <header>
        <h1 className="title">Big stocks watch</h1>
        {loaded.length ? (
          <p className="lede">
            Past month, AI &amp; tech stocks moved <b className={tone(techM1)}>{pct(techM1)}</b> on average and defensive stocks{" "}
            <b className={tone(defM1)}>{pct(defM1)}</b>. Deepest dip right now: <b>{dip.name}</b>, <b className="down">{pct(dip.metrics!.below)}</b> below its
            5‑month high.
          </p>
        ) : (
          <p className="lede">No prices yet today.</p>
        )}
      </header>

      {problem && (
        <p className="warnbar" role="status">
          {problem.includes("ALPHAVANTAGE_API_KEY")
            ? "Add your Alpha Vantage key as ALPHAVANTAGE_API_KEY in the Vercel project's environment variables, then redeploy."
            : `Some prices didn't load: ${problem.slice(0, 160)}`}
        </p>
      )}

      <section className="card" id="heatmap">
        <div className="row">
          <h2>Heatmap</h2>
          <div className="seg" role="group" aria-label="Period">
            {PERIODS.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === period} onClick={() => setPeriod(p.id)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
        <p className="small">{P.note}</p>
        {(["tech", "defensive"] as const).map((g) => (
          <div key={g} style={{ display: "grid", gap: 8 }}>
            <h3>{g === "tech" ? "AI & tech" : "Defensive & value"}</h3>
            <div className="tiles">
              {stocks
                .filter((s) => s.group === g)
                .map((s) =>
                  s.metrics ? (
                    <button key={s.symbol} type="button" className="tile" aria-pressed={s.symbol === sel} style={{ background: tint(s.metrics[period], P.cap) }} onClick={() => setSel(s.symbol)}>
                      <span className="t">{s.symbol}</span>
                      <span className="v">{pct(s.metrics[period])}</span>
                      <span className="n">{s.name}</span>
                    </button>
                  ) : (
                    <div key={s.symbol} className="tile off">
                      <span className="t">{s.symbol}</span>
                      <span className="n">Didn&apos;t load today</span>
                      <span className="n">{s.name}</span>
                    </div>
                  )
                )}
            </div>
          </div>
        ))}
        <p className="small">Tap a tile to see its chart and news below.</p>
      </section>

      <section className="card" id="stock">
        <div className="row">
          <h2>
            {cur.name} · {cur.symbol}
          </h2>
          <p className="small">{cur.metrics ? `Last close ${fmtDay(cur.metrics.date, true)} (US time)` : ""}</p>
        </div>
        {cur.metrics ? <Kpis m={cur.metrics} /> : <p className="small">{cur.symbol} prices didn&apos;t load today. The free Alpha Vantage key allows 25 requests a day.</p>}
        {cur.bars && <PriceChart bars={cur.bars} name={cur.name} />}
        {cur.bars && (
          <p className="legend">
            <span>
              <i />
              Daily close
            </span>
            <span>
              <i className="ma" />
              50‑day average
            </span>
          </p>
        )}
      </section>

      <section className="card" id="news">
        <div className="row">
          <h2>News that matters</h2>
          <label className="check">
            <input type="checkbox" checked={onlySel} onChange={(e) => setOnlySel(e.target.checked)} /> Only {sel}
          </label>
        </div>
        {newsShown.length ? (
          <ul className="news">
            {newsShown.map((n, i) => (
              <li key={i} className={n.ticker === sel ? "sel" : ""}>
                <div className="meta">
                  <span className="tag">{n.ticker}</span>
                  <span>{/^\d{4}-\d{2}-\d{2}$/.test(n.date) ? fmtDay(n.date) : n.date}</span>
                  <span className={`imp-${n.impact}`}>{n.impact === "high" ? "Big news" : n.impact === "medium" ? "Worth knowing" : "Minor"}</span>
                </div>
                {/^https?:\/\//.test(n.url) ? (
                  <a href={n.url} target="_blank" rel="noopener noreferrer">
                    {n.headline}
                  </a>
                ) : (
                  <strong>{n.headline}</strong>
                )}
                <p>{n.summary}</p>
                <span className="small">{n.source}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="small">{onlySel ? `No big news for ${sel} in the latest round-up.` : "No news round-up yet."}</p>
        )}
        <p className="small">
          Prices from Alpha Vantage{lastDate ? `, last close ${fmtDay(lastDate)}` : ""}. News picked and summarised by Claude each weekday morning, Sydney time
          {newsUpdatedAt ? `; last updated ${new Date(newsUpdatedAt).toLocaleString("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : ""}.
        </p>
      </section>

      <details className="card">
        <summary>How to read the numbers</summary>
        <p>
          <b>Below 5‑month high</b> is how far today&apos;s price sits under the highest price of the last 100 trading days. Bigger dips in quality companies are what your
          strategy looks for, but check the news first: a dip with a broken business behind it is a trap, not a bargain.
        </p>
        <p>
          <b>vs 50‑day average</b> compares today&apos;s price with its average close over the last 50 trading days. Well below means out of favour right now; well above
          means it has run hot.
        </p>
        <p>
          <b>Group averages</b> count each stock equally, so they show which side of your rotation is winning, not the size of the companies.
        </p>
        <p>A tool for your own research, not financial advice.</p>
      </details>
    </main>
  );
}

function Kpis({ m }: { m: Metrics }) {
  return (
    <div className="kpis">
      <div className="kpi">
        <span className="k">Price (USD)</span>
        <span className="v">{usd(m.close)}</span>
        <span className={`c ${tone(m.d1)}`}>{pct(m.d1)} today</span>
      </div>
      <div className="kpi">
        <span className="k">Below its 5‑month high</span>
        <span className="v">{pct(m.below)}</span>
        <span className="c small">High {usd(m.high)}</span>
      </div>
      <div className="kpi">
        <span className="k">vs 50‑day average</span>
        <span className={`v ${tone(m.vs50)}`}>{pct(m.vs50)}</span>
        <span className="c small">Average {usd(m.ma50)}</span>
      </div>
      <div className="kpi">
        <span className="k">3‑month change</span>
        <span className={`v ${tone(m.m3)}`}>{pct(m.m3)}</span>
        <span className="c small">about 63 trading days</span>
      </div>
    </div>
  );
}

function PriceChart({ bars, name }: { bars: { date: string; close: number }[]; name: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pts = useMemo(
    () =>
      bars.map((b, i) => {
        const s = bars.slice(Math.max(0, i - 49), i + 1);
        return { ...b, t: Date.parse(b.date + "T00:00:00Z"), ma: i >= 49 ? s.reduce((a, x) => a + x.close, 0) / s.length : null };
      }),
    [bars]
  );

  const { w: W, h: H } = size;
  const vals = pts.flatMap((p) => (p.ma == null ? [p.close] : [p.close, p.ma]));
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = (hi - lo) * 0.06 || 1;
  lo -= pad; hi += pad;
  const ticksY = niceTicks(lo, hi, 5);
  const label = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;
  const ML = Math.max(...ticksY.map((t) => label(t).length)) * 7.4 + 10;
  const M = { t: 10, r: 12, b: 26, l: ML };
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const x = (t: number) => M.l + ((t - t0) / (t1 - t0 || 1)) * (W - M.l - M.r);
  const y = (v: number) => H - M.b - ((v - lo) / (hi - lo)) * (H - M.t - M.b);
  const line = (key: "close" | "ma") =>
    pts
      .filter((p) => p[key] != null)
      .map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p[key] as number).toFixed(1)}`)
      .join("");
  const nX = W < 520 ? 3 : 6;
  const ticksX = Array.from({ length: nX }, (_, i) => pts[Math.round((i * (pts.length - 1)) / (nX - 1))]);
  const hp = hover != null ? pts[hover] : null;

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect();
    const px = e.clientX - r.left;
    const t = t0 + ((px - M.l) / (W - M.l - M.r)) * (t1 - t0);
    let best = 0;
    for (let i = 1; i < pts.length; i++) if (Math.abs(pts[i].t - t) < Math.abs(pts[best].t - t)) best = i;
    setHover(best);
  };

  return (
    <div className="chart" ref={ref}>
      {W > 0 && (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name} daily closing price over the last ${pts.length} trading days, with its 50-day average`}>
          {ticksY.map((v) => (
            <g key={v}>
              <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke="var(--grid)" />
              <text x={M.l - 8} y={y(v) + 4} textAnchor="end">
                {label(v)}
              </text>
            </g>
          ))}
          {ticksX.map((p, i) => (
            <text key={p.date} x={x(p.t)} y={H - 6} textAnchor={i === 0 ? "start" : i === ticksX.length - 1 ? "end" : "middle"}>
              {fmtDay(p.date)}
            </text>
          ))}
          <path d={line("ma")} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 3" />
          <path d={line("close")} fill="none" stroke="var(--ink)" strokeWidth={2} />
          {hp && <circle cx={x(hp.t)} cy={y(hp.close)} r={4} fill="var(--ink)" />}
          <rect x={M.l} y={M.t} width={Math.max(0, W - M.l - M.r)} height={Math.max(0, H - M.t - M.b)} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
      )}
      {hp && (
        <div className="tip" style={{ left: Math.min(Math.max(x(hp.t) - 80, 0), W - 170), top: Math.max(y(hp.close) - 44, 0) }}>
          {fmtDay(hp.date)} · ${hp.close.toFixed(2)}
          {hp.ma != null ? ` · avg $${hp.ma.toFixed(2)}` : ""}
        </div>
      )}
    </div>
  );
}

function niceTicks(lo: number, hi: number, n: number) {
  const raw = (hi - lo) / n;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}
