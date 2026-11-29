import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_BASE_URL || "https://zyverse.in";

export const metadata: Metadata = {
  title: "Anime Community — Discussions, Posts & Critiques",
  description:
    "Join the ZyniVerse anime community. Share reviews, post critiques, discuss episodes, and connect with fellow anime fans.",
  openGraph: {
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ZyniVerse — anime filler guides, watch orders and dub tracking" }], title: "Anime Community — ZyniVerse", description: "Join anime discussions, critiques, and community posts." },
  alternates: { canonical: `${BASE_URL}/community` },
  // The page itself is a UGC hub and is already `noindex`. Keep the layout in
  // sync so Google never sees conflicting index signals for the same route.
  robots: { index: false, follow: true },
};

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
