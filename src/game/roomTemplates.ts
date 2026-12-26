/**
 * Authentic Binding of Isaac: Repentance 13×7 Grid Room Blueprint Engine!
 *
 * Walkable floor bounds: x in [108..852] (744px), y in [98..442] (344px).
 * Exact 13×7 tile grid: TILE_W = 56, TILE_H = 48, Origin = (116, 102) -> x [116..844], y [102..438].
 * Doorways align dead-center with:
 *   N = (col 6, row 0) -> (480, 126)
 *   S = (col 6, row 6) -> (480, 414)
 *   W = (col 0, row 3) -> (144, 270)
 *   E = (col 12, row 3) -> (816, 270)
 *
 * Every combat blueprint supports optional horizontal/vertical mirroring (keeping all 4 doorway lanes open),
 * turning 30 hand-crafted Isaac combat archetypes + 15 special room variants into 100+ unique tactical rooms!
 */

export const ROOM_GRID_COLS = 13;
export const ROOM_GRID_ROWS = 7;
export const TILE_W = 56;
export const TILE_H = 48;
export const GRID_ORIGIN_X = 116;
export const GRID_ORIGIN_Y = 102;

export function tileRect(col: number, row: number): { x: number; y: number; w: number; h: number } {
  return {
    x: GRID_ORIGIN_X + col * TILE_W,
    y: GRID_ORIGIN_Y + row * TILE_H,
    w: TILE_W,
    h: TILE_H,
  };
}

export function tileCenter(col: number, row: number): [number, number] {
  return [
    GRID_ORIGIN_X + col * TILE_W + TILE_W / 2,
    GRID_ORIGIN_Y + row * TILE_H + TILE_H / 2,
  ];
}

export type SolidKind = 'pillar' | 'wall' | 'rock' | 'tinted_rock' | 'metal' | 'spike_rock';

export interface SolidBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: SolidKind;
  col?: number;
  row?: number;
  /** Optional hidden flag: rock can be bombed (true for rock, tinted_rock, spike_rock) */
  destructible?: boolean;
}

export interface ChasmPit {
  x: number;
  y: number;
  w: number;
  h: number;
  col?: number;
  row?: number;
  /** Authentic Isaac mechanic: bombing a rock adjacent to this pit bridges it into walkable rubble! */
  bridged?: boolean;
}

export interface SpikeTrap {
  x: number;
  y: number;
  w: number;
  h: number;
  phaseOffset: number;
  /** Authentic Isaac static spikes stay permanently extended until floor buttons disable them */
  staticSpike?: boolean;
}

export interface HazardPool {
  x: number;
  y: number;
  rx: number;
  ry: number;
  damagesPlayer?: boolean;
}

export interface RoomButton {
  x: number;
  y: number;
  radius: number;
  pressed: boolean;
}

export interface RoomTurret {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: 'N' | 'S' | 'E' | 'W';
  timer: number;
}

export interface RoomWeb {
  x: number;
  y: number;
  radius: number;
  intact: boolean;
}

export interface DestructibleProp {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp?: number;
  kind:
    | 'crate'
    | 'keg'
    | 'frost_crystal'
    | 'fel_brazier'
    | 'tinted_rock'
    | 'scarlet_urn'
    | 'plague_crate'
    | 'magma_vent'
    | 'fire_normal'
    | 'fire_red'
    | 'fire_blue'
    | 'fire_purple'
    | 'urn';
  hitFlash: number;
  fireTimer?: number;
}

export interface RoomLootSpot {
  x: number;
  y: number;
  kind: 'coin' | 'heart' | 'soul_heart' | 'bomb' | 'chest';
}

export interface RoomTemplate {
  id: string;
  label: string;
  minFloor: number;
  solids: SolidBlock[];
  pits: ChasmPit[];
  spikes: SpikeTrap[];
  pools: HazardPool[];
  buttons: RoomButton[];
  turrets: RoomTurret[];
  webs: RoomWeb[];
  props: { x: number; y: number; kind: DestructibleProp['kind'] }[];
  loot: RoomLootSpot[];
  spawns: [number, number][];
}

interface AsciiBlueprint {
  id: string;
  label: string;
  minFloor: number;
  allowFlipH?: boolean;
  allowFlipV?: boolean;
  /**
   * 7 strings, each 13 characters wide:
   *   '.' = open floor
   *   'R' = bombable rock (can bridge adjacent pits!)
   *   'X' = guaranteed Tinted Rock (bomb for Soul Hearts + Bombs)
   *   'M' = indestructible Iron Metal Block
   *   'K' = Spiked Rock (hurts on contact, bombable)
   *   'P' = Chasm Pit (walkable only by flight or after bridging an adjacent rock!)
   *   'S' = Static Spikes (permanent until room buttons pressed)
   *   's' = Retractable Timed Spikes
   *   'O' = Floor Pressure Button (disables all room spikes when stepped on!)
   *   'F' = Orange Fireplace (shoot to extinguish, drops coins/hearts)
   *   'f' = Red Shooting Fireplace (spits aimed embers until shot out)
   *   'B' = Blue Soul Fireplace (bomb only! high Soul Heart drop)
   *   'V' = Purple Void Fireplace (homing bolts, bomb only!)
   *   'T' = TNT Barrel (chain-reaction explosion!)
   *   'U' = Shootable Urn / Pot / Poop cover (blocks until shot)
   *   'W' = Sticky Spider Web (slows movement, shreds on walk-through)
   *   '~' = Floor Hazard Pool (mire/lava/acid/frost)
   *   '^','v','<','>' = Indestructible Stone Grimace Turret shooting N/S/E/W during combat
   *   'E' = Enemy spawn spot
   *   'c' = Floor Coin | 'h' = Red Heart | 'H' = Soul Heart | 'b' = Bomb | 'C' = Locked Chest
   */
  grid: [string, string, string, string, string, string, string];
}

function mirrorDir(ch: string, flipH: boolean, flipV: boolean): string {
  if (flipH) {
    if (ch === '<') return '>';
    if (ch === '>') return '<';
  }
  if (flipV) {
    if (ch === '^') return 'v';
    if (ch === 'v') return '^';
  }
  return ch;
}

