import type { Metadata } from "next";

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_BASE_URL || "https://zyverse.in";

export const metadata: Metadata = {
  title: "ZyniVerse Pro — Unlock Premium Anime Features",
  description:
    "Upgrade to ZyniVerse Pro. Get ad-free experience, advanced stats, CSV export, priority support, and exclusive features for just Rs 499/month.",
  openGraph: {
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "ZyniVerse — anime filler guides, watch orders and dub tracking" }],
    title: "ZyniVerse Pro — Premium Anime Features",
    description:
      "Ad-free experience, advanced stats, CSV export, and more for Rs 499/month.",
  },
  alternates: { canonical: `${BASE_URL}/premium` },
  robots: { index: true, follow: true },
};

export default function PremiumLayout({ children }: { children: React.ReactNode }) {
  return children;
}
