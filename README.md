# Big Stocks Watch

A personal dashboard for 12 big US stocks, split into **AI & tech** and **defensive & value**. It's built for a "buy quality when it dips, rotate out when it runs hot" strategy.

- **Heatmap:** 1 day / 1 week / 1 month / 3 months / distance below the 5‑month high
- **Stock view:** price, drop from high, gap to the 50‑day average, 3‑month change, 100‑day chart
- **News that matters:** a daily round‑up written by a Claude scheduled task into Vercel Edge Config

## How data flows

- **Prices:** [Alpha Vantage](https://www.alphavantage.co/) free tier (25 requests/day, 1/second). Each stock is fetched once and cached with Next.js `unstable_cache` (tag `prices`). A Vercel cron (`/api/refresh`, weekdays 21:30 UTC ≈ 8:30am Sydney) refreshes the cache, so visitors never spend the quota.
- **News:** Edge Config keys `news` (array) and `newsUpdatedAt`.

## Environment variables

| Name | What |
| --- | --- |
| `ALPHAVANTAGE_API_KEY` | Your Alpha Vantage key |
| `EDGE_CONFIG` | Edge Config connection string (news) |
| `CRON_SECRET` | Optional. If set, `/api/refresh` requires `Authorization: Bearer <secret>` |

## Run locally

```bash
npm install
ALPHAVANTAGE_API_KEY=... npm run dev
```

Not financial advice.
