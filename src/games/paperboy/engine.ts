import { PALETTE } from "../../shared/palette";
import { soundEngine } from "../../shared/sound";
import type { StreetRouteData } from "../../lib/mapsClient";
import {
  DAYS_OF_WEEK,
  PAPERBOY_MAX_LIVES,
  STARTING_CITATIONS,
  worldToScreen,
  WX_CURB,
  WX_MAILBOX,
  WX_PORCH_MIN,
  WX_ROAD_MAX,
  WX_SIDEWALK_MIN,
  type PaperboyGameState,
  type PaperboySnapshot,
  type StorefrontEntity,
  type StreetHazard,
} from "./types";

export interface PaperboyHeldInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

const STOP_SPACING = 175;
const ROUTE_START_OFFSET = 190;

export function createInitialPaperboyState(
  route: StreetRouteData
): PaperboyGameState {
  const built = buildDayRouteEntities(route, 1);
  return {
    phase: "title",
    route,
    score: 0,
    lives: PAPERBOY_MAX_LIVES,
    day: 1,
    citationsLeft: STARTING_CITATIONS,
    deliveredCount: 0,
    verifiedTotal: built.verifiedTotal,
    streak: 0,
    time: 0,
    phaseTimer: 0,
    throwCooldown: 0,
    invulnTimer: 0,
    shakeTimer: 0,
    flashTimer: 0,
    flashColor: PALETTE.goldBright,
    lastCrashReason: "",
    playerWx: 102, // Right along the sidewalk near the curb
    playerWy: 0,
    playerSpeed: 96,
    pedalAnim: 0,
    throwAnim: 0,
    routeLength: built.routeLength,
    storefronts: built.storefronts,
    projectiles: [],
    hazards: built.hazards,
    bundles: built.bundles,
    particles: [],
    popups: [],
    nextId: 500,
  };
}

export function updatePaperboyRoute(
  state: PaperboyGameState,
  route: StreetRouteData
): void {
  state.route = route;
  if (state.phase === "title" || state.phase === "gameOver") {
    const built = buildDayRouteEntities(route, 1);
    state.storefronts = built.storefronts;
    state.hazards = built.hazards;
    state.bundles = built.bundles;
    state.verifiedTotal = built.verifiedTotal;
    state.routeLength = built.routeLength;
  }
}

export function startPaperboyGame(state: PaperboyGameState): void {
  const fresh = createInitialPaperboyState(state.route);
  Object.assign(state, fresh);
  state.phase = "playing";
  state.invulnTimer = 1.0;
  soundEngine.playCoinStart();
  soundEngine.setBgmActive(true, "paperboy");
}

export function returnPaperboyToTitle(state: PaperboyGameState): void {
  const fresh = createInitialPaperboyState(state.route);
  Object.assign(state, fresh);
  state.phase = "title";
  soundEngine.setBgmActive(false);
}

export function throwCitation(state: PaperboyGameState): void {
  if (state.phase !== "playing") return;
  if (state.throwCooldown > 0) return;

  if (state.citationsLeft <= 0) {
    const pos = worldToScreen(state.playerWx, state.playerWy, state.playerWy);
    addPopup(state, pos.x, pos.y - 26, "OUT OF NAPs!", PALETTE.dangerGlow);
    soundEngine.playShatterMug();
    state.throwCooldown = 0.25;
    return;
  }

  state.citationsLeft -= 1;
  state.throwCooldown = 0.22;
  state.throwAnim = 0.16;

  // Classic Paperboy diagonal toss up-left toward mailboxes & porches
  state.projectiles.push({
    id: state.nextId++,
    wx: state.playerWx - 6,
    wy: state.playerWy + 6,
    vx: -178,
    vy: state.playerSpeed * 0.42 + 48,
    vz: 85,
    z: 10,
    spin: 0,
    landed: false,
  });

  soundEngine.playThrowCitation();
}

