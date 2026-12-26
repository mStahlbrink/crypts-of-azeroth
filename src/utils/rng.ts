/**
 * Seedable deterministic PRNG (Mulberry32) for reproducible run seeds and layouts.
 */
class GameRng {
  private state = 0x12345678;
  private seeded = false;
  private seedLabel = '';

  setRandom(): void {
    this.seeded = false;
    this.seedLabel = '';
    this.state = (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
  }

  setSeed(seedString: string): void {
    this.seeded = true;
    this.seedLabel = seedString;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedString.length; i++) {
      h ^= seedString.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    this.state = h || 0x9e3779b9;
  }

  isSeeded(): boolean {
    return this.seeded;
  }

  getSeedLabel(): string {
    return this.seedLabel;
  }

  next(): number {
    if (!this.seeded) return Math.random();
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  int(min: number, maxInclusive: number): number {
    return min + Math.floor(this.next() * (maxInclusive - min + 1));
  }

  pick<T>(arr: readonly T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }

  shuffle<T>(arr: readonly T[]): T[] {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
}

export const gameRng = new GameRng();

const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRandomSeed(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)];
  }
  return `AZEROTH-${code}`;
}
