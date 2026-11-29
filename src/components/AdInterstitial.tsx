"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import AdBanner from "./AdBanner";
import { adsEnabled, shouldShowAds } from "@/lib/ads";
import { hasBotCookie } from "@/lib/bot-cookie";
import { isAutomatedBrowser } from "@/lib/automation-detect";
import {
  HUMAN_VERIFICATION_KEY,
  HUMAN_VERIFICATION_TTL_MS,
  HUMAN_VERIFIED_EVENT,
} from "@/lib/safe-json";

/**
 * Web mirror of the APK's frequency-capped interstitial. The ad can be closed
 * after 5 seconds, but only real, verified, non-premium people ever see it:
 * dev builds, bots/headless browsers, premium users and interruption-sensitive
 * routes (login, verification, video, editors) are excluded.
 */
const LAST_SHOWN_KEY = "zyni_web_ad_interstitial_last";
const DAILY_KEY = "zyni_web_ad_interstitial_day";
const DAILY_COUNT_KEY = "zyni_web_ad_interstitial_count";
const COOLDOWN_MS = 10 * 60 * 1000;
const NAVIGATIONS_BETWEEN_ADS = 5;
const CLOSE_DELAY_MS = 5000;
const AUTO_CLOSE_MS = 30000;
const MAX_PER_DAY = 3;

const BLOCKED_PATH_PREFIXES = [
  "/verify-human",
  "/login",
  "/register",
  "/onboarding",
  "/messages",
  "/chat",
  "/watch",
  "/embed",
  "/quiz/play",
  "/forum/create",
  "/blog/create",
  "/moments/create",
  "/polls/create",
  "/lists/create",
  "/lists/edit",
  "/profile/edit",
  "/premium",
  "/admin",
];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isBlockedPath(pathname: string): boolean {
  return BLOCKED_PATH_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

function isHumanVerified(): boolean {
  try {
    const t = Number(localStorage.getItem(HUMAN_VERIFICATION_KEY) || "0");
    return t > Date.now() - HUMAN_VERIFICATION_TTL_MS;
  } catch {
    return false;
  }
}

function readNumber(key: string): number {
  try {
    const value = Number(localStorage.getItem(key) || "0");
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

function readString(key: string): string {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode / disabled storage: fall back to in-memory cooldown only.
  }
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function canShowNow(): boolean {
  if (Date.now() - readNumber(LAST_SHOWN_KEY) < COOLDOWN_MS) return false;
  const count = readString(DAILY_KEY) === todayKey() ? readNumber(DAILY_COUNT_KEY) : 0;
  return count < MAX_PER_DAY;
}

function markShown(): void {
  const day = todayKey();
  const count = readString(DAILY_KEY) === day ? readNumber(DAILY_COUNT_KEY) : 0;
  writeStorage(LAST_SHOWN_KEY, String(Date.now()));
  writeStorage(DAILY_KEY, day);
  writeStorage(DAILY_COUNT_KEY, String(count + 1));
}

export default function AdInterstitial() {
  const pathname = usePathname();
  const { data: session } = useSession();

  const [verified, setVerified] = useState(false);
  const [isBot, setIsBot] = useState<boolean | null>(null);
  const [automated, setAutomated] = useState<boolean | null>(null);
  const [visible, setVisible] = useState(false);
  const [canClose, setCanClose] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(CLOSE_DELAY_MS / 1000);

  const transitions = useRef(0);
  const visibleRef = useRef(false);
  const previousPath = useRef<string | null>(null);

  const closeAd = useCallback(() => {
    visibleRef.current = false;
    setVisible(false);
  }, []);

  useEffect(() => {
    if (isHumanVerified()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setVerified(true);
      return;
    }
    // The event is dispatched only after a successful verification.
    const onVerified = () => setVerified(true);
    window.addEventListener(HUMAN_VERIFIED_EVENT, onVerified);
    return () => window.removeEventListener(HUMAN_VERIFIED_EVENT, onVerified);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsBot(hasBotCookie());
    setAutomated(isAutomatedBrowser());
  }, []);

  const user = session?.user
    ? { premium: Boolean((session.user as Record<string, unknown>).premium) }
    : undefined;

  const canRun =
    adsEnabled() &&
    shouldShowAds(user) &&
    verified &&
    isBot === false &&
    automated === false &&
    session !== undefined;

  useEffect(() => {
    if (!canRun || isBlockedPath(pathname)) return;
    const previous = previousPath.current;
    previousPath.current = pathname;
    // The first page load must not count; the APK waits for real navigation too.
    if (!previous || previous === pathname || visibleRef.current) return;

    transitions.current += 1;
    if (transitions.current < NAVIGATIONS_BETWEEN_ADS) return;
    if (!canShowNow()) return;

    transitions.current = 0;
    markShown();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanClose(false);
    setSecondsLeft(CLOSE_DELAY_MS / 1000);
    visibleRef.current = true;
    setVisible(true);
  }, [canRun, pathname]);

  useEffect(() => {
    if (!visible) return;
    const closeTimer = setTimeout(() => setCanClose(true), CLOSE_DELAY_MS);
    const autoTimer = setTimeout(closeAd, AUTO_CLOSE_MS);
    const countdown = setInterval(() => {
      setSecondsLeft((value) => Math.max(0, value - 1));
    }, 1000);
    return () => {
      clearTimeout(closeTimer);
      clearTimeout(autoTimer);
      clearInterval(countdown);
    };
  }, [visible, closeAd]);

  useEffect(() => {
    if (!visible) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && canClose) closeAd();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [visible, canClose, closeAd]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sponsored advertisement"
      onClick={(event) => {
        if (event.target === event.currentTarget && canClose) closeAd();
      }}
      className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm overflow-hidden rounded-2xl border border-white/10 bg-[#10101a] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-white/45">
            Sponsored
          </span>
          <button
            type="button"
            onClick={closeAd}
            disabled={!canClose}
            aria-label="Close advertisement"
            className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white transition ${
              canClose ? "bg-white/15 hover:bg-white/25" : "cursor-not-allowed bg-white/5 opacity-45"
            }`}
          >
            {canClose ? "✕" : "…"}
          </button>
        </div>

        <div className="flex justify-center px-3 py-3">
          <AdBanner placement="interstitial" type="sidebar" className="w-full max-w-[300px]" />
        </div>

        <div className="px-4 pb-4">
          <button
            type="button"
            onClick={closeAd}
            disabled={!canClose}
            className={`w-full rounded-xl py-3 text-sm font-bold text-white transition ${
              canClose ? "bg-[#6c5ce7] hover:bg-[#7a6bf0]" : "cursor-not-allowed bg-[#2d2d44] text-white/60"
            }`}
          >
            {canClose ? "Continue to ZyniVerse" : `Please wait ${secondsLeft}s`}
          </button>
        </div>
      </div>
    </div>
  );
}
