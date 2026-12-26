import type { FactionDef, FactionId, FactionStanding } from '../types/game';

export const FACTION_THRESHOLDS: { standing: FactionStanding; minRep: number; color: string }[] = [
  { standing: 'Neutral', minRep: 0, color: '#94a3b8' },
  { standing: 'Friendly', minRep: 150, color: '#4ade80' },
  { standing: 'Honored', minRep: 400, color: '#38bdf8' },
  { standing: 'Revered', minRep: 800, color: '#c084fc' },
  { standing: 'Exalted', minRep: 1400, color: '#facc15' },
];

export function getFactionStanding(rep: number): {
  standing: FactionStanding;
  rankIndex: number; // 0=Neutral .. 4=Exalted
  color: string;
  currentFloor: number;
  nextThreshold: number | null;
} {
  let idx = 0;
  for (let i = FACTION_THRESHOLDS.length - 1; i >= 0; i--) {
    if (rep >= FACTION_THRESHOLDS[i].minRep) {
      idx = i;
      break;
    }
  }
  const cur = FACTION_THRESHOLDS[idx];
  const next = FACTION_THRESHOLDS[idx + 1] ?? null;
  return {
    standing: cur.standing,
    rankIndex: idx,
    color: cur.color,
    currentFloor: cur.minRep,
    nextThreshold: next ? next.minRep : null,
  };
}

export const FACTIONS: FactionDef[] = [
  {
    id: 'argent_dawn',
    name: 'Argent Dawn',
    subtitle: 'Protectors of the Plaguelands',
    color: '#38bdf8',
    tabardTrim: '#fef08a',
    sourceHint: 'Earned in Shadowfang Keep, Scarlet Monastery, Scholomance, Stratholme & Naxxramas.',
    exaltedRelicId: 'rep_seal_of_the_dawn',
    perks: {
      friendly: '5% extra Shop Discount across all Goblin Shops.',
      honored: 'Start every run with +1 Soul Shield (½ Shield).',
      revered: '+8% bonus Damage against all Dungeon Bosses.',
      exalted: 'Unlocks "Seal of the Dawn" (Legendary) in the Relic pool + Argent Tabard.',
    },
  },
  {
    id: 'thorium_brotherhood',
    name: 'Thorium Brotherhood',
    subtitle: 'Blackrock Dark Iron Forgemasters',
    color: '#f97316',
    tabardTrim: '#fde047',
    sourceHint: 'Earned in Deadmines, Gnomeregan, Blackrock Depths, Molten Core & Onyxia.',
    exaltedRelicId: 'rep_dark_iron_hammer',
    perks: {
      friendly: 'Start every run with +1 bonus Goblin Bomb.',
      honored: '+25% chance to mine +1 bonus Thorium Ore from Ore Veins & Tinted Rocks.',
      revered: '+25% Goblin Bomb & Explosive damage + 5% Shop Discount.',
      exalted: 'Unlocks "Dark Iron Forgemaster\'s Hammer" (Legendary) + Thorium Tabard.',
    },
  },
  {
    id: 'zandalar_tribe',
    name: 'Zandalar Tribe',
    subtitle: 'Ancient Troll Wardens of Azeroth',
    color: '#4ade80',
    tabardTrim: '#facc15',
    sourceHint: "Earned in Zul'Farrak, Sunken Temple, Ahn'Qiraj (C'Thun) & Gurubashi Boss Rush.",
    exaltedRelicId: 'rep_heart_of_hakkar',
    perks: {
      friendly: '+2 bonus Gold dropped by every Dungeon Boss.',
      honored: 'All Classic World Buffs gain +1 extra hit charge.',
      revered: '+5% permanent Critical Strike Chance.',
      exalted: 'Unlocks "Heart of Hakkar" (Legendary) in the Relic pool + Zandalar Tabard.',
    },
  },
  {
    id: 'cenarion_circle',
    name: 'Cenarion Circle',
    subtitle: 'Druids & Keepers of Moonglade',
    color: '#a855f7',
    tabardTrim: '#6ee7b7',
    sourceHint: 'Earned in Maraudon, Silver-Dragon Rare Kills, Loot Runners & Flawless Bosses.',
    exaltedRelicId: 'rep_cenarion_signet',
    perks: {
      friendly: '+10 permanent Move Speed.',
      honored: '+25% chance to gather +1 bonus Black Lotus from Herb Nodes & Plague Crates.',
      revered: '8% faster Signature Skill & Dash cooldowns.',
      exalted: 'Unlocks "Signet of the Cenarion Circle" (Legendary) + Cenarion Tabard.',
    },
  },
];

export const FACTION_MAP: Record<FactionId, FactionDef> = Object.fromEntries(
  FACTIONS.map((f) => [f.id, f])
) as Record<FactionId, FactionDef>;

export function getFactionForDungeon(floorNumber: number, altPath?: boolean, raidLair?: 'none' | 'onyxia' | 'cthun'): FactionId {
  if (raidLair === 'onyxia') return 'thorium_brotherhood';
  if (raidLair === 'cthun') return 'zandalar_tribe';
  if (altPath) {
    if (floorNumber === 3) return 'thorium_brotherhood'; // Gnomeregan
    if (floorNumber === 5) return 'cenarion_circle'; // Maraudon
    return 'thorium_brotherhood'; // Blackrock Depths
  }
  switch (floorNumber) {
    case 1: // Shadowfang Keep
    case 3: // Scarlet Monastery
    case 6: // Scholomance
    case 7: // Stratholme
    case 9: // Naxxramas
      return 'argent_dawn';
    case 2: // Deadmines
    case 8: // Molten Core
      return 'thorium_brotherhood';
    case 4: // Zul'Farrak
    case 5: // Sunken Temple
      return 'zandalar_tribe';
    default:
      return 'cenarion_circle';
  }
}
