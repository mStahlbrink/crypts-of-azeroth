import type { ClassId, RaceDef, RaceId } from '../types/game';

export const RACES: RaceDef[] = [
  {
    id: 'human',
    name: 'Human',
    faction: 'Alliance',
    traitName: 'Diplomacy',
    description: '+25% Gold from drops & 20% discount at all Goblin Shops.',
    color: '#60a5fa',
    allowedClasses: ['warrior', 'mage', 'rogue', 'priest', 'warlock', 'paladin', 'kage'],
  },
  {
    id: 'dwarf',
    name: 'Dwarf',
    faction: 'Alliance',
    traitName: 'Stoneform',
    description: '+1 starting Shield Heart & immune to acid, plague & mire floor pools.',
    color: '#f59e0b',
    allowedClasses: ['warrior', 'hunter', 'rogue', 'priest', 'paladin'],
  },
  {
    id: 'night_elf',
    name: 'Night Elf',
    faction: 'Alliance',
    traitName: 'Shadowmeld',
    description: '+14 Move Speed & 1.4s Vanish Stealth when entering new rooms.',
    color: '#c084fc',
    allowedClasses: ['warrior', 'hunter', 'rogue', 'priest', 'druid', 'kage'],
  },
  {
    id: 'gnome',
    name: 'Gnome',
    faction: 'Alliance',
    traitName: 'Escape Artist',
    description: '+1 starting Reroll Dice, +8% Crit & tighter dodge hitbox.',
    color: '#38bdf8',
    allowedClasses: ['warrior', 'mage', 'rogue', 'warlock'],
  },
  {
    id: 'orc',
    name: 'Orc',
    faction: 'Horde',
    traitName: 'Blood Fury',
    description: '+0.4 Base DMG & +24% extra Attack Power when at or below half HP.',
    color: '#4ade80',
    allowedClasses: ['warrior', 'hunter', 'rogue', 'warlock', 'shaman', 'kage'],
  },
  {
    id: 'undead',
    name: 'Undead',
    faction: 'Horde',
    traitName: 'Will of the Forsaken',
    description: 'Immune to spider-web & pool slows; every 16 kills restores ½ Heart.',
    color: '#a855f7',
    allowedClasses: ['warrior', 'mage', 'rogue', 'priest', 'warlock', 'kage'],
  },
  {
    id: 'tauren',
    name: 'Tauren',
    faction: 'Horde',
    traitName: 'War Stomp',
    description: '+½ Max Red Heart & taking damage unleashes a stunning War Stomp.',
    color: '#d97706',
    allowedClasses: ['warrior', 'hunter', 'shaman', 'druid'],
  },
  {
    id: 'troll',
    name: 'Troll',
    faction: 'Horde',
    traitName: 'Berserking',
    description: '+8% Attack Speed baseline, ramping up to +30% faster at low HP.',
    color: '#2dd4bf',
    allowedClasses: ['warrior', 'mage', 'hunter', 'rogue', 'priest', 'shaman', 'kage'],
  },
];

export const RACE_MAP: Record<RaceId, RaceDef> = Object.fromEntries(
  RACES.map((r) => [r.id, r])
) as Record<RaceId, RaceDef>;

export function getRacesForClass(classId: ClassId): RaceDef[] {
  return RACES.filter((r) => r.allowedClasses.includes(classId));
}

export function getDefaultRaceForClass(classId: ClassId): RaceId {
  return getRacesForClass(classId)[0]?.id ?? 'human';
}
