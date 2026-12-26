import type { RelicItemDef, RunDifficulty } from '../types/game';
import { gameRng } from '../utils/rng';

/**
 * Authentic Binding of Isaac: Repentance Drop Tables, Coin/Heart Sub-Types,
 * Uniform Item Pool Weights (with 0.5 / 0.2 rare weights), and Shop Level 1-5 Pricing!
 */

export type CoinSubKind = 'penny' | 'double_penny' | 'nickel' | 'dime' | 'lucky';

export interface RolledCoin {
  coinKind: CoinSubKind;
  value: number;
  label: string;
  color: string;
}

/**
 * Exact Isaac Coin Sub-Type Drop Rates:
 * - 1% Dime (10g)
 * - 5% Nickel (5g)
 * - 1% (up to 3% with Luck) Lucky Penny (1g + permanent +1 Luck)
 * - 93% Penny (1g, or 50% Double Penny 2g with Humbleing Bundle)
 */
export function rollIsaacCoin(luck = 0, humbleBundle = false): RolledCoin {
  const r = gameRng.next();
  const luckyChance = Math.min(0.03, 0.01 + Math.max(0, luck) * 0.004);
  if (r < 0.01) {
    return { coinKind: 'dime', value: 10, label: 'DIME (10g)', color: '#38bdf8' };
  }
  if (r < 0.06) {
    return { coinKind: 'nickel', value: 5, label: 'NICKEL (5g)', color: '#cbd5e1' };
  }
  if (r < 0.06 + luckyChance) {
    return { coinKind: 'lucky', value: 1, label: 'LUCKY COIN!', color: '#4ade80' };
  }
  if (humbleBundle && gameRng.next() < 0.5) {
    return { coinKind: 'double_penny', value: 2, label: 'DOUBLE COIN (2g)', color: '#fde047' };
  }
  return { coinKind: 'penny', value: 1, label: '1g', color: '#facc15' };
}

export interface RolledHeart {
  kind: 'heart' | 'soul_heart';
  value: number; // Half-hearts (1 = ½ red, 2 = full red/soul, 4 = double red)
  isDark?: boolean;
  label: string;
}

/**
 * Exact Isaac Heart Sub-Type Drop Rates:
 * - Mitre converts 33% of Heart drops into Soul Hearts
 * - Base: 65% Full Red, 20% Half Red, 10% Soul Heart, 3% Double Red, 2% Black Heart
 */
export function rollIsaacHeart(hasMitre = false, hardcore = false): RolledHeart {
  if (hardcore) {
    return { kind: 'soul_heart', value: 2, label: 'Soul Shield' };
  }
  const r = gameRng.next();
  if (hasMitre && r < 0.33) {
    return { kind: 'soul_heart', value: 2, label: 'Soul Shield' };
  }
  if (r < 0.02) {
    return { kind: 'soul_heart', value: 2, isDark: true, label: 'Dark Heart' };
  }
  if (r < 0.12) {
    return { kind: 'soul_heart', value: 2, label: 'Soul Shield' };
  }
  if (r < 0.15) {
    return { kind: 'heart', value: 4, label: 'Double Heart' };
  }
  if (r < 0.35) {
    return { kind: 'heart', value: 1, label: 'Half Heart' };
  }
  return { kind: 'heart', value: 2, label: 'Red Heart' };
}

export type RoomClearAwardKind =
  | 'none'
  | 'consumable'
  | 'coin'
  | 'heart'
  | 'bomb'
  | 'battery'
  | 'reroll'
  | 'sack'
  | 'chest';

export interface RoomClearAwardResult {
  kind: RoomClearAwardKind;
  count: number; // 1 normally, 2 with Contract from Below!
}

