import {
  CANVAS_H,
  CANVAS_W,
  LANES,
  PALETTE,
  type HighScoreEntry,
  type LaneConfig,
  type TapperGameState,
} from "./types";
import {
  drawPixelSprite,
  GABRIEL_IDLE,
  GABRIEL_POUR,
  GABRIEL_RUN_1,
  GABRIEL_RUN_2,
  GABRIEL_SHOCKED,
  getCustomerSprite,
  GOLD_MAP_PIN_1,
  GOLD_MAP_PIN_2,
  LIFE_ICON,
  REVIEW_MUG_1,
  REVIEW_MUG_2,
  STAR_ICON,
} from "./sprites";

const PIXEL_FONT = '"Press Start 2P", monospace';

export function renderTapperFrame(
  ctx: CanvasRenderingContext2D,
  state: TapperGameState,
  highScores: HighScoreEntry[]
): void {
  ctx.imageSmoothingEnabled = false;

  ctx.save();
  // Apply arcade screen shake on shatter / life loss
  if (state.shakeTimer > 0) {
    const mag = Math.ceil(state.shakeIntensity * (state.shakeTimer / 0.4));
    const ox = Math.round((Math.random() - 0.5) * 2 * mag);
    const oy = Math.round((Math.random() - 0.5) * 2 * mag);
    ctx.translate(ox, oy);
  }

  if (state.phase === "title") {
    drawTitleScreen(ctx, state, highScores);
  } else {
    drawArcadeArena(ctx, state, highScores);
  }

  // Screen damage / shatter flash
  if (state.flashTimer > 0) {
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = Math.min(0.32, state.flashTimer * 1.1);
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// =============================================================================
// 1983 "RANK-IN-MAPS.COM" TITLE SCREEN
// =============================================================================
function drawTitleScreen(
  ctx: CanvasRenderingContext2D,
  state: TapperGameState,
  highScores: HighScoreEntry[]
): void {
  const t = state.time;

  // Deep dark navy backdrop with subtle retro coordinate map grid
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawRetroMapGrid(ctx, t * 10);

  // Outer 1983 arcade neon frame (teal + gold double pixel border)
  ctx.strokeStyle = PALETTE.tealMid;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, CANVAS_W - 16, CANVAS_H - 16);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, CANVAS_W - 28, CANVAS_H - 28);

  // Corner gold pixel rivets
  drawCornerPins(ctx);

  // Top glowing Rank-in-Maps.com Marquee Banner
  ctx.fillStyle = PALETTE.navyDark;
  ctx.fillRect(30, 24, CANVAS_W - 60, 74);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 24, CANVAS_W - 60, 74);

  // Animated 5-Star row above title
  for (let s = 0; s < 5; s++) {
    const bounce = Math.round(Math.sin(t * 5 + s * 0.7) * 2);
    drawPixelSprite(ctx, STAR_ICON, 174 + s * 28, 30 + bounce, 2);
  }

  // Main Title: RANK-IN-MAPS.COM
  drawPixelText(
    ctx,
    "RANK-IN-MAPS.COM",
    CANVAS_W / 2,
    68,
    20,
    PALETTE.goldGlow,
    "center",
    PALETTE.goldDark
  );

  // Subtitle
  drawPixelText(
    ctx,
    "5-STAR TAPPER  •  STARRING AGENT GABRIEL",
    CANVAS_W / 2,
    88,
    8,
    PALETTE.tealBright,
    "center",
    "#042f2e"
  );

  // Hero showcase + Cast & Scoring Box
  ctx.fillStyle = "rgba(10, 22, 46, 0.92)";
  ctx.fillRect(30, 110, 226, 134);
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 110, 226, 134);

  drawPixelText(ctx, "CAST & POINTS", 143, 126, 8, PALETTE.goldBright, "center");

  // Animated customer cast rows
  const walkFrame = Math.floor(t * 4) % 2;
  const castRows = [
    { kind: "shopper" as const, label: "LOCAL SHOPPER", pts: "100 PTS", y: 136 },
    { kind: "diner" as const, label: "HUNGRY DINER", pts: "150 PTS", y: 168 },
    { kind: "client" as const, label: "MAP CLIENT", pts: "200 PTS", y: 200 },
  ];

  for (const row of castRows) {
    drawPixelSprite(
      ctx,
      getCustomerSprite(row.kind, walkFrame, false),
      40,
      row.y,
      1.65
    );
    drawPixelText(ctx, row.label, 72, row.y + 13, 7, PALETTE.cream, "left");
    drawPixelText(ctx, row.pts, 246, row.y + 13, 7, PALETTE.tealBright, "right");
  }

  // Right Panel: Agent Gabriel + Gold Pin Bonus + Top 3 Preview
  ctx.fillStyle = "rgba(10, 22, 46, 0.92)";
  ctx.fillRect(268, 110, 182, 134);
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(268, 110, 182, 134);

  drawPixelText(ctx, "AGENT GABRIEL", 359, 126, 8, PALETTE.tealGlow, "center");

  // Mini counter demo inside right panel
  ctx.fillStyle = PALETTE.woodTop;
  ctx.fillRect(278, 166, 162, 10);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillRect(278, 166, 162, 2);

  // Sliding demo mug animation
  const mugDemoX = 382 - ((t * 95) % 98);
  drawPixelSprite(
    ctx,
    Math.floor(t * 8) % 2 === 0 ? REVIEW_MUG_1 : REVIEW_MUG_2,
    mugDemoX,
    147,
    2
  );
  // Gabriel standing at demo tap
  drawPixelSprite(
    ctx,
    mugDemoX > 366 ? GABRIEL_POUR : GABRIEL_IDLE,
    404,
    136,
    2
  );

  // Gold Map Pin bonus callout
  const pinSprite = Math.floor(t * 5) % 2 === 0 ? GOLD_MAP_PIN_1 : GOLD_MAP_PIN_2;
  drawPixelSprite(ctx, pinSprite, 282, 190, 2);
  drawPixelText(ctx, "GOLD MAP PIN", 308, 202, 7, PALETTE.goldBright, "left");
  drawPixelText(ctx, "+500 BONUS!", 308, 216, 7, PALETTE.goldGlow, "left");

  // Top High Score tease line
  const top = highScores[0];
  if (top) {
    drawPixelText(
      ctx,
      `CHAMP: ${top.initials} ${String(top.score).padStart(6, "0")}`,
      359,
      235,
      7,
      PALETTE.tealBright,
      "center"
    );
  }

  // Controls strip
  ctx.fillStyle = PALETTE.navyMid;
  ctx.fillRect(30, 254, CANVAS_W - 60, 42);
  ctx.strokeStyle = PALETTE.tealMid;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(30, 254, CANVAS_W - 60, 42);

  drawPixelText(
    ctx,
    "UP/DN: TELEPORT LANES   LEFT/RT: GRAB GOLD PINS",
    CANVAS_W / 2,
    271,
    7,
    PALETTE.cream,
    "center"
  );
  drawPixelText(
    ctx,
    "SPACEBAR: SLIDE 5-STAR REVIEW MUG  (DON'T MISS!)",
    CANVAS_W / 2,
    287,
    7,
    PALETTE.goldBright,
    "center"
  );

  // Blinking classic 1983 PRESS START prompt
  if (Math.floor(t * 2.4) % 2 === 0) {
    drawPixelText(
      ctx,
      "PRESS SPACE OR ENTER TO PLAY",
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
    "© 1983 RANK-IN-MAPS ARCADE • 1 CREDIT",
    CANVAS_W / 2,
    344,
    7,
    PALETTE.muted,
    "center"
  );
}

