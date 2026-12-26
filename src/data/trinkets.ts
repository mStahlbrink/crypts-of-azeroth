import type { ActiveTrinketDef, TrinketId } from '../types/game';

export const ACTIVE_TRINKETS: ActiveTrinketDef[] = [
  {
    id: 'polymorph',
    name: 'Scroll of Polymorph',
    description: 'Transforms nearby non-boss foes into harmless wandering sheep for 4.5s.',
    color: '#c084fc',
    roomCharges: 3,
    shopCost: 19,
  },
  {
    id: 'tidal_charm',
    name: 'Tidal Charm',
    description: 'Sends a freezing tidal surge that stuns & chills every enemy in the room for 2.8s.',
    color: '#38bdf8',
    roomCharges: 3,
    shopCost: 20,
  },
  {
    id: 'hearthstone',
    name: 'Hearthstone',
    description: 'Warps you safely back to the floor Entrance and restores ½ Red Heart.',
    color: '#5eead4',
    roomCharges: 4,
    shopCost: 16,
  },
  {
    id: 'vanish_powder',
    name: 'Vanish Powder',
    description: '3.0s complete invulnerability & +55 Move Speed to escape lethal patterns.',
    color: '#facc15',
    roomCharges: 3,
    shopCost: 20,
  },
  {
    id: 'giant_growth',
    name: 'Elixir of Giant Growth',
    description: '6.0s of +55% Attack Power and oversized crushing projectiles.',
    color: '#4ade80',
    roomCharges: 3,
    shopCost: 22,
  },
  {
    id: 'goblin_mortar',
    name: 'Goblin Mortar',
    description: 'Calls down 4 explosive artillery shells onto random enemies in the chamber.',
    color: '#f97316',
    roomCharges: 2,
    shopCost: 19,
  },
  {
    id: 'shrink_ray',
    name: 'Gnomish Shrink Ray',
    description: 'Shrinks all non-boss foes in the room, cutting their current HP by 35% & chilling them!',
    color: '#a3e635',
    roomCharges: 3,
    shopCost: 21,
  },
  {
    id: 'peasant_bell',
    name: 'Barov Peasant Caller',
    description: 'Summons 3 loyal Barov Peasant Militiamen for 9s who charge & slash foes!',
    color: '#fbbf24',
    roomCharges: 3,
    shopCost: 21,
  },
  {
    id: 'skull_doom',
    name: 'Skull of Impending Doom',
    description: 'Sacrifice ½ Heart for 4.5s of blazing +65% Move Speed, +35% Fire Rate & fire bursts!',
    color: '#ef4444',
    roomCharges: 2,
    shopCost: 18,
  },
  {
    id: 'six_demon_bag',
    name: 'Six Demon Bag',
    description: 'Unleashes a chaotic storm of Fire, Frost, Chain Lightning & Whirlwind blades!',
    color: '#e879f9',
    roomCharges: 2,
    shopCost: 22,
  },
  {
    id: 'arena_master',
    name: 'Arena Grand Master',
    description: 'Clears EVERY enemy projectile on screen & grants +1.5 Arcane Shield Hearts!',
    color: '#60a5fa',
    roomCharges: 4,
    shopCost: 24,
  },
  {
    id: 'linken_boomerang',
    name: "Linken's Boomerang",
    description: 'Hurls 3 huge piercing golden boomerangs that stun foes & shred on return!',
    color: '#fde047',
    roomCharges: 2,
    shopCost: 20,
  },
];

export const TRINKET_MAP: Record<TrinketId, ActiveTrinketDef> = ACTIVE_TRINKETS.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<TrinketId, ActiveTrinketDef>
);
