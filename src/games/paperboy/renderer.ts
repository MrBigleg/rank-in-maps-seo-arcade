import {
  CANVAS_H,
  CANVAS_W,
  drawPixelText,
  PALETTE,
} from "../../shared/palette";
import { drawPixelSprite, LIFE_ICON } from "../../shared/sprites";
import type { ConvexLeaderboardEntry } from "../../lib/convexLeaderboard";
import {
  BMX_CRASHED,
  BMX_RIDE_1,
  BMX_RIDE_2,
  BMX_THROW,
  CITATION_BUNDLE,
  CITATION_ROLL_1,
  CITATION_ROLL_2,
  MAILBOX_UNVERIFIED,
  MAILBOX_VERIFIED_DELIVERED,
  MAILBOX_VERIFIED_OPEN,
  POTHOLE_SPRITE,
  ROADBLOCK_SPRITE,
  ROGUE_VAN_SPRITE,
  SPAM_DOG_1,
  SPAM_DOG_2,
} from "./sprites";
import {
  DAYS_OF_WEEK,
  worldToScreen,
  WX_CURB,
  WX_ROAD_MAX,
  WX_SIDEWALK_MIN,
  type PaperboyGameState,
  type StorefrontEntity,
} from "./types";

export function renderPaperboyFrame(
  ctx: CanvasRenderingContext2D,
  state: PaperboyGameState,
  highScores: ConvexLeaderboardEntry[]
): void {
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  if (state.shakeTimer > 0) {
    const mag = Math.ceil(6 * (state.shakeTimer / 0.4));
    ctx.translate(
      Math.round((Math.random() - 0.5) * 2 * mag),
      Math.round((Math.random() - 0.5) * 2 * mag)
    );
  }

  if (state.phase === "title") {
    drawPaperboyTitle(ctx, state, highScores);
  } else {
    drawPaperboyStreet(ctx, state, highScores);
  }

  if (state.flashTimer > 0) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = Math.min(0.32, state.flashTimer * 1.1);
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawPaperboyTitle(
  ctx: CanvasRenderingContext2D,
  state: PaperboyGameState,
  highScores: ConvexLeaderboardEntry[]
): void {
  const t = state.time;

  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Diagonal animated road stripes in background
  ctx.strokeStyle = "rgba(20, 184, 166, 0.1)";
  ctx.lineWidth = 2;
  const shift = (t * 36) % 32;
  ctx.beginPath();
  for (let y = -32 + shift; y < CANVAS_H + 32; y += 32) {
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y - 90);
  }
  ctx.stroke();

  // Arcade frame
  ctx.strokeStyle = PALETTE.tealMid;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, CANVAS_W - 16, CANVAS_H - 16);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, CANVAS_W - 28, CANVAS_H - 28);

  // Header Banner
  ctx.fillStyle = PALETTE.navyDark;
  ctx.fillRect(28, 22, CANVAS_W - 56, 72);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 22, CANVAS_W - 56, 72);

  drawPixelText(
    ctx,
    "PAPERBOY: MAPS EDITION",
    CANVAS_W / 2,
    54,
    15,
    PALETTE.goldGlow,
    "center",
    PALETTE.goldDark
  );
  drawPixelText(
    ctx,
    "MODULE 2: CITATIONS & NAP  •  1984 ARCADE",
    CANVAS_W / 2,
    76,
    7.5,
    PALETTE.tealBright,
    "center"
  );

  // Left box: Active Route Info (Google Maps Platform!)
  ctx.fillStyle = "rgba(10, 22, 46, 0.94)";
  ctx.fillRect(28, 104, 232, 138);
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 104, 232, 138);

  const badgeText =
    state.route.source === "google-maps" ? "MAPS API LIVE" : "SIM STREET ROUTE";
  const badgeColor =
    state.route.source === "google-maps"
      ? PALETTE.emeraldGlow
      : PALETTE.goldBright;
  drawPixelText(ctx, badgeText, 144, 121, 7.5, badgeColor, "center");

  drawPixelText(
    ctx,
    state.route.streetName.slice(0, 19),
    144,
    140,
    9,
    PALETTE.cream,
    "center"
  );
  drawPixelText(
    ctx,
    state.route.city.toUpperCase().slice(0, 22),
    144,
    155,
    7,
    PALETTE.tealGlow,
    "center"
  );

  // Preview 3 real stops along the street
  state.route.stops.slice(0, 3).forEach((s, idx) => {
    const y = 177 + idx * 19;
    ctx.fillStyle = s.verified ? PALETTE.tealBright : PALETTE.danger;
    ctx.fillRect(38, y - 7, 6, 6);
    drawPixelText(
      ctx,
      `${s.streetNumber} ${s.name.slice(0, 14)}`,
      50,
      y,
      6.5,
      s.verified ? PALETTE.cream : PALETTE.muted,
      "left"
    );
  });

  // Right box: Legend & BMX Hero preview
  ctx.fillStyle = "rgba(10, 22, 46, 0.94)";
  ctx.fillRect(270, 104, 182, 138);
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(270, 104, 182, 138);

  drawPixelText(ctx, "DELIVER CLEAN NAPs", 361, 121, 7.5, PALETTE.goldBright, "center");

  const rideSprite = Math.floor(t * 6) % 2 === 0 ? BMX_RIDE_1 : BMX_RIDE_2;
  drawPixelSprite(ctx, rideSprite, 398, 134, 2);
  drawPixelSprite(ctx, MAILBOX_VERIFIED_OPEN, 286, 138, 2);
  const tossX = 388 - ((t * 95) % 88);
  const tossY = 148 - Math.sin(((388 - tossX) / 88) * Math.PI) * 16;
  drawPixelSprite(
    ctx,
    Math.floor(t * 10) % 2 === 0 ? CITATION_ROLL_1 : CITATION_ROLL_2,
    tossX,
    tossY,
    1.8
  );

  drawPixelSprite(ctx, ROADBLOCK_SPRITE, 282, 178, 1.4);
  drawPixelText(ctx, "DODGE CLOSED", 312, 191, 6.5, PALETTE.dangerGlow, "left");
  drawPixelSprite(ctx, CITATION_BUNDLE, 286, 206, 1.8);
  drawPixelText(ctx, "+6 NAP REFILL", 312, 220, 6.5, PALETTE.goldGlow, "left");

  const top = highScores[0];
  if (top) {
    drawPixelText(
      ctx,
      `CHAMP: ${top.agentTag} ${String(top.score).padStart(6, "0")}`,
      361,
      236,
      6.5,
      PALETTE.tealBright,
      "center"
    );
  }

  // Controls strip
  ctx.fillStyle = PALETTE.navyMid;
  ctx.fillRect(28, 252, CANVAS_W - 56, 44);
  ctx.strokeStyle = PALETTE.tealMid;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 252, CANVAS_W - 56, 44);

  drawPixelText(
    ctx,
    "LEFT/RT: STEER BMX   UP/DN: FASTER / BRAKE",
    CANVAS_W / 2,
    270,
    7,
    PALETTE.cream,
    "center"
  );
  drawPixelText(
    ctx,
    "SPACEBAR: TOSS CLEAN NAP CITATION TO MAILBOXES!",
    CANVAS_W / 2,
    286,
    7,
    PALETTE.goldBright,
    "center"
  );

  if (Math.floor(t * 2.4) % 2 === 0) {
    drawPixelText(
      ctx,
      "PRESS SPACE OR ENTER TO RIDE",
      CANVAS_W / 2,
      324,
      10,
      PALETTE.goldGlow,
      "center",
      PALETTE.goldDark
    );
  }
  drawPixelText(
    ctx,
    "CHANGE CITY BELOW TO RIDE REAL LOCAL STREETS",
    CANVAS_W / 2,
    344,
    6.5,
    PALETTE.muted,
    "center"
  );
}

