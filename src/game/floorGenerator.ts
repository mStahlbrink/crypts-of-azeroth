import { CONSUMABLES, WEAPON_ENCHANTS, WORLD_BUFFS } from '../data/consumables';
import { DUNGEON_FLOORS, RARE_SPAWN_POOL } from '../data/floors';
import { ACTIVE_RELIC_ITEMS, RELIC_ITEMS } from '../data/items';
import { getSpecsForClass } from '../data/specs';
import { ACTIVE_TRINKETS } from '../data/trinkets';
import { saveStore } from '../state/saveStore';
import type {
  ActiveTrinketDef,
  ArtifactId,
  BossPattern,
  ClassId,
  ClassSpecDef,
  ConsumableDef,
  DungeonFloorDef,
  EnchantDef,
  EnemyAbilityBehavior,
  EnemySpriteKind,
  FloorEnemyTemplate,
  FloorEventId,
  RaidCurseId,
  RelicItemDef,
  RunConfig,
  WorldBuffDef,
} from '../types/game';
import { gameRng } from '../utils/rng';
import {
  computeIsaacShopPrice,
  getIsaacShopLevel,
  ISAAC_SHOP_PRICES,
  pickWeightedIsaacItem,
  rollIsaacCoin,
  type CoinSubKind,
} from './isaacDropTables';
import {
  CELL_FLOOR_H,
  CELL_FLOOR_W,
  getRoomGeometry,
  pickBossTemplate,
  pickShapedRoomTemplate,
  pickShopTemplate,
  pickTreasureTemplate,
  type ChasmPit,
  type DestructibleProp,
  type HazardPool,
  type RoomButton,
  type RoomShape,
  type RoomTemplate,
  type RoomTurret,
  type RoomWeb,
  type SolidBlock,
  type SpikeTrap,
} from './roomTemplates';

export const STAGE_W = 960;
export const STAGE_H = 540;
export const GRID_SIZE = 8;
export const START_GX = 3;
export const START_GY = 3;

export type RoomKind =
  | 'start'
  | 'combat'
  | 'treasure'
  | 'shop'
  | 'boss'
  | 'secret'
  | 'super_secret'
  | 'cursed'
  | 'sacrifice'
  | 'challenge'
  | 'boss_challenge'
  | 'arcade'
  | 'library'
  | 'vault'
  | 'bedroom'
  | 'dice'
  | 'miniboss'
  | 'event'
  | 'observatory';
export type Dir = 'N' | 'S' | 'E' | 'W';
export type SinKind = 'wrath' | 'greed' | 'sloth' | 'pride' | 'envy' | 'gluttony' | 'lust';

export interface RoomDoor {
  dir: Dir;
  subCol: number;
  subRow: number;
  x: number;
  y: number;
  w: number;
  h: number;
  entryX: number;
  entryY: number;
  targetGx: number;
  targetGy: number;
  isSecret?: boolean;
}

export interface RoomPickup {
  id: number;
  x: number;
  y: number;
  kind:
    | 'heart'
    | 'soul_heart'
    | 'gold'
    | 'bomb'
    | 'reroll'
    | 'battery'
    | 'sack'
    | 'relic'
    | 'trinket'
    | 'consumable'
    | 'shop_heart'
    | 'shop_shield'
    | 'shop_bombs'
    | 'shop_battery'
    | 'shop_sack'
    | 'shop_trinket'
    | 'shop_consumable'
    | 'shop_relic'
    | 'shop_craft'
    | 'deal_old_god'
    | 'deal_cathedral'
    | 'enchant_anvil'
    | 'world_buff_shrine'
    | 'darkmoon_wheel'
    | 'reforge_altar'
    | 'rescue_cage'
    | 'gather_node'
    | 'locked_chest'
    | 'arcane_tome'
    | 'switch_plate'
    | 'artifact_part'
    | 'training_spec'
    | 'sayge_fortune'
    | 'blood_altar'
    | 'boss_rush_relic'
    | 'slot_machine'
    | 'shell_beggar'
    | 'bedroom_bed'
    | 'dice_floor'
    | 'red_chest'
    | 'gold_chest'
    | 'challenge_reward';
  value?: number;
  cost?: number;
  onSale?: boolean;
  coinKind?: CoinSubKind;
  isDarkHeart?: boolean;
  heartCost?: number;
  usesLeft?: number;
  relic?: RelicItemDef;
  trinket?: ActiveTrinketDef;
  consumable?: ConsumableDef;
  enchant?: EnchantDef;
  worldBuff?: WorldBuffDef;
  artifactId?: ArtifactId;
  partIndex?: 1 | 2;
  specDef?: ClassSpecDef;
  nodeKind?: 'ore' | 'herb' | 'crystal';
  allyName?: string;
  bobPhase: number;
}

export interface RoomEnemy {
  id: number;
  name: string;
  sprite: EnemySpriteKind;
  behavior: EnemyAbilityBehavior | 'boss';
  isBoss: boolean;
  isElite: boolean;
  isRare?: boolean;
  rareSubtitle?: string;
  isDummy?: boolean;
  isParryTurret?: boolean;
  bossPatternOverride?: BossPattern;
  flying: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  boltColor: string;
  hitFlash: number;
  chillTimer: number;
  burnTimer: number;
  sheepTimer: number;
  stunTimer: number;
  ghostPhaseTimer: number;
  burrowTimer: number;
  stoneTimer: number;
  spinTimer: number;
  dashBurstLeft: number;
  laserAngle: number;
  laserWarnTimer: number;
  laserFlashTimer: number;
  abilityTimer: number;
  secondaryTimer: number;
  telegraphTimer: number;
  telegraphX: number;
  telegraphY: number;
  lungeVx: number;
  lungeVy: number;
  lungeTimer: number;
  healTargetId: number | null;
  bossPhase: number;
  // Bespoke per-boss mechanic state (Isaac × WoW Classic/Forever!)
  bossState?: string;
  bossStateTimer?: number;
  bossCycle?: number;
  bossInvulnTimer?: number;
  bossExposedTimer?: number;
  bossRecentDmg?: number;
  sunderTimer?: number;
  bossLeapTimer?: number;
  bossLeapDuration?: number;
  bossLeapStartX?: number;
  bossLeapStartY?: number;
  bossLeapTargetX?: number;
  bossLeapTargetY?: number;
  bossBouncesLeft?: number;
  bossSubmergeDone?: boolean;
  isClone?: boolean;
  isMograine?: boolean;
  isCharger?: boolean;
  sinKind?: SinKind;
  isSacrificeAngel?: 'uriel' | 'gabriel';
}

export interface FloorRoom {
  roomId: number;
  gx: number;
  gy: number;
  shape: RoomShape;
  cellCols: 1 | 2;
  cellRows: 1 | 2;
  worldW: number;
  worldH: number;
  floorLeft: number;
  floorRight: number;
  floorTop: number;
  floorBottom: number;
  safeCenterX: number;
  safeCenterY: number;
  occupiedCells: { gx: number; gy: number }[];
  cutoutRect: { x: number; y: number; w: number; h: number } | null;
  kind: RoomKind;
  name: string;
  templateLabel: string;
  visited: boolean;
  known: boolean;
  cleared: boolean;
  isAmbush: boolean;
  waveNumber: number;
  bossIntroShown?: boolean;
  doors: Record<Dir, boolean>;
  secretWalls: Record<Dir, boolean>; // Cracked wall hiding Secret Room until bombed!
  doorList: RoomDoor[];
  solids: SolidBlock[];
  pits: ChasmPit[];
  spikes: SpikeTrap[];
  pools: HazardPool[];
  buttons: RoomButton[];
  turrets: RoomTurret[];
  webs: RoomWeb[];
  props: DestructibleProp[];
  enemies: RoomEnemy[];
  wave2Enemies: RoomEnemy[];
  pickups: RoomPickup[];
  portalOpen?: boolean;
  naxxPortalOpen?: boolean;
  altPortalOpen?: boolean;
  loopPortalOpen?: boolean;
  bossRushPortalOpen?: boolean;
  darkmoonPortalOpen?: boolean;
  isLeeroyAmbush?: boolean;
  isBossRushArena?: boolean;
  isDarkmoonPocket?: boolean;
  bossRushWave?: number;
  spikesDisabled?: boolean;
  eventKind?: 'darkmoon' | 'enchant' | 'reforge' | 'rescue';
  // Authentic Binding of Isaac Special Room state!
  diceNumber?: 1 | 2 | 3 | 4 | 5 | 6;
  diceUsed?: boolean;
  bedroomClean?: boolean;
  bedroomBoarded?: boolean;
  bedroomRugBombed?: boolean;
  arcadeLocked?: boolean;
  sacrificeCount?: number;
  challengeStarted?: boolean;
  challengeWave?: number;
  challengeTotalWaves?: number;
  superSecretTheme?: 'hearts' | 'dark' | 'vault' | 'alchemy';
  sinKind?: SinKind;
}

let genId = 100;
export function nextGenId(): number {
  return ++genId;
}

function createEmptyRoom(gx: number, gy: number, kind: RoomKind, name: string, shape: RoomShape = '1x1'): FloorRoom {
  const geom = getRoomGeometry(shape);
  return {
    roomId: nextGenId(),
    gx,
    gy,
    shape,
    cellCols: geom.cellCols,
    cellRows: geom.cellRows,
    worldW: geom.worldW,
    worldH: geom.worldH,
    floorLeft: geom.floorLeft,
    floorRight: geom.floorRight,
    floorTop: geom.floorTop,
    floorBottom: geom.floorBottom,
    safeCenterX: geom.safeCenterX,
    safeCenterY: geom.safeCenterY,
    occupiedCells: geom.occupiedOffsets.map(([dc, dr]) => ({ gx: gx + dc, gy: gy + dr })),
    cutoutRect: geom.cutoutRect ? { ...geom.cutoutRect } : null,
    kind,
    name,
    templateLabel: '',
    visited: kind === 'start',
    known: kind === 'start',
    cleared:
      kind === 'start' ||
      kind === 'treasure' ||
      kind === 'shop' ||
      kind === 'event' ||
      kind === 'secret' ||
      kind === 'super_secret' ||
      kind === 'cursed' ||
      kind === 'sacrifice' ||
      kind === 'challenge' ||
      kind === 'boss_challenge' ||
      kind === 'arcade' ||
      kind === 'library' ||
      kind === 'vault' ||
      kind === 'bedroom' ||
      kind === 'dice' ||
      kind === 'observatory',
    isAmbush: false,
    waveNumber: 1,
    doors: { N: false, S: false, E: false, W: false },
    secretWalls: { N: false, S: false, E: false, W: false },
    doorList: [],
    solids: [],
    pits: [],
    spikes: [],
    pools: [],
    buttons: [],
    turrets: [],
    webs: [],
    props: [],
    enemies: [],
    wave2Enemies: [],
    pickups: [],
  };
}

function applyRoomShape(room: FloorRoom, anchorGx: number, anchorGy: number, shape: RoomShape): void {
  const geom = getRoomGeometry(shape);
  room.gx = anchorGx;
  room.gy = anchorGy;
  room.shape = shape;
  room.cellCols = geom.cellCols;
  room.cellRows = geom.cellRows;
  room.worldW = geom.worldW;
  room.worldH = geom.worldH;
  room.floorLeft = geom.floorLeft;
  room.floorRight = geom.floorRight;
  room.floorTop = geom.floorTop;
  room.floorBottom = geom.floorBottom;
  room.safeCenterX = geom.safeCenterX;
  room.safeCenterY = geom.safeCenterY;
  room.occupiedCells = geom.occupiedOffsets.map(([dc, dr]) => ({ gx: anchorGx + dc, gy: anchorGy + dr }));
  room.cutoutRect = geom.cutoutRect ? { ...geom.cutoutRect } : null;
}

