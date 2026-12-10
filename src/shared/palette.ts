// Shared 1983 Rank-in-Maps Arcade CRT Resolution & Navy / Teal / Gold Palette

export const CANVAS_W = 480;
export const CANVAS_H = 360;
export const PIXEL_FONT = '"Press Start 2P", monospace';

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
  emerald: "#10b981",
  emeraldGlow: "#6ee7b7",
  asphalt: "#0f172a",
  asphaltLight: "#1e293b",
  grassDark: "#063b3b",
  grassMid: "#0a5753",
  woodDark: "#1b2845",
  woodTop: "#274060",
  woodHighlight: "#385b85",
  skin: "#f6c9a0",
  skinShadow: "#d49a6a",
  hair: "#1e1b2e",
} as const;

export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "left",
  shadowColor?: string
): void {
  ctx.font = `${size}px ${PIXEL_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (shadowColor) {
    ctx.fillStyle = shadowColor;
    ctx.fillText(text, rx + 2, ry + 2);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, rx, ry);
}
