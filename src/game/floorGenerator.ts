import { CONSUMABLES, WEAPON_ENCHANTS, WORLD_BUFFS } from '../data/consumables';
import { DUNGEON_FLOORS, RARE_SPAWN_POOL } from '../data/floors';
import { RELIC_ITEMS } from '../data/items';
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
  pickRoomTemplate,
  type ChasmPit,
  type DestructibleProp,
  type HazardPool,
  type SolidBlock,
  type SpikeTrap,
} from './roomTemplates';

export const STAGE_W = 960;
export const STAGE_H = 540;
export const GRID_SIZE = 7;
export const START_GX = 3;
export const START_GY = 3;

export type RoomKind = 'start' | 'combat' | 'treasure' | 'shop' | 'boss' | 'secret' | 'cursed' | 'event';
export type Dir = 'N' | 'S' | 'E' | 'W';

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
    | 'relic'
    | 'trinket'
    | 'consumable'
    | 'shop_heart'
    | 'shop_shield'
    | 'shop_bombs'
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
    | 'boss_rush_relic';
  value?: number;
  cost?: number;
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
}

export interface FloorRoom {
  gx: number;
  gy: number;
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
  solids: SolidBlock[];
  pits: ChasmPit[];
  spikes: SpikeTrap[];
  pools: HazardPool[];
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
}

let genId = 100;
export function nextGenId(): number {
  return ++genId;
}

function keyOf(gx: number, gy: number): string {
  return `${gx},${gy}`;
}

type StandardRarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

function rollTargetRarity(preferHighTier: boolean, luckRank: number): StandardRarity {
  // Higher tiers are dramatically rarer; Relic Appraisal gently nudges upper tiers
  let wLeg: number;
  let wEpic: number;
  let wRare: number;
  let wUnc: number;

  if (preferHighTier) {
    // Bosses, Secret Vaults, Silver-Dragon Rares, Darkmoon & Blood Altar
    wLeg = 0.065 + luckRank * 0.008;
    wEpic = 0.195 + luckRank * 0.014;
    wRare = 0.36;
    wUnc = Math.max(0.16, 0.27 - luckRank * 0.01);
  } else {
    // Standard Treasure Rooms, Goblin Shops, Ironbound Chests & Room Clears
    wLeg = 0.02 + luckRank * 0.006;
    wEpic = 0.08 + luckRank * 0.012;
    wRare = 0.18 + luckRank * 0.012;
    wUnc = Math.max(0.24, 0.32 - luckRank * 0.01);
  }

  const r = gameRng.next();
  if (r < wLeg) return 'Legendary';
  if (r < wLeg + wEpic) return 'Epic';
  if (r < wLeg + wEpic + wRare) return 'Rare';
  if (r < wLeg + wEpic + wRare + wUnc) return 'Uncommon';
  return 'Common';
}

