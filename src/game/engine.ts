import {
  GABRIEL_RUN_SPEED,
  LANES,
  MAX_LIVES,
  MUG_SLIDE_SPEED,
  PALETTE,
  PIN_LIFETIME,
  POUR_COOLDOWN,
  PUSHBACK_SPEED,
  type CustomerKind,
  type GameSnapshot,
  type TapperGameState,
} from "./types";
import { soundEngine } from "./sound";

export interface HeldInput {
  left: boolean;
  right: boolean;
}

const CUSTOMER_TYPES: ReadonlyArray<{
  kind: CustomerKind;
  points: number;
  speedMul: number;
}> = [
  { kind: "shopper", points: 100, speedMul: 1.0 },
  { kind: "diner", points: 150, speedMul: 1.12 },
  { kind: "client", points: 200, speedMul: 1.24 },
];

export function createInitialGameState(): TapperGameState {
  const startLane = 0;
  return {
    phase: "title",
    score: 0,
    lives: MAX_LIVES,
    wave: 1,
    servedInWave: 0,
    waveQuota: 10,
    totalSpawnedInWave: 0,
    combo: 0,
    comboTimer: 0,
    pinsCollected: 0,
    time: 0,
    phaseTimer: 0,
    spawnTimer: 0.65,
    shakeTimer: 0,
    shakeIntensity: 0,
    flashTimer: 0,
    flashColor: PALETTE.goldBright,
    lastLossReason: "",
    shatterLane: null,
    shatterX: 0,
    gabriel: {
      lane: startLane,
      x: LANES[startLane].rightX - 4,
      facing: "left",
      running: false,
      pourTimer: 0,
      animTimer: 0,
      shocked: false,
    },
    customers: [],
    mugs: [],
    pins: [],
    particles: [],
    popups: [],
    teleportFlashes: [],
    doorFlashes: [],
    nextEntityId: 1,
  };
}

export function startNewGame(state: TapperGameState): void {
  const fresh = createInitialGameState();
  Object.assign(state, fresh);
  state.phase = "playing";
  state.spawnTimer = 0.35;
  soundEngine.playCoinStart();
  soundEngine.setBgmActive(true);
  // Spawn an immediate first customer so action starts right away
  spawnCustomer(state, 1);
}

export function returnToTitle(state: TapperGameState): void {
  const fresh = createInitialGameState();
  Object.assign(state, fresh);
  state.phase = "title";
  soundEngine.setBgmActive(false);
}

export function teleportGabriel(state: TapperGameState, delta: -1 | 1): void {
  if (state.phase !== "playing") return;
  const oldLane = state.gabriel.lane;
  const nextLane = Math.max(0, Math.min(LANES.length - 1, oldLane + delta));
  if (nextLane === oldLane) {
    // Even if already at top/bottom lane, if Gabriel was out on the counter, snap him back to tap
    const homeX = LANES[oldLane].rightX - 4;
    if (Math.abs(state.gabriel.x - homeX) > 6) {
      addTeleportFlash(state, oldLane, state.gabriel.x);
      state.gabriel.x = homeX;
      state.gabriel.facing = "left";
      addTeleportFlash(state, oldLane, homeX);
      soundEngine.playTeleport(oldLane);
    }
    return;
  }

  addTeleportFlash(state, oldLane, state.gabriel.x);
  state.gabriel.lane = nextLane;
  state.gabriel.x = LANES[nextLane].rightX - 4;
  state.gabriel.facing = "left";
  state.gabriel.running = false;
  addTeleportFlash(state, nextLane, state.gabriel.x);
  soundEngine.playTeleport(nextLane);
}