// =============================================================================
// GAMEPLAY ARENA (4 HORIZONTAL GOOGLE MAPS RANKING TIER LANES)
// =============================================================================
function drawArcadeArena(
  ctx: CanvasRenderingContext2D,
  state: TapperGameState,
  highScores: HighScoreEntry[]
): void {
  // Deep dark navy wall backdrop + subtle map grid
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawRetroMapGrid(ctx, state.time * 4);

  // Subtle perspective side walls (classic 1983 Tapper barroom depth)
  ctx.fillStyle = "#081226";
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(74, 48);
  ctx.lineTo(24, CANVAS_H);
  ctx.lineTo(0, CANVAS_H);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(CANVAS_W, 48);
  ctx.lineTo(406, 48);
  ctx.lineTo(456, CANVAS_H);
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.closePath();
  ctx.fill();

  // Perspective teal guide rails
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, 48);
  ctx.lineTo(24, CANVAS_H);
  ctx.moveTo(406, 48);
  ctx.lineTo(456, CANVAS_H);
  ctx.stroke();

  // In-canvas top arcade HUD strip
  drawInCanvasHud(ctx, state, highScores);

  // Draw all 4 horizontal counter lanes from top (back) to bottom (front)
  for (let i = 0; i < LANES.length; i++) {
    drawLane(ctx, state, LANES[i]);
  }

  // Draw teleport flashes
  for (const tf of state.teleportFlashes) {
    const laneCfg = LANES[tf.lane];
    const ratio = tf.life / tf.maxLife;
    ctx.save();
    ctx.strokeStyle = PALETTE.tealGlow;
    ctx.lineWidth = 2;
    ctx.globalAlpha = ratio;
    const h = 34 * ratio;
    ctx.strokeRect(tf.x - 10, laneCfg.y - 26 + (34 - h) / 2, 20, h);
    ctx.fillStyle = PALETTE.goldGlow;
    ctx.fillRect(tf.x - 2, laneCfg.y - 28, 4, 34);
    ctx.restore();
  }

  // Draw pixel particles (glass shards, star bursts, sparkles)
  for (const p of state.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0.2, p.life / p.maxLife);
    ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // Draw floating pixel score popups
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
    drawPixelText(
      ctx,
      pop.text,
      pop.x,
      pop.y,
      8,
      pop.color,
      "center",
      "#030712"
    );
  }
  ctx.globalAlpha = 1;

  // Phase overlays
  if (state.phase === "lifeLost") {
    drawBannerOverlay(
      ctx,
      state.lives > 0 ? "LIFE LOST!" : "OUT OF LIVES!",
      state.lastLossReason,
      PALETTE.danger,
      PALETTE.dangerGlow
    );
  } else if (state.phase === "waveClear") {
    drawBannerOverlay(
      ctx,
      `RANKING SHIFT ${state.wave} CLEARED!`,
      "LOCAL RANKINGS BOOSTED • GET READY!",
      PALETTE.goldBright,
      PALETTE.tealGlow
    );
  } else if (state.phase === "gameOver") {
    drawGameOverOverlay(ctx, state, highScores);
  }
}