function compileBlueprint(
  bp: AsciiBlueprint,
  rng: () => number,
  injectTintedRock = true
): RoomTemplate {
  const flipH = bp.allowFlipH !== false && rng() < 0.5;
  const flipV = bp.allowFlipV !== false && rng() < 0.5;

  const solids: SolidBlock[] = [];
  const pits: ChasmPit[] = [];
  const spikes: SpikeTrap[] = [];
  const pools: HazardPool[] = [];
  const buttons: RoomButton[] = [];
  const turrets: RoomTurret[] = [];
  const webs: RoomWeb[] = [];
  const props: { x: number; y: number; kind: DestructibleProp['kind'] }[] = [];
  const loot: RoomLootSpot[] = [];
  const spawns: [number, number][] = [];

  for (let r = 0; r < ROOM_GRID_ROWS; r++) {
    const srcRow = flipV ? ROOM_GRID_ROWS - 1 - r : r;
    const line = bp.grid[srcRow] ?? '.............';
    for (let c = 0; c < ROOM_GRID_COLS; c++) {
      const srcCol = flipH ? ROOM_GRID_COLS - 1 - c : c;
      const rawCh = line[srcCol] ?? '.';
      const ch = mirrorDir(rawCh, flipH, flipV);
      if (ch === '.' || ch === ' ') continue;

      const rect = tileRect(c, r);
      const [cx, cy] = tileCenter(c, r);

      // Never place solid/pit blockers directly on the 4 doorway entry tiles!
      const isDoorEntry =
        (c === 6 && (r === 0 || r === 6)) ||
        (r === 3 && (c === 0 || c === 12));
      if (isDoorEntry && 'RXMKPSsFBV^v<>'.includes(ch)) continue;

      switch (ch) {
        case 'R':
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: TILE_W - 8, h: TILE_H - 6, kind: 'rock', col: c, row: r, destructible: true });
          break;
        case 'X':
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: TILE_W - 8, h: TILE_H - 6, kind: 'tinted_rock', col: c, row: r, destructible: true });
          break;
        case 'M':
          solids.push({ x: rect.x + 3, y: rect.y + 2, w: TILE_W - 6, h: TILE_H - 4, kind: 'metal', col: c, row: r, destructible: false });
          break;
        case 'K':
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: TILE_W - 8, h: TILE_H - 6, kind: 'spike_rock', col: c, row: r, destructible: true });
          break;
        case 'P':
          pits.push({ x: rect.x, y: rect.y, w: TILE_W, h: TILE_H, col: c, row: r, bridged: false });
          break;
        case 'S':
          spikes.push({ x: rect.x + 4, y: rect.y + 4, w: TILE_W - 8, h: TILE_H - 8, phaseOffset: 0, staticSpike: true });
          break;
        case 's':
          spikes.push({ x: rect.x + 4, y: rect.y + 4, w: TILE_W - 8, h: TILE_H - 8, phaseOffset: ((c + r) % 2) * 1.6, staticSpike: false });
          break;
        case 'O':
          buttons.push({ x: cx, y: cy, radius: 15, pressed: false });
          break;
        case 'F':
          props.push({ x: cx, y: cy, kind: 'fire_normal' });
          break;
        case 'f':
          props.push({ x: cx, y: cy, kind: 'fire_red' });
          break;
        case 'B':
          props.push({ x: cx, y: cy, kind: 'fire_blue' });
          break;
        case 'V':
          props.push({ x: cx, y: cy, kind: 'fire_purple' });
          break;
        case 'T':
          props.push({ x: cx, y: cy, kind: 'keg' });
          break;
        case 'U':
          props.push({ x: cx, y: cy, kind: 'urn' });
          break;
        case 'W':
          webs.push({ x: cx, y: cy, radius: 24, intact: true });
          break;
        case '~':
          pools.push({ x: cx, y: cy, rx: 34, ry: 28 });
          break;
        case '^':
        case 'v':
        case '<':
        case '>': {
          const dir = ch === '^' ? 'N' : ch === 'v' ? 'S' : ch === '<' ? 'W' : 'E';
          turrets.push({ x: rect.x + 4, y: rect.y + 3, w: TILE_W - 8, h: TILE_H - 6, dir, timer: 1.1 + ((c + r) % 3) * 0.45 });
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: TILE_W - 8, h: TILE_H - 6, kind: 'metal', col: c, row: r, destructible: false });
          break;
        }
        case 'E':
          spawns.push([cx, cy]);
          break;
        case 'c':
          loot.push({ x: cx, y: cy, kind: 'coin' });
          break;
        case 'h':
          loot.push({ x: cx, y: cy, kind: 'heart' });
          break;
        case 'H':
          loot.push({ x: cx, y: cy, kind: 'soul_heart' });
          break;
        case 'b':
          loot.push({ x: cx, y: cy, kind: 'bomb' });
          break;
        case 'C':
          loot.push({ x: cx, y: cy, kind: 'chest' });
          break;
      }
    }
  }

  // Authentic Binding of Isaac Tinted Rock Injection (~22% chance in any room containing standard rocks!)
  if (injectTintedRock && !solids.some((s) => s.kind === 'tinted_rock')) {
    const plainRocks = solids.filter((s) => s.kind === 'rock');
    if (plainRocks.length >= 2 && rng() < 0.24) {
      const chosen = plainRocks[Math.floor(rng() * plainRocks.length)];
      chosen.kind = 'tinted_rock';
    }
  }

  // Ensure every combat room always has at least 6 clean spawn coords
  if (spawns.length < 4) {
    const fallbacks: [number, number][] = [
      tileCenter(2, 1),
      tileCenter(10, 1),
      tileCenter(2, 5),
      tileCenter(10, 5),
      tileCenter(6, 2),
      tileCenter(6, 4),
    ];
    for (const fb of fallbacks) {
      if (spawns.length >= 6) break;
      const blocked =
        solids.some((s) => fb[0] >= s.x - 16 && fb[0] <= s.x + s.w + 16 && fb[1] >= s.y - 16 && fb[1] <= s.y + s.h + 16) ||
        pits.some((p) => fb[0] >= p.x - 14 && fb[0] <= p.x + p.w + 14 && fb[1] >= p.y - 14 && fb[1] <= p.y + p.h + 14);
      if (!blocked) spawns.push(fb);
    }
  }

  return {
    id: bp.id,
    label: bp.label,
    minFloor: bp.minFloor,
    solids,
    pits,
    spikes,
    pools,
    buttons,
    turrets,
    webs,
    props,
    loot,
    spawns,
  };
}

/**
 * 30 Hand-Crafted Binding of Isaac Combat Room Blueprints!
 * 18 are eligible on Floor 1 alone so every single room feels fresh and distinct!
 */
