import { getSeasonal } from "@/lib/anilist";
import { anilistLimiter } from "@/lib/rate-limiter";
import { anilistRoute } from "@/lib/anilist-route";
export const dynamic = "force-dynamic";

export const GET = anilistRoute(async (req) => {
  const rateCheck = await anilistLimiter.middleware(req);
  if (rateCheck) return rateCheck;
  const url = new URL(req.url);
  const year = url.searchParams.get("year") ? Number(url.searchParams.get("year")) : undefined;
  const season = url.searchParams.get("season") || undefined;
  const perPage = Math.min(Number(url.searchParams.get("perPage")) || 50, 100);
  const data = await getSeasonal(year, season, perPage);
  return Response.json(data, {
    headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000" },
  });
});