function drawInCanvasHud(
  ctx: CanvasRenderingContext2D,
  state: TapperGameState,
  highScores: HighScoreEntry[]
): void {
  // Navy HUD bar
  ctx.fillStyle = PALETTE.navyDark;
  ctx.fillRect(0, 0, CANVAS_W, 44);
  ctx.fillStyle = PALETTE.tealMid;
  ctx.fillRect(0, 42, CANVAS_W, 2);
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillRect(0, 44, CANVAS_W, 1);

  // Left: Score
  drawPixelText(ctx, "1UP", 14, 15, 7, PALETTE.tealBright, "left");
  drawPixelText(
    ctx,
    String(state.score).padStart(6, "0"),
    14,
    31,
    10,
    PALETTE.goldGlow,
    "left"
  );

  // Center: Wave / Shift & Progress Bar
  const waveText = `SHIFT ${state.wave}  (${state.servedInWave}/${state.waveQuota})`;
  drawPixelText(ctx, waveText, CANVAS_W / 2, 15, 7, PALETTE.cream, "center");

  // Progress bar
  const barW = 128;
  const barX = (CANVAS_W - barW) / 2;
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(barX, 23, barW, 10);
  ctx.strokeStyle = PALETTE.tealBright;
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, 23, barW, 10);
  const pct = Math.min(1, state.servedInWave / Math.max(1, state.waveQuota));
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillRect(barX + 2, 25, Math.round((barW - 4) * pct), 6);

  // High score display right-of-center
  const topScore = Math.max(highScores[0]?.score ?? 0, state.score);
  drawPixelText(
    ctx,
    `HI ${String(topScore).padStart(6, "0")}`,
    CANVAS_W - 14,
    15,
    7,
    PALETTE.goldBright,
    "right"
  );

  // Lives icons bottom-right of HUD
  for (let i = 0; i < state.lives; i++) {
    drawPixelSprite(ctx, LIFE_ICON, CANVAS_W - 28 - i * 18, 21, 2);
  }
}