export function slideReviewMug(state: TapperGameState): void {
  if (state.phase !== "playing") return;
  if (state.gabriel.pourTimer > 0) return;

  const laneCfg = LANES[state.gabriel.lane];
  const homeX = laneCfg.rightX - 4;

  // If Gabriel was running down the lane for a Gold Pin, snap him cleanly back to the tap dispenser
  if (Math.abs(state.gabriel.x - homeX) > 6) {
    addTeleportFlash(state, state.gabriel.lane, state.gabriel.x);
    state.gabriel.x = homeX;
    addTeleportFlash(state, state.gabriel.lane, homeX);
  }

  state.gabriel.facing = "left";
  state.gabriel.pourTimer = POUR_COOLDOWN;

  const mugX = laneCfg.rightX - 18;
  state.mugs.push({
    id: state.nextEntityId++,
    lane: state.gabriel.lane,
    x: mugX,
    speed: -MUG_SLIDE_SPEED,
    sparkleTimer: 0,
  });

  // Tap pour golden fizz sparkles
  spawnBurst(state, mugX + 4, laneCfg.y - 10, 6, [
    PALETTE.goldGlow,
    PALETTE.goldBright,
    PALETTE.tealBright,
  ], 65);

  soundEngine.playSlideReview();
}

export function stepGame(
  state: TapperGameState,
  dt: number,
  held: HeldInput
): void {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  state.time += clampedDt;

  // Always animate particles, popups, flashes, and screen shake
  updateEffects(state, clampedDt);

  if (state.phase === "title" || state.phase === "gameOver") {
    return;
  }

  if (state.phase === "lifeLost") {
    state.phaseTimer -= clampedDt;
    if (state.phaseTimer <= 0) {
      if (state.lives <= 0) {
        state.phase = "gameOver";
        soundEngine.setBgmActive(false);
        soundEngine.playGameOver();
      } else {
        resetAfterLifeLoss(state);
      }
    }
    return;
  }

  if (state.phase === "waveClear") {
    state.phaseTimer -= clampedDt;
    if (state.phaseTimer <= 0) {
      advanceToNextWave(state);
    }
    return;
  }

  // === PLAYING PHASE ===
  if (state.gabriel.pourTimer > 0) {
    state.gabriel.pourTimer = Math.max(0, state.gabriel.pourTimer - clampedDt);
  }

  if (state.comboTimer > 0) {
    state.comboTimer -= clampedDt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
    }
  }

  // Handle Gabriel running left/right along the current counter lane for Gold Map Pins
  const curLane = LANES[state.gabriel.lane];
  const minRunX = curLane.leftX + 18;
  const maxRunX = curLane.rightX - 4;
  let moveDir = 0;
  if (held.left && !held.right) moveDir = -1;
  else if (held.right && !held.left) moveDir = 1;

  if (moveDir !== 0 && state.gabriel.pourTimer <= 0.04) {
    state.gabriel.x = Math.max(
      minRunX,
      Math.min(maxRunX, state.gabriel.x + moveDir * GABRIEL_RUN_SPEED * clampedDt)
    );
    state.gabriel.facing = moveDir < 0 ? "left" : "right";
    state.gabriel.running = true;
    state.gabriel.animTimer += clampedDt * 12;
  } else {
    state.gabriel.running = false;
    state.gabriel.animTimer += clampedDt * 3;
    // Face left toward incoming customers when standing at the tap
    if (Math.abs(state.gabriel.x - maxRunX) <= 6) {
      state.gabriel.facing = "left";
    }
  }

  // Spawn impatient customers up to the wave quota
  const remainingToSpawn = state.waveQuota - state.totalSpawnedInWave;
  if (remainingToSpawn > 0) {
    state.spawnTimer -= clampedDt;
    const maxConcurrent = Math.min(9, 3 + state.wave);
    const activeMarchers = state.customers.filter(
      (c) => c.state === "marching"
    ).length;

    if (state.spawnTimer <= 0 && activeMarchers < maxConcurrent) {
      spawnCustomer(state);
      const baseInterval = Math.max(0.68, 2.05 - (state.wave - 1) * 0.2);
      state.spawnTimer = baseInterval * (0.72 + Math.random() * 0.56);
    }
  }

  // Update Gold Map Pins (tips) & check collection by Gabriel
  for (let i = state.pins.length - 1; i >= 0; i--) {
    const pin = state.pins[i];
    pin.life -= clampedDt;
    pin.bobPhase += clampedDt * 6;

    if (pin.life <= 0) {
      state.pins.splice(i, 1);
      continue;
    }

    if (
      pin.lane === state.gabriel.lane &&
      Math.abs(state.gabriel.x - pin.x) <= 22
    ) {
      const laneY = LANES[pin.lane].y;
      state.score += pin.points;
      state.pinsCollected += 1;
      spawnBurst(state, pin.x, laneY - 12, 16, [
        PALETTE.goldGlow,
        PALETTE.goldBright,
        PALETTE.tealBright,
        PALETTE.cream,
      ], 110);
      addPopup(state, pin.x, laneY - 22, `+${pin.points} PIN!`, PALETTE.goldGlow);
      soundEngine.playCollectGoldPin();
      state.pins.splice(i, 1);
    }
  }

  // Update sliding 5-Star Review Mugs
  for (let i = state.mugs.length - 1; i >= 0; i--) {
    const mug = state.mugs[i];
    const laneCfg = LANES[mug.lane];
    mug.x += mug.speed * clampedDt;
    mug.sparkleTimer += clampedDt;

    if (mug.sparkleTimer >= 0.045) {
      mug.sparkleTimer = 0;
      state.particles.push({
        x: mug.x + 8,
        y: laneCfg.y - 8 + (Math.random() - 0.5) * 6,
        vx: 20 + Math.random() * 25,
        vy: -12 - Math.random() * 18,
        color: Math.random() < 0.5 ? PALETTE.goldGlow : PALETTE.tealGlow,
        size: 2,
        life: 0.22,
        maxLife: 0.22,
        gravity: 30,
      });
    }

    // Check collision with the rightmost marching customer in this lane
    let hitCustomer = null;
    for (const c of state.customers) {
      if (c.lane !== mug.lane || c.state !== "marching") continue;
      if (mug.x <= c.x + 15 && mug.x >= c.x - 18) {
        if (!hitCustomer || c.x > hitCustomer.x) {
          hitCustomer = c;
        }
      }
    }

    if (hitCustomer) {
      // Customer catches glowing 5-Star Review mug and gets pushed off the left side!
      hitCustomer.state = "pushedBack";
      state.mugs.splice(i, 1);

      state.combo += 1;
      state.comboTimer = 2.6;
      const comboBonus = state.combo > 1 ? Math.min(200, (state.combo - 1) * 50) : 0;
      const awarded = hitCustomer.points + comboBonus;
      state.score += awarded;

      const laneY = laneCfg.y;
      spawnBurst(state, hitCustomer.x, laneY - 14, 14, [
        PALETTE.goldGlow,
        PALETTE.goldBright,
        PALETTE.tealBright,
      ], 95);

      const label =
        state.combo >= 3
          ? `+${awarded} 5* x${state.combo}!`
          : `+${awarded} 5*!`;
      addPopup(state, hitCustomer.x, laneY - 24, label, PALETTE.goldBright);
      soundEngine.playSatisfyCustomer(state.combo);

      // Customers occasionally leave a Gold Map Pin (tip) on the counter!
      if (!hitCustomer.hasDroppedPin) {
        const dropChance = 0.34;
        if (Math.random() < dropChance) {
          maybeSpawnGoldPin(state, hitCustomer.lane, hitCustomer.x);
          hitCustomer.hasDroppedPin = true;
        }
      }
      continue;
    }

    // Did mug slide all the way down an empty lane and shatter at the left end?
    if (mug.x <= laneCfg.leftX + 5) {
      state.mugs.splice(i, 1);
      state.shatterLane = mug.lane;
      state.shatterX = laneCfg.leftX + 6;
      spawnBurst(state, laneCfg.leftX + 8, laneCfg.y - 6, 24, [
        PALETTE.goldGlow,
        PALETTE.goldBright,
        PALETTE.cream,
        PALETTE.danger,
      ], 140);
      addPopup(
        state,
        laneCfg.leftX + 44,
        laneCfg.y - 20,
        "MUG SHATTERED!",
        PALETTE.dangerGlow
      );
      soundEngine.playShatterMug();
      triggerLifeLoss(state, "5-STAR MUG SHATTERED ON EMPTY LANE!");
      return;
    }
  }

  // Update Customers (marching right OR pushed back off left edge)
  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    const laneCfg = LANES[c.lane];

    if (c.state === "pushedBack") {
      c.x -= PUSHBACK_SPEED * clampedDt;
      c.animTimer += clampedDt * 14;
      if (c.x < laneCfg.leftX - 18) {
        state.customers.splice(i, 1);
        state.servedInWave += 1;
      }
      continue;
    }

    // Marching steadily rightward
    c.x += c.speed * clampedDt;
    c.animTimer += clampedDt * (6 + c.speed * 0.06);
    const span = Math.max(1, laneCfg.rightX - laneCfg.leftX);
    c.impatientLevel = Math.max(0, Math.min(1, (c.x - laneCfg.leftX) / span));

    // Check if customer collided with Gabriel while Gabriel is running down the lane
    const gabrielOutOnLane =
      c.lane === state.gabriel.lane &&
      Math.abs(state.gabriel.x - (laneCfg.rightX - 4)) > 12;
    if (gabrielOutOnLane && Math.abs(c.x - state.gabriel.x) <= 15) {
      addPopup(
        state,
        c.x,
        laneCfg.y - 24,
        "1-STAR REVIEW!",
        PALETTE.dangerGlow
      );
      triggerLifeLoss(state, "IMPATIENT CUSTOMER CAUGHT GABRIEL!");
      return;
    }

    // Check if customer reached Agent Gabriel at the right end of the counter
    if (c.x >= laneCfg.rightX - 18) {
      state.gabriel.lane = c.lane;
      state.gabriel.x = laneCfg.rightX - 4;
      addPopup(
        state,
        laneCfg.rightX - 40,
        laneCfg.y - 26,
        "TOO SLOW!",
        PALETTE.dangerGlow
      );
      triggerLifeLoss(state, "CUSTOMER REACHED THE TAP STATION!");
      return;
    }
  }

  // Check if Wave is cleared!
  if (
    state.totalSpawnedInWave >= state.waveQuota &&
    state.customers.length === 0
  ) {
    const waveBonus = 500 + (state.wave - 1) * 250;
    state.score += waveBonus;
    state.phase = "waveClear";
    state.phaseTimer = 2.1;
    state.mugs = [];
    addPopup(
      state,
      240,
      145,
      `SHIFT ${state.wave} CLEAR! +${waveBonus}`,
      PALETTE.goldGlow
    );
    // Celebratory fireworks
    for (let k = 0; k < 4; k++) {
      spawnBurst(
        state,
        110 + k * 85,
        90 + (k % 2) * 55,
        18,
        [PALETTE.goldBright, PALETTE.tealBright, PALETTE.goldGlow, PALETTE.cream],
        125
      );
    }
    soundEngine.playWaveClear();
  }
}