export function rebuildFloorDoorLists(rooms: Map<string, FloorRoom>): void {
  const uniqueRooms = new Set<FloorRoom>(rooms.values());
  const cardinals: [number, number, Dir][] = [
    [0, -1, 'N'],
    [0, 1, 'S'],
    [1, 0, 'E'],
    [-1, 0, 'W'],
  ];

  for (const room of uniqueRooms) {
    room.doorList = [];
    room.doors = { N: false, S: false, E: false, W: false };

    for (const cell of room.occupiedCells) {
      const dc = cell.gx - room.gx;
      const dr = cell.gy - room.gy;
      const cellCenterX = 108 + dc * CELL_FLOOR_W + CELL_FLOOR_W / 2;
      const cellCenterY = 98 + dr * CELL_FLOOR_H + CELL_FLOOR_H / 2;
      const cellLeft = room.shape === 'narrow_v' ? room.floorLeft : 108 + dc * CELL_FLOOR_W;
      const cellRight = room.shape === 'narrow_v' ? room.floorRight : 108 + (dc + 1) * CELL_FLOOR_W;
      const cellTop = room.shape === 'narrow_h' ? room.floorTop : 98 + dr * CELL_FLOOR_H;
      const cellBottom = room.shape === 'narrow_h' ? room.floorBottom : 98 + (dr + 1) * CELL_FLOOR_H;

      for (const [dx, dy, dir] of cardinals) {
        const tx = cell.gx + dx;
        const ty = cell.gy + dy;
        const neighbor = rooms.get(keyOf(tx, ty));
        if (!neighbor || neighbor.roomId === room.roomId) continue;

        // Check whether connection is an unrevealed secret or super-secret wall
        const neighborIsHiddenSecret = neighbor.kind === 'secret' || neighbor.kind === 'super_secret';
        const roomIsHiddenSecret = room.kind === 'secret' || room.kind === 'super_secret';
        const isUnrevealedSecret =
          (neighborIsHiddenSecret && !neighbor.known && room.secretWalls[dir]) ||
          (roomIsHiddenSecret && !room.known);

        let x = 0;
        let y = 0;
        let w = 72;
        let h = 56;
        let entryX = cellCenterX;
        let entryY = cellCenterY;

        if (dir === 'N') {
          x = cellCenterX - 36;
          y = cellTop - 56;
          w = 72;
          h = 56;
          entryX = cellCenterX;
          entryY = cellTop + 34;
        } else if (dir === 'S') {
          x = cellCenterX - 36;
          y = cellBottom;
          w = 72;
          h = 56;
          entryX = cellCenterX;
          entryY = cellBottom - 34;
        } else if (dir === 'W') {
          x = cellLeft - 56;
          y = cellCenterY - 36;
          w = 56;
          h = 72;
          entryX = cellLeft + 34;
          entryY = cellCenterY;
        } else {
          x = cellRight;
          y = cellCenterY - 36;
          w = 56;
          h = 72;
          entryX = cellRight - 34;
          entryY = cellCenterY;
        }

        if (isUnrevealedSecret && !roomIsHiddenSecret) {
          room.doorList.push({
            dir,
            subCol: dc,
            subRow: dr,
            x,
            y,
            w,
            h,
            entryX,
            entryY,
            targetGx: tx,
            targetGy: ty,
            isSecret: true,
          });
        } else if (!neighborIsHiddenSecret || neighbor.known || roomIsHiddenSecret) {
          room.doors[dir] = true;
          room.doorList.push({
            dir,
            subCol: dc,
            subRow: dr,
            x,
            y,
            w,
            h,
            entryX,
            entryY,
            targetGx: tx,
            targetGy: ty,
            isSecret: false,
          });
        }
      }
    }
  }
}

