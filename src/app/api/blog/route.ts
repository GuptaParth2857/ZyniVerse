import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { dedupedFetch } from "@/lib/wiki-cache";
import { hasValidAnimeTag, getAnimeTagError } from "@/lib/blog-tags";
import { submitToIndexNow } from "@/lib/indexnow";
import { searchAll, getTrending } from "@/lib/anilist";
import { extractAnimeFromTitle, fetchAnimeFromWikipedia, fetchWikipediaAnimeArticles, searchAndFetchWikipediaArticles } from "@/lib/wikipedia";
export const dynamic = "force-dynamic";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100) || "post";
}

interface ExternalPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  tags: string;
  publishedAt: string | null;
  user: { username: string; avatar: string | null };
  viewCount: number;
  likeCount: number;
  commentCount: number;
  isExternal: boolean;
  url: string;
}

interface DevToArticle {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  cover_image: string | null;
  social_image: string | null;
  tag_list: string[];
  published_at: string;
  user?: { username?: string; profile_image?: string | null };
  page_views_count?: number;
  positive_reactions_count?: number;
  comments_count?: number;
  url: string;
}

const USER_AGENT = "ZyniVerse/1.0";
const MAX_LIMIT = 50;

async function enrichPostsWithAnimePosters(posts: ExternalPost[]): Promise<ExternalPost[]> {
  return Promise.all(
    posts.map((post) => {
      if (post.coverImage) return Promise.resolve(post);
      return dedupedFetch(
        `blog:poster:${post.id}`,
        () => enrichSinglePostWithPoster(post),
        30 * 60 * 1000
      ).catch(() => post);
    })
  );
}

async function enrichSinglePostWithPoster(post: ExternalPost): Promise<ExternalPost> {
  const animeName = extractAnimeFromTitle(post.title);
  if (animeName) {
    try {
      const data = await searchAll({ search: animeName, page: 1, perPage: 3 });
      const all = [...(data.anime || []), ...(data.manga || [])];
      const best = all.find((m) => m.coverImage?.large) || all[0];
      const url = best?.coverImage?.large || null;
      if (url) return { ...post, coverImage: url };
    } catch {
      // fall through to wikipedia
    }

    try {
      const wiki = await fetchAnimeFromWikipedia(animeName);
      const url = wiki?.bannerUrl || wiki?.imageUrl || null;
      if (url) return { ...post, coverImage: url };
    } catch {
      // ignore
    }
  }

  const generic = await genericPosterFor(post);
  if (generic) return { ...post, coverImage: generic };

  return post;
}

async function genericPosterFor(post: ExternalPost): Promise<string | null> {
  try {
    const trending = await getTrending(24);
    const list = trending.filter((m) => m.coverImage?.large);
    if (list.length === 0) return null;
    let hash = 0;
    for (let i = 0; i < post.id.length; i++) hash = ((hash << 5) - hash + post.id.charCodeAt(i)) | 0;
    return list[Math.abs(hash) % list.length].coverImage.large || null;
  } catch {
    return null;
  }
}

