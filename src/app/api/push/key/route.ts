import { withPublicCache } from "@/lib/api-cache";
import { getVapidPublicKey } from "@/lib/push";
import { NextResponse } from "next/server";

export async function GET() {
  const key = getVapidPublicKey();
  if (!key) return NextResponse.json({ error: "Push not configured" }, { status: 503 });
  return withPublicCache(NextResponse.json({ key }));
}
