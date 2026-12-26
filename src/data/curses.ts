import type { RaidCurseDef, RaidCurseId } from '../types/game';

export const RAID_CURSES: RaidCurseDef[] = [
  {
    id: 'curse_double_boss',
    name: 'Twin Raid Bosses',
    shortName: 'TWIN BOSS',
    description: 'Every Boss Arena spawns a 2nd Partner Boss at 60% HP!',
    renownBonusPct: 20,
    color: '#ef4444',
  },
  {
    id: 'curse_no_map',
    name: 'Shroud of Darkness',
    shortName: 'NO MAP',
    description: 'Dungeon Minimap & Fast-Travel are sealed blind for the entire run.',
    renownBonusPct: 20,
    color: '#a855f7',
  },
  {
    id: 'curse_elite_swarms',
    name: 'Heroic Reinforcements',
    shortName: 'ELITE SWARM',
    description: '+35% Elite spawn chance & higher Ambush Wave frequency.',
    renownBonusPct: 20,
    color: '#f59e0b',
  },
  {
    id: 'curse_inflation',
    name: 'Cartel Monopoly',
    shortName: '+50% PRICES',
    description: 'All Goblin Shop, Darkmoon, and Enchanting Anvil prices cost +50% gold.',
    renownBonusPct: 20,
    color: '#eab308',
  },
  {
    id: 'curse_fragile',
    name: 'Glass Ward',
    shortName: 'GLASS WARD',
    description: 'Start with -1 Max Red Heart (min 1) and World Buffs break in 1 hit.',
    renownBonusPct: 20,
    color: '#38bdf8',
  },
];

export const RAID_CURSE_MAP: Record<RaidCurseId, RaidCurseDef> = Object.fromEntries(
  RAID_CURSES.map((c) => [c.id, c])
) as Record<RaidCurseId, RaidCurseDef>;