function drawLane(
  ctx: CanvasRenderingContext2D,
  state: TapperGameState,
  lane: LaneConfig
): void {
  const isSelected = state.gabriel.lane === lane.index;
  const counterW = lane.rightX - lane.leftX;
  const doorFlashing = state.doorFlashes.some((d) => d.lane === lane.index);

  // Left Entrance Doorway (where impatient local customers spawn)
  const doorW = 16;
  const doorH = 38;
  const doorX = lane.leftX - doorW + 2;
  const doorY = lane.y - doorH + 10;

  ctx.fillStyle = doorFlashing ? PALETTE.tealMid : PALETTE.navyMid;
  ctx.fillRect(doorX, doorY, doorW, doorH);
  ctx.strokeStyle = doorFlashing ? PALETTE.goldGlow : PALETTE.tealBright;
  ctx.lineWidth = 2;
  ctx.strokeRect(doorX, doorY, doorW, doorH);
  // Small glowing neon sign above door
  ctx.fillStyle = doorFlashing ? PALETTE.goldBright : PALETTE.tealDark;
  ctx.fillRect(doorX + 2, doorY - 5, doorW - 4, 3);

  // Ranking Tier Plaque above left-center of lane
  ctx.fillStyle = isSelected ? PALETTE.navyLight : PALETTE.navyDark;
  ctx.fillRect(lane.leftX + 6, lane.y - 38, 86, 13);
  ctx.strokeStyle = isSelected ? PALETTE.goldBright : PALETTE.tealDark;
  ctx.lineWidth = 1;
  ctx.strokeRect(lane.leftX + 6, lane.y - 38, 86, 13);
  drawPixelText(
    ctx,
    `${lane.tierBadge} ${lane.tierLabel}`,
    lane.leftX + 11,
    lane.y - 28,
    6,
    isSelected ? PALETTE.goldGlow : lane.accentColor,
    "left"
  );

  // Subtle floor walkway strip behind/below counter
  ctx.fillStyle = isSelected
    ? "rgba(20, 184, 166, 0.14)"
    : "rgba(18, 36, 71, 0.35)";
  ctx.fillRect(lane.leftX, lane.y - 24, counterW, 24);

  // Draw Customers marching / pushed back BEHIND the counter top edge
  const laneCustomers = state.customers.filter((c) => c.lane === lane.index);
  for (const c of laneCustomers) {
    const happy = c.state === "pushedBack";
    const frame = Math.floor(c.animTimer) % 2;
    const sprite = getCustomerSprite(c.kind, frame, happy);
    const drawX = Math.round(c.x - 13);
    const drawY = Math.round(lane.y - 30);

    drawPixelSprite(ctx, sprite, drawX, drawY, 2);

    // If customer is happily holding a 5-Star Review mug while pushed back
    if (happy) {
      drawPixelSprite(ctx, REVIEW_MUG_1, drawX + 14, drawY + 8, 1.5);
      // Sparkling star above happy customer
      drawPixelSprite(ctx, STAR_ICON, drawX + 8, drawY - 11, 1.5);
    } else if (c.impatientLevel > 0.62) {
      // Impatient warning exclamation bubble when getting dangerously close!
      const blink = Math.floor(state.time * 10) % 2 === 0;
      if (blink) {
        ctx.fillStyle = PALETTE.danger;
        ctx.fillRect(drawX + 9, drawY - 12, 8, 10);
        drawPixelText(ctx, "!", drawX + 13, drawY - 4, 7, PALETTE.cream, "center");
      }
    }
  }

  // Draw the Horizontal Bar Counter (Dark Navy + Teal Laminate + Gold Brass Rail)
  // Counter top surface
  ctx.fillStyle = isSelected ? "#2c4c73" : PALETTE.woodTop;
  ctx.fillRect(lane.leftX, lane.y, counterW, 8);
  // Top specular highlight
  ctx.fillStyle = isSelected ? PALETTE.tealBright : PALETTE.woodHighlight;
  ctx.fillRect(lane.leftX, lane.y, counterW, 2);
  // Counter front face (deep navy paneling)
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(lane.leftX, lane.y + 8, counterW, 12);
  // Gold arcade trim stripe
  ctx.fillStyle = isSelected ? PALETTE.goldGlow : PALETTE.goldMid;
  ctx.fillRect(lane.leftX, lane.y + 10, counterW, 2);
  // Vertical teal ribs along counter front
  ctx.fillStyle = PALETTE.tealDark;
  for (let rx = lane.leftX + 16; rx < lane.rightX - 10; rx += 28) {
    ctx.fillRect(rx, lane.y + 13, 3, 6);
  }
  // Bottom shadow edge
  ctx.fillStyle = "#030712";
  ctx.fillRect(lane.leftX, lane.y + 20, counterW, 2);

  // Right-side 5-Star Review Tap Dispenser
  drawTapDispenser(ctx, lane.rightX - 8, lane.y, isSelected, state.gabriel.pourTimer > 0 && isSelected);

  // Draw Gold Map Pins (tips) sitting right on top of the counter
  const lanePins = state.pins.filter((p) => p.lane === lane.index);
  for (const pin of lanePins) {
    // Blink during last 2 seconds before expiring
    if (pin.life < 2.0 && Math.floor(state.time * 12) % 2 === 0) continue;
    const bob = Math.round(Math.sin(pin.bobPhase) * 2);
    const pinGrid =
      Math.floor(state.time * 6) % 2 === 0 ? GOLD_MAP_PIN_1 : GOLD_MAP_PIN_2;

    // Subtle glowing pedestal halo
    ctx.fillStyle = "rgba(251, 191, 36, 0.25)";
    ctx.fillRect(Math.round(pin.x - 10), lane.y - 2, 20, 4);

    drawPixelSprite(ctx, pinGrid, Math.round(pin.x - 9), lane.y - 23 + bob, 2);
  }

  // Draw Sliding Glowing 5-Star Review Mugs on top of the counter
  const laneMugs = state.mugs.filter((m) => m.lane === lane.index);
  for (const mug of laneMugs) {
    const mugGrid =
      Math.floor(state.time * 12 + mug.id) % 2 === 0
        ? REVIEW_MUG_1
        : REVIEW_MUG_2;
    // Glowing golden aura behind mug
    ctx.fillStyle = "rgba(254, 240, 138, 0.28)";
    ctx.fillRect(Math.round(mug.x - 12), lane.y - 19, 24, 20);
    drawPixelSprite(ctx, mugGrid, Math.round(mug.x - 10), lane.y - 17, 2);
  }

  // Draw Agent Gabriel on his active lane!
  if (isSelected) {
    const g = state.gabriel;
    let sprite = GABRIEL_IDLE;
    if (g.shocked) {
      sprite = GABRIEL_SHOCKED;
    } else if (g.pourTimer > 0.05) {
      sprite = GABRIEL_POUR;
    } else if (g.running) {
      sprite = Math.floor(g.animTimer) % 2 === 0 ? GABRIEL_RUN_1 : GABRIEL_RUN_2;
    }

    const drawX = Math.round(g.x - 4);
    const drawY = Math.round(lane.y - 24);

    // Subtle active-lane indicator chevron on right edge
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillRect(Math.min(CANVAS_W - 10, lane.rightX + 24), lane.y - 6, 6, 6);

    drawPixelSprite(ctx, sprite, drawX, drawY, 2, {
      flipX: g.facing === "right",
    });
  }
}