export function rollRelic(
  ownedIds: Set<string>,
  classId: ClassId,
  specId?: string | null,
  preferTierOrEpic = false,
  poolFilter?: 'old_god' | 'cathedral' | 'tier_set'
): RelicItemDef {
  let pool: RelicItemDef[];
  if (poolFilter === 'old_god' || poolFilter === 'cathedral') {
    pool = RELIC_ITEMS.filter((r) => r.pool === poolFilter && !ownedIds.has(r.id));
    if (pool.length === 0) pool = RELIC_ITEMS.filter((r) => r.pool === poolFilter);
    return gameRng.pick(pool);
  }

  if (poolFilter === 'tier_set') {
    pool = RELIC_ITEMS.filter((r) => r.pool === 'tier_set' && r.classId === classId && !ownedIds.has(r.id));
    if (pool.length === 0) pool = RELIC_ITEMS.filter((r) => r.pool === 'tier_set' && r.classId === classId);
    return gameRng.pick(pool);
  }

  // Build eligible unowned Universal + Exalted Faction + Crafted Masterwork pool
  const unownedUniversal = RELIC_ITEMS.filter(
    (r) =>
      !ownedIds.has(r.id) &&
      ((r.pool === 'standard' && !r.classId) ||
        (r.pool === 'faction_exalted' && r.factionId && saveStore.isFactionExalted(r.factionId)) ||
        (r.pool === 'profession_craft' && r.professionCraftId && saveStore.hasProfessionCraft(r.professionCraftId)))
  );

  // Build eligible unowned Class / Spec / Tier / Class-Unlock pool
  const unownedForClass = RELIC_ITEMS.filter((r) => {
    if (ownedIds.has(r.id)) return false;
    if (r.classId !== classId) return false;
    if (r.pool === 'class_unlock') return saveStore.isRelicUnlocked(r.id);
    if (r.pool === 'spec_relic') return Boolean(specId && r.specId === specId);
    return r.pool === 'class_core' || r.pool === 'tier_set';
  });

  const luckRank = saveStore.getUpgradeRank('relic_appraisal');
  const targetRarity = rollTargetRarity(preferTierOrEpic, luckRank);

  // Clean fallback order if a rolled rarity bucket has been exhausted
  const fallbackOrder: StandardRarity[] =
    targetRarity === 'Legendary'
      ? ['Legendary', 'Epic', 'Rare', 'Uncommon', 'Common']
      : targetRarity === 'Epic'
      ? ['Epic', 'Rare', 'Uncommon', 'Common', 'Legendary']
      : targetRarity === 'Rare'
      ? ['Rare', 'Uncommon', 'Epic', 'Common', 'Legendary']
      : targetRarity === 'Uncommon'
      ? ['Uncommon', 'Common', 'Rare', 'Epic', 'Legendary']
      : ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

  for (const tier of fallbackOrder) {
    const classTier = unownedForClass.filter((r) => r.rarity === tier);
    const uniTier = unownedUniversal.filter((r) => r.rarity === tier);

    if (classTier.length === 0 && uniTier.length === 0) continue;

    // For Common & Uncommon (or when only universal exists), pick from universal pool;
    // for Rare / Epic / Legendary, blend ~58% Class/Spec/Tier with ~42% Universal Classic Relics!
    if (classTier.length > 0 && (uniTier.length === 0 || gameRng.next() < (preferTierOrEpic ? 0.62 : 0.56))) {
      if (specId) {
        const specMatch = classTier.filter((r) => r.pool === 'spec_relic' || r.pool === 'tier_set');
        if (specMatch.length > 0 && gameRng.next() < 0.72) {
          return gameRng.pick(specMatch);
        }
      }
      return gameRng.pick(classTier);
    }

    if (uniTier.length > 0) {
      return gameRng.pick(uniTier);
    }
  }

  // Ultimate fallback if almost every unowned relic in the game has been collected
  pool =
    unownedUniversal.length > 0
      ? unownedUniversal
      : RELIC_ITEMS.filter(
          (r) =>
            r.pool === 'standard' ||
            (r.classId === classId &&
              (r.pool === 'class_core' || r.pool === 'tier_set' || (specId && r.specId === specId)))
        );
  return gameRng.pick(pool);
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
  const spdMult = (isElite ? 1.14 : 1) * speedScale;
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
  loopCount = 0
): { rooms: Map<string, FloorRoom>; floorEvent: FloorEventId } {
  // Boss Rush mode OR 2-room Endgame Raid Lair (Onyxia / C'Thun): Antechamber Prep -> Superboss Arena!
  if (runConfig.difficulty === 'boss_rush' || floor.roomCount <= 2) {
    return { rooms: generateBossRushFloor(floor, ownedRelicIds, runConfig, specId, loopCount), floorEvent: 'none' };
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

  const rem3 = rem2.filter((c) => c !== shopCoord);
  const cursedCoord =
    rem3.length >= 2 && (floor.floorNumber >= 2 || gameRng.next() < 0.5)
      ? rem3.find((c) => c.deg === 1) ?? rem3[rem3.length - 1]
      : undefined;

  // Special Event Room (Darkmoon Faire / Enchanting Anvil / Disenchanter / Ally Rescue) on Floors I+!
  const rem4 = rem3.filter((c) => c !== cursedCoord);
  const eventCoord =
    rem4.length >= 2 ? rem4.find((c) => c.deg === 1) ?? rem4[rem4.length - 1] : undefined;

  // Blood Moon bonus Relic Vault!
  const rem5 = rem4.filter((c) => c !== eventCoord);
  const bonusVaultCoord =
    floorEvent === 'blood_moon' && rem5.length >= 2 ? rem5[rem5.length - 1] : undefined;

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
    } else if (cursedCoord && c.gx === cursedCoord.gx && c.gy === cursedCoord.gy) {
      kind = 'cursed';
      name = 'Cursed Bounty Vault';
    } else if (eventCoord && c.gx === eventCoord.gx && c.gy === eventCoord.gy) {
      kind = 'event';
      name = 'Azeroth Encounter';
    } else {
      combatIdx++;
    }

    const room: FloorRoom = {
      gx: c.gx,
      gy: c.gy,
      kind,
      name,
      templateLabel: '',
      visited: kind === 'start',
      known: kind === 'start',
      cleared: kind === 'start' || kind === 'treasure' || kind === 'shop' || kind === 'event',
      isAmbush: false,
      waveNumber: 1,
      doors: { N: false, S: false, E: false, W: false },
      secretWalls: { N: false, S: false, E: false, W: false },
      solids: [],
      pits: [],
      spikes: [],
      pools: [],
      props: [],
      enemies: [],
      wave2Enemies: [],
      pickups: [],
    };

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
      runConfig.curses
    );
    if (room.kind === 'combat') combatRooms.push(room);
    rooms.set(keyOf(c.gx, c.gy), room);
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
      STAGE_W / 2,
      STAGE_H / 2,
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

  // Iconic Leeroy Jenkins Whelp Rookery Ambush! (18% chance on Floors II-VII)
  const leeroyPool = combatRooms.filter((r) => !r.templateLabel.startsWith('★'));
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
        speed: 142,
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
      speed: 138,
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

  // Inject 1-2 Bombable Runic Tinted Rocks per floor (Isaac-style cracked glowing blue rocks -> bomb for Ward/Bombs/Loot!)
  const rockHostRooms = gameRng.shuffle(
    Array.from(rooms.values()).filter((r) => r.kind === 'combat' || r.kind === 'start' || r.kind === 'treasure')
  );
  const rockCount = Math.min(rockHostRooms.length, floor.floorNumber >= 3 ? 2 : 1);
  for (let ri = 0; ri < rockCount; ri++) {
    const rHost = rockHostRooms[ri];
    const rx = rHost.kind === 'start' ? 175 : ri % 2 === 0 ? 158 : 802;
    const ry = rHost.kind === 'start' ? 392 : ri % 2 === 0 ? 148 : 392;
    rHost.props.push({
      id: nextGenId(),
      x: rx,
      y: ry,
      radius: 17,
      hp: 999, // Immune to normal shots — MUST be bombed!
      kind: 'tinted_rock',
      hitFlash: 0,
    });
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
          speed: 146,
          boltColor: '#facc15',
        },
        STAGE_W / 2,
        STAGE_H / 2,
        false
      )
    );
    targetRoom.templateLabel = `${targetRoom.templateLabel} · LOOT RUNNER!`;
  }

  // Spawn 1 Classic World Buff Shrine in a random combat room (after clearing or in start/event)!
  if (combatRooms.length > 0 && (floor.floorNumber >= 2 || gameRng.next() < 0.65)) {
    const buffRoom = gameRng.pick(combatRooms);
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

  // Wire normal doors
  for (const room of rooms.values()) {
    room.doors.N = rooms.has(keyOf(room.gx, room.gy - 1));
    room.doors.S = rooms.has(keyOf(room.gx, room.gy + 1));
    room.doors.E = rooms.has(keyOf(room.gx + 1, room.gy));
    room.doors.W = rooms.has(keyOf(room.gx - 1, room.gy));
  }

  // Place 1 Bombable Secret Room adjacent to a non-boss room behind a Cracked Stone Wall!
  const hostPool = gameRng.shuffle(
    Array.from(rooms.values()).filter((r) => r.kind === 'combat' || r.kind === 'start')
  );
  let placedSecret = false;
  for (const host of hostPool) {
    if (placedSecret) break;
    for (const [dx, dy, dirToSecret, dirBack] of gameRng.shuffle(dirs)) {
      const sx = host.gx + dx;
      const sy = host.gy + dy;
      if (sx < 0 || sx >= GRID_SIZE || sy < 0 || sy >= GRID_SIZE) continue;
      if (rooms.has(keyOf(sx, sy))) continue;

      const secretRelic = rollRelic(usedRelicIds, runConfig.classId, specId, true);
      usedRelicIds.add(secretRelic.id);
      const secretRoom: FloorRoom = {
        gx: sx,
        gy: sy,
        kind: 'secret',
        name: 'Hidden Treasure Cache',
        templateLabel: 'SECRET ROOM',
        visited: false,
        known: false,
        cleared: true,
        isAmbush: false,
        waveNumber: 1,
        doors: { N: false, S: false, E: false, W: false },
        secretWalls: { N: false, S: false, E: false, W: false },
        solids: [],
        pits: [],
        spikes: [],
        pools: [],
        props: [
          { id: nextGenId(), x: 240, y: 185, radius: 16, hp: 5, kind: 'crate', hitFlash: 0 },
          { id: nextGenId(), x: 720, y: 185, radius: 16, hp: 5, kind: 'crate', hitFlash: 0 },
        ],
        enemies: [],
        wave2Enemies: [],
        pickups: [
          { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 - 10, kind: 'relic', relic: secretRelic, bobPhase: 0 },
          { id: nextGenId(), x: STAGE_W / 2 - 110, y: STAGE_H / 2 + 20, kind: 'gold', value: 7, bobPhase: 1 },
          { id: nextGenId(), x: STAGE_W / 2 + 110, y: STAGE_H / 2 + 20, kind: 'bomb', value: 2, bobPhase: 2 },
        ],
      };
      secretRoom.doors[dirBack] = true;
      host.secretWalls[dirToSecret] = true;
      rooms.set(keyOf(sx, sy), secretRoom);
      placedSecret = true;
      break;
    }
  }

  for (const [ox, oy] of dirs) {
    const r = rooms.get(keyOf(START_GX + ox, START_GY + oy));
    if (r && r.kind !== 'secret') r.known = true;
  }

  return { rooms, floorEvent };
}