/**
 * Authentic Binding of Isaac Room-Clear Reward Formula:
 * - Guppy's Tail: 1/3 Chest, 1/3 Nothing, 1/3 Normal roll
 * - Contract from Below: 30% Nothing, 70% Doubles award
 * - Normal Roll = rng() + clamp(luck, 0, 10) * 0.1 (-0.06 on Hard Mode):
 *   <0.22 Nothing (22% at 0 Luck -> 0% at 2.2+ Luck)
 *   0.22-0.30 Consumable (8%)
 *   0.30-0.48 Coin (18%)
 *   0.48-0.65 Heart (17%)
 *   0.65-0.80 Bomb (15%)
 *   0.80-0.86 Battery / Reroll (6%)
 *   0.86-0.90 Grab Bag / Sack (4%)
 *   >=0.90 Chest (10%, scales up with Luck)
 */
export function rollIsaacRoomClearAward(opts: {
  luck: number;
  isHardMode: boolean;
  hasGuppysTail: boolean;
  hasContractBelow: boolean;
  isAmbush: boolean;
  isNaaruBlessing: boolean;
}): RoomClearAwardResult {
  let count = 1;
  if (opts.hasContractBelow) {
    if (gameRng.next() < 0.3) return { kind: 'none', count: 0 };
    count = 2;
  }

  if (opts.hasGuppysTail) {
    const gt = gameRng.next();
    if (gt < 1 / 3) return { kind: 'chest', count };
    if (gt < 2 / 3) return { kind: 'none', count: 0 };
  }

  const clampedLuck = Math.max(0, Math.min(10, opts.luck));
  const hardPenalty = opts.isHardMode ? -0.06 : 0;
  const ambushBoost = opts.isAmbush ? 0.24 : 0;
  const roll = gameRng.next() + clampedLuck * 0.1 + hardPenalty + ambushBoost;

  if (roll < 0.22) return { kind: 'none', count: 0 };
  if (roll < 0.3) return { kind: 'consumable', count };
  if (roll < 0.48) return { kind: 'coin', count };
  if (roll < (opts.isNaaruBlessing ? 0.72 : 0.65)) return { kind: 'heart', count };
  if (roll < 0.8) return { kind: 'bomb', count };
  if (roll < 0.84) return { kind: 'battery', count };
  if (roll < 0.86) return { kind: 'reroll', count };
  if (roll < 0.9) return { kind: 'sack', count };
  return { kind: 'chest', count };
}

/**
 * Authentic Binding of Isaac: Repentance Item Pool Weighting!
 * Nearly every item has equal weight 1.0 in its pool — only iconic ultra-rare
 * items carry Repentance's exact 0.5 or 0.2 reduced pool weights!
 */
const WEIGHT_02_IDS = new Set<number>([11, 16, 17, 20, 127, 168, 223, 226, 258]);
const WEIGHT_05_IDS = new Set<number>([
  4, 12, 18, 52, 105, 108, 114, 118, 149, 166, 169, 182, 232, 234, 237, 245, 292, 313, 331,
]);

export function getIsaacItemWeight(
  item: RelicItemDef,
  sacredOrb = false,
  appraisalRank = 0
): number {
  const q = item.quality ?? 2;
  if (sacredOrb) {
    if (q <= 1) return 0; // Sacred Orb completely removes Quality 0 & 1!
  }
  let weight = 1.0;
  if (item.isaacId !== undefined) {
    if (WEIGHT_02_IDS.has(item.isaacId)) weight = 0.2;
    else if (WEIGHT_05_IDS.has(item.isaacId)) weight = 0.5;
  }
  if (sacredOrb && q === 2) weight *= 0.67; // Sacred Orb 33% chance to reroll Q2!
  if (appraisalRank > 0 && q >= 3) {
    weight *= 1 + appraisalRank * 0.08;
  }
  return weight;
}

