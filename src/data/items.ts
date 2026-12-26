import { RARITY_COLORS } from '../game/itemSprites';
import type { ClassId, RelicItemDef, TierSetDef, TierSetId } from '../types/game';
import { CLASS_SPECIALIZED_RELICS } from './classRelics';
import { EXTRA_CLASSIC_RELICS } from './extraRelics';
import { TIERED_CLASSIC_RELICS } from './tieredRelics';

export const TIER_SETS: Record<TierSetId, TierSetDef> = {
  // WARRIOR
  t1_might: {
    id: 't1_might',
    classId: 'warrior',
    name: 'Battlegear of Might (T1)',
    bonusName: 'Molten Resilience',
    bonusDescription: '+2 Max Red Hearts, Burn DoT & fiery Thorns shockwave.',
    color: '#f97316',
    piecesNeeded: 2,
    bonusEffects: { maxHearts: 2, healHearts: 1, burn: true, thornsNova: true },
  },
  t2_wrath: {
    id: 't2_wrath',
    classId: 'warrior',
    name: 'Battlegear of Wrath (T2)',
    bonusName: 'Unstoppable Wrath',
    bonusDescription: '+1.4 Attack Power, +20% Crit & 20% faster Whirlwind/Bladestorm.',
    color: '#ef4444',
    piecesNeeded: 2,
    bonusEffects: { damageFlat: 1.4, critChance: 0.2, cooldownMult: 0.8 },
  },

  // MAGE
  t1_arcanist: {
    id: 't1_arcanist',
    classId: 'mage',
    name: 'Arcanist Regalia (T1)',
    bonusName: 'Kirin Tor Brilliance',
    bonusDescription: '+1.1 Spell Power, Piercing bolts & +1.5 Shield Hearts.',
    color: '#c084fc',
    piecesNeeded: 2,
    bonusEffects: { damageFlat: 1.1, pierce: true, soulHearts: 3 },
  },
  t2_netherwind: {
    id: 't2_netherwind',
    classId: 'mage',
    name: 'Netherwind Regalia (T2)',
    bonusName: 'Arcane Surge',
    bonusDescription: '+20% Cast Speed, Homing bolts & 20% faster Blink.',
    color: '#38bdf8',
    piecesNeeded: 2,
    bonusEffects: { fireDelayMult: 0.8, homing: true, cooldownMult: 0.8 },
  },

  // HUNTER
  t1_giantstalker: {
    id: 't1_giantstalker',
    classId: 'hunter',
    name: 'Giantstalker Armor (T1)',
    bonusName: 'Pack Hunter Volley',
    bonusDescription: '+80% Timber Wolf DMG, Spread Shot fan & +1 Max Heart.',
    color: '#84cc16',
    piecesNeeded: 2,
    bonusEffects: { petDamageBonus: 0.8, spreadShots: 1, maxHearts: 1 },
  },
  t2_dragonstalker: {
    id: 't2_dragonstalker',
    classId: 'hunter',
    name: 'Dragonstalker Armor (T2)',
    bonusName: 'Wyrmslayer Deadeye',
    bonusDescription: '+1.3 DMG, +22% Crit Chance & +100 Arrow Range.',
    color: '#22c55e',
    piecesNeeded: 2,
    bonusEffects: { damageFlat: 1.3, critChance: 0.22, rangeFlat: 100 },
  },

  // ROGUE
  t1_nightslayer: {
    id: 't1_nightslayer',
    classId: 'rogue',
    name: 'Nightslayer Armor (T1)',
    bonusName: 'Shadowstep Precision',
    bonusDescription: '+22% Crit, +40% Combo Point gain & 22% faster Shadowstep.',
    color: '#facc15',
    piecesNeeded: 2,
    bonusEffects: { critChance: 0.22, resourceGainBonus: 0.4, cooldownMult: 0.78 },
  },
  t2_bloodfang: {
    id: 't2_bloodfang',
    classId: 'rogue',
    name: 'Bloodfang Armor (T2)',
    bonusName: 'Lethal Bloodthirst',
    bonusDescription: '+24% Critical Chance, Lifesteal sustain & +24 Move Speed.',
    color: '#ef4444',
    piecesNeeded: 2,
    bonusEffects: { critChance: 0.24, lifesteal: true, moveSpeedFlat: 24 },
  },

  // PRIEST
  t1_prophecy: {
    id: 't1_prophecy',
    classId: 'priest',
    name: 'Vestments of Prophecy (T1)',
    bonusName: 'Divine Foresight',
    bonusDescription: '+2 Shield Hearts, +16% Cast Speed & 22% faster Holy Nova.',
    color: '#fef08a',
    piecesNeeded: 2,
    bonusEffects: { soulHearts: 4, fireDelayMult: 0.84, cooldownMult: 0.78 },
  },
  t2_transcendence: {
    id: 't2_transcendence',
    classId: 'priest',
    name: 'Vestments of Transcendence (T2)',
    bonusName: 'Ascended Radiance',
    bonusDescription: '+1.3 Spell Power, Homing Bolts & Vampiric Lifesteal.',
    color: '#c084fc',
    piecesNeeded: 2,
    bonusEffects: { damageFlat: 1.3, homing: true, lifesteal: true },
  },

  // WARLOCK
  t1_felheart: {
    id: 't1_felheart',
    classId: 'warlock',
    name: 'Felheart Raiment (T1)',
    bonusName: 'Demonic Siphon',
    bonusDescription: 'Fel Imp hits +90% harder, Lifesteal & +1 Max Heart.',
    color: '#a855f7',
    piecesNeeded: 2,
    bonusEffects: { petDamageBonus: 0.9, lifesteal: true, maxHearts: 1, healHearts: 1 },
  },
  t2_nemesis: {
    id: 't2_nemesis',
    classId: 'warlock',
    name: 'Nemesis Raiment (T2)',
    bonusName: 'Nemesis Chaos',
    bonusDescription: '+1.5 Spell Power, Burn DoT & Homing Fel Bolts.',
    color: '#4ade80',
    piecesNeeded: 2,
    bonusEffects: { damageFlat: 1.5, burn: true, homing: true },
  },

  // PALADIN
  t1_lawbringer: {
    id: 't1_lawbringer',
    classId: 'paladin',
    name: 'Lawbringer Armor (T1)',
    bonusName: 'Bastion of the Light',
    bonusDescription: '+2 Shield Hearts, Orbital Holy Wisp & Thorns shockwave.',
    color: '#fef08a',
    piecesNeeded: 2,
    bonusEffects: { soulHearts: 4, orbitalWisp: true, thornsNova: true },
  },
  t2_judgment: {
    id: 't2_judgment',
    classId: 'paladin',
    name: 'Judgment Armor (T2)',
    bonusName: 'Judgments of the Pure',
    bonusDescription: '+1.3 Attack Power, Chain Lightning arcs & +1 Shield Heart.',
    color: '#facc15',
    piecesNeeded: 2,
    bonusEffects: { damageFlat: 1.3, chainLightning: true, soulHearts: 2 },
  },

  // SHAMAN
  t1_earthfury: {
    id: 't1_earthfury',
    classId: 'shaman',
    name: 'The Earthfury (T1)',
    bonusName: 'Ancestral Totem Surge',
    bonusDescription: 'Storm Totem zaps +100% harder, +1 Max Heart & 22% faster CD.',
    color: '#38bdf8',
    piecesNeeded: 2,
    bonusEffects: { petDamageBonus: 1.0, maxHearts: 1, healHearts: 1, cooldownMult: 0.78 },
  },
  t2_ten_storms: {
    id: 't2_ten_storms',
    classId: 'shaman',
    name: 'The Ten Storms (T2)',
    bonusName: 'Tempest Overload',
    bonusDescription: 'Twin Storm Bolts, Chain Lightning & +16% Crit Chance.',
    color: '#0070DD',
    piecesNeeded: 2,
    bonusEffects: { extraShots: 1, chainLightning: true, critChance: 0.16 },
  },

  // DRUID
  t1_cenarion: {
    id: 't1_cenarion',
    classId: 'druid',
    name: 'Cenarion Raiment (T1)',
    bonusName: "Nature's Swiftness",
    bonusDescription: '+18% Cast Speed, Lifesteal & +1 Max Heart.',
    color: '#4ade80',
    piecesNeeded: 2,
    bonusEffects: { fireDelayMult: 0.82, lifesteal: true, maxHearts: 1, healHearts: 1 },
  },
  t2_stormrage: {
    id: 't2_stormrage',
    classId: 'druid',
    name: 'Stormrage Raiment (T2)',
    bonusName: 'Archdruid Eclipse',
    bonusDescription: '+1.3 Power, Both Burn & Chill active & 20% faster Starfall.',
    color: '#FF7C0A',
    piecesNeeded: 2,
    bonusEffects: { damageFlat: 1.3, burn: true, chill: true, cooldownMult: 0.8 },
  },

  // KAGE (SECRET HERO)
  t1_eclipse: {
    id: 't1_eclipse',
    classId: 'kage',
    name: 'Eclipse Shroud (T1)',
    bonusName: 'Twin Shadow Art',
    bonusDescription: 'Shadow Clone hits +100% harder, +20% Crit & +20 Move Speed.',
    color: '#e11d48',
    piecesNeeded: 2,
    bonusEffects: { petDamageBonus: 1.0, critChance: 0.2, moveSpeedFlat: 20 },
  },
  t2_nightfall: {
    id: 't2_nightfall',
    classId: 'kage',
    name: 'Nightfall Vestments (T2)',
    bonusName: 'Phantom Eclipse',
    bonusDescription: 'Twin Piercing Kunai, +1.2 Power & 22% faster Eclipse Blink.',
    color: '#c084fc',
    piecesNeeded: 2,
    bonusEffects: { extraShots: 1, pierce: true, damageFlat: 1.2, cooldownMult: 0.78 },
  },
};