export const COMBAT_BLUEPRINTS: AsciiBlueprint[] = [
  // 1. Classic Isaac Cross-Bridge Island (4 corner chasms)
  {
    id: 'isaac_cross_bridge',
    label: 'Abyssal Causeway',
    minFloor: 1,
    grid: [
      'PPPP..E..PPPP',
      'PPPE.....EPPP',
      'PP...R.R...PP',
      '......T......',
      'PP...R.R...PP',
      'PPPE.....EPPP',
      'PPPP..E..PPPP',
    ],
  },
  // 2. Classic 4-Corner Rock Clusters + Center TNT
  {
    id: 'isaac_corner_boulders',
    label: 'Boulder Courtyard',
    minFloor: 1,
    grid: [
      'W...E...E...W',
      '.RR..U.U..RR.',
      '.R...E.E...R.',
      '......T......',
      '.R...E.E...R.',
      '.RR..U.U..RR.',
      'W...E...E...W',
    ],
  },
  // 3. Four-Fireplaces Classic Basement Room
  {
    id: 'isaac_four_fires',
    label: 'Hearth Sanctum',
    minFloor: 1,
    grid: [
      '..E.......E..',
      '..F..RRR..F..',
      '....E...E....',
      '...R..c..R...',
      '....E...E....',
      '..F..RRR..F..',
      '..E.......E..',
    ],
  },
  // 4. Center Bomb-To-Enter Rock Vault (with Soul Heart / Chest inside!)
  {
    id: 'isaac_bomb_vault',
    label: 'Sealed Reliquary',
    minFloor: 1,
    grid: [
      '..E.......E..',
      '.U..R...R..U.',
      '....RRRRR....',
      '..E.R.H.R.E..',
      '....RRRRR....',
      '.U..R...R..U.',
      '..E.......E..',
    ],
  },
  // 5. Pit Island Bridge Puzzle (bomb the rock beside the chasm to bridge across to the Chest!)
  {
    id: 'isaac_pit_bridge_chest',
    label: 'Sunken Treasury',
    minFloor: 1,
    grid: [
      '..E.......E..',
      '...PPPPPPP...',
      '...P.R.R.P...',
      '..RP..C..PR..',
      '...P.E.E.P...',
      '...PP...PP...',
      '..E.......E..',
    ],
  },
  // 6. Twin Vertical Chasm Bridges
  {
    id: 'isaac_twin_bridges',
    label: 'Twin Chasm Crossing',
    minFloor: 1,
    grid: [
      '.E.P..E..P.E.',
      '...P.....P...',
      '...P.U.U.P...',
      '.....TTT.....',
      '...P.U.U.P...',
      '...P.....P...',
      '.E.P..E..P.E.',
    ],
  },
  // 7. Urn & Crate Warehouse (shoot cover lanes through dense destructibles!)
  {
    id: 'isaac_urn_warehouse',
    label: 'Catacomb Storeroom',
    minFloor: 1,
    grid: [
      'UU..E...E..UU',
      'U..U..R..U..U',
      '..U..E.E..U..',
      '...R..U..R...',
      '..U..E.E..U..',
      'U..U..R..U..U',
      'UU..E...E..UU',
    ],
  },
  // 8. TNT Chain-Reaction Ring
  {
    id: 'isaac_tnt_ring',
    label: 'Powder Keg Ring',
    minFloor: 1,
    grid: [
      'W..E.....E..W',
      '..R..T.T..R..',
      '..E.R...R.E..',
      '....T.b.T....',
      '..E.R...R.E..',
      '..R..T.T..R..',
      'W..E.....E..W',
    ],
  },
  // 9. S-Curve Winding Rock Trenches
  {
    id: 'isaac_s_trenches',
    label: 'Serpent Trenches',
    minFloor: 1,
    grid: [
      '...R..E......',
      '.E.R....RRRE.',
      '...R.E..R....',
      '...R..T.R....',
      '....R..E.R...',
      '.ERRR....R.E.',
      '......E..R...',
    ],
  },
  // 10. Horizontal Narrow Catwalk (Massive top & bottom pits!)
  {
    id: 'isaac_horizontal_catwalk',
    label: 'Narrow Catwalk',
    minFloor: 1,
    grid: [
      'PPPP..E..PPPP',
      'PPPP.....PPPP',
      '....R...R....',
      '..E...T...E..',
      '....R...R....',
      'PPPP.....PPPP',
      'PPPP..E..PPPP',
    ],
  },
  // 11. Checkerboard Pillars (Classic Isaac Basement Checkerboard)
  {
    id: 'isaac_checkerboard',
    label: 'Checkered Crypt',
    minFloor: 1,
    grid: [
      '..E.......E..',
      '.R.R.R.R.R.R.',
      '..E.......E..',
      '..R.R.T.R.R..',
      '..E.......E..',
      '.R.R.R.R.R.R.',
      '..E.......E..',
    ],
  },
  // 12. Spider Den Cobweb Corners
  {
    id: 'isaac_spider_den',
    label: 'Broodmother Webs',
    minFloor: 1,
    grid: [
      'WW..E...E..WW',
      'W..R..U..R..W',
      '..E..W.W..E..',
      '...U..h..U...',
      '..E..W.W..E..',
      'W..R..U..R..W',
      'WW..E...E..WW',
    ],
  },
  // 13. Diagonal Fortress Split
  {
    id: 'isaac_diagonal_fortress',
    label: 'Diagonal Rampart',
    minFloor: 1,
    grid: [
      'F..E.....E..U',
      '..RR.......E.',
      '...RR..E..U..',
      '.....R.R.....',
      '..U..E..RR...',
      '.E.......RR..',
      'U..E.....E..F',
    ],
  },
  // 14. Spike Button Vault (Press corner buttons to retract static spikes around loot!)
  {
    id: 'isaac_button_vault',
    label: 'Pressure Vault',
    minFloor: 1,
    grid: [
      'O..E.....E..O',
      '....S...S....',
      '..E.SS.SS.E..',
      '....S.C.S....',
      '..E.SS.SS.E..',
      '....S...S....',
      'O..E.....E..O',
    ],
  },
  // 15. Hourglass Chokepoint
  {
    id: 'isaac_hourglass',
    label: 'Hourglass Gorge',
    minFloor: 1,
    grid: [
      '.E..PP.PP..E.',
      '....PP.PP....',
      '.E...R.R...E.',
      '......c......',
      '.E...R.R...E.',
      '....PP.PP....',
      '.E..PP.PP..E.',
    ],
  },
  // 16. Four-Quadrant Courtyards
  {
    id: 'isaac_four_quadrants',
    label: 'Cloister Cells',
    minFloor: 1,
    grid: [
      '..E..R.R..E..',
      '.RR..R.R..RR.',
      '..E.......E..',
      '..U...F...U..',
      '..E.......E..',
      '.RR..R.R..RR.',
      '..E..R.R..E..',
    ],
  },
  // 17. Mire Basin (Hazard pools + boulders + TNT)
  {
    id: 'isaac_mire_basin',
    label: 'Flooded Sanctum',
    minFloor: 1,
    grid: [
      '..E.......E..',
      '.~~..R.R..~~.',
      '..~..E.E..~..',
      '....~.~.~....',
      '..~..E.E..~..',
      '.~~..RTR..~~.',
      '..E.......E..',
    ],
  },
  // 18. Blue Soul Fire Sanctuary (Bomb blue fires for Soul Hearts!)
  {
    id: 'isaac_blue_fire_shrine',
    label: 'Azure Brazier Hall',
    minFloor: 1,
    grid: [
      'B..E.....E..B',
      '..R.......R..',
      '....E.U.E....',
      '...R..c..R...',
      '....E.U.E....',
      '..R.......R..',
      'B..E.....E..B',
    ],
  },
  // 19. Grimace Stone Turret Crossfire Gallery
  {
    id: 'isaac_grimace_gallery',
    label: 'Gargoyle Crossfire',
    minFloor: 2,
    grid: [
      '...v..E..v...',
      '.E...R.R...E.',
      '..R.......R..',
      '.....U.U.....',
      '..R.......R..',
      '.E...R.R...E.',
      '...^..E..^...',
    ],
  },
  // 20. Iron Bunker (Indestructible Metal Blocks + TNT pockets)
  {
    id: 'isaac_iron_bunker',
    label: 'Ironclad Bunker',
    minFloor: 2,
    grid: [
      '..E.......E..',
      '..MM..T..MM..',
      '..M..E.E..M..',
      '......c......',
      '..M..E.E..M..',
      '..MM..T..MM..',
      '..E.......E..',
    ],
  },
  // 21. Central Abyss Ring
  {
    id: 'isaac_central_abyss',
    label: 'Abyssal Ring',
    minFloor: 2,
    grid: [
      '.E..R...R..E.',
      '....PPPPP....',
      '..s.P...P.s..',
      '..E.P.H.P.E..',
      '..s.P...P.s..',
      '....PPPPP....',
      '.E..R...R..E.',
    ],
  },
  // 22. Vertical Canyon Bridges
  {
    id: 'isaac_vertical_canyon',
    label: 'Chasm Gallery',
    minFloor: 2,
    grid: [
      'PP..E...E..PP',
      'PP...RRR...PP',
      'PP.E.....E.PP',
      '......T......',
      'PP.E.....E.PP',
      'PP...RRR...PP',
      'PP..E...E..PP',
    ],
  },
  // 23. Red Fire Crossfire Room
  {
    id: 'isaac_red_fires',
    label: 'Ember Crucible',
    minFloor: 2,
    grid: [
      'f..E.....E..f',
      '..R..U.U..R..',
      '....E...E....',
      '...M..h..M...',
      '....E...E....',
      '..R..U.U..R..',
      'f..E.....E..f',
    ],
  },
  // 24. Spiked Rock Corridor
  {
    id: 'isaac_spiked_rocks',
    label: 'Bramble Passage',
    minFloor: 2,
    grid: [
      '..E.......E..',
      '.KK..R.R..KK.',
      '....E...E....',
      '..K..T.T..K..',
      '....E...E....',
      '.KK..R.R..KK.',
      '..E.......E..',
    ],
  },
  // 25. The Spiral Labyrinth
  {
    id: 'isaac_spiral',
    label: 'Spiral Catacomb',
    minFloor: 2,
    grid: [
      '.E..RRRRR..E.',
      '....R...R....',
      '.R..R.E.R..R.',
      '.R....C....R.',
      '.R..R.E.R..R.',
      '....R...R....',
      '.E..RRRRR..E.',
    ],
  },
  // 26. Retractable Spike Gauntlet + Pressure Switch
  {
    id: 'isaac_spike_gauntlet',
    label: 'Trapped Hallway',
    minFloor: 2,
    grid: [
      'O..E..s..E..O',
      '..MM.s.s.MM..',
      '..E.......E..',
      '....s.T.s....',
      '..E.......E..',
      '..MM.s.s.MM..',
      '....E.s.E....',
    ],
  },
  // 27. Cathedral Colonnade Nave
  {
    id: 'isaac_colonnade',
    label: 'Colonnade Nave',
    minFloor: 2,
    grid: [
      'F..E.....E..F',
      '.M.R.M.M.R.M.',
      '....E~~~E....',
      '..T..~~~..T..',
      '....E~~~E....',
      '.M.R.M.M.R.M.',
      'F..E.....E..F',
    ],
  },
  // 28. Double Turret Killbox
  {
    id: 'isaac_turret_killbox',
    label: 'Sentinel Killbox',
    minFloor: 3,
    grid: [
      '..E..M.M..E..',
      '.>..U...U..<.',
      '....E.R.E....',
      '...R..b..R...',
      '....E.R.E....',
      '.>..U...U..<.',
      '..E..M.M..E..',
    ],
  },
  // 29. Void Fire Sanctum (Purple Homing Fireplaces + Iron Cover)
  {
    id: 'isaac_void_fires',
    label: 'Voidflame Sanctum',
    minFloor: 3,
    grid: [
      'V..E.....E..V',
      '..M..P.P..M..',
      '....E...E....',
      '..R..X.X..R..',
      '....E...E....',
      '..M..P.P..M..',
      'V..E.....E..V',
    ],
  },
  // 30. Infernal Crucible (Pits, Timed Spikes, Pools & Chained TNT)
  {
    id: 'isaac_infernal_crucible',
    label: 'Infernal Crucible',
    minFloor: 4,
    grid: [
      'f..E..s..E..f',
      '.~..PP.PP..~.',
      '..E.P.T.P.E..',
      '..s.K.C.K.s..',
      '..E.P.T.P.E..',
      '.~..PP.PP..~.',
      'f..E..s..E..f',
    ],
  },
];