function drawPaperboyStreet(
  ctx: CanvasRenderingContext2D,
  state: PaperboyGameState,
  highScores: ConvexLeaderboardEntry[]
): void {
  // Base lawn / dark teal ground
  ctx.fillStyle = PALETTE.grassDark;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Draw isometric street geometry spanning from wy = playerWy - 110 to playerWy + 360
  const wyMin = state.playerWy - 110;
  const wyMax = state.playerWy + 360;

  // Far right grass verge
  drawIsoQuad(ctx, WX_ROAD_MAX, WX_ROAD_MAX + 220, wyMin, wyMax, state.playerWy, "#062c30");
  // Asphalt Street (2 lanes)
  drawIsoQuad(ctx, WX_CURB, WX_ROAD_MAX, wyMin, wyMax, state.playerWy, PALETTE.asphalt);
  // Concrete Sidewalk
  drawIsoQuad(ctx, WX_SIDEWALK_MIN - 8, WX_CURB, wyMin, wyMax, state.playerWy, "#1e2e4f");
  // Curb edge strip (teal/gold highlight)
  drawIsoQuad(ctx, WX_CURB - 4, WX_CURB + 2, wyMin, wyMax, state.playerWy, PALETTE.tealMid);
  // Right street curb
  drawIsoQuad(ctx, WX_ROAD_MAX - 3, WX_ROAD_MAX + 2, wyMin, wyMax, state.playerWy, PALETTE.goldMid);

  // Dashed gold center road lines
  const dashStep = 44;
  const firstDash = Math.floor(wyMin / dashStep) * dashStep;
  for (let wy = firstDash; wy < wyMax; wy += dashStep) {
    drawIsoQuad(
      ctx,
      (WX_CURB + WX_ROAD_MAX) / 2 - 2,
      (WX_CURB + WX_ROAD_MAX) / 2 + 2,
      wy,
      wy + 20,
      state.playerWy,
      PALETTE.goldBright
    );
  }

  // Sidewalk slab joints
  const slabStep = 36;
  const firstSlab = Math.floor(wyMin / slabStep) * slabStep;
  ctx.strokeStyle = "rgba(45, 212, 191, 0.2)";
  ctx.lineWidth = 1;
  for (let wy = firstSlab; wy < wyMax; wy += slabStep) {
    const a = worldToScreen(WX_SIDEWALK_MIN - 8, wy, state.playerWy);
    const b = worldToScreen(WX_CURB - 4, wy, state.playerWy);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Checkered Finish Line banner at routeLength
  if (
    state.routeLength >= wyMin &&
    state.routeLength <= wyMax
  ) {
    const sqCount = 8;
    const roadW = WX_ROAD_MAX - (WX_SIDEWALK_MIN - 8);
    const sqW = roadW / sqCount;
    for (let i = 0; i < sqCount; i++) {
      const col = i % 2 === 0 ? PALETTE.goldGlow : PALETTE.navyDark;
      drawIsoQuad(
        ctx,
        WX_SIDEWALK_MIN - 8 + i * sqW,
        WX_SIDEWALK_MIN - 8 + (i + 1) * sqW,
        state.routeLength,
        state.routeLength + 16,
        state.playerWy,
        col
      );
    }
    const finCenter = worldToScreen(150, state.routeLength + 24, state.playerWy);
    drawPixelText(ctx, "ROUTE FINISH!", finCenter.x, finCenter.y, 9, PALETTE.goldGlow, "center", "#030712");
  }

  // Draw Local Business Storefronts & Mailboxes (sorted far -> near)
  const visibleStops = state.storefronts
    .filter((sf) => sf.wy >= wyMin - 40 && sf.wy <= wyMax + 40)
    .sort((a, b) => b.wy - a.wy);

  for (const sf of visibleStops) {
    drawStorefront(ctx, sf, state.playerWy, state.time);
  }

  // Draw Citation Refill Bundles
  for (const b of state.bundles) {
    if (b.collected || b.wy < wyMin || b.wy > wyMax) continue;
    const scr = worldToScreen(b.wx, b.wy, state.playerWy);
    const bob = Math.round(Math.sin(state.time * 7 + b.id) * 2);
    drawPixelSprite(ctx, CITATION_BUNDLE, scr.x - 10, scr.y - 12 + bob, 2);
  }

  // Draw Street & Sidewalk Hazards (sorted far -> near)
  const visibleHazards = state.hazards
    .filter((h) => h.wy >= wyMin && h.wy <= wyMax)
    .sort((a, b) => b.wy - a.wy);

  for (const h of visibleHazards) {
    const scr = worldToScreen(h.wx, h.wy, state.playerWy);
    if (h.kind === "roadblock") {
      drawPixelSprite(ctx, ROADBLOCK_SPRITE, scr.x - 15, scr.y - 14, 2);
      if (Math.floor(state.time * 6) % 2 === 0) {
        drawPixelText(ctx, "CLOSED", scr.x, scr.y - 18, 5.5, PALETTE.dangerGlow, "center", "#030712");
      }
    } else if (h.kind === "rogueVan") {
      drawPixelSprite(ctx, ROGUE_VAN_SPRITE, scr.x - 14, scr.y - 22, 2);
      drawPixelText(ctx, "ALGO", scr.x, scr.y - 25, 5.5, PALETTE.coral, "center", "#030712");
    } else if (h.kind === "pothole") {
      drawPixelSprite(ctx, POTHOLE_SPRITE, scr.x - 12, scr.y - 6, 2);
      drawPixelText(ctx, "404", scr.x, scr.y - 8, 5.5, PALETTE.dangerGlow, "center", "#030712");
    } else {
      const dogSprite = Math.floor(h.animTimer) % 2 === 0 ? SPAM_DOG_1 : SPAM_DOG_2;
      drawPixelSprite(ctx, dogSprite, scr.x - 10, scr.y - 10, 2, {
        flipX: h.vx < 0,
      });
    }
  }

  // Draw Agent Gabriel on his BMX Bike
  const blinkSkip =
    state.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0;
  if (!blinkSkip) {
    const pScr = worldToScreen(state.playerWx, state.playerWy, state.playerWy);
    // Ground shadow
    ctx.fillStyle = "rgba(3, 7, 18, 0.55)";
    ctx.fillRect(Math.round(pScr.x - 10), Math.round(pScr.y + 8), 20, 5);

    let bmxSprite =
      Math.floor(state.pedalAnim) % 2 === 0 ? BMX_RIDE_1 : BMX_RIDE_2;
    if (state.phase === "crashed") bmxSprite = BMX_CRASHED;
    else if (state.throwAnim > 0) bmxSprite = BMX_THROW;

    drawPixelSprite(ctx, bmxSprite, pScr.x - 14, pScr.y - 20, 2);
  }

  // Draw Flying & Landed Clean NAP Citations
  for (const p of state.projectiles) {
    const scr = worldToScreen(p.wx, p.wy, state.playerWy);
    // Ground shadow
    ctx.fillStyle = "rgba(3, 7, 18, 0.45)";
    ctx.fillRect(Math.round(scr.x - 5), Math.round(scr.y + 2), 10, 3);
    const grid =
      Math.floor(p.spin) % 2 === 0 ? CITATION_ROLL_1 : CITATION_ROLL_2;
    drawPixelSprite(ctx, grid, scr.x - 7, scr.y - 7 - Math.round(p.z), 2);
  }

  // Particles
  for (const pt of state.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0.2, pt.life / pt.maxLife);
    ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Floating popups
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
    drawPixelText(ctx, pop.text, pop.x, pop.y, 7.5, pop.color, "center", "#030712");
  }
  ctx.globalAlpha = 1;

  // Top Arcade HUD bar
  drawPaperboyHud(ctx, state, highScores);

  // Overlays
  if (state.phase === "crashed") {
    drawOverlayBanner(
      ctx,
      state.lives > 0 ? "BMX WIPEOUT!" : "OUT OF BIKES!",
      state.lastCrashReason,
      PALETTE.danger,
      PALETTE.dangerGlow
    );
  } else if (state.phase === "dayClear") {
    const dayName = DAYS_OF_WEEK[(state.day - 1) % DAYS_OF_WEEK.length];
    drawOverlayBanner(
      ctx,
      `${dayName} ROUTE COMPLETE!`,
      `VERIFIED NAPs: ${state.deliveredCount}/${state.verifiedTotal} • NEXT DAY LOADING`,
      PALETTE.goldBright,
      PALETTE.tealGlow
    );
  } else if (state.phase === "gameOver") {
    drawPaperboyGameOver(ctx, state, highScores);
  }
}

