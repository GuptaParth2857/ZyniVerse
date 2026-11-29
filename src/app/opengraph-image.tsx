import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Site-wide default social card (og:image / twitter:image).
 *
 * WhatsApp and Instagram render this card when a link is shared. The earlier
 * version used the flat square logo on a light-looking chip, which read as a
 * small icon on white in those apps. This version uses the actual 3D mark on a
 * deep violet/black gradient with a wide, legible headline.
 *
 * This is the file-based metadata convention, and Next only applies it when the
 * route does not set `openGraph.images` in code (see
 * `mergeStaticMetadata` in next/dist/lib/metadata). That means pages with their
 * own generated cards (/anime/[id], /reels/[id], tournaments, quiz, news desk)
 * keep them, while every other route inherits this one.
 */
export const alt = "ZyniVerse — Anime Filler Guides, Watch Orders & Indian Dubs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// `node:fs` is used below to inline the logo, and ImageResponse needs the
// Node.js runtime (same as the other /api/og/* routes in this repo).
export const runtime = "nodejs";
// Render on request instead of at build: this is a *file-convention* route, so
// by default Next would prerender it during `next build`. If satori ever fails
// there (font loading, etc.) the whole production deploy breaks over a social
// card. The existing /api/og/* routes render at runtime on Vercel and are proven,
// and the Cache-Control below keeps it on the CDN edge anyway.
export const dynamic = "force-dynamic";

function logoDataUri(): string | null {
  try {
    const buf = readFileSync(join(process.cwd(), "public", "zyniverse-logo-3d.png"));
    return `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

// Read once at module scope (predictable value, no repeat I/O per render).
const LOGO_SRC = logoDataUri();

const chip = {
  display: "flex",
  padding: "10px 18px",
  borderRadius: 999,
  border: "1px solid rgba(192,132,252,0.35)",
  backgroundColor: "rgba(138,92,255,0.14)",
  color: "#e9d5ff",
  fontSize: 22,
  fontWeight: 600,
} as const;

export default async function OpengraphImage() {
  const logo = LOGO_SRC;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          backgroundColor: "#08080f",
          backgroundImage:
            "linear-gradient(135deg, #08080f 0%, #150a26 52%, #280b3c 100%)",
          color: "#f7f4ff",
          fontFamily: "sans-serif",
          padding: 56,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 8,
            display: "flex",
            backgroundImage: "linear-gradient(90deg, #ff2d78 0%, #a855f7 48%, #22d3ee 100%)",
          }}
        />

        {/* Soft glow behind the mark — no white frame, no flat app-icon look. */}
        <div
          style={{
            position: "absolute",
            top: -170,
            left: -150,
            display: "flex",
            width: 540,
            height: 540,
            borderRadius: 999,
            backgroundColor: "#a855f7",
            opacity: 0.14,
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -160,
            bottom: -210,
            display: "flex",
            width: 460,
            height: 460,
            borderRadius: 999,
            backgroundColor: "#22d3ee",
            opacity: 0.09,
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            flex: 1,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 300,
              height: 300,
              marginRight: 48,
              borderRadius: 44,
              border: "1px solid rgba(192,132,252,0.3)",
              backgroundImage:
                "linear-gradient(145deg, rgba(138,92,255,0.2), rgba(34,211,238,0.06))",
            }}
          >
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" width={226} height={226} />
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              minWidth: 0,
            }}
          >
            <span
              style={{
                display: "flex",
                color: "#22d3ee",
                fontSize: 26,
                fontWeight: 700,
                letterSpacing: 5,
              }}
            >
              ZYVERSE.IN
            </span>
            <span
              style={{
                display: "flex",
                marginTop: 8,
                fontSize: 88,
                fontWeight: 800,
                letterSpacing: -3,
                lineHeight: 1.05,
              }}
            >
              ZyniVerse
            </span>
            <span
              style={{
                display: "flex",
                marginTop: 18,
                fontSize: 44,
                fontWeight: 700,
                color: "#f0abfc",
                lineHeight: 1.18,
              }}
            >
              Anime filler guides & watch orders
            </span>
            <span
              style={{
                display: "flex",
                marginTop: 18,
                fontSize: 30,
                color: "#d4d4d8",
              }}
            >
              Hindi · Tamil · Telugu dub tracking
            </span>

            <div
              style={{
                display: "flex",
                marginTop: 26,
              }}
            >
              <span style={chip}>Filler lists</span>
              <span style={{ ...chip, marginLeft: 12 }}>Watch orders</span>
              <span style={{ ...chip, marginLeft: 12 }}>Manga reader</span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginTop: 24,
          }}
        >
          <span style={{ display: "flex", fontSize: 25, color: "#a1a1aa" }}>
            Schedules · Character pages · Community
          </span>
          <span style={{ display: "flex", fontSize: 27, color: "#22d3ee", fontWeight: 700 }}>
            Free forever
          </span>
        </div>
      </div>
    ),
    {
      ...size,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800, immutable",
      },
    }
  );
}
