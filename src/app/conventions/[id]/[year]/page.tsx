import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  CONVENTION_CITY_PAGES,
  getConventionCityPage,
  type ConventionCityPageConfig,
} from "@/lib/convention-city-pages";
import { getConventions, type Convention } from "@/lib/conventions";
import { formatShortDateRange } from "@/lib/convention-dates";
import { logError } from "@/lib/logger";
import {
  breadcrumbJsonLd,
  CONVENTION_LAST_MODIFIED,
  jsonLd,
  reviewedWebPageJsonLd,
} from "@/lib/seo-freshness";
import styles from "../../conventions.module.css";

const BASE_URL = process.env.NEXT_PUBLIC_SOCIAL_BASE_URL || "https://zyverse.in";

// Shares the `[id]` segment with the convention detail page so Next.js sees a
// single dynamic slug name. Generate both params bottom-up: only curated
// city/year pairs are prerendered; unknown combinations 404 instead of creating
// an ISR entry per guessed city. The forced-static mode keeps the 7-day refresh
// inside the ISR budget.
export const dynamic = "force-static";
export const dynamicParams = false;
export const revalidate = 604800;

export function generateStaticParams() {
  return CONVENTION_CITY_PAGES.map((page) => ({
    id: page.slug,
    year: String(page.year),
  }));
}

type Props = { params: Promise<{ id: string; year: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, year } = await params;
  const page = getConventionCityPage(id, Number(year));
  if (!page) return { title: "Convention Guide Not Found", robots: { index: false } };

  const url = `${BASE_URL}/conventions/${page.slug}/${page.year}`;
  return {
    title: page.title,
    description: page.description,
    keywords: page.keywords,
    alternates: { canonical: url },
    openGraph: {
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: "ZyniVerse — anime conventions, filler guides and watch orders",
        },
      ],
      title: page.title,
      description: page.description,
      url,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
    },
    robots: { index: true, follow: true },
  };
}

interface CityFaq {
  question: string;
  answer: string;
}

function buildCityFaqs(
  page: ConventionCityPageConfig,
  primary: Convention | undefined,
  next: Convention | undefined
): CityFaq[] {
  const when = primary
    ? `${primary.name} is scheduled for ${formatShortDateRange(primary.startDate, primary.endDate)} at ${primary.venue}.`
    : page.fallbackNote;
  const where = primary
    ? `${primary.venue}, ${primary.city}, ${primary.state}. The organiser listing is linked from the event card above.`
    : `Organiser-verified venues appear here as soon as ${page.displayName} ${page.year} dates are published.`;
  const tickets =
    primary?.ticketUrl || next?.ticketUrl
      ? `Use the official ticket page: ${primary?.ticketUrl || next?.ticketUrl}. ZyniVerse does not sell tickets.`
      : "Ticket links are shown only after the organiser or official ticket seller publishes them.";
  const nextEdition = next
    ? `The next verified ${page.displayName} edition is ${next.name}, ${formatShortDateRange(next.startDate, next.endDate)}.`
    : `No later ${page.displayName} edition has been verified yet. Check the full convention calendar for updates.`;

  return [
    { question: `When is Comic Con ${page.displayName} ${page.year}?`, answer: when },
    { question: `Where are the ${page.displayName} anime events held?`, answer: where },
    { question: `How do I buy tickets for ${page.displayName} ${page.year}?`, answer: tickets },
    { question: `What is the next verified anime event in ${page.displayName}?`, answer: nextEdition },
  ];
}

function eventJsonLd(event: Convention) {
  const node: Record<string, unknown> = {
    "@type": "Event",
    name: event.name,
    startDate: event.startDate,
    endDate: event.endDate,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    url: event.website,
    location: {
      "@type": "Place",
      name: event.venue,
      address: {
        "@type": "PostalAddress",
        addressLocality: event.city,
        addressRegion: event.state,
        addressCountry: "IN",
      },
    },
  };
  if (event.ticketUrl) {
    node.offers = {
      "@type": "Offer",
      url: event.ticketUrl,
      availability: "https://schema.org/InStock",
    };
  }
  return node;
}

