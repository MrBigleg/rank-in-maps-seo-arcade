import { PALETTE } from "../../shared/palette";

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
  y: number;
  leftX: number;
  rightX: number;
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
  impatientLevel: number;
  hasDroppedPin: boolean;
}

export interface ReviewMug {
  id: number;
  lane: number;
  x: number;
  speed: number;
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

export interface GabrielState {
  lane: number;
  x: number;
  facing: "left" | "right";
  running: boolean;
  pourTimer: number;
  animTimer: number;
  shocked: boolean;
}

export interface TapperSnapshot {
  phase: GamePhase;
  score: number;
  lives: number;
  wave: number;
  servedInWave: number;
  waveQuota: number;
  combo: number;
  pinsCollected: number;
  lastLossReason: string;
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

export const GABRIEL_RUN_SPEED = 215;
export const MUG_SLIDE_SPEED = 315;
export const PUSHBACK_SPEED = 330;
export const POUR_COOLDOWN = 0.17;
export const PIN_LIFETIME = 8.5;
export const MAX_LIVES = 3;
