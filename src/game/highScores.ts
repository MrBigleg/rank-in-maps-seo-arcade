import type { HighScoreEntry } from "./types";

const HIGH_SCORES_STORAGE_KEY = "rankinmaps:tapper:highscores:v1";

export const DEFAULT_HIGH_SCORES: readonly HighScoreEntry[] = [
  { initials: "GAB", score: 12500, wave: 5 },
  { initials: "MAP", score: 8400, wave: 4 },
  { initials: "SEO", score: 5600, wave: 3 },
  { initials: "PIN", score: 3200, wave: 2 },
  { initials: "TOP", score: 1500, wave: 1 },
];

export function loadHighScores(): HighScoreEntry[] {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return [...DEFAULT_HIGH_SCORES];
    }
    const raw = window.localStorage.getItem(HIGH_SCORES_STORAGE_KEY);
    if (!raw) return [...DEFAULT_HIGH_SCORES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...DEFAULT_HIGH_SCORES];
    }
    const cleaned: HighScoreEntry[] = parsed
      .filter(
        (item): item is HighScoreEntry =>
          item &&
          typeof item.initials === "string" &&
          typeof item.score === "number" &&
          Number.isFinite(item.score)
      )
      .map((item) => ({
        initials: item.initials.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3) || "GAB",
        score: Math.max(0, Math.floor(item.score)),
        wave: Math.max(1, Math.floor(Number(item.wave) || 1)),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return cleaned.length > 0 ? cleaned : [...DEFAULT_HIGH_SCORES];
  } catch {
    return [...DEFAULT_HIGH_SCORES];
  }
}

export function saveHighScores(entries: HighScoreEntry[]): HighScoreEntry[] {
  const sorted = [...entries]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(
        HIGH_SCORES_STORAGE_KEY,
        JSON.stringify(sorted)
      );
    }
  } catch {
    // ignore storage errors
  }
  return sorted;
}

export function qualifiesForHighScore(
  score: number,
  entries: HighScoreEntry[]
): boolean {
  if (score <= 0) return false;
  if (entries.length < 5) return true;
  return score > entries[entries.length - 1].score;
}

export function recordHighScore(
  initials: string,
  score: number,
  wave: number
): HighScoreEntry[] {
  const existing = loadHighScores();
  const cleanInitials =
    initials.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3).padEnd(3, "A");
  const updated = [...existing, { initials: cleanInitials, score, wave }];
  return saveHighScores(updated);
}