function drawTapDispenser(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  pulling: boolean
): void {
  // Base pedestal
  ctx.fillStyle = PALETTE.navyLight;
  ctx.fillRect(x - 2, y - 14, 12, 14);
  ctx.strokeStyle = active ? PALETTE.goldGlow : PALETTE.tealBright;
  ctx.lineWidth = 1;
  ctx.strokeRect(x - 2, y - 14, 12, 14);

  // Golden tap spout pointing left onto the counter
  ctx.fillStyle = PALETTE.goldBright;
  ctx.fillRect(x - 6, y - 12, 6, 4);
  ctx.fillStyle = PALETTE.goldGlow;
  ctx.fillRect(x - 6, y - 8, 2, 3);

  // Pull handle (tilts left when pouring!)
  ctx.fillStyle = active ? PALETTE.goldGlow : PALETTE.goldMid;
  if (pulling) {
    ctx.fillRect(x - 2, y - 22, 4, 9);
    ctx.fillStyle = PALETTE.tealGlow;
    ctx.fillRect(x - 3, y - 24, 6, 4);
  } else {
    ctx.fillRect(x + 2, y - 24, 4, 11);
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillRect(x + 1, y - 26, 6, 4);
  }
}

function drawRetroMapGrid(ctx: CanvasRenderingContext2D, offset: number): void {
  ctx.strokeStyle = "rgba(20, 184, 166, 0.08)";
  ctx.lineWidth = 1;
  const step = 24;
  const shift = Math.floor(offset) % step;

  ctx.beginPath();
  for (let x = shift; x < CANVAS_W; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_H);
  }
  for (let y = 0; y < CANVAS_H; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y);
  }
  ctx.stroke();
}