function keyOf(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

export interface RollPoolOptions {
  seenIds?: Set<string>;
  sacredOrb?: boolean;
  chaosPool?: boolean;
  steamSale?: boolean;
  moreOptions?: boolean;
  difficulty?: RunConfig['difficulty'];
  roomPool?: 'treasure' | 'boss' | 'shop' | 'old_god' | 'cathedral' | 'secret' | 'curse' | 'library' | 'observatory';
}

function itemInPool(r: RelicItemDef, target: string): boolean {
  const mapped = target === 'treasure' ? 'standard' : target;
  if (r.pools && r.pools.length > 0) return r.pools.includes(mapped as any);
  return r.pool === mapped;
}

export function rollRelic(
  ownedIds: Set<string>,
  _classId: ClassId,
  _specId?: string | null,
  _preferTierOrEpic = false,
  poolFilter?: 'old_god' | 'cathedral' | 'tier_set' | 'secret' | 'shop' | 'observatory' | 'boss' | 'curse' | 'library',
  opts?: RollPoolOptions
): RelicItemDef {
  const seen = opts?.seenIds;
  const sacredOrb = Boolean(opts?.sacredOrb);
  const chaos = Boolean(opts?.chaosPool);
  const effectivePool = poolFilter === 'tier_set' ? 'boss' : poolFilter ?? opts?.roomPool ?? 'treasure';
  const luckRank = saveStore.getUpgradeRank('relic_appraisal');

  const isFresh = (r: RelicItemDef) => !ownedIds.has(r.id) && !(seen && seen.has(r.id));
  const okSacred = (r: RelicItemDef) => !sacredOrb || (r.quality ?? 2) >= 2;
  const finish = (picked: RelicItemDef): RelicItemDef => {
    if (seen) seen.add(picked.id);
    return picked;
  };

  // Chaos: scramble across ALL Isaac items with authentic uniform/rare weighting!
  if (chaos) {
    let chaosAll = RELIC_ITEMS.filter((r) => isFresh(r) && okSacred(r));
    if (chaosAll.length === 0) chaosAll = RELIC_ITEMS.filter((r) => !ownedIds.has(r.id));
    if (chaosAll.length === 0) chaosAll = RELIC_ITEMS;
    return finish(pickWeightedIsaacItem(chaosAll, sacredOrb, luckRank));
  }

  let candidates: RelicItemDef[];
  if (effectivePool === 'observatory') {
    candidates = RELIC_ITEMS.filter(
      (r) =>
        isFresh(r) &&
        ((r.isaacId !== undefined && r.isaacId >= 299 && r.isaacId <= 309) ||
          (itemInPool(r, 'cathedral') && (r.quality ?? 2) >= 3) ||
          (r.quality ?? 0) === 4)
    );
    if (candidates.length === 0) {
      candidates = RELIC_ITEMS.filter((r) => !ownedIds.has(r.id) && (r.quality ?? 2) >= 3);
    }
  } else {
    candidates = RELIC_ITEMS.filter((r) => isFresh(r) && okSacred(r) && itemInPool(r, effectivePool));
    if (candidates.length === 0) {
      candidates = RELIC_ITEMS.filter((r) => !ownedIds.has(r.id) && itemInPool(r, effectivePool));
    }
    if (candidates.length === 0) {
      candidates = RELIC_ITEMS.filter((r) => isFresh(r) && okSacred(r));
    }
    if (candidates.length === 0) {
      candidates = RELIC_ITEMS.filter((r) => !ownedIds.has(r.id));
    }
    if (candidates.length === 0) {
      candidates = RELIC_ITEMS;
    }
  }

  // Authentic Binding of Isaac uniform pool roll (1.0 standard, 0.5 / 0.2 rare weights)!
  return finish(pickWeightedIsaacItem(candidates, sacredOrb, luckRank));
}

export function rollActiveRelic(excludeId?: string): RelicItemDef {
  const pool = ACTIVE_RELIC_ITEMS.filter((r) => r.id !== excludeId && (r.quality ?? 1) <= 2);
  return gameRng.pick(pool.length > 0 ? pool : ACTIVE_RELIC_ITEMS);
}

export function rollTrinket(excludeId?: string): ActiveTrinketDef {
  const pool = ACTIVE_TRINKETS.filter((t) => t.id !== excludeId);
  return gameRng.pick(pool.length > 0 ? pool : ACTIVE_TRINKETS);
}

export function rollConsumable(excludeId?: string): ConsumableDef {
  const pool = CONSUMABLES.filter((c) => c.id !== excludeId);
  return gameRng.pick(pool.length > 0 ? pool : CONSUMABLES);
}

export function getDifficultyMultipliers(config: RunConfig, loopCount = 0): {
  enemyHp: number;
  enemySpeed: number;
  bossHp: number;
  eliteBonus: number;
} {
  const loopHp = 1 + loopCount * 0.6;
  const loopSpd = (1 + loopCount * 0.08) * (config.challengeId === 'chal_chrono' ? 1.28 : 1);
  const curseElite = config.curses?.includes('curse_elite_swarms') ? 0.35 : 0;
  if (config.difficulty === 'boss_rush') {
    return { enemyHp: 1.05 * loopHp, enemySpeed: 1.04 * loopSpd, bossHp: 0.92 * loopHp, eliteBonus: 0.1 + curseElite };
  }
  if (config.difficulty === 'heroic') {
    return { enemyHp: 1.32 * loopHp, enemySpeed: 1.08 * loopSpd, bossHp: 1.32 * loopHp, eliteBonus: 0.12 + loopCount * 0.1 + curseElite };
  }
  if (config.difficulty === 'mythic') {
    const lv = Math.max(2, config.mythicLevel);
    const tyrannical = config.affixes.includes('tyrannical') ? 1.45 : 1;
    return {
      enemyHp: (1 + lv * 0.13) * loopHp,
      enemySpeed: (1 + lv * 0.02) * loopSpd,
      bossHp: (1 + lv * 0.14) * tyrannical * loopHp,
      eliteBonus: lv * 0.04 + loopCount * 0.1 + curseElite,
    };
  }
  return { enemyHp: 1 * loopHp, enemySpeed: 1 * loopSpd, bossHp: 1 * loopHp, eliteBonus: loopCount * 0.12 + curseElite };
}

export function createEnemyFromTemplate(
  tpl: FloorEnemyTemplate,
  x: number,
  y: number,
  isElite: boolean,
  hpScale = 1,
  speedScale = 1
): RoomEnemy {
  const hpMult = (isElite ? 1.72 : 1) * hpScale;
  const spdMult = (isElite ? 1.1 : 1) * speedScale;
  const baseRadius =
    tpl.sprite === 'sc_golem' || tpl.sprite === 'str_abom' || tpl.sprite === 'mc_giant' || tpl.sprite === 'dm_shredder'
      ? 18
      : tpl.sprite === 'voodoo_totem'
      ? 13
      : 15;
  return {
    id: nextGenId(),
    name: isElite ? `Elite ${tpl.name}` : tpl.name,
    sprite: tpl.sprite,
    behavior: tpl.behavior,
    isBoss: false,
    isElite,
    flying: Boolean(tpl.flying),
    x,
    y,
    vx: 0,
    vy: 0,
    facingX: 0,
    facingY: 1,
    radius: isElite ? baseRadius + 3 : baseRadius,
    hp: Math.round(tpl.hp * hpMult),
    maxHp: Math.round(tpl.hp * hpMult),
    speed: tpl.speed * spdMult,
    boltColor: tpl.boltColor,
    hitFlash: 0,
    chillTimer: 0,
    burnTimer: 0,
    sheepTimer: 0,
    stunTimer: 0,
    ghostPhaseTimer: 0,
    burrowTimer: 0,
    stoneTimer: 0,
    spinTimer: 0,
    dashBurstLeft: 0,
    laserAngle: 0,
    laserWarnTimer: 0,
    laserFlashTimer: 0,
    abilityTimer: 0.95 + gameRng.next() * 1.1,
    secondaryTimer: 2.0 + gameRng.next() * 1.4,
    telegraphTimer: 0,
    telegraphX: x,
    telegraphY: y,
    lungeVx: 0,
    lungeVy: 0,
    lungeTimer: 0,
    healTargetId: null,
    bossPhase: 1,
  };
}

export function generateProceduralFloor(
  floor: DungeonFloorDef,
  ownedRelicIds: Set<string>,
  runConfig: RunConfig,
  specId?: string | null,
  loopCount = 0,
  poolOpts?: RollPoolOptions & { observatoryChance?: number }
): { rooms: Map<string, FloorRoom>; floorEvent: FloorEventId; spawnedObservatory: boolean } {
  // Boss Rush mode OR 2-room Endgame Raid Lair (Onyxia / C'Thun): Antechamber Prep -> Superboss Arena!
  if (runConfig.difficulty === 'boss_rush' || floor.roomCount <= 2) {
    return {
      rooms: generateBossRushFloor(floor, ownedRelicIds, runConfig, specId, loopCount, poolOpts),
      floorEvent: 'none',
      spawnedObservatory: false,
    };
  }

  const mult = getDifficultyMultipliers(runConfig, loopCount);
  const floorEvent: FloorEventId =
    floor.floorNumber >= 2 && gameRng.next() < 0.55
      ? gameRng.pick(['treasure_goblin', 'fog_curse', 'blood_moon', 'naaru_blessing'])
      : 'none';

  if (floorEvent === 'blood_moon') {
    mult.enemySpeed *= 1.1;
    mult.enemyHp *= 1.1;
  }

  const coords: { gx: number; gy: number }[] = [{ gx: START_GX, gy: START_GY }];
  const occupied = new Set<string>([keyOf(START_GX, START_GY)]);
  const dirs: [number, number, Dir, Dir][] = [
    [0, -1, 'N', 'S'],
    [0, 1, 'S', 'N'],
    [1, 0, 'E', 'W'],
    [-1, 0, 'W', 'E'],
  ];

  const targetRooms = floor.roomCount + (floorEvent === 'blood_moon' ? 1 : 0);
  let guard = 0;
  while (coords.length < targetRooms && guard < 280) {
    guard++;
    const base = gameRng.pick(coords);
    const [dx, dy] = gameRng.pick(dirs);
    const nx = base.gx + dx;
    const ny = base.gy + dy;
    if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
    const k = keyOf(nx, ny);
    if (occupied.has(k)) continue;

    let neighbors = 0;
    for (const [ox, oy] of dirs) {
      if (occupied.has(keyOf(nx + ox, ny + oy))) neighbors++;
    }
    if (neighbors > 1 && gameRng.next() < 0.78) continue;

    occupied.add(k);
    coords.push({ gx: nx, gy: ny });
  }

  const candidates = coords
    .filter((c) => !(c.gx === START_GX && c.gy === START_GY))
    .map((c) => {
      let deg = 0;
      for (const [ox, oy] of dirs) {
        if (occupied.has(keyOf(c.gx + ox, c.gy + oy))) deg++;
      }
      const dist = Math.abs(c.gx - START_GX) + Math.abs(c.gy - START_GY);
      return { ...c, deg, dist };
    });

  candidates.sort((a, b) => {
    const leafDiff = (a.deg === 1 ? 0 : 1) - (b.deg === 1 ? 0 : 1);
    if (leafDiff !== 0) return leafDiff;
    return b.dist - a.dist;
  });
  const bossCoord = candidates[0];

  const rem1 = candidates.filter((c) => c !== bossCoord);
  const vaultCoord = rem1.find((c) => c.deg === 1) ?? rem1[0];

  const rem2 = rem1.filter((c) => c !== vaultCoord);
  const shopCoord = rem2.find((c) => c.deg === 1) ?? rem2[0];

  // Blood Moon bonus Relic Vault!
  const rem3 = rem2.filter((c) => c !== shopCoord);
  const bonusVaultCoord =
    floorEvent === 'blood_moon' && rem3.length >= 2 ? rem3[rem3.length - 1] : undefined;

  const rooms = new Map<string, FloorRoom>();
  let combatIdx = 0;
  const usedRelicIds = new Set(ownedRelicIds);
  const usedTemplates = new Set<string>();
  const combatRooms: FloorRoom[] = [];

  for (const c of coords) {
    let kind: RoomKind = 'combat';
    let name = floor.roomNames[combatIdx % floor.roomNames.length];

    if (c.gx === START_GX && c.gy === START_GY) {
      kind = 'start';
      name = `${floor.name} — Entrance`;
    } else if (c.gx === bossCoord.gx && c.gy === bossCoord.gy) {
      kind = 'boss';
      name = floor.boss.name;
    } else if (
      (vaultCoord && c.gx === vaultCoord.gx && c.gy === vaultCoord.gy) ||
      (bonusVaultCoord && c.gx === bonusVaultCoord.gx && c.gy === bonusVaultCoord.gy)
    ) {
      kind = 'treasure';
      name = bonusVaultCoord && c.gx === bonusVaultCoord.gx && c.gy === bonusVaultCoord.gy ? 'Blood Moon Vault' : 'Relic Vault';
    } else if (shopCoord && c.gx === shopCoord.gx && c.gy === shopCoord.gy) {
      kind = 'shop';
      name = "Gazlowe's Goblin Stall";
    } else {
      combatIdx++;
    }

    const room = createEmptyRoom(c.gx, c.gy, kind, name, '1x1');
    if (room.kind === 'combat') combatRooms.push(room);
    rooms.set(keyOf(c.gx, c.gy), room);
  }

  // ==================== AUTHENTIC BINDING OF ISAAC MULTI-SIZE ROOM SHAPES! ====================
  // Upgrade combat rooms into Big 2x2, L-Shaped, Long 2x1, Tall 1x2, and Narrow H/V rooms!
  const multiShapes: RoomShape[] = ['2x1', '1x2', '2x2', 'L_tr', 'L_tl', 'L_br', 'L_bl'];
  const targetLargeRooms = floor.floorNumber === 1 ? 1 : floor.floorNumber >= 4 ? 3 : 2;
  let largePlaced = 0;
  for (const cRoom of gameRng.shuffle([...combatRooms])) {
    if (largePlaced >= targetLargeRooms) break;
    let expanded = false;
    for (const shape of gameRng.shuffle([...multiShapes])) {
      const geom = getRoomGeometry(shape);
      // Try anchoring the room so cRoom's initial (gx, gy) is one of its occupied cells
      for (const [myDc, myDr] of gameRng.shuffle([...geom.occupiedOffsets])) {
        const ax = cRoom.gx - myDc;
        const ay = cRoom.gy - myDr;
        let fits = true;
        for (const [dc, dr] of geom.occupiedOffsets) {
          const cx = ax + dc;
          const cy = ay + dr;
          if (cx < 0 || cx >= GRID_SIZE || cy < 0 || cy >= GRID_SIZE) {
            fits = false;
            break;
          }
          if (cx === cRoom.gx && cy === cRoom.gy) continue;
          if (rooms.has(keyOf(cx, cy))) {
            fits = false;
            break;
          }
        }
        if (fits) {
          applyRoomShape(cRoom, ax, ay, shape);
          for (const cell of cRoom.occupiedCells) {
            rooms.set(keyOf(cell.gx, cell.gy), cRoom);
          }
          largePlaced++;
          expanded = true;
          break;
        }
      }
      if (expanded) break;
    }
  }

  // Convert 1-2 remaining 1x1 combat rooms into Isaac Narrow Horizontal or Narrow Vertical corridors!
  const remaining1x1 = gameRng.shuffle(combatRooms.filter((r) => r.shape === '1x1'));
  const targetNarrow = Math.min(remaining1x1.length, floor.floorNumber >= 3 ? 2 : 1);
  for (let i = 0; i < targetNarrow; i++) {
    const r = remaining1x1[i];
    const hasN = rooms.has(keyOf(r.gx, r.gy - 1));
    const hasS = rooms.has(keyOf(r.gx, r.gy + 1));
    const hasE = rooms.has(keyOf(r.gx + 1, r.gy));
    const hasW = rooms.has(keyOf(r.gx - 1, r.gy));
    let narrowShape: RoomShape;
    if ((hasE || hasW) && !(hasN && hasS)) narrowShape = 'narrow_h';
    else if ((hasN || hasS) && !(hasE && hasW)) narrowShape = 'narrow_v';
    else narrowShape = gameRng.next() < 0.5 ? 'narrow_h' : 'narrow_v';
    applyRoomShape(r, r.gx, r.gy, narrowShape);
  }

  // ==================== SEVEN DEADLY SINS MINI-BOSS ROOM! ====================
  const sinCandidates = gameRng.shuffle(combatRooms.filter((r) => r.shape === '1x1'));
  if (sinCandidates.length >= 2 && gameRng.next() < 0.55) {
    const sinRoom = sinCandidates[0];
    const sinPick = gameRng.pick<SinKind>(['wrath', 'greed', 'sloth', 'pride', 'envy', 'gluttony', 'lust']);
    sinRoom.kind = 'miniboss';
    sinRoom.sinKind = sinPick;
    sinRoom.name = `Sin Chamber — ${sinPick.toUpperCase()}`;
    const cIdx = combatRooms.indexOf(sinRoom);
    if (cIdx >= 0) combatRooms.splice(cIdx, 1);
  }

  // ==================== AUTHENTIC BINDING OF ISAAC DEAD-END SPECIAL ROOMS! ====================
  const attachDeadEndSpecialRoom = (kind: RoomKind, name: string, allowStartHost = true): FloorRoom | null => {
    const hostPool = gameRng.shuffle(
      Array.from(new Set(rooms.values())).filter(
        (r) => (r.kind === 'combat' || (allowStartHost && r.kind === 'start')) && r.shape !== 'narrow_h' && r.shape !== 'narrow_v'
      )
    );
    for (const host of hostPool) {
      for (const cell of gameRng.shuffle([...host.occupiedCells])) {
        for (const [dx, dy, dirToSpec, dirBack] of gameRng.shuffle(dirs)) {
          const nx = cell.gx + dx;
          const ny = cell.gy + dy;
          if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) continue;
          if (rooms.has(keyOf(nx, ny))) continue;
          let adjCount = 0;
          for (const [ox, oy] of dirs) {
            if (rooms.has(keyOf(nx + ox, ny + oy))) adjCount++;
          }
          if (adjCount !== 1) continue;
          const spRoom = createEmptyRoom(nx, ny, kind, name, '1x1');
          spRoom.doors[dirBack] = true;
          host.doors[dirToSpec] = true;
          rooms.set(keyOf(nx, ny), spRoom);
          return spRoom;
        }
      }
    }
    return null;
  };

  const specialSpecs: { kind: RoomKind; name: string }[] = [];
  const isEvenFloor = floor.floorNumber % 2 === 0;
  if (isEvenFloor && gameRng.next() < 0.72) {
    specialSpecs.push({ kind: 'arcade', name: 'Goblin Coin Arcade' });
  }
  const challengeSpec = isEvenFloor
    ? { kind: 'boss_challenge' as RoomKind, name: 'Boss Challenge Arena' }
    : { kind: 'challenge' as RoomKind, name: 'Combat Challenge Arena' };

  const rotatingIsaacPool: { kind: RoomKind; name: string }[] = gameRng.shuffle([
    { kind: 'cursed', name: 'Curse Room' },
    { kind: 'sacrifice', name: 'Sacrifice Altar' },
    challengeSpec,
    { kind: 'library', name: 'Dalaran Arcane Library' },
    { kind: 'vault', name: 'Ironforge Treasure Vault' },
    { kind: 'bedroom', name: 'Innkeeper Bedroom' },
    { kind: 'dice', name: 'Fateweaver Dice Room' },
    { kind: 'event', name: 'Azeroth Encounter' },
    ...(!isEvenFloor ? [{ kind: 'arcade' as RoomKind, name: 'Goblin Coin Arcade' }] : []),
  ]);

  const targetSpecials = floor.floorNumber === 1 ? 3 : 4;
  for (const cand of rotatingIsaacPool) {
    if (specialSpecs.length >= targetSpecials) break;
    if (specialSpecs.some((s) => s.kind === cand.kind)) continue;
    specialSpecs.push(cand);
  }

  for (const sp of specialSpecs) {
    attachDeadEndSpecialRoom(sp.kind, sp.name, true);
  }

  // Populate every unique room with shape-appropriate blueprints, obstacles, props & squads!
  const uniqueRooms = Array.from(new Set(rooms.values()));
  for (const room of uniqueRooms) {
    populateProceduralRoom(
      room,
      floor,
      usedRelicIds,
      usedTemplates,
      mult,
      runConfig.classId,
      specId,
      runConfig.raceId,
      runConfig.challengeId,
      runConfig.curses,
      poolOpts
    );
  }

  // Silver-Dragon Classic Rare Spawn (Hogger, Stitches, Gamon, Mor'Ladim, Time-Lost Drake)!
  if (combatRooms.length > 0 && gameRng.next() < 0.42) {
    const rareRoom = gameRng.pick(combatRooms);
    const rareDef = gameRng.pick(RARE_SPAWN_POOL);
    const floorMult = floor.floorNumber === 1 ? 0.65 : 0.75 + Math.pow(floor.floorNumber, 1.48) * 0.45;
    const rareHp = Math.round(rareDef.baseHp * floorMult * mult.enemyHp);
    const rareEnemy = createEnemyFromTemplate(
      {
        name: rareDef.name,
        sprite: rareDef.sprite,
        behavior: rareDef.behavior,
        hp: rareHp,
        speed: rareDef.speed,
        boltColor: rareDef.boltColor,
        flying: rareDef.flying,
      },
      rareRoom.safeCenterX,
      rareRoom.safeCenterY,
      false,
      1,
      mult.enemySpeed
    );
    rareEnemy.isRare = true;
    rareEnemy.rareSubtitle = rareDef.subtitle;
    rareEnemy.radius = 23;
    rareRoom.enemies.push(rareEnemy);
    rareRoom.templateLabel = `★ RARE SPAWN: ${rareDef.name}`;
  }

  // Iconic Leeroy Jenkins Whelp Rookery Ambush! (18% chance on Floors II-VII, placed in 1x1 room)
  const leeroyPool = combatRooms.filter((r) => r.shape === '1x1' && !r.templateLabel.startsWith('★'));
  if (floor.floorNumber >= 2 && floor.floorNumber <= 7 && leeroyPool.length > 0 && gameRng.next() < 0.18) {
    const lRoom = gameRng.pick(leeroyPool);
    lRoom.isLeeroyAmbush = true;
    lRoom.name = "Rookery Hall — LEEEEROY!!";
    lRoom.templateLabel = '★ AMBUSH: LEEROY JENKINS';
    const leeroyHp = Math.round((48 + Math.pow(floor.floorNumber, 1.52) * 32) * mult.enemyHp);
    const leeroy = createEnemyFromTemplate(
      {
        name: 'Leeroy Jenkins',
        sprite: 'rare_leeroy',
        behavior: 'leaper',
        hp: leeroyHp,
        speed: 100,
        boltColor: '#facc15',
      },
      STAGE_W / 2,
      STAGE_H / 2 - 20,
      false,
      1,
      mult.enemySpeed
    );
    leeroy.isRare = true;
    leeroy.rareSubtitle = 'At Least I Have Chicken';
    leeroy.radius = 22;
    const whelpTpl: FloorEnemyTemplate = {
      name: 'Rookery Whelp',
      sprite: 'st_whelp',
      behavior: 'poison_strafer',
      hp: Math.round((14 + floor.floorNumber * 9) * mult.enemyHp),
      speed: 96,
      boltColor: '#f97316',
      flying: true,
    };
    lRoom.enemies = [
      leeroy,
      createEnemyFromTemplate(whelpTpl, 210, 165, false, 1, mult.enemySpeed),
      createEnemyFromTemplate(whelpTpl, 750, 165, false, 1, mult.enemySpeed),
      createEnemyFromTemplate(whelpTpl, 210, 375, false, 1, mult.enemySpeed),
      createEnemyFromTemplate(whelpTpl, 750, 375, false, 1, mult.enemySpeed),
    ];
  }

  // Guarantee at least 1 Bombable Runic Tinted Rock per floor (if blueprints didn't already inject one!)
  const hasBlueprintTinted = Array.from(rooms.values()).some((r) => r.solids.some((s) => s.kind === 'tinted_rock'));
  if (!hasBlueprintTinted) {
    const rockHostRooms = gameRng.shuffle(
      Array.from(rooms.values()).filter((r) => r.kind === 'combat' || r.kind === 'start' || r.kind === 'treasure')
    );
    for (const rHost of rockHostRooms) {
      const plainRocks = rHost.solids.filter((s) => s.kind === 'rock');
      if (plainRocks.length > 0) {
        gameRng.pick(plainRocks).kind = 'tinted_rock';
        break;
      }
      const candidates: [number, number][] = [
        [175, 392],
        [785, 148],
        [175, 148],
        [785, 392],
      ];
      const clear = candidates.find(([cx, cy]) => isRoomSpotClear(rHost, cx, cy));
      if (clear) {
        rHost.props.push({
          id: nextGenId(),
          x: clear[0],
          y: clear[1],
          radius: 17,
          hp: 999,
          kind: 'tinted_rock',
          hitFlash: 0,
        });
        break;
      }
    }
  }

  // Spawn Fleeing Defias Loot Runner (Hearthstone Goblin!) during event OR 26% standalone chance on Floor II+!
  if (combatRooms.length > 0 && (floorEvent === 'treasure_goblin' || (floor.floorNumber >= 2 && gameRng.next() < 0.26))) {
    const targetRoom = gameRng.pick(combatRooms);
    targetRoom.enemies.push(
      createEnemyFromTemplate(
        {
          name: 'Defias Loot Runner',
          sprite: 'treasure_goblin',
          behavior: 'treasure_goblin',
          hp: Math.round((24 + Math.pow(floor.floorNumber, 1.55) * 18) * mult.enemyHp),
          speed: 104,
          boltColor: '#facc15',
        },
        targetRoom.safeCenterX,
        targetRoom.safeCenterY,
        false
      )
    );
    targetRoom.templateLabel = `${targetRoom.templateLabel} · LOOT RUNNER!`;
  }

  // Spawn 1 Classic World Buff Shrine in a random combat room (after clearing or in start/event)!
  const shrinePool = combatRooms.filter((r) => r.shape === '1x1');
  if (shrinePool.length > 0 && (floor.floorNumber >= 2 || gameRng.next() < 0.65)) {
    const buffRoom = gameRng.pick(shrinePool);
    const buff = gameRng.pick(WORLD_BUFFS);
    buffRoom.pickups.push({
      id: nextGenId(),
      x: 165,
      y: 148,
      kind: 'world_buff_shrine',
      worldBuff: buff,
      bobPhase: 0,
    });
  }

  // ==================== AUTHENTIC ISAAC SECRET ROOM (PREFERS 2-4 ADJACENT ROOMS!) ====================
  const secretSpotCandidates: { sx: number; sy: number; adjHosts: { host: FloorRoom; dirToSecret: Dir; dirBack: Dir }[] }[] = [];
  for (let sy = 0; sy < GRID_SIZE; sy++) {
    for (let sx = 0; sx < GRID_SIZE; sx++) {
      if (rooms.has(keyOf(sx, sy))) continue;
      let touchesBoss = false;
      const adjHosts: { host: FloorRoom; dirToSecret: Dir; dirBack: Dir }[] = [];
      for (const [dx, dy, dirFromSecret, dirFromHost] of dirs) {
        const nb = rooms.get(keyOf(sx + dx, sy + dy));
        if (!nb) continue;
        if (nb.kind === 'boss') {
          touchesBoss = true;
          break;
        }
        if (nb.shape === '1x1' && (nb.kind === 'combat' || nb.kind === 'start' || nb.kind === 'shop' || nb.kind === 'treasure')) {
          adjHosts.push({ host: nb, dirToSecret: dirFromHost, dirBack: dirFromSecret });
        }
      }
      if (!touchesBoss && adjHosts.length >= 1) {
        secretSpotCandidates.push({ sx, sy, adjHosts });
      }
    }
  }
  secretSpotCandidates.sort((a, b) => b.adjHosts.length - a.adjHosts.length);
  const topTier = secretSpotCandidates.filter((c) => c.adjHosts.length === secretSpotCandidates[0]?.adjHosts.length);
  if (topTier.length > 0) {
    const chosen = gameRng.pick(topTier);
    const secretRelic = rollRelic(usedRelicIds, runConfig.classId, specId, true, 'secret', poolOpts);
    usedRelicIds.add(secretRelic.id);
    const secretCoin1 = rollIsaacCoin();
    const secretCoin2 = rollIsaacCoin();
    const secretCoin3 = rollIsaacCoin();
    const secretRoom = createEmptyRoom(chosen.sx, chosen.sy, 'secret', 'Hidden Secret Room', '1x1');
    secretRoom.templateLabel = 'SECRET ROOM';
    secretRoom.visited = false;
    secretRoom.known = false;
    secretRoom.cleared = true;
    secretRoom.props = [
      { id: nextGenId(), x: 240, y: 185, radius: 16, hp: 5, kind: 'urn', hitFlash: 0 },
      { id: nextGenId(), x: 720, y: 185, radius: 16, hp: 5, kind: 'urn', hitFlash: 0 },
    ];
    secretRoom.pickups = [
      { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 - 14, kind: 'relic', relic: secretRelic, bobPhase: 0 },
      { id: nextGenId(), x: STAGE_W / 2 - 125, y: STAGE_H / 2 + 24, kind: 'gold', value: secretCoin1.value, coinKind: secretCoin1.coinKind, bobPhase: 0.4 },
      { id: nextGenId(), x: STAGE_W / 2 - 90, y: STAGE_H / 2 + 44, kind: 'gold', value: secretCoin2.value, coinKind: secretCoin2.coinKind, bobPhase: 1.0 },
      { id: nextGenId(), x: STAGE_W / 2 + 95, y: STAGE_H / 2 + 44, kind: 'gold', value: secretCoin3.value, coinKind: secretCoin3.coinKind, bobPhase: 1.6 },
      { id: nextGenId(), x: STAGE_W / 2 + 125, y: STAGE_H / 2 + 20, kind: 'bomb', value: 1, bobPhase: 2.1 },
    ];
    for (const ah of chosen.adjHosts) {
      secretRoom.doors[ah.dirBack] = true;
      ah.host.secretWalls[ah.dirToSecret] = true;
    }
    rooms.set(keyOf(chosen.sx, chosen.sy), secretRoom);
  }

  // ==================== AUTHENTIC ISAAC SUPER SECRET ROOM (DEAD END TOUCHING ONLY 1 COMBAT ROOM!) ====================
  const superSecretCandidates: { sx: number; sy: number; host: FloorRoom; dirToSecret: Dir; dirBack: Dir; dist: number }[] = [];
  for (let sy = 0; sy < GRID_SIZE; sy++) {
    for (let sx = 0; sx < GRID_SIZE; sx++) {
      if (rooms.has(keyOf(sx, sy))) continue;
      let totalNeighbors = 0;
      let soleHost: { host: FloorRoom; dirToSecret: Dir; dirBack: Dir } | null = null;
      for (const [dx, dy, dirFromSecret, dirFromHost] of dirs) {
        const nb = rooms.get(keyOf(sx + dx, sy + dy));
        if (!nb) continue;
        totalNeighbors++;
        if (nb.kind === 'combat' && nb.shape === '1x1') {
          soleHost = { host: nb, dirToSecret: dirFromHost, dirBack: dirFromSecret };
        }
      }
      if (totalNeighbors === 1 && soleHost) {
        const dist = Math.abs(sx - START_GX) + Math.abs(sy - START_GY);
        superSecretCandidates.push({ sx, sy, ...soleHost, dist });
      }
    }
  }
  superSecretCandidates.sort((a, b) => b.dist - a.dist);
  if (superSecretCandidates.length > 0) {
    const pick = superSecretCandidates[0];
    const theme = gameRng.pick<'hearts' | 'dark' | 'vault' | 'alchemy'>(['hearts', 'dark', 'vault', 'alchemy']);
    const ssRoom = createEmptyRoom(pick.sx, pick.sy, 'super_secret', 'Super Secret Sanctuary', '1x1');
    ssRoom.superSecretTheme = theme;
    ssRoom.visited = false;
    ssRoom.known = false;
    ssRoom.cleared = true;
    if (theme === 'hearts') {
      ssRoom.templateLabel = 'SUPER SECRET · CRIMSON FOUNTAIN';
      ssRoom.pickups = [
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2, kind: 'soul_heart', value: 2, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 - 70, y: STAGE_H / 2, kind: 'heart', value: 2, bobPhase: 0.6 },
        { id: nextGenId(), x: STAGE_W / 2 + 70, y: STAGE_H / 2, kind: 'heart', value: 2, bobPhase: 1.2 },
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 - 64, kind: 'heart', value: 4, bobPhase: 1.8 },
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 + 64, kind: 'soul_heart', value: 2, bobPhase: 2.4 },
      ];
    } else if (theme === 'dark') {
      ssRoom.templateLabel = 'SUPER SECRET · SHADOW SANCTUM';
      ssRoom.pickups = [
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2, kind: 'soul_heart', value: 2, isDarkHeart: true, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 - 90, y: STAGE_H / 2, kind: 'red_chest', bobPhase: 0.7 },
        { id: nextGenId(), x: STAGE_W / 2 + 90, y: STAGE_H / 2, kind: 'red_chest', bobPhase: 1.4 },
      ];
      ssRoom.props = [
        { id: nextGenId(), x: 240, y: 175, radius: 15, hp: 999, maxHp: 999, kind: 'fire_purple', hitFlash: 0, fireTimer: 2 },
        { id: nextGenId(), x: 720, y: 175, radius: 15, hp: 999, maxHp: 999, kind: 'fire_purple', hitFlash: 0, fireTimer: 2 },
      ];
    } else if (theme === 'vault') {
      ssRoom.templateLabel = 'SUPER SECRET · GOLDEN CACHE';
      ssRoom.pickups = [
        { id: nextGenId(), x: STAGE_W / 2 - 75, y: STAGE_H / 2, kind: 'gold_chest', bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 75, y: STAGE_H / 2, kind: 'gold_chest', bobPhase: 0.8 },
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 - 58, kind: 'gold', value: 5, coinKind: 'nickel', bobPhase: 1.4 },
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 + 58, kind: 'bomb', value: 2, bobPhase: 2.0 },
      ];
    } else {
      ssRoom.templateLabel = 'SUPER SECRET · ALCHEMY SHRINE';
      ssRoom.pickups = [
        { id: nextGenId(), x: STAGE_W / 2 - 80, y: STAGE_H / 2, kind: 'consumable', consumable: rollConsumable(), bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 80, y: STAGE_H / 2, kind: 'consumable', consumable: rollConsumable(), bobPhase: 0.9 },
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 - 48, kind: 'reroll', value: 1, bobPhase: 1.5 },
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 + 52, kind: 'battery', value: 1, bobPhase: 2.1 },
      ];
    }
    ssRoom.doors[pick.dirBack] = true;
    pick.host.secretWalls[pick.dirToSecret] = true;
    rooms.set(keyOf(pick.sx, pick.sy), ssRoom);
  }

  // Optional Ulduar Celestial Observatory (Isaac Planetarium: base 5% on Floor II+ + 20% per skipped Relic Vault!)
  let spawnedObservatory = false;
  const obsChance = poolOpts?.observatoryChance ?? (floor.floorNumber >= 2 ? 0.05 : 0);
  if (floor.floorNumber >= 2 && obsChance > 0 && gameRng.next() < obsChance) {
    const obsHosts = gameRng.shuffle(
      Array.from(new Set(rooms.values())).filter((r) => (r.kind === 'combat' || r.kind === 'start') && r.shape === '1x1')
    );
    for (const host of obsHosts) {
      if (spawnedObservatory) break;
      for (const [dx, dy, dirToObs, dirBack] of gameRng.shuffle(dirs)) {
        const ox = host.gx + dx;
        const oy = host.gy + dy;
        if (ox < 0 || ox >= GRID_SIZE || oy < 0 || oy >= GRID_SIZE) continue;
        if (rooms.has(keyOf(ox, oy))) continue;
        const obsRelic = rollRelic(usedRelicIds, runConfig.classId, specId, true, 'observatory', poolOpts);
        usedRelicIds.add(obsRelic.id);
        const obsRoom = createEmptyRoom(ox, oy, 'observatory', 'Ulduar Celestial Observatory', '1x1');
        obsRoom.templateLabel = '✦ CELESTIAL OBSERVATORY · PLANETARIUM';
        obsRoom.visited = false;
        obsRoom.known = false;
        obsRoom.cleared = true;
        obsRoom.pickups = [
          { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2, kind: 'relic', relic: obsRelic, bobPhase: 0 },
        ];
        obsRoom.doors[dirBack] = true;
        host.doors[dirToObs] = true;
        rooms.set(keyOf(ox, oy), obsRoom);
        spawnedObservatory = true;
        break;
      }
    }
  }

  // Build exact per-sub-cell DoorLists for every 1x1, narrow, 2x1, 1x2, 2x2, and L-shaped room!
  rebuildFloorDoorLists(rooms);

  for (const [ox, oy] of dirs) {
    const r = rooms.get(keyOf(START_GX + ox, START_GY + oy));
    if (r && r.kind !== 'secret' && r.kind !== 'super_secret') r.known = true;
  }

  return { rooms, floorEvent, spawnedObservatory };
}