async function fetchDevToPosts(tag: string): Promise<ExternalPost[]> {
  const res = await fetch(
    `https://dev.to/api/articles?tag=${encodeURIComponent(tag)}&per_page=20`,
    { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(6000) }
  );
  if (!res.ok) return [];
  const data = await res.json();
  return data.map((a: DevToArticle) => ({
    id: `devto-${a.id}`,
    title: a.title,
    slug: a.slug + "-devto-" + a.id,
    excerpt: a.description || null,
    content: a.description || "",
    coverImage: a.cover_image || a.social_image || null,
    tags: (a.tag_list || []).slice(0, 5).join(","),
    publishedAt: a.published_at || new Date().toISOString(),
    user: { username: a.user?.username || "dev.to", avatar: a.user?.profile_image || null },
    viewCount: a.page_views_count || 0,
    likeCount: a.positive_reactions_count || 0,
    commentCount: a.comments_count || 0,
    isExternal: true,
    url: a.url,
  }));
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const userId = searchParams.get("userId");
  const tag = searchParams.get("tag");
  const search = searchParams.get("search");
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const rawLimit = parseInt(searchParams.get("limit") || "12");
  const limit = Math.min(rawLimit, MAX_LIMIT);
  const sort = searchParams.get("sort") || "recent";

  const where: Prisma.BlogPostWhereInput = { isDraft: false, isDeleted: false };

  if (slug) where.slug = slug;
  if (userId) where.userId = userId;
  if (tag) where.tags = { contains: tag, mode: "insensitive" };
  if (search) where.OR = [
    { title: { contains: search, mode: "insensitive" } },
    { content: { contains: search, mode: "insensitive" } },
    { tags: { contains: search, mode: "insensitive" } },
  ];

  const orderBy = sort === "popular" ? { viewCount: "desc" as const } : { publishedAt: "desc" as const };

  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { id: true, username: true, avatar: true } },
        _count: { select: { comments: true, likes: true } },
      },
    }),
    prisma.blogPost.count({ where }),
  ]);

  const dbItems = posts.map((p) => ({
    ...p,
    publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
    commentCount: p._count.comments,
    likeCount: p._count.likes,
    _count: undefined,
    isExternal: false,
    url: `/blog/${p.slug}`,
  }));

  // Fetch external posts (only on listing, not for specific slug/userId)
  let externalItems: ExternalPost[] = [];
  let wikiItems: ExternalPost[] = [];
  if (!slug && !userId) {
    try {
      const searchTag = tag || search || "anime";
      const rawExternal = await dedupedFetch(
        `blog:devto:${searchTag}`,
        () => fetchDevToPosts(searchTag),
        10 * 60 * 1000
      );
      externalItems = rawExternal;
    } catch {
      // External fetch failed
    }

    // Fetch Wikipedia anime articles
    try {
      if (search) {
        wikiItems = await searchAndFetchWikipediaArticles(search, 6);
      } else if (tag) {
        const { fetchWikipediaAnimeArticlesByTag } = await import("@/lib/wikipedia");
        wikiItems = await fetchWikipediaAnimeArticlesByTag(tag, 6);
      } else {
        wikiItems = await fetchWikipediaAnimeArticles(8);
      }
    } catch {
      // Wikipedia fetch failed
    }
  }

  const merged = [...dbItems, ...wikiItems, ...externalItems].slice(0, limit);
  const enriched = await enrichPostsWithAnimePosters(merged);

  const response = NextResponse.json({ posts: enriched, total: total + wikiItems.length + externalItems.length, hasMore: page * limit < total + wikiItems.length + externalItems.length });
  response.headers.set("Cache-Control", "public, s-maxage=604800, stale-while-revalidate=2592000");
  return response;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { title, content, excerpt, coverImage, tags, isDraft } = await req.json();
  if (!title?.trim() || !content?.trim()) return NextResponse.json({ error: "Missing title or content" }, { status: 400 });

  if (!isDraft && !hasValidAnimeTag(tags || "")) {
    return NextResponse.json({ error: getAnimeTagError() }, { status: 400 });
  }

  let slug = slugify(title);
  const existing = await prisma.blogPost.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now().toString(36)}`;

  const post = await prisma.blogPost.create({
    data: {
      userId: session.user.id,
      title: title.trim(),
      slug,
      content: content.trim(),
      excerpt: excerpt?.trim() || null,
      coverImage: coverImage?.trim() || null,
      tags: tags?.trim() || "",
      isDraft: isDraft !== false,
      publishedAt: isDraft ? null : new Date(),
    },
    include: { user: { select: { id: true, username: true, avatar: true } } },
  });

  if (!post.isDraft) {
    void submitToIndexNow(`/blog/${post.slug}`);
  }

  return NextResponse.json({ post }, { status: 201 });
}
