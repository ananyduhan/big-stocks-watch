import { get } from "@vercel/edge-config";
import type { NewsItem } from "./stocks";

// The morning scheduled task writes the latest round-up to Edge Config under "news".
export async function getNews(): Promise<{ items: NewsItem[]; updatedAt: string | null }> {
  if (!process.env.EDGE_CONFIG) return { items: [], updatedAt: null };
  try {
    const [items, updatedAt] = await Promise.all([get<NewsItem[]>("news"), get<string>("newsUpdatedAt")]);
    return { items: Array.isArray(items) ? items : [], updatedAt: updatedAt ?? null };
  } catch {
    return { items: [], updatedAt: null };
  }
}
