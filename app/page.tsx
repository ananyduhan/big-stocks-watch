import Dashboard from "./Dashboard";
import { getAllStocks } from "@/lib/prices";
import { getNews } from "@/lib/news";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function Page() {
  const [{ stocks, problem }, news] = await Promise.all([getAllStocks(), getNews()]);
  return <Dashboard stocks={stocks} problem={problem} news={news.items} newsUpdatedAt={news.updatedAt} />;
}
