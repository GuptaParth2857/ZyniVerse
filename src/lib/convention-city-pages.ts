/**
 * Curated city + year convention guides.
 *
 * These pages exist for searches like "comic con hyderabad 2026" that have
 * impressions but no click. They are a fixed, hand-curated set (not an
 * unbounded dynamic catalog): every URL is prerendered at build time and listed
 * in the sitemap, so crawlers never burn ISR writes by guessing city names.
 *
 * Dates, venues and ticket links are read from the organiser-verified
 * convention DB at build time. Nothing here invents an event. `city` is the DB
 * `contains` filter; `displayName` is the wording people search for.
 */
export interface ConventionCityPageConfig {
  slug: string;
  city: string;
  displayName: string;
  year: number;
  title: string;
  description: string;
  keywords: string[];
  fallbackNote: string;
}

export const CONVENTION_CITY_PAGES: ConventionCityPageConfig[] = [
  {
    slug: "hyderabad",
    city: "Hyderabad",
    displayName: "Hyderabad",
    year: 2026,
    title: "Comic Con Hyderabad 2026 — Dates, Venue & Tickets",
    description:
      "Organiser-verified anime and Comic Con events in Hyderabad for 2026. Official dates, venues, ticket links and a short guide from ZyniVerse.",
    keywords: [
      "comic con hyderabad 2026",
      "anime events hyderabad 2026",
      "hyderabad comic con 2026 dates",
      "comic con india hyderabad tickets",
      "anime convention hyderabad 2026",
    ],
    fallbackNote:
      "Hyderabad 2026 organiser dates are not published yet. The next verified editions are listed below.",
  },
  {
    slug: "delhi",
    city: "Delhi",
    displayName: "Delhi",
    year: 2026,
    title: "Comic Con Delhi 2026 — Dates, Venue & Tickets",
    description:
      "Organiser-verified anime, Comic Con and pop-culture events in Delhi for 2026. Confirmed dates, venues and official ticket links.",
    keywords: [
      "comic con delhi 2026",
      "anime events in delhi 2026",
      "delhi comic con 2026 dates",
      "ota tokyo delhi 2026",
      "anime convention delhi 2026",
    ],
    fallbackNote:
      "Delhi 2026 organiser dates are not published yet. The next verified editions are listed below.",
  },
  {
    slug: "mumbai",
    city: "Mumbai",
    displayName: "Mumbai",
    year: 2026,
    title: "Comic Con Mumbai 2026 — Dates, Venue & Tickets",
    description:
      "Organiser-verified anime and Comic Con events in Mumbai and Navi Mumbai for 2026. Confirmed dates, venues and official ticket links.",
    keywords: [
      "comic con mumbai 2026",
      "navi mumbai comic con 2026",
      "anime events in mumbai 2026",
      "mumbai comic con 2026 dates",
      "anime convention mumbai 2026",
    ],
    fallbackNote:
      "Mumbai 2026 organiser dates are not published yet. The next verified editions are listed below.",
  },
  {
    slug: "bangalore",
    city: "Bengaluru",
    displayName: "Bangalore",
    year: 2026,
    title: "Anime Events in Bangalore 2026 — Comic Con & Conventions",
    description:
      "Verified anime and Comic Con events in Bangalore (Bengaluru) for 2026, with the next published editions, venues and ticket links.",
    keywords: [
      "anime events in bangalore 2026",
      "comic con bangalore 2026",
      "anime conventions bangalore 2026",
      "bengaluru anime events 2026",
      "comic con bengaluru 2026",
    ],
    fallbackNote:
      "Organisers have not published verified Bangalore 2026 dates. The next confirmed Bengaluru editions are listed below.",
  },
  {
    slug: "chennai",
    city: "Chennai",
    displayName: "Chennai",
    year: 2026,
    title: "Comic Con Chennai 2026 — Verified Dates & Next Edition",
    description:
      "Verified anime and Comic Con schedule for Chennai in 2026, including the next published edition, venue and official ticket link.",
    keywords: [
      "comic con chennai 2026",
      "anime events in chennai 2026",
      "chennai comic con 2026 dates",
      "comic con chennai 2027",
      "anime convention chennai 2026",
    ],
    fallbackNote:
      "Chennai 2026 organiser dates are not published yet. The next verified edition is listed below.",
  },
];

export function getConventionCityPage(
  slug: string,
  year: number
): ConventionCityPageConfig | undefined {
  return CONVENTION_CITY_PAGES.find((page) => page.slug === slug && page.year === year);
}
