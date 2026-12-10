/**
 * Shared 1980s 8-Bit Chiptune Web Audio Synthesizer for Rank-in-Maps Arcade
 * Supports Tapper, Paperboy, Cabinet Hub chimes, and future Academy games.
 */

const MUTE_KEY = "rankinmaps:arcade:mute";
const BGM_KEY = "rankinmaps:arcade:bgm";

export type BgmTrack = "tapper" | "paperboy" | "classic";

// Tapper 1983 ragtime-inspired 8-bit groove
const TAPPER_LEAD: readonly number[] = [
  523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
  587.33, 659.25, 698.46, 587.33, 523.25, 0, 392.0, 0,
  523.25, 0, 659.25, 783.99, 1046.5, 0, 987.77, 880.0,
  783.99, 659.25, 587.33, 659.25, 523.25, 0, 0, 0,
];

const TAPPER_BASS: readonly number[] = [
  130.81, 196.0, 164.81, 196.0, 174.61, 220.0, 196.0, 164.81,
  146.83, 220.0, 196.0, 146.83, 130.81, 196.0, 130.81, 196.0,
  130.81, 196.0, 164.81, 196.0, 220.0, 174.61, 196.0, 146.83,
  196.0, 164.81, 146.83, 196.0, 130.81, 164.81, 196.0, 130.81,
];

// Paperboy 1984 energetic upbeat cycling 8-bit melody
const PAPERBOY_LEAD: readonly number[] = [
  587.33, 0, 739.99, 880.0, 0, 987.77, 880.0, 739.99,
  659.25, 0, 783.99, 987.77, 880.0, 739.99, 659.25, 0,
  587.33, 739.99, 880.0, 1174.66, 0, 1108.73, 987.77, 880.0,
  783.99, 659.25, 739.99, 880.0, 587.33, 0, 0, 0,
];

const PAPERBOY_BASS: readonly number[] = [
  146.83, 220.0, 146.83, 220.0, 196.0, 246.94, 196.0, 220.0,
  164.81, 246.94, 164.81, 246.94, 220.0, 164.81, 220.0, 164.81,
  146.83, 220.0, 185.0, 220.0, 196.0, 246.94, 220.0, 196.0,
  164.81, 196.0, 220.0, 164.81, 146.83, 185.0, 220.0, 146.83,
];

// Classic 1982 neon synth-arcade pulse loop (D minor / F major)
const CLASSIC_LEAD: readonly number[] = [
  440.0, 0, 523.25, 587.33, 0, 659.25, 587.33, 523.25,
  440.0, 0, 392.0, 440.0, 523.25, 0, 392.0, 0,
  587.33, 0, 659.25, 698.46, 0, 880.0, 698.46, 659.25,
  587.33, 523.25, 440.0, 523.25, 587.33, 0, 0, 0,
];

const CLASSIC_BASS: readonly number[] = [
  146.83, 146.83, 220.0, 146.83, 174.61, 174.61, 220.0, 174.61,
  130.81, 130.81, 196.0, 130.81, 146.83, 164.81, 196.0, 164.81,
  146.83, 146.83, 220.0, 146.83, 196.0, 196.0, 246.94, 196.0,
  174.61, 164.81, 146.83, 130.81, 146.83, 146.83, 220.0, 146.83,
];

class ChiptuneSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private bgmEnabled = true;
  private bgmPlaying = false;
  private bgmTrack: BgmTrack = "tapper";
  private bgmStep = 0;
  private bgmTimer: number | null = null;

  constructor() {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        this.muted = window.localStorage.getItem(MUTE_KEY) === "1";
        const storedBgm = window.localStorage.getItem(BGM_KEY);
        if (storedBgm !== null) {
          this.bgmEnabled = storedBgm !== "0";
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  public unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0 : 0.85,
        this.ctx.currentTime
      );
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isBgmEnabled(): boolean {
    return this.bgmEnabled;
  }

  public toggleMute(): boolean {
    this.unlock();
    this.muted = !this.muted;
    try {
      window.localStorage.setItem(MUTE_KEY, this.muted ? "1" : "0");
    } catch {
      // ignore
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(
        this.muted ? 0 : 0.85,
        now + 0.04
      );
    }
    return this.muted;
  }

  public toggleBgm(): boolean {
    this.unlock();
    this.bgmEnabled = !this.bgmEnabled;
    try {
      window.localStorage.setItem(BGM_KEY, this.bgmEnabled ? "1" : "0");
    } catch {
      // ignore
    }
    if (!this.bgmEnabled) {
      this.stopBgmLoop();
    } else if (this.bgmPlaying) {
      this.startBgmLoop();
    }
    return this.bgmEnabled;
  }

  public setBgmActive(active: boolean, track?: BgmTrack): void {
    if (track && track !== this.bgmTrack) {
      this.bgmTrack = track;
      this.stopBgmLoop();
    }
    this.bgmPlaying = active;
    if (active && this.bgmEnabled) {
      this.startBgmLoop();
    } else {
      this.stopBgmLoop();
    }
  }

  private startBgmLoop(): void {
    if (typeof window === "undefined") return;
    if (this.bgmTimer !== null) return;
    this.bgmStep = 0;
    const stepMs =
      this.bgmTrack === "paperboy"
        ? 140
        : this.bgmTrack === "classic"
        ? 145
        : 155;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled || !this.bgmPlaying) return;
      if (!this.ctx || !this.masterGain || this.ctx.state !== "running") return;

      const leadArr =
        this.bgmTrack === "paperboy"
          ? PAPERBOY_LEAD
          : this.bgmTrack === "classic"
          ? CLASSIC_LEAD
          : TAPPER_LEAD;
      const bassArr =
        this.bgmTrack === "paperboy"
          ? PAPERBOY_BASS
          : this.bgmTrack === "classic"
          ? CLASSIC_BASS
          : TAPPER_BASS;
      const now = this.ctx.currentTime;
      const leadFreq = leadArr[this.bgmStep % leadArr.length];
      const bassFreq = bassArr[this.bgmStep % bassArr.length];

      if (leadFreq > 0) {
        this.tone(leadFreq, "square", now, 0.09, 0.03);
      }
      if (bassFreq > 0) {
        this.tone(bassFreq, "triangle", now, 0.115, 0.045);
      }
      if (this.bgmStep % 2 === 1) {
        this.noise(now, 0.022, 0.013, 3400);
      }

      this.bgmStep = (this.bgmStep + 1) % leadArr.length;
    }, stepMs);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  // === SHARED CABINET HUB SFX ===
  public playHubSelect(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.tone(587.33, "square", now, 0.045, 0.065, 880);
  }

  public playCoinStart(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.tone(987.77, "square", now, 0.07, 0.095);
    this.tone(1318.51, "square", now + 0.07, 0.22, 0.1);
  }

  public playHighScore(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((f, i) => {
      this.tone(f, "square", now + i * 0.07, i === 5 ? 0.34 : 0.08, 0.095);
    });
  }

  public playWaveClear(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    const times = [0, 0.08, 0.16, 0.24, 0.34];
    notes.forEach((freq, i) => {
      this.tone(freq, "square", now + times[i], i === 4 ? 0.36 : 0.085, 0.1);
    });
  }

  public playLoseLife(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 369.99, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      this.tone(
        freq,
        "sawtooth",
        now + 0.08 + i * 0.095,
        i === 4 ? 0.34 : 0.09,
        0.095,
        i === 4 ? 174.61 : undefined
      );
    });
  }

  public playGameOver(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [329.63, 311.13, 293.66, 261.63, 196.0];
    notes.forEach((f, i) => {
      this.tone(
        f,
        "square",
        now + i * 0.14,
        i === 4 ? 0.45 : 0.13,
        0.09,
        i === 4 ? 146.83 : undefined
      );
    });
  }

  // === GAME #1: TAPPER SFX ===
  public playTeleport(lane: number): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = 660 - lane * 95;
    this.tone(base, "square", now, 0.045, 0.075, base * 1.42);
    this.tone(base * 1.42, "triangle", now + 0.035, 0.045, 0.055);
  }

  public playSlideReview(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.noise(now, 0.06, 0.05, 1900);
    this.tone(320, "square", now, 0.095, 0.085, 840);
    this.tone(640, "triangle", now + 0.05, 0.08, 0.055, 1080);
  }

  public playSatisfyCustomer(combo = 1): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const semitoneBoost = Math.min(8, Math.max(0, combo - 1));
    const mult = Math.pow(2, semitoneBoost / 12);
    this.tone(523.25 * mult, "square", now, 0.06, 0.09);
    this.tone(659.25 * mult, "square", now + 0.055, 0.065, 0.095);
    this.tone(1046.5 * mult, "square", now + 0.11, 0.13, 0.1, 1174.66 * mult);
  }

  public playCollectGoldPin(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [987.77, 1318.51, 1567.98, 2093.0];
    notes.forEach((freq, i) => {
      this.tone(
        freq,
        i === 3 ? "triangle" : "square",
        now + i * 0.05,
        i === 3 ? 0.24 : 0.07,
        0.095
      );
    });
  }

  public playShatterMug(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.noise(now, 0.18, 0.14, 2800);
    this.noise(now + 0.05, 0.15, 0.1, 4600);
    this.tone(1480, "square", now, 0.05, 0.07, 420);
    this.tone(1120, "sawtooth", now + 0.04, 0.07, 0.06, 260);
  }

  // === GAME #2: PAPERBOY SFX ===
  public playThrowCitation(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.noise(now, 0.05, 0.045, 2600);
    this.tone(520, "triangle", now, 0.085, 0.08, 240);
  }

  public playMailboxHit(streak = 1): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const mult = Math.pow(2, Math.min(7, Math.max(0, streak - 1)) / 12);
    // Crisp metallic mailbox clang + verified chime
    this.tone(783.99 * mult, "square", now, 0.05, 0.09);
    this.tone(1174.66 * mult, "square", now + 0.05, 0.11, 0.095);
    this.tone(1567.98 * mult, "triangle", now + 0.11, 0.14, 0.08);
  }

  public playPorchDeliver(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.tone(440, "square", now, 0.06, 0.08);
    this.tone(659.25, "triangle", now + 0.055, 0.1, 0.08);
  }

  public playRoadblockCrash(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.noise(now, 0.24, 0.16, 1100);
    this.tone(180, "sawtooth", now, 0.22, 0.11, 55);
  }

  public playBundlePickup(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.tone(659.25, "square", now, 0.05, 0.08);
    this.tone(880, "square", now + 0.045, 0.08, 0.085);
    this.tone(1318.51, "triangle", now + 0.095, 0.12, 0.085);
  }

  // === CLASSIC RUNTIME.JS ENGINE SFX BRIDGE ===
  public playEngineSfx(name: string, note = 0): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const pitchMult =
      note !== 0 ? Math.pow(2, Math.max(-12, Math.min(12, note)) / 12) : 1;

    switch (name) {
      case "jump":
        this.tone(280 * pitchMult, "square", now, 0.09, 0.08, 640 * pitchMult);
        break;
      case "coin":
        this.tone(987.77 * pitchMult, "square", now, 0.05, 0.075);
        this.tone(1318.51 * pitchMult, "square", now + 0.045, 0.095, 0.08);
        break;
      case "powerup":
        this.tone(523.25 * pitchMult, "square", now, 0.055, 0.08);
        this.tone(659.25 * pitchMult, "square", now + 0.05, 0.055, 0.085);
        this.tone(783.99 * pitchMult, "square", now + 0.1, 0.06, 0.09);
        this.tone(1046.5 * pitchMult, "triangle", now + 0.155, 0.16, 0.095);
        break;
      case "shoot":
        this.tone(860 * pitchMult, "square", now, 0.055, 0.065, 240 * pitchMult);
        break;
      case "hit":
        this.noise(now, 0.12, 0.11, 1400);
        this.tone(210 * pitchMult, "sawtooth", now, 0.14, 0.095, 85 * pitchMult);
        break;
      case "explode":
        this.noise(now, 0.22, 0.14, 950);
        this.tone(160 * pitchMult, "sawtooth", now, 0.18, 0.1, 52 * pitchMult);
        break;
      case "win":
        this.playWaveClear();
        break;
      case "select":
      default:
        this.tone(620 * pitchMult, "square", now, 0.045, 0.065, 920 * pitchMult);
        break;
    }
  }

  private tone(
    freqStart: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
    freqEnd?: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, freqEnd),
        startTime + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  private noise(
    startTime: number,
    duration: number,
    peakGain: number,
    centerFreq = 1800
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = i % 3 === 0 ? Math.random() * 2 - 1 : data[Math.max(0, i - 1)];
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(centerFreq, startTime);
    filter.Q.setValueAtTime(1.1, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.onended = () => {
      try {
        src.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    src.start(startTime);
    src.stop(startTime + duration + 0.015);
  }
}

export const soundEngine = new ChiptuneSoundEngine();