function spawnCustomer(state: TapperGameState, forcedLane?: number): void {
  if (state.totalSpawnedInWave >= state.waveQuota) return;

  // Pick a lane that doesn't already have a customer right at the doorway
  const candidates: number[] = [];
  for (let laneIdx = 0; laneIdx < LANES.length; laneIdx++) {
    const laneCfg = LANES[laneIdx];
    const crowdedAtDoor = state.customers.some(
      (c) =>
        c.lane === laneIdx &&
        c.state === "marching" &&
        c.x < laneCfg.leftX + 46
    );
    if (!crowdedAtDoor) candidates.push(laneIdx);
  }

  const lane =
    forcedLane !== undefined && candidates.includes(forcedLane)
      ? forcedLane
      : candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : Math.floor(Math.random() * LANES.length);

  const laneCfg = LANES[lane];
  const spec = CUSTOMER_TYPES[Math.floor(Math.random() * CUSTOMER_TYPES.length)];

  // Speed increases steadily each wave while remaining fair and playable
  const baseSpeed = 27 + (state.wave - 1) * 5.2;
  const speed = baseSpeed * spec.speedMul * (0.92 + Math.random() * 0.16);

  state.customers.push({
    id: state.nextEntityId++,
    lane,
    kind: spec.kind,
    x: laneCfg.leftX + 10,
    speed,
    state: "marching",
    animTimer: Math.random() * 4,
    points: spec.points,
    impatientLevel: 0,
    hasDroppedPin: false,
  });

  state.totalSpawnedInWave += 1;
  state.doorFlashes.push({ lane, timer: 0.35 });
}

