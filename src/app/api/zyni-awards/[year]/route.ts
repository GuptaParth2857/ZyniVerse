import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getAwardsForYear, createAwardCycle } from "@/lib/zyni-awards";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ year: string }> }
) {
  const { year: yearStr } = await params;
  const year = Number(yearStr);
  if (!year) return NextResponse.json({ error: "Invalid year" }, { status: 400 });

  const awards = await getAwardsForYear(year);
  return NextResponse.json({ year, awards }, { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000" } });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ year: string }> }
) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { year: yearStr } = await params;
  const year = Number(yearStr);
  if (!year) return NextResponse.json({ error: "Invalid year" }, { status: 400 });

  const { action } = await req.json();

  if (action === "init") {
    await createAwardCycle(year);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
