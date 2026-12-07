import { revalidateTag } from "next/cache";
import { getAllStocks } from "@/lib/prices";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Called by the Vercel cron (see vercel.json) each weekday after the US close.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const fromCron = (req.headers.get("user-agent") || "").includes("vercel-cron");
  if (secret ? auth !== `Bearer ${secret}` : !fromCron) {
    return new Response("Not allowed", { status: 401 });
  }
  revalidateTag("prices", { expire: 0 });
  const { stocks, problem } = await getAllStocks();
  return Response.json({
    loaded: stocks.filter((s) => s.bars).map((s) => s.symbol),
    missing: stocks.filter((s) => !s.bars).map((s) => s.symbol),
    problem,
  });
}
