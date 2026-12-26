import type { ConsumableId, EnchantId, ProfessionCraftDef, ProfessionId, ReagentId } from '../types/game';

export const REAGENT_META: Record<ReagentId, { name: string; shortName: string; color: string; source: string }> = {
  thoriumOre: {
    name: 'Thorium Ore',
    shortName: 'Ore',
    color: '#38bdf8',
    source: 'Mined from Ore Veins, Runic Tinted Rocks & Dungeon Bosses.',
  },
  blackLotus: {
    name: 'Black Lotus',
    shortName: 'Lotus',
    color: '#4ade80',
    source: 'Picked from Herb Nodes, Plague Crates, Rares & Bosses.',
  },
  arcaneDust: {
    name: 'Arcane Dust',
    shortName: 'Dust',
    color: '#c084fc',
    source: 'Harvested from Arcane Crystals, Disenchanting Relics & Bosses.',
  },
};

export interface ProfessionMetaDef {
  id: ProfessionId;
  name: string;
  tagline: string;
  color: string;
  primaryReagent: ReagentId;
}

export const PROFESSION_LIST: ProfessionMetaDef[] = [
  {
    id: 'blacksmithing',
    name: 'Blacksmithing',
    tagline: 'Weapon Power, Thorium Plate & Masterwork Relics',
    color: '#f97316',
    primaryReagent: 'thoriumOre',
  },
  {
    id: 'alchemy',
    name: 'Alchemy',
    tagline: 'Mixology Ward, Vitality & Pre-Run Brews',
    color: '#4ade80',
    primaryReagent: 'blackLotus',
  },
  {
    id: 'enchanting',
    name: 'Enchanting',
    tagline: 'Arcane Extraction & Starting Weapon Enchants',
    color: '#c084fc',
    primaryReagent: 'arcaneDust',
  },
  {
    id: 'engineering',
    name: 'Engineering',
    tagline: 'Iron Stun Grenades, Target Dummies & Arc-Reactor',
    color: '#38bdf8',
    primaryReagent: 'thoriumOre',
  },
];

