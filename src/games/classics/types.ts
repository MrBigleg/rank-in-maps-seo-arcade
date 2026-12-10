import type { GameId } from "../catalog";

export type ClassicGameId =
  | "defender"
  | "donkeykong"
  | "frogger"
  | "pacman"
  | "digdug"
  | "centipede";

export interface EnginePalette {
  bg: number;
  fg: number;
  accent1: number;
  accent2: number;
  ui: number;
}

export interface ClassicCartCard {
  title: string;
  tagline: string;
  vibe: "cosmic" | "sunset" | "mint" | "candy";
  hero: {
    short: string;
  };
  collectible: string;
  engine_palette: EnginePalette;
  seed?: number;
}

export interface RuntimeInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  a: boolean;
  b: boolean;
  start: boolean;
  pressed: {
    left: boolean;
    right: boolean;
    up: boolean;
    down: boolean;
    a: boolean;
    b: boolean;
    start: boolean;
  };
}

export interface RuntimeSprite {
  readonly w: number;
  readonly h: number;
  readonly _pixels: Uint8Array;
}

export interface RuntimeGfx {
  readonly W: number;
  readonly H: number;
  cls(c?: number): void;
  pset(x: number, y: number, c: number): void;
  rect(x: number, y: number, w: number, h: number, c: number): void;
  rectb(x: number, y: number, w: number, h: number, c: number): void;
  circ(x: number, y: number, r: number, c: number): void;
  circb(x: number, y: number, r: number, c: number): void;
  line(x0: number, y0: number, x1: number, y1: number, c: number): void;
  dither(
    x: number,
    y: number,
    w: number,
    h: number,
    c1: number,
    c2: number,
    level: number
  ): void;
  spr(
    s: RuntimeSprite,
    x: number,
    y: number,
    opts?:
      | boolean
      | {
          flipX?: boolean;
          flipY?: boolean;
          scale?: number;
          flash?: number | boolean;
          outline?: number | boolean;
        }
  ): void;
  text(
    str: string,
    x: number,
    y: number,
    c?: number,
    opts?: {
      scale?: number;
      align?: "left" | "center" | "right";
      shadow?: number | boolean;
      outline?: number | boolean;
    }
  ): void;
}

export interface RuntimeEngine {
  readonly W: number;
  readonly H: number;
  readonly time: number;
  readonly frame: number;
  readonly scoreValue: number;
  readonly livesValue: number;
  rng(): number;
  rngInt(min: number, maxIncl: number): number;
  score(add: number): void;
  lives(n?: number): number;
  gameOver(reason?: string): void;
  sfx(name: string, note?: number): void;
  shake(frames?: number, px?: number): void;
  hud(g?: RuntimeGfx): void;
  sprite(art: string | string[], paletteMap?: Record<string, number>): RuntimeSprite;
}

export interface ClassicCartInstance {
  update(dt: number, input: RuntimeInputState): void;
  draw(g: RuntimeGfx): void;
}

export type ClassicCartCreateFn = (
  engine: RuntimeEngine,
  card: ClassicCartCard,
  gfx?: RuntimeGfx
) => ClassicCartInstance;

export interface ClassicControlLegend {
  keys: Array<{ cap: string; label: string }>;
  actionALabel: string;
  actionBLabel?: string;
}

export interface ClassicCartDefinition {
  gameId: ClassicGameId;
  sourceGame: string;
  card: ClassicCartCard;
  controls: ClassicControlLegend;
  create: ClassicCartCreateFn;
}

export interface CartRunnerCallbacks {
  card?: Record<string, unknown>;
  seed?: number;
  initialSave?: Record<string, number>;
  onSfx?: (ev: { name: string; note: number }) => void;
  onFx?: (ev: { kind: string; intensity: number }) => void;
  onScore?: (ev: { score: number; lives: number }) => void;
  onSave?: (ev: { key: string; value: number }) => void;
  onGameOver?: (ev: { score: number; best: number; reason: string }) => void;
  onError?: (ev: { phase: string; message: string; stack?: string }) => void;
}

export interface CartRunnerState {
  mode: "title" | "playing" | "gameover";
  paused: boolean;
  frame: number;
  time: number;
  score: number;
  best: number;
  lives: number;
  gameOverReason: string;
}

export interface CartRunner {
  setCreateFn(fn: (...args: never[]) => unknown): void;
  startRound(): void;
  stepTick(input?: {
    left?: boolean;
    right?: boolean;
    up?: boolean;
    down?: boolean;
    a?: boolean;
    b?: boolean;
    start?: boolean;
  }): void;
  render(): void;
  writeRgba(targetUint8Array: Uint8ClampedArray | Uint8Array): void;
  getState(): CartRunnerState;
  setPaused(paused: boolean): void;
  reset(): void;
}

export function isClassicGameId(id: GameId): id is ClassicGameId {
  return (
    id === "defender" ||
    id === "donkeykong" ||
    id === "frogger" ||
    id === "pacman" ||
    id === "digdug" ||
    id === "centipede"
  );
}