function maybeSpawnGoldPin(
  state: TapperGameState,
  lane: number,
  rawX: number
): void {
  const laneCfg = LANES[lane];
  // Limit to 1 active pin per lane so the counter stays clean and legible
  if (state.pins.some((p) => p.lane === lane)) return;
  const clampedX = Math.max(
    laneCfg.leftX + 34,
    Math.min(laneCfg.rightX - 48, rawX)
  );
  const points = 500 + (state.wave - 1) * 100;
  state.pins.push({
    id: state.nextEntityId++,
    lane,
    x: clampedX,
    life: PIN_LIFETIME,
    maxLife: PIN_LIFETIME,
    points,
    bobPhase: 0,
  });
}

function triggerLifeLoss(state: TapperGameState, reason: string): void {
  state.lives = Math.max(0, state.lives - 1);
  state.combo = 0;
  state.comboTimer = 0;
  state.phase = "lifeLost";
  state.phaseTimer = 1.55;
  state.lastLossReason = reason;
  state.gabriel.shocked = true;
  state.shakeTimer = 0.4;
  state.shakeIntensity = 6;
  state.flashTimer = 0.25;
  state.flashColor = PALETTE.danger;
  soundEngine.playLoseLife();
}

function resetAfterLifeLoss(state: TapperGameState): void {
  // Refund unserved spawned customers so wave quota stays accurate
  const unserved = state.customers.filter((c) => c.state === "marching").length;
  state.totalSpawnedInWave = Math.max(
    state.servedInWave,
    state.totalSpawnedInWave - unserved
  );
  state.customers = [];
  state.mugs = [];
  state.shatterLane = null;
  state.gabriel.shocked = false;
  state.gabriel.lane = 0;
  state.gabriel.x = LANES[0].rightX - 4;
  state.gabriel.facing = "left";
  state.gabriel.pourTimer = 0;
  state.spawnTimer = 0.6;
  state.phase = "playing";
}