export function stepPaperboy(
  state: PaperboyGameState,
  dt: number,
  held: PaperboyHeldInput
): void {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  state.time += clampedDt;
  updateEffects(state, clampedDt);

  if (state.phase === "title" || state.phase === "gameOver") return;

  if (state.phase === "crashed") {
    state.phaseTimer -= clampedDt;
    if (state.phaseTimer <= 0) {
      if (state.lives <= 0) {
        state.phase = "gameOver";
        soundEngine.setBgmActive(false);
        soundEngine.playGameOver();
      } else {
        // Recover back onto the clear sidewalk with brief invulnerability
        state.phase = "playing";
        state.playerWx = 104;
        state.invulnTimer = 2.0;
        // Clear any immediate hazard right on top of player
        state.hazards = state.hazards.filter(
          (h) => Math.abs(h.wy - state.playerWy) > 65
        );
      }
    }
    return;
  }

  if (state.phase === "dayClear") {
    state.phaseTimer -= clampedDt;
    if (state.phaseTimer <= 0) {
      advanceToNextDay(state);
    }
    return;
  }

  // === PLAYING PHASE ===
  if (state.throwCooldown > 0) {
    state.throwCooldown = Math.max(0, state.throwCooldown - clampedDt);
  }
  if (state.throwAnim > 0) {
    state.throwAnim = Math.max(0, state.throwAnim - clampedDt);
  }
  if (state.invulnTimer > 0) {
    state.invulnTimer = Math.max(0, state.invulnTimer - clampedDt);
  }

  // Pedal speed control (Up = sprint, Down = brake for accurate throws)
  const baseSpeed = 88 + (state.day - 1) * 11;
  let targetSpeed = baseSpeed;
  if (held.up && !held.down) targetSpeed = baseSpeed * 1.52;
  else if (held.down && !held.up) targetSpeed = baseSpeed * 0.56;
  state.playerSpeed += (targetSpeed - state.playerSpeed) * Math.min(1, clampedDt * 8);

  state.playerWy += state.playerSpeed * clampedDt;
  state.pedalAnim += clampedDt * (6 + state.playerSpeed * 0.06);

  // Lateral BMX steering across sidewalk & road lanes
  const steerSpeed = 126;
  if (held.left && !held.right) {
    state.playerWx -= steerSpeed * clampedDt;
  } else if (held.right && !held.left) {
    state.playerWx += steerSpeed * clampedDt;
  }

  // Clamp far right curb cleanly; riding too far left into storefronts crashes!
  if (state.playerWx > WX_ROAD_MAX - 10) {
    state.playerWx = WX_ROAD_MAX - 10;
  }
  if (state.playerWx < WX_SIDEWALK_MIN - 14) {
    triggerCrash(state, "CLIPPED THE STOREFRONT!");
    return;
  }

  // Collect Citation Refill Bundles along the sidewalk
  for (const bundle of state.bundles) {
    if (bundle.collected) continue;
    if (
      Math.abs(bundle.wx - state.playerWx) < 20 &&
      Math.abs(bundle.wy - state.playerWy) < 22
    ) {
      bundle.collected = true;
      state.citationsLeft = Math.min(20, state.citationsLeft + 6);
      state.score += 100;
      const scr = worldToScreen(bundle.wx, bundle.wy, state.playerWy);
      addPopup(state, scr.x, scr.y - 16, "+6 CLEAN NAPs!", PALETTE.goldGlow);
      spawnBurst(state, scr.x, scr.y, 12, [
        PALETTE.goldGlow,
        PALETTE.tealBright,
        PALETTE.cream,
      ]);
      soundEngine.playBundlePickup();
    }
  }

  // Update thrown Clean NAP Citations
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    if (p.landed) {
      if (state.playerWy - p.wy > 140) {
        state.projectiles.splice(i, 1);
      }
      continue;
    }

    p.wx += p.vx * clampedDt;
    p.wy += p.vy * clampedDt;
    p.z += p.vz * clampedDt;
    p.vz -= 255 * clampedDt;
    p.spin += clampedDt * 18;

    // Check direct mailbox hit first!
    let consumed = false;
    for (const sf of state.storefronts) {
      if (sf.delivered !== "none") continue;

      // Mailbox hit box
      if (
        Math.abs(p.wx - sf.mailboxWx) <= 18 &&
        Math.abs(p.wy - sf.wy) <= 24 &&
        p.z <= 28
      ) {
        const scr = worldToScreen(sf.mailboxWx, sf.wy, state.playerWy);
        if (sf.stop.verified) {
          sf.delivered = "mailbox";
          state.deliveredCount += 1;
          state.streak += 1;
          const bonus = 250 + Math.min(250, (state.streak - 1) * 50);
          state.score += bonus;
          addPopup(
            state,
            scr.x,
            scr.y - 24,
            `+${bonus} VERIFIED NAP!`,
            PALETTE.goldGlow
          );
          spawnBurst(state, scr.x, scr.y - 10, 16, [
            PALETTE.goldGlow,
            PALETTE.goldBright,
            PALETTE.tealBright,
          ]);
          soundEngine.playMailboxHit(state.streak);
        } else {
          // Non-subscriber / spam directory box
          sf.delivered = "smashed";
          state.streak = 0;
          state.score += 50;
          addPopup(state, scr.x, scr.y - 22, "+50 SPAM BONK!", PALETTE.coral);
          spawnBurst(state, scr.x, scr.y - 8, 10, [PALETTE.danger, PALETTE.goldBright]);
          soundEngine.playShatterMug();
        }
        state.projectiles.splice(i, 1);
        consumed = true;
        break;
      }

      // Porch / Doorstep delivery (wider target behind mailbox)
      if (
        p.wx <= WX_MAILBOX - 14 &&
        p.wx >= WX_PORCH_MIN - 14 &&
        Math.abs(p.wy - sf.wy) <= 38 &&
        p.z <= 12
      ) {
        const scr = worldToScreen(p.wx, p.wy, state.playerWy);
        if (sf.stop.verified) {
          sf.delivered = "porch";
          state.deliveredCount += 1;
          state.streak += 1;
          const pts = 125 + Math.min(125, (state.streak - 1) * 25);
          state.score += pts;
          addPopup(state, scr.x, scr.y - 18, `+${pts} NAP PORCH`, PALETTE.tealGlow);
          spawnBurst(state, scr.x, scr.y - 4, 10, [PALETTE.tealBright, PALETTE.cream]);
          soundEngine.playPorchDeliver();
        } else {
          sf.delivered = "smashed";
          state.score += 50;
          addPopup(state, scr.x, scr.y - 18, "+50 DUP SMASH!", PALETTE.coral);
          soundEngine.playShatterMug();
        }
        p.landed = true;
        p.z = 0;
        consumed = true;
        break;
      }
    }

    if (consumed) continue;

    // Land on ground or fly out of bounds
    if (p.z <= 0) {
      p.z = 0;
      p.landed = true;
    } else if (p.wx < -40) {
      state.projectiles.splice(i, 1);
    }
  }

  // Update Street & Sidewalk Hazards
  for (const h of state.hazards) {
    h.animTimer += clampedDt * 8;
    // Only move dynamic hazards once they're within visible range ahead
    if (h.wy - state.playerWy < 360 && h.wy - state.playerWy > -120) {
      h.wy += h.vy * clampedDt;
      h.wx += h.vx * clampedDt;

      // Keep barking spam dog pacing across sidewalk
      if (h.kind === "spamDog") {
        if (h.wx < WX_SIDEWALK_MIN - 2) {
          h.wx = WX_SIDEWALK_MIN - 2;
          h.vx = Math.abs(h.vx);
        } else if (h.wx > WX_CURB + 14) {
          h.wx = WX_CURB + 14;
          h.vx = -Math.abs(h.vx);
        }
      }
    }

    // Collision check with Agent Gabriel's BMX
    if (state.invulnTimer <= 0) {
      const hitW = h.width * 0.45 + 10;
      const hitH = h.height * 0.45 + 10;
      if (
        Math.abs(h.wx - state.playerWx) < hitW &&
        Math.abs(h.wy - state.playerWy) < hitH
      ) {
        const reason =
          h.kind === "roadblock"
            ? "HIT 'PERMANENTLY CLOSED' ROADBLOCK!"
            : h.kind === "rogueVan"
            ? "SIDESWIPED BY ROGUE UPDATE VAN!"
            : h.kind === "pothole"
            ? "CRASHED INTO 404 BROKEN LINK!"
            : "TRIPPED BY LOCAL SPAM HOUND!";
        triggerCrash(state, reason);
        return;
      }
    }
  }

  // Check Route Finish Line!
  if (state.playerWy >= state.routeLength) {
    const accuracyBonus = state.deliveredCount * 150;
    const perfectBonus =
      state.deliveredCount >= state.verifiedTotal ? 500 : 0;
    const totalBonus = 300 + accuracyBonus + perfectBonus;
    state.score += totalBonus;
    state.phase = "dayClear";
    state.phaseTimer = 2.4;
    addPopup(
      state,
      240,
      140,
      `ROUTE CLEAR! +${totalBonus}`,
      PALETTE.goldGlow
    );
    for (let k = 0; k < 4; k++) {
      spawnBurst(state, 100 + k * 90, 95 + (k % 2) * 45, 16, [
        PALETTE.goldBright,
        PALETTE.tealBright,
        PALETTE.goldGlow,
        PALETTE.cream,
      ]);
    }
    soundEngine.playWaveClear();
  }
}

