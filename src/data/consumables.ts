import type {
  ConsumableDef,
  ConsumableId,
  EnchantDef,
  EnchantId,
  WorldBuffDef,
  WorldBuffId,
} from '../types/game';

export const CONSUMABLES: ConsumableDef[] = [
  {
    id: 'flask_titans',
    name: 'Flask of the Titans',
    description: 'Press [C]: Grants +2 Arcane Shield Hearts & +18% Attack Power for the current floor.',
    color: '#38bdf8',
    shopCost: 16,
  },
  {
    id: 'free_action',
    name: 'Free Action Potion',
    description: 'Press [C]: 6s immunity to webs, pools & slows + +30% Move & Attack Speed.',
    color: '#4ade80',
    shopCost: 13,
  },
  {
    id: 'greater_prot',
    name: 'Greater Elemental Ward',
    description: 'Press [C]: Grants a 2-hit Elemental Barrier that completely absorbs the next 2 hits.',
    color: '#f97316',
    shopCost: 16,
  },
  {
    id: 'swiftness_pot',
    name: 'Swiftness Elixir',
    description: 'Press [C]: 5.5s burst of +45% Move Speed, +25% Fire Rate & instant Skill refresh.',
    color: '#facc15',
    shopCost: 13,
  },
  {
    id: 'soulstone_revive',
    name: 'Major Soulstone',
    description: 'Passive Cheat-Death: Automatically revives you once on fatal hit with 2 Hearts (or [C] to heal 1.5♥).',
    color: '#c084fc',
    shopCost: 22,
  },
  {
    id: 'mighty_rage',
    name: 'Mighty Rage Potion',
    description: 'Press [C]: 7.0s berserk surge granting +42% Attack Power & +22% Critical Strike!',
    color: '#ef4444',
    shopCost: 15,
  },
  {
    id: 'lip_invuln',
    name: 'Limited Invulnerability Potion',
    description: 'Press [C]: 3.5s complete invulnerability & clears all nearby enemy bullets!',
    color: '#fde047',
    shopCost: 16,
  },
  {
    id: 'sapper_charge',
    name: 'Goblin Sapper Charge',
    description: 'Press [C]: Instant massive 220px fiery nuke blasting enemies, secret walls & enemy shots!',
    color: '#fb923c',
    shopCost: 14,
  },
  {
    id: 'noggenfogger',
    name: 'Noggenfogger Elixir',
    description: 'Press [C]: Iconic random Classic potion — Tiny Speedster, Skeletal +25% Crit, or +2 Shield Hearts!',
    color: '#a3e635',
    shopCost: 12,
  },
  {
    id: 'mongoose_elixir',
    name: 'Elixir of the Mongoose',
    description: 'Press [C]: Floor-long agility buff granting +18% Crit Chance & +22 Move Speed!',
    color: '#2dd4bf',
    shopCost: 15,
  },
];

export const CONSUMABLE_MAP: Record<ConsumableId, ConsumableDef> = Object.fromEntries(
  CONSUMABLES.map((c) => [c.id, c])
) as Record<ConsumableId, ConsumableDef>;

export const WEAPON_ENCHANTS: EnchantDef[] = [
  {
    id: 'crusader',
    name: 'Enchant: Crusader',
    description: '+1.0 Attack Power, Vampiric Lifesteal & radiant golden glow.',
    color: '#fef08a',
    cost: 21,
    effects: { damageFlat: 1.0, lifesteal: true },
  },
  {
    id: 'fiery_weapon',
    name: 'Enchant: Fiery Weapon',
    description: '+0.8 Attack Power, searing Fire Burn DoT & blazing sparks.',
    color: '#f97316',
    cost: 19,
    effects: { damageFlat: 0.8, burn: true },
  },
  {
    id: 'icy_chill',
    name: 'Enchant: Icy Chill',
    description: '+15% Attack Speed, Frost Chill & glacial aura.',
    color: '#38bdf8',
    cost: 19,
    effects: { fireDelayMult: 0.85, chill: true },
  },
  {
    id: 'lifestealing',
    name: 'Enchant: Lifestealing',
    description: '+0.7 DMG, Lifesteal + 1 Shield Heart & shadow-violet glow.',
    color: '#c084fc',
    cost: 21,
    effects: { damageFlat: 0.7, lifesteal: true, soulHearts: 2 },
  },
  {
    id: 'spellpower',
    name: 'Enchant: Spellpower +30',
    description: '+1.3 Power & +14% Critical Strike Chance.',
    color: '#818cf8',
    cost: 22,
    effects: { damageFlat: 1.3, critChance: 0.14 },
  },
  {
    id: 'mongoose',
    name: 'Enchant: Mongoose',
    description: '+16% Attack Speed, +22 Move Speed & crackling lightning-teal blade.',
    color: '#2dd4bf',
    cost: 22,
    effects: { fireDelayMult: 0.84, moveSpeedFlat: 22, critChance: 0.08 },
  },
  {
    id: 'executioner',
    name: 'Enchant: Executioner',
    description: 'Deal +45% Execute DMG vs Bosses & Elites below 35% HP + +12% Crit!',
    color: '#ef4444',
    cost: 23,
    effects: { executeBonus: true, critChance: 0.12 },
  },
  {
    id: 'unholy_weapon',
    name: 'Enchant: Unholy Weapon',
    description: 'Slain foes erupt into toxic Plague Clouds + +0.8 Power & toxic aura.',
    color: '#4ade80',
    cost: 21,
    effects: { poisonCloud: true, damageFlat: 0.8 },
  },
  {
    id: 'winters_might',
    name: "Enchant: Winter's Might",
    description: 'Critical strikes Freeze foes solid + Frost Chill & +10% Crit!',
    color: '#67e8f9',
    cost: 22,
    effects: { freezeOnCrit: true, chill: true, critChance: 0.1 },
  },
];

export const ENCHANT_MAP: Record<EnchantId, EnchantDef> = Object.fromEntries(
  WEAPON_ENCHANTS.map((e) => [e.id, e])
) as Record<EnchantId, EnchantDef>;

export const WORLD_BUFFS: WorldBuffDef[] = [
  {
    id: 'dragonslayer',
    name: 'Rallying Cry of the Dragonslayer',
    shortName: 'DRAGONSLAYER',
    description: '+20% Crit Chance & +22% Attack Power while intact (lost after 3 hits).',
    color: '#facc15',
    maxHits: 3,
  },
  {
    id: 'songflower',
    name: 'Songflower Serenade',
    shortName: 'SONGFLOWER',
    description: '+14% Attack Speed, +15% Power & +18 Move Speed while intact (lost after 3 hits).',
    color: '#4ade80',
    maxHits: 3,
  },
  {
    id: 'warchief',
    name: "Warchief's Blessing",
    shortName: 'WARCHIEF',
    description: '+26% Cast/Attack Speed & 20% faster Skill CD while intact (lost after 3 hits).',
    color: '#f97316',
    maxHits: 3,
  },
  {
    id: 'zandalar',
    name: 'Spirit of Zandalar',
    shortName: 'ZANDALAR',
    description: '+18% Power, +15% Crit & +28 Move Speed while intact (lost after 3 hits).',
    color: '#2dd4bf',
    maxHits: 3,
  },
];

export const WORLD_BUFF_MAP: Record<WorldBuffId, WorldBuffDef> = Object.fromEntries(
  WORLD_BUFFS.map((w) => [w.id, w])
) as Record<WorldBuffId, WorldBuffDef>;