/**
 * 6 Authentic Binding of Isaac Treasure Room (Relic Vault) Layout Variants!
 * Center tile (6,3) is ALWAYS left clear for the item pedestal(s).
 */
export const TREASURE_BLUEPRINTS: AsciiBlueprint[] = [
  {
    id: 'tr_classic_pillars',
    label: 'Relic Vault',
    minFloor: 1,
    grid: [
      '.............',
      '....M...M....',
      '.............',
      '.............',
      '.............',
      '....M...M....',
      '.............',
    ],
  },
  {
    id: 'tr_fireplace_altar',
    label: 'Torchlit Vault',
    minFloor: 1,
    grid: [
      'F...........F',
      '....F...F....',
      '.............',
      '.............',
      '.............',
      '....F...F....',
      'F...........F',
    ],
  },
  {
    id: 'tr_rock_sanctuary',
    label: 'Stony Reliquary',
    minFloor: 1,
    grid: [
      'RR.........RR',
      'R...R...R...R',
      '.............',
      '.............',
      '.............',
      'R...R...R...R',
      'RR.........RR',
    ],
  },
  {
    id: 'tr_chasm_causeway',
    label: 'Bridge Reliquary',
    minFloor: 1,
    grid: [
      'PPP.......PPP',
      'PP.........PP',
      '.............',
      '.............',
      '.............',
      'PP.........PP',
      'PPP.......PPP',
    ],
  },
  {
    id: 'tr_blue_fires',
    label: 'Sacred Reliquary',
    minFloor: 1,
    grid: [
      'B...........B',
      '....U...U....',
      '.............',
      '.............',
      '.............',
      '....U...U....',
      'B...........B',
    ],
  },
  {
    id: 'tr_tinted_cache',
    label: 'Runic Reliquary',
    minFloor: 1,
    grid: [
      'RX.........RR',
      'U...S...S...U',
      '.............',
      '.............',
      '.............',
      'U...S...S...U',
      'RR.........RR',
    ],
  },
];

/**
 * 4 Authentic Binding of Isaac Shop Room Layout Variants!
 * Keeps center shop strip (rows 2-4, cols 2-10) 100% open for all 2-6 shop pedestals!
 */
export const SHOP_BLUEPRINTS: AsciiBlueprint[] = [
  {
    id: 'shop_classic_fires',
    label: 'Goblin Outpost',
    minFloor: 1,
    allowFlipV: false,
    grid: [
      'F...........F',
      '.U.........U.',
      '.............',
      '.............',
      '.............',
      '.............',
      'U...........U',
    ],
  },
  {
    id: 'shop_urn_bazaar',
    label: 'Goblin Bazaar',
    minFloor: 1,
    allowFlipV: false,
    grid: [
      'UU.........UU',
      'U...........U',
      '.............',
      '.............',
      '.............',
      '.............',
      'F...........F',
    ],
  },
  {
    id: 'shop_vault_pillars',
    label: 'Cartel Emporium',
    minFloor: 1,
    allowFlipV: false,
    grid: [
      'M...........M',
      '.F.........F.',
      '.............',
      '.............',
      '.............',
      '.............',
      'M...........M',
    ],
  },
  {
    id: 'shop_blue_lanterns',
    label: 'Arcane Curios',
    minFloor: 1,
    allowFlipV: false,
    grid: [
      'B...........B',
      '.U.........U.',
      '.............',
      '.............',
      '.............',
      '.............',
      'W...........W',
    ],
  },
];

/**
 * 5 Authentic Binding of Isaac Boss Arena Variants!
 */
export const BOSS_BLUEPRINTS: AsciiBlueprint[] = [
  {
    id: 'boss_open_colosseum',
    label: 'BOSS COLOSSEUM',
    minFloor: 1,
    grid: [
      'F...........F',
      '.............',
      '.............',
      '.............',
      '.............',
      '.............',
      'F...........F',
    ],
  },
  {
    id: 'boss_four_pillars',
    label: 'BOSS SANCTUM',
    minFloor: 1,
    grid: [
      '.............',
      '..M.......M..',
      '.............',
      '.............',
      '.............',
      '..M.......M..',
      '.............',
    ],
  },
  {
    id: 'boss_corner_pits',
    label: 'ABYSSAL ARENA',
    minFloor: 1,
    grid: [
      'PP.........PP',
      'P...........P',
      '.............',
      '.............',
      '.............',
      'P...........P',
      'PP.........PP',
    ],
  },
  {
    id: 'boss_rock_cover',
    label: 'CRUMBLING ARENA',
    minFloor: 1,
    grid: [
      '.............',
      '..RR.....RR..',
      '..R.......R..',
      '.............',
      '..R.......R..',
      '..RR.....RR..',
      '.............',
    ],
  },
  {
    id: 'boss_powder_arena',
    label: 'POWDER ARENA',
    minFloor: 1,
    grid: [
      '.............',
      '..R.......R..',
      '.............',
      '...T.....T...',
      '.............',
      '..R.......R..',
      '.............',
    ],
  },
];

export function pickRoomTemplate(
  floorNumber: number,
  usedTemplateIds: Set<string>,
  rng: () => number = Math.random
): RoomTemplate {
  const eligible = COMBAT_BLUEPRINTS.filter((t) => t.minFloor <= floorNumber);
  const fresh = eligible.filter((t) => !usedTemplateIds.has(t.id));
  const pool = fresh.length > 0 ? fresh : eligible;
  const picked = pool[Math.floor(rng() * pool.length)];
  usedTemplateIds.add(picked.id);
  return compileBlueprint(picked, rng, true);
}

export function pickTreasureTemplate(rng: () => number = Math.random): RoomTemplate {
  const picked = TREASURE_BLUEPRINTS[Math.floor(rng() * TREASURE_BLUEPRINTS.length)];
  return compileBlueprint(picked, rng, true);
}

export function pickShopTemplate(rng: () => number = Math.random): RoomTemplate {
  const picked = SHOP_BLUEPRINTS[Math.floor(rng() * SHOP_BLUEPRINTS.length)];
  return compileBlueprint(picked, rng, false);
}

