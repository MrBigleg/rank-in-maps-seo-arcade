/**
 * Crisp 1983 8-bit Chiptune Web Audio Synthesizer
 * Square/pulse leads, triangle bass, retro noise percussion, and toggleable arcade BGM.
 */

const MUTE_KEY = "rankinmaps:tapper:mute";
const BGM_KEY = "rankinmaps:tapper:bgm";

// Playful 1983 Tapper-inspired ragtime/arcade 8-bit melody (Hz, 0 = rest)
const BGM_LEAD: readonly number[] = [
  523.25, 0, 659.25, 783.99, 880.0, 0, 783.99, 659.25,
  587.33, 659.25, 698.46, 587.33, 523.25, 0, 392.0, 0,
  523.25, 0, 659.25, 783.99, 1046.5, 0, 987.77, 880.0,
  783.99, 659.25, 587.33, 659.25, 523.25, 0, 0, 0,
];

const BGM_BASS: readonly number[] = [
  130.81, 196.0, 164.81, 196.0, 174.61, 220.0, 196.0, 164.81,
  146.83, 220.0, 196.0, 146.83, 130.81, 196.0, 130.81, 196.0,
  130.81, 196.0, 164.81, 196.0, 220.0, 174.61, 196.0, 146.83,
  196.0, 164.81, 146.83, 196.0, 130.81, 164.81, 196.0, 130.81,
];

class ChiptuneSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private bgmEnabled = true;
  private bgmPlaying = false;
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
      // Ignore storage access errors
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

  public setBgmActive(active: boolean): void {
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
    const stepMs = 155; // ~193 BPM eighth-note arcade groove
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || !this.bgmEnabled || !this.bgmPlaying) return;
      if (!this.ctx || !this.masterGain || this.ctx.state !== "running") return;

      const now = this.ctx.currentTime;
      const leadFreq = BGM_LEAD[this.bgmStep % BGM_LEAD.length];
      const bassFreq = BGM_BASS[this.bgmStep % BGM_BASS.length];

      if (leadFreq > 0) {
        this.tone(leadFreq, "square", now, 0.095, 0.032);
      }
      if (bassFreq > 0) {
        this.tone(bassFreq, "triangle", now, 0.12, 0.045);
      }
      if (this.bgmStep % 2 === 1) {
        this.noise(now, 0.025, 0.014, 3400);
      }

      this.bgmStep = (this.bgmStep + 1) % BGM_LEAD.length;
    }, stepMs);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  /** Instant lane teleport chirp (pitch scales with lane height) */
  public playTeleport(lane: number): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const base = 660 - lane * 95;
    this.tone(base, "square", now, 0.045, 0.075, base * 1.42);
    this.tone(base * 1.42, "triangle", now + 0.035, 0.045, 0.055);
  }

  /** Sliding a glowing 5-Star Review mug down the counter */
  public playSlideReview(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Tap fizz + crisp upward 8-bit slide whistle
    this.noise(now, 0.06, 0.05, 1900);
    this.tone(320, "square", now, 0.095, 0.085, 840);
    this.tone(640, "triangle", now + 0.05, 0.08, 0.055, 1080);
  }

  /** Customer catches the 5-Star Review mug and slides happily off-screen */
  public playSatisfyCustomer(combo = 1): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const semitoneBoost = Math.min(8, Math.max(0, combo - 1));
    const mult = Math.pow(2, semitoneBoost / 12);
    // Joyful 3-note 5-star review arpeggio
    this.tone(523.25 * mult, "square", now, 0.06, 0.09);
    this.tone(659.25 * mult, "square", now + 0.055, 0.065, 0.095);
    this.tone(1046.5 * mult, "square", now + 0.11, 0.13, 0.1, 1174.66 * mult);
  }

  /** Collecting a Gold Map Pin tip on the counter */
  public playCollectGoldPin(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Sparkling golden 4-note arcade bonus arpeggio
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

  /** Mug flies off an empty lane and shatters! */
  public playShatterMug(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Crunchy 8-bit glass shatter burst + high metallic tinkle
    this.noise(now, 0.18, 0.14, 2800);
    this.noise(now + 0.05, 0.15, 0.1, 4600);
    this.tone(1480, "square", now, 0.05, 0.07, 420);
    this.tone(1120, "sawtooth", now + 0.04, 0.07, 0.06, 260);
  }

  /** Losing a life (customer reached Gabriel or empty-lane shatter) */
  public playLoseLife(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Classic 1983 descending arcade defeat riff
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

  /** Wave / Ranking Tier shift cleared! */
  public playWaveClear(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    const times = [0, 0.08, 0.16, 0.24, 0.34];
    notes.forEach((freq, i) => {
      this.tone(
        freq,
        "square",
        now + times[i],
        i === 4 ? 0.36 : 0.085,
        0.1
      );
    });
  }

  /** Coin insert / Start Game fanfare */
  public playCoinStart(): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.tone(987.77, "square", now, 0.07, 0.095);
    this.tone(1318.51, "square", now + 0.07, 0.22, 0.1);
  }

  /** New High Score celebration */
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

  /** Game over solemn retro cadence */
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
      // Stepped 8-bit LFSR-style crunchy noise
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