const RAW_RELIC_ITEMS: RelicItemDef[] = [
  ...CLASS_SPECIALIZED_RELICS,
  ...EXTRA_CLASSIC_RELICS,
  ...TIERED_CLASSIC_RELICS,

  // ==================== OLD GOD CURSED DEALS (4) ====================
  {
    id: 'og_eye_cthun',
    name: "Eye of C'Thun",
    rarity: 'Cursed',
    summary: 'Blood Pact: +2.0 DMG, Homing Void & Chain Lightning.',
    synergyTag: 'OLD GOD PACT',
    color: '#c084fc',
    shopCost: 0,
    pool: 'old_god',
    specLabel: 'Old God Blood Pact',
    heartCost: 1,
    effects: { damageFlat: 2.0, homing: true, chainLightning: true },
  },
  {
    id: 'og_corrupted_ashbringer',
    name: 'Corrupted Ashbringer',
    rarity: 'Cursed',
    summary: 'Blood Pact: +2.2 DMG, Piercing & Vampiric Lifesteal.',
    synergyTag: 'OLD GOD PACT',
    color: '#e11d48',
    shopCost: 0,
    pool: 'old_god',
    specLabel: 'Old God Blood Pact',
    heartCost: 1,
    effects: { damageFlat: 2.2, pierce: true, lifesteal: true },
  },
  {
    id: 'og_dark_edge',
    name: 'Dark Edge of Insanity',
    rarity: 'Cursed',
    summary: 'Blood Pact: Twin Shot + +1.2 DMG + +20% Crit (no speed penalty!).',
    synergyTag: 'OLD GOD PACT',
    color: '#a855f7',
    shopCost: 0,
    pool: 'old_god',
    specLabel: 'Old God Blood Pact',
    heartCost: 1,
    effects: { extraShots: 1, damageFlat: 1.2, critChance: 0.2 },
  },
  {
    id: 'og_tentacle',
    name: "Vanquished Tentacle of C'Thun",
    rarity: 'Cursed',
    summary: 'Blood Pact: Spread Shot + +18% Cast Speed + +2 Shield Hearts.',
    synergyTag: 'OLD GOD PACT',
    color: '#ec4899',
    shopCost: 0,
    pool: 'old_god',
    specLabel: 'Old God Blood Pact',
    heartCost: 1,
    effects: { spreadShots: 1, fireDelayMult: 0.84, soulHearts: 4 },
  },

  // ==================== CATHEDRAL LIGHTWELL BLESSINGS (3) ====================
  {
    id: 'ang_blessing_kings',
    name: 'Blessing of Kings',
    rarity: 'Legendary',
    summary: 'Pure Blessing: +1 Max Heart, +1 Shield Heart, +15% DMG & +15 Speed.',
    synergyTag: 'LIGHTWELL BLESSING',
    color: '#fef08a',
    shopCost: 0,
    pool: 'cathedral',
    specLabel: 'Cathedral Blessing',
    effects: { maxHearts: 1, healHearts: 1, soulHearts: 2, damageMult: 1.15, moveSpeedFlat: 15 },
  },
  {
    id: 'ang_lights_justice',
    name: "Light's Justice",
    rarity: 'Legendary',
    summary: 'Pure Blessing: Piercing Light, Orbital Wisp & +1.2 Attack Power.',
    synergyTag: 'LIGHTWELL BLESSING',
    color: '#fde047',
    shopCost: 0,
    pool: 'cathedral',
    specLabel: 'Cathedral Blessing',
    effects: { pierce: true, orbitalWisp: true, damageFlat: 1.2 },
  },
  {
    id: 'ang_naaru_halo',
    name: 'Halo of the Naaru',
    rarity: 'Legendary',
    summary: 'Pure Blessing: +2 Shield Hearts, 25% faster Skill & +15% Cadence.',
    synergyTag: 'LIGHTWELL BLESSING',
    color: '#93c5fd',
    shopCost: 0,
    pool: 'cathedral',
    specLabel: 'Cathedral Blessing',
    effects: { soulHearts: 4, cooldownMult: 0.75, fireDelayMult: 0.85 },
  },

  // ==================== CLASS COMPLETION MARK SIGNATURE LEGENDARIES (10) ====================
  {
    id: 'cm_quelserrar',
    name: "Quel'Serrar",
    rarity: 'Legendary',
    summary: 'Warrior Clear Unlock: +1.5 DMG, +1 Max Heart & Piercing Blades.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#C69B6D',
    shopCost: 24,
    pool: 'class_unlock',
    classId: 'warrior',
    specLabel: 'Warrior Signature Legendary',
    unlockedByClass: 'warrior',
    effects: { damageFlat: 1.5, maxHearts: 1, pierce: true },
  },
  {
    id: 'cm_atiesh',
    name: 'Atiesh, Greatstaff Splinter',
    rarity: 'Legendary',
    summary: 'Mage Clear Unlock: +18% Haste, Homing & +1.1 Spell DMG.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#3FC7EB',
    shopCost: 25,
    pool: 'class_unlock',
    classId: 'mage',
    specLabel: 'Mage Signature Legendary',
    unlockedByClass: 'mage',
    effects: { fireDelayMult: 0.82, homing: true, damageFlat: 1.1 },
  },
  {
    id: 'cm_lokdelar',
    name: "Lok'delar, Stave of the Ancient",
    rarity: 'Legendary',
    summary: 'Hunter Clear Unlock: +28 Speed, +15% Cadence & +100 Range.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#AAD372',
    shopCost: 23,
    pool: 'class_unlock',
    classId: 'hunter',
    specLabel: 'Hunter Signature Legendary',
    unlockedByClass: 'hunter',
    effects: { moveSpeedFlat: 28, fireDelayMult: 0.85, rangeFlat: 100 },
  },
  {
    id: 'cm_perditions',
    name: "Perdition's Blade",
    rarity: 'Legendary',
    summary: 'Rogue Clear Unlock: +28% Crit Chance, Fire Burn & +0.9 DMG.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#FFF468',
    shopCost: 24,
    pool: 'class_unlock',
    classId: 'rogue',
    specLabel: 'Rogue Signature Legendary',
    unlockedByClass: 'rogue',
    effects: { critChance: 0.28, burn: true, damageFlat: 0.9 },
  },
  {
    id: 'cm_benediction',
    name: 'Benediction',
    rarity: 'Legendary',
    summary: 'Priest Clear Unlock: +2 Shield Hearts, Orbital Wisp & Lifesteal.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#F5F5FA',
    shopCost: 24,
    pool: 'class_unlock',
    classId: 'priest',
    specLabel: 'Priest Signature Legendary',
    unlockedByClass: 'priest',
    effects: { soulHearts: 4, orbitalWisp: true, lifesteal: true },
  },
  {
    id: 'cm_shadowflame',
    name: 'Staff of the Shadow Flame',
    rarity: 'Legendary',
    summary: 'Warlock Clear Unlock: +1.6 Spell DMG, Burn DoT & +25% Shot Size.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#8788EE',
    shopCost: 25,
    pool: 'class_unlock',
    classId: 'warlock',
    specLabel: 'Warlock Signature Legendary',
    unlockedByClass: 'warlock',
    effects: { damageFlat: 1.6, burn: true, projectileScale: 0.25 },
  },
  {
    id: 'cm_hand_edward',
    name: 'Hand of Edward the Odd',
    rarity: 'Legendary',
    summary: 'Paladin Clear Unlock: +22% Haste, +1 Max Heart & 20% Skill CD.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#F48CBA',
    shopCost: 24,
    pool: 'class_unlock',
    classId: 'paladin',
    specLabel: 'Paladin Signature Legendary',
    unlockedByClass: 'paladin',
    effects: { fireDelayMult: 0.78, maxHearts: 1, cooldownMult: 0.8 },
  },
  {
    id: 'cm_storm_totem',
    name: 'Totem of the Maelstrom',
    rarity: 'Legendary',
    summary: 'Shaman Clear Unlock: Chain Lightning, Ricochet & +0.9 DMG.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#0070DD',
    shopCost: 24,
    pool: 'class_unlock',
    classId: 'shaman',
    specLabel: 'Shaman Signature Legendary',
    unlockedByClass: 'shaman',
    effects: { chainLightning: true, bounce: true, damageFlat: 0.9 },
  },
  {
    id: 'cm_idol_moon',
    name: 'Idol of Elune',
    rarity: 'Legendary',
    summary: 'Druid Clear Unlock: Homing Moonfire, +18% Crit & +1 Shield Heart.',
    synergyTag: 'CLASS LEGENDARY',
    color: '#FF7C0A',
    shopCost: 23,
    pool: 'class_unlock',
    classId: 'druid',
    specLabel: 'Druid Signature Legendary',
    unlockedByClass: 'druid',
    effects: { homing: true, critChance: 0.18, soulHearts: 2 },
  },
  {
    id: 'cm_eclipse_shroud',
    name: 'Shroud of the Eclipse',
    rarity: 'Legendary',
    summary: 'Kage Clear Unlock: Piercing + Homing + +25 Move Speed + +1.0 DMG.',
    synergyTag: 'SECRET LEGENDARY',
    color: '#E11D48',
    shopCost: 26,
    pool: 'class_unlock',
    classId: 'kage',
    specLabel: 'Kage Signature Legendary',
    unlockedByClass: 'kage',
    effects: { pierce: true, homing: true, moveSpeedFlat: 25, damageFlat: 1.0 },
  },

  // ==================== BOSS TROPHY CHASE DROPS (12 BOSSES) ====================
  {
    id: 'trophy_arugal',
    name: 'Robes of Arugal',
    rarity: 'Epic',
    summary: 'Boss Trophy (Arugal): +1.0 Spell Power, +15% Speed & 16% faster Skill.',
    synergyTag: 'BOSS TROPHY',
    color: '#5eead4',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Archmage Arugal Trophy',
    effects: { damageFlat: 1.0, fireDelayMult: 0.88, cooldownMult: 0.84 },
  },
  {
    id: 'trophy_vancleef',
    name: 'Cruel Barb',
    rarity: 'Epic',
    summary: 'Boss Trophy (VanCleef): +1.1 Attack Power, +18% Crit & +18 Move Speed.',
    synergyTag: 'BOSS TROPHY',
    color: '#f59e0b',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Edwin VanCleef Trophy',
    effects: { damageFlat: 1.1, critChance: 0.18, moveSpeedFlat: 18 },
  },
  {
    id: 'trophy_whitemane',
    name: "Whitemane's Chapeau",
    rarity: 'Epic',
    summary: 'Boss Trophy (Whitemane): +2 Shield Hearts, Orbital Wisp & Lifesteal.',
    synergyTag: 'BOSS TROPHY',
    color: '#ef4444',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Inquisitor Whitemane Trophy',
    effects: { soulHearts: 4, orbitalWisp: true, lifesteal: true },
  },
  {
    id: 'trophy_ukorz',
    name: "Sul'thraze the Lasher",
    rarity: 'Epic',
    summary: 'Boss Trophy (Ukorz): Twin Parallel Strikes + +0.8 DMG.',
    synergyTag: 'BOSS TROPHY',
    color: '#eab308',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Chief Ukorz Trophy',
    effects: { extraShots: 1, damageFlat: 0.8 },
  },
  {
    id: 'trophy_eranikus',
    name: 'Chained Essence of Eranikus',
    rarity: 'Epic',
    summary: 'Boss Trophy (Eranikus): Acid Burn DoT, +1.2 DMG & +1 Max Heart.',
    synergyTag: 'BOSS TROPHY',
    color: '#10b981',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Shade of Eranikus Trophy',
    effects: { burn: true, damageFlat: 1.2, maxHearts: 1, healHearts: 1 },
  },
  {
    id: 'trophy_gandling',
    name: "Headmaster's Charge",
    rarity: 'Epic',
    summary: 'Boss Trophy (Gandling): Homing + Piercing bolts & +1.1 Power.',
    synergyTag: 'BOSS TROPHY',
    color: '#a855f7',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Darkmaster Gandling Trophy',
    effects: { homing: true, pierce: true, damageFlat: 1.1 },
  },
  {
    id: 'trophy_rivendare',
    name: "Deathcharger's Reins",
    rarity: 'Legendary',
    summary: 'Ultra-Rare Trophy (Rivendare): +46 Move Speed, Spectral Frost Chill & +1.0 DMG!',
    synergyTag: 'MOUNT TROPHY',
    color: '#38bdf8',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Baron Rivendare Mount Drop',
    effects: { moveSpeedFlat: 46, chill: true, damageFlat: 1.0, soulHearts: 2 },
  },
  {
    id: 'trophy_ragnaros',
    name: 'Crown of Destruction',
    rarity: 'Legendary',
    summary: 'Boss Trophy (Ragnaros): +1.8 DMG, +24% Crit, Burn & fiery Thorns Nova.',
    synergyTag: 'BOSS TROPHY',
    color: '#f97316',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Ragnaros Firelord Trophy',
    effects: { damageFlat: 1.8, critChance: 0.24, burn: true, thornsNova: true },
  },
  {
    id: 'trophy_kelthuzad',
    name: "Phylactery of Kel'Thuzad",
    rarity: 'Legendary',
    summary: 'Boss Trophy (Kel\'Thuzad): Grants 1 Cheat-Death Revive + +1.8 DMG & Frost Chill.',
    synergyTag: 'PHYLACTERY REVIVE',
    color: '#22d3ee',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: "Kel'Thuzad Archlich Trophy",
    effects: { cheatDeath: true, damageFlat: 1.8, chill: true, soulHearts: 4 },
  },
  {
    id: 'trophy_thermaplugg',
    name: "Thermaplugg's Left Arm",
    rarity: 'Epic',
    summary: 'Boss Trophy (Thermaplugg): Chain Lightning, +3 Bombs & +1.2 DMG.',
    synergyTag: 'ALT BOSS TROPHY',
    color: '#a3e635',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Gnomeregan Boss Trophy',
    effects: { chainLightning: true, bonusBombs: 3, damageFlat: 1.2 },
  },
  {
    id: 'trophy_theradras',
    name: 'Scepter of Celebras',
    rarity: 'Epic',
    summary: 'Boss Trophy (Theradras): +2 Max Hearts, Ricochet Bounce & +1.1 DMG.',
    synergyTag: 'ALT BOSS TROPHY',
    color: '#e879f9',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Maraudon Boss Trophy',
    effects: { maxHearts: 2, healHearts: 1, bounce: true, damageFlat: 1.1 },
  },
  {
    id: 'trophy_thaurissan',
    name: 'Ironfoe',
    rarity: 'Legendary',
    summary: 'Boss Trophy (Thaurissan): Spread Fan + +18% Attack Speed + +1.3 DMG.',
    synergyTag: 'ALT BOSS TROPHY',
    color: '#facc15',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: 'Blackrock Depths Trophy',
    effects: { spreadShots: 1, fireDelayMult: 0.82, damageFlat: 1.3 },
  },
  {
    id: 'trophy_onyxia',
    name: 'Onyxia Tooth Pendant',
    rarity: 'Legendary',
    summary: 'Raid Superboss Trophy (Onyxia): +2.0 Power, +25% Crit, Fire Burn & +2 Shield Hearts!',
    synergyTag: 'RAID SUPERBOSS TROPHY',
    color: '#ff8c1a',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: "Onyxia's Lair Trophy",
    effects: { damageFlat: 2.0, critChance: 0.25, burn: true, soulHearts: 4 },
  },
  {
    id: 'trophy_cthun',
    name: "Dark Edge of C'Thun",
    rarity: 'Legendary',
    summary: "Raid Superboss Trophy (C'Thun): Twin Homing Void Strikes, +2.0 Power & Lifesteal!",
    synergyTag: 'RAID SUPERBOSS TROPHY',
    color: '#ff8c1a',
    shopCost: 0,
    pool: 'boss_trophy',
    specLabel: "Ahn'Qiraj Raid Trophy",
    effects: { extraShots: 1, homing: true, damageFlat: 2.0, lifesteal: true },
  },
];

