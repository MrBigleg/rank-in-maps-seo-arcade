import { PALETTE, type CustomerKind } from "./types";

// Pixel sprite helper: renders a compact ASCII matrix at integer pixel coordinates
export type SpriteGrid = readonly string[];

const CHAR_COLOR_MAP: Record<string, string> = {
  // Outlines & Neutrals
  K: "#030712", // Pure dark ink outline
  W: PALETTE.cream, // White/cream highlight
  S: PALETTE.skin, // Skin tone
  s: PALETTE.skinShadow, // Shaded skin
  H: PALETTE.hair, // Dark hair
  B: "#475569", // Slate gray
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
  // Accent / danger / shopper clothes
  R: PALETTE.danger,
  r: PALETTE.coral,
  M: "#7c3aed", // Shopper plum/violet
  m: "#a78bfa",
  O: "#ea580c", // Diner warm amber
  o: "#fdba74",
  E: "#0284c7", // Client sky blue
  e: "#7dd3fc",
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
      const color = (overrides && overrides[ch]) || CHAR_COLOR_MAP[ch];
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

// =============================================================================
// AGENT GABRIEL SPRITES (14x18 @ scale 2 => 28x36 px)
// Sharp navy suit, crisp white collar, electric teal tie, gold map-pin badge
// =============================================================================

export const GABRIEL_IDLE: SpriteGrid = [
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "...KNNWWNNK...",
  "..KNNWCCWNNK..",
  ".KNNNWCCWYNK..",
  ".KSNNWCCWNNK..",
  ".KSNNWCCWNNK..",
  "..KNNNNNNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
];

export const GABRIEL_POUR: SpriteGrid = [
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "..KNNNWWNNK...",
  ".KKNNWCCWNNK..",
  "KSSNNWCCWYNK..",
  "KK.NNWCCWNNK..",
  "...NNWCCWNNK..",
  "..KNNNNNNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
];

export const GABRIEL_RUN_1: SpriteGrid = [
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "...KNNWWNNK...",
  "..KNNWCCWNNK..",
  ".KSNNWCCWYNK..",
  ".KKNNWCCWNSK..",
  "...NNWCCWNKK..",
  "..KNNNNNNNK...",
  ".KNNK...KNNK..",
  "KNNK.....KNNK.",
  "KKK.......KKK.",
  "..............",
  "..............",
];

export const GABRIEL_RUN_2: SpriteGrid = [
  "..............",
  "....KKKKKK....",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSKSSKSSSK..",
  "..KSSSSSSSSK..",
  "...KSSsSSSK...",
  "...KNNWWNNK...",
  "..KNNWCCWNNK..",
  "..KNNWCCWYNK..",
  "..KNNWCCWNNK..",
  "...KNNNNNK....",
  "...KNN.NNK....",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
  "..............",
];

export const GABRIEL_SHOCKED: SpriteGrid = [
  "..Y.KKKKKK.Y..",
  "...KHHHHHHK...",
  "..KHHWWWWWHK..",
  "..KHSSSSSSHK..",
  "..KSWKSKWSSK..",
  "..KSSSKKSSSK..",
  "...KSSKKSSK...",
  ".K.KNNWWNNK.K.",
  "KSKNNWCCWNNKSK",
  ".KKNNWCCWYNKK.",
  "...NNWCCWNN...",
  "...NNWCCWNN...",
  "..KNNNNNNNK...",
  "..KNNK.KNNK...",
  "..KNNK.KNNK...",
  "..KKK...KKK...",
  "..............",
  "..............",
];

// =============================================================================
// GLOWING 5-STAR REVIEW MUG (10x10 @ scale 2 => 20x20 px)
// Frothy golden glowing stein with sparkling 5-star front badge
// =============================================================================

export const REVIEW_MUG_1: SpriteGrid = [
  "..yWWWWy..",
  ".KWWWWWWK.",
  ".KYYYYYYK.",
  ".KYyYYyYKK",
  ".KYYyYYYKK",
  ".KYyYYyYKK",
  ".KGGGGGGKK",
  ".KGGYYGGK.",
  ".KDDDDDDK.",
  "..KKKKKK..",
];

export const REVIEW_MUG_2: SpriteGrid = [
  ".y.WWWW.y.",
  ".KWWWWWWK.",
  ".KYYyYYYK.",
  ".KYYYYYYKK",
  ".KYyWWyYKK",
  ".KYYYYYYKK",
  ".KGGGGGGKK",
  ".KGGyYGGK.",
  ".KDDDDDDK.",
  "..KKKKKK..",
];

// =============================================================================
// GOLD MAP PIN (BONUS TIP) (9x12 @ scale 2 => 18x24 px)
// Gleaming golden teardrop map pin with sparkling jewel center
// =============================================================================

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

// =============================================================================
// IMPATIENT LOCAL CUSTOMERS (13x16 @ scale 2 => 26x32 px)
// 3 archetypes: Shopper (shopping bag), Diner (bistro apron), Client (briefcase)
// =============================================================================

const SHOPPER_WALK_1: SpriteGrid = [
  "...KKKKKK....",
  "..KrrrrrrK...",
  "..KrSSSSrK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KMMMMMMK...",
  ".KMMmMMmMMK..",
  ".KSMMMMMMSKY.",
  ".KKMMMMMMKYYK",
  "..KMMMMMMKYGK",
  "..KnnKKnnKYYK",
  ".KnnK..KnnKK.",
  ".KnnK..KnnK..",
  ".KKK....KKK..",
  ".............",
];

const SHOPPER_WALK_2: SpriteGrid = [
  ".............",
  "...KKKKKK....",
  "..KrrrrrrK...",
  "..KrSSSSrK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KMMMMMMK...",
  ".KMMmMMmMMK..",
  ".KSMMMMMMSKY.",
  ".KKMMMMMMKYYK",
  "..KMMMMMMKYGK",
  "...KnnKnnKYYK",
  "...KnnKnnKK..",
  "..KKK..KKK...",
  ".............",
];

const SHOPPER_HAPPY: SpriteGrid = [
  "...Y.KKKK....",
  "..KrrrrrrK...",
  "..KrSSSSrK...",
  "..KSSKSKSSK..",
  "..KSSWWSSSK..",
  "...KSSsSSK...",
  "..KMMMMMMK...",
  ".KMMmMMmMMK..",
  ".KSMMMMMMSKY.",
  ".KKMMMMMMKYYK",
  "..KMMMMMMKGGK",
  ".KnnK..KnnKK.",
  "KnnK....KnnK.",
  "KKK......KKK.",
  ".............",
  ".............",
];

const DINER_WALK_1: SpriteGrid = [
  "..KWWWWWWK...",
  ".KWWWWWWWWK..",
  "..KOOOOOOK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KOOOOOOK...",
  ".KOoWWWoOOK..",
  ".KSOWWWOSOK..",
  ".KKOWWWOKKK..",
  "..KOWWWOK....",
  "..KnnKKnnK...",
  ".KnnK..KnnK..",
  ".KnnK..KnnK..",
  ".KKK....KKK..",
  ".............",
];

const DINER_WALK_2: SpriteGrid = [
  ".............",
  "..KWWWWWWK...",
  ".KWWWWWWWWK..",
  "..KOOOOOOK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KOOOOOOK...",
  ".KOoWWWoOOK..",
  ".KSOWWWOSOK..",
  ".KKOWWWOKKK..",
  "..KOWWWOK....",
  "...KnnKnnK...",
  "...KnnKnnK...",
  "..KKK..KKK...",
  ".............",
];

const DINER_HAPPY: SpriteGrid = [
  "..YWWWWWWY...",
  ".KWWWWWWWWK..",
  "..KOOOOOOK...",
  "..KSSKSKSSK..",
  "..KSSWWSSSK..",
  "...KSSsSSK...",
  "..KOOOOOOK...",
  ".KOoWWWoOOK..",
  ".KSOWWWOSOK..",
  "..KOWWWOK....",
  "..KOWWWOK....",
  ".KnnK..KnnK..",
  "KnnK....KnnK.",
  "KKK......KKK.",
  ".............",
  ".............",
];

const CLIENT_WALK_1: SpriteGrid = [
  "...KKKKKK....",
  "..KHHHHHHK...",
  "..KHSSSSHK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KEEWWEEK...",
  ".KEEWrrWEEK..",
  ".KSEWrrWESK..",
  ".KKEWrrWEKD..",
  "..KEEEEEEKDDK",
  "..KnnKKnnKDYK",
  ".KnnK..KnnKDK",
  ".KnnK..KnnKK.",
  ".KKK....KKK..",
  ".............",
];

const CLIENT_WALK_2: SpriteGrid = [
  ".............",
  "...KKKKKK....",
  "..KHHHHHHK...",
  "..KHSSSSHK...",
  "..KSSKSKSSK..",
  "..KSSSSSSSK..",
  "...KSSsSSK...",
  "..KEEWWEEK...",
  ".KEEWrrWEEK..",
  ".KSEWrrWESK..",
  ".KKEWrrWEKD..",
  "..KEEEEEEKDDK",
  "...KnnKnnKDYK",
  "...KnnKnnKDK.",
  "..KKK..KKK...",
  ".............",
];

const CLIENT_HAPPY: SpriteGrid = [
  "..Y.KKKK.Y...",
  "..KHHHHHHK...",
  "..KHSSSSHK...",
  "..KSSKSKSSK..",
  "..KSSWWSSSK..",
  "...KSSsSSK...",
  "..KEEWWEEK...",
  ".KEEWrrWEEK..",
  ".KSEWrrWESK..",
  "..KEWrrWEK...",
  "..KEEEEEEK...",
  ".KnnK..KnnK..",
  "KnnK....KnnK.",
  "KKK......KKK.",
  ".............",
  ".............",
];

export function getCustomerSprite(
  kind: CustomerKind,
  frame: number,
  happy: boolean
): SpriteGrid {
  if (kind === "shopper") {
    if (happy) return SHOPPER_HAPPY;
    return frame % 2 === 0 ? SHOPPER_WALK_1 : SHOPPER_WALK_2;
  }
  if (kind === "diner") {
    if (happy) return DINER_HAPPY;
    return frame % 2 === 0 ? DINER_WALK_1 : DINER_WALK_2;
  }
  if (happy) return CLIENT_HAPPY;
  return frame % 2 === 0 ? CLIENT_WALK_1 : CLIENT_WALK_2;
}

// Mini 5-star badge sprite (7x7) for floating review effects
export const STAR_ICON: SpriteGrid = [
  "...Y...",
  "..YyY..",
  "YYyWyYY",
  ".YYYYY.",
  "..YYY..",
  ".YY.YY.",
  "Y.....Y",
];

// Life badge: mini Agent Gabriel lapel pin / mini star-mug (8x8)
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
