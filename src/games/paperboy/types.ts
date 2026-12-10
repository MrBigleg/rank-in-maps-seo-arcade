import type { StreetRouteData, StreetStop } from "../../lib/mapsClient";

export type PaperboyPhase =
  | "title"
  | "playing"
  | "crashed"
  | "dayClear"
  | "gameOver";

export type HazardKind = "roadblock" | "rogueVan" | "pothole" | "spamDog";

export interface StorefrontEntity {
  id: string;
  stop: StreetStop;
  wy: number; // World distance along street
  mailboxWx: number;
  delivered: "none" | "mailbox" | "porch" | "smashed";
}

export interface CitationProjectile {
  id: number;
  wx: number;
  wy: number;
  vx: number;
  vy: number;
  vz: number;
  z: number; // Height above ground for classic Paperboy arc
  spin: number;
  landed: boolean;
}

export interface StreetHazard {
  id: number;
  kind: HazardKind;
  wx: number;
  wy: number;
  vx: number;
  vy: number; // Street speed along wy
  width: number;
  height: number;
  animTimer: number;
}

export interface CitationBundle {
  id: number;
  wx: number;
  wy: number;
  collected: boolean;
}

export interface PaperboyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

export interface PaperboyPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PaperboySnapshot {
  phase: PaperboyPhase;
  score: number;
  lives: number;
  day: number;
  dayName: string;
  citationsLeft: number;
  deliveredCount: number;
  verifiedTotal: number;
  streak: number;
  streetName: string;
  city: string;
  source: "google-maps" | "arcade-fallback";
  lastCrashReason: string;
}

export interface PaperboyGameState {
  phase: PaperboyPhase;
  route: StreetRouteData;
  score: number;
  lives: number;
  day: number;
  citationsLeft: number;
  deliveredCount: number;
  verifiedTotal: number;
  streak: number;
  time: number;
  phaseTimer: number;
  throwCooldown: number;
  invulnTimer: number;
  shakeTimer: number;
  flashTimer: number;
  flashColor: string;
  lastCrashReason: string;
  // Player BMX coordinates in world space
  playerWx: number;
  playerWy: number;
  playerSpeed: number;
  pedalAnim: number;
  throwAnim: number;
  routeLength: number;
  storefronts: StorefrontEntity[];
  projectiles: CitationProjectile[];
  hazards: StreetHazard[];
  bundles: CitationBundle[];
  particles: PaperboyParticle[];
  popups: PaperboyPopup[];
  nextId: number;
}

export const DAYS_OF_WEEK = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const;

// Isometric Paperboy Street Projection Constants
export const PLAYER_SCREEN_Y = 278;
export const ISO_BASE_X = 112;
export const ISO_SLOPE = 0.34;

// World lateral cross-section bounds
export const WX_PORCH_MIN = 12;
export const WX_MAILBOX = 66;
export const WX_SIDEWALK_MIN = 76;
export const WX_CURB = 122;
export const WX_ROAD_MAX = 236;

export const PAPERBOY_MAX_LIVES = 3;
export const STARTING_CITATIONS = 12;

export function worldToScreen(
  wx: number,
  wy: number,
  playerWy: number
): { x: number; y: number } {
  const dy = wy - playerWy;
  return {
    x: ISO_BASE_X + wx + dy * ISO_SLOPE,
    y: PLAYER_SCREEN_Y - dy,
  };
}
