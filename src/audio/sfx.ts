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
    leadWave: 'square',
    bassWave: 'triangle',
    arp: [164.81, 196.0, 246.94, 196.0, 220.0, 246.94, 293.66, 246.94],
    bass: [82.41, 98.0, 82.41, 73.42, 82.41, 110.0, 98.0, 73.42],
  },
  // Scarlet Monastery — Solemn C-minor Cathedral Pipe Organ
  cathedral: {
    tempoMs: 420,
    leadWave: 'sawtooth',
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
    bassWave: 'sawtooth',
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
  private musicMode: MusicMode = 'off';
  private musicBiome: MusicBiome = 'crypt';
  private musicTimer: number | null = null;
  private stepIdx = 0;

  private ensureContext(forMusic = false): AudioContext | null {
    const settings = saveStore.getData().settings;
    if (forMusic ? !settings.musicEnabled : !settings.sfxEnabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume = 0.08,
    delay = 0,
    forMusic = false
  ): void {
    const ctx = this.ensureContext(forMusic);
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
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
        const leadVol = theme.leadWave === 'square' || theme.leadWave === 'sawtooth' ? 0.015 : 0.022;
        this.playTone(arp, arp * 0.996, (theme.tempoMs / 1000) * 0.85, theme.leadWave, leadVol, 0, true);
        if (idx % 2 === 0 || this.musicBiome === 'volcanic') {
          this.playTone(bass, bass, (theme.tempoMs / 1000) * 1.35, theme.bassWave, 0.03, 0, true);
        }
      } else if (this.musicMode === 'boss') {
        const lead = BOSS_LEAD[idx];
        const bass = BOSS_BASS[idx];
        this.playTone(lead, lead, 0.17, 'sawtooth', 0.022, 0, true);
        this.playTone(bass, bass * 0.98, 0.19, 'triangle', 0.04, 0, true);
      }
      this.stepIdx++;
    }, tempoMs);
  }

  /* ==================== DISTINCT RETRO SFX ==================== */

  click(): void {
    this.playTone(420, 290, 0.06, 'triangle', 0.06);
  }

  hover(): void {
    this.playTone(540, 620, 0.035, 'sine', 0.025);
  }

  locked(): void {
    this.playTone(150, 110, 0.14, 'sawtooth', 0.06);
  }

  startRun(): void {
    this.playTone(220, 220, 0.22, 'triangle', 0.08, 0);
    this.playTone(277.18, 277.18, 0.22, 'triangle', 0.08, 0.08);
    this.playTone(329.63, 329.63, 0.35, 'triangle', 0.09, 0.16);
    this.playTone(440, 430, 0.5, 'sine', 0.07, 0.24);
  }

  shoot(style: string): void {
    switch (style) {
      case 'cleave_wave':
      case 'hammer':
        this.playTone(180, 75, 0.12, 'sawtooth', 0.065);
        break;
      case 'frostbolt':
      case 'moonfire':
        this.playTone(760, 410, 0.11, 'sine', 0.055);
        break;
      case 'arrow':
      case 'dagger':
      case 'eclipse_blade':
        this.playTone(520, 230, 0.07, 'triangle', 0.055);
        break;
      case 'lightning':
        this.playTone(880, 180, 0.09, 'square', 0.045);
        break;
      default:
        this.playTone(340, 190, 0.12, 'triangle', 0.055);
        break;
    }
  }

  parryClang(): void {
    // Crisp metallic blade parry harmonic ring!
    this.playTone(1240, 1180, 0.14, 'triangle', 0.085, 0);
    this.playTone(1860, 1680, 0.18, 'sine', 0.07, 0.012);
    this.playTone(2480, 2100, 0.22, 'sine', 0.045, 0.025);
  }

  dingChime(): void {
    // Classic Warcraft ascending golden DING! fanfare
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.085, 0);
    this.playTone(659.25, 659.25, 0.16, 'triangle', 0.085, 0.06);
    this.playTone(783.99, 783.99, 0.2, 'sine', 0.085, 0.12);
    this.playTone(1046.5, 1046.5, 0.36, 'sine', 0.09, 0.18);
    this.playTone(1567.98, 1560.0, 0.48, 'sine', 0.06, 0.24);
  }

  legendaryBeam(): void {
    // Deep gong + sparkling golden chime for Legendary / Artifact drops!
    this.playTone(146.83, 110.0, 0.55, 'sawtooth', 0.08, 0);
    this.playTone(587.33, 587.33, 0.25, 'triangle', 0.08, 0.08);
    this.playTone(880.0, 880.0, 0.3, 'sine', 0.085, 0.18);
    this.playTone(1174.66, 1170.0, 0.5, 'sine', 0.08, 0.28);
  }

  disenchant(): void {
    // Arcane dust sparkle crackle
    this.playTone(680, 320, 0.12, 'sawtooth', 0.055, 0);
    this.playTone(920, 1320, 0.18, 'sine', 0.065, 0.07);
    this.playTone(1180, 1580, 0.22, 'triangle', 0.05, 0.14);
  }

  skill(): void {
    this.playTone(260, 620, 0.22, 'sawtooth', 0.065);
    this.playTone(520, 880, 0.28, 'sine', 0.055, 0.05);
  }

  bombPlace(): void {
    this.playTone(320, 180, 0.1, 'triangle', 0.07);
  }

  bombBlast(): void {
    this.playTone(130, 32, 0.34, 'sawtooth', 0.11);
    this.playTone(90, 28, 0.38, 'square', 0.07, 0.03);
  }

  polymorph(): void {
    this.playTone(620, 940, 0.12, 'sine', 0.07, 0);
    this.playTone(880, 520, 0.18, 'triangle', 0.06, 0.09);
  }

  secretReveal(): void {
    this.playTone(392, 392, 0.12, 'triangle', 0.08, 0);
    this.playTone(466.16, 466.16, 0.12, 'triangle', 0.08, 0.1);
    this.playTone(587.33, 587.33, 0.14, 'triangle', 0.08, 0.2);
    this.playTone(783.99, 783.99, 0.38, 'sine', 0.09, 0.32);
  }

  bossIntro(): void {
    this.playTone(110, 82.41, 0.45, 'sawtooth', 0.08, 0);
    this.playTone(146.83, 138.59, 0.55, 'triangle', 0.07, 0.12);
  }

  bossDeathBoom(): void {
    // Deep seismic dungeon tremor + triumphant harmonic shockwave on Boss Kill!
    this.playTone(92, 26, 0.72, 'sawtooth', 0.11, 0);
    this.playTone(65, 22, 0.85, 'triangle', 0.1, 0.04);
    this.playTone(220, 440, 0.42, 'sine', 0.07, 0.16);
    this.playTone(329.63, 659.25, 0.52, 'triangle', 0.065, 0.28);
  }

  portalRumble(): void {
    // Dimensional rift tear: low seismic rumble + shimmering crystalline chord!
    this.playTone(78, 34, 0.88, 'sawtooth', 0.095, 0);
    this.playTone(55, 28, 0.95, 'triangle', 0.09, 0.05);
    this.playTone(392.0, 587.33, 0.36, 'sine', 0.065, 0.14);
    this.playTone(587.33, 880.0, 0.48, 'triangle', 0.07, 0.26);
    this.playTone(783.99, 1174.66, 0.62, 'sine', 0.06, 0.38);
  }

  dealPact(): void {
    this.playTone(196, 98, 0.35, 'sawtooth', 0.08, 0);
    this.playTone(293.66, 220, 0.42, 'sine', 0.07, 0.14);
  }

  enemyHit(): void {
    this.playTone(240, 110, 0.065, 'square', 0.05);
  }

  enemyDie(): void {
    this.playTone(190, 58, 0.16, 'sawtooth', 0.065);
  }

  playerHurt(): void {
    this.playTone(150, 55, 0.22, 'sawtooth', 0.1);
    this.playTone(110, 48, 0.24, 'square', 0.06, 0.04);
  }

  pickup(): void {
    this.playTone(587, 880, 0.14, 'triangle', 0.07);
  }

  roomClear(): void {
    this.playTone(392, 392, 0.15, 'triangle', 0.07, 0);
    this.playTone(493.88, 493.88, 0.15, 'triangle', 0.07, 0.09);
    this.playTone(587.33, 587.33, 0.3, 'triangle', 0.08, 0.18);
  }

  unlockFanfare(): void {
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.08, 0);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.08, 0.1);
    this.playTone(783.99, 783.99, 0.18, 'triangle', 0.08, 0.2);
    this.playTone(1046.5, 1046.5, 0.42, 'sine', 0.09, 0.3);
  }
}

export const sfx = new SoundEngine();
