/**
 * Convex Cross-Game Leaderboard & Academy Unlock Progress Client
 *
 * Schema fields match docs/ARCADE_ROADMAP.md:
 *   { userId, agentTag, gameId, score, academyModule, wave, createdAt }
 *
 * Automatically posts/queries live Convex HTTP API when VITE_CONVEX_URL is set,
 * and falls back seamlessly to localStorage when running locally without Convex.
 */

import { getGameMeta, type GameId } from "../games/catalog";

export interface ConvexLeaderboardEntry {
  id: string;
  userId: string;
  agentTag: string;
  gameId: GameId;
  score: number;
  academyModule: number;
  wave: number;
  createdAt: number;
}

const SCORES_STORAGE_KEY = "rankinmaps:convex:scores:v2";
const UNLOCKS_STORAGE_KEY = "rankinmaps:academy:unlocked:v1";
const USER_ID_STORAGE_KEY = "rankinmaps:arcade:userid";

const SEED_ENTRIES: readonly ConvexLeaderboardEntry[] = [
  {
    id: "seed-tap-1",
    userId: "agent-gabriel",
    agentTag: "GAB",
    gameId: "tapper",
    score: 12500,
    academyModule: 1,
    wave: 5,
    createdAt: 1700000001000,
  },
  {
    id: "seed-pap-1",
    userId: "agent-gabriel",
    agentTag: "GAB",
    gameId: "paperboy",
    score: 9800,
    academyModule: 2,
    wave: 4,
    createdAt: 1700000002000,
  },
  {
    id: "seed-tap-2",
    userId: "agent-map",
    agentTag: "MAP",
    gameId: "tapper",
    score: 8400,
    academyModule: 1,
    wave: 4,
    createdAt: 1700000003000,
  },
  {
    id: "seed-pap-2",
    userId: "agent-nap",
    agentTag: "NAP",
    gameId: "paperboy",
    score: 6450,
    academyModule: 2,
    wave: 3,
    createdAt: 1700000004000,
  },
  {
    id: "seed-tap-3",
    userId: "agent-seo",
    agentTag: "SEO",
    gameId: "tapper",
    score: 5600,
    academyModule: 1,
    wave: 3,
    createdAt: 1700000005000,
  },
  {
    id: "seed-pap-3",
    userId: "agent-cit",
    agentTag: "CIT",
    gameId: "paperboy",
    score: 4200,
    academyModule: 2,
    wave: 2,
    createdAt: 1700000006000,
  },
  {
    id: "seed-tap-4",
    userId: "agent-pin",
    agentTag: "PIN",
    gameId: "tapper",
    score: 3200,
    academyModule: 1,
    wave: 2,
    createdAt: 1700000007000,
  },
  {
    id: "seed-pap-4",
    userId: "agent-bmx",
    agentTag: "BMX",
    gameId: "paperboy",
    score: 2650,
    academyModule: 2,
    wave: 2,
    createdAt: 1700000008000,
  },
  {
    id: "seed-tap-5",
    userId: "agent-top",
    agentTag: "TOP",
    gameId: "tapper",
    score: 1500,
    academyModule: 1,
    wave: 1,
    createdAt: 1700000009000,
  },
  {
    id: "seed-pap-5",
    userId: "agent-loc",
    agentTag: "LOC",
    gameId: "paperboy",
    score: 1400,
    academyModule: 2,
    wave: 1,
    createdAt: 1700000010000,
  },
];

function getConvexUrl(): string {
  const url = (import.meta.env.VITE_CONVEX_URL || "").trim();
  return url.replace(/\/$/, "");
}

export function isConvexLive(): boolean {
  return Boolean(getConvexUrl());
}