function buildDayRouteEntities(
  route: StreetRouteData,
  day: number
): {
  storefronts: StorefrontEntity[];
  hazards: StreetHazard[];
  bundles: Array<{ id: number; wx: number; wy: number; collected: boolean }>;
  verifiedTotal: number;
  routeLength: number;
} {
  const storefronts: StorefrontEntity[] = [];
  const hazards: StreetHazard[] = [];
  const bundles: Array<{ id: number; wx: number; wy: number; collected: boolean }> = [];

  const stops = route.stops.length > 0 ? route.stops : [];
  let nextId = 1;
  let verifiedTotal = 0;

  stops.forEach((stop, idx) => {
    const wy = ROUTE_START_OFFSET + idx * STOP_SPACING;
    if (stop.verified) verifiedTotal += 1;
    storefronts.push({
      id: `${stop.id}-d${day}`,
      stop,
      wy,
      mailboxWx: WX_MAILBOX,
      delivered: "none",
    });

    // Place a helpful Citation Refill Bundle mid-route
    if (idx === 3 || idx === 7) {
      bundles.push({
        id: nextId++,
        wx: WX_SIDEWALK_MIN + 22,
        wy: wy + 70,
        collected: false,
      });
    }

    // Spawn authentic Paperboy hazards between stops (scaled by day)
    const hazardWy = wy + 82;
    const pattern = (idx + day) % 4;
    if (pattern === 0) {
      // "Permanently Closed" Roadblock on sidewalk/curb edge or road lane
      const onSidewalk = idx % 2 === 0;
      hazards.push({
        id: nextId++,
        kind: "roadblock",
        wx: onSidewalk ? 98 : 164,
        wy: hazardWy,
        vx: 0,
        vy: 0,
        width: 28,
        height: 18,
        animTimer: 0,
      });
    } else if (pattern === 1) {
      // Rogue Update Van cruising down the street
      const laneWx = idx % 2 === 0 ? 156 : 202;
      const vanSpeed = -(42 + day * 9);
      hazards.push({
        id: nextId++,
        kind: "rogueVan",
        wx: laneWx,
        wy: hazardWy + 50,
        vx: 0,
        vy: vanSpeed,
        width: 26,
        height: 32,
        animTimer: 0,
      });
    } else if (pattern === 2) {
      // 404 Broken Link pothole + extra roadblock on higher days
      hazards.push({
        id: nextId++,
        kind: "pothole",
        wx: 138 + ((idx * 19) % 58),
        wy: hazardWy,
        vx: 0,
        vy: 0,
        width: 22,
        height: 14,
        animTimer: 0,
      });
    } else {
      // Barking Local Spam Hound pacing across the sidewalk
      hazards.push({
        id: nextId++,
        kind: "spamDog",
        wx: 94,
        wy: hazardWy,
        vx: 42 + day * 6,
        vy: 0,
        width: 18,
        height: 14,
        animTimer: 0,
      });
    }

    // Add a second street hazard on Day 2+ for extra classic Paperboy intensity
    if (day >= 2 && idx % 2 === 1) {
      hazards.push({
        id: nextId++,
        kind: idx % 4 === 1 ? "roadblock" : "rogueVan",
        wx: 204,
        wy: wy + 25,
        vx: 0,
        vy: idx % 4 === 1 ? 0 : -(50 + day * 8),
        width: 26,
        height: idx % 4 === 1 ? 18 : 32,
        animTimer: 0,
      });
    }
  });

  const routeLength = ROUTE_START_OFFSET + Math.max(8, stops.length) * STOP_SPACING + 110;
  return {
    storefronts,
    hazards,
    bundles,
    verifiedTotal: Math.max(1, verifiedTotal),
    routeLength,
  };
}

