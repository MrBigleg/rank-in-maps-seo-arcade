import type { GenreName } from "../card/presets";
import type { GameId } from "../games/catalog";
import { getGameMeta } from "../games/catalog";
import { C, getGenreSprites, marqueeArt, sideArt } from "./houseSkins";
import type { MockGameKey } from "../stage/attract";

export interface CabinetGameSkin {
  gameId: GameId;
  marquee: HTMLCanvasElement;
  side: HTMLCanvasElement;
  trim: string;
  body: string;
  btn: string;
  buttons: [string, string];
  mockKey: MockGameKey;
  genre: GenreName;
  accentHex: string;
}

function makeSpriteFromRows(
  rows: string[],
  palette: Record<string, string>
): HTMLCanvasElement {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  if (typeof document === "undefined") {
    return { width: w, height: h } as unknown as HTMLCanvasElement;
  }
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = palette[row[x]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  return c;
}

let customSprites: {
  mug: HTMLCanvasElement;
  pin: HTMLCanvasElement;
} | null = null;

function getCustomSprites() {
  if (customSprites) return customSprites;

  // 12x12 glowing 5-Star Review Mug for Tapper
  const mug = makeSpriteFromRows(
    [
      "..CCCCCCCC..",
      ".CYYYYYYYYC.",
      ".CYYCYYCYYC.",
      ".COOOOOOOOC.",
      ".COYOOYOOCC.",
      ".COOOOOOOC.C",
      ".COOOYOOOC.C",
      ".COOOOOOOC.C",
      ".COOOOOOOCC.",
      ".CDDDDDDDDC.",
      "..TTTTTTTT..",
      "..TTTTTTTT..",
    ],
    {
      C: C.cream,
      Y: C.yellow,
      O: C.orange,
      D: C.brown,
      T: C.teal,
    }
  );

  // 12x12 Gold Map Pin for Paperboy & Maps-themed cabinets
  const pin = makeSpriteFromRows(
    [
      "....YYYY....",
      "..YYYYYYYY..",
      ".YYCCCCCCYY.",
      ".YYCBBBBCCY.",
      ".YYCBBBBCCY.",
      ".YYCCCCCCYY.",
      "..YYYYYYYY..",
      "...YYOOYY...",
      "....YOYY....",
      ".....YY.....",
      "....TTTT....",
      "..TTTTTTTT..",
    ],
    {
      Y: C.yellow,
      O: C.orange,
      C: C.cream,
      B: C.blue,
      T: C.teal,
    }
  );

  customSprites = { mug, pin };
  return customSprites;
}

interface SkinBlueprint {
  marqueeTitle: string;
  sideTitle: [string, string?];
  sub: string;
  marqueeBg: string[];
  marqueeGrad: [string, string];
  sideBg: string[];
  sun: [number, number, number, number?];
  sunCols: [string, string];
  hills: Array<[number, number, string, string | null, number]>;
  stripes: string[];
  trim: string;
  body: string;
  btn: string;
  buttons: [string, string];
  mockKey: MockGameKey;
  genre: GenreName;
  heroKind: "mug" | "pin" | GenreName;
  accentHex: string;
}

const SKIN_BLUEPRINTS: Record<GameId, SkinBlueprint> = {
  tapper: {
    marqueeTitle: "5-STAR TAPPER",
    sideTitle: ["5-STAR", "TAPPER"],
    sub: "RANK-IN-MAPS.COM",
    marqueeBg: [C.dnavy, C.navy, C.teal],
    marqueeGrad: [C.yellow, C.orange],
    sideBg: [C.dnavy, C.navy, C.teal],
    sun: [50, 62, 24, 3],
    sunCols: [C.yellow, C.orange],
    hills: [
      [132, 8, C.teal, C.blue, 0.5],
      [152, 6, C.dnavy, C.yellow, 2.2],
    ],
    stripes: [C.yellow, C.blue, C.teal],
    trim: C.yellow,
    body: C.dnavy,
    btn: C.blue,
    buttons: [C.yellow, C.blue],
    mockKey: "cake",
    genre: "breakout",
    heroKind: "mug",
    accentHex: "#FFEC27",
  },
  paperboy: {
    marqueeTitle: "MAPS PAPERBOY",
    sideTitle: ["MAPS", "PAPERBOY"],
    sub: "CITATIONS & NAP",
    marqueeBg: [C.navy, C.teal, C.green],
    marqueeGrad: [C.cream, C.yellow],
    sideBg: [C.dnavy, C.teal, C.blue],
    sun: [72, 46, 18, 2],
    sunCols: [C.yellow, C.cream],
    hills: [
      [126, 9, C.green, C.lime, 1.1],
      [150, 5, C.dnavy, C.yellow, 3.0],
    ],
    stripes: [C.lime, C.yellow, C.blue],
    trim: C.blue,
    body: C.dnavy,
    btn: C.yellow,
    buttons: [C.lime, C.yellow],
    mockKey: "fox",
    genre: "runner",
    heroKind: "pin",
    accentHex: "#29ADFF",
  },
  qbert: {
    marqueeTitle: "GEO-GRID Q*BERT",
    sideTitle: ["GEO-GRID", "Q*BERT"],
    sub: "MOD 03 • LOCKED",
    marqueeBg: [C.dplum, C.plum, C.orange],
    marqueeGrad: [C.yellow, C.peach],
    sideBg: [C.dnavy, C.dplum, C.plum],
    sun: [50, 56, 22, 4],
    sunCols: [C.orange, C.yellow],
    hills: [
      [134, 10, C.plum, C.orange, 0.9],
      [156, 7, C.dnavy, C.lime, 2.4],
    ],
    stripes: [C.orange, C.yellow, C.lime],
    trim: C.orange,
    body: C.dplum,
    btn: C.lime,
    buttons: [C.orange, C.lime],
    mockKey: "slime",
    genre: "platformer",
    heroKind: "pin",
    accentHex: "#FFA300",
  },
  defender: {
    marqueeTitle: "SPAM DEFENDER",
    sideTitle: ["SPAM", "DEFENDER"],
    sub: "MOD 04 • SKYLINE",
    marqueeBg: [C.black, C.dnavy, C.plum],
    marqueeGrad: [C.blue, C.cream],
    sideBg: [C.black, C.dnavy, C.navy],
    sun: [30, 50, 18, 2],
    sunCols: [C.blue, C.cream],
    hills: [
      [130, 12, C.navy, C.blue, 1.6],
      [154, 6, C.dnavy, C.red, 3.5],
    ],
    stripes: [C.blue, C.red, C.yellow],
    trim: C.blue,
    body: C.dnavy,
    btn: C.red,
    buttons: [C.blue, C.red],
    mockKey: "comet",
    genre: "shooter",
    heroKind: "shooter",
    accentHex: "#29ADFF",
  },
  donkeykong: {
    marqueeTitle: "FRANCHISE KONG",
    sideTitle: ["FRANCHISE", "KONG"],
    sub: "MOD 05 • TOWER",
    marqueeBg: [C.dbrown, C.rust, C.orange],
    marqueeGrad: [C.yellow, C.cream],
    sideBg: [C.dnavy, C.rust, C.crimson],
    sun: [50, 58, 22, 3],
    sunCols: [C.yellow, C.red],
    hills: [
      [132, 9, C.rust, C.orange, 0.3],
      [155, 7, C.dbrown, C.yellow, 2.7],
    ],
    stripes: [C.red, C.orange, C.yellow],
    trim: C.red,
    body: C.dbrown,
    btn: C.yellow,
    buttons: [C.red, C.yellow],
    mockKey: "slime",
    genre: "platformer",
    heroKind: "platformer",
    accentHex: "#FF004D",
  },
  frogger: {
    marqueeTitle: "MAPS FROGGER",
    sideTitle: ["MAPS", "FROGGER"],
    sub: "MOD 06 • ROUTES",
    marqueeBg: [C.dnavy, C.teal, C.green],
    marqueeGrad: [C.lime, C.yellow],
    sideBg: [C.dnavy, C.teal, C.green],
    sun: [50, 54, 20, 2],
    sunCols: [C.lime, C.yellow],
    hills: [
      [128, 10, C.green, C.lime, 1.4],
      [154, 6, C.dnavy, C.blue, 3.2],
    ],
    stripes: [C.lime, C.blue, C.yellow],
    trim: C.lime,
    body: C.dnavy,
    btn: C.yellow,
    buttons: [C.lime, C.blue],
    mockKey: "fox",
    genre: "runner",
    heroKind: "runner",
    accentHex: "#00E436",
  },
  pacman: {
    marqueeTitle: "RADIUS PAC-MAN",
    sideTitle: ["RADIUS", "PAC-MAN"],
    sub: "MOD 07 • SWEEP",
    marqueeBg: [C.black, C.dnavy, C.navy],
    marqueeGrad: [C.yellow, C.lyellow],
    sideBg: [C.black, C.dnavy, C.navy],
    sun: [50, 62, 22, 3],
    sunCols: [C.yellow, C.orange],
    hills: [
      [136, 8, C.navy, C.blue, 2.0],
      [156, 5, C.dnavy, C.yellow, 0.7],
    ],
    stripes: [C.yellow, C.blue, C.pink],
    trim: C.yellow,
    body: C.dnavy,
    btn: C.pink,
    buttons: [C.yellow, C.pink],
    mockKey: "moth",
    genre: "maze",
    heroKind: "maze",
    accentHex: "#FFEC27",
  },
  digdug: {
    marqueeTitle: "SCHEMA DIG DUG",
    sideTitle: ["SCHEMA", "DIG DUG"],
    sub: "MOD 08 • AUDIT",
    marqueeBg: [C.dnavy, C.brown, C.orange],
    marqueeGrad: [C.cream, C.yellow],
    sideBg: [C.dnavy, C.teal, C.brown],
    sun: [68, 48, 19, 3],
    sunCols: [C.orange, C.yellow],
    hills: [
      [124, 11, C.brown, C.orange, 0.8],
      [152, 6, C.dbrown, C.yellow, 2.5],
    ],
    stripes: [C.orange, C.blue, C.yellow],
    trim: C.orange,
    body: C.dbrown,
    btn: C.blue,
    buttons: [C.orange, C.blue],
    mockKey: "cake",
    genre: "breakout",
    heroKind: "breakout",
    accentHex: "#FFA300",
  },
  centipede: {
    marqueeTitle: "REVIEW CENTIPEDE",
    sideTitle: ["REVIEW", "CENTIPEDE"],
    sub: "MOD 09 • SHIELD",
    marqueeBg: [C.dplum, C.plum, C.crimson],
    marqueeGrad: [C.pink, C.yellow],
    sideBg: [C.dnavy, C.dplum, C.plum],
    sun: [50, 56, 21, 3],
    sunCols: [C.pink, C.yellow],
    hills: [
      [130, 10, C.plum, C.pink, 1.9],
      [154, 6, C.dnavy, C.lime, 3.1],
    ],
    stripes: [C.pink, C.lime, C.yellow],
    trim: C.pink,
    body: C.dplum,
    btn: C.lime,
    buttons: [C.pink, C.lime],
    mockKey: "dodger",
    genre: "dodger",
    heroKind: "dodger",
    accentHex: "#FF77A8",
  },
  burgertime: {
    marqueeTitle: "GBP BURGERTIME",
    sideTitle: ["GBP", "BURGER"],
    sub: "MOD 10 • LOCKED",
    marqueeBg: [C.dbrown, C.rust, C.orange],
    marqueeGrad: [C.yellow, C.peach],
    sideBg: [C.dplum, C.rust, C.orange],
    sun: [50, 58, 20, 2],
    sunCols: [C.yellow, C.orange],
    hills: [
      [134, 8, C.brown, C.yellow, 1.1],
      [156, 6, C.dbrown, C.lime, 2.8],
    ],
    stripes: [C.yellow, C.orange, C.lime],
    trim: C.orange,
    body: C.dbrown,
    btn: C.yellow,
    buttons: [C.orange, C.yellow],
    mockKey: "cake",
    genre: "platformer",
    heroKind: "pin",
    accentHex: "#FFA300",
  },
  joust: {
    marqueeTitle: "PIN JOUST",
    sideTitle: ["MAP PIN", "JOUST"],
    sub: "MOD 11 • LOCKED",
    marqueeBg: [C.dnavy, C.plum, C.crimson],
    marqueeGrad: [C.yellow, C.blue],
    sideBg: [C.dnavy, C.navy, C.plum],
    sun: [44, 52, 22, 3],
    sunCols: [C.yellow, C.pink],
    hills: [
      [132, 11, C.plum, C.pink, 0.4],
      [156, 6, C.dnavy, C.yellow, 2.2],
    ],
    stripes: [C.yellow, C.pink, C.blue],
    trim: C.yellow,
    body: C.dplum,
    btn: C.pink,
    buttons: [C.yellow, C.pink],
    mockKey: "comet",
    genre: "shooter",
    heroKind: "pin",
    accentHex: "#FFEC27",
  },
  robotron: {
    marqueeTitle: "AI ROBOTRON",
    sideTitle: ["AI", "ROBOTRON"],
    sub: "MOD 12 • LOCKED",
    marqueeBg: [C.black, C.dnavy, C.teal],
    marqueeGrad: [C.lime, C.blue],
    sideBg: [C.black, C.dnavy, C.teal],
    sun: [50, 56, 22, 3],
    sunCols: [C.blue, C.lime],
    hills: [
      [132, 9, C.teal, C.lime, 1.7],
      [154, 6, C.dnavy, C.red, 3.3],
    ],
    stripes: [C.lime, C.blue, C.red],
    trim: C.lime,
    body: C.dnavy,
    btn: C.blue,
    buttons: [C.lime, C.red],
    mockKey: "dodger",
    genre: "dodger",
    heroKind: "shooter",
    accentHex: "#00E436",
  },
};

const skinCache = new Map<GameId, CabinetGameSkin>();

export function getCabinetSkinForGame(gameId: GameId): CabinetGameSkin {
  const cached = skinCache.get(gameId);
  if (cached) return cached;

  const bp = SKIN_BLUEPRINTS[gameId] || SKIN_BLUEPRINTS.tapper;
  const meta = getGameMeta(gameId);
  const genreSprites = getGenreSprites();
  const custom = getCustomSprites();

  const hero =
    bp.heroKind === "mug"
      ? custom.mug
      : bp.heroKind === "pin"
      ? custom.pin
      : genreSprites[bp.heroKind];

  const marquee = marqueeArt({
    title: bp.marqueeTitle,
    bg: bp.marqueeBg,
    grad: bp.marqueeGrad,
    outline: C.dbrown,
    shadow: bp.trim,
    hero,
    deco: C.cream,
  });

  const side = sideArt({
    bg: bp.sideBg,
    sun: bp.sun,
    sunCols: bp.sunCols,
    hills: bp.hills,
    stripes: bp.stripes,
    hero,
    heroScale: bp.heroKind === "mug" || bp.heroKind === "pin" ? 4 : 4,
    title: bp.sideTitle,
    sub: meta.built ? bp.sub : `MOD ${String(meta.academyModule).padStart(2, "0")} • SOON`,
    deco: C.cream,
  });

  const skin: CabinetGameSkin = {
    gameId,
    marquee,
    side,
    trim: bp.trim,
    body: bp.body,
    btn: bp.btn,
    buttons: bp.buttons,
    mockKey: bp.mockKey,
    genre: bp.genre,
    accentHex: bp.accentHex,
  };

  skinCache.set(gameId, skin);
  return skin;
}