export function getOrCreateUserId(): string {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      let uid = window.localStorage.getItem(USER_ID_STORAGE_KEY);
      if (!uid) {
        uid = `agent-${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem(USER_ID_STORAGE_KEY, uid);
      }
      return uid;
    }
  } catch {
    // ignore
  }
  return "agent-local";
}

function readAllLocalScores(): ConvexLeaderboardEntry[] {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return [...SEED_ENTRIES];
    }
    const raw = window.localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) return [...SEED_ENTRIES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...SEED_ENTRIES];
    }
    return parsed as ConvexLeaderboardEntry[];
  } catch {
    return [...SEED_ENTRIES];
  }
}

function writeAllLocalScores(entries: ConvexLeaderboardEntry[]): void {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(entries));
    }
  } catch {
    // ignore
  }
}

export function getLeaderboardSync(
  gameId: GameId | "all" = "all",
  limit = 5
): ConvexLeaderboardEntry[] {
  const all = readAllLocalScores();
  const filtered =
    gameId === "all" ? all : all.filter((e) => e.gameId === gameId);
  return [...filtered]
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export async function fetchLeaderboard(
  gameId: GameId | "all" = "all",
  limit = 5
): Promise<ConvexLeaderboardEntry[]> {
  const convexUrl = getConvexUrl();
  if (convexUrl) {
    try {
      const res = await fetch(`${convexUrl}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: "arcadeScores:topScores",
          args: { gameId, limit },
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { value?: ConvexLeaderboardEntry[] };
        if (Array.isArray(json.value) && json.value.length > 0) {
          return json.value.slice(0, limit);
        }
      }
    } catch {
      // Fall back to local cache gracefully
    }
  }
  return getLeaderboardSync(gameId, limit);
}

export function qualifiesForLeaderboard(
  gameId: GameId,
  score: number,
  limit = 5
): boolean {
  if (score <= 0) return false;
  const board = getLeaderboardSync(gameId, limit);
  if (board.length < limit) return true;
  return score > board[board.length - 1].score;
}

export async function submitLeaderboardScore(input: {
  agentTag: string;
  gameId: GameId;
  score: number;
  wave: number;
}): Promise<ConvexLeaderboardEntry[]> {
  const meta = getGameMeta(input.gameId);
  const cleanTag =
    input.agentTag
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 3)
      .padEnd(3, "A") || "GAB";

  const record: ConvexLeaderboardEntry = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: getOrCreateUserId(),
    agentTag: cleanTag,
    gameId: input.gameId,
    score: Math.max(0, Math.floor(input.score)),
    academyModule: meta.academyModule,
    wave: Math.max(1, Math.floor(input.wave)),
    createdAt: Date.now(),
  };

  // Persist locally immediately
  const existing = readAllLocalScores();
  const next = [...existing, record]
    .sort((a, b) => b.score - a.score)
    .slice(0, 60);
  writeAllLocalScores(next);

  // Sync to Convex if configured
  const convexUrl = getConvexUrl();
  if (convexUrl) {
    try {
      await fetch(`${convexUrl}/api/mutation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: "arcadeScores:submitScore",
          args: {
            userId: record.userId,
            agentTag: record.agentTag,
            gameId: record.gameId,
            score: record.score,
            academyModule: record.academyModule,
            wave: record.wave,
          },
        }),
      });
    } catch {
      // Local store already persisted
    }
  }

  return getLeaderboardSync(input.gameId, 5);
}

// === ACADEMY MODULE UNLOCK PROGRESSION ===
// Modules 1 & 2 unlocked by default so both built games (Tapper & Paperboy) are immediately playable
export function getUnlockedModules(): number[] {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(UNLOCKS_STORAGE_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length > 0) {
          const set = new Set<number>([1, 2, ...arr.map(Number).filter((n) => n >= 1 && n <= 12)]);
          return Array.from(set).sort((a, b) => a - b);
        }
      }
    }
  } catch {
    // ignore
  }
  return [1, 2];
}

export function unlockAcademyModule(moduleNumber: number): number[] {
  const current = new Set(getUnlockedModules());
  if (moduleNumber >= 1 && moduleNumber <= 12) {
    current.add(moduleNumber);
  }
  const sorted = Array.from(current).sort((a, b) => a - b);
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(UNLOCKS_STORAGE_KEY, JSON.stringify(sorted));
    }
  } catch {
    // ignore
  }
  return sorted;
}