export default async function ConventionCityYearPage({ params }: Props) {
  const { id, year } = await params;
  const page = getConventionCityPage(id, Number(year));
  if (!page) notFound();

  // A DB hiccup during a build or ISR refresh must not take the guide offline.
  // The honest "no verified event yet" state is better than an invented date.
  let events: Convention[] = [];
  let nextEvents: Convention[] = [];
  try {
    events = await getConventions({ city: page.city, year: page.year, status: "all" });
    if (!events.length) {
      nextEvents = await getConventions({ city: page.city, year: page.year + 1, status: "all" });
    }
  } catch (error) {
    logError(error);
  }
  const primary = events[0] ?? nextEvents[0];
  const faqs = buildCityFaqs(page, primary, nextEvents[0]);

  const cityJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      reviewedWebPageJsonLd(
        `${BASE_URL}/conventions/${page.slug}/${page.year}`,
        page.title,
        page.description,
        CONVENTION_LAST_MODIFIED,
      ),
      breadcrumbJsonLd([
        { name: "Home", url: BASE_URL },
        { name: "Conventions", url: `${BASE_URL}/conventions` },
        { name: `${page.displayName} ${page.year}` },
      ]),
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
      ...(events.length ? events : nextEvents).map(eventJsonLd),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(cityJsonLd) }}
      />
      <main className={styles.page}>
        <div className={styles.aurora} aria-hidden="true" />
        <div className={styles.gridVeil} aria-hidden="true" />
        <div className={styles.vignette} aria-hidden="true" />

        <div className={styles.container}>
          <nav className="mb-6 flex items-center gap-2 text-xs text-[var(--color-mute)]">
            <Link href="/" className="transition-colors hover:text-[var(--color-cyan)]">Home</Link>
            <span>/</span>
            <Link href="/conventions" className="transition-colors hover:text-[var(--color-cyan)]">Conventions</Link>
            <span>/</span>
            <span className="text-[var(--color-ink)]">{page.displayName} {page.year}</span>
          </nav>

          <header className={styles.hero}>
            <span className={styles.eyebrow}>City guide • {page.year}</span>
            <h1 className={styles.heroTitle}>
              Comic Con &amp; Anime Events in{" "}
              <span className={styles.heroTitleAccent}>{page.displayName}</span>
            </h1>
            <p className={styles.subtitle}>{page.description}</p>
            <div className={styles.sourceNote}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>
                Dates, venues and ticket links come from organiser-verified records (source check: 28 Nov 2026).
                Schedules can change — confirm on the official page before travelling.
              </span>
            </div>
          </header>

          <section className={styles.section} aria-labelledby="city-events-heading">
            <div className={styles.sectionHead}>
              <div>
                <span className={styles.sectionKicker}>Verified schedule</span>
                <h2 id="city-events-heading" className={styles.sectionTitle}>
                  {events.length ? `${page.displayName} ${page.year} events` : `Next verified ${page.displayName} events`}
                </h2>
                <p className={styles.sectionSub}>
                  {events.length
                    ? `${events.length} organiser-verified ${page.year} ${page.displayName} event${events.length === 1 ? "" : "s"}.`
                    : page.fallbackNote}
                </p>
              </div>
            </div>

            {events.length || nextEvents.length ? (
              <div className={styles.grid}>
                {(events.length ? events : nextEvents).map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <div className={`${styles.surface} ${styles.card}`}>
                <div className={styles.body}>
                  <h3 className={styles.title}>No verified event published yet</h3>
                  <p className={styles.date}>
                    ZyniVerse lists an event only when the organiser or official ticket seller publishes its date and venue.
                  </p>
                  <div className={styles.actions}>
                    <Link href="/conventions" className={styles.ghostButton}>Full convention calendar</Link>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className={styles.section} aria-labelledby="city-faq-heading">
            <div className={styles.sectionHead}>
              <div>
                <span className={styles.sectionKicker}>Quick answers</span>
                <h2 id="city-faq-heading" className={styles.sectionTitle}>{page.displayName} convention FAQ</h2>
                <p className={styles.sectionSub}>Short, sourced answers for search and for readers in a hurry.</p>
              </div>
            </div>
            <div className="space-y-3">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                >
                  <summary className="cursor-pointer text-sm font-semibold text-[var(--color-ink)]">
                    {faq.question}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--color-mute)]">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <section className={styles.section} aria-labelledby="other-cities-heading">
            <div className={styles.sectionHead}>
              <div>
                <span className={styles.sectionKicker}>Explore</span>
                <h2 id="other-cities-heading" className={styles.sectionTitle}>Other city guides</h2>
                <p className={styles.sectionSub}>Verified 2026 convention dates across India.</p>
              </div>
            </div>
            <div className={styles.chipGrid}>
              {CONVENTION_CITY_PAGES.map((other) => (
                <Link
                  key={`${other.slug}-${other.year}`}
                  href={`/conventions/${other.slug}/${other.year}`}
                  className={`${styles.stateChipCard} no-underline`}
                  aria-current={other.slug === page.slug && other.year === page.year ? "page" : undefined}
                >
                  <span className={styles.stateChipDot} aria-hidden="true" />
                  <span className={styles.stateChipName}>{other.displayName}</span>
                  <span className={styles.stateChipCount}>{other.year}</span>
                </Link>
              ))}
            </div>
          </section>

          <div className="mt-10 text-center">
            <Link href="/conventions" className={`${styles.ghostButton} no-underline`}>
              ← Back to all conventions
            </Link>
          </div>

          <p className={styles.footer}>ZYNIVERSE • v2.4.1 • ENCRYPTED</p>
        </div>
      </main>
    </>
  );
}

function EventCard({ event }: { event: Convention }) {
  const detailHref = `/conventions/${event.id}`;
  return (
    <article className={`${styles.surface} ${styles.card}`}>
      <div className={styles.body}>
        <div className={styles.metaRow}>
          <span>{formatShortDateRange(event.startDate, event.endDate)}</span>
        </div>
        <h3 className={styles.title}>
          <Link href={detailHref} className={styles.cardLink}>{event.name}</Link>
        </h3>
        <p className={styles.date}>{event.venue} · {event.city}, {event.state}</p>
        {event.tags.length > 0 && (
          <div className={styles.tags}>
            {event.tags.slice(0, 3).map((tag) => (
              <span key={tag} className={styles.tag}>{tag}</span>
            ))}
          </div>
        )}
        <div className={styles.actions}>
          <Link href={detailHref} className={`${styles.ghostButton} no-underline`}>Details</Link>
          <a
            href={event.ticketUrl || event.website}
            target="_blank"
            rel="noopener noreferrer"
            className={`${styles.ticketButton} no-underline`}
          >
            {event.ticketUrl ? "Official tickets" : "Official website"}
          </a>
        </div>
      </div>
    </article>
  );
}
