import type { RenownUpgradeCategory, RenownUpgradeDef } from '../types/game';

export const RENOWN_CATEGORIES: { id: RenownUpgradeCategory; label: string; color: string }[] = [
  { id: 'combat', label: 'Combat & Prowess', color: '#ef4444' },
  { id: 'survival', label: 'Survival & Defense', color: '#60a5fa' },
  { id: 'loot', label: 'Wealth & Loot', color: '#facc15' },
  { id: 'mastery', label: 'Raid Mastery & Utility', color: '#c084fc' },
];

export const RENOWN_UPGRADES: RenownUpgradeDef[] = [
  // ==================== COMBAT & PROWESS ====================
  {
    id: 'whetstone_edge',
    category: 'combat',
    name: 'Blackrock Whetstone',
    description: 'Gain +0.18 permanent Attack & Spell Power per rank on every run.',
    maxRank: 5,
    costs: [45, 80, 125, 180, 245],
    color: '#ef4444',
  },
  {
    id: 'swift_reflexes',
    category: 'combat',
    name: 'Quicksilver Reflexes',
    description: 'Gain +4% faster Attack & Cast Speed per rank.',
    maxRank: 5,
    costs: [45, 80, 125, 180, 245],
    color: '#f97316',
  },
  {
    id: 'keen_instinct',
    category: 'combat',
    name: 'Deadeye Instinct',
    description: 'Gain +3% base Critical Strike Chance per rank.',
    maxRank: 5,
    costs: [50, 85, 130, 185, 250],
    color: '#fbbf24',
  },
  {
    id: 'arcane_cadence',
    category: 'combat',
    name: 'Chronoboon Cadence',
    description: 'Reduces [SPACE] Signature Skill cooldown by 5% per rank.',
    maxRank: 4,
    costs: [55, 100, 155, 220],
    color: '#38bdf8',
  },
  {
    id: 'beast_tamer',
    category: 'combat',
    name: 'Companion & Summon Bond',
    description: 'Increases Timber Wolf, Fel Imp, Totem, Shadow Clone & Ally damage by +18% per rank.',
    maxRank: 4,
    costs: [50, 90, 140, 200],
    color: '#84cc16',
  },

  // ==================== SURVIVAL & DEFENSE ====================
  {
    id: 'titan_vitality',
    category: 'survival',
    name: 'Titan Ward',
    description: 'Start every descent with +½ Arcane Shield Heart per rank.',
    maxRank: 4,
    costs: [60, 110, 170, 240],
    color: '#60a5fa',
  },
  {
    id: 'ironforge_fortitude',
    category: 'survival',
    name: 'Ironforge Fortitude',
    description: 'Start every descent with +½ permanent Max Red Heart per rank.',
    maxRank: 3,
    costs: [90, 175, 280],
    color: '#f87171',
  },
  {
    id: 'swift_strider',
    category: 'survival',
    name: "Traveler's Stride",
    description: 'Gain +8 permanent Move Speed per rank for tighter boss dodging.',
    maxRank: 4,
    costs: [45, 85, 135, 195],
    color: '#2dd4bf',
  },
  {
    id: 'second_wind',
    category: 'survival',
    name: 'Argent Recovery',
    description: 'Chance to restore +½ Red Heart whenever descending to a new floor (35% / 70% / 100%).',
    maxRank: 3,
    costs: [80, 150, 240],
    color: '#4ade80',
  },
  {
    id: 'soulstone_pact',
    category: 'survival',
    name: 'Ankh of Reincarnation',
    description: 'Capstone: Begin every run with 1 passive Cheat-Death Revive (survive a fatal hit with 2♥).',
    maxRank: 1,
    costs: [350],
    color: '#e879f9',
  },

  // ==================== WEALTH & LOOT ====================
  {
    id: 'goblin_bribe',
    category: 'loot',
    name: 'Goblin Coin Purse',
    description: 'Begin every descent with +1 bonus Gold per rank.',
    maxRank: 5,
    costs: [35, 65, 105, 155, 215],
    color: '#facc15',
  },
  {
    id: 'cartel_discount',
    category: 'loot',
    name: 'Steamwheedle Favor',
    description: '5% discount at all Shops, Anvils & Wheels per rank; every 2 ranks boosts Shop Upgrade Level (+1 slot)!',
    maxRank: 4,
    costs: [50, 95, 150, 215],
    color: '#fbbf24',
  },
  {
    id: 'relic_appraisal',
    category: 'loot',
    name: 'Relic Appraisal',
    description: 'Increases pool weight of Quality 3 & Quality 4 items (+8% per rank).',
    maxRank: 5,
    costs: [55, 100, 155, 220, 295],
    color: '#c05eff',
  },
  {
    id: 'gold_finder',
    category: 'loot',
    name: 'Booty Bay Greed',
    description: '+8% chance per rank for any collected coin to grant +1 bonus Gold.',
    maxRank: 4,
    costs: [50, 90, 140, 200],
    color: '#f59e0b',
  },

  // ==================== RAID MASTERY & UTILITY ====================
  {
    id: 'sapper_satchel',
    category: 'mastery',
    name: 'Sapper Satchel',
    description: 'Begin every run with +1 extra Goblin Bomb per rank to blast Secret Walls & chests.',
    maxRank: 4,
    costs: [45, 85, 135, 195],
    color: '#f97316',
  },
  {
    id: 'fateweaver_dice',
    category: 'mastery',
    name: "Fateweaver's Dice",
    description: 'Begin every run with +1 Reroll Token per rank for Talent Drafts & Goblin Shops.',
    maxRank: 4,
    costs: [55, 100, 155, 220],
    color: '#c084fc',
  },
  {
    id: 'world_buff_guard',
    category: 'mastery',
    name: 'Chronoboon Displacer',
    description: 'Classic World Buffs endure +1 extra hit per rank before dispelling.',
    maxRank: 3,
    costs: [85, 160, 255],
    color: '#fef08a',
  },
  {
    id: 'starter_trinket',
    category: 'mastery',
    name: 'Adventurer Kit',
    description: 'Rank 1: Start with a random [E] Active Item. Rank 2: Also start with a random Raid Potion!',
    maxRank: 2,
    costs: [120, 240],
    color: '#5eead4',
  },
];

export function getUpgradeCost(def: RenownUpgradeDef, currentRank: number): number {
  return def.costs[currentRank] ?? def.costs[def.costs.length - 1] ?? 100;
}