export const PROFESSION_CRAFTS: ProfessionCraftDef[] = [
  // ==================== BLACKSMITHING (0 -> 300) ====================
  {
    id: 'bs_sharpening_stone',
    professionId: 'blacksmithing',
    tier: 1,
    skillGain: 75,
    name: 'Dense Sharpening Stone',
    description: 'Permanently grants +0.25 Base Weapon Power on every run.',
    cost: { thoriumOre: 9 },
  },
  {
    id: 'bs_thorium_plating',
    professionId: 'blacksmithing',
    tier: 2,
    skillGain: 75,
    requiresId: 'bs_sharpening_stone',
    name: 'Thorium Armor Plating',
    description: 'Begin every descent with +2 Shield Ward (1 full Soul Heart).',
    cost: { thoriumOre: 12 },
  },
  {
    id: 'bs_lionheart_helm',
    professionId: 'blacksmithing',
    tier: 3,
    skillGain: 75,
    requiresId: 'bs_thorium_plating',
    name: 'Masterwork: Lionheart Helm',
    description: 'Permanent +4% Crit Chance & unlocks Epic "Lionheart Helm" into the dungeon Relic pool.',
    cost: { thoriumOre: 14, arcaneDust: 5 },
  },
  {
    id: 'bs_arcanite_reaper',
    professionId: 'blacksmithing',
    tier: 4,
    skillGain: 75,
    requiresId: 'bs_lionheart_helm',
    name: 'Masterwork: Arcanite Reaper',
    description: 'Permanent +0.40 Base Power & unlocks Legendary "Arcanite Reaper" into the dungeon Relic pool.',
    cost: { thoriumOre: 18, arcaneDust: 10 },
  },

  // ==================== ALCHEMY (0 -> 300) ====================
  {
    id: 'alch_mixology',
    professionId: 'alchemy',
    tier: 1,
    skillGain: 75,
    name: 'Mixology Mastery',
    description: 'Using any Raid Potion or Flask also grants +1 Shield Ward (½ Shield) and +20% Flask potency.',
    cost: { blackLotus: 8 },
  },
  {
    id: 'alch_herbalist_satchel',
    professionId: 'alchemy',
    tier: 2,
    skillGain: 75,
    requiresId: 'alch_mixology',
    name: "Alchemist's Vitality",
    description: 'Permanent +1 Max Red Heart container & +25% bonus chance to gather extra Black Lotus.',
    cost: { blackLotus: 11 },
  },
  {
    id: 'alch_starter_elixirs',
    professionId: 'alchemy',
    tier: 3,
    skillGain: 75,
    requiresId: 'alch_herbalist_satchel',
    name: 'Pre-Run Brew: Combat Elixirs',
    description: 'Unlocks Pre-Run Brew selector: start runs with Elixir of the Mongoose, Swiftness, or Greater Protection!',
    cost: { blackLotus: 13, arcaneDust: 5 },
  },
  {
    id: 'alch_flask_titans',
    professionId: 'alchemy',
    tier: 4,
    skillGain: 75,
    requiresId: 'alch_starter_elixirs',
    name: 'Master Recipe: Flask of the Titans',
    description: 'Adds Flask of the Titans & Major Soulstone to Pre-Run Brews AND grants +2 Shield Ward on potion use!',
    cost: { blackLotus: 16, arcaneDust: 10 },
  },

  // ==================== ENCHANTING (0 -> 300) ====================
  {
    id: 'ench_arcane_extraction',
    professionId: 'enchanting',
    tier: 1,
    skillGain: 75,
    name: 'Arcane Extraction',
    description: 'Disenchanting Relics grants +4 bonus Gold (+10g total) & a 35% chance for +1 extra Arcane Dust.',
    cost: { arcaneDust: 8 },
  },
  {
    id: 'ench_starter_elements',
    professionId: 'enchanting',
    tier: 2,
    skillGain: 75,
    requiresId: 'ench_arcane_extraction',
    name: 'Formula: Fiery & Icy Chill',
    description: 'Unlocks Starting Weapon Enchant selector: begin runs imbued with Fiery Weapon or Icy Chill!',
    cost: { arcaneDust: 12 },
  },
  {
    id: 'ench_starter_power',
    professionId: 'enchanting',
    tier: 3,
    skillGain: 75,
    requiresId: 'ench_starter_elements',
    name: 'Formula: Lifestealing & Spellpower',
    description: 'Adds Lifestealing & Spellpower to Starting Weapon Enchants + 20% cheaper Enchanting Anvils.',
    cost: { arcaneDust: 15, thoriumOre: 5 },
  },
  {
    id: 'ench_starter_master',
    professionId: 'enchanting',
    tier: 4,
    skillGain: 75,
    requiresId: 'ench_starter_power',
    name: 'Formula: Crusader & Executioner',
    description: 'Adds Crusader & Executioner to Starting Weapon Enchants + permanent +6% Attack Haste!',
    cost: { arcaneDust: 20, blackLotus: 8 },
  },

  // ==================== ENGINEERING (0 -> 300) ====================
  {
    id: 'eng_iron_grenades',
    professionId: 'engineering',
    tier: 1,
    skillGain: 75,
    name: 'Iron Stun Grenades',
    description: 'Permanently upgrades all [Q] Bombs into Iron Grenades (+20% blast radius, +15% DMG, stuns foes!).',
    cost: { thoriumOre: 7, arcaneDust: 4 },
  },
  {
    id: 'eng_target_dummy',
    professionId: 'engineering',
    tier: 2,
    skillGain: 75,
    requiresId: 'eng_iron_grenades',
    name: 'Mechanical Target Dummy',
    description: 'Every [Q] Bomb detonation deploys a Mechanical Target Dummy for 5.5s that taunts enemies away!',
    cost: { thoriumOre: 10, arcaneDust: 6 },
  },
  {
    id: 'eng_sapper_belt',
    professionId: 'engineering',
    tier: 3,
    skillGain: 75,
    requiresId: 'eng_target_dummy',
    name: 'Goblin Sapper Belt',
    description: 'Begin every descent with +2 bonus Iron Grenades & +1 Goblin Reroll Dice.',
    cost: { thoriumOre: 13, arcaneDust: 8 },
  },
  {
    id: 'eng_arc_reactor',
    professionId: 'engineering',
    tier: 4,
    skillGain: 75,
    requiresId: 'eng_sapper_belt',
    name: 'Masterwork: Gnomish Arc-Reactor',
    description: 'Your bombs never hurt you, fire Chain Lightning on blast & unlock Legendary "Gnomish Battle Chicken"!',
    cost: { thoriumOre: 16, arcaneDust: 12 },
  },
];

export const CRAFT_MAP: Record<string, ProfessionCraftDef> = Object.fromEntries(
  PROFESSION_CRAFTS.map((c) => [c.id, c])
);

export function getUnlockedStartingEnchants(unlocks: string[]): EnchantId[] {
  const list: EnchantId[] = [];
  if (unlocks.includes('ench_starter_elements')) list.push('fiery_weapon', 'icy_chill');
  if (unlocks.includes('ench_starter_power')) list.push('lifestealing', 'spellpower');
  if (unlocks.includes('ench_starter_master')) list.push('crusader', 'executioner');
  return list;
}

export function getUnlockedStartingBrews(unlocks: string[]): ConsumableId[] {
  const list: ConsumableId[] = [];
  if (unlocks.includes('alch_starter_elixirs')) list.push('mongoose_elixir', 'swiftness_pot', 'greater_prot');
  if (unlocks.includes('alch_flask_titans')) list.push('flask_titans', 'soulstone_revive');
  return list;
}
