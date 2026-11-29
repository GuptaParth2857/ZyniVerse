"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useWatchlist } from "@/components/WatchlistProvider";
import type { SubScores } from "@/components/WatchlistProvider";
import boxStyles from "./detailBoxes.module.css";

const CATEGORIES: { key: keyof SubScores; label: string; hint: string }[] = [
  { key: "story", label: "Story", hint: "Plot & writing" },
  { key: "art", label: "Art", hint: "Animation & visuals" },
  { key: "sound", label: "Sound", hint: "OST & voice acting" },
  { key: "characters", label: "Characters", hint: "Cast & development" },
  { key: "enjoyment", label: "Enjoyment", hint: "How fun it was" },
];

const SCORE_VALUES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

function scoreColor(value: number): string {
  if (value >= 9) return "#10b981";
  if (value >= 7) return "var(--color-cyan)";
  if (value >= 5) return "#f59e0b";
  return "var(--color-magenta)";
}

function computeOverall(subs: SubScores): number | null {
  const vals = Object.values(subs).filter((s): s is number => typeof s === "number" && s >= 1 && s <= 10);
  if (vals.length === 0) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export default function AnimeRatingInput({
  mediaId,
  type = "ANIME",
  className = "",
}: {
  mediaId: number;
  type?: string;
  className?: string;
}) {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const { getScore, getSubScores, rate } = useWatchlist();
  const savedSubs = getSubScores(mediaId);
  const savedOverall = getScore(mediaId);
  const {
    story: savedStory,
    art: savedArt,
    sound: savedSound,
    characters: savedCharacters,
    enjoyment: savedEnjoyment,
  } = savedSubs;

  const [draft, setDraft] = useState<SubScores>(() => ({
    story: savedSubs.story ?? null,
    art: savedSubs.art ?? null,
    sound: savedSubs.sound ?? null,
    characters: savedSubs.characters ?? null,
    enjoyment: savedSubs.enjoyment ?? null,
  }));
  const [hovering, setHovering] = useState<Partial<SubScores>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // The cloud list arrives after mount. Merge saved sub-scores once it does,
  // without overwriting a value the user has already picked locally.
  useEffect(() => {
    const cloud: SubScores = {
      story: savedStory,
      art: savedArt,
      sound: savedSound,
      characters: savedCharacters,
      enjoyment: savedEnjoyment,
    };
    // The cloud list is external data arriving after mount; merging it here
    // is the only way to show scores that were already saved.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of Object.keys(cloud) as (keyof SubScores)[]) {
        if (cloud[key] != null && next[key] == null) {
          next[key] = cloud[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [savedStory, savedArt, savedSound, savedCharacters, savedEnjoyment]);

  const overall = useMemo(() => computeOverall(draft), [draft]);
  const hasAny = Object.values(draft).some((s) => s != null);
  const isSubScoreMode = hasAny || Object.values(savedSubs).some((s) => s != null);

  const savedSnapshot: SubScores = {
    story: savedStory ?? null,
    art: savedArt ?? null,
    sound: savedSound ?? null,
    characters: savedCharacters ?? null,
    enjoyment: savedEnjoyment ?? null,
  };
  const dirty = CATEGORIES.some(({ key }) => (draft[key] ?? null) !== (savedSnapshot[key] ?? null));
  const allRated = CATEGORIES.every(({ key }) => draft[key] != null);
  // A full set can be saved; clearing every score is also a valid save.
  const canSave = dirty && (allRated || !hasAny);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function persist(next: SubScores, score: number | null) {
    setSaving(true);
    setFeedback(null);
    try {
      const ok = await rate(mediaId, score, type, next);
      setFeedback(
        ok
          ? { type: "ok", text: "Saved to your list." }
          : { type: "err", text: "Couldn't save — sign in and try again." },
      );
    } catch {
      setFeedback({ type: "err", text: "Couldn't save — check your connection." });
    } finally {
      setSaving(false);
    }
  }

  function handleSet(key: keyof SubScores, value: number | null) {
    // A hover preview must never decide whether a click selects or clears a
    // score. On touch devices a tap can fire mouseenter before click, which
    // previously made the first tap clear the value instead of selecting it.
    setHovering((h) => ({ ...h, [key]: null }));
    setDraft((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  }

  function handleClearAll() {
    const cleared: SubScores = { story: null, art: null, sound: null, characters: null, enjoyment: null };
    setDraft(cleared);
    setHovering({});
    setFeedback(null);
  }

  async function handleSave() {
    if (!signedIn) {
      setFeedback({ type: "err", text: "Sign in to save your rating." });
      return;
    }
    if (!canSave) return;
    await persist(draft, computeOverall(draft));
  }

  return (
    <div className={`${boxStyles.box} ${className}`}>
      <div className={boxStyles.sectionHead}>
        <h3 className={`font-display text-sm font-bold flex items-center gap-2 ${boxStyles.boxTitle}`}>
          <span className={boxStyles.headingMark} />
          Your Rating
        </h3>
        {overall || (isSubScoreMode ? null : savedOverall) ? (
          <div className="flex items-center gap-2">
            <div
              className={`${boxStyles.scoreOrb} font-mono text-sm font-bold text-black shadow-lg`}
              style={{ backgroundColor: scoreColor((overall ?? savedOverall) as number) }}
            >
              {overall ?? savedOverall}
            </div>
            <span className={boxStyles.tinyMuted}>
              {isSubScoreMode ? "overall" : "score"}/10
            </span>
          </div>
        ) : null}
      </div>

      {status === "unauthenticated" && (
        <div className={`${boxStyles.noteCard} ${boxStyles.mutedText} mb-3`} role="status">
          <Link href="/login" className={boxStyles.textLink}>Sign in</Link> to save your rating.
        </div>
      )}
      {feedback && (
        <div
          className={`${boxStyles.noteCard} mb-3 text-xs`}
          role="status"
          style={{ color: feedback.type === "ok" ? "#10b981" : "var(--color-magenta)" }}
        >
          {feedback.text}
        </div>
      )}

      {!isSubScoreMode && savedOverall && (
        <p className={`mb-3 ${boxStyles.tinyMuted}`}>
          You rated {savedOverall}/10. Set sub-scores below for a detailed breakdown (AniList style).
        </p>
      )}

      <div className="space-y-3">
        {CATEGORIES.map((cat) => {
          const selected = draft[cat.key];
          const preview = hovering[cat.key];
          const display = preview ?? selected;
          return (
            <div key={cat.key}>
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-[11px] font-semibold text-[var(--color-mute)]">
                  {cat.label}
                  <span className="ml-1.5 text-[9px] font-normal opacity-60">{cat.hint}</span>
                </span>
                {display != null && (
                  <span className="font-mono text-[11px] font-bold" style={{ color: scoreColor(display) }}>
                    {display}
                  </span>
                )}
              </div>
              <div
                className={`flex flex-wrap gap-1 ${boxStyles.ratingRow}`}
                role="group"
                aria-label={`${cat.label} rating`}
              >
                {SCORE_VALUES.map((v) => {
                  const isSelected = selected === v;
                  const isPreview = !isSelected && preview === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleSet(cat.key, isSelected ? null : v)}
                      onMouseEnter={() => setHovering((h) => ({ ...h, [cat.key]: v }))}
                      onMouseLeave={() => setHovering((h) => ({ ...h, [cat.key]: null }))}
                      disabled={saving}
                      aria-pressed={isSelected}
                      aria-label={`${cat.label} ${v} out of 10`}
                      className={`${boxStyles.scoreButton} ${
                        isSelected
                          ? `${boxStyles.scoreButtonActive} text-black scale-105`
                          : ""
                      }`}
                      style={
                        isSelected
                          ? { backgroundColor: "#10b981", borderColor: "#10b981" }
                          : isPreview
                            ? { borderColor: scoreColor(v) }
                            : undefined
                      }
                    >
                      {v}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {(hasAny || isSubScoreMode || dirty) && (
        <div className={`mt-4 pt-3 ${boxStyles.rowDivider}`}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className={boxStyles.tinyMuted}>
              Overall = average of your sub-scores
            </span>
            {dirty && (
              <span className="text-[10px] font-semibold text-[#f59e0b]">Unsaved changes</span>
            )}
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleClearAll}
              disabled={saving}
              className={boxStyles.clearButton}
            >
              Clear rating
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave || saving}
              className={boxStyles.saveButton}
            >
              {saving ? "Saving…" : "Save rating"}
            </button>
          </div>
          {!allRated && hasAny && (
            <p className={`mt-2 text-right ${boxStyles.tinyMuted}`}>
              Rate all 5 categories to save.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