export function pickBossTemplate(floorNumber: number, rng: () => number = Math.random): RoomTemplate {
  const eligible = BOSS_BLUEPRINTS.filter((t) => t.minFloor <= floorNumber);
  const picked = eligible[Math.floor(rng() * eligible.length)];
  return compileBlueprint(picked, rng, false);
}

/* ==================== AUTHENTIC BINDING OF ISAAC MULTI-SIZE & L-SHAPED ROOMS ==================== */

export type RoomShape =
  | '1x1'
  | 'narrow_h'
  | 'narrow_v'
  | '2x1'
  | '1x2'
  | '2x2'
  | 'L_tl'
  | 'L_tr'
  | 'L_bl'
  | 'L_br';

export const CELL_FLOOR_W = 744; // 852 - 108
export const CELL_FLOOR_H = 344; // 442 - 98
export const WALL_PAD_X = 108;
export const WALL_PAD_Y = 98;

export interface RoomGeometry {
  shape: RoomShape;
  cellCols: 1 | 2;
  cellRows: 1 | 2;
  worldW: number;
  worldH: number;
  floorLeft: number;
  floorRight: number;
  floorTop: number;
  floorBottom: number;
  occupiedOffsets: [number, number][];
  cutoutRect: { x: number; y: number; w: number; h: number } | null;
  safeCenterX: number;
  safeCenterY: number;
}

export function getRoomGeometry(shape: RoomShape): RoomGeometry {
  if (shape === 'narrow_h') {
    return {
      shape,
      cellCols: 1,
      cellRows: 1,
      worldW: 960,
      worldH: 540,
      floorLeft: 108,
      floorRight: 852,
      floorTop: 194,
      floorBottom: 346,
      occupiedOffsets: [[0, 0]],
      cutoutRect: null,
      safeCenterX: 480,
      safeCenterY: 270,
    };
  }
  if (shape === 'narrow_v') {
    return {
      shape,
      cellCols: 1,
      cellRows: 1,
      worldW: 960,
      worldH: 540,
      floorLeft: 332,
      floorRight: 628,
      floorTop: 98,
      floorBottom: 442,
      occupiedOffsets: [[0, 0]],
      cutoutRect: null,
      safeCenterX: 480,
      safeCenterY: 270,
    };
  }
  if (shape === '2x1') {
    return {
      shape,
      cellCols: 2,
      cellRows: 1,
      worldW: WALL_PAD_X * 2 + CELL_FLOOR_W * 2,
      worldH: 540,
      floorLeft: WALL_PAD_X,
      floorRight: WALL_PAD_X + CELL_FLOOR_W * 2,
      floorTop: WALL_PAD_Y,
      floorBottom: WALL_PAD_Y + CELL_FLOOR_H,
      occupiedOffsets: [
        [0, 0],
        [1, 0],
      ],
      cutoutRect: null,
      safeCenterX: WALL_PAD_X + CELL_FLOOR_W,
      safeCenterY: 270,
    };
  }
  if (shape === '1x2') {
    return {
      shape,
      cellCols: 1,
      cellRows: 2,
      worldW: 960,
      worldH: WALL_PAD_Y * 2 + CELL_FLOOR_H * 2,
      floorLeft: WALL_PAD_X,
      floorRight: WALL_PAD_X + CELL_FLOOR_W,
      floorTop: WALL_PAD_Y,
      floorBottom: WALL_PAD_Y + CELL_FLOOR_H * 2,
      occupiedOffsets: [
        [0, 0],
        [0, 1],
      ],
      cutoutRect: null,
      safeCenterX: 480,
      safeCenterY: WALL_PAD_Y + CELL_FLOOR_H,
    };
  }
  if (shape === '2x2') {
    return {
      shape,
      cellCols: 2,
      cellRows: 2,
      worldW: WALL_PAD_X * 2 + CELL_FLOOR_W * 2,
      worldH: WALL_PAD_Y * 2 + CELL_FLOOR_H * 2,
      floorLeft: WALL_PAD_X,
      floorRight: WALL_PAD_X + CELL_FLOOR_W * 2,
      floorTop: WALL_PAD_Y,
      floorBottom: WALL_PAD_Y + CELL_FLOOR_H * 2,
      occupiedOffsets: [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      cutoutRect: null,
      safeCenterX: WALL_PAD_X + CELL_FLOOR_W,
      safeCenterY: WALL_PAD_Y + CELL_FLOOR_H,
    };
  }
  if (shape === 'L_tl' || shape === 'L_tr' || shape === 'L_bl' || shape === 'L_br') {
    const missCol = shape === 'L_tr' || shape === 'L_br' ? 1 : 0;
    const missRow = shape === 'L_bl' || shape === 'L_br' ? 1 : 0;
    const all: [number, number][] = [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ];
    const occupiedOffsets = all.filter(([c, r]) => !(c === missCol && r === missRow));
    // Pick the elbow cell (opposite corner from missing quadrant) as guaranteed open center
    const elbowCol = 1 - missCol;
    const elbowRow = 1 - missRow;
    return {
      shape,
      cellCols: 2,
      cellRows: 2,
      worldW: WALL_PAD_X * 2 + CELL_FLOOR_W * 2,
      worldH: WALL_PAD_Y * 2 + CELL_FLOOR_H * 2,
      floorLeft: WALL_PAD_X,
      floorRight: WALL_PAD_X + CELL_FLOOR_W * 2,
      floorTop: WALL_PAD_Y,
      floorBottom: WALL_PAD_Y + CELL_FLOOR_H * 2,
      occupiedOffsets,
      cutoutRect: {
        x: WALL_PAD_X + missCol * CELL_FLOOR_W,
        y: WALL_PAD_Y + missRow * CELL_FLOOR_H,
        w: CELL_FLOOR_W,
        h: CELL_FLOOR_H,
      },
      safeCenterX: WALL_PAD_X + elbowCol * CELL_FLOOR_W + CELL_FLOOR_W / 2,
      safeCenterY: WALL_PAD_Y + elbowRow * CELL_FLOOR_H + CELL_FLOOR_H / 2,
    };
  }

  return {
    shape: '1x1',
    cellCols: 1,
    cellRows: 1,
    worldW: 960,
    worldH: 540,
    floorLeft: 108,
    floorRight: 852,
    floorTop: 98,
    floorBottom: 442,
    occupiedOffsets: [[0, 0]],
    cutoutRect: null,
    safeCenterX: 480,
    safeCenterY: 270,
  };
}

interface FlexBlueprint {
  id: string;
  label: string;
  minFloor: number;
  allowFlipH?: boolean;
  allowFlipV?: boolean;
  grid: string[];
}

function shapedTileRect(col: number, row: number, shape: RoomShape): { x: number; y: number; w: number; h: number } {
  if (shape === 'narrow_h') {
    // 13 cols x 3 rows vertically centered on rows 2..4
    return {
      x: GRID_ORIGIN_X + col * TILE_W,
      y: GRID_ORIGIN_Y + (row + 2) * TILE_H,
      w: TILE_W,
      h: TILE_H,
    };
  }
  if (shape === 'narrow_v') {
    // 5 cols x 7 rows horizontally centered on cols 4..8
    return {
      x: GRID_ORIGIN_X + (col + 4) * TILE_W,
      y: GRID_ORIGIN_Y + row * TILE_H,
      w: TILE_W,
      h: TILE_H,
    };
  }
  const subCol = col >= 13 ? 1 : 0;
  const subRow = row >= 7 ? 1 : 0;
  const localCol = col - subCol * 13;
  const localRow = row - subRow * 7;
  return {
    x: GRID_ORIGIN_X + subCol * CELL_FLOOR_W + localCol * TILE_W,
    y: GRID_ORIGIN_Y + subRow * CELL_FLOOR_H + localRow * TILE_H,
    w: TILE_W,
    h: TILE_H,
  };
}

function compileFlexBlueprint(
  bp: FlexBlueprint,
  shape: RoomShape,
  rng: () => number,
  forceFlipH?: boolean,
  forceFlipV?: boolean
): RoomTemplate {
  const rows = bp.grid.length;
  const cols = bp.grid[0]?.length ?? 13;
  const flipH = forceFlipH !== undefined ? forceFlipH : bp.allowFlipH !== false && rng() < 0.5;
  const flipV = forceFlipV !== undefined ? forceFlipV : bp.allowFlipV !== false && rng() < 0.5;
  const geom = getRoomGeometry(shape);

  const solids: SolidBlock[] = [];
  const pits: ChasmPit[] = [];
  const spikes: SpikeTrap[] = [];
  const pools: HazardPool[] = [];
  const buttons: RoomButton[] = [];
  const turrets: RoomTurret[] = [];
  const webs: RoomWeb[] = [];
  const props: { x: number; y: number; kind: DestructibleProp['kind'] }[] = [];
  const loot: RoomLootSpot[] = [];
  const spawns: [number, number][] = [];

  for (let r = 0; r < rows; r++) {
    const srcRow = flipV ? rows - 1 - r : r;
    const line = bp.grid[srcRow] ?? '';
    for (let c = 0; c < cols; c++) {
      const srcCol = flipH ? cols - 1 - c : c;
      const rawCh = line[srcCol] ?? '.';
      const ch = mirrorDir(rawCh, flipH, flipV);
      if (ch === '.' || ch === ' ') continue;

      const rect = shapedTileRect(c, r, shape);
      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;

      // Skip anything falling inside an L-room solid masonry cutout quadrant
      if (
        geom.cutoutRect &&
        cx >= geom.cutoutRect.x &&
        cx <= geom.cutoutRect.x + geom.cutoutRect.w &&
        cy >= geom.cutoutRect.y &&
        cy <= geom.cutoutRect.y + geom.cutoutRect.h
      ) {
        continue;
      }

      // Keep ALL perimeter & inner-L doorway entry tiles guaranteed clear!
      let isDoorEntry = false;
      if (shape === 'narrow_h') {
        isDoorEntry = (c === 6 && (r === 0 || r === 2)) || (r === 1 && (c === 0 || c === 12));
      } else if (shape === 'narrow_v') {
        isDoorEntry = (c === 2 && (r === 0 || r === 6)) || (r === 3 && (c === 0 || c === 4));
      } else {
        const doorCol = c === 6 || c === 19;
        const doorRow = r === 3 || r === 10;
        isDoorEntry =
          (doorCol && (r === 0 || r === rows - 1 || r === 6 || r === 7)) ||
          (doorRow && (c === 0 || c === cols - 1 || c === 12 || c === 13));
      }
      if (isDoorEntry && 'RXMKPSsFBV^v<>'.includes(ch)) continue;

      switch (ch) {
        case 'R':
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: rect.w - 8, h: rect.h - 6, kind: 'rock', col: c, row: r, destructible: true });
          break;
        case 'X':
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: rect.w - 8, h: rect.h - 6, kind: 'tinted_rock', col: c, row: r, destructible: true });
          break;
        case 'M':
          solids.push({ x: rect.x + 3, y: rect.y + 2, w: rect.w - 6, h: rect.h - 4, kind: 'metal', col: c, row: r, destructible: false });
          break;
        case 'K':
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: rect.w - 8, h: rect.h - 6, kind: 'spike_rock', col: c, row: r, destructible: true });
          break;
        case 'P':
          pits.push({ x: rect.x, y: rect.y, w: rect.w, h: rect.h, col: c, row: r, bridged: false });
          break;
        case 'S':
          spikes.push({ x: rect.x + 4, y: rect.y + 4, w: rect.w - 8, h: rect.h - 8, phaseOffset: 0, staticSpike: true });
          break;
        case 's':
          spikes.push({ x: rect.x + 4, y: rect.y + 4, w: rect.w - 8, h: rect.h - 8, phaseOffset: ((c + r) % 2) * 1.6, staticSpike: false });
          break;
        case 'O':
          buttons.push({ x: cx, y: cy, radius: 15, pressed: false });
          break;
        case 'F':
          props.push({ x: cx, y: cy, kind: 'fire_normal' });
          break;
        case 'f':
          props.push({ x: cx, y: cy, kind: 'fire_red' });
          break;
        case 'B':
          props.push({ x: cx, y: cy, kind: 'fire_blue' });
          break;
        case 'V':
          props.push({ x: cx, y: cy, kind: 'fire_purple' });
          break;
        case 'T':
          props.push({ x: cx, y: cy, kind: 'keg' });
          break;
        case 'U':
          props.push({ x: cx, y: cy, kind: 'urn' });
          break;
        case 'W':
          webs.push({ x: cx, y: cy, radius: 24, intact: true });
          break;
        case '~':
          pools.push({ x: cx, y: cy, rx: 34, ry: 28 });
          break;
        case '^':
        case 'v':
        case '<':
        case '>': {
          const dir = ch === '^' ? 'N' : ch === 'v' ? 'S' : ch === '<' ? 'W' : 'E';
          turrets.push({ x: rect.x + 4, y: rect.y + 3, w: rect.w - 8, h: rect.h - 6, dir, timer: 1.1 + ((c + r) % 3) * 0.45 });
          solids.push({ x: rect.x + 4, y: rect.y + 3, w: rect.w - 8, h: rect.h - 6, kind: 'metal', col: c, row: r, destructible: false });
          break;
        }
        case 'E':
          spawns.push([cx, cy]);
          break;
        case 'c':
          loot.push({ x: cx, y: cy, kind: 'coin' });
          break;
        case 'h':
          loot.push({ x: cx, y: cy, kind: 'heart' });
          break;
        case 'H':
          loot.push({ x: cx, y: cy, kind: 'soul_heart' });
          break;
        case 'b':
          loot.push({ x: cx, y: cy, kind: 'bomb' });
          break;
        case 'C':
          loot.push({ x: cx, y: cy, kind: 'chest' });
          break;
      }
    }
  }

  // 28% chance to hide a Tinted Rock inside rock-bearing shaped rooms
  const plainRocks = solids.filter((s) => s.kind === 'rock');
  if (plainRocks.length >= 2 && !solids.some((s) => s.kind === 'tinted_rock') && rng() < 0.28) {
    plainRocks[Math.floor(rng() * plainRocks.length)].kind = 'tinted_rock';
  }

  if (spawns.length < 3) {
    spawns.push([geom.safeCenterX - 90, geom.safeCenterY], [geom.safeCenterX + 90, geom.safeCenterY], [geom.safeCenterX, geom.safeCenterY]);
  }

  return {
    id: bp.id,
    label: bp.label,
    minFloor: bp.minFloor,
    solids,
    pits,
    spikes,
    pools,
    buttons,
    turrets,
    webs,
    props,
    loot,
    spawns,
  };
}