function generateBossRushFloor(
  floor: DungeonFloorDef,
  ownedRelicIds: Set<string>,
  runConfig: RunConfig,
  specId?: string | null,
  loopCount = 0,
  poolOpts?: RollPoolOptions
): Map<string, FloorRoom> {
  const mult = getDifficultyMultipliers(runConfig, loopCount);
  const rooms = new Map<string, FloorRoom>();
  const usedRelicIds = new Set(ownedRelicIds);

  const isRaidLair = runConfig.difficulty !== 'boss_rush' && floor.roomCount <= 2;
  const prepRoom = createEmptyRoom(
    START_GX,
    START_GY,
    'shop',
    isRaidLair ? `${floor.name} — Raid Antechamber` : `Blackrock Gauntlet — Prep (${floor.roman})`,
    '1x1'
  );
  prepRoom.templateLabel = isRaidLair ? 'ENDGAME RAID PREP' : 'BOSS RUSH STAGING';
  prepRoom.visited = true;
  prepRoom.known = true;
  prepRoom.cleared = true;
  prepRoom.doors.N = true;
  restockShopRoom(
    prepRoom,
    usedRelicIds,
    runConfig.classId,
    specId,
    undefined,
    runConfig.raceId,
    runConfig.challengeId,
    runConfig.curses,
    { ...poolOpts, difficulty: runConfig.difficulty }
  );
  if (runConfig.challengeId !== 'chal_hardcore' && runConfig.challengeId !== 'chal_ironman') {
    prepRoom.pickups.push({
      id: nextGenId(),
      x: STAGE_W / 2 - 280,
      y: STAGE_H / 2 - 40,
      kind: 'heart',
      bobPhase: 0,
    });
  }
  if (isRaidLair) {
    prepRoom.pickups.push({
      id: nextGenId(),
      x: STAGE_W / 2 + 280,
      y: STAGE_H / 2 - 40,
      kind: 'world_buff_shrine',
      worldBuff: gameRng.pick(WORLD_BUFFS),
      bobPhase: 0.4,
    });
  }

  const bossRoom = createEmptyRoom(START_GX, START_GY - 1, 'boss', floor.boss.name, '1x1');
  bossRoom.templateLabel = 'BOSS RUSH ARENA';
  bossRoom.visited = false;
  bossRoom.known = true;
  bossRoom.cleared = false;
  bossRoom.doors.S = true;
  populateProceduralRoom(bossRoom, floor, usedRelicIds, new Set(), mult, runConfig.classId, specId, runConfig.raceId, runConfig.challengeId, runConfig.curses);

  rooms.set(keyOf(START_GX, START_GY), prepRoom);
  rooms.set(keyOf(START_GX, START_GY - 1), bossRoom);
  rebuildFloorDoorLists(rooms);
  return rooms;
}

