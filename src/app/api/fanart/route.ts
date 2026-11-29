import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { apiLimiter } from "@/lib/rate-limiter";
import { dedupedFetch, invalidateCached } from "@/lib/wiki-cache";
import { Prisma } from "@prisma/client";
export const dynamic = "force-dynamic";

// The Supabase pooler is remote (ap-northeast-1), so an uncached gallery read
// costs hundreds of ms to seconds. The gallery is read far more often than it
// is written, so page reads are cached briefly and POSTs invalidate them.
const FEED_TTL_MS = 30_000;

export async function GET(req: NextRequest) {
  const rateLimited = await apiLimiter.middleware(req);
  if (rateLimited) return rateLimited;

  const { searchParams } = new URL(req.url);
  const sort = searchParams.get("sort") || "recent";
  const artType = searchParams.get("artType");
  const anime = searchParams.get("anime");
  const user = searchParams.get("user");
  const page = parseInt(searchParams.get("page") || "1");
  const perPage = parseInt(searchParams.get("perPage") || "30");

  const where: Prisma.FanArtWhereInput = {};
  if (artType) where.artType = artType;
  if (anime) where.animeTitle = { contains: anime };
  if (user) where.userId = user;

  const orderBy = sort === "popular" ? { likes: "desc" as const } : { createdAt: "desc" as const };

  const { items, total } = await dedupedFetch(
    `fanart:${sort}:${artType ?? ""}:${anime ?? ""}:${user ?? ""}:${page}:${perPage}`,
    async () => {
      const [rows, count] = await Promise.all([
        prisma.fanArt.findMany({
          where,
          orderBy,
          skip: (page - 1) * perPage,
          take: perPage,
          include: {
            user: { select: { id: true, username: true, avatar: true } },
          },
        }),
        prisma.fanArt.count({ where }),
      ]);
      return { items: rows, total: count };
    },
    FEED_TTL_MS,
  );

  return NextResponse.json(
    { items, total, page, hasNextPage: page * perPage < total },
    { headers: { "Cache-Control": "public, s-maxage=604800, stale-while-revalidate=2592000" } }
  );
}

export async function POST(req: NextRequest) {
  const rateLimited = await apiLimiter.middleware(req);
  if (rateLimited) return rateLimited;

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { title, description, animeTitle, animeId, character, imageUrl, artType, tags } = await req.json();
  if (!title || !imageUrl) {
    return NextResponse.json({ error: "Missing required fields (title, imageUrl)" }, { status: 400 });
  }

  const fanArt = await prisma.fanArt.create({
    data: {
      userId: session.user.id,
      title,
      description,
      animeTitle: animeTitle || null,
      animeId: animeId ? parseInt(animeId) : null,
      character: character || null,
      imageUrl,
      artType: artType || "digital",
      tags: tags || "",
    },
    include: {
      user: { select: { id: true, username: true, avatar: true } },
    },
  });

  invalidateCached("fanart:");

  return NextResponse.json({ fanArt });
}