// ==================== NARROW HORIZONTAL CORRIDORS (13x3 — Isaac Thin Room!) ====================
const NARROW_H_BLUEPRINTS: FlexBlueprint[] = [
  {
    id: 'nh_rock_choke',
    label: 'NARROW CORRIDOR',
    minFloor: 1,
    grid: [
      '..R..E.E..R..',
      '..R.T...T.R..',
      '..R..E.E..R..',
    ],
  },
  {
    id: 'nh_fire_gauntlet',
    label: 'TORCH HALLWAY',
    minFloor: 1,
    grid: [
      '.F..R.E.R..F.',
      '...E.....E...',
      '.F..R.c.R..F.',
    ],
  },
  {
    id: 'nh_pit_catwalk',
    label: 'THIN BRIDGE',
    minFloor: 1,
    grid: [
      '.PP..E.E..PP.',
      '....U...U....',
      '.PP..E.E..PP.',
    ],
  },
  {
    id: 'nh_spike_sprint',
    label: 'SPIKE HALLWAY',
    minFloor: 1,
    grid: [
      '.O.s.E.E.s.R.',
      '.....R.R.....',
      '.R.s.E.E.s.O.',
    ],
  },
  {
    id: 'nh_iron_slalom',
    label: 'IRON CORRIDOR',
    minFloor: 2,
    grid: [
      '..M..E.E..M..',
      '....W.c.W....',
      '..M..E.E..M..',
    ],
  },
  {
    id: 'nh_turret_lane',
    label: 'CROSSFIRE HALL',
    minFloor: 2,
    grid: [
      '.v..E...E..v.',
      '....R.T.R....',
      '.^..E...E..^.',
    ],
  },
];