function drawStorefront(
  ctx: CanvasRenderingContext2D,
  sf: StorefrontEntity,
  playerWy: number,
  time: number
): void {
  const verified = sf.stop.verified;
  const frontScr = worldToScreen(42, sf.wy, playerWy);

  // Driveway / porch mat connecting storefront to sidewalk
  drawIsoQuad(
    ctx,
    18,
    WX_SIDEWALK_MIN - 8,
    sf.wy - 22,
    sf.wy + 22,
    playerWy,
    verified ? "#13315c" : "#1e1b2e"
  );

  // Isometric pixel storefront facade on the left side
  const bx = Math.round(frontScr.x - 78);
  const by = Math.round(frontScr.y - 54);
  const bw = 64;
  const bh = 46;

  // Building shadow
  ctx.fillStyle = "rgba(3, 7, 18, 0.5)";
  ctx.fillRect(bx + 6, by + bh, bw, 8);

  // Main facade wall
  ctx.fillStyle = verified ? PALETTE.navyMid : "#2a1628";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle =
    sf.delivered === "mailbox" || sf.delivered === "porch"
      ? PALETTE.emeraldGlow
      : verified
      ? PALETTE.tealBright
      : PALETTE.danger;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);

  // Awning roof stripe
  ctx.fillStyle = verified ? PALETTE.tealMid : PALETTE.danger;
  ctx.fillRect(bx - 2, by, bw + 4, 10);
  ctx.fillStyle = verified ? PALETTE.goldBright : "#450a0a";
  ctx.fillRect(bx - 2, by + 10, bw + 4, 3);

  // Storefront window & door
  ctx.fillStyle = sf.delivered === "smashed" ? "#030712" : verified ? "#0d3b66" : "#3f1d2b";
  ctx.fillRect(bx + 6, by + 18, 26, 16);
  ctx.strokeStyle = verified ? PALETTE.tealGlow : PALETTE.muted;
  ctx.lineWidth = 1;
  ctx.strokeRect(bx + 6, by + 18, 26, 16);

  // Door
  ctx.fillStyle = verified ? PALETTE.goldDark : "#1f2937";
  ctx.fillRect(bx + 40, by + 18, 16, 28);

  // Business name sign plaque above roof
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(bx - 6, by - 14, bw + 18, 13);
  ctx.strokeStyle = verified ? PALETTE.goldBright : PALETTE.danger;
  ctx.lineWidth = 1;
  ctx.strokeRect(bx - 6, by - 14, bw + 18, 13);
  drawPixelText(
    ctx,
    sf.stop.name.slice(0, 12),
    bx + bw / 2 + 3,
    by - 5,
    5.5,
    verified ? PALETTE.goldGlow : PALETTE.dangerGlow,
    "center"
  );

  // Street number badge
  drawPixelText(
    ctx,
    sf.stop.streetNumber,
    bx + 19,
    by + 42,
    5.5,
    PALETTE.tealGlow,
    "center"
  );

  // Mailbox right along sidewalk edge!
  const mbScr = worldToScreen(sf.mailboxWx, sf.wy, playerWy);
  if (verified) {
    const delivered = sf.delivered === "mailbox" || sf.delivered === "porch";
    if (!delivered && Math.floor(time * 5) % 2 === 0) {
      ctx.fillStyle = "rgba(45, 212, 191, 0.28)";
      ctx.fillRect(Math.round(mbScr.x - 11), Math.round(mbScr.y - 24), 22, 26);
    }
    drawPixelSprite(
      ctx,
      delivered ? MAILBOX_VERIFIED_DELIVERED : MAILBOX_VERIFIED_OPEN,
      mbScr.x - 9,
      mbScr.y - 22,
      2
    );
  } else {
    drawPixelSprite(ctx, MAILBOX_UNVERIFIED, mbScr.x - 9, mbScr.y - 22, 2);
  }
}

