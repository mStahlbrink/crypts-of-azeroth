import type { ClassId, TalentDef } from '../types/game';
import { gameRng } from '../utils/rng';

export const TALENTS: TalentDef[] = [
  {
    id: 't_warrior_titans',
    classId: 'warrior',
    name: "Titan's Grip",
    tag: 'ARMS / FURY',
    color: '#C69B6D',
    description: '+0.65 DMG, wider shockwaves, and +30% faster Rage gain.',
    effects: { damageFlat: 0.65, projectileScale: 0.2, resourceGainBonus: 0.3 },
  },
  {
    id: 't_warrior_bloodthirst',
    classId: 'warrior',
    name: 'Bloodthirst',
    tag: 'SUSTAIN',
    color: '#ef4444',
    description: 'Slaying 12 foes restores ½ Red Heart + gain 1 Max Red Heart.',
    effects: { lifesteal: true, maxHearts: 1, healHearts: 1 },
  },
  {
    id: 't_mage_shatter',
    classId: 'mage',
    name: 'Brain Freeze',
    tag: 'FROST',
    color: '#3FC7EB',
    description: '+11% Cast Speed, +10% Crit & Frost Nova cools down 14% faster.',
    effects: { fireDelayMult: 0.89, critChance: 0.1, cooldownMult: 0.86 },
  },
  {
    id: 't_mage_arcane',
    classId: 'mage',
    name: 'Arcane Barrage',
    tag: 'ARCANE',
    color: '#818cf8',
    description: 'Homing Frostbolts + +0.45 Spell Power.',
    effects: { homing: true, damageFlat: 0.45 },
  },
  {
    id: 't_hunter_beast',
    classId: 'hunter',
    name: 'Bestial Wrath',
    tag: 'BEAST MASTERY',
    color: '#AAD372',
    description: 'Timber Wolf bites +40% harder & you gain +18 Move Speed.',
    effects: { petDamageBonus: 0.4, moveSpeedFlat: 18, damageFlat: 0.35 },
  },
  {
    id: 't_hunter_barrage',
    classId: 'hunter',
    name: 'Trueshot Barrage',
    tag: 'MARKSMANSHIP',
    color: '#a3e635',
    description: 'Arrows pierce shields & foes (+10% Attack Cadence).',
    effects: { pierce: true, fireDelayMult: 0.9 },
  },
  {
    id: 't_rogue_flurry',
    classId: 'rogue',
    name: 'Blade Flurry',
    tag: 'ASSASSINATION',
    color: '#FFF468',
    description: '+10% Crit Chance, +0.4 DMG & faster Combo Point generation.',
    effects: { damageFlat: 0.4, resourceGainBonus: 0.35, critChance: 0.1 },
  },
  {
    id: 't_priest_discipline',
    classId: 'priest',
    name: 'Divine Aegis',
    tag: 'DISCIPLINE',
    color: '#F5F5FA',
    description: '+1.5 Shield Hearts, +0.55 Smite DMG & 14% faster Holy Nova.',
    effects: { soulHearts: 3, damageFlat: 0.55, cooldownMult: 0.86 },
  },
  {
    id: 't_warlock_pact',
    classId: 'warlock',
    name: 'Demonic Sacrifice',
    tag: 'DEMONOLOGY',
    color: '#8788EE',
    description: 'Fel Imp hits +40% harder & Shadow Bolts inflict Fel Burn.',
    effects: { petDamageBonus: 0.4, burn: true, damageFlat: 0.5 },
  },
  {
    id: 't_paladin_ret',
    classId: 'paladin',
    name: 'Avenging Wrath',
    tag: 'RETRIBUTION',
    color: '#F48CBA',
    description: '+0.65 Hammer DMG, Shield-Piercing Light & +1 Shield Heart.',
    effects: { damageFlat: 0.65, pierce: true, soulHearts: 2 },
  },
  {
    id: 't_shaman_overload',
    classId: 'shaman',
    name: 'Elemental Overload',
    tag: 'ELEMENTAL',
    color: '#0070DD',
    description: 'Chain Lightning on every bolt & Storm Totem cools down 14% faster.',
    effects: { chainLightning: true, cooldownMult: 0.86, damageFlat: 0.35 },
  },
  {
    id: 't_druid_starlord',
    classId: 'druid',
    name: 'Balance of All Things',
    tag: 'BALANCE',
    color: '#FF7C0A',
    description: 'Homing Eclipse stars, +10% Cast Speed & +1 Shield Heart.',
    effects: { homing: true, fireDelayMult: 0.9, soulHearts: 2 },
  },
  {
    id: 't_kage_eclipse',
    classId: 'kage',
    name: 'Twin Eclipse',
    tag: 'SHADOW ART',
    color: '#E11D48',
    description: 'Shadow Clone strikes +40% harder & +11% Crit + 1 Shield Heart.',
    effects: { petDamageBonus: 0.4, critChance: 0.11, soulHearts: 2 },
  },

  // Universal dungeon talents
  {
    id: 't_uni_crusader',
    name: 'Crusader Enchant',
    tag: 'UNIVERSAL',
    color: '#f4d684',
    description: '+10% Attack Power & restore 1 full Red Heart immediately.',
    effects: { damageMult: 1.1, healHearts: 1 },
  },
  {
    id: 't_uni_flurry',
    name: 'Mongoose Haste',
    tag: 'UNIVERSAL',
    color: '#5eead4',
    description: '+10% Attack Cadence & +20 Move Speed.',
    effects: { fireDelayMult: 0.9, moveSpeedFlat: 20 },
  },
  {
    id: 't_uni_fortitude',
    name: 'Power Word: Fortitude',
    tag: 'UNIVERSAL',
    color: '#f87171',
    description: '+1 Max Red Heart & +1 Arcane Shield Heart.',
    effects: { maxHearts: 1, soulHearts: 2 },
  },
  {
    id: 't_uni_ricochet',
    name: 'Arcane Refraction',
    tag: 'UNIVERSAL',
    color: '#67e8f9',
    description: 'Projectiles ricochet off walls & gain +45 Range.',
    effects: { bounce: true, rangeFlat: 45 },
  },
  {
    id: 't_uni_cooldown',
    name: 'Chronoboon Displacer',
    tag: 'UNIVERSAL',
    color: '#c084fc',
    description: 'Class Skill recharges 15% faster & +9% Crit Chance.',
    effects: { cooldownMult: 0.85, critChance: 0.09 },
  },
  {
    id: 't_uni_pyro',
    name: 'Fiery Weapon',
    tag: 'UNIVERSAL',
    color: '#fb923c',
    description: 'Attacks ignite foes with Burn DoT & +0.55 Attack Power.',
    effects: { burn: true, damageFlat: 0.55 },
  },
  {
    id: 't_uni_sapper',
    name: 'Goblin Demolitions',
    tag: 'UNIVERSAL',
    color: '#f59e0b',
    description: 'Gain +3 Goblin Bombs, +1 Reroll Token & +0.45 DMG.',
    effects: { bonusBombs: 3, bonusRerolls: 1, damageFlat: 0.45 },
  },
];

export function rollTalentChoices(classId: ClassId, pickedIds: Set<string>): TalentDef[] {
  const classPool = TALENTS.filter((t) => t.classId === classId && !pickedIds.has(t.id));
  const uniPool = TALENTS.filter((t) => !t.classId && !pickedIds.has(t.id));

  const chosen: TalentDef[] = [];
  const shuffledClass = gameRng.shuffle(classPool);
  const shuffledUni = gameRng.shuffle(uniPool);

  if (shuffledClass.length > 0) chosen.push(shuffledClass[0]);
  while (chosen.length < 3 && shuffledUni.length > 0) {
    chosen.push(shuffledUni.shift()!);
  }
  while (chosen.length < 3) {
    const fallback = gameRng.pick(TALENTS.filter((t) => !t.classId));
    if (fallback) chosen.push(fallback);
    else break;
  }
  return chosen;
}