// Enforce iconic World of Warcraft rarity color coding across EVERY relic:
// Common = White (#f1f5f9), Uncommon = Green (#22c55e), Rare = Blue (#3b9eff),
// Epic = Purple (#c05eff), Legendary = Orange (#ff8c1a), Cursed = Crimson (#f43f5e)
export const RELIC_ITEMS: RelicItemDef[] = RAW_RELIC_ITEMS.map((r) => ({
  ...r,
  color: RARITY_COLORS[r.rarity],
  // Tier-scaled shop pricing across all 5 quality tiers so coins matter!
  shopCost:
    r.shopCost > 0
      ? Math.max(
          r.rarity === 'Legendary'
            ? 34
            : r.rarity === 'Epic'
            ? 27
            : r.rarity === 'Rare'
            ? 21
            : r.rarity === 'Uncommon'
            ? 15
            : 10,
          r.rarity === 'Common' || r.rarity === 'Uncommon' ? r.shopCost : Math.round(r.shopCost * 1.18)
        )
      : 0,
}));

export function getRelicById(id: string): RelicItemDef | undefined {
  return RELIC_ITEMS.find((r) => r.id === id);
}

export function getClassUnlockRelic(classId: ClassId): RelicItemDef | undefined {
  return RELIC_ITEMS.find((r) => r.pool === 'class_unlock' && r.unlockedByClass === classId);
}

