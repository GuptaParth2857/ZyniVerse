const AVATAR_PROXY_HOSTS = [
  "googleusercontent.com",
  "supabase.co",
  "githubusercontent.com",
  "discordapp.com",
  "discord.com",
  "ui-avatars.com",
  "gravatar.com",
  "anilist.co",
  "anili.st",
  "myanimelist.net",
  "wikimedia.org",
  "wikipedia.org",
  "animationxpress.com",
  "placewaifu.com",
];

export function isAllowedAvatarHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return AVATAR_PROXY_HOSTS.some((allowed) => h === allowed || h.endsWith("." + allowed));
}

export function isSupabaseStorageUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      (u.hostname === "supabase.co" || u.hostname.endsWith(".supabase.co")) &&
      u.pathname.startsWith("/storage/v1/object/")
    );
  } catch {
    return false;
  }
}

export function proxyImageUrl(url: string | null | undefined): string | null | undefined {
  if (!url || typeof url !== "string") return url;
  if (url.startsWith("/") || url.startsWith("data:") || url.startsWith("blob:")) return url;
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" || !isAllowedAvatarHost(u.hostname)) return url;
    return isSupabaseStorageUrl(url)
      ? `/api/img?url=${encodeURIComponent(url)}&w=640`
      : `/api/avatar?url=${encodeURIComponent(u.toString())}`;
  } catch {
    return url;
  }
}

export function unproxyImageUrl(url: string | null | undefined): string | null | undefined {
  if (typeof url !== "string") return url;
  if (url.startsWith("/api/avatar?url=")) {
    try {
      return decodeURIComponent(url.slice("/api/avatar?url=".length));
    } catch {
      return url;
    }
  }
  if (url.startsWith("/api/img?url=")) {
    try {
      const proxy = new URL(url, "https://zyverse.in");
      return proxy.searchParams.get("url") ?? url;
    } catch {
      return url;
    }
  }
  return url;
}
