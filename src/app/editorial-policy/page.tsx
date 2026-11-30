import type { Metadata } from "next";
import Link from "next/link";

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_BASE_URL || "https://zyverse.in";

export const metadata: Metadata = {
  title: "Editorial Policy",
  description:
    "How ZyniVerse creates anime guides, watch orders, filler lists, and dub information, including sources, corrections, and advertising disclosure.",
  alternates: { canonical: `${BASE_URL}/editorial-policy` },
  robots: { index: true, follow: true },
};

export default function EditorialPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <nav className="mb-6 flex items-center gap-2 text-xs text-[var(--color-mute)]">
        <Link href="/" className="hover:text-[var(--color-cyan)] transition-colors">Home</Link>
        <span>/</span>
        <span className="text-[var(--color-ink)]">Editorial Policy</span>
      </nav>
      <h1 className="font-display text-3xl font-bold tracking-tight">Editorial Policy</h1>
      <p className="mt-2 text-sm text-[var(--color-mute)]">Last updated: May 2026</p>

      <div className="mt-10 space-y-8 text-sm leading-relaxed text-[var(--color-mute)]">
        <section>
          <h2 className="font-display text-lg font-semibold text-white">1. Our goal</h2>
          <p className="mt-2">
            ZyniVerse aims to help anime and manga fans find useful, accurate, and easy-to-understand information:
            filler guides, watch orders, release schedules, Indian dub availability, character details, and community tools.
            We prioritize clarity and usefulness over clickbait.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-white">2. How content is created</h2>
          <p className="mt-2">
            Our pages combine editorial curation with structured data. Watch orders, filler guides, and dub/schedule pages
            are prepared and reviewed using publicly available information, official platform listings, and trusted anime
            databases. We aim to add practical context — such as what to skip, where to watch, and what changed — rather
            than only repeating metadata.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-white">3. Sources and attribution</h2>
          <p className="mt-2">
            Depending on the page, we may use information from sources such as AniList, MyAnimeList, official streaming
            platforms, publisher announcements, and publicly available schedules. Third-party trademarks, images, and
            metadata belong to their respective owners. ZyniVerse is not affiliated with anime studios, publishers, or
            database providers unless explicitly stated.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-white">4. Corrections and updates</h2>
          <p className="mt-2">
            Anime schedules, streaming availability, and dub releases can change. If you find an error, outdated listing,
            or missing information, please report it through our{" "}
            <Link href="/feedback" className="text-[var(--color-cyan)] hover:underline">Feedback page</Link>{" "}
            or email{" "}
            <a href="mailto:contact@zyverse.in" className="text-[var(--color-cyan)] hover:underline">contact@zyverse.in</a>.
            We review valid correction requests and update pages when we can verify the change.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-white">5. Advertising and affiliate disclosure</h2>
          <p className="mt-2">
            ZyniVerse may display ads and use affiliate links to support the site. Advertising or affiliate relationships
            do not determine our editorial guides, watch orders, or filler recommendations. Sponsored or affiliate links
            should be labeled or disclosed where applicable. For details, see our{" "}
            <Link href="/disclaimer" className="text-[var(--color-cyan)] hover:underline">Disclaimer</Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-[var(--color-cyan)] hover:underline">Privacy Policy</Link>.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-white">6. User-generated content</h2>
          <p className="mt-2">
            Comments, reviews, forum posts, and community submissions are created by users. They may not reflect ZyniVerse&apos;s
            views. We moderate reported content and may remove content that violates our{" "}
            <Link href="/terms" className="text-[var(--color-cyan)] hover:underline">Terms of Service</Link>.
          </p>
        </section>

        <section>
          <h2 className="font-display text-lg font-semibold text-white">7. Copyright and takedowns</h2>
          <p className="mt-2">
            ZyniVerse does not host anime episodes or manga chapters. If you believe content on ZyniVerse infringes your rights,
            please follow our{" "}
            <Link href="/dmca" className="text-[var(--color-cyan)] hover:underline">DMCA/Takedown Policy</Link>.
          </p>
        </section>
      </div>

      <div className="mt-12 flex flex-wrap gap-4 text-xs">
        <Link href="/about" className="text-[var(--color-mute)] transition-colors hover:text-[var(--color-cyan)]">About</Link>
        <Link href="/contact" className="text-[var(--color-mute)] transition-colors hover:text-[var(--color-cyan)]">Contact</Link>
        <Link href="/disclaimer" className="text-[var(--color-mute)] transition-colors hover:text-[var(--color-cyan)]">Disclaimer</Link>
        <Link href="/privacy" className="text-[var(--color-mute)] transition-colors hover:text-[var(--color-cyan)]">Privacy Policy</Link>
      </div>
    </div>
  );
}