export function generateTrainingGroundsFloor(classId: ClassId): Map<string, FloorRoom> {
  const specs = getSpecsForClass(classId);
  const pickups: RoomPickup[] = specs.map((sp, idx) => ({
    id: nextGenId(),
    x: 345 + idx * 165,
    y: 172,
    kind: 'training_spec',
    specDef: sp,
    bobPhase: idx * 0.8,
  }));

  const dummy: RoomEnemy = {
    id: nextGenId(),
    name: "Raider's Training Dummy",
    sprite: 'sc_golem',
    behavior: 'minion',
    isBoss: false,
    isElite: false,
    isDummy: true,
    flying: false,
    x: STAGE_W / 2 + 125,
    y: STAGE_H / 2 + 10,
    vx: 0,
    vy: 0,
    facingX: -1,
    facingY: 0,
    radius: 24,
    hp: 99999,
    maxHp: 99999,
    speed: 0,
    boltColor: '#facc15',
    hitFlash: 0,
    chillTimer: 0,
    burnTimer: 0,
    sheepTimer: 0,
    stunTimer: 0,
    ghostPhaseTimer: 0,
    burrowTimer: 0,
    stoneTimer: 0,
    spinTimer: 0,
    dashBurstLeft: 0,
    laserAngle: 0,
    laserWarnTimer: 0,
    laserFlashTimer: 0,
    abilityTimer: 99,
    secondaryTimer: 99,
    telegraphTimer: 0,
    telegraphX: 0,
    telegraphY: 0,
    lungeVx: 0,
    lungeVy: 0,
    lungeTimer: 0,
    healTargetId: null,
    bossPhase: 1,
  };

  const parryTurret: RoomEnemy = {
    ...dummy,
    id: nextGenId(),
    name: 'Parry Practice Turret',
    sprite: 'voodoo_totem',
    isDummy: true,
    isParryTurret: true,
    x: STAGE_W / 2 + 285,
    y: STAGE_H / 2 - 70,
    radius: 17,
    boltColor: '#38bdf8',
    abilityTimer: 1.8,
  };

  const room = createEmptyRoom(START_GX, START_GY, 'start', 'Ironforge Hall of Arms', '1x1');
  room.templateLabel = 'TRAINING GROUNDS · LIVE DPS & PARRY TEST';
  room.visited = true;
  room.known = true;
  room.cleared = true;
  room.enemies = [dummy, parryTurret];
  room.pickups = pickups;

  const rooms = new Map<string, FloorRoom>();
  rooms.set(keyOf(START_GX, START_GY), room);
  return rooms;
}

export function restockShopRoom(
  room: FloorRoom,
  ownedRelicIds: Set<string>,
  classId: ClassId,
  specId?: string | null,
  _currentTrinketId?: string,
  raceId?: string,
  challengeId?: string,
  curses?: RaidCurseId[],
  poolOpts?: RollPoolOptions
): void {
  const isIronman = challengeId === 'chal_ironman';
  const cartelRank = isIronman ? 0 : saveStore.getUpgradeRank('cartel_discount');
  const argentDisc = !isIronman && saveStore.getFactionRank('argent_dawn') >= 1 ? 0.05 : 0;
  const thoriumDisc = !isIronman && saveStore.getFactionRank('thorium_brotherhood') >= 3 ? 0.05 : 0;
  const inflation = Boolean(curses?.includes('curse_inflation'));
  const extraDiscountMult = Math.max(
    0.72,
    (raceId === 'human' ? 0.9 : 1) * (1 - cartelRank * 0.05 - argentDisc - thoriumDisc)
  );
  const steamSale = Boolean(poolOpts?.steamSale);

  // Authentic Binding of Isaac Shop Levels (0 / 20 / 100 / 200 / 600 lifetime gold spent):
  // Level 1 = 2 items (1 collectible + 1 pickup)
  // Level 2 = 3 items (1 collectible + 2 pickups)
  // Level 3 = 4 items (1 collectible + 3 pickups)
  // Level 4 = 5 items (2 collectibles + 3 pickups)
  // Level 5 = 6 items (2 collectibles + 4 pickups)
  const lifetimeSpent = saveStore.getData().stats.goldSpent ?? 0;
  const shopSpec = getIsaacShopLevel(lifetimeSpent, poolOpts?.difficulty ?? 'normal', cartelRank);
  room.templateLabel =
    shopSpec.level >= 5
      ? `MAX SHOP LVL 5 · ${shopSpec.totalItems} ITEMS`
      : shopSpec.nextMilestone
      ? `SHOP LVL ${shopSpec.level} · ${shopSpec.totalItems} ITEMS (NEXT LVL: ${shopSpec.nextMilestone}G SPENT)`
      : `MAX SHOP LVL 5 · ${shopSpec.totalItems} ITEMS`;

  const makePrice = (base: number): { cost: number; onSale: boolean } => {
    // Authentic Isaac ~15% Red-Tag 50% Sale per shop slot!
    const onSale = gameRng.next() < 0.15;
    const cost = computeIsaacShopPrice(base, {
      onSale,
      steamSale,
      extraDiscountMult,
      inflation,
    });
    return { cost, onSale };
  };

  const items: RoomPickup[] = [];
  const usedInShop = new Set(ownedRelicIds);

  // 1. Isaac Collectible Slots (15g base, 7g on Sale / Steam Sale)
  for (let c = 0; c < shopSpec.collectibleSlots; c++) {
    const relic = rollRelic(usedInShop, classId, specId, false, 'shop', poolOpts);
    usedInShop.add(relic.id);
    const { cost, onSale } = makePrice(ISAAC_SHOP_PRICES.collectible);
    items.push({
      id: nextGenId(),
      x: 0,
      y: STAGE_H / 2 + 26,
      kind: 'shop_relic',
      cost,
      onSale,
      relic,
      bobPhase: c * 0.7,
    });
  }

  // 2. Authentic Isaac Shop Pickup Slots (Heart 3g, Soul Heart 5g, Bomb 5g, Potion 5g, Battery 5g, Grab Bag 7g)
  const pickupCandidates: ('shop_heart' | 'shop_shield' | 'shop_bombs' | 'shop_consumable' | 'shop_battery' | 'shop_sack')[] = [
    ...(isIronman || challengeId === 'chal_hardcore' ? [] : (['shop_heart'] as const)),
    'shop_bombs',
    'shop_shield',
    'shop_consumable',
    'shop_battery',
    'shop_sack',
  ];
  const chosenPickups = gameRng.shuffle(pickupCandidates).slice(0, shopSpec.pickupSlots);

  chosenPickups.forEach((pkKind, idx) => {
    const bob = (shopSpec.collectibleSlots + idx) * 0.6;
    if (pkKind === 'shop_heart') {
      const { cost, onSale } = makePrice(ISAAC_SHOP_PRICES.redHeart);
      items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_heart', cost, onSale, value: 2, bobPhase: bob });
    } else if (pkKind === 'shop_shield') {
      const { cost, onSale } = makePrice(ISAAC_SHOP_PRICES.soulHeart);
      items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_shield', cost, onSale, value: 2, bobPhase: bob });
    } else if (pkKind === 'shop_bombs') {
      const { cost, onSale } = makePrice(ISAAC_SHOP_PRICES.bomb);
      items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_bombs', cost, onSale, value: 1, bobPhase: bob });
    } else if (pkKind === 'shop_battery') {
      const { cost, onSale } = makePrice(ISAAC_SHOP_PRICES.battery);
      items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_battery', cost, onSale, bobPhase: bob });
    } else if (pkKind === 'shop_sack') {
      const { cost, onSale } = makePrice(ISAAC_SHOP_PRICES.grabBag);
      items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_sack', cost, onSale, bobPhase: bob });
    } else {
      const potion = rollConsumable();
      const { cost, onSale } = makePrice(ISAAC_SHOP_PRICES.consumable);
      items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_consumable', cost, onSale, consumable: potion, bobPhase: bob });
    }
  });

  // Evenly space all 2..6 Isaac shop slots cleanly across the stall!
  const span =
    items.length <= 2 ? 210 : items.length === 3 ? 320 : items.length === 4 ? 420 : items.length === 5 ? 500 : 570;
  const startX = STAGE_W / 2 - span / 2;
  const step = items.length > 1 ? span / (items.length - 1) : 0;
  items.forEach((it, idx) => {
    it.x = Math.round(startX + idx * step);
  });
  room.pickups = items;
}

function isRoomSpotClear(room: FloorRoom, x: number, y: number, pad = 26): boolean {
  if (room.solids.some((s) => x >= s.x - pad && x <= s.x + s.w + pad && y >= s.y - pad && y <= s.y + s.h + pad)) {
    return false;
  }
  if (room.pits.some((p) => !p.bridged && x >= p.x - pad && x <= p.x + p.w + pad && y >= p.y - pad && y <= p.y + p.h + pad)) {
    return false;
  }
  if (room.spikes.some((sp) => x >= sp.x - 10 && x <= sp.x + sp.w + 10 && y >= sp.y - 10 && y <= sp.y + sp.h + 10)) {
    return false;
  }
  if (room.props.some((pr) => Math.hypot(pr.x - x, pr.y - y) < pad + 8)) {
    return false;
  }
  return true;
}

