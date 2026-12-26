import { saveStore } from '../state/saveStore';

export type MusicMode = 'off' | 'menu' | 'dungeon' | 'boss';
export type MusicBiome = 'crypt' | 'mine' | 'cathedral' | 'jungle' | 'volcanic' | 'void';

// Classic WoW-inspired biome melodies & basslines (Hz)
const MENU_ARP = [146.83, 174.61, 220.0, 261.63, 220.0, 174.61, 164.81, 220.0];
const BOSS_LEAD = [293.66, 311.13, 293.66, 220.0, 349.23, 329.63, 293.66, 261.63];
const BOSS_BASS = [73.42, 73.42, 87.31, 73.42, 98.0, 87.31, 82.41, 65.41];

interface BiomeTheme {
  tempoMs: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  arp: number[];
  bass: number[];
}

const BIOME_THEMES: Record<MusicBiome, BiomeTheme> = {
  // Shadowfang Keep, Scholomance, Stratholme — Gothic D-minor harpsichord
  crypt: {
    tempoMs: 370,
    leadWave: 'triangle',
    bassWave: 'sine',
    arp: [146.83, 220.0, 174.61, 164.81, 146.83, 233.08, 220.0, 174.61],
    bass: [73.42, 73.42, 87.31, 82.41, 73.42, 58.27, 65.41, 55.0],
  },
  // Deadmines, Gnomeregan — Syncopated E-minor mechanical pirate groove
  mine: {
    tempoMs: 310,
    leadWave: 'triangle',
    bassWave: 'triangle',
    arp: [164.81, 196.0, 246.94, 196.0, 220.0, 246.94, 293.66, 246.94],
    bass: [82.41, 98.0, 82.41, 73.42, 82.41, 110.0, 98.0, 73.42],
  },
  // Scarlet Monastery — Solemn C-minor Cathedral Pipe Organ
  cathedral: {
    tempoMs: 420,
    leadWave: 'triangle',
    bassWave: 'sine',
    arp: [130.81, 155.56, 196.0, 261.63, 233.08, 196.0, 155.56, 146.83],
    bass: [65.41, 65.41, 77.78, 65.41, 58.27, 65.41, 73.42, 65.41],
  },
  // Zul'Farrak, Sunken Temple, Maraudon — Pentatonic F-minor Tribal Jungle
  jungle: {
    tempoMs: 330,
    leadWave: 'triangle',
    bassWave: 'triangle',
    arp: [174.61, 207.65, 233.08, 261.63, 233.08, 207.65, 174.61, 155.56],
    bass: [87.31, 87.31, 65.41, 87.31, 98.0, 87.31, 77.78, 65.41],
  },
  // Molten Core, Blackrock Depths, Onyxia — Heavy A-minor Volcanic War Drums
  volcanic: {
    tempoMs: 280,
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    arp: [110.0, 164.81, 174.61, 164.81, 110.0, 196.0, 174.61, 146.83],
    bass: [55.0, 55.0, 65.41, 55.0, 55.0, 73.42, 65.41, 55.0],
  },
  // Naxxramas, Temple of Ahn'Qiraj — Eldritch Tritone Void Shimmer
  void: {
    tempoMs: 390,
    leadWave: 'sine',
    bassWave: 'triangle',
    arp: [185.0, 261.63, 246.94, 174.61, 185.0, 277.18, 207.65, 146.83],
    bass: [61.74, 61.74, 65.41, 58.27, 61.74, 55.0, 65.41, 58.27],
  },
};

