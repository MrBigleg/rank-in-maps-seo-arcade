export type GamePhase =
  | "title"
  | "playing"
  | "lifeLost"
  | "waveClear"
  | "gameOver";

export type CustomerKind = "shopper" | "diner" | "client";

export type CustomerState = "marching" | "pushedBack";

export interface LaneConfig {
  index: number;
  tierLabel: string;
  tierBadge: string;
  y: number; // Counter top Y coordinate in 480x360 canvas
  leftX: number; // Left doorway edge (perspective)
  rightX: number; // Right tap station edge (perspective)
  accentColor: string;
}

export interface Customer {
  id: number;
  lane: number;
  kind: CustomerKind;
  x: number;
  speed: number;
  state: CustomerState;
  animTimer: number;
  points: number;
  impatientLevel: number; // 0..1 based on progress across lane
  hasDroppedPin: boolean;
}

export interface ReviewMug {
  id: number;
  lane: number;
  x: number;
  speed: number; // Negative (moving left)
  sparkleTimer: number;
}

export interface GoldMapPin {
  id: number;
  lane: number;
  x: number;
  life: number;
  maxLife: number;
  points: number;
  bobPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TeleportFlash {
  lane: number;
  x: number;
  life: number;
  maxLife: number;
}

export interface DoorFlash {
  lane: number;
  timer: number;
}

export interface HighScoreEntry {
  initials: string;
  score: number;
  wave: number;
}

export interface GabrielState {
  lane: number;
  x: number;
  facing: "left" | "right";
  running: boolean;
  pourTimer: number;
  animTimer: number;
  shocked: boolean;
}

export interface GameSnapshot {
  phase: GamePhase;
  score: number;
  highScore: number;
  lives: number;
  wave: number;
  servedInWave: number;
  waveQuota: number;
  combo: number;
  pinsCollected: number;
  lastLossReason: string;
  isNewHighScore: boolean;
}

export interface TapperGameState {
  phase: GamePhase;
  score: number;
  lives: number;
  wave: number;
  servedInWave: number;
  waveQuota: number;
  totalSpawnedInWave: number;
  combo: number;
  comboTimer: number;
  pinsCollected: number;
  time: number;
  phaseTimer: number;
  spawnTimer: number;
  shakeTimer: number;
  shakeIntensity: number;
  flashTimer: number;
  flashColor: string;
  lastLossReason: string;
  shatterLane: number | null;
  shatterX: number;
  gabriel: GabrielState;
  customers: Customer[];
  mugs: ReviewMug[];
  pins: GoldMapPin[];
  particles: Particle[];
  popups: FloatingText[];
  teleportFlashes: TeleportFlash[];
  doorFlashes: DoorFlash[];
  nextEntityId: number;
}

// 480x360 crisp 4:3 arcade CRT resolution
export const CANVAS_W = 480;
export const CANVAS_H = 360;

// 1983 Dark Navy, Teal & Gold Arcade Palette
export const PALETTE = {
  bgDeep: "#050b18",
  navyDark: "#0a162e",
  navyMid: "#122447",
  navyLight: "#1e3a6e",
  tealDark: "#0b4f5c",
  tealMid: "#0d9488",
  tealBright: "#2dd4bf",
  tealGlow: "#99f6e4",
  goldDark: "#92400e",
  goldMid: "#d97706",
  goldBright: "#fbbf24",
  goldGlow: "#fef08a",
  cream: "#f8fafc",
  muted: "#94a3b8",
  danger: "#ef4444",
  dangerGlow: "#fca5a5",
  coral: "#fb7185",
  woodDark: "#1b2845",
  woodTop: "#274060",
  woodHighlight: "#385b85",
  skin: "#f6c9a0",
  skinShadow: "#d49a6a",
  hair: "#1e1b2e",
} as const;

// 4 Horizontal Google Maps Ranking Tier Counter Lanes
// Classic 1983 Tapper subtle perspective widening top -> bottom
export const LANES: readonly LaneConfig[] = [
  {
    index: 0,
    tierLabel: "3-PACK",
    tierBadge: "#1",
    y: 102,
    leftX: 74,
    rightX: 404,
    accentColor: PALETTE.goldBright,
  },
  {
    index: 1,
    tierLabel: "MAP PACK",
    tierBadge: "#2",
    y: 168,
    leftX: 60,
    rightX: 418,
    accentColor: PALETTE.tealBright,
  },
  {
    index: 2,
    tierLabel: "LOCAL",
    tierBadge: "#3",
    y: 236,
    leftX: 46,
    rightX: 432,
    accentColor: PALETTE.tealMid,
  },
  {
    index: 3,
    tierLabel: "PAGE 2+",
    tierBadge: "#4",
    y: 306,
    leftX: 32,
    rightX: 446,
    accentColor: "#38bdf8",
  },
];

export const GABRIEL_RUN_SPEED = 215; // px/sec along counter
export const MUG_SLIDE_SPEED = 315; // px/sec right -> left
export const PUSHBACK_SPEED = 330; // px/sec pushed back left
export const POUR_COOLDOWN = 0.17; // seconds
export const PIN_LIFETIME = 8.5; // seconds
export const MAX_LIVES = 3;