function applyTemplateToRoom(
  room: FloorRoom,
  tpl: RoomTemplate,
  floor: DungeonFloorDef,
  spawnEmbeddedLoot: boolean
): void {
  room.solids = tpl.solids.map((s) => ({ ...s }));
  room.pits = tpl.pits.map((p) => ({ ...p }));
  room.spikes = tpl.spikes.map((sp) => ({ ...sp }));
  room.pools = tpl.pools.map((pl) => ({
    ...pl,
    damagesPlayer: pl.damagesPlayer || floor.poolTheme === 'lava' || floor.poolTheme === 'acid' || floor.poolTheme === 'frost',
  }));
  room.buttons = tpl.buttons.map((b) => ({ ...b }));
  room.turrets = tpl.turrets.map((t) => ({ ...t }));
  room.webs = tpl.webs.map((w) => ({ ...w }));
  room.props = tpl.props.map((pr, idx) => {
    let kind: DestructibleProp['kind'] = pr.kind;
    if (pr.kind === 'keg') {
      if (floor.decorStyle === 'volcanic' && gameRng.next() < 0.45) kind = 'magma_vent';
    } else if (pr.kind === 'urn' || pr.kind === 'crate') {
      if (floor.decorStyle === 'cathedral' || floor.decorStyle === 'crypt') {
        kind = gameRng.next() < 0.6 ? 'scarlet_urn' : 'urn';
      } else if (floor.decorStyle === 'academy' || floor.decorStyle === 'burning' || floor.decorStyle === 'temple') {
        kind = gameRng.next() < 0.45 ? 'plague_crate' : 'urn';
      } else if (floor.decorStyle === 'necropolis' && idx % 3 === 0) {
        kind = 'frost_crystal';
      } else {
        kind = 'urn';
      }
    }
    const isBombOnlyFire = kind === 'fire_blue' || kind === 'fire_purple';
    const maxHp = isBombOnlyFire ? 999 : kind === 'fire_normal' || kind === 'fire_red' ? 4 : kind === 'keg' || kind === 'magma_vent' ? 4 : 3;
    return {
      id: nextGenId(),
      x: pr.x,
      y: pr.y,
      radius: 17,
      hp: maxHp,
      maxHp,
      kind,
      hitFlash: 0,
      fireTimer: kind === 'fire_red' || kind === 'fire_purple' ? 1.4 + (idx % 3) * 0.55 : undefined,
    };
  });

  if (spawnEmbeddedLoot && tpl.loot.length > 0) {
    for (let i = 0; i < tpl.loot.length; i++) {
      const spot = tpl.loot[i];
      if (spot.kind === 'coin') {
        const c = rollIsaacCoin(0, false);
        room.pickups.push({ id: nextGenId(), x: spot.x, y: spot.y, kind: 'gold', value: c.value, coinKind: c.coinKind, bobPhase: i * 0.5 });
      } else if (spot.kind === 'heart') {
        room.pickups.push({ id: nextGenId(), x: spot.x, y: spot.y, kind: 'heart', value: 2, bobPhase: i * 0.5 });
      } else if (spot.kind === 'soul_heart') {
        room.pickups.push({ id: nextGenId(), x: spot.x, y: spot.y, kind: 'soul_heart', bobPhase: i * 0.5 });
      } else if (spot.kind === 'bomb') {
        room.pickups.push({ id: nextGenId(), x: spot.x, y: spot.y, kind: 'bomb', value: 1, bobPhase: i * 0.5 });
      } else if (spot.kind === 'chest') {
        room.pickups.push({ id: nextGenId(), x: spot.x, y: spot.y, kind: 'locked_chest', bobPhase: i * 0.5 });
      }
    }
  }
}