function generateBossRushFloor(
  floor: DungeonFloorDef,
  ownedRelicIds: Set<string>,
  runConfig: RunConfig,
  specId?: string | null,
  loopCount = 0
): Map<string, FloorRoom> {
  const mult = getDifficultyMultipliers(runConfig, loopCount);
  const rooms = new Map<string, FloorRoom>();
  const usedRelicIds = new Set(ownedRelicIds);

  const isRaidLair = runConfig.difficulty !== 'boss_rush' && floor.roomCount <= 2;
  const prepRoom: FloorRoom = {
    gx: START_GX,
    gy: START_GY,
    kind: 'shop',
    name: isRaidLair ? `${floor.name} — Raid Antechamber` : `Blackrock Gauntlet — Prep (${floor.roman})`,
    templateLabel: isRaidLair ? 'ENDGAME RAID PREP' : 'BOSS RUSH STAGING',
    visited: true,
    known: true,
    cleared: true,
    isAmbush: false,
    waveNumber: 1,
    doors: { N: true, S: false, E: false, W: false },
    secretWalls: { N: false, S: false, E: false, W: false },
    solids: [],
    pits: [],
    spikes: [],
    pools: [],
    props: [],
    enemies: [],
    wave2Enemies: [],
    pickups: [],
  };
  restockShopRoom(prepRoom, usedRelicIds, runConfig.classId, specId, undefined, runConfig.raceId, runConfig.challengeId, runConfig.curses);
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

  const bossRoom: FloorRoom = {
    gx: START_GX,
    gy: START_GY - 1,
    kind: 'boss',
    name: floor.boss.name,
    templateLabel: 'BOSS RUSH ARENA',
    visited: false,
    known: true,
    cleared: false,
    isAmbush: false,
    waveNumber: 1,
    doors: { N: false, S: true, E: false, W: false },
    secretWalls: { N: false, S: false, E: false, W: false },
    solids: [],
    pits: [],
    spikes: [],
    pools: [],
    props: [],
    enemies: [],
    wave2Enemies: [],
    pickups: [],
  };
  populateProceduralRoom(bossRoom, floor, usedRelicIds, new Set(), mult, runConfig.classId, specId, runConfig.raceId, runConfig.challengeId, runConfig.curses);

  rooms.set(keyOf(START_GX, START_GY), prepRoom);
  rooms.set(keyOf(START_GX, START_GY - 1), bossRoom);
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

  const room: FloorRoom = {
    gx: START_GX,
    gy: START_GY,
    kind: 'start',
    name: 'Ironforge Hall of Arms',
    templateLabel: 'TRAINING GROUNDS · LIVE DPS & PARRY TEST',
    visited: true,
    known: true,
    cleared: true,
    isAmbush: false,
    waveNumber: 1,
    doors: { N: false, S: false, E: false, W: false },
    secretWalls: { N: false, S: false, E: false, W: false },
    solids: [],
    pits: [],
    spikes: [],
    pools: [],
    props: [],
    enemies: [dummy, parryTurret],
    wave2Enemies: [],
    pickups,
  };

  const rooms = new Map<string, FloorRoom>();
  rooms.set(keyOf(START_GX, START_GY), room);
  return rooms;
}