export function pickWeightedIsaacItem(
  candidates: RelicItemDef[],
  sacredOrb = false,
  appraisalRank = 0
): RelicItemDef {
  let total = 0;
  const weights = candidates.map((item) => {
    const w = getIsaacItemWeight(item, sacredOrb, appraisalRank);
    total += w;
    return w;
  });
  if (total <= 0) return gameRng.pick(candidates);
  let r = gameRng.next() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

/**
 * Authentic Binding of Isaac Store Upgrade Levels (Exact Donation/Spend Milestones):
 * - Level 1 (0–19g spent):   2 items (1 Collectible + 1 Pickup)
 * - Level 2 (20–99g spent):  3 items (1 Collectible + 2 Pickups)
 * - Level 3 (100–199g spent): 4 items (1 Collectible + 3 Pickups)
 * - Level 4 (200–599g spent): 5 items (2 Collectibles + 3 Pickups)
 * - Level 5 (600g+ spent):   6 items (2 Collectibles + 4 Pickups)
 */
export interface IsaacShopLevelSpec {
  level: 1 | 2 | 3 | 4 | 5;
  maxUnlockedLevel: 1 | 2 | 3 | 4 | 5;
  totalItems: number;
  collectibleSlots: number;
  pickupSlots: number;
  nextMilestone: number | null;
}

export const SHOP_LEVEL_MILESTONES: readonly number[] = [0, 20, 100, 200, 600];

export function getIsaacShopLevel(
  lifetimeGoldSpent: number,
  difficulty: RunDifficulty,
  cartelRank = 0
): IsaacShopLevelSpec {
  let unlocked: 1 | 2 | 3 | 4 | 5 = 1;
  if (lifetimeGoldSpent >= 600) unlocked = 5;
  else if (lifetimeGoldSpent >= 200) unlocked = 4;
  else if (lifetimeGoldSpent >= 100) unlocked = 3;
  else if (lifetimeGoldSpent >= 20) unlocked = 2;

  // Tavern Steamwheedle Favor also gently accelerates Shop Level unlocks (+1 level per 2 ranks)
  const boosted = Math.min(5, unlocked + Math.floor(cartelRank / 2)) as 1 | 2 | 3 | 4 | 5;

  let effective: 1 | 2 | 3 | 4 | 5 = boosted;
  if (difficulty === 'boss_rush') {
    effective = 5;
  } else if (difficulty === 'heroic' || difficulty === 'mythic') {
    // Authentic Isaac Hard Mode: can roll any unlocked Shop Level from 1..maxUnlocked!
    effective = (1 + gameRng.int(0, boosted - 1)) as 1 | 2 | 3 | 4 | 5;
  }

  const totalItems = effective + 1; // L1=2, L2=3, L3=4, L4=5, L5=6!
  const collectibleSlots = effective >= 4 ? 2 : 1;
  const pickupSlots = totalItems - collectibleSlots;
  const nextMilestone = boosted < 5 ? SHOP_LEVEL_MILESTONES[boosted] : null;

  return {
    level: effective,
    maxUnlockedLevel: boosted,
    totalItems,
    collectibleSlots,
    pickupSlots,
    nextMilestone,
  };
}

/**
 * Authentic Binding of Isaac Shop Prices:
 * - Collectible Relic (Passive or Active): 15g (7g on 50% Sale!)
 * - Grab Bag / Sack: 7g (3g on 50% Sale!)
 * - Soul Heart / Bomb / Potion / Battery: 5g (3g on 50% Sale!)
 * - Red Heart: 3g (2g on 50% Sale!)
 */
export const ISAAC_SHOP_PRICES = {
  collectible: 15,
  grabBag: 7,
  soulHeart: 5,
  bomb: 5,
  consumable: 5,
  battery: 5,
  redHeart: 3,
} as const;

export function computeIsaacShopPrice(
  basePrice: number,
  opts: {
    onSale: boolean;
    steamSale: boolean;
    extraDiscountMult: number;
    inflation: boolean;
  }
): number {
  let price = basePrice;
  if (opts.onSale) {
    // Exact Isaac sale rounding: 15->7, 7->3, 5->3, 3->2!
    price = basePrice >= 7 ? Math.floor(basePrice / 2) : Math.ceil(basePrice / 2);
  }
  if (opts.steamSale) {
    price = price >= 7 ? Math.floor(price / 2) : Math.ceil(price / 2);
  }
  if (opts.extraDiscountMult < 0.999) {
    price = Math.max(1, Math.round(price * opts.extraDiscountMult));
  }
  if (opts.inflation) {
    price = Math.round(price * 1.5);
  }
  return Math.max(1, price);
}