export function biomeFromDecorStyle(decorStyle: string): MusicBiome {
  switch (decorStyle) {
    case 'mine':
      return 'mine';
    case 'cathedral':
      return 'cathedral';
    case 'desert':
    case 'temple':
      return 'jungle';
    case 'volcanic':
      return 'volcanic';
    case 'necropolis':
      return 'void';
    default:
      return 'crypt';
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private musicMode: MusicMode = 'off';
  private musicBiome: MusicBiome = 'crypt';
  private musicTimer: number | null = null;
  private stepIdx = 0;

  // Anti-clipping polyphony limiter & per-category rate throttler
  private activeSfxVoices = 0;
  private readonly maxSfxVoices = 10;
  private lastPlayedMs = new Map<string, number>();
  private pickupCombo = 0;
  private lastPickupMs = 0;

  private ensureContext(forMusic = false): AudioContext | null {
    const settings = saveStore.getData().settings;
    if (forMusic ? !settings.musicEnabled : !settings.sfxEnabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Master mastering chain: warm lowpass filter + transparent DynamicsCompressor -> master gain -> speakers.
      // Eliminates harsh square/sawtooth digital clipping & distortion during rapid multi-shots & AoE hits!
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.82;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, ctx.currentTime);
      compressor.knee.setValueAtTime(18, ctx.currentTime);
      compressor.ratio.setValueAtTime(8, ctx.currentTime);
      compressor.attack.setValueAtTime(0.003, ctx.currentTime);
      compressor.release.setValueAtTime(0.14, ctx.currentTime);

      const sfxFilter = ctx.createBiquadFilter();
      sfxFilter.type = 'lowpass';
      sfxFilter.frequency.setValueAtTime(3400, ctx.currentTime);
      sfxFilter.Q.setValueAtTime(0.65, ctx.currentTime);

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.86;
      sfxBus.connect(sfxFilter);
      sfxFilter.connect(compressor);

      const musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.setValueAtTime(2200, ctx.currentTime);
      const musicBus = ctx.createGain();
      musicBus.gain.value = 0.72;
      musicBus.connect(musicFilter);
      musicFilter.connect(compressor);

      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.sfxBus = sfxBus;
      this.musicBus = musicBus;
      this.noiseBuffer = this.buildNoiseBuffer(ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.65;
    }
    return buffer;
  }

  /** Rate-limit noisy per-frame combat events so 10 simultaneous hits produce 1 crisp sound instead of distorted fuzz. */
  private canPlay(key: string, minIntervalMs: number): boolean {
    const now = performance.now();
    const prev = this.lastPlayedMs.get(key) ?? 0;
    if (now - prev < minIntervalMs) return false;
    this.lastPlayedMs.set(key, now);
    return true;
  }

  private jitter(base: number, pct = 0.055): number {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.06,
    delay = 0,
    forMusic = false,
    priority = false
  ): void {
    const ctx = this.ensureContext(forMusic);
    if (!ctx) return;

    if (!forMusic) {
      if (!priority && this.activeSfxVoices >= this.maxSfxVoices) return;
      // Scale volume down gently as polyphony rises so dense fights stay smooth and fatigue-free
      const crowdScale = this.activeSfxVoices > 4 ? Math.max(0.5, 1 - (this.activeSfxVoices - 4) * 0.085) : 1;
      volume *= crowdScale;
      this.activeSfxVoices++;
    }

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const dest = forMusic ? this.musicBus ?? ctx.destination : this.sfxBus ?? ctx.destination;

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(24, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + Math.max(0.015, duration));

    const attack = Math.min(0.012, duration * 0.2);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.14, volume), now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    if (!forMusic) {
      osc.onended = () => {
        this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
      };
    }
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  /** Soft filtered noise burst for clean tactile impacts, tear pops, and explosions (zero buzzsaw clipping). */
  private playNoise(
    duration: number,
    filterFreq: number,
    volume = 0.05,
    filterType: BiquadFilterType = 'bandpass',
    delay = 0
  ): void {
    const ctx = this.ensureContext(false);
    if (!ctx || !this.noiseBuffer) return;
    if (this.activeSfxVoices >= this.maxSfxVoices) return;
    this.activeSfxVoices++;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.12, volume), now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxBus ?? ctx.destination);
    src.onended = () => {
      this.activeSfxVoices = Math.max(0, this.activeSfxVoices - 1);
    };
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /* ==================== BIOME-SPECIFIC PROCEDURAL MUSIC ==================== */

  setMusicMode(mode: MusicMode, biome?: MusicBiome): void {
    const nextBiome = biome ?? this.musicBiome;
    if (this.musicMode === mode && this.musicBiome === nextBiome && this.musicTimer !== null) return;
    this.musicMode = mode;
    this.musicBiome = nextBiome;
    this.restartMusicLoop();
  }

  syncMusicSetting(): void {
    if (!saveStore.getData().settings.musicEnabled) {
      this.stopMusicLoop();
    } else if (this.musicMode !== 'off' && this.musicTimer === null) {
      this.restartMusicLoop();
    }
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private restartMusicLoop(): void {
    this.stopMusicLoop();
    if (this.musicMode === 'off' || !saveStore.getData().settings.musicEnabled) return;

    const theme = BIOME_THEMES[this.musicBiome] ?? BIOME_THEMES.crypt;
    const tempoMs = this.musicMode === 'boss' ? 205 : this.musicMode === 'dungeon' ? theme.tempoMs : 480;
    this.stepIdx = 0;

    this.musicTimer = window.setInterval(() => {
      if (!saveStore.getData().settings.musicEnabled) {
        this.stopMusicLoop();
        return;
      }
      if (!this.ctx || this.ctx.state !== 'running') return;

      const idx = this.stepIdx % 8;
      if (this.musicMode === 'menu') {
        const note = MENU_ARP[idx];
        this.playTone(note, note, 0.44, 'triangle', 0.024, 0, true);
        if (idx % 4 === 0) {
          this.playTone(note / 2, note / 2, 0.9, 'sine', 0.03, 0, true);
        }
      } else if (this.musicMode === 'dungeon') {
        const arp = theme.arp[idx];
        const bass = theme.bass[idx];
        const leadVol = theme.leadWave === 'square' || theme.leadWave === 'sawtooth' ? 0.014 : 0.022;
        this.playTone(arp, arp * 0.996, (theme.tempoMs / 1000) * 0.85, theme.leadWave, leadVol, 0, true);
        if (idx % 2 === 0 || this.musicBiome === 'volcanic') {
          this.playTone(bass, bass, (theme.tempoMs / 1000) * 1.35, theme.bassWave, 0.028, 0, true);
        }
      } else if (this.musicMode === 'boss') {
        const lead = BOSS_LEAD[idx];
        const bass = BOSS_BASS[idx];
        this.playTone(lead, lead, 0.17, 'triangle', 0.024, 0, true);
        this.playTone(bass, bass * 0.98, 0.19, 'sine', 0.038, 0, true);
      }
      this.stepIdx++;
    }, tempoMs);
  }

  /* ==================== CLEAN, CRISP, NON-DISTORTED RETRO SFX ==================== */

  click(): void {
    if (!this.canPlay('click', 45)) return;
    this.playTone(430, 300, 0.055, 'triangle', 0.05);
  }

  hover(): void {
    if (!this.canPlay('hover', 55)) return;
    this.playTone(540, 610, 0.03, 'sine', 0.02);
  }

  locked(): void {
    if (!this.canPlay('locked', 110)) return;
    this.playTone(160, 118, 0.11, 'triangle', 0.055);
  }

  startRun(): void {
    this.playTone(220, 220, 0.2, 'triangle', 0.07, 0, false, true);
    this.playTone(277.18, 277.18, 0.2, 'triangle', 0.07, 0.08, false, true);
    this.playTone(329.63, 329.63, 0.32, 'triangle', 0.075, 0.16, false, true);
    this.playTone(440, 432, 0.45, 'sine', 0.065, 0.24, false, true);
  }

  shoot(style: string): void {
    // Rate-limited with gentle pitch variation so Soy Milk / Multi-Shot / Rapid Fire always sounds crisp, never clipped!
    if (!this.canPlay('shoot', 68)) return;
    switch (style) {
      case 'cleave_wave':
      case 'hammer':
        this.playTone(this.jitter(175, 0.07), this.jitter(82, 0.07), 0.095, 'triangle', 0.052);
        this.playNoise(0.055, 650, 0.028, 'bandpass');
        break;
      case 'frostbolt':
      case 'moonfire':
        this.playTone(this.jitter(640, 0.06), this.jitter(360, 0.06), 0.085, 'sine', 0.044);
        break;
      case 'arrow':
      case 'dagger':
      case 'eclipse_blade':
        this.playTone(this.jitter(470, 0.07), this.jitter(220, 0.07), 0.06, 'triangle', 0.042);
        this.playNoise(0.035, 1900, 0.018, 'highpass');
        break;
      case 'lightning':
        this.playTone(this.jitter(680, 0.08), this.jitter(240, 0.08), 0.075, 'triangle', 0.04);
        this.playNoise(0.045, 2200, 0.02, 'bandpass');
        break;
      default:
        this.playTone(this.jitter(330, 0.065), this.jitter(185, 0.065), 0.085, 'triangle', 0.045);
        break;
    }
  }

  parryClang(): void {
    if (!this.canPlay('parry', 80)) return;
    this.playTone(1180, 1120, 0.12, 'triangle', 0.068, 0, false, true);
    this.playTone(1760, 1600, 0.16, 'sine', 0.055, 0.012, false, true);
  }

  dingChime(): void {
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.07, 0, false, true);
    this.playTone(659.25, 659.25, 0.16, 'triangle', 0.07, 0.06, false, true);
    this.playTone(783.99, 783.99, 0.2, 'sine', 0.07, 0.12, false, true);
    this.playTone(1046.5, 1046.5, 0.34, 'sine', 0.075, 0.18, false, true);
  }

  legendaryBeam(): void {
    this.playTone(146.83, 110.0, 0.48, 'triangle', 0.075, 0, false, true);
    this.playTone(587.33, 587.33, 0.24, 'triangle', 0.068, 0.08, false, true);
    this.playTone(880.0, 880.0, 0.28, 'sine', 0.072, 0.18, false, true);
    this.playTone(1174.66, 1170.0, 0.45, 'sine', 0.068, 0.28, false, true);
  }

  disenchant(): void {
    this.playTone(640, 320, 0.11, 'triangle', 0.05, 0, false, true);
    this.playTone(900, 1280, 0.16, 'sine', 0.055, 0.07, false, true);
    this.playTone(1150, 1520, 0.2, 'triangle', 0.045, 0.14, false, true);
  }

  skill(): void {
    if (!this.canPlay('skill', 85)) return;
    this.playTone(250, 540, 0.18, 'triangle', 0.058);
    this.playTone(480, 780, 0.22, 'sine', 0.046, 0.04);
  }

  bombPlace(): void {
    if (!this.canPlay('bombPlace', 80)) return;
    this.playTone(300, 170, 0.085, 'triangle', 0.058);
  }

  bombBlast(): void {
    if (!this.canPlay('bombBlast', 95)) return;
    this.playTone(115, 34, 0.3, 'triangle', 0.095, 0, false, true);
    this.playNoise(0.26, 360, 0.085, 'lowpass');
  }

  polymorph(): void {
    if (!this.canPlay('poly', 110)) return;
    this.playTone(580, 880, 0.11, 'sine', 0.058, 0);
    this.playTone(820, 490, 0.15, 'triangle', 0.05, 0.08);
  }

  secretReveal(): void {
    this.playTone(392, 392, 0.12, 'triangle', 0.07, 0, false, true);
    this.playTone(466.16, 466.16, 0.12, 'triangle', 0.07, 0.1, false, true);
    this.playTone(587.33, 587.33, 0.14, 'triangle', 0.07, 0.2, false, true);
    this.playTone(783.99, 783.99, 0.36, 'sine', 0.075, 0.32, false, true);
  }

  bossIntro(): void {
    this.playTone(110, 82.41, 0.42, 'triangle', 0.08, 0, false, true);
    this.playTone(146.83, 138.59, 0.5, 'sine', 0.065, 0.12, false, true);
  }

  bossDeathBoom(): void {
    this.playTone(88, 28, 0.65, 'triangle', 0.095, 0, false, true);
    this.playNoise(0.32, 320, 0.08, 'lowpass');
    this.playTone(220, 440, 0.38, 'sine', 0.06, 0.16, false, true);
    this.playTone(329.63, 659.25, 0.48, 'triangle', 0.055, 0.28, false, true);
  }

  portalRumble(): void {
    this.playTone(78, 34, 0.8, 'triangle', 0.085, 0, false, true);
    this.playNoise(0.28, 260, 0.06, 'lowpass');
    this.playTone(392.0, 587.33, 0.34, 'sine', 0.058, 0.14, false, true);
    this.playTone(587.33, 880.0, 0.44, 'triangle', 0.062, 0.26, false, true);
  }

  dealPact(): void {
    this.playTone(196, 98, 0.32, 'triangle', 0.075, 0, false, true);
    this.playTone(293.66, 220, 0.38, 'sine', 0.06, 0.14, false, true);
  }

  enemyHit(): void {
    // Cooldown + soft warm thud & tear pop — ZERO harsh buzzsaw clipping when hitting crowds!
    if (!this.canPlay('enemyHit', 58)) return;
    this.playTone(this.jitter(205, 0.09), this.jitter(92, 0.09), 0.055, 'triangle', 0.046);
    this.playNoise(0.032, 1150, 0.022, 'bandpass');
  }

  enemyDie(): void {
    if (!this.canPlay('enemyDie', 75)) return;
    this.playTone(this.jitter(175, 0.08), this.jitter(58, 0.08), 0.13, 'triangle', 0.058);
    this.playNoise(0.08, 720, 0.032, 'lowpass');
  }

  playerHurt(): void {
    if (!this.canPlay('playerHurt', 140)) return;
    this.playTone(145, 58, 0.2, 'triangle', 0.09, 0, false, true);
    this.playNoise(0.14, 520, 0.055, 'lowpass');
  }

  pickup(): void {
    if (!this.canPlay('pickup', 48)) return;
    const now = performance.now();
    this.pickupCombo = now - this.lastPickupMs < 420 ? Math.min(6, this.pickupCombo + 1) : 0;
    this.lastPickupMs = now;
    const pitch = Math.pow(1.06, this.pickupCombo);
    this.playTone(560 * pitch, 820 * pitch, 0.11, 'triangle', 0.058);
  }

  roomClear(): void {
    this.playTone(392, 392, 0.14, 'triangle', 0.065, 0, false, true);
    this.playTone(493.88, 493.88, 0.14, 'triangle', 0.065, 0.09, false, true);
    this.playTone(587.33, 587.33, 0.28, 'triangle', 0.072, 0.18, false, true);
  }

  unlockFanfare(): void {
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.07, 0, false, true);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.07, 0.1, false, true);
    this.playTone(783.99, 783.99, 0.18, 'triangle', 0.07, 0.2, false, true);
    this.playTone(1046.5, 1046.5, 0.38, 'sine', 0.075, 0.3, false, true);
  }
}

export const sfx = new SoundEngine();