function drawCornerPins(ctx: CanvasRenderingContext2D): void {
  const coords = [
    [18, 18],
    [CANVAS_W - 24, 18],
    [18, CANVAS_H - 24],
    [CANVAS_W - 24, CANVAS_H - 24],
  ];
  ctx.fillStyle = PALETTE.goldBright;
  for (const [cx, cy] of coords) {
    ctx.fillRect(cx, cy, 6, 6);
    ctx.fillStyle = PALETTE.tealGlow;
    ctx.fillRect(cx + 2, cy + 2, 2, 2);
    ctx.fillStyle = PALETTE.goldBright;
  }
}

function drawBannerOverlay(
  ctx: CanvasRenderingContext2D,
  title: string,
  subtitle: string,
  borderColor: string,
  textColor: string
): void {
  ctx.fillStyle = "rgba(5, 11, 24, 0.86)";
  ctx.fillRect(54, 134, CANVAS_W - 108, 80);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.strokeRect(54, 134, CANVAS_W - 108, 80);

  drawPixelText(ctx, title, CANVAS_W / 2, 168, 13, textColor, "center", "#030712");
  drawPixelText(ctx, subtitle, CANVAS_W / 2, 194, 7, PALETTE.cream, "center");
}

function drawGameOverOverlay(
  ctx: CanvasRenderingContext2D,
  state: TapperGameState,
  highScores: HighScoreEntry[]
): void {
  ctx.fillStyle = "rgba(5, 11, 24, 0.9)";
  ctx.fillRect(48, 66, CANVAS_W - 96, 232);
  ctx.strokeStyle = PALETTE.goldBright;
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 66, CANVAS_W - 96, 232);
  ctx.strokeStyle = PALETTE.tealBright;
  ctx.lineWidth = 1;
  ctx.strokeRect(54, 72, CANVAS_W - 108, 220);

  drawPixelText(
    ctx,
    "GAME OVER",
    CANVAS_W / 2,
    102,
    18,
    PALETTE.dangerGlow,
    "center",
    "#450a0a"
  );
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
    `SHIFT ${state.wave}  •  GOLD PINS: ${state.pinsCollected}`,
    CANVAS_W / 2,
    144,
    7,
    PALETTE.tealBright,
    "center"
  );

  // Mini High Score Table inside Game Over screen
  drawPixelText(
    ctx,
    "TOP RANK-IN-MAPS AGENTS",
    CANVAS_W / 2,
    168,
    8,
    PALETTE.goldBright,
    "center"
  );
  const top5 = highScores.slice(0, 5);
  top5.forEach((entry, idx) => {
    const y = 186 + idx * 16;
    const rankColor = idx === 0 ? PALETTE.goldGlow : PALETTE.cream;
    drawPixelText(ctx, `#${idx + 1}`, 108, y, 7, PALETTE.tealBright, "left");
    drawPixelText(ctx, entry.initials, 148, y, 7, rankColor, "left");
    drawPixelText(
      ctx,
      String(entry.score).padStart(6, "0"),
      290,
      y,
      7,
      rankColor,
      "right"
    );
    drawPixelText(ctx, `S${entry.wave}`, 346, y, 7, PALETTE.muted, "right");
  });

  if (Math.floor(state.time * 2.4) % 2 === 0) {
    drawPixelText(
      ctx,
      "PRESS SPACE OR ENTER TO PLAY AGAIN",
      CANVAS_W / 2,
      282,
      8,
      PALETTE.goldGlow,
      "center"
    );
  }
}

function drawPixelText(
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
