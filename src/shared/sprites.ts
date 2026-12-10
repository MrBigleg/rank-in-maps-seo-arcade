import { PALETTE } from "./palette";

export type SpriteGrid = readonly string[];

export const BASE_CHAR_COLOR_MAP: Record<string, string> = {
  // Outlines & Neutrals
  K: "#030712",
  W: PALETTE.cream,
  S: PALETTE.skin,
  s: PALETTE.skinShadow,
  H: PALETTE.hair,
  B: "#475569",
  g: "#94a3b8",
  // Navy suit & cabinet tones
  N: PALETTE.navyDark,
  n: PALETTE.navyMid,
  L: PALETTE.navyLight,
  // Teal accents
  T: PALETTE.tealDark,
  t: PALETTE.tealMid,
  C: PALETTE.tealBright,
  c: PALETTE.tealGlow,
  // Gold / 5-Star accents
  D: PALETTE.goldDark,
  G: PALETTE.goldMid,
  Y: PALETTE.goldBright,
  y: PALETTE.goldGlow,
  // Semantic / character colors
  R: PALETTE.danger,
  r: PALETTE.coral,
  M: "#7c3aed",
  m: "#a78bfa",
  O: "#ea580c",
  o: "#fdba74",
  E: "#0284c7",
  e: "#7dd3fc",
  V: PALETTE.emerald,
  v: PALETTE.emeraldGlow,
};

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  grid: SpriteGrid,
  x: number,
  y: number,
  scale = 2,
  options?: {
    flipX?: boolean;
    overrideMap?: Record<string, string>;
    alpha?: number;
  }
): void {
  const flipX = options?.flipX ?? false;
  const overrides = options?.overrideMap;
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;
  const startX = Math.round(x);
  const startY = Math.round(y);

  if (options?.alpha !== undefined) {
    ctx.save();
    ctx.globalAlpha = options.alpha;
  }

  for (let row = 0; row < rows; row++) {
    const line = grid[row];
    for (let col = 0; col < cols; col++) {
      const ch = line[col];
      if (!ch || ch === "." || ch === " ") continue;
      const color = (overrides && overrides[ch]) || BASE_CHAR_COLOR_MAP[ch];
      if (!color) continue;
      const drawCol = flipX ? cols - 1 - col : col;
      ctx.fillStyle = color;
      const px0 = Math.floor(startX + drawCol * scale);
      const py0 = Math.floor(startY + row * scale);
      const px1 = Math.floor(startX + (drawCol + 1) * scale);
      const py1 = Math.floor(startY + (row + 1) * scale);
      ctx.fillRect(px0, py0, Math.max(1, px1 - px0), Math.max(1, py1 - py0));
    }
  }

  if (options?.alpha !== undefined) {
    ctx.restore();
  }
}

// Shared Icons across the entire Rank-in-Maps Arcade
export const STAR_ICON: SpriteGrid = [
  "...Y...",
  "..YyY..",
  "YYyWyYY",
  ".YYYYY.",
  "..YYY..",
  ".YY.YY.",
  "Y.....Y",
];

export const LIFE_ICON: SpriteGrid = [
  "..KKKK..",
  ".KYYYYK.",
  "KYyWWyYK",
  "KYYKKYYK",
  "KYYCCYYK",
  ".KGGGGK.",
  "..KDDK..",
  "...KK...",
];

export const GOLD_MAP_PIN_1: SpriteGrid = [
  "..KKKKK..",
  ".KYYYYYK.",
  "KYyWWYyYK",
  "KYYKKKYYK",
  "KYYKCKYYK",
  "KYYKKKYYK",
  "KGGYYYGGK",
  ".KGGYGGK.",
  "..KGGGK..",
  "...KDK...",
  "....K....",
  "..y...y..",
];

export const GOLD_MAP_PIN_2: SpriteGrid = [
  "..KKKKK..",
  ".KYyYyYK.",
  "KYYWWYYYK",
  "KYYKKKYYK",
  "KYYKyKYYK",
  "KYYKKKYYK",
  "KGGYYYGGK",
  ".KGGYGGK.",
  "..KGGGK..",
  "...KDK...",
  "....K....",
  ".y.....y.",
];