function advanceToNextWave(state: TapperGameState): void {
  state.wave += 1;
  state.servedInWave = 0;
  state.totalSpawnedInWave = 0;
  state.waveQuota = 10 + (state.wave - 1) * 4;
  state.customers = [];
  state.mugs = [];
  state.pins = [];
  state.shatterLane = null;
  state.gabriel.lane = 0;
  state.gabriel.x = LANES[0].rightX - 4;
  state.gabriel.facing = "left";
  state.gabriel.shocked = false;
  state.spawnTimer = 0.45;
  state.phase = "playing";
  spawnCustomer(state);
}

function addTeleportFlash(
  state: TapperGameState,
  lane: number,
  x: number
): void {
  state.teleportFlashes.push({
    lane,
    x,
    life: 0.18,
    maxLife: 0.18,
  });
}

function spawnBurst(
  state: TapperGameState,
  x: number,
  y: number,
  count: number,
  colors: string[],
  speed: number
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const spd = speed * (0.4 + Math.random() * 0.8);
    const maxLife = 0.3 + Math.random() * 0.25;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 28,
      color: colors[i % colors.length],
      size: Math.random() < 0.45 ? 3 : 2,
      life: maxLife,
      maxLife,
      gravity: 190,
    });
  }
}

function addPopup(
  state: TapperGameState,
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

function updateEffects(state: TapperGameState, dt: number): void {
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }
  if (state.flashTimer > 0) {
    state.flashTimer = Math.max(0, state.flashTimer - dt);
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.y -= 26 * dt;
    pop.life -= dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }

  for (let i = state.teleportFlashes.length - 1; i >= 0; i--) {
    const tf = state.teleportFlashes[i];
    tf.life -= dt;
    if (tf.life <= 0) state.teleportFlashes.splice(i, 1);
  }

  for (let i = state.doorFlashes.length - 1; i >= 0; i--) {
    const df = state.doorFlashes[i];
    df.timer -= dt;
    if (df.timer <= 0) state.doorFlashes.splice(i, 1);
  }
}

export function getSnapshot(
  state: TapperGameState,
  topScore: number,
  lowestBoardScore: number
): GameSnapshot {
  return {
    phase: state.phase,
    score: state.score,
    highScore: Math.max(topScore, state.score),
    lives: state.lives,
    wave: state.wave,
    servedInWave: state.servedInWave,
    waveQuota: state.waveQuota,
    combo: state.combo,
    pinsCollected: state.pinsCollected,
    lastLossReason: state.lastLossReason,
    isNewHighScore: state.score > 0 && state.score > lowestBoardScore,
  };
}