function triggerCrash(state: PaperboyGameState, reason: string): void {
  state.lives = Math.max(0, state.lives - 1);
  state.streak = 0;
  state.phase = "crashed";
  state.phaseTimer = 1.45;
  state.lastCrashReason = reason;
  state.shakeTimer = 0.4;
  state.flashTimer = 0.25;
  state.flashColor = PALETTE.danger;

  const scr = worldToScreen(state.playerWx, state.playerWy, state.playerWy);
  spawnBurst(state, scr.x, scr.y, 20, [
    PALETTE.danger,
    PALETTE.goldBright,
    PALETTE.tealBright,
    PALETTE.cream,
  ]);
  addPopup(state, scr.x, scr.y - 24, "WIPEOUT!", PALETTE.dangerGlow);
  soundEngine.playRoadblockCrash();
  soundEngine.playLoseLife();
}

function advanceToNextDay(state: PaperboyGameState): void {
  state.day += 1;
  const built = buildDayRouteEntities(state.route, state.day);
  state.storefronts = built.storefronts;
  state.hazards = built.hazards;
  state.bundles = built.bundles;
  state.verifiedTotal = built.verifiedTotal;
  state.routeLength = built.routeLength;
  state.deliveredCount = 0;
  state.citationsLeft = STARTING_CITATIONS;
  state.playerWx = 102;
  state.playerWy = 0;
  state.projectiles = [];
  state.invulnTimer = 1.2;
  state.phase = "playing";
}

