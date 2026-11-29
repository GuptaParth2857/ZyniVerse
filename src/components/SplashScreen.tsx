"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";

const TITLE = "ZyniVerse";
const LETTERS = Array.from(TITLE);
const AUTO_HIDE_MS = 2550;
const EXIT_MS = 520;
const MOBILE_AUTO_HIDE_MS = 1450;
const MOBILE_EXIT_MS = 320;
const REDUCED_HIDE_MS = 380;

/**
 * One intro per document, even if the root layout remounts. Verification calls
 * `router.refresh()`, which can remount this client component; without this
 * guard the splash plays again on top of the page the user just reached. A real
 * reload re-evaluates the module, so a fresh page load still gets the intro.
 */
let splashConsumedThisDocument = false;

// Critical first-paint styles. In dev, the stylesheet can arrive after the
// server HTML; these keep the overlay opaque and above the page until CSS lands.
const CRITICAL_STYLE: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 10000,
  display: "grid",
  placeItems: "center",
  overflow: "hidden",
  background:
    "radial-gradient(circle at 50% 40%, rgba(138,92,255,0.2), transparent 44%), radial-gradient(circle at 12% 16%, rgba(255,45,120,0.12), transparent 38%), radial-gradient(circle at 88% 84%, rgba(41,242,224,0.1), transparent 40%), #08080d",
  color: "#f0eef8",
  isolation: "isolate",
};

/**
 * Full-site opening screen.
 *
 * This stays in the server-rendered tree (via the root layout) so the first
 * paint is branded. The intro is tied to a full document load and never
 * interrupts client-side route transitions. When the human check is needed,
 * the pre-hydration gate bootstrap hides the splash so the two overlays do not
 * play one after the other.
 */
export default function SplashScreen() {
  const [mounted, setMounted] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const autoTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);
  const hideMs = useRef(AUTO_HIDE_MS);
  const exitMs = useRef(EXIT_MS);

  const finish = useCallback((withExit: boolean) => {
    if (autoTimer.current !== null) {
      window.clearTimeout(autoTimer.current);
      autoTimer.current = null;
    }
    if (!withExit) {
      // The CSS lifecycle has already faded the overlay out. Do not add the
      // exit class here: it restarts the animation from opacity 1 and makes
      // the same splash flash again for the exit duration.
      setMounted(false);
      return;
    }
    if (exitTimer.current !== null) return;
    setLeaving(true);
    exitTimer.current = window.setTimeout(() => setMounted(false), exitMs.current);
  }, []);

  useEffect(() => {
    // The gate bootstrap runs before first paint. Skip the intro immediately
    // when it is present so the user never sees splash → popup back to back.
    // Mark it consumed even while skipping: a verify-triggered refresh in the
    // same document must not replay it afterwards.
    if (
      document.documentElement.hasAttribute("data-zyni-human-gate") ||
      splashConsumedThisDocument
    ) {
      splashConsumedThisDocument = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(false);
      return;
    }
    splashConsumedThisDocument = true;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const compact = window.matchMedia?.("(max-width: 640px)").matches ?? false;
    hideMs.current = reduceMotion ? REDUCED_HIDE_MS : compact ? MOBILE_AUTO_HIDE_MS : AUTO_HIDE_MS;
    exitMs.current = reduceMotion ? 180 : compact ? MOBILE_EXIT_MS : EXIT_MS;
    autoTimer.current = window.setTimeout(() => finish(false), hideMs.current);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") finish(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      if (autoTimer.current !== null) window.clearTimeout(autoTimer.current);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [finish]);

  useEffect(() => {
    if (!mounted || document.documentElement.hasAttribute("data-zyni-human-gate")) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mounted]);

  useEffect(() => () => {
    if (autoTimer.current !== null) window.clearTimeout(autoTimer.current);
    if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
  }, []);

  if (!mounted) return null;

  return (
    <div
      className={`zv-splash${leaving ? " zv-splash--leaving" : ""}`}
      style={CRITICAL_STYLE}
    >
      <button
        type="button"
        className="zv-splash__dismiss"
        aria-label="Skip opening animation"
        onClick={() => finish(true)}
      />

      <div className="zv-splash__scene" aria-hidden="true">
        <span className="zv-splash__grid" />
        <span className="zv-splash__aurora zv-splash__aurora--magenta" />
        <span className="zv-splash__aurora zv-splash__aurora--violet" />
        <span className="zv-splash__aurora zv-splash__aurora--cyan" />
        <span className="zv-splash__blade zv-splash__blade--a" />
        <span className="zv-splash__blade zv-splash__blade--b" />

        <div className="zv-splash__core">
          {/* Kept opaque before CSS lands so the brand is visible on first paint. */}
          <div className="zv-splash__logo" style={{ opacity: 1 }}>
            <span className="zv-splash__halo" />
            <span className="zv-splash__ring" />
            <Image
              src="/zyniverse-logo-3d.png"
              alt=""
              width={152}
              height={152}
              priority
              unoptimized
            />
          </div>

          <div className="zv-splash__wordmark">
            {LETTERS.map((letter, index) => (
              <span
                key={`${letter}-${index}`}
                className="zv-splash__letter"
                style={{ "--i": index } as CSSProperties}
              >
                {letter}
              </span>
            ))}
          </div>

          <div className="zv-splash__tagline">Discover · Track · Discuss</div>

          <div className="zv-splash__progress">
            <span />
          </div>
          <div className="zv-splash__status">opening your universe</div>
        </div>

        <div className="zv-splash__skip">tap anywhere to skip</div>
      </div>
    </div>
  );
}