export function restockShopRoom(
  room: FloorRoom,
  ownedRelicIds: Set<string>,
  classId: ClassId,
  specId?: string | null,
  currentTrinketId?: string,
  raceId?: string,
  challengeId?: string,
  curses?: RaidCurseId[]
): void {
  const isIronman = challengeId === 'chal_ironman';
  const cartelRank = isIronman ? 0 : saveStore.getUpgradeRank('cartel_discount');
  const argentDisc = !isIronman && saveStore.getFactionRank('argent_dawn') >= 1 ? 0.05 : 0;
  const thoriumDisc = !isIronman && saveStore.getFactionRank('thorium_brotherhood') >= 3 ? 0.05 : 0;
  const inflation = curses?.includes('curse_inflation') ? 1.5 : 1;
  const discount = Math.max(0.65, (raceId === 'human' ? 0.85 : 1) * (1 - cartelRank * 0.06 - argentDisc - thoriumDisc)) * inflation;
  const price = (base: number) => Math.max(5, Math.round(base * discount));
  const shopRelic = rollRelic(ownedRelicIds, classId, specId, false);
  const trinket = rollTrinket(currentTrinketId);
  const includePotion = gameRng.next() < 0.35;

  const items: RoomPickup[] = [];
  if (!isIronman && challengeId !== 'chal_hardcore') {
    items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_heart', cost: price(10), bobPhase: 0 });
  }
  items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_bombs', cost: price(7), value: 2, bobPhase: 0.6 });
  if (includePotion) {
    const potion = rollConsumable();
    items.push({ id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_consumable', cost: price(potion.shopCost), consumable: potion, bobPhase: 1.2 });
  }
  items.push(
    { id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_trinket', cost: price(trinket.shopCost), trinket, bobPhase: 1.8 },
    { id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_relic', cost: price(shopRelic.shopCost), relic: shopRelic, bobPhase: 2.4 },
    { id: nextGenId(), x: 0, y: STAGE_H / 2 + 26, kind: 'shop_craft', cost: price(14), bobPhase: 3.0 }
  );

  // Evenly space across shop floor with clean horizontal breathing room!
  const span = items.length === 6 ? 560 : 520;
  const startX = STAGE_W / 2 - span / 2;
  const step = span / Math.max(1, items.length - 1);
  items.forEach((it, idx) => {
    it.x = Math.round(startX + idx * step);
  });
  room.pickups = items;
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
  curses?: RaidCurseId[]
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
          cost: Math.max(6, Math.round(9 * fullDisc)),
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
    const relic = rollRelic(usedRelicIds, classId, specId, false);
    usedRelicIds.add(relic.id);
    room.solids = [
      { x: 350, y: 185, w: 38, h: 38, kind: 'pillar' },
      { x: 572, y: 185, w: 38, h: 38, kind: 'pillar' },
      { x: 350, y: 317, w: 38, h: 38, kind: 'pillar' },
      { x: 572, y: 317, w: 38, h: 38, kind: 'pillar' },
    ];
    room.pickups.push({
      id: nextGenId(),
      x: STAGE_W / 2,
      y: STAGE_H / 2,
      kind: 'relic',
      relic,
      bobPhase: 0,
    });
    if (gameRng.next() < 0.45) {
      room.pickups.push({
        id: nextGenId(),
        x: 180,
        y: 160,
        kind: 'locked_chest',
        bobPhase: 1,
      });
    }
    return;
  }

  if (room.kind === 'shop') {
    room.props.push(
      { id: nextGenId(), x: 185, y: 165, radius: 16, hp: 6, kind: 'crate', hitFlash: 0 },
      { id: nextGenId(), x: 775, y: 165, radius: 16, hp: 6, kind: 'crate', hitFlash: 0 }
    );
    restockShopRoom(room, usedRelicIds, classId, specId, undefined, raceId, challengeId, curses);
    return;
  }

  if (room.kind === 'cursed') {
    room.templateLabel = 'ELITE BOUNTY';
    room.solids = [
      { x: 280, y: 180, w: 42, h: 42, kind: 'pillar' },
      { x: 638, y: 318, w: 42, h: 42, kind: 'pillar' },
    ];
    room.props.push({ id: nextGenId(), x: 480, y: 270, radius: 16, hp: 5, kind: 'keg', hitFlash: 0 });
    const champTpl = gameRng.pick(floor.enemyPool);
    const guardTpl = gameRng.pick(floor.enemyPool);
    const thirdTpl = gameRng.pick(floor.enemyPool);
    room.enemies.push(
      createEnemyFromTemplate(champTpl, 480, 170, true, mult.enemyHp * 1.35, mult.enemySpeed),
      createEnemyFromTemplate(thirdTpl, 480, 370, true, mult.enemyHp * 1.2, mult.enemySpeed),
      createEnemyFromTemplate(guardTpl, 250, 355, false, mult.enemyHp * 1.15, mult.enemySpeed),
      createEnemyFromTemplate(guardTpl, 710, 185, false, mult.enemyHp * 1.15, mult.enemySpeed)
    );
    return;
  }

  if (room.kind === 'boss') {
    room.templateLabel = floor.secretWing ? 'SECRET RAID BOSS' : 'BOSS ARENA';
    room.solids = [
      { x: 246, y: 174, w: 44, h: 44, kind: 'pillar' },
      { x: 670, y: 174, w: 44, h: 44, kind: 'pillar' },
      { x: 246, y: 322, w: 44, h: 44, kind: 'pillar' },
      { x: 670, y: 322, w: 44, h: 44, kind: 'pillar' },
    ];
    if (floor.floorNumber >= 5) {
      room.pools = [
        { x: 205, y: 270, rx: 42, ry: 44, damagesPlayer: floor.floorNumber >= 7 },
        { x: 755, y: 270, rx: 42, ry: 44, damagesPlayer: floor.floorNumber >= 7 },
      ];
    }
    if (floor.floorNumber === 2 || floor.floorNumber === 8) {
      room.props.push(
        { id: nextGenId(), x: 345, y: 270, radius: 16, hp: 6, kind: 'keg', hitFlash: 0 },
        { id: nextGenId(), x: 615, y: 270, radius: 16, hp: 6, kind: 'keg', hitFlash: 0 }
      );
    }

    const bossHp = Math.round(floor.boss.hp * mult.bossHp);
    room.enemies.push({
      id: nextGenId(),
      name: floor.boss.name,
      sprite: floor.boss.sprite,
      behavior: 'boss',
      isBoss: true,
      isElite: false,
      flying: floor.floorNumber === 5 || floor.floorNumber >= 8,
      x: STAGE_W / 2 + 90,
      y: STAGE_H / 2,
      vx: 0,
      vy: 0,
      facingX: -1,
      facingY: 0,
      radius: floor.floorNumber >= 8 ? 36 : 30,
      hp: bossHp,
      maxHp: bossHp,
      speed: floor.boss.speed * mult.enemySpeed,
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
    });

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

  // Combat room with unique template
  const tpl = pickRoomTemplate(Math.min(8, floor.floorNumber), usedTemplates);
  room.templateLabel = tpl.label;
  room.solids = tpl.solids.map((s) => ({ ...s }));
  room.pits = tpl.pits.map((p) => ({ ...p }));
  room.spikes = tpl.spikes.map((sp) => ({ ...sp }));
  room.pools = tpl.pools.map((pl) => ({
    ...pl,
    damagesPlayer: pl.damagesPlayer || floor.poolTheme === 'lava' || floor.poolTheme === 'acid' || floor.poolTheme === 'frost',
  }));
  room.props = tpl.props.map((pr, idx) => {
    let kind: DestructibleProp['kind'] = pr.kind;
    if (pr.kind === 'keg') {
      if (floor.decorStyle === 'volcanic') kind = 'magma_vent';
      else if (idx % 2 === 1 && gameRng.next() < 0.5) kind = 'fel_brazier';
    } else if (pr.kind === 'crate') {
      if ((floor.decorStyle === 'cathedral' || floor.decorStyle === 'crypt') && gameRng.next() < 0.55) {
        kind = 'scarlet_urn';
      } else if (
        (floor.decorStyle === 'academy' || floor.decorStyle === 'burning' || floor.decorStyle === 'temple') &&
        gameRng.next() < 0.55
      ) {
        kind = 'plague_crate';
      } else if (idx === 0 && gameRng.next() < 0.4) {
        kind = 'frost_crystal';
      }
    }
    return {
      id: nextGenId(),
      x: pr.x,
      y: pr.y,
      radius: 16,
      hp: kind === 'keg' || kind === 'magma_vent' ? 5 : 6,
      kind,
      hitFlash: 0,
    };
  });

  // Interactive Spike Disable Switch in spike rooms!
  if (room.spikes.length > 0 && gameRng.next() < 0.6) {
    room.pickups.push({
      id: nextGenId(),
      x: 162,
      y: 386,
      kind: 'switch_plate',
      bobPhase: 0,
    });
  }

  // Occasional Gathering Node (~12% per combat room so 1 upgrade = ~2-3 full runs!), Locked Chest, or Arcane Tome!
  const cornerRoll = gameRng.next();
  if (cornerRoll < 0.12) {
    room.pickups.push({
      id: nextGenId(),
      x: 786,
      y: 150,
      kind: 'gather_node',
      nodeKind: gameRng.pick(['ore', 'herb', 'crystal'] as const),
      bobPhase: 0.4,
    });
  } else if (cornerRoll < 0.28) {
    room.pickups.push({
      id: nextGenId(),
      x: 786,
      y: 386,
      kind: 'locked_chest',
      bobPhase: 0.8,
    });
  } else if (cornerRoll < 0.41) {
    room.pickups.push({
      id: nextGenId(),
      x: 786,
      y: 150,
      kind: 'arcane_tome',
      bobPhase: 1.2,
    });
  }

  const spawnPoints = gameRng.shuffle(tpl.spawns);
  const wave1Count = Math.min(7, 3 + Math.floor((floor.floorNumber + 1) * 0.58));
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
      speed: 158,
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

  return {
    gx: START_GX,
    gy: START_GY,
    kind: 'event',
    name: 'Darkmoon Faire — Secret Island Pavilion',
    templateLabel: 'RARE PORTAL · DARKMOON FAIRE',
    visited: true,
    known: true,
    cleared: true,
    isAmbush: false,
    waveNumber: 1,
    isDarkmoonPocket: true,
    eventKind: 'darkmoon',
    portalOpen: true,
    doors: { N: false, S: false, E: false, W: false },
    secretWalls: { N: false, S: false, E: false, W: false },
    solids: [],
    pits: [],
    spikes: [],
    pools: [],
    props: [
      { id: nextGenId(), x: 165, y: 155, radius: 16, hp: 5, kind: 'scarlet_urn', hitFlash: 0 },
      { id: nextGenId(), x: 795, y: 155, radius: 16, hp: 5, kind: 'scarlet_urn', hitFlash: 0 },
    ],
    enemies: [],
    wave2Enemies: [],
    pickups: [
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
        cost: Math.max(6, Math.round(8 * fullDisc)),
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
    ],
  };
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

  return {
    gx: START_GX,
    gy: START_GY,
    kind: 'boss',
    name: 'Gurubashi Arena — Boss Rush Gauntlet',
    templateLabel: 'BOSS RUSH · PICK 1 OF 4 RELICS TO BEGIN!',
    visited: true,
    known: true,
    cleared: true,
    isAmbush: false,
    waveNumber: 1,
    bossIntroShown: true,
    isBossRushArena: true,
    bossRushWave: 0,
    portalOpen: false,
    doors: { N: false, S: false, E: false, W: false },
    secretWalls: { N: false, S: false, E: false, W: false },
    solids: [
      { x: 230, y: 170, w: 42, h: 42, kind: 'pillar' },
      { x: 688, y: 170, w: 42, h: 42, kind: 'pillar' },
      { x: 230, y: 328, w: 42, h: 42, kind: 'pillar' },
      { x: 688, y: 328, w: 42, h: 42, kind: 'pillar' },
    ],
    pits: [],
    spikes: [],
    pools: [],
    props: [
      { id: nextGenId(), x: 162, y: 270, radius: 16, hp: 5, kind: 'keg', hitFlash: 0 },
      { id: nextGenId(), x: 798, y: 270, radius: 16, hp: 5, kind: 'keg', hitFlash: 0 },
    ],
    enemies: [],
    wave2Enemies: [],
    pickups: picks,
  };
}