function spawnBurst(
  state: PaperboyGameState,
  x: number,
  y: number,
  count: number,
  colors: string[]
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 45 + Math.random() * 85;
    const maxLife = 0.3 + Math.random() * 0.28;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 20,
      color: colors[i % colors.length],
      size: Math.random() < 0.45 ? 3 : 2,
      life: maxLife,
      maxLife,
    });
  }
}

function addPopup(
  state: PaperboyGameState,
  x: number,
  y: number,
  text: string,
  color: string
): void {
  state.popups.push({
    x,
    y,
    text,
    color,
    life: 0.95,
    maxLife: 0.95,
  });
}

function updateEffects(state: PaperboyGameState, dt: number): void {
  if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 170 * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.y -= 28 * dt;
    pop.life -= dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }
}

export function getPaperboySnapshot(state: PaperboyGameState): PaperboySnapshot {
  const dayName = DAYS_OF_WEEK[(state.day - 1) % DAYS_OF_WEEK.length];
  return {
    phase: state.phase,
    score: state.score,
    lives: state.lives,
    day: state.day,
    dayName,
    citationsLeft: state.citationsLeft,
    deliveredCount: state.deliveredCount,
    verifiedTotal: state.verifiedTotal,
    streak: state.streak,
    streetName: state.route.streetName,
    city: state.route.city,
    source: state.route.source,
    lastCrashReason: state.lastCrashReason,
  };
}