function drawIsoQuad(
  ctx: CanvasRenderingContext2D,
  wx0: number,
  wx1: number,
  wy0: number,
  wy1: number,
  playerWy: number,
  color: string
): void {
  const p0 = worldToScreen(wx0, wy0, playerWy);
  const p1 = worldToScreen(wx1, wy0, playerWy);
  const p2 = worldToScreen(wx1, wy1, playerWy);
  const p3 = worldToScreen(wx0, wy1, playerWy);

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.lineTo(p3.x, p3.y);
  ctx.closePath();
  ctx.fill();
}

function drawPaperboyHud(
  ctx: CanvasRenderingContext2D,
  state: PaperboyGameState,
  highScores: ConvexLeaderboardEntry[]
): void {
  ctx.fillStyle = PALETTE.navyDark;
  ctx.fillRect(0, 0, CANVAS_W, 44);
  ctx.fillStyle = PALETTE.tealMid;
  ctx.fillRect(0, 42, CANVAS_W, 2);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillRect(0, 44, CANVAS_W, 1);

  // Left: Score + Citations Bag
  drawPixelText(
    ctx,
    String(state.score).padStart(6, "0"),
    12,
    18,
    10,
    PALETTE.goldGlow,
    "left"
  );
  drawPixelText(
    ctx,
    `NAP BAG:${String(state.citationsLeft).padStart(2, "0")}`,
    12,
    34,
    7,
    state.citationsLeft <= 2 ? PALETTE.dangerGlow : PALETTE.tealBright,
    "left"
  );

  // Center: Street Name + Day + Route progress bar
  const dayName = DAYS_OF_WEEK[(state.day - 1) % DAYS_OF_WEEK.length];
  drawPixelText(
    ctx,
    `${dayName.slice(0, 3)} • ${state.route.streetName.slice(0, 14)}`,
    CANVAS_W / 2,
    16,
    7,
    PALETTE.cream,
    "center"
  );

  const barW = 134;
  const barX = (CANVAS_W - barW) / 2;
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(barX, 24, barW, 10);
  ctx.strokeStyle = PALETTE.tealBright;
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, 24, barW, 10);
  const pct = Math.max(0, Math.min(1, state.playerWy / Math.max(1, state.routeLength)));
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillRect(barX + 2, 26, Math.round((barW - 4) * pct), 6);

  // Right: High Score + Lives
  const top = Math.max(highScores[0]?.score ?? 0, state.score);
  drawPixelText(
    ctx,
    `HI ${String(top).padStart(6, "0")}`,
    CANVAS_W - 12,
    16,
    7,
    PALETTE.goldBright,
    "right"
  );
  for (let i = 0; i < state.lives; i++) {
    drawPixelSprite(ctx, LIFE_ICON, CANVAS_W - 26 - i * 18, 22, 2);
  }
}

