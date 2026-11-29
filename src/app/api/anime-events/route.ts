import { NextResponse } from "next/server";
import {
  getAnimeEvents,
  getEventTypes,
  getCountries,
  type AnimeEvent,
} from "@/lib/anime-events";
export const dynamic = "force-dynamic";


export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") as AnimeEvent["type"] | "all" | undefined;
    const status = searchParams.get("status") as AnimeEvent["status"] | "all" | undefined;
    const country = searchParams.get("country") || undefined;
    const year = searchParams.get("year") ? Number(searchParams.get("year")) : undefined;
    const search = searchParams.get("search") || undefined;

    const events = await getAnimeEvents({ type, status, country, year, search });
    const types = await getEventTypes();
    const countries = await getCountries();

    return NextResponse.json({ events, types, countries }, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000" } });
  } catch (error) {
    console.error("Failed to fetch anime events:", error);
    return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 });
  }
}