function populateProceduralRoom(
  room: FloorRoom,
  floor: DungeonFloorDef,
  usedRelicIds: Set<string>,
  usedTemplates: Set<string>,
  mult: { enemyHp: number; enemySpeed: number; bossHp: number; eliteBonus: number },
  classId: ClassId,
  specId?: string | null,
  raceId?: string,
  challengeId?: string,
  curses?: RaidCurseId[],
  poolOpts?: RollPoolOptions
): void {
  if (room.kind === 'start') {
    room.props.push(
      { id: nextGenId(), x: 175, y: 148, radius: 16, hp: 5, kind: floor.decorStyle === 'cathedral' ? 'scarlet_urn' : 'crate', hitFlash: 0 },
      { id: nextGenId(), x: 785, y: 392, radius: 16, hp: 5, kind: floor.decorStyle === 'volcanic' ? 'magma_vent' : 'crate', hitFlash: 0 }
    );
    // Guarantee 1 gathering node on Floor I entrance so players discover reagents; 25% chance on Floors II-VIII (~2-3 runs per craft!)
    if (floor.floorNumber === 1 || gameRng.next() < 0.25) {
      const nodeKind = gameRng.pick(['ore', 'herb', 'crystal'] as const);
      room.pickups.push({
        id: nextGenId(),
        x: 780,
        y: 152,
        kind: 'gather_node',
        nodeKind,
        bobPhase: 0.5,
      });
    }
    return;
  }

  if (room.kind === 'event') {
    const ev = gameRng.pick(['darkmoon', 'enchant', 'reforge', 'rescue'] as const);
    room.eventKind = ev;
    const cartelDisc = 1 - saveStore.getUpgradeRank('cartel_discount') * 0.06;
    const inflation = curses?.includes('curse_inflation') ? 1.5 : 1;
    const fullDisc = (raceId === 'human' ? 0.8 : 1) * cartelDisc * inflation;
    if (ev === 'darkmoon') {
      room.name = 'Darkmoon Faire Pavilion';
      room.templateLabel = 'DARKMOON FAIRE ARCADE';
      room.pickups.push(
        {
          id: nextGenId(),
          x: STAGE_W / 2 - 175,
          y: STAGE_H / 2 + 12,
          kind: 'sayge_fortune',
          bobPhase: 0,
        },
        {
          id: nextGenId(),
          x: STAGE_W / 2,
          y: STAGE_H / 2 + 12,
          kind: 'darkmoon_wheel',
          cost: Math.max(3, Math.round(5 * fullDisc)),
          usesLeft: 3,
          bobPhase: 0.8,
        },
        {
          id: nextGenId(),
          x: STAGE_W / 2 + 175,
          y: STAGE_H / 2 + 12,
          kind: 'blood_altar',
          usesLeft: 3,
          bobPhase: 1.6,
        }
      );
    } else if (ev === 'enchant') {
      room.name = 'Runed Enchanting Sanctum';
      room.templateLabel = 'ENCHANTING ANVIL';
      const enchProfDisc = challengeId !== 'chal_ironman' && saveStore.hasProfessionCraft('ench_starter_power') ? 0.8 : 1;
      const shuffled = gameRng.shuffle(WEAPON_ENCHANTS);
      room.pickups.push(
        {
          id: nextGenId(),
          x: STAGE_W / 2 - 110,
          y: STAGE_H / 2 + 10,
          kind: 'enchant_anvil',
          enchant: shuffled[0],
          cost: Math.max(5, Math.round(shuffled[0].cost * fullDisc * enchProfDisc)),
          bobPhase: 0,
        },
        {
          id: nextGenId(),
          x: STAGE_W / 2 + 110,
          y: STAGE_H / 2 + 10,
          kind: 'enchant_anvil',
          enchant: shuffled[1],
          cost: Math.max(5, Math.round(shuffled[1].cost * fullDisc * enchProfDisc)),
          bobPhase: 1.4,
        }
      );
    } else if (ev === 'reforge') {
      room.name = 'Arcane Disenchanter Forge';
      room.templateLabel = 'RELIC REFORGE';
      room.pickups.push(
        {
          id: nextGenId(),
          x: STAGE_W / 2 - 90,
          y: STAGE_H / 2 + 10,
          kind: 'reforge_altar',
          bobPhase: 0,
        },
        {
          id: nextGenId(),
          x: STAGE_W / 2 + 95,
          y: STAGE_H / 2 + 10,
          kind: 'arcane_tome',
          bobPhase: 1.2,
        }
      );
    } else {
      room.name = 'Captured Guild Ally';
      room.templateLabel = 'RESCUE EVENT';
      room.cleared = false;
      const allyName = gameRng.pick(['Marshal Windsor', 'Harrison Jones', 'Mankrik']);
      room.pickups.push({
        id: nextGenId(),
        x: STAGE_W / 2,
        y: STAGE_H / 2 - 20,
        kind: 'rescue_cage',
        allyName,
        bobPhase: 0,
      });
      const guardTpl = gameRng.pick(floor.enemyPool);
      room.enemies.push(
        createEnemyFromTemplate(guardTpl, 260, 190, false, mult.enemyHp, mult.enemySpeed),
        createEnemyFromTemplate(guardTpl, 700, 340, true, mult.enemyHp, mult.enemySpeed)
      );
    }
    return;
  }

  if (room.kind === 'treasure') {
    const relic = rollRelic(usedRelicIds, classId, specId, false, undefined, { ...poolOpts, roomPool: 'treasure' });
    usedRelicIds.add(relic.id);
    const trTpl = pickTreasureTemplate(() => gameRng.next());
    applyTemplateToRoom(room, trTpl, floor, false);
    if (poolOpts?.moreOptions) {
      const relic2 = rollRelic(usedRelicIds, classId, specId, false, undefined, { ...poolOpts, roomPool: 'treasure' });
      usedRelicIds.add(relic2.id);
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 58, y: STAGE_H / 2, kind: 'relic', relic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 58, y: STAGE_H / 2, kind: 'relic', relic: relic2, bobPhase: 0.7 }
      );
    } else {
      room.pickups.push({
        id: nextGenId(),
        x: STAGE_W / 2,
        y: STAGE_H / 2,
        kind: 'relic',
        relic,
        bobPhase: 0,
      });
    }
    if (gameRng.next() < 0.35 && isRoomSpotClear(room, 180, 270)) {
      room.pickups.push({
        id: nextGenId(),
        x: 205,
        y: 270,
        kind: 'locked_chest',
        bobPhase: 1,
      });
    }
    return;
  }

  if (room.kind === 'shop') {
    const shTpl = pickShopTemplate(() => gameRng.next());
    applyTemplateToRoom(room, shTpl, floor, false);
    restockShopRoom(room, usedRelicIds, classId, specId, undefined, raceId, challengeId, curses, poolOpts);
    return;
  }

  // ==================== AUTHENTIC BINDING OF ISAAC SPECIAL ROOMS ====================
  if (room.kind === 'cursed') {
    room.templateLabel = 'CURSE ROOM · SPIKED ENTRY';
    room.cleared = true;
    room.props.push(
      { id: nextGenId(), x: 205, y: 168, radius: 15, hp: 4, maxHp: 4, kind: 'fire_red', hitFlash: 0, fireTimer: 2.0 },
      { id: nextGenId(), x: 755, y: 168, radius: 15, hp: 4, maxHp: 4, kind: 'fire_red', hitFlash: 0, fireTimer: 2.4 },
      { id: nextGenId(), x: 205, y: 372, radius: 15, hp: 4, maxHp: 4, kind: 'fire_red', hitFlash: 0, fireTimer: 2.2 },
      { id: nextGenId(), x: 755, y: 372, radius: 15, hp: 4, maxHp: 4, kind: 'fire_red', hitFlash: 0, fireTimer: 2.6 }
    );
    const variant = gameRng.next();
    if (variant < 0.5) {
      const curseRelic = rollRelic(usedRelicIds, classId, specId, true, 'curse', { ...poolOpts, roomPool: 'curse' });
      usedRelicIds.add(curseRelic.id);
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2, kind: 'relic', relic: curseRelic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 - 110, y: STAGE_H / 2 + 12, kind: 'red_chest', bobPhase: 0.7 },
        { id: nextGenId(), x: STAGE_W / 2 + 110, y: STAGE_H / 2 + 12, kind: 'red_chest', bobPhase: 1.4 }
      );
    } else {
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 90, y: STAGE_H / 2, kind: 'red_chest', bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 90, y: STAGE_H / 2, kind: 'red_chest', bobPhase: 0.9 },
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 - 58, kind: 'soul_heart', value: 2, isDarkHeart: true, bobPhase: 1.6 }
      );
    }
    return;
  }

  if (room.kind === 'sacrifice') {
    room.templateLabel = 'SACRIFICE ROOM · STEP ON SPIKES FOR BLESSINGS';
    room.cleared = true;
    room.sacrificeCount = 0;
    room.props.push(
      { id: nextGenId(), x: 225, y: 175, radius: 15, hp: 4, maxHp: 4, kind: 'fire_normal', hitFlash: 0 },
      { id: nextGenId(), x: 735, y: 175, radius: 15, hp: 4, maxHp: 4, kind: 'fire_normal', hitFlash: 0 },
      { id: nextGenId(), x: 225, y: 365, radius: 15, hp: 4, maxHp: 4, kind: 'fire_normal', hitFlash: 0 },
      { id: nextGenId(), x: 735, y: 365, radius: 15, hp: 4, maxHp: 4, kind: 'fire_normal', hitFlash: 0 }
    );
    return;
  }

  if (room.kind === 'challenge' || room.kind === 'boss_challenge') {
    const isBossChal = room.kind === 'boss_challenge';
    room.templateLabel = isBossChal ? 'BOSS CHALLENGE · ≤1 RED HEART TO ENTER' : 'CHALLENGE ROOM · FULL HP TO ENTER';
    room.cleared = true;
    room.challengeStarted = false;
    room.challengeWave = 0;
    room.challengeTotalWaves = isBossChal ? 2 : 3;
    room.solids = [
      { x: 265, y: 185, w: 42, h: 42, kind: 'pillar' },
      { x: 653, y: 185, w: 42, h: 42, kind: 'pillar' },
      { x: 265, y: 315, w: 42, h: 42, kind: 'pillar' },
      { x: 653, y: 315, w: 42, h: 42, kind: 'pillar' },
    ];
    const baitRelic = rollRelic(
      usedRelicIds,
      classId,
      specId,
      isBossChal,
      isBossChal ? 'boss' : undefined,
      { ...poolOpts, roomPool: isBossChal ? 'boss' : 'treasure' }
    );
    usedRelicIds.add(baitRelic.id);
    room.pickups.push({
      id: nextGenId(),
      x: STAGE_W / 2,
      y: STAGE_H / 2,
      kind: 'challenge_reward',
      relic: baitRelic,
      bobPhase: 0,
    });
    return;
  }

  if (room.kind === 'arcade') {
    room.templateLabel = 'ARCADE · SLOT MACHINE · BLOOD DONATION · SHELL GAME';
    room.cleared = true;
    room.arcadeLocked = true;
    room.pickups.push(
      { id: nextGenId(), x: STAGE_W / 2 - 170, y: STAGE_H / 2 + 8, kind: 'slot_machine', cost: 1, usesLeft: 10, bobPhase: 0 },
      { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 + 8, kind: 'blood_altar', usesLeft: 5, bobPhase: 0.8 },
      { id: nextGenId(), x: STAGE_W / 2 + 170, y: STAGE_H / 2 + 8, kind: 'shell_beggar', cost: 2, usesLeft: 6, bobPhase: 1.6 }
    );
    return;
  }

  if (room.kind === 'library') {
    room.templateLabel = 'ARCANE LIBRARY · BOOKWORM TOMES';
    room.cleared = true;
    const bookCount = gameRng.next() < 0.45 ? 3 : 2;
    const xs = bookCount === 3 ? [STAGE_W / 2 - 120, STAGE_W / 2, STAGE_W / 2 + 120] : [STAGE_W / 2 - 76, STAGE_W / 2 + 76];
    for (let b = 0; b < bookCount; b++) {
      const bookRelic = rollRelic(usedRelicIds, classId, specId, false, 'library', { ...poolOpts, roomPool: 'library' });
      usedRelicIds.add(bookRelic.id);
      room.pickups.push({
        id: nextGenId(),
        x: xs[b],
        y: STAGE_H / 2 + 6,
        kind: 'relic',
        relic: bookRelic,
        bobPhase: b * 0.8,
      });
    }
    return;
  }

  if (room.kind === 'vault') {
    room.templateLabel = 'IRON VAULT · TREASURE & CHESTS';
    room.cleared = true;
    room.solids = [
      { x: 255, y: 175, w: 42, h: 42, kind: 'metal' },
      { x: 663, y: 175, w: 42, h: 42, kind: 'metal' },
      { x: 255, y: 325, w: 42, h: 42, kind: 'metal' },
      { x: 663, y: 325, w: 42, h: 42, kind: 'metal' },
    ];
    const vaultRelic = rollRelic(usedRelicIds, classId, specId, false, undefined, { ...poolOpts, roomPool: 'treasure' });
    usedRelicIds.add(vaultRelic.id);
    const vc1 = rollIsaacCoin();
    const vc2 = rollIsaacCoin();
    room.pickups.push(
      { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 - 36, kind: 'relic', relic: vaultRelic, bobPhase: 0 },
      { id: nextGenId(), x: STAGE_W / 2 - 105, y: STAGE_H / 2 + 32, kind: 'gold_chest', bobPhase: 0.5 },
      { id: nextGenId(), x: STAGE_W / 2 + 105, y: STAGE_H / 2 + 32, kind: 'gold_chest', bobPhase: 1.1 },
      { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 + 54, kind: 'locked_chest', bobPhase: 1.7 },
      { id: nextGenId(), x: STAGE_W / 2 - 52, y: STAGE_H / 2 - 36, kind: 'gold', value: vc1.value, coinKind: vc1.coinKind, bobPhase: 0.3 },
      { id: nextGenId(), x: STAGE_W / 2 + 52, y: STAGE_H / 2 - 36, kind: 'gold', value: vc2.value, coinKind: vc2.coinKind, bobPhase: 0.9 }
    );
    return;
  }

  if (room.kind === 'bedroom') {
    const isClean = gameRng.next() < 0.65;
    room.bedroomClean = isClean;
    room.bedroomBoarded = true;
    room.bedroomRugBombed = false;
    room.cleared = true;
    room.name = isClean ? 'Clean Innkeeper Bedroom' : 'Dusty Crypt Bedroom';
    room.templateLabel = isClean ? 'CLEAN BEDROOM · SLEEP FOR FULL HP · BOMB RUG!' : 'DIRTY BEDROOM · CHEST & BOMBABLE RUG!';
    room.props.push(
      { id: nextGenId(), x: 200, y: 170, radius: 16, hp: 5, kind: isClean ? 'crate' : 'plague_crate', hitFlash: 0 },
      { id: nextGenId(), x: 760, y: 170, radius: 16, hp: 5, kind: isClean ? 'crate' : 'plague_crate', hitFlash: 0 }
    );
    if (isClean) {
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2, y: 172, kind: 'bedroom_bed', usesLeft: 1, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 - 135, y: STAGE_H / 2 + 45, kind: 'gold_chest', bobPhase: 0.6 }
      );
    } else {
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 110, y: 185, kind: 'locked_chest', bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 110, y: 185, kind: 'red_chest', bobPhase: 0.7 }
      );
      room.webs.push(
        { x: 245, y: 355, radius: 34, intact: true },
        { x: 715, y: 355, radius: 34, intact: true }
      );
    }
    return;
  }

  if (room.kind === 'dice') {
    const pip = (1 + gameRng.int(0, 5)) as 1 | 2 | 3 | 4 | 5 | 6;
    room.diceNumber = pip;
    room.diceUsed = false;
    room.cleared = true;
    const pipLabels: Record<number, string> = {
      1: '1-PIP · REROLL YOUR BUILD (D4)',
      2: '2-PIP · REROLL ROOM PICKUPS (D20)',
      3: '3-PIP · REROLL FLOOR PICKUPS',
      4: '4-PIP · REROLL FLOOR PEDESTALS (D6)',
      5: '5-PIP · RESTART FLOOR (FORGET ME NOW)',
      6: '6-PIP · REROLL EVERYTHING (D100)',
    };
    room.name = `Dice Room (${pip}-Pip)`;
    room.templateLabel = `DICE ROOM · ${pipLabels[pip]}`;
    room.pickups.push({
      id: nextGenId(),
      x: STAGE_W / 2,
      y: STAGE_H / 2,
      kind: 'dice_floor',
      value: pip,
      usesLeft: 1,
      bobPhase: 0,
    });
    if (pip === 2 || pip === 3) {
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 140, y: STAGE_H / 2 - 55, kind: 'gold', value: 1, coinKind: 'penny', bobPhase: 0.2 },
        { id: nextGenId(), x: STAGE_W / 2 + 140, y: STAGE_H / 2 - 55, kind: 'heart', value: 2, bobPhase: 0.6 },
        { id: nextGenId(), x: STAGE_W / 2 - 140, y: STAGE_H / 2 + 55, kind: 'bomb', value: 1, bobPhase: 1.0 },
        { id: nextGenId(), x: STAGE_W / 2 + 140, y: STAGE_H / 2 + 55, kind: 'gold', value: 1, coinKind: 'penny', bobPhase: 1.4 }
      );
    }
    return;
  }

  if (room.kind === 'miniboss') {
    const sin = room.sinKind ?? 'wrath';
    room.cleared = false;
    room.templateLabel = `MINI-BOSS · DEADLY SIN: ${sin.toUpperCase()}`;
    const sinConfig: Record<SinKind, { title: string; sprite: EnemySpriteKind; behavior: EnemyAbilityBehavior; hpMult: number; speed: number; color: string }> = {
      wrath: { title: 'WRATH (SIN OF BOMBS)', sprite: 'dm_goblin', behavior: 'bomber', hpMult: 1.15, speed: 96, color: '#f97316' },
      greed: { title: 'GREED (SIN OF AVARICE)', sprite: 'treasure_goblin', behavior: 'sniper_laser', hpMult: 1.25, speed: 92, color: '#facc15' },
      sloth: { title: 'SLOTH (SIN OF PLAGUE)', sprite: 'sc_golem', behavior: 'plague_bomber', hpMult: 1.3, speed: 74, color: '#84cc16' },
      pride: { title: 'PRIDE (SIN OF ARROGANCE)', sprite: 'nx_lich', behavior: 'orbital_laser', hpMult: 1.25, speed: 88, color: '#e2e8f0' },
      envy: { title: 'ENVY (SIN OF DIVISION)', sprite: 'st_ooze', behavior: 'splitter', hpMult: 1.15, speed: 94, color: '#38bdf8' },
      gluttony: { title: 'GLUTTONY (SIN OF BLOOD)', sprite: 'str_abom', behavior: 'flame_breath', hpMult: 1.45, speed: 76, color: '#ef4444' },
      lust: { title: 'LUST (SIN OF FURY)', sprite: 'sfk_worgen', behavior: 'pack_dash', hpMult: 1.2, speed: 118, color: '#f472b6' },
    };
    const cfg = sinConfig[sin];
    const baseSinHp = Math.round((85 + Math.pow(floor.floorNumber, 1.62) * 58) * cfg.hpMult * mult.enemyHp);
    const sinEnemy = createEnemyFromTemplate(
      {
        name: cfg.title,
        sprite: cfg.sprite,
        behavior: cfg.behavior,
        hp: baseSinHp,
        speed: cfg.speed,
        boltColor: cfg.color,
      },
      STAGE_W / 2,
      STAGE_H / 2,
      false,
      1,
      mult.enemySpeed
    );
    sinEnemy.isRare = true;
    sinEnemy.rareSubtitle = `Seven Deadly Sins · ${sin.toUpperCase()}`;
    sinEnemy.sinKind = sin;
    sinEnemy.radius = 24;
    room.enemies.push(sinEnemy);
    room.solids = [
      { x: 265, y: 185, w: 42, h: 42, kind: 'rock', destructible: true },
      { x: 653, y: 315, w: 42, h: 42, kind: 'rock', destructible: true },
    ];
    return;
  }

  if (room.kind === 'boss') {
    const bossTpl = pickBossTemplate(floor.floorNumber, () => gameRng.next());
    applyTemplateToRoom(room, bossTpl, floor, false);
    room.templateLabel = floor.secretWing ? 'SECRET RAID BOSS' : bossTpl.label;
    if (floor.floorNumber >= 5) {
      room.pools.push(
        { x: 205, y: 270, rx: 42, ry: 44, damagesPlayer: floor.floorNumber >= 7 },
        { x: 755, y: 270, rx: 42, ry: 44, damagesPlayer: floor.floorNumber >= 7 }
      );
    }

    const bossHp = Math.round(floor.boss.hp * mult.bossHp);
    const isAnchoredBoss = floor.boss.pattern === 'ragnaros_inferno' || floor.boss.pattern === 'cthun_eye';
    room.enemies.push({
      id: nextGenId(),
      name: floor.boss.name,
      sprite: floor.boss.sprite,
      behavior: 'boss',
      isBoss: true,
      isElite: false,
      flying: floor.floorNumber === 5 || floor.floorNumber >= 8,
      x: isAnchoredBoss ? STAGE_W / 2 : STAGE_W / 2 + 120,
      y: isAnchoredBoss ? STAGE_H / 2 - 20 : STAGE_H / 2,
      vx: 0,
      vy: 0,
      facingX: -1,
      facingY: 0,
      radius: isAnchoredBoss ? 40 : floor.floorNumber >= 7 ? 34 : 30,
      hp: bossHp,
      maxHp: bossHp,
      speed: isAnchoredBoss ? 0 : floor.boss.speed * mult.enemySpeed,
      boltColor: floor.boss.boltColor,
      hitFlash: 0,
      chillTimer: 0,
      burnTimer: 0,
      sheepTimer: 0,
      stunTimer: 0,
      ghostPhaseTimer: 0,
      burrowTimer: 0,
      stoneTimer: 0,
      spinTimer: 0,
      dashBurstLeft: 0,
      laserAngle: 0,
      laserWarnTimer: 0,
      laserFlashTimer: 0,
      abilityTimer: 1.05,
      secondaryTimer: 2.2,
      telegraphTimer: 0,
      telegraphX: STAGE_W / 2,
      telegraphY: STAGE_H / 2,
      lungeVx: 0,
      lungeVy: 0,
      lungeTimer: 0,
      healTargetId: null,
      bossPhase: 1,
      bossState: 'normal',
      bossStateTimer: 0,
      bossCycle: 0,
    });

    // Iconic Classic WoW Scarlet Cathedral Duo: High Inquisitor Whitemane enters alongside Scarlet Commander Mograine!
    if (floor.boss.pattern === 'whitemane_radiance') {
      const mograine = createEnemyFromTemplate(
        {
          name: 'Scarlet Commander Mograine',
          sprite: 'sm_crusader',
          behavior: 'shielded',
          hp: Math.round(bossHp * 0.36),
          speed: 96,
          boltColor: '#ef4444',
        },
        STAGE_W / 2 + 45,
        STAGE_H / 2 + 54,
        true,
        1,
        mult.enemySpeed
      );
      mograine.radius = 22;
      mograine.isMograine = true;
      room.enemies.push(mograine);
    }

    // Raid Curse: Twin Raid Bosses spawns a 2nd Partner Boss at 60% HP!
    if (curses?.includes('curse_double_boss')) {
      const candidates = DUNGEON_FLOORS.filter((f) => f.floorNumber <= Math.max(2, floor.floorNumber) && f.boss.id !== floor.boss.id);
      const partnerFloor = gameRng.pick(candidates.length > 0 ? candidates : DUNGEON_FLOORS);
      const partnerHp = Math.round(floor.boss.hp * mult.bossHp * 0.6);
      room.enemies.push({
        id: nextGenId(),
        name: `TWIN: ${partnerFloor.boss.name}`,
        sprite: partnerFloor.boss.sprite,
        behavior: 'boss',
        isBoss: true,
        isElite: false,
        bossPatternOverride: partnerFloor.boss.pattern,
        flying: partnerFloor.floorNumber === 5 || partnerFloor.floorNumber >= 8,
        x: STAGE_W / 2 - 120,
        y: STAGE_H / 2 - 40,
        vx: 0,
        vy: 0,
        facingX: 1,
        facingY: 0,
        radius: 28,
        hp: partnerHp,
        maxHp: partnerHp,
        speed: partnerFloor.boss.speed * mult.enemySpeed,
        boltColor: partnerFloor.boss.boltColor,
        hitFlash: 0,
        chillTimer: 0,
        burnTimer: 0,
        sheepTimer: 0,
        stunTimer: 0,
        ghostPhaseTimer: 0,
        burrowTimer: 0,
        stoneTimer: 0,
        spinTimer: 0,
        dashBurstLeft: 0,
        laserAngle: 0,
        laserWarnTimer: 0,
        laserFlashTimer: 0,
        abilityTimer: 1.9,
        secondaryTimer: 3.6,
        telegraphTimer: 0,
        telegraphX: STAGE_W / 2,
        telegraphY: STAGE_H / 2,
        lungeVx: 0,
        lungeVy: 0,
        lungeTimer: 0,
        healTargetId: null,
        bossPhase: 1,
      });
    }
    return;
  }

  // Authentic Binding of Isaac Shaped Combat Blueprint (1x1, Narrow H/V, Long 2x1, Tall 1x2, Giant 2x2, or L-Room!)
  const tpl = pickShapedRoomTemplate(room.shape, Math.min(8, floor.floorNumber), usedTemplates, () => gameRng.next());
  room.templateLabel = tpl.label;
  applyTemplateToRoom(room, tpl, floor, true);

  // Interactive Spike Disable Switch in spike rooms without built-in floor buttons!
  if (room.spikes.length > 0 && room.buttons.length === 0 && gameRng.next() < 0.45 && isRoomSpotClear(room, room.floorLeft + 54, room.floorBottom - 54)) {
    room.pickups.push({
      id: nextGenId(),
      x: room.floorLeft + 54,
      y: room.floorBottom - 54,
      kind: 'switch_plate',
      bobPhase: 0,
    });
  }

  // Occasional Gathering Node (~12% per combat room so 1 upgrade = ~2-3 full runs!), Locked Chest, or Arcane Tome!
  const cornerSpots: [number, number][] = [
    [room.floorRight - 66, room.floorTop + 52],
    [room.floorRight - 66, room.floorBottom - 56],
    [room.floorLeft + 66, room.floorTop + 52],
    [room.floorLeft + 66, room.floorBottom - 56],
  ].filter(
    ([cx, cy]) =>
      !room.cutoutRect ||
      cx < room.cutoutRect.x ||
      cx > room.cutoutRect.x + room.cutoutRect.w ||
      cy < room.cutoutRect.y ||
      cy > room.cutoutRect.y + room.cutoutRect.h
  ) as [number, number][];
  const freeSpot = cornerSpots.find(([cx, cy]) => isRoomSpotClear(room, cx, cy));
  const cornerRoll = gameRng.next();
  if (freeSpot) {
    if (cornerRoll < 0.12) {
      room.pickups.push({
        id: nextGenId(),
        x: freeSpot[0],
        y: freeSpot[1],
        kind: 'gather_node',
        nodeKind: gameRng.pick(['ore', 'herb', 'crystal'] as const),
        bobPhase: 0.4,
      });
    } else if (cornerRoll < 0.24 && !tpl.loot.some((l) => l.kind === 'chest')) {
      room.pickups.push({
        id: nextGenId(),
        x: freeSpot[0],
        y: freeSpot[1],
        kind: 'locked_chest',
        bobPhase: 0.8,
      });
    } else if (cornerRoll < 0.36) {
      room.pickups.push({
        id: nextGenId(),
        x: freeSpot[0],
        y: freeSpot[1],
        kind: 'arcane_tome',
        bobPhase: 1.2,
      });
    }
  }

  const spawnPoints = gameRng.shuffle(tpl.spawns);
  const baseCount = 3 + Math.floor((floor.floorNumber + 1) * 0.58);
  const sizeDelta =
    room.shape === 'narrow_h' || room.shape === 'narrow_v'
      ? -1
      : room.shape === '2x1' || room.shape === '1x2'
      ? 2
      : room.shape === '2x2' || room.shape.startsWith('L_')
      ? 3
      : 0;
  const maxCap = room.shape === '2x2' || room.shape.startsWith('L_') ? 10 : room.shape === '2x1' || room.shape === '1x2' ? 8 : room.shape.startsWith('narrow') ? 4 : 7;
  const wave1Count = Math.max(2, Math.min(maxCap, baseCount + sizeDelta));
  const eliteRate = Math.min(0.76, floor.eliteChance + mult.eliteBonus);
  const maxElites = floor.floorNumber >= 5 ? 3 : 2;
  let elitesSpawned = 0;

  for (let i = 0; i < wave1Count; i++) {
    const enemyTpl = floor.enemyPool[i % floor.enemyPool.length];
    const [sx, sy] = spawnPoints[i % spawnPoints.length];
    const makeElite = elitesSpawned < maxElites && gameRng.next() < eliteRate;
    if (makeElite) elitesSpawned++;
    room.enemies.push(
      createEnemyFromTemplate(
        enemyTpl,
        sx + (gameRng.next() - 0.5) * 24,
        sy + (gameRng.next() - 0.5) * 20,
        makeElite,
        mult.enemyHp,
        mult.enemySpeed
      )
    );
  }

  // Challenge: Onyxia's Brood spawns extra flying Whelps & forces ambush waves!
  if (challengeId === 'chal_brood') {
    const whelpTpl: FloorEnemyTemplate = {
      name: 'Onyxian Whelp',
      sprite: 'st_whelp',
      behavior: 'poison_strafer',
      hp: Math.round(28 + floor.floorNumber * 18),
      speed: 110,
      boltColor: '#f97316',
      flying: true,
    };
    room.enemies.push(
      createEnemyFromTemplate(whelpTpl, 220, 170, false, mult.enemyHp, mult.enemySpeed),
      createEnemyFromTemplate(whelpTpl, 740, 360, false, mult.enemyHp, mult.enemySpeed)
    );
  }

  const ambushChance = floor.waveRoomChance + (curses?.includes('curse_elite_swarms') ? 0.25 : 0);
  if (challengeId === 'chal_brood' || gameRng.next() < ambushChance) {
    room.isAmbush = true;
    room.name = `${room.name} (Ambush)`;
    const wave2Count = Math.min(5, 2 + Math.floor((floor.floorNumber + 1) * 0.45));
    for (let i = 0; i < wave2Count; i++) {
      const enemyTpl = gameRng.pick(floor.enemyPool);
      const [sx, sy] = spawnPoints[(i + 2) % spawnPoints.length];
      room.wave2Enemies.push(
        createEnemyFromTemplate(
          enemyTpl,
          sx,
          sy,
          i < 2 && gameRng.next() < eliteRate + 0.15,
          mult.enemyHp,
          mult.enemySpeed
        )
      );
    }
  }
}