// ==================== NARROW VERTICAL HALLS (5x7 — Isaac Thin Vertical Room!) ====================
const NARROW_V_BLUEPRINTS: FlexBlueprint[] = [
  {
    id: 'nv_pillar_shaft',
    label: 'NARROW SHAFT',
    minFloor: 1,
    grid: [
      'R...R',
      '.E.E.',
      'R.T.R',
      '.....',
      'R.c.R',
      '.E.E.',
      'R...R',
    ],
  },
  {
    id: 'nv_fire_gallery',
    label: 'BRAZIER PASSAGE',
    minFloor: 1,
    grid: [
      'F...F',
      '.E.E.',
      'U...U',
      '..R..',
      'U...U',
      '.E.E.',
      'F...F',
    ],
  },
  {
    id: 'nv_chasm_span',
    label: 'ABYSSAL WALKWAY',
    minFloor: 1,
    grid: [
      'P...P',
      'PE.EP',
      '.....',
      '..T..',
      '.....',
      'PE.EP',
      'P...P',
    ],
  },
  {
    id: 'nv_spike_run',
    label: 'THORN CORRIDOR',
    minFloor: 1,
    grid: [
      'O...R',
      '.sEs.',
      '.....',
      '.R.R.',
      '.....',
      '.sEs.',
      'R...O',
    ],
  },
  {
    id: 'nv_web_crypt',
    label: 'COBWEB TUNNEL',
    minFloor: 1,
    grid: [
      'W...W',
      '.E.E.',
      '.R.R.',
      '..c..',
      '.R.R.',
      '.E.E.',
      'W...W',
    ],
  },
  {
    id: 'nv_grimace_shaft',
    label: 'TURRET PASSAGE',
    minFloor: 2,
    grid: [
      '>...<',
      '.E.E.',
      '..M..',
      '.....',
      '..M..',
      '.E.E.',
      '>...<',
    ],
  },
];

// ==================== LONG HORIZONTAL HALLS (2x1: 26x7 — Double-Wide Isaac Room!) ====================
const WIDE_2X1_BLUEPRINTS: FlexBlueprint[] = [
  {
    id: 'w21_grand_colonnade',
    label: 'GRAND COLONNADE (2×1)',
    minFloor: 1,
    grid: [
      'F.......................F.',
      '..R..E..M...R...M..E..R...',
      '..R.....R...c...R.....R...',
      '....E.....T...T.....E.....',
      '..R.....R...h...R.....R...',
      '..R..E..M...R...M..E..R...',
      'F.......................F.',
    ],
  },
  {
    id: 'w21_twin_bridges',
    label: 'TWIN BRIDGES (2×1)',
    minFloor: 1,
    grid: [
      '..PP........RR........PP..',
      '..PP..E..R..RR..R..E..PP..',
      '..PP.....R......R.....PP..',
      '......E....U..U....E......',
      '..PP.....R......R.....PP..',
      '..PP..E..R..RR..R..E..PP..',
      '..PP........RR........PP..',
    ],
  },
  {
    id: 'w21_furnace_hall',
    label: 'FURNACE GALLERY (2×1)',
    minFloor: 1,
    grid: [
      'R...F.......F........F...R',
      '..E...RR..E...E..RR....E..',
      '......R....T.T....R.......',
      '....U...............U.....',
      '......R....c.b....R.......',
      '..E...RR..E...E..RR....E..',
      'R...F.......F........F...R',
    ],
  },
  {
    id: 'w21_spike_foundry',
    label: 'SPIKE HALL (2×1)',
    minFloor: 1,
    grid: [
      'O..........R..R..........O',
      '..E..ss...E....E...ss..E..',
      '....R..R..........R..R....',
      '........M...C....M........',
      '....R..R..........R..R....',
      '..E..ss...E....E...ss..E..',
      'R..........R..R..........R',
    ],
  },
  {
    id: 'w21_spider_catacomb',
    label: 'SPIDER GALLERY (2×1)',
    minFloor: 1,
    grid: [
      'W..R..................R..W',
      '..W..E..U..R..R..U..E..W..',
      '....R......W..W......R....',
      '......E..T......T..E......',
      '....R......W..W......R....',
      '..W..E..U..R..R..U..E..W..',
      'W..R..................R..W',
    ],
  },
  {
    id: 'w21_grimace_gallery',
    label: 'GRIMACE GALLERY (2×1)',
    minFloor: 2,
    grid: [
      '....v...............v.....',
      '..E...M..E.....E..M...E...',
      '......R....R.R....R.......',
      '.........T..H..T..........',
      '......R....R.R....R.......',
      '..E...M..E.....E..M...E...',
      '....^...............^.....',
    ],
  },
];

// ==================== TALL VERTICAL NAVES (1x2: 13x14 — Double-Tall Isaac Room!) ====================
const TALL_1X2_BLUEPRINTS: FlexBlueprint[] = [
  {
    id: 't12_cathedral_nave',
    label: 'GRAND NAVE (1×2)',
    minFloor: 1,
    grid: [
      'F...........F',
      '..M..E.E..M..',
      '..R.......R..',
      '.....U.U.....',
      '..R..E.E..R..',
      '..M.......M..',
      '....R...R....',
      '....R...R....',
      '..M.......M..',
      '..R..E.E..R..',
      '.....T.T.....',
      '..R.......R..',
      '..M..E.E..M..',
      'F...........F',
    ],
  },
  {
    id: 't12_double_chasm',
    label: 'ABYSSAL DESCENT (1×2)',
    minFloor: 1,
    grid: [
      'PP.........PP',
      'P...E...E...P',
      '....R...R....',
      '......c......',
      '....R...R....',
      'PP..E...E..PP',
      'PP.........PP',
      'PP.........PP',
      'PP..E...E..PP',
      '....R...R....',
      '......T......',
      '....R...R....',
      'P...E...E...P',
      'PP.........PP',
    ],
  },
  {
    id: 't12_fire_sanctum',
    label: 'BRAZIER NAVE (1×2)',
    minFloor: 1,
    grid: [
      'R..F.....F..R',
      '..E.......E..',
      '....RR.RR....',
      '.....U.U.....',
      '..E..R.R..E..',
      '.............',
      '..F.......F..',
      '..F.......F..',
      '.............',
      '..E..R.R..E..',
      '.....T.T.....',
      '....RR.RR....',
      '..E.......E..',
      'R..F.....F..R',
    ],
  },
  {
    id: 't12_spike_shaft',
    label: 'SPIKE NAVE (1×2)',
    minFloor: 1,
    grid: [
      'O...........R',
      '..ss.E.E.ss..',
      '....R...R....',
      '.....E.E.....',
      '..R.......R..',
      '.....c.h.....',
      '....M...M....',
      '....M...M....',
      '.............',
      '..R.......R..',
      '.....E.E.....',
      '....R...R....',
      '..ss.E.E.ss..',
      'R...........O',
    ],
  },
  {
    id: 't12_web_chasm',
    label: 'CRYPT SHAFT (1×2)',
    minFloor: 1,
    grid: [
      'W...........W',
      '..W.E...E.W..',
      '...R.....R...',
      '.....U.U.....',
      '...R..E..R...',
      '..W.......W..',
      '.............',
      '.............',
      '..W.......W..',
      '...R..E..R...',
      '.....T.T.....',
      '...R.....R...',
      '..W.E...E.W..',
      'W...........W',
    ],
  },
  {
    id: 't12_turret_spire',
    label: 'TURRET SPIRE (1×2)',
    minFloor: 2,
    grid: [
      'R...........R',
      '.>..E...E..<.',
      '....M...M....',
      '.............',
      '..E..R.R..E..',
      '......T......',
      '.............',
      '.............',
      '......H......',
      '..E..R.R..E..',
      '.............',
      '....M...M....',
      '.>..E...E..<.',
      'R...........R',
    ],
  },
];