function drawOverlayBanner(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
  borderColor: string,
  textColor: string
): void {
  ctx.fillStyle = "rgba(5, 11, 24, 0.88)";
  ctx.fillRect(42, 134, CANVAS_W - 84, 80);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 134, CANVAS_W - 84, 80);

  drawPixelText(ctx, title, CANVAS_W / 2, 168, 12, textColor, "center", "#030712");
  drawPixelText(ctx, subtitle, CANVAS_W / 2, 194, 6.5, PALETTE.cream, "center");
}

function drawPaperboyGameOver(
  ctx: CanvasRenderingContext2D,
  state: PaperboyGameState,
  highScores: ConvexLeaderboardEntry[]
): void {
  ctx.fillStyle = "rgba(5, 11, 24, 0.92)";
  ctx.fillRect(48, 66, CANVAS_W - 96, 232);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 66, CANVAS_W - 96, 232);

  drawPixelText(ctx, "ROUTE ENDED", CANVAS_W / 2, 102, 16, PALETTE.dangerGlow, "center", "#450a0a");
  drawPixelText(
    ctx,
    `FINAL SCORE: ${String(state.score).padStart(6, "0")}`,
    CANVAS_W / 2,
    126,
    10,
    PALETTE.goldGlow,
    "center"
  );
  drawPixelText(
    ctx,
    `DAY ${state.day}  •  ${state.route.streetName.slice(0, 16)}`,
    CANVAS_W / 2,
    144,
    7,
    PALETTE.tealBright,
    "center"
  );

  drawPixelText(ctx, "TOP PAPERBOY AGENTS", CANVAS_W / 2, 168, 8, PALETTE.goldBright, "center");
  highScores.slice(0, 5).forEach((entry, idx) => {
    const y = 186 + idx * 16;
    const rankColor = idx === 0 ? PALETTE.goldGlow : PALETTE.cream;
    drawPixelText(ctx, `#${idx + 1}`, 108, y, 7, PALETTE.tealBright, "left");
    drawPixelText(ctx, entry.agentTag, 148, y, 7, rankColor, "left");
    drawPixelText(ctx, String(entry.score).padStart(6, "0"), 290, y, 7, rankColor, "right");
    drawPixelText(ctx, `D${entry.wave}`, 346, y, 7, PALETTE.muted, "right");
  });

  if (Math.floor(state.time * 2.4) % 2 === 0) {
    drawPixelText(
      ctx,
      "PRESS SPACE OR ENTER TO RIDE AGAIN",
      CANVAS_W / 2,
      282,
      8,
      PALETTE.goldGlow,
      "center"
    );
  }
}