export interface NamedSynergy {
  id: string;
  name: string;
  desc: string;
  color: string;
  check: (flags: {
    burn: boolean;
    chill: boolean;
    chainLightning: boolean;
    extraShots: number;
    spreadShots: number;
    homing: boolean;
    bounce: boolean;
    pierce: boolean;
    lifesteal: boolean;
    critChance: number;
    splitOnHit?: boolean;
    explosiveShots?: boolean;
    orbitingBlades?: boolean;
    poisonCloud?: boolean;
    freezeOnCrit?: boolean;
    vampiricNova?: boolean;
    dashShockwave?: boolean;
    doubleCastChance?: number;
  }) => boolean;
}

export const NAMED_SYNERGIES: NamedSynergy[] = [
  {
    id: 'syn_frostfire',
    name: 'FROSTFIRE STORM',
    desc: 'Burn + Chill active simultaneously!',
    color: '#fb923c',
    check: (f) => f.burn && f.chill,
  },
  {
    id: 'syn_tempest',
    name: 'BULLET TEMPEST',
    desc: 'Twin Shot + Triple Spread combined!',
    color: '#4ade80',
    check: (f) => f.extraShots >= 1 && f.spreadShots >= 1,
  },
  {
    id: 'syn_stormchill',
    name: 'STORMCHILL CONDUCTOR',
    desc: 'Chain Lightning + Frost Chill!',
    color: '#38bdf8',
    check: (f) => f.chainLightning && f.chill,
  },
  {
    id: 'syn_prism',
    name: 'ARCANE PRISM',
    desc: 'Homing + Ricochet Bounce!',
    color: '#c084fc',
    check: (f) => f.homing && f.bounce,
  },
  {
    id: 'syn_reaper',
    name: 'CRIMSON REAPER',
    desc: 'High Crit + Vampiric Lifesteal!',
    color: '#e11d48',
    check: (f) => f.lifesteal && f.critChance >= 0.3,
  },
  {
    id: 'syn_railgun',
    name: 'LIGHTNING RAILGUN',
    desc: 'Piercing + Chain Lightning!',
    color: '#fde047',
    check: (f) => f.pierce && f.chainLightning,
  },
  {
    id: 'syn_shatterstorm',
    name: 'SHATTERSTORM CLUSTER',
    desc: 'Prismatic Splitter + Explosive Shots!',
    color: '#f97316',
    check: (f) => Boolean(f.splitOnHit && f.explosiveShots),
  },
  {
    id: 'syn_plagueblade',
    name: 'PLAGUEBRINGER WHIRLWIND',
    desc: 'Orbiting Spectral Blades + Plague Clouds!',
    color: '#4ade80',
    check: (f) => Boolean(f.orbitingBlades && f.poisonCloud),
  },
  {
    id: 'syn_glacial_shatter',
    name: 'GLACIAL EXECUTIONER',
    desc: 'Deep Freeze Crits + High Crit Chance!',
    color: '#38bdf8',
    check: (f) => Boolean(f.freezeOnCrit && f.critChance >= 0.25),
  },
  {
    id: 'syn_crimson_echo',
    name: 'BLOOD ECHO CASCADE',
    desc: 'Echo Double-Cast + Blood Nova on Kill!',
    color: '#f43f5e',
    check: (f) => Boolean((f.doubleCastChance ?? 0) > 0 && f.vampiricNova),
  },
  {
    id: 'syn_thunder_blink',
    name: 'THUNDERSTEP BARRAGE',
    desc: 'Dash Shockwave + Chain Lightning!',
    color: '#facc15',
    check: (f) => Boolean(f.dashShockwave && f.chainLightning),
  },
];