// ==================== GIANT SQUARE ARENAS (2x2: 26x14 — Huge 4-Cell Isaac Room!) ====================
const BIG_2X2_BLUEPRINTS: FlexBlueprint[] = [
  {
    id: 'b22_quadrant_fortress',
    label: 'FOUR-QUADRANT FORTRESS (2×2)',
    minFloor: 1,
    grid: [
      'F........................F',
      '..R...E..M......M..E...R..',
      '..R......R......R......R..',
      '.....U..............U.....',
      '..R..E...R......R...E..R..',
      '..M......M..TT..M......M..',
      '............cc............',
      '............hh............',
      '..M......M..TT..M......M..',
      '..R..E...R......R...E..R..',
      '.....U..............U.....',
      '..R......R......R......R..',
      '..R...E..M......M..E...R..',
      'F........................F',
    ],
  },
  {
    id: 'b22_grand_coliseum',
    label: 'GRAND COLISEUM (2×2)',
    minFloor: 1,
    grid: [
      'PP......................PP',
      'P...E....RR....RR....E...P',
      '.........R......R.........',
      '....U..E..........E..U....',
      '.........R..FF..R.........',
      '....R......F..F......R....',
      '....R.......CC.......R....',
      '....R.......bb.......R....',
      '....R......F..F......R....',
      '.........R..FF..R.........',
      '....U..E..........E..U....',
      '.........R......R.........',
      'P...E....RR....RR....E...P',
      'PP......................PP',
    ],
  },
  {
    id: 'b22_chasm_crossroads',
    label: 'ABYSSAL CROSSROADS (2×2)',
    minFloor: 1,
    grid: [
      '..........................',
      '..PP..E..R......R..E..PP..',
      '..PP.....R......R.....PP..',
      '....E................E....',
      '..PP.....R..PP..R.....PP..',
      '..PP..E.....PP.....E..PP..',
      '............TT............',
      '............cc............',
      '..PP..E.....PP.....E..PP..',
      '..PP.....R..PP..R.....PP..',
      '....E................E....',
      '..PP.....R......R.....PP..',
      '..PP..E..R......R..E..PP..',
      '..........................',
    ],
  },
  {
    id: 'b22_tnt_armory',
    label: 'POWDER ARMORY (2×2)',
    minFloor: 1,
    grid: [
      'R..F..................F..R',
      '..E...RR..T....T..RR...E..',
      '......R............R......',
      '....U....E......E....U....',
      '......R............R......',
      '..E...RR....MM....RR...E..',
      '............cH............',
      '............b.............',
      '..E...RR....MM....RR...E..',
      '......R............R......',
      '....U....E......E....U....',
      '......R............R......',
      '..E...RR..T....T..RR...E..',
      'R..F..................F..R',
    ],
  },
  {
    id: 'b22_crypt_plaza',
    label: 'SPIDER PLAZA (2×2)',
    minFloor: 1,
    grid: [
      'W..O..................O..W',
      '..W..E..ss......ss..E..W..',
      '....R................R....',
      '........E..R..R..E........',
      '....R......W..W......R....',
      '..W....R..........R....W..',
      '............T.............',
      '............c.............',
      '..W....R..........R....W..',
      '....R......W..W......R....',
      '........E..R..R..E........',
      '....R................R....',
      '..W..E..ss......ss..E..W..',
      'W..R..................R..W',
    ],
  },
];

// ==================== L-SHAPED ROOMS (Canonical L_tr: missing top-right quadrant, auto-flipped to L_tl/L_tr/L_bl/L_br!) ====================
const L_ROOM_BLUEPRINTS: FlexBlueprint[] = [
  {
    id: 'l_elbow_ambush',
    label: 'L-SHAPED GALLERY',
    minFloor: 1,
    grid: [
      'F...........F.............',
      '..R..E.E..R...............',
      '..R.......R...............',
      '.....T.T..................',
      '..R..E.E..R...............',
      '..M.......M...............',
      '..........................',
      '............R.............',
      '..M.......M..R...M..E..R..',
      '..R..E.E..R......R.....R..',
      '.....c.h.....T.T....U.....',
      '..R.......R......R.....R..',
      '..R..E.E..M..R...M..E..R..',
      'F........................F',
    ],
  },
  {
    id: 'l_chasm_bend',
    label: 'CHASM BEND (L-ROOM)',
    minFloor: 1,
    grid: [
      'PP.........PP.............',
      'P...E...E...P.............',
      '....R...R.................',
      '......U...................',
      '....R...R.................',
      'PP..E...E..PP.............',
      '..........................',
      '..........................',
      'PP..E...E..PP....R..E..PP.',
      '....R...R........R.....PP.',
      '......T......U......E.....',
      '....R...R........R.....PP.',
      'P...E...E...P....R..E..PP.',
      'PP......................PP',
    ],
  },
  {
    id: 'l_furnace_turn',
    label: 'BRAZIER CLOISTER (L-ROOM)',
    minFloor: 1,
    grid: [
      'R..F.....F..R.............',
      '..E.......E...............',
      '....RR.RR.................',
      '.....c.b..................',
      '..E..R.R..E...............',
      '..........................',
      '..F.......F...............',
      '..........................',
      '..F.......F......RR....E..',
      '..E..R.R..E......R........',
      '.....T.T.....U......E..U..',
      '....RR.RR........R........',
      '..E.......E......RR....E..',
      'R..F.....F.......F.......R',
    ],
  },
  {
    id: 'l_spike_elbow',
    label: 'SPIKE BEND (L-ROOM)',
    minFloor: 1,
    grid: [
      'O...........R.............',
      '..ss.E.E.ss...............',
      '....R...R.................',
      '.....E.E..................',
      '..R.......R...............',
      '.....T.c..................',
      '..........................',
      '..........................',
      '..R.......R......ss..E..R.',
      '.....E.E.........R........',
      '....R...R....M..C..M..E...',
      '..ss.E.E.ss......R........',
      '....R...R........ss..E..R.',
      'R........................O',
    ],
  },
];

export function pickShapedRoomTemplate(
  shape: RoomShape,
  floorNumber: number,
  usedTemplateIds: Set<string>,
  rng: () => number = Math.random
): RoomTemplate {
  if (shape === '1x1') {
    return pickRoomTemplate(floorNumber, usedTemplateIds, rng);
  }
  const poolSource =
    shape === 'narrow_h'
      ? NARROW_H_BLUEPRINTS
      : shape === 'narrow_v'
      ? NARROW_V_BLUEPRINTS
      : shape === '2x1'
      ? WIDE_2X1_BLUEPRINTS
      : shape === '1x2'
      ? TALL_1X2_BLUEPRINTS
      : shape === '2x2'
      ? BIG_2X2_BLUEPRINTS
      : L_ROOM_BLUEPRINTS;

  const eligible = poolSource.filter((t) => t.minFloor <= floorNumber);
  const fresh = eligible.filter((t) => !usedTemplateIds.has(t.id));
  const pool = fresh.length > 0 ? fresh : eligible.length > 0 ? eligible : poolSource;
  const picked = pool[Math.floor(rng() * pool.length)];
  usedTemplateIds.add(picked.id);

  // For L-rooms, orient canonical L_tr blueprint to exact target corner!
  if (shape === 'L_tl') return compileFlexBlueprint(picked, shape, rng, true, false);
  if (shape === 'L_tr') return compileFlexBlueprint(picked, shape, rng, false, false);
  if (shape === 'L_bl') return compileFlexBlueprint(picked, shape, rng, true, true);
  if (shape === 'L_br') return compileFlexBlueprint(picked, shape, rng, false, true);

  return compileFlexBlueprint(picked, shape, rng);
}