export function buildDarkmoonPocketRoom(runConfig: RunConfig): FloorRoom {
  const cartelDisc = 1 - saveStore.getUpgradeRank('cartel_discount') * 0.06;
  const inflation = runConfig.curses?.includes('curse_inflation') ? 1.5 : 1;
  const fullDisc = (runConfig.raceId === 'human' ? 0.8 : 1) * cartelDisc * inflation;

  const room = createEmptyRoom(START_GX, START_GY, 'event', 'Darkmoon Faire — Secret Island Pavilion', '1x1');
  room.templateLabel = 'RARE PORTAL · DARKMOON FAIRE';
  room.visited = true;
  room.known = true;
  room.cleared = true;
  room.isDarkmoonPocket = true;
  room.eventKind = 'darkmoon';
  room.portalOpen = true;
  room.props = [
    { id: nextGenId(), x: 165, y: 155, radius: 16, hp: 5, kind: 'scarlet_urn', hitFlash: 0 },
    { id: nextGenId(), x: 795, y: 155, radius: 16, hp: 5, kind: 'scarlet_urn', hitFlash: 0 },
  ];
  room.pickups = [
    {
      id: nextGenId(),
      x: STAGE_W / 2 - 205,
      y: STAGE_H / 2 + 54,
      kind: 'sayge_fortune',
      bobPhase: 0,
    },
    {
      id: nextGenId(),
      x: STAGE_W / 2,
      y: STAGE_H / 2 + 64,
      kind: 'darkmoon_wheel',
      cost: Math.max(3, Math.round(5 * fullDisc)),
      usesLeft: 3,
      bobPhase: 0.8,
    },
    {
      id: nextGenId(),
      x: STAGE_W / 2 + 205,
      y: STAGE_H / 2 + 54,
      kind: 'blood_altar',
      usesLeft: 3,
      bobPhase: 1.6,
    },
  ];
  return room;
}

export function buildGurubashiBossRushRoom(
  ownedRelicIds: Set<string>,
  classId: ClassId,
  specId?: string | null
): FloorRoom {
  const used = new Set(ownedRelicIds);
  const picks: RoomPickup[] = [];
  const xs = [STAGE_W / 2 - 195, STAGE_W / 2 - 65, STAGE_W / 2 + 65, STAGE_W / 2 + 195];
  for (let i = 0; i < 4; i++) {
    const rel = rollRelic(used, classId, specId, true);
    used.add(rel.id);
    picks.push({
      id: nextGenId(),
      x: xs[i],
      y: STAGE_H / 2 + 12,
      kind: 'boss_rush_relic',
      relic: rel,
      bobPhase: i * 0.65,
    });
  }

  const room = createEmptyRoom(START_GX, START_GY, 'boss', 'Gurubashi Arena — Boss Rush Gauntlet', '1x1');
  room.templateLabel = 'BOSS RUSH · PICK 1 OF 4 RELICS TO BEGIN!';
  room.visited = true;
  room.known = true;
  room.cleared = true;
  room.bossIntroShown = true;
  room.isBossRushArena = true;
  room.bossRushWave = 0;
  room.portalOpen = false;
  room.solids = [
    { x: 230, y: 170, w: 42, h: 42, kind: 'pillar' },
    { x: 688, y: 170, w: 42, h: 42, kind: 'pillar' },
    { x: 230, y: 328, w: 42, h: 42, kind: 'pillar' },
    { x: 688, y: 328, w: 42, h: 42, kind: 'pillar' },
  ];
  room.props = [
    { id: nextGenId(), x: 162, y: 270, radius: 16, hp: 5, kind: 'keg', hitFlash: 0 },
    { id: nextGenId(), x: 798, y: 270, radius: 16, hp: 5, kind: 'keg', hitFlash: 0 },
  ];
  room.pickups = picks;
  return room;
}
