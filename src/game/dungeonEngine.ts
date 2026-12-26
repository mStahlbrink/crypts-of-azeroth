import { biomeFromDecorStyle, sfx } from '../audio/sfx';
import { ARTIFACTS, ARTIFACT_MAP } from '../data/artifacts';
import { CHALLENGE_MAP } from '../data/challenges';
import { CONSUMABLES, WEAPON_ENCHANTS, WORLD_BUFFS } from '../data/consumables';
import { RAID_CURSE_MAP } from '../data/curses';
import { FACTION_MAP, getFactionForDungeon } from '../data/factions';
import { ALL_DUNGEON_FLOORS, ALT_DUNGEON_FLOORS, DUNGEON_FLOORS, RAID_LAIR_FLOORS } from '../data/floors';
import { getRelicById, NAMED_SYNERGIES, PASSIVE_RELIC_ITEMS, RELIC_ITEMS, TIER_SETS } from '../data/items';
import { getUnlockedStartingBrews, getUnlockedStartingEnchants, REAGENT_META } from '../data/professions';
import { RACE_MAP } from '../data/races';
import { getSpecsForClass } from '../data/specs';
import { rollTalentChoices, TALENTS } from '../data/talents';
import { TRANSFORMATION_MAP, TRANSFORMATIONS } from '../data/transformations';
import { formatKeyCode, saveStore } from '../state/saveStore';
import type {
  ActiveTrinketDef,
  ArtifactDef,
  ArtifactId,
  AttackStyle,
  ClassDefinition,
  ClassSpecDef,
  ConsumableDef,
  DungeonFloorDef,
  EnchantDef,
  FamiliarKind,
  FloorEventId,
  ItemEffects,
  OrbitalKind,
  ReagentBag,
  ReagentId,
  RelicItemDef,
  RunConfig,
  SavedRunSnapshot,
  SaygeFortuneChoice,
  TalentDef,
  TierSetId,
  TransformationId,
  WorldBuffDef,
} from '../types/game';
import {
  buildPlainMechanicDetails,
  buildStatOnlyTokens,
  CONSUMABLE_QUALITATIVE,
  formatEffectsQualitative,
  formatRelicHoverText,
  type StatToken,
  WORLD_BUFF_QUALITATIVE,
} from '../utils/qualitativeText';
import { gameRng, generateRandomSeed } from '../utils/rng';
import {
  buildDarkmoonPocketRoom,
  buildGurubashiBossRushRoom,
  createEnemyFromTemplate,
  generateProceduralFloor,
  generateTrainingGroundsFloor,
  getDifficultyMultipliers,
  GRID_SIZE,
  nextGenId,
  rebuildFloorDoorLists,
  restockShopRoom,
  rollActiveRelic,
  rollConsumable,
  rollRelic,
  STAGE_H,
  STAGE_W,
  START_GX,
  START_GY,
  type Dir,
  type FloorRoom,
  type RollPoolOptions,
  type RoomEnemy,
  type RoomKind,
  type RoomPickup,
} from './floorGenerator';
import { executeIsaacActive } from './isaacActiveEngine';
import { rollIsaacCoin, rollIsaacHeart, rollIsaacRoomClearAward } from './isaacDropTables';
import { getRarityColor, getRelicIconDataUrl, getRelicItemSprite } from './itemSprites';
import type { ChasmPit, SolidBlock } from './roomTemplates';
import { getCompanionSprite, getEnemySprite, getHeroSprite, getIconSprite } from './sprites';

export { STAGE_W, STAGE_H, GRID_SIZE };

const FLOOR_LEFT = 108;
const FLOOR_RIGHT = 852;
const FLOOR_TOP = 98;
const FLOOR_BOTTOM = 442;
const DOOR_HALF_SPAN = 34;

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  originX: number;
  originY: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  style:
    | AttackStyle
    | 'enemy_bolt'
    | 'boss_bolt'
    | 'boomerang_axe'
    | 'sawblade'
    | 'venom_glob'
    | 'meat_hook_proj'
    | 'web_glob';
  color: string;
  traveled: number;
  maxRange: number;
  age: number;
  boomerang?: boolean;
  splitAfter?: number;
  dropsWeb?: boolean;
  hookSourceId?: number;
  pierce: boolean;
  homing: boolean;
  bouncesLeft: number;
  chainLightning: boolean;
  burn: boolean;
  chill: boolean;
  crit: boolean;
  spin: number;
  isSplitShard?: boolean;
  explosive?: boolean;
  isArcaneRing?: boolean;
  isLobbedCluster?: boolean;
  radiantHalo?: boolean;
  spectral?: boolean;
  orbital?: boolean;
  orbitAngle?: number;
  orbitRadius?: number;
  proptosis?: boolean;
  lumpOfCoal?: boolean;
  baseRadius?: number;
  baseDamage?: number;
  overkillCarry?: boolean;
  isScarab?: boolean;
  trackDeadEye?: boolean;
  landedHit?: boolean;
  ringTickTimer?: number;
  haloTickTimer?: number;
  skillCastId?: number;
  hitIds: Set<number>;
}

interface ActiveBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
  halo?: boolean;
}

interface TelegraphZone {
  x: number;
  y: number;
  radius: number;
  timer: number;
  maxTimer: number;
  kind: 'bomb' | 'meteor' | 'holy_pillar' | 'void_zone' | 'player_bomb' | 'mortar';
  color: string;
  damagesEnemies?: boolean;
  customDmg?: number;
  skillCastId?: number;
}

interface TempPuddle {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  sanguine?: boolean;
  web?: boolean;
  friendlyPoison?: boolean;
}

interface BossBeam {
  x: number;
  y: number;
  angle: number;
  angularVel: number;
  count: number;
  warnTimer: number;
  activeTimer: number;
  length: number;
  color: string;
  coreColor: string;
  width: number;
  followBossId?: number;
}

interface BossHazard {
  kind: 'dust_devil' | 'lava_wave' | 'death_rune' | 'ring_prison' | 'dash_line' | 'gravity_vortex' | 'steam_vent';
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  x2?: number;
  y2?: number;
  radius: number;
  maxRadius?: number;
  gapAngle?: number;
  gapWidth?: number;
  timer: number;
  maxTimer: number;
  color: string;
  bossId?: number;
  warnTimer?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface LightningArc {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface FloorPortal {
  id: number;
  x: number;
  y: number;
  color: string;
  secondaryColor: string;
  label: string;
  sublabel: string;
  isRarePortal?: boolean;
  action:
    | 'descend_main'
    | 'descend_alt'
    | 'descend_naxx'
    | 'descend_onyxia'
    | 'descend_cthun'
    | 'victory_mc'
    | 'victory_raid'
    | 'endless_loop'
    | 'enter_boss_rush'
    | 'enter_darkmoon'
    | 'descend_after_darkmoon';
}

const SAYGE_FORTUNES: SaygeFortuneChoice[] = [
  {
    id: 'sayge_might',
    prompt: 'A fallen paladin offers you a cursed greatsword in the crypt...',
    label: 'Take the blade by force — power decides fate.',
    buffName: "Sayge's Dark Fortune of Damage",
    description: '+POWER · +CRIT · Permanent Run Blessing',
    color: '#ef4444',
  },
  {
    id: 'sayge_agility',
    prompt: 'A fallen paladin offers you a cursed greatsword in the crypt...',
    label: 'Slip past in the shadows and strike swiftly.',
    buffName: "Sayge's Dark Fortune of Agility",
    description: '+CAST SPEED · +MOVE SPEED · Permanent Run Blessing',
    color: '#38bdf8',
  },
  {
    id: 'sayge_stamina',
    prompt: 'A goblin merchant drops a glowing relic beside a chasm...',
    label: 'Shield the merchant first — endure every blow.',
    buffName: "Sayge's Dark Fortune of Stamina",
    description: '+MAX HEALTH · +HEAL · +SHIELD · Permanent Run Blessing',
    color: '#4ade80',
  },
  {
    id: 'sayge_fortune',
    prompt: 'A goblin merchant drops a glowing relic beside a chasm...',
    label: 'Strike a sharp bargain and claim your cut.',
    buffName: "Sayge's Dark Fortune of Wealth",
    description: '+GOLD · +REROLL · +CRIT · Darkmoon Card',
    color: '#facc15',
  },
];

const BOSS_RUSH_TIME_LIMIT_SEC = 480; // 8 minutes to reach & clear Floor IV Boss for Gurubashi Boss Rush!

const CLASS_DASH_NAMES: Record<string, string> = {
  warrior: 'Heroic Charge',
  mage: 'Arcane Sidestep',
  hunter: 'Disengage',
  rogue: 'Shadow Roll',
  priest: 'Angelic Feather',
  warlock: 'Demonic Step',
  paladin: 'Steed Burst',
  shaman: 'Ghost Lunge',
  druid: 'Cat Pounce',
  kage: 'Flash Step',
};

interface Companion {
  kind: 'wolf' | 'fel_imp' | 'totem' | 'kage_clone' | 'ally_npc' | 'target_dummy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  attackTimer: number;
  life: number;
  frenzyTimer: number;
  label?: string;
}

interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  soulHp: number;
  gold: number;
  bombs: number;
  rerolls: number;
  materials: number;
  moveSpeed: number;
  damage: number;
  fireDelay: number;
  projectileSpeed: number;
  range: number;
  critChance: number;
  cooldownMult: number;
  extraShots: number;
  spreadShots: number;
  pierce: boolean;
  homing: boolean;
  bounce: boolean;
  chainLightning: boolean;
  burn: boolean;
  chill: boolean;
  lifesteal: boolean;
  orbitalWisp: boolean;
  thornsNova: boolean;
  splitOnHit: boolean;
  explosiveShots: boolean;
  executeBonus: boolean;
  berserkLowHp: boolean;
  freezeOnCrit: boolean;
  vampiricNova: boolean;
  coinPower: boolean;
  dashShockwave: boolean;
  orbitingBlades: boolean;
  poisonCloud: boolean;
  backstabCrit: boolean;
  glassCannon: boolean;
  soulMagnet: boolean;
  doubleCastChance: number;
  // Isaac-Inspired Composable Mechanics & Transformations
  felBeam: boolean;
  arcaneRing: boolean;
  lobbedCluster: boolean;
  radiantHalo: boolean;
  boomerangShots: boolean;
  orbitalShots: boolean;
  spectralShots: boolean;
  tractorBeam: boolean;
  soyMilk: boolean;
  polyphemus: boolean;
  proptosis: boolean;
  lumpOfCoal: boolean;
  deadEye: boolean;
  epiphora: boolean;
  crownOfLight: boolean;
  flight: boolean;
  roomShield: boolean;
  roomShieldReady: boolean;
  bulletDeflectWisp: boolean;
  deflectWispX: number;
  deflectWispY: number;
  deflectWispCd: number;
  rockBottom: boolean;
  peakStats: { damage: number; fireDelay: number; moveSpeed: number; critChance: number; range: number };
  sacredOrb: boolean;
  chaosPool: boolean;
  pyromaniac: boolean;
  mirrorFamiliar: boolean;
  sadBombs: boolean;
  scatterBombs: boolean;
  scarabSwarm: boolean;
  shopCashback: boolean;
  plagueTrail: boolean;
  plagueTrailTimer: number;
  stompCrush: boolean;
  conjoinedVolley: boolean;
  deadEyeStacks: number;
  epiphoraRamp: number;
  lastFireClock: number;
  soulMagnetKills: number;
  projectileScale: number;
  petDamageMult: number;
  resourceGainMult: number;
  lifestealKills: number;
  undeadKills: number;
  absorbCharges: number;
  cheatDeathCharges: number;
  flaskActive: boolean;
  mongooseActive: boolean;
  noggenBuff: 'none' | 'tiny' | 'skeleton';
  freeActionTimer: number;
  swiftnessTimer: number;
  mightyRageTimer: number;
  skullDoomTimer: number;

  invulnTimer: number;
  entryGraceTimer: number;
  divineShieldTimer: number;
  vanishTimer: number;
  giantTimer: number;
  fireCooldown: number;
  skillCooldown: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashTimer: number;
  dashVx: number;
  dashVy: number;
  parryCritReady: boolean;
  dashParriedThisDash: boolean;
  dingFlashTimer: number;
  facingX: number;
  facingY: number;
  walkPhase: number;
  shotCounter: number;
  poolHurtAccum: number;

  classMeter: number;
  classMeterMax: number;
  eclipsePhase: 'lunar' | 'solar';
  eclipseShots: number;

  activeSpec: ClassSpecDef | null;
  trinket: ActiveTrinketDef | null;
  trinketCharge: number;
  activeItem: RelicItemDef | null;
  activeTimedTimer: number;
  jarHearts: number;
  prayerHalf: boolean;
  blackHeartCount: number;
  roomBonusDamage: number;
  roomFlight: boolean;
  roomHoming: boolean;
  roomStomp: boolean;
  unicornRampageTimer: number;
  stillTimer: number;
  taurusTimer: number;
  taurusRampageTimer: number;
  damageScaleMult: number;
  luck: number;
  shotSpeedMult: number;
  momKnife: boolean;
  techLaser: boolean;
  drFetus: boolean;
  epicFetus: boolean;
  ludovico: boolean;
  monstroLung: boolean;
  chocolateMilk: boolean;
  ipecac: boolean;
  antiGravity: boolean;
  cursedEye: boolean;
  deathsTouch: boolean;
  tripleShot: boolean;
  quadShot: boolean;
  twentyTwenty: boolean;
  threeDollarBill: boolean;
  threeDollarRoomMod: string;
  wafer: boolean;
  stopWatch: boolean;
  brokenWatch: boolean;
  roomWatchMode: 'normal' | 'slow' | 'fast';
  gnawedLeaf: boolean;
  midasTouch: boolean;
  goatHead: boolean;
  steamSale: boolean;
  humbleBundle: boolean;
  bogoBombs: boolean;
  moreOptions: boolean;
  compassReveal: '' | 'layout' | 'icons' | 'secrets' | 'all';
  fearShots: boolean;
  charmShots: boolean;
  knockbackUp: boolean;
  holyWater: boolean;
  onHitBursts: string[];
  bombMods: Set<string>;
  batteryMods: Set<string>;
  contactDamage: number;
  blackCandle: boolean;
  hiveMind: boolean;
  bffs: boolean;
  missingNo: boolean;
  championBelt: boolean;
  contractBelow: boolean;
  trinityShield: boolean;
  infamyBlock: boolean;
  hostHat: boolean;
  taurusRamp: boolean;
  consumable: ConsumableDef | null;
  weaponEnchant: EnchantDef | null;
  worldBuffs: { def: WorldBuffDef; hitsLeft: number }[];

  consecrationTimer: number;
  consecrationX: number;
  consecrationY: number;
  whirlwindTimer: number;
  crusaderWingsTimer: number;
  recklessTimer: number;
  smokeBombTimer: number;
  smokeBombX: number;
  smokeBombY: number;
  novaRingTimer: number;
  novaRingColor: string;
  orbitalAngle: number;
}

export interface HoveredItemInfo {
  id: number;
  name: string;
  rarity: string;
  color: string;
  iconDataUrl?: string;
  isActiveItem?: boolean;
  activeChargeLabel?: string;
  affinityLabel: string;
  description: string;
  statTokens?: StatToken[];
  plainDetails?: string[];
  tierSet?: {
    name: string;
    bonusName: string;
    bonusDescription: string;
    ownedCount: number;
    needed: number;
    fullBonusName?: string;
    fullBonusDescription?: string;
    fullNeeded?: number;
    color: string;
    alreadyOwned: boolean;
  };
  transformations?: {
    id: TransformationId;
    name: string;
    color: string;
    ownedCount: number;
    needed: number;
    description: string;
    plainSummary: string;
    statTokens: StatToken[];
    alreadyOwned: boolean;
  }[];
  costLabel?: string;
  canAfford: boolean;
  inRange: boolean;
  actionHint: string;
  stageXPct: number;
  stageYPct: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  soulHp: number;
  gold: number;
  bombs: number;
  rerolls: number;
  materials: number;
  loopCount: number;
  raceName: string;
  raceTrait: string;
  floorEventLabel: string | null;
  floorNumber: number;
  floorTotal: number;
  floorLabel: string;
  roomName: string;
  roomSubTag: string;
  roomKind: RoomKind;
  difficultyLabel: string;
  affixes: string[];
  curses: string[];
  renownMultPct: number;
  runSeed: string;
  isTrainingMode: boolean;
  forgedArtifact: { id: ArtifactId; name: string; shortName: string; description: string; color: string } | null;
  artifactQuest: { name: string; pieceName: string; color: string } | null;
  dpsMetrics: { dps: number; peakCrit: number; critRatePct: number; parries: number };
  canFastTravel: boolean;
  specName: string | null;
  specColor: string | null;
  trinketName: string | null;
  trinketCharge: number;
  trinketMaxCharge: number;
  trinketColor: string;
  activeItemId: string | null;
  activeItemIcon: string | null;
  activeTimedPct: number | null;
  activeOneTime: boolean;
  activeIsInstant: boolean;
  blackHeartCount: number;
  consumableName: string | null;
  consumableColor: string;
  consumableDesc: string;
  enchantName: string | null;
  enchantColor: string;
  worldBuffs: { shortName: string; hitsLeft: number; color: string }[];
  absorbCharges: number;
  cheatDeathCharges: number;
  bossPhaseBanner: { text: string; portrait: string; color: string } | null;
  keyLabels: {
    interact: string;
    bomb: string;
    trinket: string;
    consumable: string;
    reroll: string;
    dash: string;
  };
  dashName: string;
  dashCooldown: number;
  dashMaxCooldown: number;
  parryCritReady: boolean;
  rareHp: number;
  rareMaxHp: number;
  rareName: string;
  rareSubtitle: string;
  challengeName: string | null;
  challengeBadge: string | null;
  victoryTitle: string;
  skillName: string;
  skillIconId: string;
  skillColor: string;
  skillDesc: string;
  skillCooldown: number;
  skillMaxCooldown: number;
  mechanicLabel: string;
  mechanicValue: string;
  mechanicPct: number;
  mechanicColor: string;
  bossHp: number;
  bossMaxHp: number;
  bossName: string;
  bossSubtitle: string;
  bossIntro: {
    bossName: string;
    bossSubtitle: string;
    bossPortrait: string;
    floorName: string;
    accentColor: string;
  } | null;
  hoveredItem: HoveredItemInfo | null;
  minimap: {
    gx: number;
    gy: number;
    roomId: number;
    shape: import('./roomTemplates').RoomShape;
    visited: boolean;
    known: boolean;
    cleared: boolean;
    current: boolean;
    kind: RoomKind;
    mergeN?: boolean;
    mergeS?: boolean;
    mergeE?: boolean;
    mergeW?: boolean;
  }[];
  relicBanner: string | null;
  collectedRelics: { id: string; name: string; summary: string; rarity: string; color: string }[];
  collectedTalents: { id: string; name: string; description: string; color: string }[];
  activeTierSets: {
    name: string;
    bonusName: string;
    count: number;
    needed: number;
    fullBonusName?: string;
    fullNeeded?: number;
    color: string;
  }[];
  activeTransformations: {
    id: TransformationId;
    name: string;
    subtitle: string;
    description: string;
    color: string;
    count: number;
    needed: number;
    active: boolean;
  }[];
  activeSynergies: { name: string; desc: string; color: string }[];
  liveStats: {
    damage: number;
    fireRate: number;
    moveSpeed: number;
    critPct: number;
    range: number;
    skillCd: number;
    speedIsaac: number;
    tears: number;
    damageExact: number;
    rangeIsaac: number;
    shotSpeed: number;
    luck: number;
    devilChancePct: number;
    angelChancePct: number;
  };
  difficulty: RunConfig['difficulty'];
  hasHolyMantle: boolean;
  talentChoices: TalentDef[];
  specChoices: ClassSpecDef[];
  saygeChoices: SaygeFortuneChoice[];
  runReagents: ReagentBag;
  saygeFortune: { name: string; color: string } | null;
  darkmoonCards: number;
  darkmoonDeckForged: boolean;
  runElapsedSec: number;
  bossRushEligible: boolean;
  bossRushWaveInfo: string | null;
  nextFloorName: string;
  runStats: {
    floorReached: number;
    roomsCleared: number;
    enemiesSlain: number;
    flawlessRooms: number;
    bossesSlain: number;
    itemsCollected: number;
    naxxCleared: boolean;
  };
  outcome: 'playing' | 'paused' | 'spec_select' | 'talent_draft' | 'sayge_fortune' | 'victory' | 'defeat';
}

export class DungeonEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private heroClass: ClassDefinition;
  private runConfig: RunConfig;
  private onHudUpdate: (snap: HudSnapshot) => void;

  private bgCache = new Map<string, HTMLImageElement>();
  private floorIndex = 0;
  private loopCount = 0;
  private runSeed = '';
  private currentUseAlt = false;
  private pendingAltPath = false;
  private pendingRaidLair: 'none' | 'onyxia' | 'cthun' = 'none';
  private activeRaidLair: 'none' | 'onyxia' | 'cthun' = 'none';
  private demoBombRegenTimer = 0;
  private cthunBeam = { active: false, warn: 0, timer: 0, angle: 0, dir: 1, originX: STAGE_W / 2, originY: STAGE_H / 2 };
  private onyxiaEggs: { x: number; y: number; hatched: boolean }[] = [];
  private stomachActive = false;
  private stomachDone = false;
  private savedCthunBoss: RoomEnemy | null = null;
  private cthunVulnerableTimer = 0;
  private kelIceZones: { x: number; y: number; r: number }[] = [];
  private artifactParts: Partial<Record<ArtifactId, number>> = {};
  private forgedArtifact: ArtifactDef | null = null;
  private sulfurasHitCounter = 0;
  private damageLog: { t: number; dmg: number }[] = [];
  private peakCrit = 0;
  private totalParries = 0;
  private totalShotsHit = 0;
  private totalCrits = 0;
  private floorEvent: FloorEventId = 'none';
  private hitStopTimer = 0;
  private bossPhaseBanner: { text: string; portrait: string; color: string; timer: number } | null = null;
  private floorDef: DungeonFloorDef = DUNGEON_FLOORS[0];

  private rooms = new Map<string, FloorRoom>();
  private currentGx = START_GX;
  private currentGy = START_GY;
  private roomDamageTaken = 0;
  private roomClock = 0;
  private volcanicTimer = 4.0;
  private bossIntroTimer = 0;

  private player: PlayerState;
  private companions: Companion[] = [];
  private projectiles: Projectile[] = [];
  private zones: TelegraphZone[] = [];
  private tempPuddles: TempPuddle[] = [];
  private particles: Particle[] = [];
  private arcs: LightningArc[] = [];
  private activeBeams: ActiveBeam[] = [];
  private bossBeams: BossBeam[] = [];
  private bossHazards: BossHazard[] = [];
  private texts: FloatingText[] = [];
  private skillCastSeq = 0;
  private skillCastHits = new Map<string, number>();

  private ownedRelics: RelicItemDef[] = [];
  private ownedRelicIds = new Set<string>();
  private seenRelicIds = new Set<string>();
  private touchedTransformItems = new Map<TransformationId, Set<string>>();
  private familiars: {
    kind: FamiliarKind;
    x: number;
    y: number;
    vx: number;
    vy: number;
    cd: number;
    color: string;
    floorTemp?: boolean;
    roomCount: number;
    bumCount: number;
  }[] = [];
  private orbitals: {
    kind: OrbitalKind;
    angle: number;
    radius: number;
    color: string;
    dmg: number;
    blocksBullets: boolean;
    speed: number;
  }[] = [];
  private ludovicoOrb: { x: number; y: number; vx: number; vy: number; tickCd: number } | null = null;
  private ownedTalents: TalentDef[] = [];
  private pickedTalentIds = new Set<string>();
  private activatedTierSets = new Set<TierSetId>();
  private activatedFullTierSets = new Set<TierSetId>();
  private activeTransformations = new Set<TransformationId>();
  private skippedVaultFloors = 0;
  private triggeredSynergies = new Set<string>();
  private pendingTalents: TalentDef[] = [];
  private pendingSpecs: ClassSpecDef[] = [];
  private runReagents: ReagentBag = { thoriumOre: 0, blackLotus: 0, arcaneDust: 0 };
  private saygeFortuneId: string | null = null;
  private darkmoonCards = 0;
  private darkmoonDeckForged = false;
  private runElapsedSec = 0;
  private runOldGodDeals = 0;
  private sacrificeBlessingBonus = 0;
  private sacrificeStepCd = 0;
  private doorBumpToastCd = 0;
  private bossRushCompletedThisRun = false;
  private pendingSaygeChoices: SaygeFortuneChoice[] = [];

  private keys = new Set<string>();
  private mouseDown = false;
  private mouseInCanvas = false;
  private screenMouseX = STAGE_W / 2;
  private screenMouseY = STAGE_H / 2;
  private mouseX = STAGE_W / 2;
  private mouseY = STAGE_H / 2;
  private camX = 0;
  private camY = 0;
  private lastHoveredId: number | null = null;

  private rafId = 0;
  private lastTs = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private cinematicShakeTimer = 0;
  private cinematicShakeDuration = 0;
  private cinematicShakeIntensity = 0;
  private lightFlashAlpha = 0;
  private lightFlashColor = '#fef08a';
  private bossLightShift = 0;
  private bossLightColor = '#c084fc';
  private portalShockwaves: { x: number; y: number; radius: number; maxRadius: number; color: string; alpha: number }[] = [];
  private roomFade = 0;
  private relicBanner: string | null = null;
  private relicBannerTimer = 0;
  private hudSyncAccum = 0;

  private outcome: HudSnapshot['outcome'] = 'playing';
  private runStats = {
    floorReached: 1,
    roomsCleared: 0,
    enemiesSlain: 0,
    flawlessRooms: 0,
    bossesSlain: 0,
    itemsCollected: 0,
    naxxCleared: false,
  };

  constructor(
    canvas: HTMLCanvasElement,
    heroClass: ClassDefinition,
    runConfig: RunConfig,
    onHudUpdate: (snap: HudSnapshot) => void,
    resumeSnapshot?: SavedRunSnapshot
  ) {
    this.canvas = canvas;
    this.canvas.width = STAGE_W;
    this.canvas.height = STAGE_H;
    this.ctx = canvas.getContext('2d')!;
    this.heroClass = heroClass;
    this.runConfig = runConfig;
    this.onHudUpdate = onHudUpdate;

    this.runSeed =
      resumeSnapshot?.runSeed ??
      (runConfig.customSeed?.trim().toUpperCase() || generateRandomSeed());
    gameRng.setSeed(this.runSeed);

    for (const f of ALL_DUNGEON_FLOORS) {
      if (!this.bgCache.has(f.bgImage)) {
        const img = new Image();
        img.src = f.bgImage;
        this.bgCache.set(f.bgImage, img);
      }
    }

    this.player = this.createPlayer();
    if (!resumeSnapshot && this.player.weaponEnchant) {
      this.applyEffects(this.player.weaponEnchant.effects);
    }
    this.spawnPermanentCompanion();

    if (runConfig.trainingMode) {
      this.floorDef = DUNGEON_FLOORS[0];
      this.rooms = generateTrainingGroundsFloor(heroClass.id);
      this.currentGx = START_GX;
      this.currentGy = START_GY;
      this.player.x = 240;
      this.player.y = STAGE_H / 2 + 10;
      this.relicBanner = 'IRONFORGE TRAINING GROUNDS — TEST SPECS [F], DPS METER & PARRY [SHIFT]!';
      this.relicBannerTimer = 4.2;
      sfx.setMusicMode('dungeon', 'mine');
    } else if (resumeSnapshot) {
      this.restoreFromSnapshot(resumeSnapshot);
      this.loadFloor(resumeSnapshot.floorIndex, resumeSnapshot.useAltPath, resumeSnapshot.activeRaidLair, true);
      this.relicBanner = `RESUMED RUN · SEED ${this.runSeed} · FLOOR ${this.floorDef.roman}`;
      this.relicBannerTimer = 3.8;
    } else if (runConfig.difficulty === 'boss_rush') {
      // Boss Rush starts with Spec selection + 2 Starter Passive Relics + 15g (exact Isaac Shop Relic price)!
      this.player.gold += 15;
      for (let i = 0; i < 2; i++) {
        const passivePool = PASSIVE_RELIC_ITEMS.filter((r) => !this.ownedRelicIds.has(r.id));
        const rel = passivePool.length > 0 ? gameRng.pick(passivePool) : rollRelic(this.ownedRelicIds, heroClass.id, null, false);
        this.ownedRelics.push(rel);
        this.ownedRelicIds.add(rel.id);
        this.seenRelicIds.add(rel.id);
        this.recordTransformItem(rel);
        this.applyEffects(rel.effects);
        saveStore.recordRelicDiscovery(rel.id, rel.tierSetId);
      }
      this.loadFloor(0);
      this.pendingSpecs = getSpecsForClass(heroClass.id);
      this.outcome = 'spec_select';
    } else {
      this.loadFloor(0);
    }
    this.bindInputs();

    if (!runConfig.trainingMode && !resumeSnapshot) {
      saveStore.recordStat('runsStarted', 1);
      saveStore.recordStat('deepestFloor', 1);
    }
    this.emitHud();
  }

  private renownMult(): number {
    return 1 + (this.runConfig.curses?.length ?? 0) * 0.2 + this.loopCount * 0.35;
  }

  private awardScaledRenown(base: number): number {
    if (this.runConfig.trainingMode) return 0;
    const total = Math.max(1, Math.round(base * this.renownMult()));
    saveStore.awardBonusRenown(total);
    return total;
  }

  private saveMidRunSnapshot(): void {
    if (this.runConfig.trainingMode || this.outcome === 'victory' || this.outcome === 'defeat') return;
    const p = this.player;
    const snap: SavedRunSnapshot = {
      version: 1,
      savedAt: new Date().toISOString(),
      runConfig: this.runConfig,
      runSeed: this.runSeed,
      floorIndex: this.floorIndex,
      loopCount: this.loopCount,
      activeRaidLair: this.activeRaidLair,
      useAltPath: this.currentUseAlt,
      hp: p.hp,
      maxHp: p.maxHp,
      soulHp: p.soulHp,
      gold: p.gold,
      bombs: p.bombs,
      rerolls: p.rerolls,
      materials: p.materials,
      activeSpecId: p.activeSpec?.id ?? null,
      darkmoonCards: this.darkmoonCards,
      darkmoonDeckForged: this.darkmoonDeckForged,
      saygeFortuneId: this.saygeFortuneId,
      runElapsedSec: Math.round(this.runElapsedSec),
      bossRushCompletedThisRun: this.bossRushCompletedThisRun,
      trinketId: p.activeItem?.id ?? null,
      trinketCharge: p.trinketCharge,
      consumableId: p.consumable?.id ?? null,
      enchantId: p.weaponEnchant?.id ?? null,
      worldBuffs: p.worldBuffs.map((w) => ({ id: w.def.id, hitsLeft: w.hitsLeft })),
      ownedRelicIds: this.ownedRelics.map((r) => r.id),
      ownedTalentIds: this.ownedTalents.map((t) => t.id),
      artifactParts: { ...this.artifactParts },
      forgedArtifactId: this.forgedArtifact?.id ?? null,
      runStats: { ...this.runStats },
    };
    saveStore.saveMidRun(snap);
  }

  private restoreFromSnapshot(snap: SavedRunSnapshot): void {
    const p = this.player;
    this.loopCount = snap.loopCount;
    this.runStats = { ...snap.runStats };
    this.artifactParts = { ...(snap.artifactParts ?? {}) };
    this.darkmoonCards = snap.darkmoonCards ?? 0;
    this.darkmoonDeckForged = Boolean(snap.darkmoonDeckForged);
    this.saygeFortuneId = snap.saygeFortuneId ?? null;
    this.runElapsedSec = snap.runElapsedSec ?? 0;
    this.bossRushCompletedThisRun = Boolean(snap.bossRushCompletedThisRun);

    if (snap.activeSpecId) {
      const sp = getSpecsForClass(this.heroClass.id).find((s) => s.id === snap.activeSpecId) ?? null;
      if (sp) {
        p.activeSpec = sp;
        this.applyEffects(sp.effects);
      }
    }
    for (const rid of snap.ownedRelicIds ?? []) {
      const rel = getRelicById(rid);
      if (rel) {
        this.ownedRelics.push(rel);
        this.ownedRelicIds.add(rel.id);
        this.seenRelicIds.add(rel.id);
        this.applyEffects(rel.effects);
      }
    }
    for (const tid of snap.ownedTalentIds ?? []) {
      const tal = TALENTS.find((t) => t.id === tid);
      if (tal) {
        this.ownedTalents.push(tal);
        this.pickedTalentIds.add(tal.id);
        this.applyEffects(tal.effects);
      }
    }
    if (snap.enchantId) {
      const enc = WEAPON_ENCHANTS.find((e) => e.id === snap.enchantId) ?? null;
      if (enc) {
        p.weaponEnchant = enc;
        this.applyEffects(enc.effects);
      }
    }
    if (snap.forgedArtifactId && ARTIFACT_MAP[snap.forgedArtifactId]) {
      this.forgedArtifact = ARTIFACT_MAP[snap.forgedArtifactId];
      this.applyEffects(this.forgedArtifact.effects);
    }
    this.checkTierSets();
    this.checkTransformations();

    p.maxHp = snap.maxHp;
    p.hp = Math.max(1, Math.min(snap.maxHp, snap.hp));
    p.soulHp = snap.soulHp;
    p.gold = snap.gold;
    p.bombs = snap.bombs;
    p.rerolls = snap.rerolls;
    p.materials = snap.materials;
    p.activeItem = snap.trinketId ? getRelicById(snap.trinketId) ?? null : null;
    p.trinket = p.activeItem
      ? {
          id: p.activeItem.id,
          name: p.activeItem.name,
          description: p.activeItem.activeUsage ?? p.activeItem.summary,
          color: p.activeItem.color,
          roomCharges: p.activeItem.activeCharge ?? 3,
          shopCost: p.activeItem.shopCost,
        }
      : null;
    p.trinketCharge = snap.trinketCharge;
    p.consumable = snap.consumableId ? CONSUMABLES.find((c) => c.id === snap.consumableId) ?? null : null;
    p.worldBuffs = (snap.worldBuffs ?? [])
      .map((wb) => {
        const def = WORLD_BUFFS.find((d) => d.id === wb.id);
        return def ? { def, hitsLeft: wb.hitsLeft } : null;
      })
      .filter((x): x is { def: WorldBuffDef; hitsLeft: number } => Boolean(x));
  }

  fastTravelTo(gx: number, gy: number): void {
    if (this.outcome !== 'playing' || this.bossIntroTimer > 0) return;
    if (this.runConfig.curses?.includes('curse_no_map')) return;
    const cur = this.currentRoom();
    if (!cur.cleared) {
      sfx.locked();
      this.addText(this.player.x, this.player.y - 28, 'CLEAR ROOM TO FAST-TRAVEL!', '#f87171');
      return;
    }
    const target = this.rooms.get(this.keyOf(gx, gy));
    if (!target || !target.visited || !target.cleared || target.roomId === cur.roomId) return;

    const targetCell = target.occupiedCells[0] ?? { gx, gy };
    this.enterRoom(targetCell.gx, targetCell.gy, target.safeCenterX, target.safeCenterY);
    sfx.pickup();
    this.spawnParticles(this.player.x, this.player.y, '#5eead4', 24, 155);
    this.addText(this.player.x, this.player.y - 32, `FAST TRAVEL: ${target.name.toUpperCase()}`, '#5eead4');
    this.emitHud();
  }

  disenchantRelic(relicId: string): void {
    const idx = this.ownedRelics.findIndex((r) => r.id === relicId);
    if (idx < 0) return;
    const rel = this.ownedRelics[idx];
    this.ownedRelics.splice(idx, 1);

    // Cleanly reverse flat/multiplier stat bonuses so disenchanting cannot be exploited
    const eff = rel.effects;
    const p = this.player;
    if (eff.damageFlat) p.damage = Math.max(1.2, p.damage - eff.damageFlat);
    if (eff.damageMult) p.damage = Math.max(1.2, p.damage / eff.damageMult);
    if (eff.fireDelayMult) p.fireDelay = Math.min(0.65, p.fireDelay / eff.fireDelayMult);
    if (eff.moveSpeedFlat) p.moveSpeed = Math.max(165, p.moveSpeed - eff.moveSpeedFlat);
    if (eff.rangeFlat) p.range = Math.max(80, p.range - eff.rangeFlat);
    if (eff.critChance) p.critChance = Math.max(0.05, p.critChance - eff.critChance);
    if (eff.maxHearts) {
      p.maxHp = Math.max(2, p.maxHp - eff.maxHearts * 2);
      p.hp = Math.min(p.hp, p.maxHp);
    }

    const hasExtraction = this.hasCraft('ench_arcane_extraction');
    const goldYield = hasExtraction ? 5 : 3;
    const dustYield = 1 + (hasExtraction && gameRng.next() < 0.35 ? 1 : 0);
    p.gold += goldYield;
    this.bankReagent('arcaneDust', dustYield);
    sfx.disenchant();
    this.relicBanner = `DISENCHANTED ${rel.name.toUpperCase()} → +${goldYield}g & +${dustYield} ARCANE DUST (BANKED)!`;
    this.relicBannerTimer = 3.2;
    this.emitHud();
  }

  private hasCraft(craftId: string): boolean {
    return this.runConfig.challengeId !== 'chal_ironman' && saveStore.hasProfessionCraft(craftId);
  }

  private bankReagent(id: ReagentId, qty = 1, x?: number, y?: number): void {
    if (this.runConfig.trainingMode || qty <= 0) return;
    saveStore.addReagent(id, qty);
    this.runReagents[id] = (this.runReagents[id] ?? 0) + qty;
    if (x !== undefined && y !== undefined) {
      const meta = REAGENT_META[id];
      this.addText(x, y - 24, `+${qty} ${meta.name.toUpperCase()} (BANKED)`, meta.color);
    }
  }

  notifySettingsChanged(): void {
    this.emitHud();
  }

  selectSaygeFortune(choiceId: string): void {
    if (this.outcome !== 'sayge_fortune') return;
    const choice = SAYGE_FORTUNES.find((c) => c.id === choiceId);
    if (!choice) return;
    this.saygeFortuneId = choice.id;
    const p = this.player;
    if (choice.id === 'sayge_might') {
      p.damage *= 1.15;
      p.critChance = Math.min(0.85, p.critChance + 0.05);
    } else if (choice.id === 'sayge_agility') {
      p.fireDelay = Math.max(0.11, p.fireDelay * 0.86);
      p.moveSpeed = Math.min(365, p.moveSpeed + 18);
    } else if (choice.id === 'sayge_stamina') {
      p.maxHp += 4;
      p.hp = Math.min(p.maxHp, p.hp + 4);
      p.soulHp = Math.min(10, p.soulHp + 4);
    } else if (choice.id === 'sayge_fortune') {
      p.gold += 7;
      p.rerolls += 1;
      p.critChance = Math.min(0.85, p.critChance + 0.08);
      this.grantDarkmoonCard();
    }
    this.pendingSaygeChoices = [];
    this.outcome = 'playing';
    sfx.secretReveal();
    this.spawnParticles(p.x, p.y, choice.color, 30, 185);
    this.relicBanner = `${choice.buffName.toUpperCase()}!`;
    this.relicBannerTimer = 4.2;
    this.emitHud();
  }

  private grantDarkmoonCard(): void {
    if (this.darkmoonDeckForged) {
      this.player.gold += 8;
      this.addText(this.player.x, this.player.y - 34, 'EXTRA DARKMOON CARD: +8g!', '#facc15');
      return;
    }
    this.darkmoonCards += 1;
    if (this.darkmoonCards >= 2) {
      this.darkmoonDeckForged = true;
      const deckRelic = getRelicById('darkmoon_deck_greatness');
      if (deckRelic) {
        this.grantRelic(deckRelic);
      } else {
        this.player.damage += 1.4;
        this.player.critChance = Math.min(0.85, this.player.critChance + 0.14);
        this.player.soulHp = Math.min(10, this.player.soulHp + 4);
      }
      sfx.legendaryBeam();
      this.relicBanner = '★ ASSEMBLED: DARKMOON DECK: GREATNESS!!';
      this.relicBannerTimer = 4.8;
    } else {
      this.addText(this.player.x, this.player.y - 36, 'DARKMOON CARD (1/2) — FIND 1 MORE!', '#c084fc');
    }
  }

  private rollArtifactPartDrop(): { artifactId: ArtifactId; partIndex: 1 | 2 } | null {
    if (this.forgedArtifact || this.runConfig.trainingMode) return null;
    // If player already has Part 1 of an Artifact, prioritize completing it with Part 2!
    for (const art of ARTIFACTS) {
      if ((this.artifactParts[art.id] ?? 0) === 1) {
        return { artifactId: art.id, partIndex: 2 };
      }
    }
    const pick = gameRng.pick(ARTIFACTS);
    return { artifactId: pick.id, partIndex: 1 };
  }

  private createPlayer(): PlayerState {
    const s = this.heroClass.stats;
    const id = this.heroClass.id;
    const race = this.runConfig.raceId;
    const chal = this.runConfig.challengeId;
    const ironman = chal === 'chal_ironman';
    const upg = (u: Parameters<typeof saveStore.getUpgradeRank>[0]) => (ironman ? 0 : saveStore.getUpgradeRank(u));

    const goldRank = upg('goblin_bribe');
    const bombRank = upg('sapper_satchel');
    const diceRank = upg('fateweaver_dice');
    const vitRank = upg('titan_vitality');
    const fortRank = upg('ironforge_fortitude');
    const whetRank = upg('whetstone_edge');
    const swiftRank = upg('swift_reflexes');
    const critRank = upg('keen_instinct');
    const cdRank = upg('arcane_cadence');
    const petRank = upg('beast_tamer');
    const strideRank = upg('swift_strider');
    const ankhRank = upg('soulstone_pact');
    const kitRank = upg('starter_trinket');
    const starterActive = kitRank >= 1 ? rollActiveRelic() : null;
    const starterTrinket = starterActive
      ? {
          id: starterActive.id,
          name: starterActive.name,
          description: starterActive.activeUsage ?? starterActive.summary,
          color: starterActive.color,
          roomCharges: starterActive.activeCharge ?? 3,
          shopCost: starterActive.shopCost,
        }
      : null;
    const starterConsumable = kitRank >= 2 ? rollConsumable() : null;

    const fragileCurse = this.runConfig.curses?.includes('curse_fragile') ? 2 : 0;
    const alchMaxHp = this.hasCraft('alch_herbalist_satchel') ? 2 : 0;
    const rawMaxHp = Math.max(2, s.maxHearts * 2 + (race === 'tauren' ? 1 : 0) + fortRank + alchMaxHp - fragileCurse);
    const maxHp = chal === 'chal_hardcore' ? 2 : rawMaxHp;
    const argentSoul = !ironman && saveStore.getFactionRank('argent_dawn') >= 2 ? 1 : 0;
    const thoriumBomb = !ironman && saveStore.getFactionRank('thorium_brotherhood') >= 1 ? 1 : 0;
    const zandalarCrit = !ironman && saveStore.getFactionRank('zandalar_tribe') >= 3 ? 0.05 : 0;
    const cenarionSpeed = !ironman && saveStore.getFactionRank('cenarion_circle') >= 1 ? 10 : 0;
    const cenarionCd = !ironman && saveStore.getFactionRank('cenarion_circle') >= 3 ? 0.92 : 1;

    // Permanent Out-of-Run Professions Hall Upgrades!
    const bsPower = (this.hasCraft('bs_sharpening_stone') ? 0.25 : 0) + (this.hasCraft('bs_arcanite_reaper') ? 0.4 : 0);
    const bsShield = this.hasCraft('bs_thorium_plating') ? 2 : 0;
    const bsCrit = this.hasCraft('bs_lionheart_helm') ? 0.04 : 0;
    const enchHaste = this.hasCraft('ench_starter_master') ? 0.94 : 1;
    const engBombs = this.hasCraft('eng_sapper_belt') ? 2 : 0;
    const engDice = this.hasCraft('eng_sapper_belt') ? 1 : 0;

    const saveData = saveStore.getData();
    const allowedEnchants = ironman ? [] : getUnlockedStartingEnchants(saveData.professionUnlocks ?? []);
    const startEnchant =
      !ironman && saveData.startingEnchant !== 'none' && allowedEnchants.includes(saveData.startingEnchant)
        ? WEAPON_ENCHANTS.find((e) => e.id === saveData.startingEnchant) ?? null
        : null;
    const allowedBrews = ironman ? [] : getUnlockedStartingBrews(saveData.professionUnlocks ?? []);
    const startBrew =
      !ironman && saveData.startingBrew !== 'none' && allowedBrews.includes(saveData.startingBrew)
        ? CONSUMABLES.find((c) => c.id === saveData.startingBrew) ?? null
        : null;

    const startSoul =
      chal === 'chal_hardcore' ? 0 : (s.startingSoulHearts ?? 0) + vitRank + (race === 'dwarf' ? 2 : 0) + argentSoul + bsShield;
    const baseMove = (s.moveSpeed + (race === 'night_elf' ? 14 : 0) + strideRank * 8 + cenarionSpeed) * (chal === 'chal_chrono' ? 1.4 : 1);
    const baseDelay =
      s.fireDelay *
      (race === 'troll' ? 0.92 : 1) *
      Math.max(0.75, 1 - swiftRank * 0.04) *
      enchHaste *
      (chal === 'chal_chrono' ? 0.68 : 1);

    return {
      x: STAGE_W / 2,
      y: STAGE_H / 2,
      vx: 0,
      vy: 0,
      radius: race === 'gnome' ? 12.5 : 15,
      hp: maxHp,
      maxHp,
      soulHp: Math.min(10, startSoul),
      gold: goldRank,
      bombs: chal === 'chal_demo' ? 5 : 1 + bombRank + thoriumBomb + engBombs,
      rerolls: diceRank + (race === 'gnome' ? 1 : 0) + engDice,
      materials: 0,
      moveSpeed: Math.min(375, baseMove),
      damage: s.damage + (race === 'orc' ? 0.4 : 0) + whetRank * 0.18 + bsPower,
      fireDelay: Math.max(0.11, baseDelay),
      projectileSpeed: s.projectileSpeed,
      range: s.range,
      critChance:
        (id === 'kage' ? 0.12 : id === 'rogue' ? 0.1 : 0.05) +
        (race === 'gnome' ? 0.08 : 0) +
        critRank * 0.03 +
        zandalarCrit +
        bsCrit,
      cooldownMult: Math.max(0.68, (1 - cdRank * 0.05) * cenarionCd),
      extraShots: 0,
      spreadShots: chal === 'chal_brood' ? 1 : 0,
      pierce: id === 'warrior' || id === 'kage' || chal === 'chal_brood',
      homing: false,
      bounce: false,
      chainLightning: false,
      burn: false,
      chill: id === 'mage',
      lifesteal: false,
      orbitalWisp: false,
      thornsNova: false,
      splitOnHit: false,
      explosiveShots: false,
      executeBonus: false,
      berserkLowHp: false,
      freezeOnCrit: false,
      vampiricNova: false,
      coinPower: false,
      dashShockwave: false,
      orbitingBlades: false,
      poisonCloud: false,
      backstabCrit: false,
      glassCannon: false,
      soulMagnet: false,
      doubleCastChance: 0,
      felBeam: false,
      arcaneRing: false,
      lobbedCluster: false,
      radiantHalo: false,
      boomerangShots: false,
      orbitalShots: false,
      spectralShots: false,
      tractorBeam: false,
      soyMilk: false,
      polyphemus: false,
      proptosis: false,
      lumpOfCoal: false,
      deadEye: false,
      epiphora: false,
      crownOfLight: false,
      flight: false,
      roomShield: false,
      roomShieldReady: false,
      bulletDeflectWisp: false,
      deflectWispX: STAGE_W / 2 - 42,
      deflectWispY: STAGE_H / 2 - 22,
      deflectWispCd: 0,
      rockBottom: false,
      peakStats: {
        damage: s.damage + (race === 'orc' ? 0.4 : 0) + whetRank * 0.18 + bsPower,
        fireDelay: Math.max(0.11, baseDelay),
        moveSpeed: Math.min(375, baseMove),
        critChance:
          (id === 'kage' ? 0.12 : id === 'rogue' ? 0.1 : 0.05) +
          (race === 'gnome' ? 0.08 : 0) +
          critRank * 0.03 +
          zandalarCrit +
          bsCrit,
        range: s.range,
      },
      sacredOrb: false,
      chaosPool: false,
      pyromaniac: false,
      mirrorFamiliar: false,
      sadBombs: false,
      scatterBombs: false,
      scarabSwarm: false,
      shopCashback: false,
      plagueTrail: false,
      plagueTrailTimer: 0,
      stompCrush: false,
      conjoinedVolley: false,
      deadEyeStacks: 0,
      epiphoraRamp: 0,
      lastFireClock: -10,
      soulMagnetKills: 0,
      projectileScale: 1,
      petDamageMult: 1 + petRank * 0.18 + (chal === 'chal_menagerie' ? 2.0 : 0),
      resourceGainMult: 1,
      lifestealKills: 0,
      undeadKills: 0,
      absorbCharges: 0,
      cheatDeathCharges: ankhRank,
      flaskActive: false,
      mongooseActive: false,
      noggenBuff: 'none',
      freeActionTimer: 0,
      swiftnessTimer: 0,
      mightyRageTimer: 0,
      skullDoomTimer: 0,

      invulnTimer: 0,
      entryGraceTimer: 0,
      divineShieldTimer: 0,
      vanishTimer: 0,
      giantTimer: 0,
      fireCooldown: 0,
      skillCooldown: 0,
      dashCooldown: 0,
      dashMaxCooldown: 2.3,
      dashTimer: 0,
      dashVx: 0,
      dashVy: 0,
      parryCritReady: false,
      dashParriedThisDash: false,
      dingFlashTimer: 0,
      facingX: 0,
      facingY: 1,
      walkPhase: 0,
      shotCounter: 0,
      poolHurtAccum: 0,

      classMeter: id === 'warlock' ? 1 : 0,
      classMeterMax: s.maxResource,
      eclipsePhase: 'lunar',
      eclipseShots: 0,

      activeSpec: null,
      trinket: starterTrinket,
      trinketCharge: starterTrinket ? Math.max(0, starterTrinket.roomCharges) : 0,
      activeItem: starterActive,
      activeTimedTimer: 0,
      jarHearts: 0,
      prayerHalf: false,
      blackHeartCount: 0,
      roomBonusDamage: 0,
      roomFlight: false,
      roomHoming: false,
      roomStomp: false,
      unicornRampageTimer: 0,
      stillTimer: 0,
      taurusTimer: 0,
      taurusRampageTimer: 0,
      damageScaleMult: 1,
      luck: 0,
      shotSpeedMult: 1,
      momKnife: false,
      techLaser: false,
      drFetus: false,
      epicFetus: false,
      ludovico: false,
      monstroLung: false,
      chocolateMilk: false,
      ipecac: false,
      antiGravity: false,
      cursedEye: false,
      deathsTouch: false,
      tripleShot: false,
      quadShot: false,
      twentyTwenty: false,
      threeDollarBill: false,
      threeDollarRoomMod: '',
      wafer: false,
      stopWatch: false,
      brokenWatch: false,
      roomWatchMode: 'normal',
      gnawedLeaf: false,
      midasTouch: false,
      goatHead: false,
      steamSale: false,
      humbleBundle: false,
      bogoBombs: false,
      moreOptions: false,
      compassReveal: '',
      fearShots: false,
      charmShots: false,
      knockbackUp: false,
      holyWater: false,
      onHitBursts: [],
      bombMods: new Set<string>(),
      batteryMods: new Set<string>(),
      contactDamage: 0,
      blackCandle: false,
      hiveMind: false,
      bffs: false,
      missingNo: false,
      championBelt: false,
      contractBelow: false,
      trinityShield: false,
      infamyBlock: false,
      hostHat: false,
      taurusRamp: false,
      consumable: startBrew ?? starterConsumable,
      weaponEnchant: startEnchant,
      worldBuffs: [],

      consecrationTimer: 0,
      consecrationX: 0,
      consecrationY: 0,
      whirlwindTimer: 0,
      crusaderWingsTimer: 0,
      recklessTimer: 0,
      smokeBombTimer: 0,
      smokeBombX: 0,
      smokeBombY: 0,
      novaRingTimer: 0,
      novaRingColor: this.heroClass.color,
      orbitalAngle: 0,
    };
  }

  private spawnPermanentCompanion(): void {
    this.companions = [];
    if (this.runConfig.challengeId === 'chal_menagerie') {
      this.companions.push(
        { kind: 'wolf', x: STAGE_W / 2 - 42, y: STAGE_H / 2 + 12, vx: 0, vy: 0, attackTimer: 0, life: -1, frenzyTimer: 0 },
        { kind: 'fel_imp', x: STAGE_W / 2 + 38, y: STAGE_H / 2 - 20, vx: 0, vy: 0, attackTimer: 0.4, life: -1, frenzyTimer: 0 },
        { kind: 'totem', x: STAGE_W / 2, y: STAGE_H / 2 + 34, vx: 0, vy: 0, attackTimer: 0.3, life: -1, frenzyTimer: 0 }
      );
      return;
    }
    if (this.heroClass.id === 'hunter') {
      this.companions.push({ kind: 'wolf', x: STAGE_W / 2 - 42, y: STAGE_H / 2 + 12, vx: 0, vy: 0, attackTimer: 0, life: -1, frenzyTimer: 0 });
    } else if (this.heroClass.id === 'warlock') {
      this.companions.push({ kind: 'fel_imp', x: STAGE_W / 2 + 38, y: STAGE_H / 2 - 20, vx: 0, vy: 0, attackTimer: 0.4, life: -1, frenzyTimer: 0 });
    }
  }

  private getPoolOpts(roomPool?: RollPoolOptions['roomPool']): RollPoolOptions {
    return {
      seenIds: this.seenRelicIds,
      sacredOrb: this.player.sacredOrb,
      chaosPool: this.player.chaosPool,
      steamSale: this.player.steamSale,
      moreOptions: this.player.moreOptions,
      difficulty: this.runConfig.difficulty,
      roomPool,
    };
  }

  private loadFloor(index: number, useAlt = false, raidLair: 'none' | 'onyxia' | 'cthun' = 'none', skipSave = false): void {
    // Track Isaac Planetarium mechanic: skipping a Relic Vault completely boosts next floor Observatory chance by +20%!
    if (!skipSave && this.rooms.size > 0) {
      const hadUnvisitedVault = Array.from(this.rooms.values()).some((r) => r.kind === 'treasure' && !r.visited);
      if (hadUnvisitedVault) this.skippedVaultFloors += 1;
    }

    this.floorIndex = index;
    this.currentUseAlt = useAlt;
    this.activeRaidLair = raidLair;
    this.pendingRaidLair = 'none';
    const altFloor = useAlt ? ALT_DUNGEON_FLOORS[index + 1] : undefined;
    this.floorDef = raidLair !== 'none' ? RAID_LAIR_FLOORS[raidLair] : altFloor ?? DUNGEON_FLOORS[index];
    this.pendingAltPath = false;
    // Derive deterministic per-floor sub-seed from runSeed so resumed runs reproduce identical floors!
    gameRng.setSeed(`${this.runSeed}-L${this.loopCount}-F${index}-${useAlt ? 'A' : 'M'}-${raidLair}`);
    const observatoryChance = index >= 1 ? Math.min(0.95, 0.05 + this.skippedVaultFloors * 0.2) : 0;
    const gen = generateProceduralFloor(
      this.floorDef,
      this.ownedRelicIds,
      this.runConfig,
      this.player.activeSpec?.id,
      this.loopCount,
      { ...this.getPoolOpts(), observatoryChance }
    );
    if (gen.spawnedObservatory) this.skippedVaultFloors = 0;
    this.rooms = gen.rooms;
    this.floorEvent = gen.floorEvent;
    this.currentGx = START_GX;
    this.currentGy = START_GY;
    this.player.x = STAGE_W / 2;
    this.player.y = STAGE_H / 2;
    this.player.roomShieldReady = this.player.roomShield;
    this.player.roomBonusDamage = 0;
    this.player.roomFlight = false;
    this.player.roomHoming = false;
    this.player.roomStomp = false;
    this.player.consecrationTimer = 0;
    this.player.whirlwindTimer = 0;
    this.player.smokeBombTimer = 0;
    this.player.flaskActive = false;
    this.player.mongooseActive = false;
    this.player.noggenBuff = 'none';
    this.familiars = this.familiars.filter((f) => !f.floorTemp);
    for (const f of this.familiars) {
      f.x = this.player.x - 24;
      f.y = this.player.y + 12;
    }
    if (!skipSave && index > 0 && this.player.missingNo) {
      this.rerollEntireBuild();
      this.addText(this.player.x, this.player.y - 44, 'MISSING NO: BUILD REROLLED!', '#ec4899');
    }
    this.applyCompassReveal();

    // Tavern Upgrade: Argent Recovery (heal ½ heart when descending floors! Disabled in Ironman/Hardcore)
    if (!skipSave && (index > 0 || this.loopCount > 0) && this.runConfig.challengeId !== 'chal_ironman' && this.runConfig.challengeId !== 'chal_hardcore') {
      const recRank = saveStore.getUpgradeRank('second_wind');
      if (recRank > 0 && this.player.hp < this.player.maxHp) {
        const chance = recRank >= 3 ? 1 : recRank * 0.35;
        if (gameRng.next() < chance) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.addText(this.player.x, this.player.y - 34, 'ARGENT RECOVERY +½♥!', '#4ade80');
        }
      }
    }
    this.clearRoomEntities();
    this.roomDamageTaken = 0;
    this.roomClock = 0;
    this.bossIntroTimer = 0;
    this.bossPhaseBanner = null;
    this.roomFade = 0.85;

    // Rescued NPCs depart at floor end; permanent pets stay
    this.companions = this.companions.filter((c) => c.life < 0 && c.kind !== 'ally_npc');
    for (const pet of this.companions) {
      pet.x = this.player.x - 36;
      pet.y = this.player.y + 12;
    }

    this.runStats.floorReached = Math.max(this.runStats.floorReached, this.floorDef.floorNumber);
    saveStore.recordStat('deepestFloor', this.floorDef.floorNumber);
    const loopPrefix = this.loopCount > 0 ? `LOOP +${this.loopCount} · ` : '';
    const evSuffix =
      this.floorEvent === 'treasure_goblin'
        ? ' · TREASURE GOBLIN SIGHTED!'
        : this.floorEvent === 'fog_curse'
        ? ' · CURSE OF FOG (+50% GOLD)'
        : this.floorEvent === 'blood_moon'
        ? ' · BLOOD MOON RISING!'
        : this.floorEvent === 'naaru_blessing'
        ? ' · BLESSING OF THE NAARU!'
        : '';
    this.relicBanner = `${loopPrefix}FLOOR ${this.floorDef.roman} — ${this.floorDef.name.toUpperCase()}${evSuffix}${gen.spawnedObservatory ? ' · ✦ CELESTIAL OBSERVATORY!' : ''}`;
    this.relicBannerTimer = 3.8;
    const biome = raidLair === 'cthun' ? 'void' : biomeFromDecorStyle(this.floorDef.decorStyle);
    sfx.setMusicMode('dungeon', biome);
    if (!skipSave) this.saveMidRunSnapshot();
    this.emitHud();
  }

  private clearRoomEntities(): void {
    this.projectiles = [];
    this.zones = [];
    this.tempPuddles = [];
    this.particles = [];
    this.arcs = [];
    this.activeBeams = [];
    this.bossBeams = [];
    this.bossHazards = [];
    this.skillCastHits.clear();
    if (this.rooms.size > 0) {
      const r = this.rooms.get(this.keyOf(this.currentGx, this.currentGy));
      if (r) this.snapCameraToPlayer(r);
    } else {
      this.camX = 0;
      this.camY = 0;
    }
    this.cthunBeam.active = false;
    this.onyxiaEggs = [];
    this.stomachActive = false;
    this.stomachDone = false;
    this.savedCthunBoss = null;
    this.cthunVulnerableTimer = 0;
    this.kelIceZones = [];
  }

  selectSpec(specId: string): void {
    if (this.outcome !== 'spec_select') return;
    const spec = this.pendingSpecs.find((s) => s.id === specId);
    if (!spec) return;

    this.player.activeSpec = spec;
    this.applyEffects(spec.effects);

    sfx.unlockFanfare();
    this.pendingSpecs = [];
    this.outcome = 'playing';
    this.checkSynergies();
    if (this.runConfig.difficulty === 'boss_rush' && this.floorIndex === 0) {
      // Restock Boss Rush staging shop with Spec-specialized relic & stay on Floor I!
      const startRoom = this.currentRoom();
      if (startRoom.kind === 'shop') {
        restockShopRoom(
          startRoom,
          this.ownedRelicIds,
          this.heroClass.id,
          spec.id,
          this.player.trinket?.id,
          this.runConfig.raceId,
          this.runConfig.challengeId,
          this.runConfig.curses,
          this.getPoolOpts('shop')
        );
        startRoom.pickups.push({ id: nextGenId(), x: STAGE_W / 2 - 280, y: STAGE_H / 2 - 40, kind: 'heart', bobPhase: 0 });
      }
      this.relicBanner = `SPEC CHOSEN: ${spec.name.toUpperCase()} — ENTER NORTH FOR BOSS #1!`;
      this.relicBannerTimer = 3.4;
      this.emitHud();
    } else {
      this.loadFloor(this.floorIndex + 1, this.pendingAltPath);
    }
  }

  selectTalent(talentId: string): void {
    if (this.outcome !== 'talent_draft') return;
    const talent = this.pendingTalents.find((t) => t.id === talentId);
    if (!talent) return;

    this.pickedTalentIds.add(talent.id);
    this.ownedTalents.push(talent);
    this.applyEffects(talent.effects);

    sfx.unlockFanfare();
    this.pendingTalents = [];
    this.outcome = 'playing';
    this.checkSynergies();
    this.loadFloor(this.floorIndex + 1, this.pendingAltPath, this.pendingRaidLair);
  }

  rerollTalents(): void {
    if (this.outcome !== 'talent_draft' || this.player.rerolls <= 0) return;
    this.player.rerolls -= 1;
    this.pendingTalents = rollTalentChoices(this.heroClass.id, this.pickedTalentIds);
    sfx.click();
    this.emitHud();
  }

  dismissBossIntro(): void {
    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer = 0;
      this.emitHud();
    }
  }

  private applyEffects(eff: ItemEffects): void {
    const p = this.player;
    if (eff.damageFlat) p.damage += eff.damageFlat;
    if (eff.damageMult) p.damage += p.damage * (eff.damageMult - 1) * 0.65;
    if (eff.fireDelayMult) p.fireDelay = Math.max(0.15, p.fireDelay * eff.fireDelayMult);
    if (eff.moveSpeedFlat) p.moveSpeed = Math.min(340, p.moveSpeed + eff.moveSpeedFlat);
    if (eff.rangeFlat) p.range = Math.max(80, p.range + eff.rangeFlat);
    if (eff.maxHearts) p.maxHp += eff.maxHearts * 2;
    if (eff.healHearts) p.hp = Math.min(p.maxHp, p.hp + eff.healHearts * 2);
    if (eff.soulHearts) p.soulHp = Math.min(10, p.soulHp + eff.soulHearts);
    if (eff.critChance) p.critChance = Math.min(0.75, p.critChance + eff.critChance);
    if (eff.cooldownMult) p.cooldownMult = Math.max(0.45, p.cooldownMult * eff.cooldownMult);
    if (eff.extraShots) p.extraShots = Math.min(2, p.extraShots + eff.extraShots);
    if (eff.spreadShots) p.spreadShots = Math.min(2, p.spreadShots + eff.spreadShots);
    if (eff.pierce) p.pierce = true;
    if (eff.homing) p.homing = true;
    if (eff.bounce) p.bounce = true;
    if (eff.chainLightning) p.chainLightning = true;
    if (eff.burn) p.burn = true;
    if (eff.chill) p.chill = true;
    if (eff.lifesteal) p.lifesteal = true;
    if (eff.orbitalWisp) p.orbitalWisp = true;
    if (eff.thornsNova) p.thornsNova = true;
    if (eff.projectileScale) p.projectileScale = Math.min(1.85, p.projectileScale + eff.projectileScale);
    if (eff.bonusBombs) p.bombs += eff.bonusBombs;
    if (eff.bonusRerolls) p.rerolls += eff.bonusRerolls;
    if (eff.petDamageBonus) p.petDamageMult += eff.petDamageBonus;
    if (eff.resourceGainBonus) p.resourceGainMult += eff.resourceGainBonus;
    if (eff.cheatDeath) p.cheatDeathCharges += 1;
    if (eff.splitOnHit) p.splitOnHit = true;
    if (eff.explosiveShots) p.explosiveShots = true;
    if (eff.executeBonus) p.executeBonus = true;
    if (eff.berserkLowHp) p.berserkLowHp = true;
    if (eff.freezeOnCrit) p.freezeOnCrit = true;
    if (eff.vampiricNova) p.vampiricNova = true;
    if (eff.coinPower) p.coinPower = true;
    if (eff.dashShockwave) p.dashShockwave = true;
    if (eff.orbitingBlades) p.orbitingBlades = true;
    if (eff.poisonCloud) p.poisonCloud = true;
    if (eff.backstabCrit) p.backstabCrit = true;
    if (eff.doubleCastChance) p.doubleCastChance = Math.min(0.65, p.doubleCastChance + eff.doubleCastChance);
    if (eff.soulMagnet) p.soulMagnet = true;
    if (eff.glassCannon && !p.glassCannon) {
      p.glassCannon = true;
      p.maxHp = Math.max(2, p.maxHp - 2);
      p.hp = Math.min(p.hp, p.maxHp);
    }

    // Isaac-Inspired Composable Modifiers, Tradeoffs & Rule-Breakers
    if (eff.rockBottom && !p.rockBottom) {
      p.rockBottom = true;
      this.syncPeakStats();
    }
    if (eff.felBeam) p.felBeam = true;
    if (eff.arcaneRing) p.arcaneRing = true;
    if (eff.lobbedCluster) p.lobbedCluster = true;
    if (eff.radiantHalo) p.radiantHalo = true;
    if (eff.boomerangShots) p.boomerangShots = true;
    if (eff.orbitalShots) p.orbitalShots = true;
    if (eff.spectralShots) p.spectralShots = true;
    if (eff.tractorBeam) p.tractorBeam = true;
    if (eff.soyMilk && !p.soyMilk) {
      p.soyMilk = true;
      p.fireDelay = Math.max(0.06, p.fireDelay * 0.34);
      p.damage = Math.max(0.65, p.damage * 0.38);
    }
    if (eff.polyphemus && !p.polyphemus) {
      p.polyphemus = true;
      p.damage *= 2.05;
      p.fireDelay = Math.min(1.15, p.fireDelay * 1.62);
      p.projectileScale = Math.min(2.15, p.projectileScale + 0.45);
      p.pierce = true;
    }
    if (eff.proptosis) p.proptosis = true;
    if (eff.lumpOfCoal) p.lumpOfCoal = true;
    if (eff.deadEye) p.deadEye = true;
    if (eff.epiphora) p.epiphora = true;
    if (eff.crownOfLight) p.crownOfLight = true;
    if (eff.flight) p.flight = true;
    if (eff.roomShield) {
      p.roomShield = true;
      p.roomShieldReady = true;
    }
    if (eff.bulletDeflectWisp) p.bulletDeflectWisp = true;
    if (eff.sacredOrb) p.sacredOrb = true;
    if (eff.chaosPool) p.chaosPool = true;
    if (eff.pyromaniac) p.pyromaniac = true;
    if (eff.mirrorFamiliar) p.mirrorFamiliar = true;
    if (eff.sadBombs) p.sadBombs = true;
    if (eff.scatterBombs) p.scatterBombs = true;
    if (eff.scarabSwarm) p.scarabSwarm = true;
    if (eff.shopCashback) p.shopCashback = true;
    if (eff.plagueTrail) p.plagueTrail = true;
    if (eff.stompCrush) p.stompCrush = true;
    if (eff.conjoinedVolley) p.conjoinedVolley = true;
    if (eff.nineLives) {
      p.maxHp = 2;
      p.hp = Math.min(p.hp, 2);
      p.cheatDeathCharges += 9;
    }

    // Complete 1-to-1 Binding of Isaac: Rebirth Mechanics!
    if (eff.blackHearts) {
      p.soulHp = Math.min(12, p.soulHp + eff.blackHearts);
      p.blackHeartCount += eff.blackHearts;
    }
    if (eff.damageScaleMult && eff.damageScaleMult > p.damageScaleMult) {
      p.damageScaleMult = eff.damageScaleMult;
    }
    if (eff.fireDelayFlat) p.fireDelay = Math.max(0.08, p.fireDelay + eff.fireDelayFlat);
    if (eff.shotSpeedMult) p.shotSpeedMult = Math.max(0.55, Math.min(1.85, p.shotSpeedMult * eff.shotSpeedMult));
    if (eff.luckFlat) {
      p.luck += eff.luckFlat;
      p.critChance = Math.max(0.02, Math.min(0.85, p.critChance + eff.luckFlat * 0.04));
    }
    if (eff.bonusGold) p.gold += eff.bonusGold;
    if (eff.momKnife) p.momKnife = true;
    if (eff.techLaser) p.techLaser = true;
    if (eff.drFetus) p.drFetus = true;
    if (eff.epicFetus) p.epicFetus = true;
    if (eff.ludovico) {
      p.ludovico = true;
      if (!this.ludovicoOrb) {
        this.ludovicoOrb = { x: p.x + 64, y: p.y, vx: 0, vy: 0, tickCd: 0 };
      }
    }
    if (eff.monstroLung) p.monstroLung = true;
    if (eff.chocolateMilk) p.chocolateMilk = true;
    if (eff.ipecac) p.ipecac = true;
    if (eff.antiGravity) p.antiGravity = true;
    if (eff.cursedEye) p.cursedEye = true;
    if (eff.deathsTouch) p.deathsTouch = true;
    if (eff.tripleShot) p.tripleShot = true;
    if (eff.quadShot) p.quadShot = true;
    if (eff.twentyTwenty) p.twentyTwenty = true;
    if (eff.threeDollarBill) p.threeDollarBill = true;
    if (eff.wafer) p.wafer = true;
    if (eff.stopWatch) p.stopWatch = true;
    if (eff.brokenWatch) p.brokenWatch = true;
    if (eff.gnawedLeaf) p.gnawedLeaf = true;
    if (eff.midasTouch) p.midasTouch = true;
    if (eff.goatHead) p.goatHead = true;
    if (eff.steamSale) p.steamSale = true;
    if (eff.humbleBundle) p.humbleBundle = true;
    if (eff.bogoBombs) p.bogoBombs = true;
    if (eff.moreOptions) p.moreOptions = true;
    if (eff.compassReveal) {
      const rank = { '': 0, layout: 1, icons: 2, secrets: 3, all: 4 };
      if (rank[eff.compassReveal] > rank[p.compassReveal]) {
        p.compassReveal = eff.compassReveal;
      }
      this.applyCompassReveal();
    }
    if (eff.fearShots) p.fearShots = true;
    if (eff.charmShots) p.charmShots = true;
    if (eff.knockbackUp) p.knockbackUp = true;
    if (eff.holyWater) p.holyWater = true;
    if (eff.onHitBurst && !p.onHitBursts.includes(eff.onHitBurst)) p.onHitBursts.push(eff.onHitBurst);
    if (eff.bombMod) p.bombMods.add(eff.bombMod);
    if (eff.batteryMod) p.batteryMods.add(eff.batteryMod);
    if (eff.contactDamage) p.contactDamage = Math.max(p.contactDamage, eff.contactDamage);
    if (eff.blackCandle) p.blackCandle = true;
    if (eff.hiveMind) p.hiveMind = true;
    if (eff.bffs) p.bffs = true;
    if (eff.missingNo) p.missingNo = true;
    if (eff.championBelt) p.championBelt = true;
    if (eff.contractBelow) p.contractBelow = true;
    if (eff.trinityShield) p.trinityShield = true;
    if (eff.infamyBlock) p.infamyBlock = true;
    if (eff.hostHat) p.hostHat = true;
    if (eff.taurusRamp) p.taurusRamp = true;
    if (eff.reviveKind) p.cheatDeathCharges += 1;
    if (eff.libraBalance) {
      const avgBoost = 0.45;
      p.damage += avgBoost;
      p.fireDelay = Math.max(0.11, p.fireDelay * 0.9);
      p.moveSpeed = Math.min(340, p.moveSpeed + 18);
      p.range = Math.max(85, p.range + 22);
    }
    if (eff.familiarId) {
      this.spawnIsaacFamiliar(eff.familiarId);
    }
    if (eff.orbitalId) {
      this.spawnIsaacOrbital(eff.orbitalId);
    }

    // Titanic Anchor (Rock Bottom): stats can NEVER decrease below their peak!
    this.syncPeakStats();
  }

  private spawnIsaacFamiliar(kind: FamiliarKind, floorTemp = false): void {
    const colorMap: Record<FamiliarKind, string> = {
      shooter_bolt: '#7dd3fc',
      shooter_heavy: '#fb7185',
      shooter_homing: '#c084fc',
      shooter_laser: '#ef4444',
      shooter_spectral: '#e0f2fe',
      shooter_twin: '#f472b6',
      shooter_rainbow: '#facc15',
      shooter_brim: '#f43f5e',
      shooter_demon: '#ef4444',
      shooter_mirror: '#cbd5e1',
      shooter_rotten: '#84cc16',
      chaser_haunt: '#f8fafc',
      chaser_leech: '#dc2626',
      chaser_gemini: '#fb7185',
      chaser_peeper: '#4ade80',
      chaser_spider: '#a855f7',
      stomp_leg: '#facc15',
      creep_trail: '#84cc16',
      decoy_bag: '#d97706',
      blocker_dry: '#e2e8f0',
      bum_coin: '#facc15',
      bum_dark: '#38bdf8',
      bum_key: '#94a3b8',
      drop_heart: '#ef4444',
      drop_soul: '#38bdf8',
      drop_sack: '#facc15',
      drop_bomb: '#f97316',
      drop_battery: '#4ade80',
      drop_rune: '#c084fc',
      turret_smart_fly: '#f59e0b',
    };
    this.familiars.push({
      kind,
      x: this.player.x - 24,
      y: this.player.y + 12,
      vx: 0,
      vy: 0,
      cd: 0.4,
      color: colorMap[kind] ?? '#38bdf8',
      floorTemp,
      roomCount: 0,
      bumCount: 0,
    });
  }

  private spawnIsaacOrbital(kind: OrbitalKind): void {
    const specs: Record<OrbitalKind, { radius: number; color: string; dmg: number; blocksBullets: boolean; speed: number }> = {
      cube_meat: { radius: 42, color: '#dc2626', dmg: 18, blocksBullets: true, speed: 2.8 },
      bandages: { radius: 42, color: '#f8fafc', dmg: 16, blocksBullets: true, speed: 2.8 },
      guardian_angel: { radius: 46, color: '#fef08a', dmg: 14, blocksBullets: true, speed: 3.4 },
      distant_fly: { radius: 62, color: '#ef4444', dmg: 22, blocksBullets: false, speed: 2.4 },
      forever_fly: { radius: 80, color: '#38bdf8', dmg: 16, blocksBullets: false, speed: 1.9 },
      halo_flies: { radius: 40, color: '#94a3b8', dmg: 12, blocksBullets: true, speed: 3.1 },
      sac_dagger: { radius: 52, color: '#f43f5e', dmg: 38, blocksBullets: false, speed: 3.2 },
      big_fan: { radius: 46, color: '#64748b', dmg: 14, blocksBullets: true, speed: 1.4 },
      best_bud: { radius: 54, color: '#facc15', dmg: 26, blocksBullets: false, speed: 3.0 },
      guillotine: { radius: 48, color: '#cbd5e1', dmg: 30, blocksBullets: true, speed: 2.6 },
      psy_wisp: { radius: 44, color: '#c084fc', dmg: 15, blocksBullets: true, speed: 3.5 },
      peeper_eye: { radius: 58, color: '#4ade80', dmg: 20, blocksBullets: false, speed: 2.5 },
    };
    const s = specs[kind];
    const count = kind === 'halo_flies' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      this.orbitals.push({
        kind,
        angle: (this.orbitals.length + i) * 2.1,
        radius: s.radius,
        color: s.color,
        dmg: s.dmg,
        blocksBullets: s.blocksBullets,
        speed: s.speed,
      });
    }
  }

  private applyCompassReveal(): void {
    const mode = this.player.compassReveal;
    if (!mode || !this.rooms) return;
    const specialKinds = new Set<RoomKind>([
      'boss',
      'treasure',
      'shop',
      'cursed',
      'sacrifice',
      'challenge',
      'boss_challenge',
      'arcade',
      'library',
      'vault',
      'bedroom',
      'dice',
      'miniboss',
      'event',
      'observatory',
    ]);
    for (const r of this.rooms.values()) {
      if (mode === 'all') {
        r.known = true;
      } else if (mode === 'secrets') {
        if (r.kind === 'secret' || r.kind === 'super_secret' || r.kind === 'observatory') r.known = true;
      } else if (mode === 'icons') {
        if (specialKinds.has(r.kind)) r.known = true;
      } else if (mode === 'layout') {
        if (r.kind !== 'secret' && r.kind !== 'super_secret') r.known = true;
      }
    }
  }

  private rerollEntireBuild(): void {
    const count = Math.max(1, this.ownedRelics.length);
    const p = this.player;
    this.ownedRelics = [];
    this.ownedRelicIds.clear();
    this.familiars = this.familiars.filter((f) => f.floorTemp);
    this.orbitals = [];
    this.ludovicoOrb = null;
    // Reset core flags & rebuild cleanly from base class + spec + talents + fresh Isaac passives!
    const base = this.createPlayer();
    p.damage = base.damage;
    p.fireDelay = base.fireDelay;
    p.moveSpeed = base.moveSpeed;
    p.range = base.range;
    p.critChance = base.critChance;
    p.extraShots = 0;
    p.spreadShots = 0;
    p.pierce = base.pierce;
    p.homing = false;
    p.bounce = false;
    p.chainLightning = false;
    p.burn = false;
    p.chill = base.chill;
    p.lifesteal = false;
    p.felBeam = false;
    p.arcaneRing = false;
    p.momKnife = false;
    p.techLaser = false;
    p.drFetus = false;
    p.epicFetus = false;
    p.ludovico = false;
    p.monstroLung = false;
    p.ipecac = false;
    p.deathsTouch = false;
    p.tripleShot = false;
    p.quadShot = false;
    p.twentyTwenty = false;
    p.soyMilk = false;
    p.polyphemus = false;
    p.radiantHalo = false;
    p.damageScaleMult = 1;
    p.flight = false;
    p.roomShield = false;
    p.wafer = false;
    p.stopWatch = false;
    p.gnawedLeaf = false;
    if (p.activeSpec) this.applyEffects(p.activeSpec.effects);
    for (const tal of this.ownedTalents) this.applyEffects(tal.effects);
    if (p.weaponEnchant) this.applyEffects(p.weaponEnchant.effects);
    if (this.forgedArtifact) this.applyEffects(this.forgedArtifact.effects);
    for (let i = 0; i < count; i++) {
      const pool = PASSIVE_RELIC_ITEMS.filter((r) => !this.ownedRelicIds.has(r.id));
      if (pool.length === 0) break;
      const pick = gameRng.pick(pool);
      this.ownedRelics.push(pick);
      this.ownedRelicIds.add(pick.id);
      this.seenRelicIds.add(pick.id);
      this.recordTransformItem(pick);
      this.applyEffects(pick.effects);
    }
    this.checkTransformations();
    this.checkSynergies();
    this.emitHud();
  }

  private syncPeakStats(): void {
    const p = this.player;
    p.peakStats.damage = Math.max(p.peakStats.damage, p.damage);
    p.peakStats.fireDelay = Math.min(p.peakStats.fireDelay, p.fireDelay);
    p.peakStats.moveSpeed = Math.max(p.peakStats.moveSpeed, p.moveSpeed);
    p.peakStats.critChance = Math.max(p.peakStats.critChance, p.critChance);
    p.peakStats.range = Math.max(p.peakStats.range, p.range);
    if (p.rockBottom) {
      p.damage = p.peakStats.damage;
      p.fireDelay = p.peakStats.fireDelay;
      p.moveSpeed = p.peakStats.moveSpeed;
      p.critChance = p.peakStats.critChance;
      p.range = p.peakStats.range;
    }
  }

  private checkTierSets(): void {
    const counts = new Map<TierSetId, number>();
    for (const r of this.ownedRelics) {
      if (r.tierSetId) counts.set(r.tierSetId, (counts.get(r.tierSetId) ?? 0) + 1);
    }
    for (const [setId, count] of counts.entries()) {
      const def = TIER_SETS[setId];
      if (count >= def.piecesNeeded && !this.activatedTierSets.has(setId)) {
        this.activatedTierSets.add(setId);
        this.applyEffects(def.bonusEffects);
        saveStore.recordRelicDiscovery(setId, setId);
        sfx.secretReveal();
        this.relicBanner = `TIER SET (2/3): ${def.bonusName.toUpperCase()}!`;
        this.relicBannerTimer = 4.6;
        this.addText(this.player.x, this.player.y - 44, `SET (2PC): ${def.bonusName}!`, def.color);
      }
      if (
        def.fullPiecesNeeded &&
        def.fullBonusEffects &&
        count >= def.fullPiecesNeeded &&
        !this.activatedFullTierSets.has(setId)
      ) {
        this.activatedFullTierSets.add(setId);
        this.applyEffects(def.fullBonusEffects);
        sfx.legendaryBeam();
        this.spawnParticles(this.player.x, this.player.y, def.color, 40, 220);
        this.relicBanner = `★ FULL TIER AVATAR (3/3): ${(def.fullBonusName ?? def.bonusName).toUpperCase()}!!`;
        this.relicBannerTimer = 5.2;
        this.addText(this.player.x, this.player.y - 58, `★ AVATAR: ${def.fullBonusName}!`, def.color);
      }
    }
  }

  private recordTransformItem(relic: RelicItemDef): void {
    for (const tag of relic.transformTags ?? []) {
      let bucket = this.touchedTransformItems.get(tag);
      if (!bucket) {
        bucket = new Set<string>();
        this.touchedTransformItems.set(tag, bucket);
      }
      bucket.add(relic.id);
    }
  }

  private checkTransformations(): void {
    for (const r of this.ownedRelics) {
      this.recordTransformItem(r);
    }
    for (const tr of TRANSFORMATIONS) {
      const count = this.touchedTransformItems.get(tr.id)?.size ?? 0;
      if (count >= tr.needed && !this.activeTransformations.has(tr.id)) {
        this.activeTransformations.add(tr.id);
        this.applyEffects(tr.effects);
        sfx.legendaryBeam();
        this.spawnParticles(this.player.x, this.player.y, tr.color, 44, 240);
        this.relicBanner = `★ TRANSFORMATION UNLOCKED: ${tr.name.toUpperCase()} — ${tr.subtitle.toUpperCase()}!!`;
        this.relicBannerTimer = 5.4;
        this.addText(this.player.x, this.player.y - 68, `★ ${tr.name.toUpperCase()}!!`, tr.color);
      }
    }
  }

  private checkSynergies(): void {
    const p = this.player;
    for (const syn of NAMED_SYNERGIES) {
      if (this.triggeredSynergies.has(syn.id)) continue;
      if (syn.check(p)) {
        this.triggeredSynergies.add(syn.id);
        this.relicBanner = `SYNERGY DISCOVERED: ${syn.name} — ${syn.desc}`;
        this.relicBannerTimer = 4.4;
        this.addText(p.x, p.y - 54, `SYNERGY: ${syn.name}!`, syn.color);
      }
    }
  }

  private equipActiveRelic(relic: RelicItemDef, preservedCharge?: number): { prevItem: RelicItemDef | null; prevCharge: number } {
    const p = this.player;
    const prevItem = p.activeItem;
    const prevCharge = p.trinketCharge;
    const maxCh = relic.activeCharge ?? 3;
    p.activeItem = relic;
    p.trinket = {
      id: relic.id,
      name: relic.name,
      description: relic.activeUsage ?? relic.summary,
      color: relic.color,
      roomCharges: maxCh,
      shopCost: relic.shopCost,
    };
    p.trinketCharge =
      preservedCharge !== undefined
        ? preservedCharge
        : maxCh > 0
        ? maxCh
        : 0;
    p.activeTimedTimer = 0;

    if (!this.seenRelicIds.has(`active_passive_${relic.id}`)) {
      this.seenRelicIds.add(`active_passive_${relic.id}`);
      if (relic.effects && Object.keys(relic.effects).length > 0) {
        this.applyEffects(relic.effects);
      }
      this.runStats.itemsCollected += 1;
      saveStore.recordStat('itemsCollected', 1);
    }
    this.seenRelicIds.add(relic.id);
    this.recordTransformItem(relic);
    saveStore.recordRelicDiscovery(relic.id);
    sfx.unlockFanfare();
    const kAct = formatKeyCode(saveStore.getData().settings.keybinds.trinket);
    this.relicBanner = `ACTIVE EQUIPPED [${kAct}]: ${relic.name.toUpperCase()}`;
    this.relicBannerTimer = 4.0;
    this.spawnParticles(p.x, p.y, relic.color, 24, 165);
    this.checkTransformations();
    this.checkSynergies();
    this.emitHud();
    return { prevItem, prevCharge };
  }

  private grantRelic(relic: RelicItemDef): void {
    if (relic.itemType === 'active') {
      this.equipActiveRelic(relic);
      return;
    }
    this.ownedRelics.push(relic);
    this.ownedRelicIds.add(relic.id);
    this.seenRelicIds.add(relic.id);
    this.recordTransformItem(relic);
    this.applyEffects(relic.effects);
    this.runStats.itemsCollected += 1;
    saveStore.recordStat('itemsCollected', 1);
    saveStore.recordRelicDiscovery(relic.id, relic.tierSetId);
    sfx.unlockFanfare();
    this.relicBanner = `${relic.name} — ${relic.synergyTag}`;
    this.relicBannerTimer = 4.0;
    this.spawnParticles(this.player.x, this.player.y, relic.color, 26, 165);
    this.checkTierSets();
    this.checkTransformations();
    this.checkSynergies();
    this.emitHud();
  }

  private keyOf(gx: number, gy: number): string {
    return `${gx},${gy}`;
  }

  private currentRoom(): FloorRoom {
    return this.rooms.get(this.keyOf(this.currentGx, this.currentGy))!;
  }

  private revealNeighbors(gx: number, gy: number): void {
    const room = this.rooms.get(this.keyOf(gx, gy));
    const cells = room?.occupiedCells ?? [{ gx, gy }];
    for (const c of cells) {
      for (const [dx, dy] of [
        [0, -1],
        [0, 1],
        [1, 0],
        [-1, 0],
      ]) {
        const r = this.rooms.get(this.keyOf(c.gx + dx, c.gy + dy));
        if (r && r.kind !== 'secret' && r.kind !== 'super_secret') r.known = true;
      }
    }
  }

  private snapCameraToPlayer(room: FloorRoom): void {
    const maxX = Math.max(0, room.worldW - STAGE_W);
    const maxY = Math.max(0, room.worldH - STAGE_H);
    this.camX = Math.max(0, Math.min(maxX, this.player.x - STAGE_W / 2));
    this.camY = Math.max(0, Math.min(maxY, this.player.y - STAGE_H / 2));
    this.mouseX = this.screenMouseX + this.camX;
    this.mouseY = this.screenMouseY + this.camY;
  }

  private updateCamera(room: FloorRoom, dt: number): void {
    const maxX = Math.max(0, room.worldW - STAGE_W);
    const maxY = Math.max(0, room.worldH - STAGE_H);
    const targetX = Math.max(0, Math.min(maxX, this.player.x - STAGE_W / 2));
    const targetY = Math.max(0, Math.min(maxY, this.player.y - STAGE_H / 2));
    const k = Math.min(1, dt * 11);
    this.camX += (targetX - this.camX) * k;
    this.camY += (targetY - this.camY) * k;
    this.mouseX = this.screenMouseX + this.camX;
    this.mouseY = this.screenMouseY + this.camY;
  }

  start(): void {
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTs) / 1000));
      this.lastTs = now;
      try {
        if (this.outcome === 'playing') {
          if (this.bossIntroTimer > 0) {
            this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
            if (this.bossIntroTimer === 0) this.emitHud();
          } else if (this.hitStopTimer > 0) {
            this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
          } else {
            this.update(dt);
          }
        }
        this.render();
      } catch (err) {
        console.error('DungeonEngine tick error:', err);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    sfx.setMusicMode('menu');
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mouseleave', this.handleMouseLeave);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  togglePause(): void {
    if (this.outcome === 'playing') {
      this.outcome = 'paused';
      this.keys.clear();
      this.mouseDown = false;
      this.emitHud();
    } else if (this.outcome === 'paused') {
      this.outcome = 'playing';
      this.lastTs = performance.now();
      this.emitHud();
    }
  }

  private bindInputs(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mouseleave', this.handleMouseLeave);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'Escape') {
      e.preventDefault();
      if (this.outcome === 'playing' || this.outcome === 'paused') {
        this.togglePause();
      }
      return;
    }
    if (this.bossIntroTimer > 0 && (code === 'Space' || code === 'Enter')) {
      e.preventDefault();
      this.dismissBossIntro();
      return;
    }
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (this.outcome !== 'playing' || this.bossIntroTimer > 0) return;

    const kb = saveStore.getData().settings.keybinds;
    if (code === 'Space') this.triggerSignatureSkill();
    else if (code === kb.dash || (kb.dash === 'ShiftLeft' && code === 'ShiftRight')) {
      e.preventDefault();
      this.triggerDash();
    } else if (code === kb.interact) this.interactNearbyPickup();
    else if (code === kb.bomb) this.placePlayerBomb();
    else if (code === kb.trinket) this.activateTrinket();
    else if (code === kb.consumable) this.activateConsumable();
    else if (code === kb.reroll) this.tryRerollShop();
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleMouseMove = (e: MouseEvent): void => {
    this.mouseInCanvas = true;
    const rect = this.canvas.getBoundingClientRect();
    this.screenMouseX = ((e.clientX - rect.left) / rect.width) * STAGE_W;
    this.screenMouseY = ((e.clientY - rect.top) / rect.height) * STAGE_H;
    this.mouseX = this.screenMouseX + this.camX;
    this.mouseY = this.screenMouseY + this.camY;
    if (this.outcome === 'playing' && this.bossIntroTimer <= 0) {
      const room = this.currentRoom();
      if (this.isInCombat(room)) {
        if (this.lastHoveredId !== null) {
          this.lastHoveredId = null;
          this.emitHud();
        }
        return;
      }
      const hovered = this.findActiveTooltipPickup(room);
      const hoveredPortal = hovered ? null : this.findHoveredPortal(room);
      const nextId = hovered ? hovered.id : hoveredPortal ? hoveredPortal.id : null;
      if (nextId !== this.lastHoveredId) {
        this.lastHoveredId = nextId;
        this.emitHud();
      }
    }
  };

  private handleMouseLeave = (): void => {
    this.mouseInCanvas = false;
    if (this.lastHoveredId !== null) {
      this.lastHoveredId = null;
      this.emitHud();
    }
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (this.bossIntroTimer > 0) {
      this.dismissBossIntro();
      return;
    }
    if (this.outcome !== 'playing') return;
    if (e.button === 0) this.mouseDown = true;
    else if (e.button === 2) this.triggerSignatureSkill();
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseDown = false;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private triggerShake(intensity: number, duration: number): void {
    if (!saveStore.getData().settings.screenShake) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private triggerCinematicRumble(
    intensity: number,
    duration: number,
    lightColor: string,
    flashAlpha: number,
    portalCoords: { x: number; y: number; color: string }[] = [],
    isPortalSpawn = false
  ): void {
    if (saveStore.getData().settings.screenShake) {
      this.cinematicShakeIntensity = Math.max(this.cinematicShakeIntensity, intensity);
      this.cinematicShakeDuration = Math.max(this.cinematicShakeDuration, duration);
      this.cinematicShakeTimer = Math.max(this.cinematicShakeTimer, duration);
    }
    this.lightFlashColor = lightColor;
    this.lightFlashAlpha = Math.max(this.lightFlashAlpha, flashAlpha);
    this.bossLightColor = lightColor;
    this.bossLightShift = Math.max(this.bossLightShift, isPortalSpawn ? 0.92 : 0.65);

    for (const pt of portalCoords) {
      this.portalShockwaves.push({
        x: pt.x,
        y: pt.y,
        radius: 14,
        maxRadius: 235,
        color: pt.color,
        alpha: 0.95,
      });
      this.spawnParticles(pt.x, pt.y, pt.color, 26, 200);
    }
    if (isPortalSpawn) sfx.portalRumble();
    else sfx.bossDeathBoom();
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed = 110): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.35 + Math.random() * 0.85) * speed;
      const life = 0.2 + Math.random() * 0.25;
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life, maxLife: life, size: 3 + Math.floor(Math.random() * 4), color });
    }
  }

  private addText(x: number, y: number, text: string, color: string): void {
    this.texts.push({ x, y, vy: -38, text, color, life: 0.82, maxLife: 0.82 });
  }

  private triggerDash(): void {
    const p = this.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;

    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyW')) dy -= 1;
    if (this.keys.has('KeyS')) dy += 1;
    if (this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('KeyD')) dx += 1;
    const len = Math.hypot(dx, dy);
    if (len > 0.01) {
      dx /= len;
      dy /= len;
    } else {
      const flen = Math.hypot(p.facingX, p.facingY) || 1;
      dx = p.facingX / flen;
      dy = p.facingY / flen;
    }

    p.dashMaxCooldown = Math.max(0.95, 2.3 * this.effectiveCooldownMult() * (p.dashShockwave ? 0.75 : 1));
    p.dashCooldown = p.dashMaxCooldown;
    p.dashTimer = 0.22;
    p.dashParriedThisDash = false;
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    p.dashVx = dx * 540;
    p.dashVy = dy * 540;
    sfx.click();
    this.spawnParticles(p.x, p.y, this.heroClass.color, 12, 130);
    this.emitHud();
  }

  private applySkillCastDiminishing(castId: number | undefined, enemyId: number, rawDmg: number): number {
    if (!castId) return rawDmg;
    const key = `${castId}:${enemyId}`;
    const prev = this.skillCastHits.get(key) ?? 0;
    this.skillCastHits.set(key, prev + 1);
    if (prev === 0) return rawDmg;
    if (prev === 1) return rawDmg * 0.5;
    if (prev === 2) return rawDmg * 0.3;
    return rawDmg * 0.18;
  }

  /* ==================== BOMBS (Q), TRINKETS (E), SHOP REROLL (R) ==================== */

  private placePlayerBomb(): void {
    const p = this.player;
    if (p.bombs <= 0) {
      sfx.locked();
      this.addText(p.x, p.y - 24, 'NO BOMBS!', '#94a3b8');
      return;
    }
    p.bombs -= 1;
    sfx.bombPlace();
    const isDemo = this.runConfig.challengeId === 'chal_demo';
    const hasIronGrenade = this.hasCraft('eng_iron_grenades');
    this.zones.push({
      x: p.x,
      y: p.y,
      radius: Math.round((isDemo ? 145 : 108) * (hasIronGrenade ? 1.2 : 1)),
      timer: isDemo ? 0.85 : hasIronGrenade ? 0.92 : 1.05,
      maxTimer: isDemo ? 0.85 : hasIronGrenade ? 0.92 : 1.05,
      kind: 'player_bomb',
      color: hasIronGrenade ? '#38bdf8' : '#f97316',
      damagesEnemies: true,
    });
    if (hasIronGrenade) this.addText(p.x, p.y - 24, 'IRON GRENADE!', '#38bdf8');
    this.emitHud();
  }

  private activateTrinket(): void {
    const p = this.player;
    const item = p.activeItem;
    if (!item) {
      sfx.locked();
      return;
    }

    const reqCharge = item.activeCharge ?? 3;
    const isTimed = reqCharge === -1;
    const isFree = reqCharge === 0;
    let paidSharpPlug = false;

    if (isTimed) {
      if (p.activeTimedTimer > 0) {
        sfx.locked();
        return;
      }
    } else if (!isFree) {
      if (p.trinketCharge < reqCharge) {
        // Sharp Plug: sacrifice 1 full Red Heart to force-fire an uncharged Active Item!
        if (p.batteryMods.has('sharp_plug') && p.hp > 2) {
          p.hp -= 2;
          paidSharpPlug = true;
          this.addText(p.x, p.y - 42, 'SHARP PLUG (-1♥)!', '#ef4444');
        } else {
          sfx.locked();
          return;
        }
      }
    }

    const room = this.currentRoom();
    const ok = executeIsaacActive(item, {
      px: p.x,
      py: p.y,
      facingX: p.facingX,
      facingY: p.facingY,
      hp: p.hp,
      maxHp: p.maxHp,
      soulHp: p.soulHp,
      gold: p.gold,
      bombs: p.bombs,
      floorIndex: this.floorIndex,
      jarHearts: p.jarHearts,
      prayerHalf: p.prayerHalf,
      setHp: (v) => { p.hp = Math.max(0, Math.min(p.maxHp, v)); },
      setMaxHp: (v) => { p.maxHp = Math.max(2, v); p.hp = Math.min(p.hp, p.maxHp); },
      addSoulHearts: (half, isDark) => {
        p.soulHp = Math.max(0, Math.min(12, p.soulHp + half));
        if (isDark && half > 0) p.blackHeartCount += half;
      },
      addGold: (d) => { p.gold = Math.max(0, p.gold + d); },
      addBombs: (d) => { p.bombs = Math.max(0, p.bombs + d); },
      setJarHearts: (v) => { p.jarHearts = Math.max(0, v); },
      setPrayerHalf: (v) => { p.prayerHalf = v; },
      banner: (text) => { this.relicBanner = text; this.relicBannerTimer = 4.4; },
      toast: (text, color) => this.addText(p.x, p.y - 30, text, color),
      particles: (x, y, color, count = 18, speed = 150) => this.spawnParticles(x, y, color, count, speed),
      spawnBeam: (angle, dmgMult, color) => {
        const prevColor = p.weaponEnchant?.color;
        void prevColor;
        this.fireFelBeam(p.x, p.y, angle, this.effectiveDamage() * dmgMult, true, 1.5, color);
      },
      spawnRingShots: (count, dmgMult) => {
        const d = this.effectiveDamage() * dmgMult;
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count;
          if (p.felBeam) this.fireFelBeam(p.x, p.y, ang, d, false, 1.75);
          else this.spawnPlayerProjectile(p.x, p.y, ang, d, p.range + 40, p.pierce, false, 1.75);
        }
      },
      spawnSwarm: (count, spider) => {
        for (let i = 0; i < count; i++) {
          this.spawnHomingScarab(p.x, p.y, this.effectiveDamage() * (p.hiveMind ? 1.45 : 0.85), spider ? '#a855f7' : '#4ade80');
        }
      },
      spawnBomb: (x, y, opts) => {
        const rad = opts?.mega || p.bombMods.has('mega') ? 148 : 112;
        const delay = opts?.vx ? 0.65 : 1.05;
        const tx = Math.max(FLOOR_LEFT + 32, Math.min(FLOOR_RIGHT - 32, x + (opts?.vx ?? 0) * 0.45));
        const ty = Math.max(FLOOR_TOP + 32, Math.min(FLOOR_BOTTOM - 32, y + (opts?.vy ?? 0) * 0.45));
        this.zones.push({
          x: tx,
          y: ty,
          radius: rad,
          timer: delay,
          maxTimer: delay,
          kind: 'player_bomb',
          color: opts?.poison ? '#84cc16' : '#f97316',
        });
      },
      detonateAt: (x, y, radius, dmgMult, canHurt) => {
        this.detonateExplosion(x, y, radius, this.effectiveDamage() * dmgMult + 14 + this.floorIndex * 4, room, canHurt, true);
      },
      spawnArtillery: (count, color) => {
        const castId = ++this.skillCastSeq;
        const artDmg = this.effectiveDamage() * 2.25;
        for (let i = 0; i < count; i++) {
          const target = room.enemies[i % Math.max(1, room.enemies.length)];
          const tx = target ? target.x : FLOOR_LEFT + 120 + Math.random() * 520;
          const ty = target ? target.y : FLOOR_TOP + 80 + Math.random() * 200;
          const t = 0.45 + i * 0.1;
          this.zones.push({ x: tx, y: ty, radius: 78, timer: t, maxTimer: t, kind: 'mortar', color, damagesEnemies: true, customDmg: artDmg, skillCastId: castId });
        }
      },
      spawnPuddle: (x, y, radius, color, duration = 7.5) => {
        this.tempPuddles.push({ x, y, radius, life: duration, maxLife: duration, color, friendlyPoison: true });
      },
      spawnCandleFlame: (angle, blue) => {
        this.projectiles.push({
          x: p.x + Math.cos(angle) * 18,
          y: p.y + Math.sin(angle) * 18,
          vx: Math.cos(angle) * 290,
          vy: Math.sin(angle) * 290,
          originX: p.x,
          originY: p.y,
          radius: 16,
          damage: this.effectiveDamage() * 2.1,
          fromPlayer: true,
          style: 'shadowbolt',
          color: blue ? '#38bdf8' : '#f97316',
          traveled: 0,
          maxRange: 340,
          age: 0,
          pierce: true,
          homing: false,
          bouncesLeft: 0,
          chainLightning: false,
          burn: !blue,
          chill: blue,
          crit: false,
          spin: angle,
          hitIds: new Set(),
        });
      },
      spawnBoomerang: (angle) => {
        this.projectiles.push({
          x: p.x, y: p.y, vx: Math.cos(angle) * 410, vy: Math.sin(angle) * 410,
          originX: p.x, originY: p.y, radius: 13, damage: this.effectiveDamage() * 1.9, fromPlayer: true,
          style: 'boomerang_axe', color: '#fde047', traveled: 0, maxRange: 620, age: 0,
          boomerang: true, pierce: true, homing: false, bouncesLeft: 0, chainLightning: false,
          burn: false, chill: true, crit: true, spin: 0, hitIds: new Set(),
        });
      },
      spawnTurret: (duration, label) => {
        this.companions.push({ kind: 'ally_npc', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0.25, life: duration, frenzyTimer: 0, label });
      },
      spawnDecoy: (duration, explosive) => {
        this.companions.push({ kind: 'target_dummy', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0, life: duration, frenzyTimer: 0, label: explosive ? 'Explosive Decoy' : 'Target Dummy' });
        if (explosive) {
          this.zones.push({ x: p.x, y: p.y, radius: 118, timer: duration, maxTimer: duration, kind: 'player_bomb', color: '#f97316' });
        }
      },
      detonateAllActiveBombs: () => {
        let count = 0;
        for (const z of this.zones) {
          if (z.kind === 'player_bomb') {
            z.timer = 0.01;
            count++;
          }
        }
        if (count === 0) this.addText(p.x, p.y - 26, 'NO LIVE BOMBS!', '#94a3b8');
      },
      damageAllEnemies: (dmgMult, color, opts) => {
        if (opts?.clearEnemyShots) this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer);
        let hits = 0;
        const dmg = dmgMult > 0 ? this.effectiveDamage() * dmgMult + this.floorIndex * 3 : 0;
        for (let i = room.enemies.length - 1; i >= 0; i--) {
          const e = room.enemies[i];
          if (e.isDummy) continue;
          if (opts?.bossOnlyKill && !e.isBoss) continue;
          if (dmg > 0) {
            this.damageEnemy(e, dmg, 0, 0, false, true);
            this.spawnParticles(e.x, e.y, color, 8, 120);
            hits++;
          }
          if (opts?.stun) e.stunTimer = Math.max(e.stunTimer, e.isBoss ? opts.stun * 0.45 : opts.stun);
          if (opts?.fear) {
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const d = Math.hypot(dx, dy) || 1;
            e.vx += (dx / d) * 240;
            e.vy += (dy / d) * 240;
            e.chillTimer = Math.max(e.chillTimer, opts.fear);
          }
          if (opts?.slow) e.chillTimer = Math.max(e.chillTimer, opts.slow);
          if (opts?.poison) e.burnTimer = Math.max(e.burnTimer, 3.5);
          if (opts?.polymorph && !e.isBoss) e.sheepTimer = Math.max(e.sheepTimer, 4.2);
          if (opts?.knockback) {
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 195) {
              e.vx += (dx / d) * 260;
              e.vy += (dy / d) * 260;
            }
          }
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(i, 1);
          }
        }
        return hits;
      },
      rerollPedestals: () => {
        const rerollable = room.pickups.filter(
          (pk) => (pk.kind === 'relic' || pk.kind === 'shop_relic' || pk.kind === 'deal_old_god' || pk.kind === 'deal_cathedral' || pk.kind === 'boss_rush_relic') && Boolean(pk.relic)
        );
        if (rerollable.length === 0) return false;
        const roomPool: RollPoolOptions['roomPool'] =
          room.kind === 'secret' ? 'secret' : room.kind === 'observatory' ? 'observatory' : room.kind === 'shop' ? 'shop' : room.kind === 'boss' ? 'boss' : 'treasure';
        for (const pk of rerollable) {
          const tPool = pk.kind === 'deal_old_god' ? 'old_god' : pk.kind === 'deal_cathedral' ? 'cathedral' : roomPool;
          const rolled = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, room.kind === 'boss' || room.kind === 'secret', tPool === 'treasure' ? undefined : tPool, this.getPoolOpts(roomPool));
          pk.relic = rolled;
          if (pk.kind === 'deal_old_god') pk.heartCost = rolled.heartCost ?? 1;
          this.spawnParticles(pk.x, pk.y, '#ef4444', 20, 140);
        }
        return true;
      },
      rerollPickups: () => {
        const poolKinds: ('heart' | 'soul_heart' | 'gold' | 'bomb' | 'reroll')[] = ['heart', 'soul_heart', 'gold', 'bomb', 'reroll'];
        for (const pk of room.pickups) {
          if (pk.kind === 'heart' || pk.kind === 'soul_heart' || pk.kind === 'gold' || pk.kind === 'bomb' || pk.kind === 'reroll') {
            const nk = gameRng.pick(poolKinds);
            pk.kind = nk;
            pk.value = nk === 'gold' ? 5 : nk === 'bomb' ? 2 : 1;
            this.spawnParticles(pk.x, pk.y, '#6366f1', 12, 100);
          }
        }
      },
      rerollBuild: () => this.rerollEntireBuild(),
      teleportRoom: (mode) => {
        const curRoom = this.currentRoom();
        const all = Array.from(new Set(this.rooms.values())).filter((r) => r.roomId !== curRoom.roomId);
        if (all.length === 0) return;
        const specials = all.filter((r) => r.kind === 'treasure' || r.kind === 'secret' || r.kind === 'observatory' || r.kind === 'shop');
        const dest = mode === 'special' && specials.length > 0 ? gameRng.pick(specials) : gameRng.pick(all);
        const destCell = dest.occupiedCells[0] ?? { gx: dest.gx, gy: dest.gy };
        this.enterRoom(destCell.gx, destCell.gy, dest.safeCenterX, dest.safeCenterY);
      },
      openTrapdoor: () => {
        room.portalOpen = true;
        this.spawnParticles(STAGE_W / 2, STAGE_H / 2 - 14, '#facc15', 30, 175);
      },
      regenerateFloor: () => this.loadFloor(this.floorIndex, this.currentUseAlt, this.activeRaidLair, true),
      revealFloorMap: (mode) => {
        p.compassReveal = mode;
        this.applyCompassReveal();
      },
      openAllDoorsAndSecrets: () => {
        room.cleared = true;
        for (const d of ['N', 'S', 'E', 'W'] as Dir[]) {
          if (room.secretWalls[d]) {
            room.secretWalls[d] = false;
            room.doors[d] = true;
          }
        }
        for (let k = room.pickups.length - 1; k >= 0; k--) {
          if (room.pickups[k].kind === 'locked_chest') {
            this.openIronboundChest(room.pickups[k], k, room, 'UNLOCKED BY MASTER KEY!');
          }
        }
      },
      smashNearbyObstacles: () => {
        for (let k = room.props.length - 1; k >= 0; k--) {
          if (Math.hypot(room.props[k].x - p.x, room.props[k].y - p.y) < 165) {
            const pr = room.props.splice(k, 1)[0];
            this.triggerPropShatter(pr, room);
          }
        }
        this.tryRevealSecretWalls(p.x, p.y, 165, room);
      },
      grantRoomBuff: (buff) => {
        if (buff === 'belial') p.roomBonusDamage += 2.0;
        else if (buff === 'razor') p.roomBonusDamage += 1.25;
        else if (buff === 'bible') p.roomFlight = true;
        else if (buff === 'telepathy') p.roomHoming = true;
        else if (buff === 'nail') { p.roomBonusDamage += 1.4; p.roomStomp = true; }
        else if (buff === 'shadows') p.divineShieldTimer = Math.max(p.divineShieldTimer, 7.0);
        else if (buff === 'unicorn' || buff === 'gamekid') { p.divineShieldTimer = Math.max(p.divineShieldTimer, 5.5); p.unicornRampageTimer = 5.5; }
        else if (buff === 'unicorn_stump') { p.divineShieldTimer = Math.max(p.divineShieldTimer, 3.0); }
        else if (buff === 'breath') { p.divineShieldTimer = Math.max(p.divineShieldTimer, 2.2); }
        else if (buff === 'pony' || buff === 'white_pony') { p.divineShieldTimer = Math.max(p.divineShieldTimer, 1.5); p.unicornRampageTimer = 1.5; }
      },
      leapForward: (invulnSec, dist) => {
        const len = Math.hypot(p.facingX, p.facingY) || 1;
        p.invulnTimer = Math.max(p.invulnTimer, invulnSec);
        this.safeBlinkPlayer(p.facingX / len, p.facingY / len, dist, room);
        this.spawnParticles(p.x, p.y, '#4ade80', 16, 140);
      },
      spawnRandomFamiliarForFloor: () => {
        const choices: FamiliarKind[] = ['shooter_bolt', 'shooter_homing', 'shooter_laser', 'shooter_brim', 'shooter_demon', 'chaser_leech', 'stomp_leg'];
        this.spawnIsaacFamiliar(gameRng.pick(choices), true);
      },
      spawnPickupLoot: (kind) => {
        const sx = Math.max(FLOOR_LEFT + 60, Math.min(FLOOR_RIGHT - 60, p.x + 36));
        const sy = Math.max(FLOOR_TOP + 60, Math.min(FLOOR_BOTTOM - 60, p.y));
        if (kind === 'potion') {
          p.consumable = rollConsumable(p.consumable?.id);
        } else if (kind === 'pill') {
          const roll = gameRng.next();
          if (roll < 0.35) { p.hp = Math.min(p.maxHp, p.hp + 2); this.addText(p.x, p.y - 44, 'ELIXIR: +1 HEART!', '#4ade80'); }
          else if (roll < 0.65) { p.fireDelay = Math.max(0.09, p.fireDelay * 0.92); this.addText(p.x, p.y - 44, 'ELIXIR: +CAST SPEED!', '#38bdf8'); }
          else { p.damage += 0.45; this.addText(p.x, p.y - 44, 'ELIXIR: +POWER!', '#facc15'); }
        } else if (kind === 'relic') {
          const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, true, 'boss', this.getPoolOpts('boss'));
          room.pickups.push({ id: nextGenId(), x: sx, y: sy, kind: 'relic', relic: rel, bobPhase: 0 });
        } else if (kind === 'random') {
          const rk = gameRng.pick(['heart', 'soul_heart', 'gold', 'bomb', 'reroll'] as const);
          room.pickups.push({ id: nextGenId(), x: sx, y: sy, kind: rk, value: rk === 'gold' ? 5 : 1, bobPhase: 0 });
        } else {
          room.pickups.push({ id: nextGenId(), x: sx, y: sy, kind, value: kind === 'gold' ? 5 : 1, bobPhase: 0 });
        }
      },
      triggerConsumableFree: () => {
        if (!p.consumable) return false;
        const saved = p.consumable;
        this.activateConsumable();
        p.consumable = saved;
        return true;
      },
      hurtSelfForCost: (half) => {
        if (p.hp <= half && p.soulHp < half) {
          sfx.locked();
          this.addText(p.x, p.y - 26, 'NOT ENOUGH HEALTH!', '#ef4444');
          return false;
        }
        if (p.soulHp >= half) p.soulHp -= half;
        else p.hp -= half;
        return true;
      },
    });

    if (!ok) {
      if (paidSharpPlug) p.hp = Math.min(p.maxHp, p.hp + 2);
      this.emitHud();
      return;
    }

    if (item.oneTimeUse) {
      p.activeItem = null;
      p.trinket = null;
      p.trinketCharge = 0;
    } else if (isTimed) {
      p.activeTimedTimer = item.activeChargeTime ?? 4;
    } else if (!isFree) {
      // 9-Volt refunds 1 pip immediately after activation!
      p.trinketCharge = p.batteryMods.has('9volt') ? Math.min(reqCharge - 1, 1) : 0;
    }
    this.emitHud();
  }

  private activateConsumable(): void {
    const p = this.player;
    const c = p.consumable;
    if (!c) {
      sfx.locked();
      return;
    }
    p.consumable = null;
    sfx.unlockFanfare();
    if (c.id === 'flask_titans') {
      p.soulHp = Math.min(10, p.soulHp + 4);
      p.flaskActive = true;
      this.spawnParticles(p.x, p.y, '#38bdf8', 24, 160);
      this.addText(p.x, p.y - 30, 'FLASK OF THE TITANS!', '#38bdf8');
    } else if (c.id === 'free_action') {
      p.freeActionTimer = 6.0;
      this.spawnParticles(p.x, p.y, '#4ade80', 22, 160);
      this.addText(p.x, p.y - 30, 'FREE ACTION POTION!', '#4ade80');
    } else if (c.id === 'greater_prot') {
      p.absorbCharges += 2;
      this.spawnParticles(p.x, p.y, '#f97316', 24, 160);
      this.addText(p.x, p.y - 30, '2-HIT ELEMENTAL WARD!', '#f97316');
    } else if (c.id === 'swiftness_pot') {
      p.swiftnessTimer = 5.5;
      p.skillCooldown = 0;
      this.spawnParticles(p.x, p.y, '#facc15', 24, 175);
      this.addText(p.x, p.y - 30, 'SWIFTNESS ELIXIR!', '#facc15');
    } else if (c.id === 'soulstone_revive') {
      p.hp = Math.min(p.maxHp, p.hp + 3);
      this.spawnParticles(p.x, p.y, '#c084fc', 24, 160);
      this.addText(p.x, p.y - 30, 'SOULSTONE HEAL +1.5♥!', '#c084fc');
    } else if (c.id === 'mighty_rage') {
      p.mightyRageTimer = 7.0;
      this.spawnParticles(p.x, p.y, '#ef4444', 26, 175);
      this.addText(p.x, p.y - 30, 'MIGHTY RAGE (+42% DMG)!', '#ef4444');
    } else if (c.id === 'lip_invuln') {
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 3.5);
      this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer || Math.hypot(pr.x - p.x, pr.y - p.y) > 190);
      this.spawnParticles(p.x, p.y, '#fde047', 28, 190);
      this.addText(p.x, p.y - 30, 'INVULNERABILITY (3.5s)!', '#fde047');
    } else if (c.id === 'sapper_charge') {
      this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer);
      const nukeDmg = 55 + Math.round(Math.pow(this.floorIndex + 1, 1.55) * 32);
      this.detonateExplosion(p.x, p.y, 225, nukeDmg, this.currentRoom(), false);
      this.addText(p.x, p.y - 36, 'GOBLIN SAPPER NUKE!!', '#fb923c');
    } else if (c.id === 'noggenfogger') {
      const roll = gameRng.next();
      if (roll < 0.34) {
        p.noggenBuff = 'tiny';
        this.addText(p.x, p.y - 30, 'NOGGENFOGGER: TINY SPEEDSTER!', '#a3e635');
      } else if (roll < 0.67) {
        p.noggenBuff = 'skeleton';
        this.addText(p.x, p.y - 30, 'NOGGENFOGGER: SKELETON (+25% CRIT)!', '#e2e8f0');
      } else {
        p.soulHp = Math.min(10, p.soulHp + 4);
        this.addText(p.x, p.y - 30, 'NOGGENFOGGER: FEATHER (+2 SHIELDS)!', '#93c5fd');
      }
      this.spawnParticles(p.x, p.y, '#a3e635', 24, 165);
    } else if (c.id === 'mongoose_elixir') {
      p.mongooseActive = true;
      this.spawnParticles(p.x, p.y, '#2dd4bf', 24, 165);
      this.addText(p.x, p.y - 30, 'ELIXIR OF THE MONGOOSE!', '#2dd4bf');
    }
    if (this.hasCraft('alch_mixology')) {
      const wardGain = this.hasCraft('alch_flask_titans') ? 2 : 1;
      p.soulHp = Math.min(10, p.soulHp + wardGain);
      this.addText(p.x, p.y - 46, `ALCHEMY MIXOLOGY: +${wardGain === 2 ? '1' : '½'} WARD!`, '#4ade80');
    }
    this.emitHud();
  }

  private hasWorldBuff(id: string): boolean {
    return this.player.worldBuffs.some((w) => w.def.id === id);
  }

  private tryRerollShop(): void {
    const room = this.currentRoom();
    if (this.player.rerolls <= 0) return;

    if (room.kind === 'shop') {
      this.player.rerolls -= 1;
      restockShopRoom(
        room,
        this.ownedRelicIds,
        this.heroClass.id,
        this.player.activeSpec?.id,
        this.player.trinket?.id,
        this.runConfig.raceId,
        this.runConfig.challengeId,
        this.runConfig.curses,
        this.getPoolOpts('shop')
      );
      sfx.click();
      this.addText(STAGE_W / 2, STAGE_H / 2 - 44, 'SHOP RESTOCKED!', '#c084fc');
      this.emitHud();
      return;
    }

    // Isaac D6-Style Pedestal Reroll: rerolls relic pedestals within the SAME room's curated pool!
    const rerollable = room.pickups.filter(
      (pk) =>
        (pk.kind === 'relic' || pk.kind === 'deal_old_god' || pk.kind === 'deal_cathedral' || pk.kind === 'boss_rush_relic') &&
        Boolean(pk.relic)
    );
    if (rerollable.length === 0) return;

    this.player.rerolls -= 1;
    const roomPool: RollPoolOptions['roomPool'] =
      room.kind === 'secret'
        ? 'secret'
        : room.kind === 'observatory'
        ? 'observatory'
        : room.kind === 'boss'
        ? 'boss'
        : 'treasure';
    for (const pk of rerollable) {
      const targetPool =
        pk.kind === 'deal_old_god'
          ? 'old_god'
          : pk.kind === 'deal_cathedral'
          ? 'cathedral'
          : room.kind === 'cursed'
          ? 'tier_set'
          : roomPool;
      const rolled = rollRelic(
        this.ownedRelicIds,
        this.heroClass.id,
        this.player.activeSpec?.id,
        room.kind === 'boss' || room.kind === 'secret' || room.kind === 'observatory',
        targetPool === 'treasure' ? undefined : targetPool,
        this.getPoolOpts(roomPool)
      );
      pk.relic = rolled;
      if (pk.kind === 'deal_old_god') pk.heartCost = rolled.heartCost ?? 1;
      this.spawnParticles(pk.x, pk.y, '#c084fc', 18, 130);
    }
    sfx.secretReveal();
    this.addText(this.player.x, this.player.y - 36, 'RELICS REROLLED (D6)!', '#c084fc');
    this.emitHud();
  }

  private tryRevealSecretWalls(blastX: number, blastY: number, blastRadius: number, room: FloorRoom): void {
    let revealedAny = false;
    for (const sd of room.doorList) {
      const wx = sd.x + sd.w / 2;
      const wy = sd.y + sd.h / 2;
      if (Math.hypot(blastX - wx, blastY - wy) > blastRadius + 58) continue;

      if (sd.isSecret) {
        room.secretWalls[sd.dir] = false;
        room.doors[sd.dir] = true;
        const secret = this.rooms.get(this.keyOf(sd.targetGx, sd.targetGy));
        if (secret) {
          secret.known = true;
          // Clear matching secretWalls flag on all neighbors of this Secret Room
          for (const nb of new Set(this.rooms.values())) {
            for (const dir of ['N', 'S', 'E', 'W'] as const) {
              const ox = dir === 'E' ? 1 : dir === 'W' ? -1 : 0;
              const oy = dir === 'S' ? 1 : dir === 'N' ? -1 : 0;
              if (nb.gx + ox === secret.gx && nb.gy + oy === secret.gy) nb.secretWalls[dir] = false;
            }
          }
          this.relicBanner = secret.kind === 'super_secret' ? 'SUPER SECRET ROOM DISCOVERED!!' : 'SECRET ROOM DISCOVERED!';
        } else {
          this.relicBanner = 'SECRET ROOM DISCOVERED!';
        }
        revealedAny = true;
        sfx.secretReveal();
        saveStore.recordStat('secretsFound', 1);
        this.relicBannerTimer = 3.6;
        this.spawnParticles(wx, wy, '#facc15', 30, 180);
      } else {
        const target = this.rooms.get(this.keyOf(sd.targetGx, sd.targetGy));
        if (target?.kind === 'bedroom' && target.bedroomBoarded) {
          target.bedroomBoarded = false;
          sfx.secretReveal();
          this.spawnParticles(wx, wy, '#b45309', 26, 175);
          this.spawnParticles(wx, wy, '#f59e0b', 12, 130);
          this.addText(wx, wy - 16, 'PLANKS SHATTERED!', '#fbbf24');
          this.emitHud();
        }
      }
    }

    // Authentic Binding of Isaac Bedroom Secret: Bomb the center rug to uncover a Crawl Space Stash!
    if (room.kind === 'bedroom' && !room.bedroomRugBombed && Math.hypot(blastX - STAGE_W / 2, blastY - (STAGE_H / 2 + 24)) < blastRadius + 52) {
      room.bedroomRugBombed = true;
      sfx.secretReveal();
      const stashRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'secret', this.getPoolOpts('secret'));
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 + 24, kind: 'relic', relic: stashRelic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 - 58, y: STAGE_H / 2 + 52, kind: 'gold', value: 5, coinKind: 'nickel', bobPhase: 0.6 },
        { id: nextGenId(), x: STAGE_W / 2 + 58, y: STAGE_H / 2 + 52, kind: 'soul_heart', value: 2, bobPhase: 1.2 }
      );
      this.spawnParticles(STAGE_W / 2, STAGE_H / 2 + 24, '#facc15', 32, 190);
      this.relicBanner = 'CRAWL SPACE STASH UNCOVERED UNDER THE RUG!!';
      this.relicBannerTimer = 4.0;
      this.emitHud();
    }

    if (revealedAny) {
      rebuildFloorDoorLists(this.rooms);
      this.emitHud();
    }
  }

  private effectiveDamage(): number {
    const p = this.player;
    // Authentic Isaac-style square-root diminishing curve on accumulated bonus damage:
    // Floor I (+0..+1.5 bonus) feels crisp & impactful, while Floors V-IX stay tactical
    // instead of snowballing into effortless 1-shot deletes!
    const baseCharDmg = this.heroClass.stats.damage;
    const rawDmg = p.damage + p.roomBonusDamage;
    let dmg =
      rawDmg <= baseCharDmg
        ? rawDmg
        : baseCharDmg + 2.4 * (Math.sqrt(1 + (rawDmg - baseCharDmg) * 0.85) - 1);
    if (p.damageScaleMult > 1) dmg *= p.damageScaleMult;

    // Collect conditional/active multipliers & gently compress extreme stacks above 2.1x
    let buffMult = 1;
    if (this.heroClass.id === 'warrior') buffMult *= 1 + (p.classMeter / 100) * 0.25;
    else if (this.heroClass.id === 'druid' && p.eclipsePhase === 'solar') buffMult *= 1.18;
    if (this.runConfig.raceId === 'orc' && p.hp <= p.maxHp * 0.5) buffMult *= 1.2;
    if (p.berserkLowHp) {
      const missingRatio = Math.max(0, 1 - p.hp / Math.max(1, p.maxHp));
      buffMult *= 1 + missingRatio * 0.55;
    }
    if (p.coinPower) buffMult *= 1 + Math.min(0.45, p.gold * 0.01);
    if (p.crownOfLight && p.hp >= p.maxHp) buffMult *= 1.5;
    if (p.deadEye && p.deadEyeStacks > 0) buffMult *= 1 + p.deadEyeStacks * 0.06;
    if (p.glassCannon) buffMult *= 1.35;
    if (p.mightyRageTimer > 0) buffMult *= 1.35;
    if (p.crusaderWingsTimer > 0) buffMult *= 1.25;
    if (p.recklessTimer > 0) buffMult *= 1.18;
    if (p.flaskActive) buffMult *= this.hasCraft('alch_mixology') ? 1.2 : 1.15;
    if (this.hasWorldBuff('dragonslayer')) buffMult *= 1.18;
    if (this.hasWorldBuff('songflower')) buffMult *= 1.12;
    if (this.hasWorldBuff('zandalar')) buffMult *= 1.15;
    if (p.giantTimer > 0) buffMult *= 1.4;
    if (buffMult > 2.1) {
      buffMult = 2.1 + (buffMult - 2.1) * 0.42;
    }
    dmg *= buffMult;

    if (p.extraShots > 0) dmg *= 0.72;
    if (p.spreadShots > 0) dmg *= 0.62;
    if (p.twentyTwenty) dmg *= 0.8;
    if (p.conjoinedVolley) dmg *= 0.82;
    if (this.runConfig.challengeId === 'chal_hardcore') dmg *= 2.0;
    else if (this.runConfig.challengeId === 'chal_menagerie') dmg *= 0.25;
    return dmg;
  }

  private effectiveCritChance(): number {
    const p = this.player;
    let crit = p.critChance;
    if (p.mightyRageTimer > 0) crit += 0.18;
    if (p.crusaderWingsTimer > 0) crit += 0.25;
    if (p.recklessTimer > 0) crit += 0.28;
    if (p.mongooseActive) crit += 0.14;
    if (p.noggenBuff === 'skeleton') crit += 0.2;
    if (this.hasWorldBuff('dragonslayer')) crit += 0.15;
    if (this.hasWorldBuff('zandalar')) crit += 0.12;
    return Math.min(0.65, crit);
  }

  private effectiveMoveSpeed(): number {
    const p = this.player;
    let spd = p.moveSpeed;
    if (p.mongooseActive) spd += 22;
    if (this.hasWorldBuff('songflower')) spd += 18;
    if (this.hasWorldBuff('zandalar')) spd += 28;
    if (p.freeActionTimer > 0) spd *= 1.3;
    if (p.swiftnessTimer > 0) spd *= 1.45;
    if (p.skullDoomTimer > 0) spd *= 1.65;
    if (p.noggenBuff === 'tiny') spd *= 1.32;
    if (p.taurusRamp && p.taurusTimer > 0) spd += p.taurusTimer * 28;
    if (p.taurusRampageTimer > 0 || p.unicornRampageTimer > 0) spd *= 1.25;
    return Math.min(430, spd);
  }

  private effectiveFireDelay(): number {
    const p = this.player;
    let delay = p.fireDelay;
    if (this.heroClass.id === 'druid' && p.eclipsePhase === 'lunar') delay *= 0.86;
    else if (this.heroClass.id === 'warrior') delay *= 1 - (p.classMeter / 100) * 0.1;
    if (this.runConfig.raceId === 'troll') {
      const missingPct = Math.max(0, 1 - p.hp / Math.max(1, p.maxHp));
      delay *= 1 - missingPct * 0.22;
    }
    if (p.berserkLowHp) {
      const missingPct = Math.max(0, 1 - p.hp / Math.max(1, p.maxHp));
      delay *= 1 - missingPct * 0.22;
    }
    if (this.hasWorldBuff('songflower')) delay *= 0.9;
    if (this.hasWorldBuff('warchief')) delay *= 0.82;
    if (p.freeActionTimer > 0) delay *= 0.8;
    if (p.swiftnessTimer > 0) delay *= 0.82;
    if (p.recklessTimer > 0) delay *= 0.8;
    if (p.crusaderWingsTimer > 0) delay *= 0.88;
    if (p.skullDoomTimer > 0) delay *= 0.72;
    if (p.epiphora && p.epiphoraRamp > 0) delay *= 1 - p.epiphoraRamp * 0.3;
    return Math.max(p.soyMilk ? 0.075 : 0.135, delay);
  }

  private effectiveCooldownMult(): number {
    let mult = this.player.cooldownMult;
    if (this.hasWorldBuff('warchief')) mult *= 0.8;
    return Math.max(0.38, mult);
  }

  private safeBlinkPlayer(dx: number, dy: number, distance: number, room: FloorRoom): void {
    const p = this.player;
    for (let frac = 1; frac >= 0.2; frac -= 0.15) {
      const tx = Math.max(room.floorLeft + p.radius, Math.min(room.floorRight - p.radius, p.x + dx * distance * frac));
      const ty = Math.max(room.floorTop + p.radius, Math.min(room.floorBottom - p.radius, p.y + dy * distance * frac));
      const blocked =
        (room.cutoutRect !== null && this.circleHitsRect(tx, ty, p.radius, room.cutoutRect)) ||
        room.solids.some((s) => this.circleHitsRect(tx, ty, p.radius, s)) ||
        room.pits.some((pit) => !pit.bridged && this.circleHitsRect(tx, ty, p.radius, pit));
      if (!blocked) {
        p.x = tx;
        p.y = ty;
        return;
      }
    }
  }

  private triggerSignatureSkill(): void {
    const p = this.player;
    if (p.skillCooldown > 0) return;

    p.skillCooldown = this.heroClass.signatureSkill.cooldown * this.effectiveCooldownMult();
    sfx.skill();
    p.novaRingTimer = 0.36;
    p.novaRingColor = p.activeSpec?.color ?? this.heroClass.color;

    const room = this.currentRoom();
    const id = this.heroClass.id;
    const specId = p.activeSpec?.id;
    const baseDmg = this.effectiveDamage();
    const castId = ++this.skillCastSeq;
    const aimAng = Math.atan2(p.facingY, p.facingX);
    const aimX = Math.cos(aimAng);
    const aimY = Math.sin(aimAng);
    const clampX = (x: number, pad = 44) => Math.max(room.floorLeft + pad, Math.min(room.floorRight - pad, x));
    const clampY = (y: number, pad = 44) => Math.max(room.floorTop + pad, Math.min(room.floorBottom - pad, y));

    // Helper: clear nearby enemy bullets within radius
    const clearBullets = (cx: number, cy: number, rad: number, col: string) => {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.fromPlayer && Math.hypot(pr.x - cx, pr.y - cy) < rad) {
          this.spawnParticles(pr.x, pr.y, col, 4, 70);
          this.projectiles.splice(i, 1);
        }
      }
    };

    // ==================== 30 BALANCED SPEC-EVOLVED [SPACE] ABILITIES ====================
    if (specId === 'spec_warrior_arms') {
      // Arms: Mortal Execute — frontal crescent cleave sundering armor (+22% DMG) & executing low-HP foes!
      for (const e of room.enemies) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 195) {
          const dot = (dx / (dist || 1)) * aimX + (dy / (dist || 1)) * aimY;
          if (dot > 0.1 || dist < 68) {
            const execMult = e.hp / e.maxHp < 0.35 ? 3.5 : 2.4;
            this.damageEnemy(e, baseDmg * execMult, aimX * 140, aimY * 140, false, true);
            e.sunderTimer = Math.max(e.sunderTimer ?? 0, 3.5);
          }
        }
      }
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.16, baseDmg * 1.05, 175, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x + aimX * 52, p.y + aimY * 52, '#f5d08a', 30, 210);
      this.addText(p.x, p.y - 28, 'MORTAL EXECUTE!! (ARMOR SUNDERED)', '#f5d08a');
    } else if (specId === 'spec_warrior_fury') {
      // Fury: Recklessness — 2.8s crimson rage surge (+power/crit/speed) + 8 steel shockwaves!
      p.recklessTimer = Math.max(p.recklessTimer, 2.8);
      p.swiftnessTimer = Math.max(p.swiftnessTimer, 2.0);
      for (let i = 0; i < 8; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + (Math.PI * 2 * i) / 8, baseDmg * 1.05, 165, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#ef4444', 32, 220);
      this.addText(p.x, p.y - 28, 'RECKLESSNESS!! (CRIT SURGE)', '#ef4444');
    } else if (specId === 'spec_warrior_prot') {
      // Protection: Shockwave Bulwark — frontal seismic stun cone + 2.0s Shield Wall!
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 2.0);
      clearBullets(p.x, p.y, 130, '#60a5fa');
      for (const e of room.enemies) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 220 && ((dx / (dist || 1)) * aimX + (dy / (dist || 1)) * aimY > 0.15 || dist < 80)) {
          this.damageEnemy(e, baseDmg * 2.35, aimX * 200, aimY * 200, false, true);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.1 : 2.6);
        }
      }
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.18, baseDmg * 0.95, 195, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x + aimX * 45, p.y + aimY * 45, '#60a5fa', 30, 195);
      this.addText(p.x, p.y - 28, 'SHOCKWAVE BULWARK!', '#60a5fa');
    } else if (specId === 'spec_mage_frost') {
      // Frost: Blizzard Storm — calls a targeted glacial hailstorm scaling cleanly off baseDmg!
      const centerX = clampX(p.x + aimX * 155, 65);
      const centerY = clampY(p.y + aimY * 155, 65);
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        const r = i === 0 ? 0 : 48 + Math.random() * 44;
        const t = 0.25 + i * 0.14;
        this.zones.push({
          x: clampX(centerX + Math.cos(ang) * r),
          y: clampY(centerY + Math.sin(ang) * r),
          radius: 76,
          timer: t,
          maxTimer: t,
          kind: 'mortar',
          color: '#38bdf8',
          damagesEnemies: true,
          customDmg: baseDmg * 1.55,
          skillCastId: castId,
        });
      }
      for (const e of room.enemies) {
        if (Math.hypot(e.x - centerX, e.y - centerY) < 160) {
          e.chillTimer = Math.max(e.chillTimer, 4.5);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.8 : 2.0);
        }
      }
      this.spawnParticles(centerX, centerY, '#67e8f9', 32, 190);
      this.addText(p.x, p.y - 28, 'BLIZZARD STORM!!', '#38bdf8');
    } else if (specId === 'spec_mage_fire') {
      // Fire: Pyroblast & Dragon's Breath — scorching frontal cone + exploding Pyroblast!
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.16, baseDmg * 0.95, 190, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnPlayerProjectile(p.x, p.y, aimAng, baseDmg * 2.35, p.range + 90, false, false, 1.65, { explosive: true });
      for (const e of room.enemies) {
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 185 && (dx / (dist || 1)) * aimX + (dy / (dist || 1)) * aimY > 0.25) {
          this.damageEnemy(e, baseDmg * 1.45, 0, 0, false, true);
          e.burnTimer = Math.max(e.burnTimer, 5.0);
        }
      }
      this.spawnParticles(p.x + aimX * 42, p.y + aimY * 42, '#f97316', 34, 215);
      this.addText(p.x, p.y - 28, "PYROBLAST & DRAGON'S BREATH!!", '#f97316');
    } else if (specId === 'spec_mage_arcane') {
      // Arcane: Arcane Orb Volley — piercing violet Arcane Beam + 5 homing Arcane Missiles!
      this.fireFelBeam(p.x, p.y, aimAng, baseDmg * 2.1, false, 1.65, '#c084fc', false);
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.3, baseDmg * 1.0, p.range + 80, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#e879f9', 28, 195);
      this.addText(p.x, p.y - 28, 'ARCANE ORB VOLLEY!!', '#c084fc');
    } else if (specId === 'spec_hunter_bm') {
      // Beast Mastery: Alpha Stampede — summons 2 temporary Alpha Spirit Wolves (4.8s) + Bestial Wrath frenzy!
      for (const pet of this.companions) if (pet.kind === 'wolf') pet.frenzyTimer = 5.0;
      for (const side of [-1, 1]) {
        const px = clampX(p.x - aimY * side * 34);
        const py = clampY(p.y + aimX * side * 34);
        this.companions.push({ kind: 'wolf', x: px, y: py, vx: 0, vy: 0, attackTimer: 0.15, life: 4.8, frenzyTimer: 4.8, label: 'Alpha Spirit' });
      }
      this.spawnParticles(p.x, p.y, '#84cc16', 28, 175);
      this.addText(p.x, p.y - 28, 'ALPHA STAMPEDE!! (+2 SPIRIT WOLVES)', '#84cc16');
    } else if (specId === 'spec_hunter_mm') {
      // Marksmanship: Trueshot Railbeam — blinding room-spanning emerald sniper beam (guaranteed crit!)
      this.fireFelBeam(p.x, p.y, aimAng, baseDmg * 2.65, true, 1.65, '#4ade80', true);
      for (const sp of [-0.08, 0.08]) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + sp, baseDmg * 0.95, p.range + 110, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x + aimX * 26, p.y + aimY * 26, '#86efac', 22, 190);
      this.addText(p.x, p.y - 28, 'TRUESHOT RAILBEAM!!', '#4ade80');
    } else if (specId === 'spec_hunter_survival') {
      // Survival: Explosive Traps — hurls 3 armed fiery/frost traps scaling cleanly off baseDmg!
      for (let i = 0; i < 3; i++) {
        const ang = aimAng + (i - 1) * 0.42;
        const trapTimer = 0.42 + i * 0.12;
        this.zones.push({
          x: clampX(p.x + Math.cos(ang) * 110),
          y: clampY(p.y + Math.sin(ang) * 110),
          radius: 86,
          timer: trapTimer,
          maxTimer: trapTimer,
          kind: 'mortar',
          color: '#f59e0b',
          damagesEnemies: true,
          customDmg: baseDmg * 2.15,
          skillCastId: castId,
        });
      }
      for (const e of room.enemies) {
        if (Math.hypot(e.x - (p.x + aimX * 110), e.y - (p.y + aimY * 110)) < 140) e.chillTimer = 3.5;
      }
      this.addText(p.x, p.y - 28, 'EXPLOSIVE TRAP VOLLEY!!', '#f59e0b');
    } else if (specId === 'spec_rogue_assassination') {
      // Assassination: Envenom Flask — consumes CP to hurl a toxic flask bursting into acid pool + darts!
      const cp = Math.floor(p.classMeter);
      p.classMeter = 0;
      const tx = clampX(p.x + aimX * 135);
      const ty = clampY(p.y + aimY * 135);
      this.tempPuddles.push({ x: tx, y: ty, radius: 66 + cp * 6, life: 3.5, maxLife: 3.5, color: '#65a30d', friendlyPoison: true });
      for (const e of room.enemies) {
        if (Math.hypot(e.x - tx, e.y - ty) < 120 + cp * 10) {
          this.damageEnemy(e, baseDmg * (2.1 + cp * 0.28), 0, 0, false, true);
          e.burnTimer = Math.max(e.burnTimer, 4.5);
        }
      }
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(tx, ty, aimAng + i * 0.45, baseDmg * (0.9 + cp * 0.12), 185, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(tx, ty, '#a3e635', 32, 200);
      this.addText(p.x, p.y - 28, cp > 0 ? `ENVENOM FLASK (${cp} CP)!!` : 'ENVENOM FLASK!', '#a3e635');
    } else if (specId === 'spec_rogue_subtlety') {
      // Subtlety: Smoke Bomb — drops 3s Smoke Cloud deleting bullets, granting Stealth & ambush pulse!
      const cp = Math.floor(p.classMeter);
      p.classMeter = 0;
      p.smokeBombTimer = 3.0;
      p.smokeBombX = p.x;
      p.smokeBombY = p.y;
      p.vanishTimer = Math.max(p.vanishTimer, 1.7);
      p.recklessTimer = Math.max(p.recklessTimer, 2.0 + cp * 0.18);
      clearBullets(p.x, p.y, 165, '#facc15');
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 175) {
          this.damageEnemy(e, baseDmg * (1.8 + cp * 0.2), 0, 0, false, true);
        }
      }
      this.spawnParticles(p.x, p.y, '#94a3b8', 36, 170);
      this.addText(p.x, p.y - 28, 'SMOKE BOMB!! (BULLETS CLEARED + STEALTH)', '#facc15');
    } else if (specId === 'spec_rogue_combat') {
      // Combat: Adrenaline Rush — 2.8s attack/move haste + 5 golden Blade Flurry waves!
      const cp = Math.floor(p.classMeter);
      p.classMeter = 0;
      p.recklessTimer = Math.max(p.recklessTimer, 2.8);
      p.swiftnessTimer = Math.max(p.swiftnessTimer, 2.5);
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.18, baseDmg * (0.95 + cp * 0.12), 195, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#fb923c', 30, 195);
      this.addText(p.x, p.y - 28, 'ADRENALINE RUSH!!', '#fb923c');
    } else if (specId === 'spec_priest_holy') {
      // Holy: Divine Lightwell — heals ½ Heart, clears close bullets & blasts golden lightwaves!
      if (this.runConfig.challengeId !== 'chal_hardcore' && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1);
      else p.soulHp = Math.min(10, p.soulHp + 2);
      clearBullets(p.x, p.y, 185, '#fef08a');
      p.consecrationTimer = 3.6;
      p.consecrationX = p.x;
      p.consecrationY = p.y;
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 225) {
          this.damageEnemy(e, baseDmg * 2.05, 0, 0, false, true);
        }
      }
      this.spawnParticles(p.x, p.y, '#fef08a', 34, 200);
      this.addText(p.x, p.y - 28, 'DIVINE LIGHTWELL! +½♥', '#fef08a');
    } else if (specId === 'spec_priest_shadow') {
      // Shadow: Void Eruption & Psychic Scream — stuns/knocks back nearby foes + 5 homing Void Tendrils!
      for (const e of room.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 225) {
          this.damageEnemy(e, baseDmg * 2.2, ((e.x - p.x) / (d || 1)) * 225, ((e.y - p.y) / (d || 1)) * 225, false, true);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.0 : 2.5);
        }
      }
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.24, baseDmg * 1.25, p.range + 90, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#a855f7', 34, 215);
      this.addText(p.x, p.y - 28, 'VOID ERUPTION & SCREAM!!', '#c084fc');
    } else if (specId === 'spec_priest_disc') {
      // Discipline: Power Word: Barrier — 2.2s Divine Shield + Shield Heart + focused Penance!
      p.soulHp = Math.min(10, p.soulHp + 2);
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 2.2);
      clearBullets(p.x, p.y, 150, '#93c5fd');
      this.fireFelBeam(p.x, p.y, aimAng, baseDmg * 2.1, false, 1.65, '#93c5fd', true);
      for (const sp of [-0.14, 0.14]) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + sp, baseDmg * 0.95, p.range + 75, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#93c5fd', 30, 185);
      this.addText(p.x, p.y - 28, 'POWER WORD: BARRIER!', '#93c5fd');
    } else if (specId === 'spec_warlock_affliction') {
      // Affliction: Seed of Corruption — curses EVERY enemy in the room + delayed shadow seed detonation!
      const shards = Math.floor(p.classMeter);
      p.classMeter = 0;
      const mult = 2.4 + shards * 0.45;
      for (const e of room.enemies) {
        if (e.isDummy) continue;
        this.damageEnemy(e, baseDmg * mult, 0, 0, false, true);
        e.burnTimer = Math.max(e.burnTimer, 5.0);
        e.chillTimer = Math.max(e.chillTimer, 3.2);
        this.arcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.28, color: '#a855f7' });
        this.spawnParticles(e.x, e.y, '#c084fc', 12, 130);
        this.zones.push({
          x: clampX(e.x),
          y: clampY(e.y),
          radius: 72,
          timer: 0.55,
          maxTimer: 0.55,
          kind: 'mortar',
          color: '#a855f7',
          damagesEnemies: true,
          customDmg: baseDmg * 1.25,
          skillCastId: castId,
        });
      }
      this.addText(p.x, p.y - 28, 'SEED OF CORRUPTION!!', '#c084fc');
    } else if (specId === 'spec_warlock_destruction') {
      // Destruction: Rain of Fel Fire — meteor shower of green Fel Infernals scaling off baseDmg!
      const shards = Math.floor(p.classMeter);
      p.classMeter = 0;
      const drops = 5 + shards;
      for (let i = 0; i < drops; i++) {
        const target = room.enemies.length > 0 ? room.enemies[i % room.enemies.length] : null;
        const spreadX = i >= room.enemies.length ? (Math.random() - 0.5) * 120 : 0;
        const spreadY = i >= room.enemies.length ? (Math.random() - 0.5) * 95 : 0;
        const tx = clampX(target ? target.x + spreadX : p.x + aimX * 140 + (Math.random() - 0.5) * 180);
        const ty = clampY(target ? target.y + spreadY : p.y + aimY * 140 + (Math.random() - 0.5) * 140);
        const rainTimer = 0.38 + i * 0.11;
        this.zones.push({
          x: tx,
          y: ty,
          radius: 84,
          timer: rainTimer,
          maxTimer: rainTimer,
          kind: 'mortar',
          color: '#4ade80',
          damagesEnemies: true,
          customDmg: baseDmg * 1.65,
          skillCastId: castId,
        });
      }
      this.addText(p.x, p.y - 28, 'RAIN OF FEL FIRE!!', '#4ade80');
    } else if (specId === 'spec_warlock_demo') {
      // Demonology: Call Dreadstalkers — summons 2 Fel Dreadstalkers (4.8s) + Fel Imp Metamorphosis frenzy!
      p.soulHp = Math.min(10, p.soulHp + 1);
      for (const pet of this.companions) if (pet.kind === 'fel_imp') pet.frenzyTimer = 5.0;
      for (const side of [-1, 1]) {
        this.companions.push({
          kind: 'wolf',
          x: clampX(p.x + side * 32),
          y: clampY(p.y + 18),
          vx: 0,
          vy: 0,
          attackTimer: 0.15,
          life: 4.8,
          frenzyTimer: 4.8,
          label: 'Dreadstalker',
        });
      }
      this.spawnParticles(p.x, p.y, '#ec4899', 30, 200);
      this.addText(p.x, p.y - 28, 'CALL DREADSTALKERS!!', '#f472b6');
    } else if (specId === 'spec_paladin_ret') {
      // Retribution: Avenging Wrath — Golden Crusader Wings (3.2s power + crit surge) + 5 Wake of Ashes waves!
      p.classMeter = 0;
      p.crusaderWingsTimer = 3.2;
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.16, baseDmg * 1.1, 225, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#fde047', 34, 210);
      this.addText(p.x, p.y - 28, 'AVENGING WRATH!! (CRUSADER WINGS)', '#fde047');
    } else if (specId === 'spec_paladin_prot') {
      // Protection: Avenger's Shield — chain-bounces across up to 5 enemies stunning each + 2.0s Aegis!
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 2.0);
      const hitSet = new Set<number>();
      let prevX = p.x;
      let prevY = p.y;
      let firstTarget: RoomEnemy | null = null;
      for (let bounce = 0; bounce < 5; bounce++) {
        let best: RoomEnemy | null = null;
        let bestD = 320;
        for (const e of room.enemies) {
          if (hitSet.has(e.id) || e.isDummy) continue;
          const d = Math.hypot(e.x - prevX, e.y - prevY);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        if (!best) break;
        if (!firstTarget) firstTarget = best;
        hitSet.add(best.id);
        this.arcs.push({ x1: prevX, y1: prevY, x2: best.x, y2: best.y, life: 0.34, color: '#60a5fa' });
        this.damageEnemy(best, baseDmg * 2.5, 0, 0, false, true);
        best.stunTimer = Math.max(best.stunTimer, best.isBoss ? 0.9 : 2.3);
        this.spawnParticles(best.x, best.y, '#93c5fd', 12, 130);
        prevX = best.x;
        prevY = best.y;
      }
      // On solo Boss fights, shield ricochets back once for bonus holy impact!
      if (hitSet.size === 1 && firstTarget && firstTarget.hp > 0) {
        this.damageEnemy(firstTarget, baseDmg * 1.15, 0, 0, false, true);
        this.arcs.push({ x1: firstTarget.x, y1: firstTarget.y, x2: p.x, y2: p.y, life: 0.3, color: '#fde047' });
      }
      this.addText(p.x, p.y - 28, `AVENGER'S SHIELD!! (${hitSet.size} HITS)`, '#60a5fa');
    } else if (specId === 'spec_paladin_holy') {
      // Holy: Pillar of Light — heals +1 Heart, clears bullets & fires radiant Holy Shock cross-beams!
      p.hp = Math.min(p.maxHp, p.hp + 2);
      clearBullets(p.x, p.y, 200, '#fef08a');
      p.consecrationTimer = 3.2;
      p.consecrationX = p.x;
      p.consecrationY = p.y;
      for (let k = 0; k < 4; k++) {
        this.fireFelBeam(p.x, p.y, aimAng + (Math.PI / 2) * k, baseDmg * 1.65, false, 1.65, '#fef08a', true);
      }
      this.addText(p.x, p.y - 28, 'PILLAR OF LIGHT!! +1♥', '#fef08a');
    } else if (specId === 'spec_shaman_elemental') {
      // Elemental: Thunderstorm — blasts nearby enemies with sky lightning + overcharged Storm Totem!
      this.companions = this.companions.filter((c) => c.kind !== 'totem' || c.life < 0);
      this.companions.push({ kind: 'totem', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0.14, life: 5.5, frenzyTimer: 5.5 });
      for (const e of room.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 320) {
          this.damageEnemy(e, baseDmg * 2.2, ((e.x - p.x) / (d || 1)) * 180, ((e.y - p.y) / (d || 1)) * 180, false, true);
          this.arcs.push({ x1: e.x, y1: e.y - 160, x2: e.x, y2: e.y, life: 0.3, color: '#38bdf8' });
          this.arcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.24, color: '#bae6fd' });
        }
      }
      this.addText(p.x, p.y - 28, 'THUNDERSTORM OVERLOAD!!', '#38bdf8');
    } else if (specId === 'spec_shaman_enhancement') {
      // Enhancement: Feral Spirit Wolves — summons 2 Flaming Spirit Wolves (4.6s) + Windfury surge!
      p.recklessTimer = Math.max(p.recklessTimer, 2.5);
      p.swiftnessTimer = Math.max(p.swiftnessTimer, 2.5);
      for (const side of [-1, 1]) {
        this.companions.push({
          kind: 'wolf',
          x: clampX(p.x + side * 34),
          y: clampY(p.y + 12),
          vx: 0,
          vy: 0,
          attackTimer: 0.14,
          life: 4.6,
          frenzyTimer: 4.6,
          label: 'Spirit Wolf',
        });
      }
      this.spawnParticles(p.x, p.y, '#fb923c', 28, 190);
      this.addText(p.x, p.y - 28, 'FERAL SPIRIT WOLVES!!', '#fb923c');
    } else if (specId === 'spec_shaman_resto') {
      // Restoration: Healing Tide Totem — plants tidal totem, chills & damages nearby foes + heals ½♥ + Shield!
      this.companions = this.companions.filter((c) => c.kind !== 'totem' || c.life < 0);
      this.companions.push({ kind: 'totem', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0.18, life: 5.8, frenzyTimer: 0 });
      if (this.runConfig.challengeId !== 'chal_hardcore' && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1);
      p.soulHp = Math.min(10, p.soulHp + 1);
      clearBullets(p.x, p.y, 160, '#2dd4bf');
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 230) {
          this.damageEnemy(e, baseDmg * 1.6, 0, 0, false, true);
          e.chillTimer = 4.0;
        }
      }
      this.addText(p.x, p.y - 28, 'HEALING TIDE TOTEM! +½♥ +SHIELD', '#2dd4bf');
    } else if (specId === 'spec_druid_balance') {
      // Balance: Solar Beam — searing golden room-spanning sunbeam + 6 homing Astral Stars!
      p.eclipsePhase = p.eclipsePhase === 'lunar' ? 'solar' : 'lunar';
      this.fireFelBeam(p.x, p.y, aimAng, baseDmg * 2.55, false, 1.65, '#f59e0b', false);
      for (let i = 0; i < 6; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + (Math.PI * 2 * i) / 6, baseDmg * 1.0, p.range + 85, true, false, 1.65, { skillCastId: castId });
      }
      this.addText(p.x, p.y - 28, 'SOLAR BEAM!!', '#f59e0b');
    } else if (specId === 'spec_druid_feral') {
      // Feral: Tiger's Fury & Savage Roar — stuns nearby foes + 2.8s Tiger's Fury crit/speed surge!
      p.recklessTimer = Math.max(p.recklessTimer, 2.8);
      p.swiftnessTimer = Math.max(p.swiftnessTimer, 2.6);
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 185) {
          this.damageEnemy(e, baseDmg * 1.85, 0, 0, false, true);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.9 : 2.1);
          e.burnTimer = Math.max(e.burnTimer, 4.0);
        }
      }
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.16, baseDmg * 1.0, 170, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#ea580c', 28, 195);
      this.addText(p.x, p.y - 28, "TIGER'S FURY & SAVAGE ROAR!!", '#ea580c');
    } else if (specId === 'spec_druid_resto') {
      // Restoration: Entangling Roots & Tranquility — heals +1 Heart & roots nearby enemies solid!
      p.hp = Math.min(p.maxHp, p.hp + 2);
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 255) {
          this.damageEnemy(e, baseDmg * 2.6, 0, 0, false, true);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.1 : 3.0);
        }
      }
      this.spawnParticles(p.x, p.y, '#4ade80', 34, 200);
      this.addText(p.x, p.y - 28, 'ENTANGLING ROOTS & TRANQUILITY! +1♥', '#4ade80');
    } else if (specId === 'spec_kage_ronin') {
      // Eclipse Ronin: Judgement Cut — 5 instant crimson X-slashes across nearest enemies + Shadow Clone!
      this.companions = this.companions.filter((c) => c.kind !== 'kage_clone');
      this.companions.push({ kind: 'kage_clone', x: clampX(p.x - aimX * 36), y: clampY(p.y - aimY * 36), vx: 0, vy: 0, attackTimer: 0.18, life: 4.5, frenzyTimer: 0 });
      const targets = [...room.enemies].filter((e) => !e.isDummy).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 5);
      for (const t of targets) {
        this.damageEnemy(t, baseDmg * 2.5, 0, 0, false, true);
        this.arcs.push({ x1: t.x - 24, y1: t.y - 24, x2: t.x + 24, y2: t.y + 24, life: 0.32, color: '#e11d48' });
        this.arcs.push({ x1: t.x + 24, y1: t.y - 24, x2: t.x - 24, y2: t.y + 24, life: 0.32, color: '#fda4af' });
        this.spawnParticles(t.x, t.y, '#e11d48', 14, 155);
      }
      if (targets.length === 1 && targets[0].hp > 0) {
        this.damageEnemy(targets[0], baseDmg * 1.15, 0, 0, false, true);
      }
      this.addText(p.x, p.y - 28, 'JUDGEMENT CUT!!', '#e11d48');
    } else if (specId === 'spec_kage_void') {
      // Void Phantom: Umbral Twin Clones — summons TWO flanking Void Clones + 1.6s Void Stealth!
      this.companions = this.companions.filter((c) => c.kind !== 'kage_clone');
      for (const side of [-1, 1]) {
        this.companions.push({
          kind: 'kage_clone',
          x: clampX(p.x - aimY * side * 48),
          y: clampY(p.y + aimX * side * 48),
          vx: 0,
          vy: 0,
          attackTimer: 0.2,
          life: 4.5,
          frenzyTimer: 0,
          label: 'Void Clone',
        });
      }
      p.vanishTimer = Math.max(p.vanishTimer, 1.6);
      clearBullets(p.x, p.y, 130, '#c084fc');
      this.spawnParticles(p.x, p.y, '#c084fc', 28, 175);
      this.addText(p.x, p.y - 28, 'UMBRAL TWIN CLONES!!', '#c084fc');
    } else if (specId === 'spec_kage_bloodmoon') {
      // Blood Moon: Crimson Lotus — 12 burning lifesteal shurikens radiating in a lotus bloom!
      for (let i = 0; i < 12; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + (Math.PI * 2 * i) / 12, baseDmg * 1.35, 215, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#f43f5e', 34, 210);
      this.addText(p.x, p.y - 28, 'CRIMSON LOTUS DANCE!!', '#f43f5e');

    // ==================== 10 BALANCED BASE CLASS [SPACE] ABILITIES ====================
    } else if (id === 'warrior') {
      // Warrior Base: Whirlwind / Bladestorm — 1.3s/1.6s spinning steel vortex slicing foes & blocking shots!
      const empowered = p.classMeter >= 80;
      p.whirlwindTimer = empowered ? 1.6 : 1.3;
      if (empowered) {
        p.classMeter = 20;
        p.divineShieldTimer = Math.max(p.divineShieldTimer, 1.2);
      }
      this.spawnParticles(p.x, p.y, '#f4d684', 24, 170);
      this.addText(p.x, p.y - 28, empowered ? 'BLADESTORM!!' : 'WHIRLWIND!!', '#f4d684');
    } else if (id === 'mage') {
      // Mage Base: Frost Nova — glacial freeze ring setting up 1.35x Shatter crits!
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 205) {
          this.damageEnemy(e, baseDmg * 3.3, 0, 0, false, true);
          e.chillTimer = 3.8;
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.8 : 2.3);
        }
      }
      clearBullets(p.x, p.y, 120, '#67e8f9');
      this.spawnParticles(p.x, p.y, '#67e8f9', 32, 200);
      this.addText(p.x, p.y - 28, 'FROST NOVA!! (SHATTER READY)', '#3FC7EB');
    } else if (id === 'hunter') {
      // Hunter Base: Multi-Shot & Wolf Call — 7-arrow aimed fan + Timber Wolf hunting frenzy!
      for (let i = -3; i <= 3; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.13, baseDmg * 1.25, p.range, p.pierce, false, 1.65, { skillCastId: castId });
      }
      for (const pet of this.companions) if (pet.kind === 'wolf') pet.frenzyTimer = 3.8;
      this.addText(p.x, p.y - 28, 'MULTI-SHOT & WOLF FRENZY!', '#AAD372');
    } else if (id === 'rogue') {
      // Rogue Base: Fan of Knives — spends Combo Points for spiraling poisoned blade burst!
      const cp = Math.floor(p.classMeter);
      p.classMeter = 0;
      const blades = 8 + cp * 2;
      const mult = 1.15 + cp * 0.16;
      for (let i = 0; i < blades; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + (Math.PI * 2 * i) / blades, baseDmg * mult, 195, true, cp >= 5, 1.5, { skillCastId: castId });
      }
      this.addText(p.x, p.y - 28, cp > 0 ? `FAN OF KNIVES (${cp} CP)!!` : 'FAN OF KNIVES!', '#FFF468');
    } else if (id === 'priest') {
      // Priest Base: Holy Nova — heals ½ Heart, erases close bullets & blasts nearby foes!
      if (this.runConfig.challengeId !== 'chal_hardcore' && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1);
      else p.soulHp = Math.min(10, p.soulHp + 1);
      clearBullets(p.x, p.y, 165, '#fef08a');
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 195) this.damageEnemy(e, baseDmg * 2.9, 0, 0, false, true);
      }
      this.spawnParticles(p.x, p.y, '#fde047', 28, 185);
      this.addText(p.x, p.y - 28, 'HOLY NOVA! +½♥', '#fef08a');
    } else if (id === 'warlock') {
      // Warlock Base: Chaos Fel Nova — consumes Soul Shards for cursed green flame detonations!
      const shards = Math.floor(p.classMeter);
      p.classMeter = 0;
      const dmgMult = 1.85 + shards * 0.45;
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 195) {
          this.damageEnemy(e, baseDmg * dmgMult, 0, 0, false, true);
          e.burnTimer = Math.max(e.burnTimer, 3.2);
        }
      }
      const extraBolts = 5 + shards;
      for (let i = 0; i < extraBolts; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + (Math.PI * 2 * i) / extraBolts, baseDmg * (0.95 + shards * 0.14), 255, true, false, 1.65, { skillCastId: castId });
      }
      this.spawnParticles(p.x, p.y, '#4ade80', 30, 200);
      this.addText(p.x, p.y - 28, shards > 0 ? `CHAOS FEL NOVA (${shards} SHARDS)!!` : 'CHAOS FEL NOVA!', '#4ade80');
    } else if (id === 'paladin') {
      // Paladin Base: Consecration — immediate holy burst + 3.5s sanctified floor + Divine Shield at 3 Holy Power!
      p.consecrationTimer = 3.5;
      p.consecrationX = p.x;
      p.consecrationY = p.y;
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 120) {
          this.damageEnemy(e, baseDmg * 1.4, 0, 0, false, true);
        }
      }
      const shielded = p.classMeter >= 3;
      if (shielded) {
        p.classMeter = 0;
        p.divineShieldTimer = 2.0;
      }
      this.spawnParticles(p.x, p.y, '#facc15', 26, 160);
      this.addText(p.x, p.y - 28, shielded ? 'DIVINE SHIELD + CONSECRATION!!' : 'CONSECRATION!', '#fde047');
    } else if (id === 'shaman') {
      // Shaman Base: Storm Totem — initial lightning pulse + 5.5s Elemental Storm Totem!
      this.companions = this.companions.filter((c) => c.kind !== 'totem' || c.life < 0);
      this.companions.push({ kind: 'totem', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0.16, life: 5.5, frenzyTimer: 0 });
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 195) {
          this.damageEnemy(e, baseDmg * 1.6, 0, 0, false, true);
          this.arcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.22, color: '#38bdf8' });
        }
      }
      this.addText(p.x, p.y - 28, 'STORM TOTEM DEPLOYED!', '#38bdf8');
    } else if (id === 'druid') {
      // Druid Base: Starfall Eclipse — rains 5 Astral Starfalls scaling cleanly off baseDmg + flips Eclipse!
      p.eclipsePhase = p.eclipsePhase === 'lunar' ? 'solar' : 'lunar';
      const starColor = p.eclipsePhase === 'solar' ? '#fb923c' : '#93c5fd';
      const targets = room.enemies.filter((e) => !e.isDummy);
      for (let i = 0; i < 5; i++) {
        const t = targets.length > 0 ? targets[i % targets.length] : null;
        const tx = clampX(t ? t.x + (Math.random() - 0.5) * 40 : p.x + (Math.random() - 0.5) * 260);
        const ty = clampY(t ? t.y + (Math.random() - 0.5) * 40 : p.y + (Math.random() - 0.5) * 200);
        const st = 0.22 + i * 0.12;
        this.zones.push({
          x: tx,
          y: ty,
          radius: 66,
          timer: st,
          maxTimer: st,
          kind: 'mortar',
          color: starColor,
          damagesEnemies: true,
          customDmg: baseDmg * 1.45,
          skillCastId: castId,
        });
      }
      this.addText(p.x, p.y - 28, p.eclipsePhase === 'solar' ? 'SOLAR STARFALL!!' : 'LUNAR STARFALL!!', starColor);
    } else if (id === 'kage') {
      // Kage Base: Shadow Clone Jutsu — flanking slash pulse + 4.5s autonomous Shadow Clone!
      this.companions = this.companions.filter((c) => c.kind !== 'kage_clone');
      const cx = clampX(p.x - aimX * 36);
      const cy = clampY(p.y - aimY * 36);
      this.companions.push({ kind: 'kage_clone', x: cx, y: cy, vx: 0, vy: 0, attackTimer: 0.2, life: 4.5, frenzyTimer: 0 });
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 130) {
          this.damageEnemy(e, baseDmg * 1.4, 0, 0, false, true);
        }
      }
      this.spawnParticles(cx, cy, '#e11d48', 26, 175);
      this.addText(p.x, p.y - 28, 'SHADOW CLONE JUTSU!!', '#fb7185');
    }

    this.emitHud();
  }

  private spawnPlayerProjectile(
    originX: number,
    originY: number,
    angle: number,
    damage: number,
    maxRange: number,
    pierce: boolean,
    forceCrit: boolean,
    critMult = 1.65,
    opts?: { isSplitShard?: boolean; explosive?: boolean; excludeEnemyId?: number; skillCastId?: number }
  ): void {
    const p = this.player;
    const isCrit = forceCrit || Math.random() < this.effectiveCritChance();
    const finalDmg = isCrit ? damage * critMult : damage;
    const art = this.forgedArtifact;
    let color = opts?.explosive
      ? '#f97316'
      : art?.color ?? p.weaponEnchant?.color ?? p.activeSpec?.projectileColorOverride ?? this.heroClass.color;
    if (!art && !opts?.explosive && this.heroClass.id === 'druid' && !p.activeSpec?.projectileColorOverride) {
      color = p.eclipsePhase === 'solar' ? '#fb923c' : '#93c5fd';
    }
    if (isCrit && !opts?.explosive) color = art ? art.color : '#fef08a';

    const baseRad =
      opts?.isSplitShard
        ? 5.2
        : art?.id === 'sulfuras' || art?.id === 'ashbringer'
        ? 11.5
        : this.heroClass.id === 'warrior' || this.heroClass.id === 'warlock'
        ? 9.5
        : 6.8;
    const giantMult = p.giantTimer > 0 ? 1.55 : 1;
    const projStyle: AttackStyle =
      art?.id === 'thunderfury'
        ? 'eclipse_blade'
        : art?.id === 'ashbringer'
        ? 'cleave_wave'
        : art?.id === 'sulfuras'
        ? 'hammer'
        : this.heroClass.primaryAttack.style;

    const hitSet = new Set<number>();
    if (opts?.excludeEnemyId !== undefined) hitSet.add(opts.excludeEnemyId);
    const computedRadius = baseRad * p.projectileScale * giantMult * (p.lobbedCluster && !opts?.isSplitShard ? 1.35 : 1);
    const isRing = Boolean(p.arcaneRing && !opts?.isSplitShard);
    const isLob = Boolean((p.lobbedCluster || p.ipecac) && !opts?.isSplitShard && !isRing);
    const projSpd = p.projectileSpeed * p.shotSpeedMult * (isRing ? 0.72 : isLob ? 0.78 : 1);

    this.projectiles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * projSpd,
      vy: Math.sin(angle) * projSpd,
      originX,
      originY,
      radius: isRing ? 15 : computedRadius * (p.deathsTouch ? 1.25 : 1),
      baseRadius: computedRadius,
      damage: finalDmg,
      baseDamage: finalDmg,
      fromPlayer: true,
      style: p.deathsTouch ? 'boomerang_axe' : projStyle,
      color: p.ipecac ? '#4ade80' : p.deathsTouch ? '#e2e8f0' : color,
      traveled: 0,
      maxRange: isRing ? maxRange * 1.15 : p.boomerangShots ? maxRange * 1.65 : p.orbitalShots ? maxRange * 2.1 : maxRange,
      age: 0,
      boomerang: Boolean(p.boomerangShots && !opts?.isSplitShard && !isRing),
      pierce: pierce || isRing || p.deathsTouch,
      homing: p.homing || p.roomHoming || p.threeDollarRoomMod === 'homing',
      bouncesLeft: p.bounce || p.threeDollarRoomMod === 'bounce' ? 1 : 0,
      chainLightning: p.chainLightning,
      burn: p.burn || p.threeDollarRoomMod === 'burn' || Boolean(opts?.explosive) || (this.heroClass.id === 'druid' && p.eclipsePhase === 'solar'),
      chill: p.chill || p.threeDollarRoomMod === 'chill',
      crit: isCrit,
      spin: angle,
      isSplitShard: opts?.isSplitShard,
      explosive: opts?.explosive,
      isArcaneRing: isRing,
      isLobbedCluster: isLob,
      radiantHalo: p.radiantHalo,
      spectral: p.spectralShots || isRing,
      orbital: Boolean(p.orbitalShots && !opts?.isSplitShard && !isRing),
      orbitAngle: angle,
      skillCastId: opts?.skillCastId,
      orbitRadius: 24,
      proptosis: p.proptosis,
      lumpOfCoal: p.lumpOfCoal,
      overkillCarry: Boolean(p.polyphemus && !opts?.isSplitShard),
      trackDeadEye: Boolean(p.deadEye && !opts?.isSplitShard),
      landedHit: false,
      ringTickTimer: 0,
      haloTickTimer: 0,
      hitIds: hitSet,
    });
  }

  private fireFelBeam(
    originX: number,
    originY: number,
    angle: number,
    dmg: number,
    forceCrit: boolean,
    critMult: number,
    colorOverride?: string,
    thinLaser = false
  ): void {
    const p = this.player;
    const room = this.currentRoom();
    const isMelee = p.range <= 165;
    // Azazel-style punchy short-range Fel Beam for melee classes/specs, full reach for casters!
    const beamLen = isMelee ? Math.max(150, p.range * 1.45) : Math.max(290, p.range * 1.45);
    let finalAngle = angle;

    // Homing bends Fel Beam directly toward the nearest enemy in a generous forward cone!
    if (p.homing || p.roomHoming) {
      let bestTarget: RoomEnemy | null = null;
      let bestScore = Infinity;
      for (const e of room.enemies) {
        const d = Math.hypot(e.x - originX, e.y - originY);
        if (d > beamLen + 24) continue;
        const aTo = Math.atan2(e.y - originY, e.x - originX);
        let diff = aTo - angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) < 0.52 && d < bestScore) {
          bestScore = d;
          bestTarget = e;
          finalAngle = aTo;
        }
      }
      void bestTarget;
    }

    const dx = Math.cos(finalAngle);
    const dy = Math.sin(finalAngle);
    let endX = originX + dx * beamLen;
    let endY = originY + dy * beamLen;

    // Stop beam at arena walls (and stone pillars unless Spectral!)
    const step = 12;
    for (let dist = 16; dist <= beamLen; dist += step) {
      const tx = originX + dx * dist;
      const ty = originY + dy * dist;
      if (tx < room.floorLeft || tx > room.floorRight || ty < room.floorTop || ty > room.floorBottom) {
        endX = Math.max(room.floorLeft, Math.min(room.floorRight, tx));
        endY = Math.max(room.floorTop, Math.min(room.floorBottom, ty));
        break;
      }
      if (!p.spectralShots && room.solids.some((s) => this.circleHitsRect(tx, ty, 6, s))) {
        endX = tx;
        endY = ty;
        break;
      }
    }

    const actualLen = Math.hypot(endX - originX, endY - originY);
    const isCrit = forceCrit || Math.random() < this.effectiveCritChance();
    const baseBeamDmg = dmg * (thinLaser ? 1.05 : isMelee ? 1.34 : 1.18) * (isCrit ? critMult : 1);
    const beamWidth = (thinLaser ? 7 : isMelee ? 20 : 14) * p.projectileScale + (p.radiantHalo ? 10 : 0);
    const beamCol = colorOverride ?? this.forgedArtifact?.color ?? p.weaponEnchant?.color ?? (p.radiantHalo ? '#fef08a' : thinLaser ? '#38bdf8' : '#f43f5e');

    this.activeBeams.push({
      x1: originX,
      y1: originY,
      x2: endX,
      y2: endY,
      color: beamCol,
      life: 0.22,
      maxLife: 0.22,
      width: beamWidth,
      halo: p.radiantHalo,
    });

    let hitAny = false;
    for (let j = room.enemies.length - 1; j >= 0; j--) {
      const e = room.enemies[j];
      const ex = e.x - originX;
      const ey = e.y - originY;
      const proj = ex * dx + ey * dy;
      if (proj < -8 || proj > actualLen + e.radius) continue;
      const perp = Math.abs(ex * -dy + ey * dx);
      if (perp <= e.radius + beamWidth * 0.55) {
        const frac = Math.max(0, Math.min(1, proj / Math.max(1, beamLen)));
        let hitDmg = baseBeamDmg;
        if (p.proptosis) hitDmg *= 1.85 - frac * 1.1;
        if (p.lumpOfCoal) hitDmg *= 1 + frac * 0.75;
        const landed = this.damageEnemy(e, hitDmg, dx * 75, dy * 75, true, true, originX, originY);
        if (landed) {
          hitAny = true;
          if (p.chill) e.chillTimer = Math.max(e.chillTimer, 1.5);
          if (p.burn) e.burnTimer = Math.max(e.burnTimer, 3.0);
          if (isCrit && p.freezeOnCrit) {
            e.chillTimer = Math.max(e.chillTimer, 3.0);
            e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.45 : 1.45);
          }
          if (p.chainLightning) {
            const chainTarget = this.findNearestEnemy(e.x, e.y, room, e.id);
            if (chainTarget && Math.hypot(chainTarget.x - e.x, chainTarget.y - e.y) < 215) {
              this.damageEnemy(chainTarget, hitDmg * 0.5, 0, 0, false, true);
              this.arcs.push({ x1: e.x, y1: e.y, x2: chainTarget.x, y2: chainTarget.y, life: 0.18, color: '#38bdf8' });
            }
          }
          if (p.splitOnHit) {
            for (const off of [-0.55, 0.55]) {
              this.spawnPlayerProjectile(e.x, e.y, finalAngle + off, dmg * 0.48, p.range * 0.55, false, false, 1.75, {
                isSplitShard: true,
                excludeEnemyId: e.id,
              });
            }
          }
          if (p.scarabSwarm && Math.random() < 0.4) {
            this.spawnHomingScarab(e.x, e.y, dmg * 0.65);
          }
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(j, 1);
          }
        }
      }
    }
    if (p.deadEye) {
      if (hitAny) p.deadEyeStacks = Math.min(10, p.deadEyeStacks + 1);
      else p.deadEyeStacks = 0;
    }
    this.spawnParticles(endX, endY, beamCol, 6, 95);
  }

  private spawnHomingScarab(x: number, y: number, damage: number, color = '#4ade80'): void {
    const ang = Math.random() * Math.PI * 2;
    this.projectiles.push({
      x,
      y,
      vx: Math.cos(ang) * 290,
      vy: Math.sin(ang) * 290,
      originX: x,
      originY: y,
      radius: this.player.hiveMind ? 7.5 : 5.5,
      damage: damage * (this.player.hiveMind ? 1.55 : 1),
      fromPlayer: true,
      style: 'moonfire',
      color,
      traveled: 0,
      maxRange: 520,
      age: 0,
      pierce: false,
      homing: true,
      bouncesLeft: 0,
      chainLightning: false,
      burn: false,
      chill: false,
      crit: false,
      spin: ang,
      isSplitShard: true,
      isScarab: true,
      hitIds: new Set(),
    });
  }

  private fireVolleyFrom(
    originX: number,
    originY: number,
    nx: number,
    ny: number,
    dmg: number,
    forceCrit: boolean,
    critMult: number,
    isMirror = false
  ): void {
    const p = this.player;
    const baseAngle = Math.atan2(ny, nx);

    // Epic Fetus: call down targeted orbital missile strike scaled cleanly off player Damage!
    if (p.epicFetus && !isMirror) {
      const dist = Math.min(p.range, 210);
      const tx = Math.max(FLOOR_LEFT + 40, Math.min(FLOOR_RIGHT - 40, originX + nx * dist));
      const ty = Math.max(FLOOR_TOP + 40, Math.min(FLOOR_BOTTOM - 40, originY + ny * dist));
      this.zones.push({ x: tx, y: ty, radius: 84, timer: 0.42, maxTimer: 0.42, kind: 'mortar', color: '#f97316', damagesEnemies: true, customDmg: dmg * 3.8 });
      return;
    }

    // Dr. Fetus: launch live bouncing Goblin Bomb!
    if (p.drFetus && !isMirror) {
      const dist = Math.min(p.range * 0.85, 190);
      const tx = Math.max(FLOOR_LEFT + 34, Math.min(FLOOR_RIGHT - 34, originX + nx * dist));
      const ty = Math.max(FLOOR_TOP + 34, Math.min(FLOOR_BOTTOM - 34, originY + ny * dist));
      const rad = p.bombMods.has('mega') ? 132 : 96;
      this.zones.push({ x: tx, y: ty, radius: rad, timer: 0.62, maxTimer: 0.62, kind: 'player_bomb', color: '#f97316' });
      return;
    }

    // Mom's Knife (Shadowfang Throwing Cleaver): piercing boomerang blade scaled compactly to class range!
    if (p.momKnife && !isMirror) {
      const blades = p.felBeam ? 3 : 1 + (p.twentyTwenty ? 1 : 0);
      for (let b = 0; b < blades; b++) {
        const ang = baseAngle + (b - (blades - 1) / 2) * 0.22;
        this.projectiles.push({
          x: originX + nx * 14,
          y: originY + ny * 14,
          vx: Math.cos(ang) * 430,
          vy: Math.sin(ang) * 430,
          originX,
          originY,
          radius: 11 * p.projectileScale,
          damage: dmg * 1.95,
          fromPlayer: true,
          style: 'boomerang_axe',
          color: '#f8fafc',
          traveled: 0,
          maxRange: Math.max(175, p.range * 1.75),
          age: 0,
          boomerang: true,
          pierce: true,
          homing: p.homing || p.roomHoming,
          bouncesLeft: 0,
          chainLightning: p.chainLightning,
          burn: p.burn,
          chill: p.chill,
          crit: forceCrit,
          spin: ang,
          hitIds: new Set(),
        });
      }
      return;
    }

    // Monstro's Lung: chunky varied-speed scatter shotgun burst!
    if (p.monstroLung && !isMirror) {
      for (let m = 0; m < 9; m++) {
        const spread = (Math.random() - 0.5) * 0.64;
        const rScale = 0.65 + Math.random() * 0.55;
        this.spawnPlayerProjectile(originX + nx * 14, originY + ny * 14, baseAngle + spread, dmg * 0.58, p.range * rScale, p.pierce, false, critMult);
      }
      return;
    }

    const spreadAngles = [0];
    if (p.tripleShot) spreadAngles.push(-0.2, 0.2);
    if (p.quadShot) spreadAngles.push(-0.28, -0.1, 0.1, 0.28);
    for (let s = 1; s <= p.spreadShots; s++) spreadAngles.push(-0.18 * s, 0.18 * s);
    if (p.conjoinedVolley) spreadAngles.push(-0.42, 0.42);
    const parallelCount = 1 + p.extraShots + (p.twentyTwenty ? 1 : 0);
    const perpX = -ny;
    const perpY = nx;
    const isVolatile = !isMirror && (p.ipecac || (p.explosiveShots && p.shotCounter % 4 === 0));

    if (p.tractorBeam) {
      // Tractor Beam compresses every spread + parallel shot into a single focused railgun line!
      const totalShots = Math.min(6, spreadAngles.length * parallelCount);
      for (let i = 0; i < totalShots; i++) {
        const offset = (i - (totalShots - 1) / 2) * 5.5;
        const sx = originX + nx * 16 + perpX * offset;
        const sy = originY + ny * 16 + perpY * offset;
        if (p.felBeam || p.techLaser) {
          this.fireFelBeam(sx, sy, baseAngle, dmg * (totalShots > 2 ? 0.65 : 0.85), forceCrit, critMult, undefined, p.techLaser && !p.felBeam);
        } else {
          this.spawnPlayerProjectile(sx, sy, baseAngle, dmg, p.range, p.pierce, forceCrit, critMult, isVolatile ? { explosive: true } : undefined);
        }
      }
      return;
    }

    for (const sAng of spreadAngles) {
      for (let k = 0; k < parallelCount; k++) {
        const offset = (k - (parallelCount - 1) / 2) * 14;
        const sx = originX + nx * 16 + perpX * offset;
        const sy = originY + ny * 16 + perpY * offset;
        if (p.felBeam || p.techLaser) {
          this.fireFelBeam(sx, sy, baseAngle + sAng, dmg, forceCrit, critMult, undefined, p.techLaser && !p.felBeam);
        } else {
          this.spawnPlayerProjectile(
            sx,
            sy,
            baseAngle + sAng,
            dmg,
            p.range,
            p.pierce,
            forceCrit,
            critMult,
            isVolatile ? { explosive: true } : undefined
          );
        }
      }
    }
  }

  private firePrimary(dx: number, dy: number): void {
    const p = this.player;
    if (this.runConfig.challengeId === 'chal_demo') {
      p.fireCooldown = 0.55;
      const kBomb = formatKeyCode(saveStore.getData().settings.keybinds.bomb);
      this.addText(p.x, p.y - 26, `BOMBS ONLY! [${kBomb}]`, '#f97316');
      return;
    }
    const len = Math.hypot(dx, dy);
    if (len < 0.001) return;
    const nx = dx / len;
    const ny = dy / len;
    p.facingX = nx;
    p.facingY = ny;

    // Epiphora: continuous firing ramps attack/cast speed up!
    if (p.epiphora) {
      if (this.roomClock - p.lastFireClock < 0.65) {
        p.epiphoraRamp = Math.min(1, p.epiphoraRamp + 0.14);
      } else {
        p.epiphoraRamp = 0;
      }
      p.lastFireClock = this.roomClock;
    }

    p.fireCooldown = this.effectiveFireDelay();
    p.shotCounter += 1;

    if (this.heroClass.id === 'druid') {
      p.eclipseShots += 1;
      if (p.eclipseShots >= 5) {
        p.eclipseShots = 0;
        p.eclipsePhase = p.eclipsePhase === 'lunar' ? 'solar' : 'lunar';
      }
    }

    const parryBoost = p.parryCritReady;
    if (parryBoost) {
      p.parryCritReady = false;
      this.addText(p.x, p.y - 30, 'PARRY CRIT!!', '#fef08a');
      this.spawnParticles(p.x, p.y, '#fef08a', 12, 145);
    }

    const forceCrit = parryBoost || (this.heroClass.id === 'rogue' && p.shotCounter % 4 === 0);
    const critMult = parryBoost ? 2.1 : 1.65;
    const baseAngle = Math.atan2(ny, nx);
    const dmg = this.effectiveDamage();

    sfx.shoot(this.heroClass.primaryAttack.style);

    if (!p.ludovico) {
      this.fireVolleyFrom(p.x, p.y, nx, ny, dmg, forceCrit, critMult, false);
      if (p.cursedEye) {
        this.fireVolleyFrom(p.x + nx * 12, p.y + ny * 12, nx, ny, dmg * 0.65, false, 1.5, true);
      }
    }
    p.stillTimer = 0;

    // Trigger Isaac Conga-Line Shooting Familiars!
    const famScale = (p.bffs ? 1.85 : 1) * p.petDamageMult;
    for (const f of this.familiars) {
      if (f.cd > 0) continue;
      if (
        f.kind === 'shooter_bolt' ||
        f.kind === 'shooter_heavy' ||
        f.kind === 'shooter_homing' ||
        f.kind === 'shooter_laser' ||
        f.kind === 'shooter_spectral' ||
        f.kind === 'shooter_twin' ||
        f.kind === 'shooter_rainbow' ||
        f.kind === 'shooter_brim' ||
        f.kind === 'shooter_mirror' ||
        f.kind === 'shooter_rotten'
      ) {
        f.cd = f.kind === 'shooter_brim' ? 1.15 : 0.45;
        const fdmg = (f.kind === 'shooter_heavy' ? 3.2 : f.kind === 'shooter_brim' ? 4.2 : 2.1) * famScale;
        if (f.kind === 'shooter_brim' || f.kind === 'shooter_laser') {
          this.fireFelBeam(f.x, f.y, baseAngle, fdmg, false, 1.5, f.color, f.kind === 'shooter_laser');
        } else if (f.kind === 'shooter_rotten') {
          this.spawnHomingScarab(f.x, f.y, fdmg * 0.9, '#84cc16');
        } else if (f.kind === 'shooter_twin') {
          for (const off of [-0.26, 0.26]) {
            this.projectiles.push({
              x: f.x, y: f.y, vx: Math.cos(baseAngle + off) * 430, vy: Math.sin(baseAngle + off) * 430,
              originX: f.x, originY: f.y, radius: 5.5, damage: fdmg * 0.8, fromPlayer: true,
              style: 'frostbolt', color: f.color, traveled: 0, maxRange: 300, age: 0,
              pierce: false, homing: false, bouncesLeft: 0, chainLightning: false,
              burn: false, chill: false, crit: false, spin: baseAngle, hitIds: new Set(),
            });
          }
        } else {
          this.projectiles.push({
            x: f.x, y: f.y, vx: Math.cos(baseAngle) * 430, vy: Math.sin(baseAngle) * 430,
            originX: f.x, originY: f.y, radius: p.bffs ? 7 : 5.5, damage: fdmg, fromPlayer: true,
            style: 'frostbolt', color: f.color, traveled: 0, maxRange: 310, age: 0,
            pierce: false, homing: f.kind === 'shooter_homing', bouncesLeft: 0, chainLightning: false,
            burn: f.kind === 'shooter_rainbow', chill: f.kind === 'shooter_rainbow', crit: false,
            spectral: f.kind === 'shooter_spectral', spin: baseAngle, hitIds: new Set(),
          });
        }
      }
    }

    // Mirror Familiar (Incubus / Twisted Pair): fires an exact 65%-power copy of your modified attack!
    if (p.mirrorFamiliar) {
      const mx = p.x - nx * 26 - ny * 22;
      const my = p.y - ny * 26 + nx * 22;
      this.fireVolleyFrom(mx, my, nx, ny, dmg * 0.65, false, 1.75, true);
    }

    // Echo of the Elements / Kirin Tor Archmage: chance to fire an instant free secondary Echo Volley!
    if (p.doubleCastChance > 0 && Math.random() < p.doubleCastChance) {
      const echoSpread = (Math.random() - 0.5) * 0.14;
      if (p.felBeam) {
        this.fireFelBeam(p.x + nx * 20, p.y + ny * 20, baseAngle + echoSpread, dmg * 0.72, false, 1.75);
      } else {
        this.spawnPlayerProjectile(
          p.x + nx * 24,
          p.y + ny * 24,
          baseAngle + echoSpread,
          dmg * 0.8,
          p.range,
          p.pierce,
          false,
          1.75
        );
      }
      if (Math.random() < 0.35) this.addText(p.x, p.y - 26, 'ECHO!', '#5eead4');
    }

    // Forged Artifact: Atiesh launches an extra homing Karazhan Arcane Raven every 4th shot!
    if (this.forgedArtifact?.id === 'atiesh' && p.shotCounter % 4 === 0) {
      this.spawnPlayerProjectile(p.x + nx * 18, p.y + ny * 18, baseAngle + (Math.random() - 0.5) * 0.4, dmg * 1.35, p.range + 55, false, true, 1.75);
      this.addText(p.x, p.y - 34, 'ATIESH RAVEN!', '#c084fc');
    }
  }

  private damageEnemy(
    e: RoomEnemy,
    amount: number,
    kx: number,
    ky: number,
    isFromPlayerShot = false,
    bypassShield = false,
    hitFromX?: number,
    hitFromY?: number
  ): boolean {
    const p = this.player;
    // Invulnerable states: Phased Ghost, Burrowed Scarab, Stone-Form Gargoyle, or Submerged/Airborne/Bubbled Boss!
    if (
      e.ghostPhaseTimer > 0 ||
      e.burrowTimer > 0 ||
      e.stoneTimer > 0 ||
      (e.bossInvulnTimer ?? 0) > 0 ||
      (e.bossLeapTimer ?? 0) > 0
    ) {
      if (e.stoneTimer > 0) {
        this.spawnParticles(e.x, e.y, '#94a3b8', 5, 90);
        this.addText(e.x, e.y - 24, 'STONE!', '#cbd5e1');
        sfx.locked();
      } else if ((e.bossInvulnTimer ?? 0) > 0 && e.bossState === 'bubble') {
        this.spawnParticles(e.x, e.y, '#fef08a', 5, 90);
        this.addText(e.x, e.y - 34, 'DIVINE SHIELD!', '#fde047');
        sfx.locked();
      }
      return false;
    }

    // VanCleef Twin-Blade Deflect Spin (briefly parries frontal shots during whirlwind!)
    if (e.isBoss && e.bossState === 'deflect' && !bypassShield && hitFromX !== undefined && hitFromY !== undefined) {
      const toHitX = hitFromX - e.x;
      const toHitY = hitFromY - e.y;
      const len = Math.hypot(toHitX, toHitY) || 1;
      if ((toHitX / len) * e.facingX + (toHitY / len) * e.facingY > 0.25) {
        this.spawnParticles(e.x + e.facingX * 22, e.y + e.facingY * 22, '#fbbf24', 6, 120);
        this.addText(e.x, e.y - 34, 'PARRIED!', '#f59e0b');
        sfx.parryClang();
        return false;
      }
    }

    if (e.behavior === 'shielded' && e.sheepTimer <= 0 && !bypassShield && hitFromX !== undefined && hitFromY !== undefined) {
      const toHitX = hitFromX - e.x;
      const toHitY = hitFromY - e.y;
      const len = Math.hypot(toHitX, toHitY) || 1;
      if ((toHitX / len) * e.facingX + (toHitY / len) * e.facingY > 0.35) {
        this.spawnParticles(e.x + e.facingX * 16, e.y + e.facingY * 16, '#fef08a', 6, 110);
        this.addText(e.x, e.y - 24, 'BLOCKED!', '#fde047');
        sfx.locked();
        return false;
      }
    }

    let finalDmg = amount;
    if (isFromPlayerShot && this.heroClass.id === 'mage' && e.chillTimer > 0) {
      finalDmg *= 1.35;
      this.addText(e.x, e.y - 24, 'SHATTER!', '#67e8f9');
    }
    // Arms Warrior Armor Sunder (+22% incoming damage for 3.5s)
    if ((e.sunderTimer ?? 0) > 0) {
      finalDmg *= 1.22;
    }
    // Item Passive: Reaper Execute (+45% vs Bosses & Elites under 35% HP!)
    if (isFromPlayerShot && p.executeBonus && (e.isBoss || e.isElite) && e.hp / e.maxHp < 0.35) {
      finalDmg *= 1.45;
    }
    // Item Passive: Shadow Flanker (+45% bonus damage when hitting enemy from behind!)
    if (isFromPlayerShot && p.backstabCrit && hitFromX !== undefined && hitFromY !== undefined && !e.isDummy) {
      const toHitX = hitFromX - e.x;
      const toHitY = hitFromY - e.y;
      const tLen = Math.hypot(toHitX, toHitY) || 1;
      if ((toHitX / tLen) * e.facingX + (toHitY / tLen) * e.facingY < -0.2) {
        finalDmg *= 1.45;
        if (Math.random() < 0.4) this.addText(e.x, e.y - 28, 'FLANK!', '#facc15');
      }
    }
    // C'Thun Post-Stomach Exposure (2x) OR Boss Winded/Overheated Window (1.5x)!
    const bossVulnerabilityActive = e.isBoss && (this.cthunVulnerableTimer > 0 || (e.bossExposedTimer ?? 0) > 0);
    if (e.isBoss && this.cthunVulnerableTimer > 0) {
      finalDmg *= 2.0;
    } else if (e.isBoss && (e.bossExposedTimer ?? 0) > 0) {
      finalDmg *= 1.5;
    }
    // Argent Dawn Revered Perk: +8% Damage against all Dungeon Bosses!
    if (e.isBoss && this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('argent_dawn') >= 3) {
      finalDmg *= 1.08;
    }
    // Authentic Binding of Isaac Dynamic Boss Armor on Floors IV-IX Bosses!
    // Prevents runaway god-synergies from deleting late bosses in 3s while letting
    // normal builds deal 100% full damage & letting Exposed/Winded windows bypass armor!
    if (e.isBoss && this.floorIndex >= 3 && !bossVulnerabilityActive) {
      const targetFightSec = 24 + Math.min(5, this.floorIndex - 3) * 2.6; // 24s (Fl IV) -> 37s (Fl IX)
      const targetDps = Math.max(40, e.maxHp / targetFightSec);
      const recent = e.bossRecentDmg ?? 0;
      if (recent > targetDps) {
        const excessRatio = (recent - targetDps) / targetDps;
        const armorScale = Math.max(0.28, 1 / (1 + excessRatio * 0.55));
        finalDmg *= armorScale;
      }
      e.bossRecentDmg = recent + finalDmg;
    }

    // Details! Live Combat DPS Meter tracking
    const nowSec = performance.now() / 1000;
    const displayNum = Math.max(1, Math.round(finalDmg * 10));
    this.damageLog.push({ t: nowSec, dmg: displayNum });
    if (isFromPlayerShot) {
      this.totalShotsHit += 1;
      if (finalDmg > p.damage * 1.45) {
        this.totalCrits += 1;
        this.peakCrit = Math.max(this.peakCrit, displayNum);
      }
    }

    // Forged Artifact: Sulfuras Magma Shockwave every 3rd player shot hit!
    if (isFromPlayerShot && this.forgedArtifact?.id === 'sulfuras') {
      this.sulfurasHitCounter += 1;
      if (this.sulfurasHitCounter >= 3) {
        this.sulfurasHitCounter = 0;
        this.spawnParticles(e.x, e.y, '#f97316', 20, 170);
        this.addText(e.x, e.y - 34, 'SULFURAS BURST!', '#f97316');
        const room = this.currentRoom();
        for (const other of room.enemies) {
          if (other.id !== e.id && Math.hypot(other.x - e.x, other.y - e.y) < 82) {
            other.hp -= finalDmg * 0.65;
            other.burnTimer = Math.max(other.burnTimer, 3.0);
            other.hitFlash = 0.08;
          }
        }
      }
    }

    e.hp -= finalDmg;
    if (e.isDummy && e.hp < 1000) e.hp = e.maxHp;
    e.hitFlash = 0.11;
    if (saveStore.getData().settings.showDamageNumbers && finalDmg >= 0.5) {
      const rounded = displayNum;
      const ox = (Math.random() - 0.5) * 16;
      this.addText(e.x + ox, e.y - 18, `${rounded}`, finalDmg > p.damage * 1.55 ? '#fef08a' : '#e2e8f0');
      if (finalDmg > p.damage * 2.1 && e.hp <= 0) this.hitStopTimer = Math.max(this.hitStopTimer, 0.032);
    }
    if (!e.isBoss && !e.isDummy) {
      e.vx += kx;
      e.vy += ky;
    } else if (!e.isDummy) {
      e.vx += kx * 0.14;
      e.vy += ky * 0.14;
    }

    if (isFromPlayerShot) {
      const gain = p.resourceGainMult;
      if (this.heroClass.id === 'warrior') p.classMeter = Math.min(100, p.classMeter + 7 * gain);
      else if (this.heroClass.id === 'rogue') p.classMeter = Math.min(5, p.classMeter + 0.5 * gain);
      else if (this.heroClass.id === 'paladin') p.classMeter = Math.min(3, p.classMeter + 0.35 * gain);
      else if (this.heroClass.id === 'priest') {
        p.classMeter += 9 * gain;
        if (p.classMeter >= 100) {
          p.classMeter = 0;
          p.soulHp = Math.min(10, p.soulHp + 1);
          this.addText(p.x, p.y - 26, 'Atonement Shield!', '#93c5fd');
        }
      }
    }

    sfx.enemyHit();
    this.spawnParticles(e.x, e.y, '#f8fafc', 4, 85);
    return true;
  }

  private detonateExplosion(
    x: number,
    y: number,
    radius: number,
    dmg: number,
    room: FloorRoom,
    canHurtPlayer: boolean,
    fromPlayerBomb = false,
    skillCastId?: number
  ): void {
    sfx.bombBlast();
    const hasIronGrenade = fromPlayerBomb && this.hasCraft('eng_iron_grenades');
    const hasTargetDummy = fromPlayerBomb && this.hasCraft('eng_target_dummy');
    const hasArcReactor = fromPlayerBomb && this.hasCraft('eng_arc_reactor');
    const thoriumMult =
      fromPlayerBomb && this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('thorium_brotherhood') >= 3 ? 1.25 : 1;
    const scaledDmg = Math.max(1, dmg * thoriumMult * (hasIronGrenade ? 1.15 : 1));
    this.spawnParticles(x, y, hasIronGrenade ? '#38bdf8' : '#f97316', 28, 220);
    this.spawnParticles(x, y, '#fef08a', 14, 150);
    if (fromPlayerBomb) {
      this.addText(x, y - 24, hasArcReactor ? 'ARC-BLAST!!' : hasIronGrenade ? 'GRENADE STUN!!' : 'BOOM!!', hasIronGrenade ? '#38bdf8' : '#f97316');
    }

    if (hasTargetDummy) {
      // Engineering Tier 2: deploy a Mechanical Target Dummy that taunts foes for 5.5s!
      this.companions = this.companions.filter((c) => c.kind !== 'target_dummy');
      this.companions.push({
        kind: 'target_dummy',
        x,
        y,
        vx: 0,
        vy: 0,
        attackTimer: 0,
        life: 5.5,
        frenzyTimer: 0,
        label: 'Target Dummy',
      });
    }

    this.tryRevealSecretWalls(x, y, radius, room);

    // Bombs also crack Gathering Nodes & blast open Locked Ironbound Chests!
    for (let k = room.pickups.length - 1; k >= 0; k--) {
      const pk = room.pickups[k];
      if (Math.hypot(pk.x - x, pk.y - y) < radius + 16) {
        if (pk.kind === 'gather_node') {
          const rId: ReagentId = pk.nodeKind === 'herb' ? 'blackLotus' : pk.nodeKind === 'crystal' ? 'arcaneDust' : 'thoriumOre';
          const cenarionHerb = this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('cenarion_circle') >= 2;
          const bonus =
            (rId === 'blackLotus' && (this.hasCraft('alch_herbalist_satchel') || cenarionHerb) && gameRng.next() < 0.25) ||
            (rId === 'thoriumOre' && this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('thorium_brotherhood') >= 2 && gameRng.next() < 0.25)
              ? 1
              : 0;
          this.bankReagent(rId, 1 + bonus, pk.x, pk.y);
          this.spawnParticles(pk.x, pk.y, REAGENT_META[rId].color, 12, 110);
          room.pickups.splice(k, 1);
        } else if (pk.kind === 'locked_chest') {
          this.openIronboundChest(pk, k, room, 'BLASTED OPEN!');
        }
      }
    }

    // Smash nearby bombable solid rocks (with authentic Binding of Isaac rock-into-pit bridging!)
    for (let sIdx = room.solids.length - 1; sIdx >= 0; sIdx--) {
      const obs = room.solids[sIdx];
      const isBombable = obs.destructible || obs.kind === 'rock' || obs.kind === 'tinted_rock' || obs.kind === 'spike_rock';
      if (!isBombable) continue;
      const ocx = obs.x + obs.w / 2;
      const ocy = obs.y + obs.h / 2;
      if (Math.hypot(ocx - x, ocy - y) < radius + Math.max(obs.w, obs.h) * 0.55) {
        room.solids.splice(sIdx, 1);
        this.destroySolidRock(obs, room, x, y);
      }
    }

    // Shred spider webs in blast radius
    if (room.webs) {
      for (const web of room.webs) {
        if (web.intact && Math.hypot(web.x - x, web.y - y) < radius + web.radius) {
          web.intact = false;
          this.spawnParticles(web.x, web.y, '#e2e8f0', 6, 80);
        }
      }
    }

    // Smash nearby props & chain kegs / frost crystals / fel braziers / Runic Tinted Rocks / Fireplaces!
    for (let k = room.props.length - 1; k >= 0; k--) {
      const pr = room.props[k];
      if (Math.hypot(pr.x - x, pr.y - y) < radius + 12) {
        room.props.splice(k, 1);
        this.triggerPropShatter(pr, room);
      }
    }

    for (let i = room.enemies.length - 1; i >= 0; i--) {
      const e = room.enemies[i];
      if (Math.hypot(e.x - x, e.y - y) < radius + e.radius * 0.5) {
        const hitAmt = this.applySkillCastDiminishing(skillCastId, e.id, scaledDmg);
        this.damageEnemy(e, hitAmt, 0, 0, false, true);
        e.burnTimer = Math.max(e.burnTimer, 3.0);
        if (hasIronGrenade) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.1 : 2.8);
        }
        if (e.hp <= 0) {
          this.handleEnemyKilled(e, room);
          room.enemies.splice(i, 1);
        }
      }
    }

    // Engineering Tier 4: Gnomish Arc-Reactor fires Chain Lightning to up to 3 foes outside blast!
    if (hasArcReactor) {
      let zaps = 0;
      for (let i = room.enemies.length - 1; i >= 0 && zaps < 3; i--) {
        const e = room.enemies[i];
        if (Math.hypot(e.x - x, e.y - y) < radius + 145) {
          this.arcs.push({ x1: x, y1: y, x2: e.x, y2: e.y, life: 0.24, color: '#38bdf8' });
          this.damageEnemy(e, Math.round(scaledDmg * 0.45), 0, 0, false, true);
          zaps++;
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(i, 1);
          }
        }
      }
    }

    if (canHurtPlayer && !hasArcReactor && !this.player.hostHat && Math.hypot(this.player.x - x, this.player.y - y) < radius * 0.65) {
      if (this.player.pyromaniac) {
        if (this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.addText(this.player.x, this.player.y - 28, 'PYROMANIAC +½♥!', '#4ade80');
        } else {
          this.addText(this.player.x, this.player.y - 28, 'BLAST IMMUNE!', '#facc15');
        }
        this.emitHud();
      } else {
        this.hurtPlayer(1);
      }
    }

    // Sad Bombs (Volley Bombs): player bombs burst into an 8-way ring of the player's modified projectiles!
    if (fromPlayerBomb && this.player.sadBombs) {
      const bombVolleyDmg = this.effectiveDamage() * 0.95;
      for (let k = 0; k < 8; k++) {
        const ang = (Math.PI * 2 * k) / 8;
        this.spawnPlayerProjectile(x, y, ang, bombVolleyDmg, this.player.range, this.player.pierce, false, 1.75);
      }
    }

    // Scatter Bombs (Cluster Bombs): player bombs scatter 3 rapid mini-bombs!
    if (fromPlayerBomb && this.player.scatterBombs && radius >= 80) {
      for (let m = 0; m < 3; m++) {
        const ang = (Math.PI * 2 * m) / 3 + Math.random() * 0.5;
        const dist = 48 + Math.random() * 24;
        const bx = Math.max(FLOOR_LEFT + 32, Math.min(FLOOR_RIGHT - 32, x + Math.cos(ang) * dist));
        const by = Math.max(FLOOR_TOP + 32, Math.min(FLOOR_BOTTOM - 32, y + Math.sin(ang) * dist));
        this.zones.push({
          x: bx,
          y: by,
          radius: 62,
          timer: 0.48 + m * 0.08,
          maxTimer: 0.48 + m * 0.08,
          kind: 'mortar',
          color: '#fb923c',
          damagesEnemies: true,
        });
      }
    }
  }

  private destroySolidRock(
    obs: { x: number; y: number; w: number; h: number; kind: string; col?: number; row?: number },
    room: FloorRoom,
    blastX: number,
    blastY: number
  ): void {
    const cx = obs.x + obs.w / 2;
    const cy = obs.y + obs.h / 2;

    // Authentic Binding of Isaac Pit-Bridging: bombing a rock adjacent to a pit fills the pit into a walkable stone bridge!
    const dirX = cx - blastX;
    const dirY = cy - blastY;
    let bestPit: (typeof room.pits)[number] | null = null;
    let bestScore = -Infinity;
    for (const pit of room.pits) {
      if (pit.bridged) continue;
      let isAdjacent = false;
      if (obs.col !== undefined && obs.row !== undefined && pit.col !== undefined && pit.row !== undefined) {
        const md = Math.abs(obs.col - pit.col) + Math.abs(obs.row - pit.row);
        isAdjacent = md === 1;
      } else {
        const pcx = pit.x + pit.w / 2;
        const pcy = pit.y + pit.h / 2;
        isAdjacent = Math.hypot(pcx - cx, pcy - cy) <= 66;
      }
      if (!isAdjacent) continue;
      const pcx = pit.x + pit.w / 2;
      const pcy = pit.y + pit.h / 2;
      const vx = pcx - cx;
      const vy = pcy - cy;
      const len = Math.hypot(vx, vy) || 1;
      const blen = Math.hypot(dirX, dirY) || 1;
      // Prefer the pit directly away from the bomb blast (just like Isaac!)
      const score = (vx / len) * (dirX / blen) + (vy / len) * (dirY / blen);
      if (score > bestScore) {
        bestScore = score;
        bestPit = pit;
      }
    }
    if (bestPit) {
      bestPit.bridged = true;
      this.spawnParticles(bestPit.x + bestPit.w / 2, bestPit.y + bestPit.h / 2, '#94a3b8', 18, 120);
      this.addText(bestPit.x + bestPit.w / 2, bestPit.y + 8, 'BRIDGE FORMED!', '#cbd5e1');
    }

    if (obs.kind === 'tinted_rock') {
      this.triggerPropShatter({ x: cx, y: cy, kind: 'tinted_rock' }, room);
    } else {
      this.spawnParticles(cx, cy, obs.kind === 'spike_rock' ? '#64748b' : '#78716c', 16, 145);
      const r = gameRng.next();
      if (r < 0.06) {
        const coin = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
        room.pickups.push({ id: nextGenId(), x: cx, y: cy, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: 0 });
      } else if (r < 0.09 && this.runConfig.challengeId !== 'chal_hardcore') {
        room.pickups.push({ id: nextGenId(), x: cx, y: cy, kind: 'heart', value: 1, bobPhase: 0 });
      }
    }
  }

  private triggerPropShatter(
    prop: {
      x: number;
      y: number;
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
    },
    room: FloorRoom
  ): void {
    if (prop.kind === 'tinted_rock') {
      sfx.secretReveal();
      this.spawnParticles(prop.x, prop.y, '#38bdf8', 28, 195);
      this.spawnParticles(prop.x, prop.y, '#e0f2fe', 12, 130);
      const oreBonus =
        this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('thorium_brotherhood') >= 2 && gameRng.next() < 0.25 ? 1 : 0;
      this.bankReagent('thoriumOre', 1 + oreBonus, prop.x, prop.y);
      room.pickups.push(
        { id: nextGenId(), x: prop.x - 16, y: prop.y, kind: 'soul_heart', bobPhase: 0 },
        { id: nextGenId(), x: prop.x + 18, y: prop.y, kind: 'bomb', value: 1, bobPhase: 0.7 }
      );
      if (gameRng.next() < 0.25) {
        const bonusRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, false, undefined, this.getPoolOpts('treasure'));
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y - 24, kind: 'relic', relic: bonusRelic, bobPhase: 1.2 });
      }
    } else if (prop.kind === 'keg') {
      this.detonateExplosion(prop.x, prop.y, 118, 24 + this.floorIndex * 6, room, true);
    } else if (prop.kind === 'magma_vent') {
      sfx.bombBlast();
      this.spawnParticles(prop.x, prop.y, '#f97316', 28, 195);
      this.addText(prop.x, prop.y - 24, 'MAGMA ERUPTION!', '#fb923c');
      for (let i = room.enemies.length - 1; i >= 0; i--) {
        const e = room.enemies[i];
        if (Math.hypot(e.x - prop.x, e.y - prop.y) < 155) {
          this.damageEnemy(e, 22 + this.floorIndex * 6, 0, 0, false, true);
          e.burnTimer = Math.max(e.burnTimer, 4.5);
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(i, 1);
          }
        }
      }
    } else if (prop.kind === 'plague_crate') {
      sfx.enemyDie();
      this.spawnParticles(prop.x, prop.y, '#84cc16', 20, 145);
      this.addText(prop.x, prop.y - 24, 'PLAGUE CLOUD!', '#84cc16');
      this.tempPuddles.push({
        x: prop.x,
        y: prop.y,
        radius: 62,
        life: 4.5,
        maxLife: 4.5,
        color: 'rgba(132, 204, 22, 0.36)',
        friendlyPoison: true,
      });
      if (gameRng.next() < 0.1) {
        const cenarionBonus =
          this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('cenarion_circle') >= 2 && gameRng.next() < 0.25 ? 1 : 0;
        this.bankReagent('blackLotus', 1 + cenarionBonus, prop.x, prop.y - 16);
      }
    } else if (prop.kind === 'fire_blue' || prop.kind === 'fire_purple') {
      sfx.secretReveal();
      this.spawnParticles(prop.x, prop.y, prop.kind === 'fire_blue' ? '#38bdf8' : '#c084fc', 24, 170);
      if (gameRng.next() < 0.45) {
        room.pickups.push({
          id: nextGenId(),
          x: prop.x,
          y: prop.y,
          kind: 'soul_heart',
          isDarkHeart: prop.kind === 'fire_purple' && gameRng.next() < 0.45,
          bobPhase: 0,
        });
      }
    } else if (prop.kind === 'fire_normal' || prop.kind === 'fire_red') {
      this.spawnParticles(prop.x, prop.y, prop.kind === 'fire_red' ? '#ef4444' : '#f97316', 16, 125);
      const r = gameRng.next();
      if (r < 0.15) {
        const coin = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: 0 });
      } else if (r < 0.24 && this.runConfig.challengeId !== 'chal_hardcore') {
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'heart', value: prop.kind === 'fire_red' ? 2 : 1, bobPhase: 0 });
      }
    } else if (prop.kind === 'urn') {
      this.spawnParticles(prop.x, prop.y, '#b45309', 14, 115);
      const r = gameRng.next();
      if (r < 0.14) {
        const coin = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: 0 });
      } else if (r < 0.2 && this.runConfig.challengeId !== 'chal_hardcore') {
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'heart', value: 1, bobPhase: 0 });
      } else if (r < 0.26) {
        this.spawnHomingScarab(prop.x, prop.y, this.effectiveDamage() * 0.9, '#60a5fa');
      }
    } else if (prop.kind === 'scarlet_urn') {
      this.spawnParticles(prop.x, prop.y, '#facc15', 14, 120);
      const r = gameRng.next();
      if (r < 0.16) {
        const coin = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: 0 });
      } else if (r < 0.23 && this.runConfig.challengeId !== 'chal_hardcore') {
        const ht = rollIsaacHeart(this.ownedRelicIds.has('rb_173_mitre'), false);
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: ht.kind, value: ht.value, isDarkHeart: ht.isDark, bobPhase: 0 });
      } else if (r < 0.29) {
        this.bankReagent('arcaneDust', 1, prop.x, prop.y);
      }
    } else if (prop.kind === 'frost_crystal') {
      sfx.skill();
      this.spawnParticles(prop.x, prop.y, '#38bdf8', 26, 185);
      this.addText(prop.x, prop.y - 24, 'FROST SHATTER!', '#67e8f9');
      for (let i = room.enemies.length - 1; i >= 0; i--) {
        const e = room.enemies[i];
        if (Math.hypot(e.x - prop.x, e.y - prop.y) < 185) {
          this.damageEnemy(e, 14 + this.floorIndex * 4, 0, 0, false, true);
          e.chillTimer = 4.0;
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.0 : 2.8);
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(i, 1);
          }
        }
      }
    } else if (prop.kind === 'fel_brazier') {
      sfx.bombBlast();
      this.spawnParticles(prop.x, prop.y, '#4ade80', 26, 190);
      this.addText(prop.x, prop.y - 24, 'FEL BLAZE!', '#4ade80');
      for (let i = room.enemies.length - 1; i >= 0; i--) {
        const e = room.enemies[i];
        if (Math.hypot(e.x - prop.x, e.y - prop.y) < 155) {
          this.damageEnemy(e, 20 + this.floorIndex * 6, 0, 0, false, true);
          e.burnTimer = Math.max(e.burnTimer, 4.5);
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(i, 1);
          }
        }
      }
    } else {
      this.spawnParticles(prop.x, prop.y, '#a16207', 12, 110);
      const r = gameRng.next();
      if (r < 0.14) {
        const coin = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: 0 });
      } else if (r < 0.2 && this.runConfig.challengeId !== 'chal_hardcore') {
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'heart', value: 1, bobPhase: 0 });
      } else if (r < 0.25) {
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'bomb', value: 1, bobPhase: 0 });
      }
    }
  }

  private openIronboundChest(pk: RoomPickup, idx: number, room: FloorRoom, bannerText: string): void {
    room.pickups.splice(idx, 1);
    sfx.secretReveal();
    this.spawnParticles(pk.x, pk.y, '#facc15', 24, 150);
    this.addText(pk.x, pk.y - 26, bannerText, '#facc15');
    const roll = gameRng.next();
    if (roll < 0.35) {
      const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
      room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: rel, bobPhase: 0 });
    } else if (roll < 0.68) {
      const c1 = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
      const c2 = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 18, y: pk.y, kind: 'gold', value: c1.value, coinKind: c1.coinKind, bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 18, y: pk.y, kind: 'gold', value: c2.value, coinKind: c2.coinKind, bobPhase: 0.7 },
        { id: nextGenId(), x: pk.x, y: pk.y + 18, kind: 'bomb', value: 1, bobPhase: 1.3 }
      );
    } else {
      const pot = rollConsumable(this.player.consumable?.id);
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 18, y: pk.y, kind: 'consumable', consumable: pot, bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 18, y: pk.y, kind: 'soul_heart', value: 2, bobPhase: 0.8 }
      );
    }
    // 28% chance for Locked Chest to yield a Classic Artifact Quest Fragment!
    if (gameRng.next() < 0.28) {
      const drop = this.rollArtifactPartDrop();
      if (drop) {
        sfx.legendaryBeam();
        room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y - 36, kind: 'artifact_part', artifactId: drop.artifactId, partIndex: drop.partIndex, bobPhase: 0 });
      }
    }
    this.emitHud();
  }

  private recordRunHistoryEntry(victory: boolean): void {
    const modeLabel = this.runConfig.challengeId
      ? `CHALLENGE: ${CHALLENGE_MAP[this.runConfig.challengeId].badge}`
      : this.runConfig.difficulty === 'boss_rush'
      ? 'BOSS RUSH'
      : this.runConfig.difficulty === 'mythic'
      ? `MYTHIC +${this.runConfig.mythicLevel}`
      : this.runConfig.difficulty === 'heroic'
      ? 'HEROIC'
      : 'NORMAL';
    saveStore.recordRunHistory({
      date: new Date().toISOString().slice(0, 10),
      classId: this.heroClass.id,
      raceId: this.runConfig.raceId,
      specName: this.player.activeSpec?.name,
      modeLabel,
      floorReached: this.runStats.floorReached,
      loopCount: this.loopCount,
      enemiesSlain: this.runStats.enemiesSlain,
      bossesSlain: this.runStats.bossesSlain,
      victory,
    });
  }

  private getSpikePhase(phaseOffset: number): 'safe' | 'warn' | 'active' {
    const cycle = (this.roomClock + phaseOffset) % 3.2;
    if (cycle < 1.65) return 'safe';
    if (cycle < 2.3) return 'warn';
    return 'active';
  }

  private update(dt: number): void {
    const p = this.player;
    const room = this.currentRoom();
    this.roomClock += dt;
    if (!this.runConfig.trainingMode && !room.isDarkmoonPocket) {
      this.runElapsedSec += dt;
    }

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
    if (this.cinematicShakeTimer > 0) this.cinematicShakeTimer = Math.max(0, this.cinematicShakeTimer - dt);
    if (this.lightFlashAlpha > 0) this.lightFlashAlpha = Math.max(0, this.lightFlashAlpha - dt * 1.35);
    const hasRarePortalsHere = this.getActivePortals(room).some((pt) => pt.isRarePortal);
    const targetShift = hasRarePortalsHere ? 0.72 : room.portalOpen && room.kind === 'boss' ? 0.36 : 0;
    this.bossLightShift += (targetShift - this.bossLightShift) * Math.min(1, dt * 2.4);
    for (let sw = this.portalShockwaves.length - 1; sw >= 0; sw--) {
      const wave = this.portalShockwaves[sw];
      wave.radius += dt * 310;
      wave.alpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
      if (wave.radius >= wave.maxRadius) this.portalShockwaves.splice(sw, 1);
    }
    if (this.roomFade > 0) this.roomFade = Math.max(0, this.roomFade - dt * 3.4);
    if (this.relicBannerTimer > 0) {
      this.relicBannerTimer -= dt;
      if (this.relicBannerTimer <= 0) this.relicBanner = null;
    }

    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.entryGraceTimer = Math.max(0, p.entryGraceTimer - dt);
    p.divineShieldTimer = Math.max(0, p.divineShieldTimer - dt);
    p.vanishTimer = Math.max(0, p.vanishTimer - dt);
    p.giantTimer = Math.max(0, p.giantTimer - dt);
    p.freeActionTimer = Math.max(0, p.freeActionTimer - dt);
    p.swiftnessTimer = Math.max(0, p.swiftnessTimer - dt);
    p.mightyRageTimer = Math.max(0, p.mightyRageTimer - dt);
    p.skullDoomTimer = Math.max(0, p.skullDoomTimer - dt);
    if (p.skullDoomTimer > 0 && Math.random() < dt * 16) {
      this.spawnParticles(p.x, p.y, '#ef4444', 1, 75);
    }
    p.fireCooldown = Math.max(0, p.fireCooldown - dt);
    p.skillCooldown = Math.max(0, p.skillCooldown - dt);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    p.dingFlashTimer = Math.max(0, p.dingFlashTimer - dt);
    p.novaRingTimer = Math.max(0, p.novaRingTimer - dt);
    p.orbitalAngle += dt * 3.4;
    this.cthunVulnerableTimer = Math.max(0, this.cthunVulnerableTimer - dt);

    // Onyxia's Lair Dynamic Arena: Walking near side-wall Whelp Egg Alcoves hatches them!
    for (const egg of this.onyxiaEggs) {
      if (!egg.hatched && Math.hypot(p.x - egg.x, p.y - egg.y) < 58) {
        egg.hatched = true;
        sfx.bossIntro();
        this.addText(egg.x, egg.y - 26, 'MANY WHELPS!! HANDLE IT!!', '#f97316');
        this.spawnParticles(egg.x, egg.y, '#facc15', 22, 165);
        for (let k = 0; k < 2; k++) {
          room.enemies.push(
            createEnemyFromTemplate(
              { name: 'Onyxian Whelp', sprite: 'st_whelp', behavior: 'flame_breath', hp: 62, speed: 155, boltColor: '#f97316', flying: true },
              egg.x + (k === 0 ? -18 : 18),
              egg.y,
              false
            )
          );
        }
      }
    }

    // Goblin Demolitionist Challenge: auto-regenerate Goblin Bombs up to 5 every 1.7s!
    if (this.runConfig.challengeId === 'chal_demo' && p.bombs < 5) {
      this.demoBombRegenTimer += dt;
      if (this.demoBombRegenTimer >= 1.7) {
        this.demoBombRegenTimer = 0;
        p.bombs += 1;
        this.addText(p.x, p.y - 24, '+1 SAPPER BOMB!', '#f97316');
        this.emitHud();
      }
    }

    // C'Thun Dark Glare Eye Beam sweep + Bespoke 14-Boss Beams & Arena Hazards!
    this.updateBossArenaSystems(dt, room);
    if (this.cthunBeam.active) {
      const boss = room.enemies.find((e) => e.isBoss);
      if (!boss) {
        this.cthunBeam.active = false;
      } else {
        this.cthunBeam.originX = boss.x;
        this.cthunBeam.originY = boss.y;
        if (this.cthunBeam.warn > 0) {
          this.cthunBeam.warn = Math.max(0, this.cthunBeam.warn - dt);
          if (this.cthunBeam.warn === 0) sfx.skill();
        } else {
          this.cthunBeam.timer -= dt;
          const sweepSpeed = boss.bossPhase >= 2 ? 1.05 : 0.78;
          this.cthunBeam.angle += this.cthunBeam.dir * sweepSpeed * dt;
          const rx = Math.cos(this.cthunBeam.angle);
          const ry = Math.sin(this.cthunBeam.angle);
          const px = p.x - this.cthunBeam.originX;
          const py = p.y - this.cthunBeam.originY;
          const proj = px * rx + py * ry;
          if (proj > 0 && proj < 560) {
            const perp = Math.abs(px * -ry + py * rx);
            if (perp < p.radius + 11) this.hurtPlayer(2);
          }
          if (this.cthunBeam.timer <= 0) this.cthunBeam.active = false;
        }
      }
    }

    if (this.bossPhaseBanner) {
      this.bossPhaseBanner.timer -= dt;
      if (this.bossPhaseBanner.timer <= 0) {
        this.bossPhaseBanner = null;
        this.emitHud();
      }
    }

    if (this.heroClass.id === 'warrior' && room.cleared && p.classMeter > 0) {
      p.classMeter = Math.max(0, p.classMeter - dt * 6);
    }

    // Mythic+ Volcanic Affix: spawns periodic fiery volcanic burst under player during combat!
    if (!room.cleared && this.runConfig.affixes.includes('volcanic')) {
      this.volcanicTimer -= dt;
      if (this.volcanicTimer <= 0) {
        this.volcanicTimer = 4.2;
        this.zones.push({
          x: p.x,
          y: p.y,
          radius: 48,
          timer: 1.05,
          maxTimer: 1.05,
          kind: 'meteor',
          color: '#f97316',
        });
      }
    }

    if (p.consecrationTimer > 0) {
      p.consecrationTimer -= dt;
      const consDps = this.effectiveDamage() * 1.15;
      for (const e of room.enemies) {
        if ((e.bossInvulnTimer ?? 0) > 0 || (e.bossLeapTimer ?? 0) > 0) continue;
        if (Math.hypot(e.x - p.consecrationX, e.y - p.consecrationY) < 96) {
          e.hp -= consDps * dt;
          e.hitFlash = 0.05;
        }
      }
    }
    if (p.whirlwindTimer > 0) {
      p.whirlwindTimer = Math.max(0, p.whirlwindTimer - dt);
      const wwDps = this.effectiveDamage() * (p.divineShieldTimer > 0 ? 3.3 : 3.0);
      for (const e of room.enemies) {
        if (e.isDummy || (e.bossInvulnTimer ?? 0) > 0 || (e.bossLeapTimer ?? 0) > 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < 86 + e.radius) {
          e.hp -= wwDps * dt;
          e.hitFlash = 0.05;
        }
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.fromPlayer && Math.hypot(pr.x - p.x, pr.y - p.y) < 74) {
          this.spawnParticles(pr.x, pr.y, '#fef08a', 4, 80);
          this.projectiles.splice(i, 1);
        }
      }
    }
    if (p.crusaderWingsTimer > 0) p.crusaderWingsTimer = Math.max(0, p.crusaderWingsTimer - dt);
    if (p.recklessTimer > 0) p.recklessTimer = Math.max(0, p.recklessTimer - dt);
    if (p.smokeBombTimer > 0) {
      p.smokeBombTimer = Math.max(0, p.smokeBombTimer - dt);
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.fromPlayer && Math.hypot(pr.x - p.smokeBombX, pr.y - p.smokeBombY) < 105) {
          this.spawnParticles(pr.x, pr.y, '#94a3b8', 3, 60);
          this.projectiles.splice(i, 1);
        }
      }
    }

    this.sacrificeStepCd = Math.max(0, this.sacrificeStepCd - dt);
    this.doorBumpToastCd = Math.max(0, this.doorBumpToastCd - dt);

    // Authentic Binding of Isaac Sacrifice Room Center Blood-Spikes (1–12+ Escalating Payouts!)
    if (
      room.kind === 'sacrifice' &&
      room.cleared &&
      !p.flight &&
      !p.roomFlight &&
      p.dashTimer <= 0 &&
      p.invulnTimer <= 0 &&
      this.sacrificeStepCd <= 0 &&
      Math.hypot(p.x - STAGE_W / 2, p.y - STAGE_H / 2) < 28
    ) {
      this.sacrificeStepCd = 0.85;
      this.triggerSacrificeAltar(room);
    }

    // Floor pools & temp puddles (Flight, Room Flight, Plague Apothecary, Dwarf Stoneform, Undead WotF & Free Action immunities!)
    const hasFlight = p.flight || p.roomFlight;
    const slowImmune = hasFlight || this.runConfig.raceId === 'undead' || p.freeActionTimer > 0;
    const poolImmune =
      hasFlight ||
      p.freeActionTimer > 0 ||
      ((this.runConfig.raceId === 'dwarf' || p.plagueTrail) &&
        (this.floorDef.poolTheme === 'acid' || this.floorDef.poolTheme === 'plague' || this.floorDef.poolTheme === 'mire'));
    let speedFactor = p.vanishTimer > 0 ? 1.24 : 1;
    let inHarmfulPool = false;
    for (const pool of room.pools) {
      const dx = (p.x - pool.x) / pool.rx;
      const dy = (p.y - pool.y) / pool.ry;
      if (dx * dx + dy * dy <= 1) {
        if (!slowImmune && !poolImmune) speedFactor = Math.min(speedFactor, 0.65);
        if (pool.damagesPlayer && !poolImmune) inHarmfulPool = true;
      }
    }
    for (const pud of this.tempPuddles) {
      if (pud.friendlyPoison) {
        const cloudDps = this.effectiveDamage() * (pud.radius >= 50 ? 0.95 : 0.55);
        for (const e of room.enemies) {
          if (e.isDummy || (e.bossInvulnTimer ?? 0) > 0 || (e.bossLeapTimer ?? 0) > 0) continue;
          if (Math.hypot(e.x - pud.x, e.y - pud.y) < pud.radius + e.radius) {
            e.hp -= cloudDps * dt;
            e.hitFlash = 0.04;
          }
        }
        continue;
      }
      if (Math.hypot(p.x - pud.x, p.y - pud.y) < pud.radius) {
        if (pud.web) {
          if (!slowImmune) speedFactor = Math.min(speedFactor, 0.42);
        } else {
          if (!slowImmune && !poolImmune) speedFactor = Math.min(speedFactor, 0.72);
          if (!poolImmune) inHarmfulPool = true;
        }
      }
      if (pud.sanguine) {
        for (const e of room.enemies) {
          if (Math.hypot(e.x - pud.x, e.y - pud.y) < pud.radius + e.radius) {
            e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.08 * dt);
          }
        }
      }
    }
    if (inHarmfulPool) {
      p.poolHurtAccum += dt;
      if (p.poolHurtAccum >= 0.42) {
        p.poolHurtAccum = 0;
        this.hurtPlayer(1);
      }
    } else {
      p.poolHurtAccum = Math.max(0, p.poolHurtAccum - dt * 2);
    }

    // Authentic Isaac Floor Pressure Buttons: step on all room buttons to permanently retract all spikes!
    if (room.buttons && room.buttons.length > 0) {
      let newlyPressed = false;
      for (const btn of room.buttons) {
        if (!btn.pressed && Math.hypot(p.x - btn.x, p.y - btn.y) < p.radius + btn.radius) {
          btn.pressed = true;
          newlyPressed = true;
          sfx.skill();
          this.spawnParticles(btn.x, btn.y, '#facc15', 10, 95);
          this.addText(btn.x, btn.y - 16, 'CLICK!', '#fef08a');
        }
      }
      if (newlyPressed && !room.spikesDisabled && room.buttons.every((b) => b.pressed)) {
        room.spikesDisabled = true;
        sfx.secretReveal();
        this.addText(STAGE_W / 2, STAGE_H / 2 - 48, 'ALL BUTTONS PRESSED — SPIKES RETRACTED!', '#4ade80');
      }
    }

    // Sticky Spider Webs: slow ground movement & shred cleanly on dash or passing through!
    if (!hasFlight && room.webs && room.webs.length > 0) {
      for (const web of room.webs) {
        if (!web.intact) continue;
        if (Math.hypot(p.x - web.x, p.y - web.y) < p.radius + web.radius - 4) {
          if (p.dashTimer > 0) {
            web.intact = false;
            this.spawnParticles(web.x, web.y, '#e2e8f0', 8, 90);
          } else {
            speedFactor *= 0.62;
            if (Math.hypot(p.vx, p.vy) > 45 && Math.random() < dt * 2.2) {
              web.intact = false;
              this.spawnParticles(web.x, web.y, '#e2e8f0', 6, 70);
            }
          }
        }
      }
    }

    if (!room.spikesDisabled) {
      for (const sp of room.spikes) {
        const isUp = sp.staticSpike || this.getSpikePhase(sp.phaseOffset) === 'active';
        if (isUp) {
          if (!hasFlight && p.dashTimer <= 0 && this.circleHitsRect(p.x, p.y, p.radius - 3, sp)) this.hurtPlayer(1);
          for (const e of room.enemies) {
            if (!e.flying && this.circleHitsRect(e.x, e.y, e.radius, sp)) {
              e.hp -= (24 + this.floorIndex * 4) * dt;
              e.hitFlash = 0.06;
            }
          }
        }
      }
    }

    // Stone Grimace Turrets: fire rhythmic bolts along their facing lane while combat is active!
    if (room.turrets && room.turrets.length > 0 && room.enemies.length > 0) {
      for (const tur of room.turrets) {
        tur.timer -= dt;
        if (tur.timer <= 0) {
          tur.timer = 1.75;
          const tcx = tur.x + tur.w / 2;
          const tcy = tur.y + tur.h / 2;
          const vx = tur.dir === 'E' ? 245 : tur.dir === 'W' ? -245 : 0;
          const vy = tur.dir === 'S' ? 245 : tur.dir === 'N' ? -245 : 0;
          const offX = tur.dir === 'E' ? tur.w / 2 + 6 : tur.dir === 'W' ? -tur.w / 2 - 6 : 0;
          const offY = tur.dir === 'S' ? tur.h / 2 + 6 : tur.dir === 'N' ? -tur.h / 2 - 6 : 0;
          this.projectiles.push({
            x: tcx + offX,
            y: tcy + offY,
            originX: tcx + offX,
            originY: tcy + offY,
            vx,
            vy,
            radius: 6,
            damage: 1,
            style: 'enemy_bolt',
            color: '#ef4444',
            fromPlayer: false,
            maxRange: 640,
            traveled: 0,
            age: 0,
            pierce: false,
            homing: false,
            bouncesLeft: 0,
            chainLightning: false,
            burn: false,
            chill: false,
            crit: false,
            spin: 0,
            spectral: false,
            hitIds: new Set(),
          });
          this.spawnParticles(tcx + offX, tcy + offY, '#fca5a5', 4, 65);
        }
      }
    }

    // Fireplaces: contact burn + Red/Purple Fireplaces spit aimed/homing bolts while combat is active!
    for (const pr of room.props) {
      const isFire = pr.kind === 'fire_normal' || pr.kind === 'fire_red' || pr.kind === 'fire_blue' || pr.kind === 'fire_purple';
      if (!isFire) continue;
      if (!hasFlight && p.dashTimer <= 0 && Math.hypot(p.x - pr.x, p.y - pr.y) < p.radius + pr.radius - 3) {
        this.hurtPlayer(1);
      }
      if ((pr.kind === 'fire_red' || pr.kind === 'fire_purple') && room.enemies.length > 0) {
        pr.fireTimer = (pr.fireTimer ?? 1.8) - dt;
        if (pr.fireTimer <= 0) {
          pr.fireTimer = pr.kind === 'fire_purple' ? 3.2 : 2.75;
          const ang = Math.atan2(p.y - pr.y, p.x - pr.x);
          const spd = pr.kind === 'fire_purple' ? 175 : 210;
          this.projectiles.push({
            x: pr.x,
            y: pr.y,
            originX: pr.x,
            originY: pr.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            radius: 6,
            damage: 1,
            style: 'enemy_bolt',
            color: pr.kind === 'fire_purple' ? '#c084fc' : '#f97316',
            fromPlayer: false,
            maxRange: 460,
            traveled: 0,
            age: 0,
            pierce: false,
            homing: pr.kind === 'fire_purple',
            bouncesLeft: 0,
            chainLightning: false,
            burn: pr.kind === 'fire_red',
            chill: false,
            crit: false,
            spin: 0,
            spectral: false,
            hitIds: new Set(),
          });
        }
      }
    }

    // WASD movement (or active Class Dash burst!)
    if (p.dashTimer > 0) {
      const wasDashing = p.dashTimer > 0;
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      p.vx = p.dashVx;
      p.vy = p.dashVy;
      if (wasDashing && p.dashTimer === 0 && p.dashShockwave) {
        // Thunderstep Dash Arrival Shockwave!
        sfx.skill();
        this.spawnParticles(p.x, p.y, '#38bdf8', 22, 185);
        this.addText(p.x, p.y - 30, 'THUNDERSTEP!', '#38bdf8');
        const shockDmg = this.effectiveDamage() * 1.9;
        for (let i = room.enemies.length - 1; i >= 0; i--) {
          const e = room.enemies[i];
          if (Math.hypot(e.x - p.x, e.y - p.y) < 120) {
            this.damageEnemy(e, shockDmg, 0, 0, false, true);
            if (!e.isBoss && !e.isDummy) e.stunTimer = Math.max(e.stunTimer, 0.8);
            if (e.hp <= 0) {
              this.handleEnemyKilled(e, room);
              room.enemies.splice(i, 1);
            }
          }
        }
      }
      if (Math.random() < dt * 45) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 10,
          y: p.y + (Math.random() - 0.5) * 10,
          vx: -p.dashVx * 0.12,
          vy: -p.dashVy * 0.12,
          life: 0.22,
          maxLife: 0.22,
          size: 7,
          color: p.parryCritReady ? '#fef08a' : this.heroClass.color,
        });
      }
    } else {
      let mx = 0;
      let my = 0;
      if (this.keys.has('KeyW')) my -= 1;
      if (this.keys.has('KeyS')) my += 1;
      if (this.keys.has('KeyA')) mx -= 1;
      if (this.keys.has('KeyD')) mx += 1;
      if (mx !== 0 || my !== 0) {
        const mlen = Math.hypot(mx, my);
        const effSpd = this.effectiveMoveSpeed();
        const onIce = this.kelIceZones.some((z) => Math.hypot(p.x - z.x, p.y - z.y) < z.r);
        if (onIce) {
          p.vx += ((mx / mlen) * effSpd * 1.15 - p.vx) * Math.min(1, dt * 2.6);
          p.vy += ((my / mlen) * effSpd * 1.15 - p.vy) * Math.min(1, dt * 2.6);
        } else {
          p.vx = (mx / mlen) * effSpd * speedFactor;
          p.vy = (my / mlen) * effSpd * speedFactor;
        }
        p.walkPhase += dt * 11;
      } else {
        const onIce = this.kelIceZones.some((z) => Math.hypot(p.x - z.x, p.y - z.y) < z.r);
        p.vx *= Math.pow(onIce ? 0.35 : 0.001, dt);
        p.vy *= Math.pow(onIce ? 0.35 : 0.001, dt);
      }
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    // Spiked Rock contact hurt before resolving push-out!
    if (!hasFlight && p.dashTimer <= 0) {
      for (const obs of room.solids) {
        if (obs.kind === 'spike_rock' && this.circleHitsRect(p.x, p.y, p.radius + 2, obs)) {
          this.hurtPlayer(1);
          break;
        }
      }
    }
    this.resolveEntityRects(p, room.solids);
    if (!hasFlight) {
      this.resolveEntityRects(p, room.pits.filter((pt) => !pt.bridged));
      // Gentle physical push-out on Urns/Crates/TNT so they act as authentic Isaac shootable cover!
      for (const prop of room.props) {
        if (prop.kind === 'fire_normal' || prop.kind === 'fire_red' || prop.kind === 'fire_blue' || prop.kind === 'fire_purple') continue;
        const dx = p.x - prop.x;
        const dy = p.y - prop.y;
        const dist = Math.hypot(dx, dy);
        const minDist = p.radius + prop.radius - 3;
        if (dist > 0.01 && dist < minDist) {
          p.x += (dx / dist) * (minDist - dist);
          p.y += (dy / dist) * (minDist - dist);
        }
      }
    }

    // Active Item Timed Recharge + Unicorn/Taurus Rampage + Gnawed Leaf Stone Immunity!
    if (p.activeTimedTimer > 0) p.activeTimedTimer = Math.max(0, p.activeTimedTimer - dt);
    if (p.unicornRampageTimer > 0) p.unicornRampageTimer = Math.max(0, p.unicornRampageTimer - dt);
    if (p.taurusRampageTimer > 0) p.taurusRampageTimer = Math.max(0, p.taurusRampageTimer - dt);
    if (
      Math.hypot(p.vx, p.vy) < 12 &&
      !this.mouseDown &&
      !this.keys.has('ArrowUp') &&
      !this.keys.has('ArrowDown') &&
      !this.keys.has('ArrowLeft') &&
      !this.keys.has('ArrowRight')
    ) {
      p.stillTimer = Math.min(3, p.stillTimer + dt);
    } else {
      p.stillTimer = 0;
    }
    if (p.taurusRamp && !room.cleared && p.taurusRampageTimer <= 0) {
      p.taurusTimer += dt;
      if (p.taurusTimer >= 4.2) {
        p.taurusTimer = 0;
        p.taurusRampageTimer = 3.6;
        p.divineShieldTimer = Math.max(p.divineShieldTimer, 3.6);
        this.addText(p.x, p.y - 32, 'TAUREN RAMPAGE!!', '#facc15');
        sfx.skill();
      }
    } else if (room.cleared) {
      p.taurusTimer = 0;
    }

    // Contact Damage (Aries / Virus / Midas Touch / Unicorn / Taurus Rampage)
    const activeContactDmg =
      p.unicornRampageTimer > 0 || p.taurusRampageTimer > 0
        ? Math.max(28, this.effectiveDamage() * 8)
        : p.contactDamage;
    if (activeContactDmg > 0 || p.midasTouch) {
      for (let i = room.enemies.length - 1; i >= 0; i--) {
        const e = room.enemies[i];
        if (!e.isDummy && Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius + 8) {
          if (activeContactDmg > 0) {
            e.hp -= activeContactDmg * dt * 2.2;
            e.hitFlash = 0.06;
          }
          if (p.midasTouch && !e.isBoss) {
            e.stunTimer = Math.max(e.stunTimer, 1.8);
            if (Math.random() < dt * 2.5) {
              room.pickups.push({ id: nextGenId(), x: e.x, y: e.y, kind: 'gold', value: 1, bobPhase: 0 });
            }
          }
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(i, 1);
          }
        }
      }
    }

    // Trinity Shield: blocks incoming enemy bullets from your facing front arc!
    if (p.trinityShield) {
      const fLen = Math.hypot(p.facingX, p.facingY) || 1;
      const fx = p.facingX / fLen;
      const fy = p.facingY / fLen;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (pr.fromPlayer) continue;
        const dx = pr.x - p.x;
        const dy = pr.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 34 && (dx / (d || 1)) * fx + (dy / (d || 1)) * fy > 0.3) {
          this.spawnParticles(pr.x, pr.y, '#fef08a', 5, 80);
          this.projectiles.splice(i, 1);
        }
      }
    }

    // Plague Apothecary / Blighted Cauldron: leave friendly toxic creep ONLY during active combat (never clutter cleared rooms!)
    if (p.plagueTrail && !room.cleared && Math.hypot(p.vx, p.vy) > 40) {
      p.plagueTrailTimer -= dt;
      if (p.plagueTrailTimer <= 0) {
        p.plagueTrailTimer = 0.55;
        const tooClose = this.tempPuddles.some(
          (tp) => tp.friendlyPoison && Math.hypot(tp.x - p.x, tp.y - (p.y + 8)) < 22
        );
        if (!tooClose) {
          if (this.tempPuddles.length >= 10) this.tempPuddles.shift();
          this.tempPuddles.push({
            x: p.x,
            y: p.y + 8,
            radius: 17,
            life: 1.85,
            maxLife: 1.85,
            color: '#65a30d',
            friendlyPoison: true,
          });
        }
      }
    }

    // Mountain Colossus / Stompy / Room Stomp (The Nail): crush crates, bombable rocks & tinted rocks on contact!
    if (p.stompCrush || p.roomStomp) {
      for (let sIdx = room.solids.length - 1; sIdx >= 0; sIdx--) {
        const obs = room.solids[sIdx];
        const isBombable = obs.destructible || obs.kind === 'rock' || obs.kind === 'tinted_rock' || obs.kind === 'spike_rock';
        if (!isBombable) continue;
        if (this.circleHitsRect(p.x, p.y, p.radius + 7, obs)) {
          room.solids.splice(sIdx, 1);
          this.destroySolidRock(obs, room, p.x, p.y);
          this.addText(obs.x + obs.w / 2, obs.y - 6, 'STOMP!', '#f59e0b');
        }
      }
      for (let k = room.props.length - 1; k >= 0; k--) {
        const prop = room.props[k];
        if (prop.kind === 'keg' && !p.pyromaniac) continue;
        if (Math.hypot(p.x - prop.x, p.y - prop.y) < p.radius + prop.radius + 5) {
          room.props.splice(k, 1);
          this.triggerPropShatter(prop, room);
          this.addText(prop.x, prop.y - 20, 'STOMP!', '#f59e0b');
        }
      }
    }

    // Epiphora fire-rate ramp gently decays when idle
    if (p.epiphora && this.roomClock - p.lastFireClock > 0.8) {
      p.epiphoraRamp = Math.max(0, p.epiphoraRamp - dt * 1.4);
    }

    // Decay active Fel Beams
    for (let bi = this.activeBeams.length - 1; bi >= 0; bi--) {
      this.activeBeams[bi].life -= dt;
      if (this.activeBeams[bi].life <= 0) this.activeBeams.splice(bi, 1);
    }

    // Guardian Wisp of Medivh (Psy Fly): autonomously intercepts nearby enemy projectiles & reflects them as homing shots!
    if (p.bulletDeflectWisp) {
      p.deflectWispCd = Math.max(0, p.deflectWispCd - dt);
      let threat: Projectile | null = null;
      let threatDist = 122;
      for (const pr of this.projectiles) {
        if (pr.fromPlayer) continue;
        const d = Math.hypot(pr.x - p.x, pr.y - p.y);
        if (d < threatDist) {
          threatDist = d;
          threat = pr;
        }
      }
      const goalX = threat ? threat.x : p.x + Math.cos(-p.orbitalAngle * 1.3) * 38;
      const goalY = threat ? threat.y : p.y + Math.sin(-p.orbitalAngle * 1.3) * 38;
      p.deflectWispX += (goalX - p.deflectWispX) * Math.min(1, dt * (threat ? 18 : 7));
      p.deflectWispY += (goalY - p.deflectWispY) * Math.min(1, dt * (threat ? 18 : 7));
      if (threat && p.deflectWispCd <= 0 && Math.hypot(threat.x - p.deflectWispX, threat.y - p.deflectWispY) < 28) {
        p.deflectWispCd = 0.24;
        threat.fromPlayer = true;
        threat.homing = true;
        threat.color = '#c084fc';
        threat.damage = Math.max(2.5, this.effectiveDamage() * 1.25);
        threat.vx = -threat.vx * 1.15;
        threat.vy = -threat.vy * 1.15;
        threat.traveled = 0;
        threat.maxRange = 420;
        threat.hitIds.clear();
        sfx.parryClang();
        this.spawnParticles(threat.x, threat.y, '#c084fc', 10, 130);
        this.addText(threat.x, threat.y - 18, 'DEFLECTED!', '#e879f9');
      }
    }

    if (room.cleared && this.checkDoorTransition(room)) return;

    if (room.cutoutRect) {
      this.resolveEntityRects(p, [room.cutoutRect]);
    }
    p.x = Math.max(room.floorLeft + p.radius, Math.min(room.floorRight - p.radius, p.x));
    p.y = Math.max(room.floorTop + p.radius, Math.min(room.floorBottom - p.radius, p.y));
    this.updateCamera(room, dt);

    if (p.fireCooldown <= 0) {
      let sx = 0;
      let sy = 0;
      if (this.keys.has('ArrowUp')) sy = -1;
      else if (this.keys.has('ArrowDown')) sy = 1;
      else if (this.keys.has('ArrowLeft')) sx = -1;
      else if (this.keys.has('ArrowRight')) sx = 1;

      if (sx !== 0 || sy !== 0) this.firePrimary(sx, sy);
      else if (this.mouseDown) this.firePrimary(this.mouseX - p.x, this.mouseY - p.y);
    }

    if (p.orbitalWisp) {
      const wx = p.x + Math.cos(p.orbitalAngle) * 44;
      const wy = p.y + Math.sin(p.orbitalAngle) * 44;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        if (!pr.fromPlayer && Math.hypot(pr.x - wx, pr.y - wy) < 16) {
          this.spawnParticles(wx, wy, '#fef08a', 6, 80);
          this.projectiles.splice(i, 1);
        }
      }
      for (const e of room.enemies) {
        if (Math.hypot(e.x - wx, e.y - wy) < e.radius + 12) {
          e.hp -= (10 + this.floorIndex * 4) * dt;
          e.hitFlash = 0.05;
        }
      }
    }

    // Twin Orbiting Spectral Blades!
    if (p.orbitingBlades) {
      const bladeDps = this.effectiveDamage() * 5.2;
      for (let b = 0; b < 2; b++) {
        const ang = p.orbitalAngle * 1.45 + b * Math.PI;
        const bx = p.x + Math.cos(ang) * 52;
        const by = p.y + Math.sin(ang) * 52;
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          const pr = this.projectiles[i];
          if (!pr.fromPlayer && Math.hypot(pr.x - bx, pr.y - by) < 16) {
            this.spawnParticles(bx, by, '#38bdf8', 6, 95);
            this.projectiles.splice(i, 1);
          }
        }
        for (const e of room.enemies) {
          if (Math.hypot(e.x - bx, e.y - by) < e.radius + 14) {
            e.hp -= bladeDps * dt;
            e.hitFlash = 0.05;
          }
        }
      }
    }

    for (const pr of room.props) pr.hitFlash = Math.max(0, pr.hitFlash - dt);

    this.updateTelegraphZones(dt, room);
    for (let i = this.tempPuddles.length - 1; i >= 0; i--) {
      this.tempPuddles[i].life -= dt;
      if (this.tempPuddles[i].life <= 0) this.tempPuddles.splice(i, 1);
    }

    this.updateCompanions(dt, room);
    this.updateIsaacFamiliarsAndOrbitals(dt, room);
    this.updateEnemies(dt, room);

    if (!room.cleared && room.enemies.length === 0) {
      if (this.stomachActive && this.savedCthunBoss) {
        // Escaped C'Thun's Stomach! Restore C'Thun exposed for 2x damage!
        this.stomachActive = false;
        this.tempPuddles = [];
        room.enemies.push(this.savedCthunBoss);
        this.savedCthunBoss = null;
        this.cthunVulnerableTimer = 9.0;
        sfx.secretReveal();
        this.triggerBossPhaseBanner("C'THUN WEAKENED — 2× DAMAGE FOR 9s!!", '#4ade80');
        this.spawnParticles(STAGE_W / 2, STAGE_H / 2, '#4ade80', 36, 220);
        this.emitHud();
      } else if (room.wave2Enemies.length > 0) {
        room.waveNumber = 2;
        this.relocateEnemiesAwayFrom(room, room.wave2Enemies, p.x, p.y, 230);
        for (const w2 of room.wave2Enemies) {
          w2.abilityTimer = Math.max(w2.abilityTimer, 0.9);
          room.enemies.push(w2);
          this.spawnParticles(w2.x, w2.y, '#c084fc', 16, 130);
        }
        room.wave2Enemies = [];
        sfx.skill();
        this.addText(STAGE_W / 2, STAGE_H / 2 - 40, 'AMBUSH WAVE 2!!', '#f43f5e');
        this.emitHud();
      } else if (
        (room.kind === 'challenge' || room.kind === 'boss_challenge') &&
        room.challengeStarted &&
        (room.challengeWave ?? 0) < (room.challengeTotalWaves ?? 3)
      ) {
        this.spawnNextChallengeWave(room);
      } else {
        this.completeRoom(room);
      }
    }

    // Boss Descent Portals now require pressing [F] (interact keybind) so you NEVER accidentally drop down!

    this.updateProjectiles(dt, room);
    this.updatePickups(dt, room);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].life -= dt;
      if (this.arcs[i].life <= 0) this.arcs.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const tx = this.texts[i];
      tx.y += tx.vy * dt;
      tx.life -= dt;
      if (tx.life <= 0) this.texts.splice(i, 1);
    }

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.1) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }
  }

  private openFloorTransitionModal(): void {
    this.keys.clear();
    this.mouseDown = false;
    sfx.roomClear();
    if (this.floorIndex === 0 && !this.player.activeSpec) {
      this.pendingSpecs = getSpecsForClass(this.heroClass.id);
      this.outcome = 'spec_select';
    } else {
      this.pendingTalents = rollTalentChoices(this.heroClass.id, this.pickedTalentIds);
      this.outcome = 'talent_draft';
    }
    this.emitHud();
  }

  private startEndlessLoop(): void {
    this.loopCount += 1;
    saveStore.recordHighestLoop(this.loopCount);
    if (this.loopCount === 1 && !this.runConfig.affixes.includes('volcanic')) {
      this.runConfig.affixes = [...this.runConfig.affixes, 'volcanic'];
    } else if (this.loopCount >= 2 && !this.runConfig.affixes.includes('sanguine')) {
      this.runConfig.affixes = [...this.runConfig.affixes, 'sanguine'];
    }
    if (this.runConfig.challengeId !== 'chal_hardcore') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 4);
    }
    const bonus = this.awardScaledRenown(10);
    this.loadFloor(0, false);
    this.triggerCinematicRumble(9.5, 1.05, '#c084fc', 0.48, [{ x: STAGE_W / 2, y: STAGE_H / 2, color: '#c084fc' }], true);
    this.relicBanner = `MAW ASCENSION LOOP +${this.loopCount}!! (+${bonus} RENOWN · +${this.loopCount * 35}% RENOWN GAIN)`;
    this.relicBannerTimer = 4.6;
  }

  private spawnGurubashiBossWave(room: FloorRoom, wave: number): void {
    room.bossRushWave = wave;
    room.cleared = false;
    room.templateLabel = `GURUBASHI BOSS RUSH · WAVE ${wave} / 3`;
    const pairIndices: [number, number] =
      wave === 1 ? [0, 1] : wave === 2 ? [2, 3] : [4, 5];
    const hpMult = (0.68 + wave * 0.14) * (1 + this.loopCount * 0.45);
    const xs = [STAGE_W / 2 - 145, STAGE_W / 2 + 145];
    pairIndices.forEach((fIdx, idx) => {
      const f = DUNGEON_FLOORS[fIdx];
      const hp = Math.round(f.boss.hp * hpMult);
      room.enemies.push({
        id: nextGenId(),
        name: f.boss.name,
        sprite: f.boss.sprite,
        behavior: 'boss',
        isBoss: true,
        isElite: false,
        bossPatternOverride: f.boss.pattern,
        flying: f.floorNumber === 5,
        x: xs[idx],
        y: STAGE_H / 2 - 48,
        vx: 0,
        vy: 0,
        facingX: idx === 0 ? 1 : -1,
        facingY: 0,
        radius: 28,
        hp,
        maxHp: hp,
        speed: f.boss.speed * 0.96,
        boltColor: f.boss.boltColor,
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
        abilityTimer: 1.2 + idx * 0.65,
        secondaryTimer: 2.6 + idx * 0.8,
        telegraphTimer: 0,
        telegraphX: STAGE_W / 2,
        telegraphY: STAGE_H / 2,
        lungeVx: 0,
        lungeVy: 0,
        lungeTimer: 0,
        healTargetId: null,
        bossPhase: 1,
      });
    });
    this.relocateEnemiesAwayFrom(room, room.enemies, this.player.x, this.player.y, 195);
    this.triggerCinematicRumble(8, 0.75, '#f59e0b', 0.35, [], false);
    sfx.setMusicMode('boss');
    this.relicBanner = `GURUBASHI ARENA — WAVE ${wave}/3: DOUBLE BOSSES!!`;
    this.relicBannerTimer = 3.6;
    this.emitHud();
  }

  private finishVictory(clearedFloor9: boolean): void {
    saveStore.clearMidRun();
    if (clearedFloor9) {
      this.runStats.naxxCleared = true;
      saveStore.recordStat('naxxramasClears', 1);
      saveStore.recordClassMark(this.heroClass.id, 'naxxramasCleared');
      this.awardScaledRenown(this.activeRaidLair !== 'none' ? 25 : 20);
    }
    if (this.runConfig.challengeId) {
      const chalDef = CHALLENGE_MAP[this.runConfig.challengeId];
      saveStore.completeChallenge(chalDef.id, chalDef.name, chalDef.rewardRenown);
    }
    if (this.runConfig.difficulty === 'mythic' || this.runConfig.difficulty === 'heroic') {
      saveStore.recordClassMark(this.heroClass.id, 'mythicCleared');
    }
    this.recordRunHistoryEntry(true);
    this.outcome = 'victory';
    sfx.unlockFanfare();
    sfx.setMusicMode('menu');
    this.emitHud();
  }

  private completeRoom(room: FloorRoom): void {
    const p = this.player;
    room.cleared = true;
    this.zones = [];
    this.tempPuddles = [];
    this.bossBeams = [];
    this.bossHazards = [];
    sfx.roomClear();
    this.runStats.roomsCleared += 1;
    saveStore.recordStat('roomsCleared', 1);

    // Recharge Isaac Active Item on room clear (+1 pip, +2 with Car Battery / The Battery)!
    if (p.activeItem && (p.activeItem.activeCharge ?? 0) > 0) {
      const maxCh = p.activeItem.activeCharge ?? 3;
      const gain = p.batteryMods.has('car_battery') ? 2 : 1;
      p.trinketCharge = Math.min(maxCh, p.trinketCharge + gain);
    }

    // Trigger Isaac Room-Clear Drop Familiars (Little C.H.A.D., Relic, Mystery Sack, Bomb Bag)!
    for (const f of this.familiars) {
      if (f.kind === 'drop_heart' || f.kind === 'drop_soul' || f.kind === 'drop_sack' || f.kind === 'drop_bomb') {
        f.roomCount += 1;
        const req = f.kind === 'drop_soul' ? 4 : f.kind === 'drop_sack' ? 3 : 2;
        if (f.roomCount >= req) {
          f.roomCount = 0;
          const dropKind =
            f.kind === 'drop_heart' ? 'heart' : f.kind === 'drop_soul' ? 'soul_heart' : f.kind === 'drop_bomb' ? 'bomb' : gameRng.pick(['gold', 'bomb', 'heart'] as const);
          room.pickups.push({ id: nextGenId(), x: f.x, y: f.y, kind: dropKind, value: dropKind === 'gold' ? 3 : 1, bobPhase: 0 });
          this.spawnParticles(f.x, f.y, f.color, 10, 95);
        }
      }
    }

    if (this.roomDamageTaken === 0) {
      this.runStats.flawlessRooms += 1;
      saveStore.recordStat('flawlessRooms', 1);
      this.addText(p.x, p.y - 34, 'FLAWLESS CLEAR!', '#f4d684');
    }

    if (room.isBossRushArena) {
      const wave = room.bossRushWave ?? 1;
      if (wave < 3) {
        this.spawnGurubashiBossWave(room, wave + 1);
        return;
      }
      // Survived all 3 Gurubashi Boss Rush double-boss waves!!
      this.bossRushCompletedThisRun = true;
      room.portalOpen = true;
      room.templateLabel = 'GURUBASHI CHAMPION!!';
      saveStore.recordStat('bossRushClears', 1);
      saveStore.recordClassMark(this.heroClass.id, 'bossRushCleared');
      const brRenown = this.awardScaledRenown(20);
      saveStore.addFactionRep('zandalar_tribe', 85);
      const legPool = RELIC_ITEMS.filter(
        (r) => !this.ownedRelicIds.has(r.id) && r.rarity === 'Legendary' && (!r.classId || r.classId === this.heroClass.id)
      );
      const prizeRelic =
        legPool.length > 0
          ? gameRng.pick(legPool)
          : rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 90, y: STAGE_H / 2 + 88, kind: 'relic', relic: prizeRelic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 90, y: STAGE_H / 2 + 88, kind: 'gold', value: 14, bobPhase: 0.8 }
      );
      sfx.legendaryBeam();
      sfx.setMusicMode('dungeon', biomeFromDecorStyle('desert'));
      this.triggerCinematicRumble(10.5, 1.25, '#facc15', 0.52, [{ x: STAGE_W / 2, y: STAGE_H / 2 - 14, color: '#facc15' }], true);
      this.relicBanner = `★ GURUBASHI BOSS RUSH CONQUERED!! +${brRenown} RENOWN & LEGENDARY DROP!`;
      this.relicBannerTimer = 5.0;
      this.emitHud();
      return;
    }

    if (room.kind === 'boss') {
      const biome = this.activeRaidLair === 'cthun' ? 'void' : biomeFromDecorStyle(this.floorDef.decorStyle);
      sfx.setMusicMode('dungeon', biome);
      room.portalOpen = true;
      this.runStats.bossesSlain += 1;
      saveStore.recordStat('bossesDefeated', 1);
      const baseBossRenown =
        this.runConfig.difficulty === 'mythic' || this.loopCount > 0
          ? 7
          : this.runConfig.difficulty === 'heroic'
          ? 5
          : 4;
      const bossRenown = this.runConfig.challengeId === 'chal_ironman' ? baseBossRenown * 2 : baseBossRenown;
      this.awardScaledRenown(bossRenown);

      // Award Classic Faction Reputation based on Dungeon + 35% chance for 1 banked Boss Reagent!
      const factionId = getFactionForDungeon(this.floorDef.floorNumber, this.currentUseAlt, this.activeRaidLair);
      const repGain = this.floorIndex >= 7 ? 80 : this.runConfig.difficulty === 'mythic' ? 65 : 50;
      saveStore.addFactionRep(factionId, repGain);
      this.addText(STAGE_W / 2, STAGE_H / 2 - 92, `+${repGain} ${FACTION_MAP[factionId].name.toUpperCase()} REP`, FACTION_MAP[factionId].color);
      if (gameRng.next() < 0.35) {
        const style = this.floorDef.decorStyle;
        const bossReagent: ReagentId =
          style === 'mine' || style === 'volcanic'
            ? 'thoriumOre'
            : style === 'temple' || style === 'desert' || style === 'crypt'
            ? 'blackLotus'
            : 'arcaneDust';
        this.bankReagent(bossReagent, 1, STAGE_W / 2, STAGE_H / 2 - 110);
      }

      if (this.floorIndex === 0) saveStore.recordClassMark(this.heroClass.id, 'shadowfangCleared');
      if (this.floorIndex === 7) {
        saveStore.recordStat('moltenCoreClears', 1);
        saveStore.recordClassMark(this.heroClass.id, 'moltenCoreCleared');
        this.awardScaledRenown(12);
        room.naxxPortalOpen = true;
        room.loopPortalOpen = true;
      }
      if (this.floorIndex === 8) {
        room.loopPortalOpen = true;
      }
      // Branching Alt-Path Portals after Floors II, IV, VI (in standard/heroic/mythic)!
      if (this.runConfig.difficulty !== 'boss_rush' && ALT_DUNGEON_FLOORS[this.floorIndex + 2]) {
        room.altPortalOpen = true;
      }
      // Timed Floor IV Gurubashi Boss Rush Gate (under 8:00)!
      if (
        this.floorIndex === 3 &&
        !this.bossRushCompletedThisRun &&
        this.runElapsedSec <= BOSS_RUSH_TIME_LIMIT_SEC &&
        this.runConfig.difficulty !== 'boss_rush'
      ) {
        room.bossRushPortalOpen = true;
      }
      // Rare Darkmoon Faire Dimensional Portal (28% chance after Boss kill on Floors I-VII)!
      if (this.floorIndex < 7 && !room.bossRushPortalOpen && gameRng.next() < 0.28) {
        room.darkmoonPortalOpen = true;
      }

      if (this.roomDamageTaken === 0) {
        saveStore.recordStat('flawlessBosses', 1);
        saveStore.recordClassMark(this.heroClass.id, 'hitlessBoss');
        saveStore.addFactionRep('cenarion_circle', 40);
        this.addText(STAGE_W / 2, STAGE_H / 2 - 72, 'FLAWLESS BOSS KILL!! (+40 CENARION REP)', '#e11d48');
      }

      const zandalarGold = this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('zandalar_tribe') >= 1 ? 1 : 0;
      const bossRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'boss', this.getPoolOpts('boss'));
      const bossCoin = rollIsaacCoin(p.luck, p.humbleBundle);
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 105, y: STAGE_H / 2 + 86, kind: 'relic', relic: bossRelic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 105, y: STAGE_H / 2 + 86, kind: 'gold', value: bossCoin.value + zandalarGold, coinKind: bossCoin.coinKind, bobPhase: 1 }
      );
      if (p.moreOptions) {
        const bossRelic2 = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'boss', this.getPoolOpts('boss'));
        room.pickups.push({ id: nextGenId(), x: STAGE_W / 2, y: STAGE_H / 2 + 104, kind: 'relic', relic: bossRelic2, bobPhase: 0.6 });
      }

      // Dramatic Boss Kill & Rare Portal Spawn Cinematic Rumble + Ambient Lighting Shift!
      const spawnedPortals = this.getActivePortals(room);
      const rarePortals = spawnedPortals.filter((pt) => pt.isRarePortal);
      if (rarePortals.length > 0) {
        const primaryRare = rarePortals[0];
        this.triggerCinematicRumble(
          10.5,
          1.2,
          primaryRare.color,
          0.46,
          rarePortals.map((rp) => ({ x: rp.x, y: rp.y, color: rp.color })),
          true
        );
        if (room.bossRushPortalOpen) {
          this.relicBanner = '★ SPEEDRUN FEAT! GURUBASHI BOSS RUSH GATE CRACKED OPEN!!';
          this.relicBannerTimer = 5.0;
        } else if (room.darkmoonPortalOpen) {
          this.relicBanner = '★ RARE PORTAL! DARKMOON FAIRE GATEWAY MANIFESTED!!';
          this.relicBannerTimer = 4.6;
        } else if (room.naxxPortalOpen) {
          this.relicBanner = '★ ENDGAME RAID & MAW ASCENSION PORTALS TORN OPEN!!';
          this.relicBannerTimer = 5.0;
        } else if (room.loopPortalOpen) {
          this.relicBanner = '★ MAW ASCENSION LOOP PORTAL OPENED!!';
          this.relicBannerTimer = 4.6;
        }
      } else {
        this.triggerCinematicRumble(
          7.5,
          0.78,
          this.floorDef.accentColor,
          0.32,
          spawnedPortals.map((sp) => ({ x: sp.x, y: sp.y, color: sp.color })),
          false
        );
      }

      // Multi-Floor Classic Legendary Craft Quest Fragment drop (45% on boss clear)!
      if (gameRng.next() < 0.45) {
        const frag = this.rollArtifactPartDrop();
        if (frag) {
          sfx.legendaryBeam();
          room.pickups.push({
            id: nextGenId(),
            x: STAGE_W / 2 + 185,
            y: STAGE_H / 2 + 86,
            kind: 'artifact_part',
            artifactId: frag.artifactId,
            partIndex: frag.partIndex,
            bobPhase: 0.4,
          });
        }
      }

      // Old God Altar OR Cathedral Lightwell on north side of Boss Arena!
      // Goat Head guarantees 100% Altar / Lightwell spawn on every floor!
      const altarChance = p.goatHead ? 1.0 : this.runOldGodDeals > 0 ? 0.72 : 0.44;
      const angelOdds = Math.min(0.95, 0.55 + this.sacrificeBlessingBonus);
      if (this.floorIndex < 8 && (p.goatHead || this.roomDamageTaken === 0 || this.sacrificeBlessingBonus > 0 || gameRng.next() < altarChance)) {
        const isCathedral = (this.runOldGodDeals === 0 && this.roomDamageTaken === 0 && gameRng.next() < angelOdds) || (this.sacrificeBlessingBonus >= 0.25 && gameRng.next() < angelOdds);
        if (isCathedral) {
          const blessing = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'cathedral', this.getPoolOpts('cathedral'));
          room.pickups.push({
            id: nextGenId(),
            x: STAGE_W / 2,
            y: FLOOR_TOP + 62,
            kind: 'deal_cathedral',
            relic: blessing,
            bobPhase: 0,
          });
          this.addText(STAGE_W / 2, FLOOR_TOP + 34, 'CATHEDRAL LIGHTWELL APPEARED!', '#fef08a');
        } else {
          const pact = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'old_god', this.getPoolOpts('old_god'));
          room.pickups.push({
            id: nextGenId(),
            x: STAGE_W / 2,
            y: FLOOR_TOP + 62,
            kind: 'deal_old_god',
            relic: pact,
            heartCost: pact.heartCost ?? 1,
            bobPhase: 0,
          });
          this.addText(STAGE_W / 2, FLOOR_TOP + 34, "ALTAR OF N'ZOTH APPEARED!", '#c084fc');
        }
      }

      this.addText(STAGE_W / 2, STAGE_H / 2 - 44, `${this.floorDef.boss.name} SLAIN!`, '#f4d684');
    } else if (room.kind === 'event' && room.eventKind === 'rescue') {
      this.addText(STAGE_W / 2, STAGE_H / 2 - 58, 'GUARDS DEFEATED — FREE THE ALLY [F]!', '#4ade80');
    } else if (room.kind === 'challenge' || room.kind === 'boss_challenge') {
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 42, y: STAGE_H / 2, kind: 'gold_chest', bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 42, y: STAGE_H / 2, kind: 'soul_heart', value: 2, bobPhase: 0.7 }
      );
      this.addText(STAGE_W / 2, STAGE_H / 2 - 46, 'CHALLENGE CONQUERED!!', '#facc15');
    } else if (room.kind === 'miniboss') {
      this.addText(STAGE_W / 2, STAGE_H / 2 - 46, `DEADLY SIN VANQUISHED!!`, '#f43f5e');
    } else if (room.kind === 'cursed') {
      const curseRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'curse', this.getPoolOpts('curse'));
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 36, y: STAGE_H / 2, kind: 'relic', relic: curseRelic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 44, y: STAGE_H / 2, kind: 'reroll', value: 1, bobPhase: 1.2 }
      );
      this.addText(STAGE_W / 2, STAGE_H / 2 - 44, 'CURSED BOUNTY CLAIMED!', '#c084fc');
    } else {
      // Authentic Binding of Isaac: Repentance Room-Clear Drop Table (Luck-modulated!)
      const drop = this.findSafeFloorSpot(room, STAGE_W / 2, STAGE_H / 2);
      const isHard = this.runConfig.difficulty === 'heroic' || this.runConfig.difficulty === 'mythic';
      const award = rollIsaacRoomClearAward({
        luck: p.luck,
        isHardMode: isHard,
        hasGuppysTail: this.ownedRelicIds.has('rb_134_guppys_tail'),
        hasContractBelow: this.ownedRelicIds.has('rb_241_contract_below'),
        isAmbush: room.isAmbush,
        isNaaruBlessing: this.floorEvent === 'naaru_blessing',
      });
      const hasMitre = this.ownedRelicIds.has('rb_173_mitre');
      const isHardcore = this.runConfig.challengeId === 'chal_hardcore';

      for (let c = 0; c < award.count; c++) {
        const ox = award.count > 1 ? (c === 0 ? -20 : 20) : 0;
        const px = drop.x + ox;
        const py = drop.y;
        if (award.kind === 'coin') {
          const coin = rollIsaacCoin(p.luck, p.humbleBundle);
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: c });
        } else if (award.kind === 'heart') {
          const ht = rollIsaacHeart(hasMitre, isHardcore);
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: ht.kind, value: ht.value, isDarkHeart: ht.isDark, bobPhase: c });
        } else if (award.kind === 'bomb') {
          const dbl = p.humbleBundle && gameRng.next() < 0.5 ? 2 : gameRng.next() < 0.1 ? 2 : 1;
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: 'bomb', value: dbl, bobPhase: c });
        } else if (award.kind === 'consumable') {
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: 'consumable', consumable: rollConsumable(p.consumable?.id), bobPhase: c });
        } else if (award.kind === 'battery') {
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: 'battery', value: 1, bobPhase: c });
        } else if (award.kind === 'reroll') {
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: 'reroll', value: 1, bobPhase: c });
        } else if (award.kind === 'sack') {
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: 'sack', value: 1, bobPhase: c });
        } else if (award.kind === 'chest') {
          room.pickups.push({ id: nextGenId(), x: px, y: py, kind: 'locked_chest', bobPhase: c });
        }
      }
    }
    this.emitHud();
  }

  private findSafeFloorSpot(room: FloorRoom, prefX: number, prefY: number): { x: number; y: number } {
    const candidates = [
      [prefX, prefY],
      [STAGE_W / 2, FLOOR_TOP + 48],
      [STAGE_W / 2, FLOOR_BOTTOM - 48],
      [FLOOR_LEFT + 54, STAGE_H / 2],
      [FLOOR_RIGHT - 54, STAGE_H / 2],
    ];
    for (const [cx, cy] of candidates) {
      const blocked =
        room.solids.some((s) => this.circleHitsRect(cx, cy, 22, s)) ||
        room.pits.some((pit) => !pit.bridged && this.circleHitsRect(cx, cy, 22, pit));
      if (!blocked) return { x: cx, y: cy };
    }
    return { x: FLOOR_LEFT + 60, y: STAGE_H / 2 };
  }

  private updateTelegraphZones(dt: number, room: FloorRoom): void {
    const p = this.player;
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.timer -= dt;
      if (z.timer > 0) continue;

      if (z.kind === 'player_bomb' || z.kind === 'mortar') {
        const isDemo = this.runConfig.challengeId === 'chal_demo';
        const scale = 1 + Math.pow(this.floorIndex, 1.4) * 0.52;
        const dmg =
          z.customDmg !== undefined
            ? z.customDmg
            : z.kind === 'player_bomb'
            ? Math.round(36 * scale * (isDemo ? 1.65 : 1))
            : Math.round(this.effectiveDamage() * 2.1);
        this.detonateExplosion(
          z.x,
          z.y,
          z.radius,
          dmg,
          room,
          z.kind === 'player_bomb' && !isDemo,
          z.kind === 'player_bomb',
          z.skillCastId
        );
      } else {
        sfx.enemyDie();
        this.spawnParticles(z.x, z.y, z.color, 18, 165);
        if (Math.hypot(p.x - z.x, p.y - z.y) < z.radius + p.radius * 0.6) {
          if (p.pyromaniac && (z.kind === 'bomb' || z.kind === 'meteor')) {
            if (p.hp < p.maxHp) {
              p.hp = Math.min(p.maxHp, p.hp + 1);
              this.addText(p.x, p.y - 28, 'PYROMANIAC +½♥!', '#4ade80');
              this.emitHud();
            }
          } else {
            const zoneDmg =
              this.floorIndex >= 5 && (z.kind === 'meteor' || z.kind === 'void_zone' || z.kind === 'holy_pillar') ? 2 : 1;
            this.hurtPlayer(zoneDmg);
          }
        }
        if (z.kind === 'void_zone') {
          if (this.tempPuddles.length >= 8) this.tempPuddles.shift();
          this.tempPuddles.push({ x: z.x, y: z.y, radius: Math.min(34, z.radius * 0.62), life: 2.4, maxLife: 2.4, color: z.color });
        }
      }
      this.zones.splice(i, 1);
    }
  }

  private findNearestEnemy(x: number, y: number, room: FloorRoom, excludeId = -1): RoomEnemy | null {
    let best: RoomEnemy | null = null;
    let bestDist = Infinity;
    for (const e of room.enemies) {
      if (e.id === excludeId) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    return best;
  }

  private updateCompanions(dt: number, room: FloorRoom): void {
    const p = this.player;
    for (let i = this.companions.length - 1; i >= 0; i--) {
      const c = this.companions[i];
      if (c.life > 0) {
        c.life -= dt;
        if (c.life <= 0) {
          this.spawnParticles(c.x, c.y, this.heroClass.color, 10, 90);
          this.companions.splice(i, 1);
          continue;
        }
      }
      c.frenzyTimer = Math.max(0, c.frenzyTimer - dt);
      c.attackTimer = Math.max(0, c.attackTimer - dt);
      const target = this.findNearestEnemy(c.x, c.y, room);

      if (c.kind === 'wolf') {
        const goalX = target ? target.x : p.x - 42;
        const goalY = target ? target.y : p.y + 14;
        const dx = goalX - c.x;
        const dy = goalY - c.y;
        const dist = Math.hypot(dx, dy) || 1;
        const spd = (c.frenzyTimer > 0 ? 270 : 200) * (target ? 1 : 0.9);
        if (dist > (target ? 20 : 32)) {
          c.x += (dx / dist) * spd * dt;
          c.y += (dy / dist) * spd * dt;
        }
        if (target && dist < target.radius + 22 && c.attackTimer <= 0) {
          const isTempSummon = c.life > 0;
          c.attackTimer = c.frenzyTimer > 0 ? 0.62 : 0.85;
          const mult = isTempSummon ? 0.52 : c.frenzyTimer > 0 ? 0.85 : 0.65;
          const biteDmg = this.effectiveDamage() * mult * p.petDamageMult;
          this.damageEnemy(target, biteDmg, (dx / dist) * 60, (dy / dist) * 60, false, true);
          this.spawnParticles(target.x, target.y, '#AAD372', 5, 80);
          if (target.hp <= 0) {
            const idx = room.enemies.indexOf(target);
            if (idx >= 0) {
              this.handleEnemyKilled(target, room);
              room.enemies.splice(idx, 1);
            }
          }
        }
      } else if (c.kind === 'fel_imp') {
        const desiredX = p.x + Math.cos(p.orbitalAngle * 0.7) * 44;
        const desiredY = p.y + Math.sin(p.orbitalAngle * 0.7) * 34 - 12;
        c.x += (desiredX - c.x) * Math.min(1, dt * 6);
        c.y += (desiredY - c.y) * Math.min(1, dt * 6);
        if (target && c.attackTimer <= 0) {
          c.attackTimer = c.frenzyTimer > 0 ? 0.62 : 0.95;
          const ang = Math.atan2(target.y - c.y, target.x - c.x);
          this.projectiles.push({
            x: c.x, y: c.y, vx: Math.cos(ang) * 410, vy: Math.sin(ang) * 410, originX: c.x, originY: c.y,
            radius: 5.2, damage: this.effectiveDamage() * (c.frenzyTimer > 0 ? 0.54 : 0.42) * p.petDamageMult, fromPlayer: true, style: 'shadowbolt',
            color: '#4ade80', traveled: 0, maxRange: 260, age: 0, pierce: false, homing: false, bouncesLeft: 0,
            chainLightning: false, burn: false, chill: false, crit: false, spin: ang, hitIds: new Set(),
          });
        }
      } else if (c.kind === 'totem') {
        if (c.life < 0) {
          c.x += (p.x - c.x) * Math.min(1, dt * 3.5);
          c.y += (p.y + 34 - c.y) * Math.min(1, dt * 3.5);
        }
        if (target && c.attackTimer <= 0) {
          c.attackTimer = c.frenzyTimer > 0 ? 0.65 : 0.85;
          const dmg = this.effectiveDamage() * 0.65 * p.petDamageMult;
          this.damageEnemy(target, dmg, 0, 0, false, true);
          this.arcs.push({ x1: c.x, y1: c.y - 12, x2: target.x, y2: target.y, life: 0.16, color: '#38bdf8' });
          if (target.hp <= 0) {
            const idx = room.enemies.indexOf(target);
            if (idx >= 0) {
              this.handleEnemyKilled(target, room);
              room.enemies.splice(idx, 1);
            }
          }
        }
      } else if (c.kind === 'target_dummy') {
        // Engineering Target Dummy pulses golden taunt sparks to distract nearby enemies!
        if (Math.random() < dt * 8) {
          this.spawnParticles(c.x, c.y, '#f59e0b', 1, 55);
        }
      } else if (c.kind === 'kage_clone' || c.kind === 'ally_npc') {
        if (c.kind === 'ally_npc') {
          const desiredX = p.x + 38;
          const desiredY = p.y - 16;
          c.x += (desiredX - c.x) * Math.min(1, dt * 4.5);
          c.y += (desiredY - c.y) * Math.min(1, dt * 4.5);
        }
        if (target && c.attackTimer <= 0) {
          const isVoidTwin = c.label === 'Void Clone';
          c.attackTimer = c.kind === 'ally_npc' ? 0.62 : isVoidTwin ? 0.65 : 0.52;
          const ang = Math.atan2(target.y - c.y, target.x - c.x);
          this.projectiles.push({
            x: c.x, y: c.y, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, originX: c.x, originY: c.y,
            radius: 5.8,
            damage:
              c.kind === 'ally_npc'
                ? this.effectiveDamage() * 0.55
                : this.effectiveDamage() * (isVoidTwin ? 0.34 : 0.42) * p.petDamageMult,
            fromPlayer: true,
            style: c.kind === 'ally_npc' ? 'hammer' : 'eclipse_blade',
            color: c.kind === 'ally_npc' ? '#fde047' : '#fb7185',
            traveled: 0, maxRange: 275, age: 0, pierce: true, homing: c.kind === 'kage_clone', bouncesLeft: 0,
            chainLightning: false, burn: false, chill: false, crit: false, spin: ang, hitIds: new Set(),
          });
        }
      }
    }
  }

  private updateIsaacFamiliarsAndOrbitals(dt: number, room: FloorRoom): void {
    const p = this.player;
    const famMult = (p.bffs ? 1.85 : 1) * p.petDamageMult;

    // 1. Update Controllable Ludovico Orb!
    if (p.ludovico) {
      if (!this.ludovicoOrb) this.ludovicoOrb = { x: p.x + 64, y: p.y, vx: 0, vy: 0, tickCd: 0 };
      const orb = this.ludovicoOrb;
      let ax = 0;
      let ay = 0;
      if (this.keys.has('ArrowUp')) ay -= 1;
      if (this.keys.has('ArrowDown')) ay += 1;
      if (this.keys.has('ArrowLeft')) ax -= 1;
      if (this.keys.has('ArrowRight')) ax += 1;
      if (ax !== 0 || ay !== 0) {
        const l = Math.hypot(ax, ay) || 1;
        orb.vx = (ax / l) * 320;
        orb.vy = (ay / l) * 320;
      } else if (this.mouseDown) {
        const dx = this.mouseX - orb.x;
        const dy = this.mouseY - orb.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          orb.vx = (dx / d) * Math.min(340, d * 5);
          orb.vy = (dy / d) * Math.min(340, d * 5);
        } else {
          orb.vx *= 0.8;
          orb.vy *= 0.8;
        }
      } else {
        orb.vx *= Math.pow(0.05, dt);
        orb.vy *= Math.pow(0.05, dt);
      }
      orb.x = Math.max(FLOOR_LEFT + 18, Math.min(FLOOR_RIGHT - 18, orb.x + orb.vx * dt));
      orb.y = Math.max(FLOOR_TOP + 18, Math.min(FLOOR_BOTTOM - 18, orb.y + orb.vy * dt));
      orb.tickCd = Math.max(0, orb.tickCd - dt);
      if (orb.tickCd <= 0) {
        orb.tickCd = 0.16;
        const orbRad = p.felBeam ? 44 : 22 * p.projectileScale;
        const orbDmg = this.effectiveDamage() * (p.felBeam ? 0.95 : 0.72);
        for (let i = room.enemies.length - 1; i >= 0; i--) {
          const e = room.enemies[i];
          if (Math.hypot(e.x - orb.x, e.y - orb.y) < orbRad + e.radius) {
            this.damageEnemy(e, orbDmg, 0, 0, true, true);
            if (e.hp <= 0) {
              this.handleEnemyKilled(e, room);
              room.enemies.splice(i, 1);
            }
          }
        }
      }
    }

    // 2. Update Autonomous Isaac Orbitals!
    for (const orb of this.orbitals) {
      orb.angle += dt * orb.speed;
      const ox = p.x + Math.cos(orb.angle) * orb.radius;
      const oy = p.y + Math.sin(orb.angle) * orb.radius;
      if (orb.blocksBullets) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          const pr = this.projectiles[i];
          if (!pr.fromPlayer && Math.hypot(pr.x - ox, pr.y - oy) < 17) {
            this.spawnParticles(ox, oy, orb.color, 5, 80);
            this.projectiles.splice(i, 1);
          }
        }
      }
      for (let i = room.enemies.length - 1; i >= 0; i--) {
        const e = room.enemies[i];
        if (!e.isDummy && Math.hypot(e.x - ox, e.y - oy) < e.radius + 14) {
          e.hp -= orb.dmg * famMult * dt;
          e.hitFlash = 0.05;
          if (e.hp <= 0) {
            this.handleEnemyKilled(e, room);
            room.enemies.splice(i, 1);
          }
        }
      }
    }

    // 3. Update Autonomous Isaac Familiars!
    let prevX = p.x;
    let prevY = p.y;
    for (const f of this.familiars) {
      f.cd = Math.max(0, f.cd - dt);
      const target = this.findNearestEnemy(f.x, f.y, room);

      if (f.kind === 'stomp_leg') {
        f.x += (prevX - 24 - f.x) * Math.min(1, dt * 4);
        f.y += (prevY - 24 - f.y) * Math.min(1, dt * 4);
        if (target && f.cd <= 0) {
          f.cd = 3.2;
          this.zones.push({ x: target.x, y: target.y, radius: 66, timer: 0.45, maxTimer: 0.45, kind: 'mortar', color: '#facc15', damagesEnemies: true, customDmg: this.effectiveDamage() * 2.2 });
        }
      } else if (f.kind === 'chaser_leech' || f.kind === 'chaser_haunt' || f.kind === 'chaser_gemini' || f.kind === 'chaser_spider' || f.kind === 'turret_smart_fly') {
        const gx = target ? target.x : prevX - 28;
        const gy = target ? target.y : prevY + 14;
        const dx = gx - f.x;
        const dy = gy - f.y;
        const d = Math.hypot(dx, dy) || 1;
        const spd = f.kind === 'chaser_leech' ? 210 : 175;
        if (d > 14) {
          f.x += (dx / d) * spd * dt;
          f.y += (dy / d) * spd * dt;
        }
        if (target && d < target.radius + 16 && f.cd <= 0) {
          f.cd = 0.48;
          const dmg = (f.kind === 'chaser_gemini' ? 3.4 : 2.6) * famMult;
          this.damageEnemy(target, dmg, 0, 0, false, true);
          if (f.kind === 'chaser_spider') target.chillTimer = Math.max(target.chillTimer, 2.0);
          if (target.hp <= 0) {
            if (f.kind === 'chaser_leech' && p.hp < p.maxHp) {
              p.hp = Math.min(p.maxHp, p.hp + 1);
              this.addText(p.x, p.y - 26, 'LEECH +½♥!', '#ef4444');
            }
            const idx = room.enemies.indexOf(target);
            if (idx >= 0) {
              this.handleEnemyKilled(target, room);
              room.enemies.splice(idx, 1);
            }
          }
        }
      } else if (f.kind === 'chaser_peeper' || f.kind === 'decoy_bag') {
        if (f.vx === 0 && f.vy === 0) {
          f.vx = 115;
          f.vy = 88;
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.x < FLOOR_LEFT + 18 || f.x > FLOOR_RIGHT - 18) f.vx = -f.vx;
        if (f.y < FLOOR_TOP + 18 || f.y > FLOOR_BOTTOM - 18) f.vy = -f.vy;
        if (f.kind === 'chaser_peeper' && target && Math.hypot(target.x - f.x, target.y - f.y) < target.radius + 16 && f.cd <= 0) {
          f.cd = 0.4;
          this.damageEnemy(target, 3.0 * famMult, 0, 0, false, true);
          if (target.hp <= 0) {
            const idx = room.enemies.indexOf(target);
            if (idx >= 0) {
              this.handleEnemyKilled(target, room);
              room.enemies.splice(idx, 1);
            }
          }
        }
      } else if (f.kind === 'bum_dark' || f.kind === 'bum_coin') {
        const wanted = f.kind === 'bum_dark' ? 'heart' : 'gold';
        const food = room.pickups.find((pk) => pk.kind === wanted);
        const gx = food ? food.x : prevX + 24;
        const gy = food ? food.y : prevY + 18;
        const dx = gx - f.x;
        const dy = gy - f.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > 14) {
          f.x += (dx / d) * 145 * dt;
          f.y += (dy / d) * 145 * dt;
        } else if (food) {
          const fi = room.pickups.indexOf(food);
          if (fi >= 0) room.pickups.splice(fi, 1);
          f.bumCount += 1;
          sfx.pickup();
          if (f.bumCount >= 2) {
            f.bumCount = 0;
            const prize = f.kind === 'bum_dark' ? 'soul_heart' : gameRng.pick(['heart', 'bomb', 'soul_heart'] as const);
            room.pickups.push({ id: nextGenId(), x: f.x, y: f.y, kind: prize, value: 1, bobPhase: 0 });
            this.addText(f.x, f.y - 22, f.kind === 'bum_dark' ? 'VOID-BUM: +SHIELD!' : 'COIN-BUM GIFT!', f.color);
          }
        }
      } else {
        // Conga-line followers (Shooters, Dry Baby, Creep Trail, Drop Familiars, Demon Baby)
        const dx = prevX - f.x;
        const dy = prevY - f.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > 28) {
          f.x += (dx / dist) * Math.min(260, (dist - 24) * 7) * dt;
          f.y += (dy / dist) * Math.min(260, (dist - 24) * 7) * dt;
        }
        prevX = f.x;
        prevY = f.y;

        if (f.kind === 'shooter_demon' && target && Math.hypot(target.x - f.x, target.y - f.y) < 250 && f.cd <= 0) {
          f.cd = 0.55;
          const ang = Math.atan2(target.y - f.y, target.x - f.x);
          this.projectiles.push({
            x: f.x, y: f.y, vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430, originX: f.x, originY: f.y,
            radius: 5.5, damage: 2.3 * famMult, fromPlayer: true, style: 'shadowbolt', color: '#ef4444',
            traveled: 0, maxRange: 270, age: 0, pierce: false, homing: false, bouncesLeft: 0,
            chainLightning: false, burn: false, chill: false, crit: false, spin: ang, hitIds: new Set(),
          });
        } else if (f.kind === 'creep_trail' && !room.cleared && f.cd <= 0) {
          f.cd = 0.65;
          const tooClose = this.tempPuddles.some(
            (tp) => tp.friendlyPoison && Math.hypot(tp.x - f.x, tp.y - (f.y + 6)) < 20
          );
          if (!tooClose) {
            if (this.tempPuddles.length >= 10) this.tempPuddles.shift();
            this.tempPuddles.push({ x: f.x, y: f.y + 6, radius: 16, life: 1.8, maxLife: 1.8, color: '#65a30d', friendlyPoison: true });
          }
        } else if (f.kind === 'blocker_dry') {
          for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const pr = this.projectiles[i];
            if (!pr.fromPlayer && Math.hypot(pr.x - f.x, pr.y - f.y) < 16) {
              this.projectiles.splice(i, 1);
              this.spawnParticles(f.x, f.y, '#a855f7', 12, 130);
              if (Math.random() < 0.25) {
                for (let j = room.enemies.length - 1; j >= 0; j--) {
                  const e = room.enemies[j];
                  if (!e.isDummy) {
                    this.damageEnemy(e, this.effectiveDamage() * 2.5, 0, 0, false, true);
                    if (e.hp <= 0) { this.handleEnemyKilled(e, room); room.enemies.splice(j, 1); }
                  }
                }
                this.addText(f.x, f.y - 24, 'LICH-WARD NUKE!', '#c084fc');
              }
            }
          }
        }
      }
    }
  }

  private updateEnemies(dt: number, room: FloorRoom): void {
    const p = this.player;
    const mobSpeedScale = 1 + this.floorIndex * 0.024;
    const bossSpeedScale = 1 + this.floorIndex * 0.036;

    for (let i = room.enemies.length - 1; i >= 0; i--) {
      const e = room.enemies[i];
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.chillTimer = Math.max(0, e.chillTimer - dt);
      e.sheepTimer = Math.max(0, e.sheepTimer - dt);
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      e.ghostPhaseTimer = Math.max(0, e.ghostPhaseTimer - dt);
      e.burrowTimer = Math.max(0, e.burrowTimer - dt);
      e.stoneTimer = Math.max(0, e.stoneTimer - dt);
      e.spinTimer = Math.max(0, e.spinTimer - dt);
      e.laserFlashTimer = Math.max(0, e.laserFlashTimer - dt);
      if (e.bossInvulnTimer && e.bossInvulnTimer > 0) e.bossInvulnTimer = Math.max(0, e.bossInvulnTimer - dt);
      if (e.bossExposedTimer && e.bossExposedTimer > 0) e.bossExposedTimer = Math.max(0, e.bossExposedTimer - dt);
      if (e.sunderTimer && e.sunderTimer > 0) e.sunderTimer = Math.max(0, e.sunderTimer - dt);
      if (e.bossRecentDmg && e.bossRecentDmg > 0) {
        e.bossRecentDmg *= Math.exp(-dt * 1.15);
        if (e.bossRecentDmg < 0.5) e.bossRecentDmg = 0;
      }
      if (e.bossStateTimer && e.bossStateTimer > 0) {
        e.bossStateTimer = Math.max(0, e.bossStateTimer - dt);
        if (e.bossStateTimer <= 0 && e.bossState && e.bossState !== 'normal' && e.bossState !== 'flight') {
          e.bossState = 'normal';
        }
      }
      e.healTargetId = null;

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        if ((e.bossInvulnTimer ?? 0) <= 0 && (e.bossLeapTimer ?? 0) <= 0) {
          const burnDps = 1.6 + this.effectiveDamage() * 0.6 + this.floorIndex * 1.2;
          e.hp -= burnDps * dt;
        }
        if (Math.random() < dt * 7) this.spawnParticles(e.x, e.y, '#f97316', 1, 45);
      }

      if (e.isDummy) {
        e.vx = 0;
        e.vy = 0;
        if (e.isParryTurret) {
          e.abilityTimer -= dt;
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 2.15;
            const dx = p.x - e.x;
            const dy = p.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            this.spawnEnemyBolt(e.x, e.y, (dx / d) * 205, (dy / d) * 205, '#38bdf8', 'enemy_bolt');
          }
        }
        continue;
      }

      if (e.stunTimer > 0) {
        e.vx *= 0.82;
        e.vy *= 0.82;
      } else if (e.sheepTimer > 0) {
        // Harmless wandering Polymorphed Sheep!
        const wanderAng = Math.sin(this.roomClock * 2.5 + e.id) * Math.PI;
        e.vx = Math.cos(wanderAng) * 55;
        e.vy = Math.sin(wanderAng) * 55;
      } else {
        const speedMult =
        (e.chillTimer > 0 ? 0.56 : 1) *
        (p.stopWatch || p.roomWatchMode === 'slow' ? 0.75 : p.roomWatchMode === 'fast' ? 1.18 : 1) *
        (e.isBoss ? bossSpeedScale : mobSpeedScale);
        const dummyTaunt = this.companions.find((c) => c.kind === 'target_dummy');
        const targetX = dummyTaunt && (!e.isBoss || Math.hypot(dummyTaunt.x - e.x, dummyTaunt.y - e.y) < 260) ? dummyTaunt.x : p.x;
        const targetY = dummyTaunt && (!e.isBoss || Math.hypot(dummyTaunt.x - e.x, dummyTaunt.y - e.y) < 260) ? dummyTaunt.y : p.y;
        const dx = targetX - e.x;
        const dy = targetY - e.y;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = dx / dist;
        const ny = dy / dist;

        const turnRate = e.behavior === 'shielded' ? 3.2 : 6.6;
        e.facingX += (nx - e.facingX) * Math.min(1, dt * turnRate);
        e.facingY += (ny - e.facingY) * Math.min(1, dt * turnRate);
        const flen = Math.hypot(e.facingX, e.facingY) || 1;
        e.facingX /= flen;
        e.facingY /= flen;

        const eliteCadence = Math.max(0.9, 1.18 - this.floorIndex * 0.025) * (e.isElite ? 0.88 : 1);
        if (e.isBoss) {
          this.updateBossAI(e, room, dt, nx, ny, speedMult);
        } else {
          this.updateEnemyAbilityAI(e, room, dt, dist, nx, ny, speedMult, eliteCadence);
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      const bossAirborne =
        (e.bossLeapTimer ?? 0) > 0 ||
        e.bossState === 'swoop' ||
        e.bossState === 'flight' ||
        e.bossState === 'smoke';
      const airborne =
        e.flying ||
        bossAirborne ||
        e.ghostPhaseTimer > 0 ||
        e.burrowTimer > 0 ||
        (e.behavior === 'leaper' && e.lungeTimer > 0);
      if (!airborne) {
        this.resolveEntityRects(e, room.solids);
        this.resolveEntityRects(e, room.pits.filter((pt) => !pt.bridged));
      }
      if (room.cutoutRect) {
        this.resolveEntityRects(e, [room.cutoutRect]);
      }
      e.x = Math.max(room.floorLeft + e.radius, Math.min(room.floorRight - e.radius, e.x));
      e.y = Math.max(room.floorTop + e.radius, Math.min(room.floorBottom - e.radius, e.y));

      if (
        e.sheepTimer <= 0 &&
        e.stunTimer <= 0 &&
        e.ghostPhaseTimer <= 0 &&
        e.burrowTimer <= 0 &&
        e.stoneTimer <= 0 &&
        (e.bossInvulnTimer ?? 0) <= 0 &&
        (e.bossLeapTimer ?? 0) <= 0 &&
        e.bossState !== 'flight' &&
        Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius - 2
      ) {
        const contactDmg = (e.isBoss && this.floorIndex >= 5) || (e.isElite && this.floorIndex >= 6) ? 2 : 1;
        this.hurtPlayer(contactDmg);
      }

      if (e.hp <= 0) {
        this.handleEnemyKilled(e, room);
        room.enemies.splice(i, 1);
      }
    }
  }

  private updateEnemyAbilityAI(
    e: RoomEnemy,
    room: FloorRoom,
    dt: number,
    dist: number,
    nx: number,
    ny: number,
    speedMult: number,
    cadence: number
  ): void {
    const p = this.player;
    e.abilityTimer -= dt;
    e.secondaryTimer -= dt;

    switch (e.behavior) {
      case 'leaper': {
        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          e.vx *= 0.85;
          e.vy *= 0.85;
          if (e.telegraphTimer <= 0) {
            const lx = e.telegraphX - e.x;
            const ly = e.telegraphY - e.y;
            const ld = Math.hypot(lx, ly) || 1;
            e.lungeTimer = 0.34;
            e.lungeVx = (lx / ld) * Math.min(345, Math.max(225, ld / 0.38));
            e.lungeVy = (ly / ld) * Math.min(345, Math.max(225, ld / 0.38));
          }
        } else if (e.lungeTimer > 0) {
          e.lungeTimer -= dt;
          e.vx = e.lungeVx;
          e.vy = e.lungeVy;
          if (e.lungeTimer <= 0 && e.isElite) {
            for (let k = 0; k < 3; k++) {
              const ang = (Math.PI * 2 * k) / 3 + Math.atan2(ny, nx);
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 215, Math.sin(ang) * 215, e.boltColor, 'enemy_bolt');
            }
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.abilityTimer <= 0 && dist < 310) {
            e.abilityTimer = 2.55 * cadence;
            e.telegraphTimer = 0.4;
            e.telegraphX = p.x + p.vx * 0.14;
            e.telegraphY = p.y + p.vy * 0.14;
          }
        }
        break;
      }
      case 'bomber': {
        const pull = dist < 170 ? -0.65 : dist > 260 ? 0.85 : 0.15;
        const strafe = Math.sin(this.roomClock * 2.8 + e.id) * 0.72;
        e.vx += ((nx * pull - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
        e.vy += ((ny * pull + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.55 * cadence;
          const count = e.isElite ? 2 : 1;
          for (let b = 0; b < count; b++) {
            this.zones.push({
              x: Math.max(FLOOR_LEFT + 35, Math.min(FLOOR_RIGHT - 35, p.x + p.vx * (0.28 + b * 0.28) + (b > 0 ? (Math.random() - 0.5) * 90 : 0))),
              y: Math.max(FLOOR_TOP + 35, Math.min(FLOOR_BOTTOM - 35, p.y + p.vy * (0.28 + b * 0.28) + (b > 0 ? (Math.random() - 0.5) * 90 : 0))),
              radius: 56,
              timer: 0.9,
              maxTimer: 0.9,
              kind: 'bomb',
              color: e.boltColor,
            });
          }
        }
        break;
      }
      case 'shielded': {
        e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
        e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
        if (e.abilityTimer <= 0 && dist < 290) {
          e.abilityTimer = 2.4 * cadence;
          const base = Math.atan2(e.facingY, e.facingX);
          const spreads = e.isElite ? [-0.15, 0.15] : [0];
          for (const spread of spreads) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + spread) * 250, Math.sin(base + spread) * 250, e.boltColor, 'enemy_bolt');
          }
        }
        break;
      }
      case 'healer': {
        const pull = dist < 220 ? -0.85 : 0.25;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        let wounded: RoomEnemy | null = null;
        let lowestRatio = 0.96;
        for (const ally of room.enemies) {
          if (ally.id === e.id) continue;
          const r = ally.hp / ally.maxHp;
          if (r < lowestRatio) {
            lowestRatio = r;
            wounded = ally;
          }
        }
        if (wounded) {
          e.healTargetId = wounded.id;
          wounded.hp = Math.min(wounded.maxHp, wounded.hp + (12 + this.floorIndex * 4.5) * dt);
        }
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.5 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of e.isElite ? [-0.14, 0.14] : [0]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 245, Math.sin(base + sp) * 245, e.boltColor, 'enemy_bolt');
          }
        }
        break;
      }
      case 'summoner': {
        const pull = dist < 200 ? -0.75 : dist > 300 ? 0.55 : 0;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 3.6 * cadence;
          if (room.enemies.length < 9) {
            const spot = this.pickFarSafeSpot(room, p.x, p.y, 175, 12, false);
            const minion = createEnemyFromTemplate(
              { name: 'Minion', sprite: 'skeleton', behavior: 'minion', hp: 26 + this.floorIndex * 18, speed: 108 + this.floorIndex * 3, boltColor: e.boltColor },
              spot.x,
              spot.y,
              false
            );
            minion.radius = 12;
            room.enemies.push(minion);
            this.spawnParticles(spot.x, spot.y, e.boltColor, 12, 110);
            this.addText(e.x, e.y - 24, 'SUMMON!', e.boltColor);
          } else {
            const base = Math.atan2(ny, nx);
            for (const sp of e.isElite ? [-0.15, 0.15] : [0]) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 245, Math.sin(base + sp) * 245, e.boltColor, 'enemy_bolt');
            }
          }
        }
        break;
      }
      case 'boomerang': {
        const pull = dist < 175 ? -0.6 : dist > 270 ? 0.75 : 0;
        const strafe = Math.cos(this.roomClock * 2.5 + e.id) * 0.7;
        e.vx += ((nx * pull - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
        e.vy += ((ny * pull + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.55 * cadence;
          const base = Math.atan2(ny, nx);
          for (const spread of e.isElite ? [-0.18, 0.18] : [0]) {
            this.projectiles.push({
              x: e.x, y: e.y, vx: Math.cos(base + spread) * 320, vy: Math.sin(base + spread) * 320,
              originX: e.x, originY: e.y, radius: 8, damage: 1, fromPlayer: false, style: 'boomerang_axe',
              color: e.boltColor, traveled: 0, maxRange: 560, age: 0, boomerang: true, pierce: false,
              homing: false, bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
            });
          }
        }
        break;
      }
      case 'poison_strafer': {
        const strafe = Math.sin(this.roomClock * 2.7 + e.id) * 0.9;
        const pull = dist > 220 ? 0.75 : -0.3;
        e.vx += ((nx * pull - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += ((ny * pull + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.secondaryTimer <= 0) {
          e.secondaryTimer = 1.65;
          this.tempPuddles.push({ x: e.x, y: e.y, radius: 32, life: 4.2, maxLife: 4.2, color: e.boltColor });
        }
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.45 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of e.isElite ? [-0.16, 0.16] : [0]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 245, Math.sin(base + sp) * 245, e.boltColor, 'enemy_bolt');
          }
        }
        break;
      }
      case 'ghost_phase': {
        if (e.ghostPhaseTimer > 0) {
          const flankX = p.x - p.facingX * 76;
          const flankY = p.y - p.facingY * 76;
          const fdx = flankX - e.x;
          const fdy = flankY - e.y;
          const fd = Math.hypot(fdx, fdy) || 1;
          e.vx = (fdx / fd) * e.speed * 1.38;
          e.vy = (fdy / fd) * e.speed * 1.38;
          if (e.ghostPhaseTimer <= dt + 0.02) {
            this.addText(e.x, e.y - 26, 'SONIC WAIL!', '#38bdf8');
            const bolts = e.isElite ? 6 : 4;
            for (let k = 0; k < bolts; k++) {
              const ang = (Math.PI * 2 * k) / bolts;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 220, Math.sin(ang) * 220, '#38bdf8', 'enemy_bolt');
            }
          }
        } else {
          const strafe = Math.sin(this.roomClock * 2.4 + e.id) * 0.75;
          e.vx += ((nx * 0.6 - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += ((ny * 0.6 + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 3.6 * cadence;
            e.ghostPhaseTimer = 1.25;
            this.spawnParticles(e.x, e.y, '#38bdf8', 10, 100);
          }
        }
        break;
      }
      case 'swoop_echo': {
        const sw = Math.sin(this.roomClock * 4.2 + e.id);
        e.vx += ((nx * 0.72 - ny * sw * 0.92) * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
        e.vy += ((ny * 0.72 + nx * sw * 0.92) * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.45 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of e.isElite ? [-0.16, 0.16] : [0]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 250, Math.sin(base + sp) * 250, e.boltColor, 'enemy_bolt');
          }
        }
        break;
      }
      case 'sniper_laser': {
        if (e.laserWarnTimer > 0) {
          e.laserWarnTimer -= dt;
          e.vx *= 0.8;
          e.vy *= 0.8;
          if (e.laserWarnTimer > 0.24) {
            e.laserAngle = Math.atan2(p.y - e.y, p.x - e.x);
          }
          if (e.laserWarnTimer <= 0) {
            sfx.shoot('arrow');
            this.addText(e.x, e.y - 24, 'BANG!', '#f87171');
            if (e.isElite) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(e.laserAngle + 0.08) * 440, Math.sin(e.laserAngle + 0.08) * 440, '#ef4444', 'boss_bolt');
              this.spawnEnemyBolt(e.x, e.y, Math.cos(e.laserAngle - 0.08) * 440, Math.sin(e.laserAngle - 0.08) * 440, '#ef4444', 'boss_bolt');
            } else {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(e.laserAngle) * 450, Math.sin(e.laserAngle) * 450, '#ef4444', 'boss_bolt');
            }
          }
        } else {
          const pull = dist < 210 ? -0.75 : dist > 320 ? 0.65 : 0;
          e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 2.75 * cadence;
            e.laserWarnTimer = 0.72;
            e.laserAngle = Math.atan2(ny, nx);
          }
        }
        break;
      }
      case 'saw_whirlwind': {
        if (e.spinTimer > 0) {
          e.vx += (nx * e.speed * 1.42 * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * 1.42 * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.secondaryTimer <= 0) {
            e.secondaryTimer = 0.72;
            const ang = Math.atan2(ny, nx) + (Math.random() - 0.5) * 0.25;
            this.projectiles.push({
              x: e.x, y: e.y, vx: Math.cos(ang) * 280, vy: Math.sin(ang) * 280,
              originX: e.x, originY: e.y, radius: 9, damage: 1, fromPlayer: false, style: 'sawblade',
              color: '#e2e8f0', traveled: 0, maxRange: 520, age: 0, pierce: false, homing: false,
              bouncesLeft: 1, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
            });
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 3.4 * cadence;
            e.spinTimer = 1.5;
            e.secondaryTimer = 0.25;
            this.addText(e.x, e.y - 26, 'SAWBLADE SPIN!', '#facc15');
          }
        }
        break;
      }
      case 'pack_dash': {
        if (e.lungeTimer > 0) {
          e.lungeTimer -= dt;
          e.vx = e.lungeVx;
          e.vy = e.lungeVy;
          if (e.lungeTimer <= 0 && e.dashBurstLeft > 0) {
            e.dashBurstLeft -= 1;
            const side = e.dashBurstLeft % 2 === 0 ? 0.28 : -0.28;
            const ang = Math.atan2(ny, nx) + side;
            e.lungeTimer = 0.24;
            e.lungeVx = Math.cos(ang) * 290;
            e.lungeVy = Math.sin(ang) * 290;
          }
        } else {
          const strafe = Math.sin(this.roomClock * 3.4 + e.id) * 0.8;
          e.vx += ((nx * 0.75 - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 6);
          e.vy += ((ny * 0.75 + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 6);
          if (e.abilityTimer <= 0 && dist < 310) {
            e.abilityTimer = 2.65 * cadence;
            e.dashBurstLeft = 2;
            e.lungeTimer = 0.25;
            e.lungeVx = nx * 290;
            e.lungeVy = ny * 290;
            this.addText(e.x, e.y - 24, 'RUSH!', '#f87171');
          }
        }
        break;
      }
      case 'burrow_ambush': {
        if (e.burrowTimer > 0) {
          e.vx = nx * e.speed * 1.4;
          e.vy = ny * e.speed * 1.4;
          if (Math.random() < dt * 12) this.spawnParticles(e.x, e.y, '#d97706', 1, 50);
          if (e.burrowTimer <= dt + 0.02 || dist < 66) {
            e.burrowTimer = 0;
            this.addText(e.x, e.y - 26, 'BURST!', '#fbbf24');
            this.spawnParticles(e.x, e.y, '#fbbf24', 16, 150);
            const shards = e.isElite ? 6 : 4;
            for (let k = 0; k < shards; k++) {
              const ang = (Math.PI * 2 * k) / shards;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 235, Math.sin(ang) * 235, '#2dd4bf', 'enemy_bolt');
            }
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 3.5 * cadence;
            e.burrowTimer = 1.25;
            this.spawnParticles(e.x, e.y, '#b45309', 12, 110);
          }
        }
        break;
      }
      case 'totem_hexer': {
        const pull = dist < 200 ? -0.75 : dist > 300 ? 0.55 : 0;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 3.4 * cadence;
          const activeTotems = room.enemies.filter((a) => a.behavior === 'enemy_totem').length;
          if (activeTotems < 2 && room.enemies.length < 9) {
            const spot = this.pickFarSafeSpot(room, p.x, p.y, 145, 14, false);
            const totem = createEnemyFromTemplate(
              { name: 'Voodoo Totem', sprite: 'voodoo_totem', behavior: 'enemy_totem', hp: 36 + this.floorIndex * 10, speed: 0, boltColor: '#4ade80' },
              spot.x,
              spot.y,
              false
            );
            room.enemies.push(totem);
            this.spawnParticles(spot.x, spot.y, '#4ade80', 14, 110);
            this.addText(e.x, e.y - 26, 'VOODOO TOTEM!', '#4ade80');
          } else {
            const base = Math.atan2(ny, nx);
            for (const sp of e.isElite ? [-0.15, 0.15] : [0]) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 245, Math.sin(base + sp) * 245, '#4ade80', 'enemy_bolt');
            }
          }
        }
        break;
      }
      case 'enemy_totem': {
        e.vx = 0;
        e.vy = 0;
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 1.9;
          const base = Math.atan2(ny, nx);
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base) * 235, Math.sin(base) * 235, '#4ade80', 'enemy_bolt');
        }
        break;
      }
      case 'acid_spitter': {
        const pull = dist < 175 ? -0.65 : dist > 270 ? 0.65 : 0;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.6 * cadence;
          const base = Math.atan2(ny, nx);
          this.projectiles.push({
            x: e.x, y: e.y, vx: Math.cos(base) * 250, vy: Math.sin(base) * 250, originX: e.x, originY: e.y,
            radius: 10, damage: 1, fromPlayer: false, style: 'venom_glob', color: '#a3e635',
            traveled: 0, maxRange: 360, age: 0, splitAfter: 0.62, pierce: false, homing: false,
            bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
          });
        }
        break;
      }
      case 'orbital_laser': {
        if (e.laserWarnTimer > 0) {
          e.laserWarnTimer -= dt;
          e.vx *= 0.8;
          e.vy *= 0.8;
          if (e.laserWarnTimer <= 0) {
            e.laserFlashTimer = 0.28;
            sfx.skill();
            for (let k = 0; k < 4; k++) {
              const ang = e.laserAngle + (Math.PI / 2) * k;
              const rx = Math.cos(ang);
              const ry = Math.sin(ang);
              const px = p.x - e.x;
              const py = p.y - e.y;
              const proj = px * rx + py * ry;
              if (proj > 0 && proj < 460) {
                const perpDist = Math.abs(px * -ry + py * rx);
                if (perpDist < p.radius + 9) this.hurtPlayer(this.floorIndex >= 5 ? 2 : 1);
              }
            }
          }
        } else {
          const strafe = Math.cos(this.roomClock * 2.5 + e.id) * 0.85;
          e.vx += ((nx * 0.4 - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += ((ny * 0.4 + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 2.9 * cadence;
            e.laserWarnTimer = 0.78;
            e.laserAngle = Math.random() < 0.5 ? 0 : Math.PI / 4;
          }
        }
        break;
      }
      case 'meat_hook': {
        e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0 && dist < 350) {
          e.abilityTimer = 2.85 * cadence;
          this.addText(e.x, e.y - 28, 'MEAT HOOK!', '#fb923c');
          const base = Math.atan2(ny, nx);
          this.projectiles.push({
            x: e.x, y: e.y, vx: nx * 380, vy: ny * 380, originX: e.x, originY: e.y,
            radius: 9, damage: 1, fromPlayer: false, style: 'meat_hook_proj', color: '#cbd5e1',
            traveled: 0, maxRange: 340, age: 0, hookSourceId: e.id, pierce: false, homing: false,
            bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: base, hitIds: new Set(),
          });
        }
        break;
      }
      case 'stone_form': {
        if (e.stoneTimer > 0) {
          e.vx = 0;
          e.vy = 0;
          e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.1 * dt);
          if (e.stoneTimer <= dt + 0.02) {
            this.addText(e.x, e.y - 26, 'SHATTER!', '#fb923c');
            for (let k = 0; k < 5; k++) {
              const ang = (Math.PI * 2 * k) / 5;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 235, Math.sin(ang) * 235, '#fb923c', 'enemy_bolt');
            }
          }
        } else {
          const sw = Math.sin(this.roomClock * 3.0 + e.id) * 0.8;
          e.vx += ((nx * 0.7 - ny * sw) * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += ((ny * 0.7 + nx * sw) * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.secondaryTimer <= 0) {
            e.secondaryTimer = 2.25 * cadence;
            const base = Math.atan2(ny, nx);
            for (const sp of e.isElite ? [-0.16, 0.16] : [0]) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 255, Math.sin(base + sp) * 255, '#fb923c', 'enemy_bolt');
            }
          }
          if (e.abilityTimer <= 0 && e.hp < e.maxHp * 0.85) {
            e.abilityTimer = 4.8 * cadence;
            e.stoneTimer = 1.45;
            this.addText(e.x, e.y - 26, 'STONEFORM!', '#cbd5e1');
          }
        }
        break;
      }
      case 'flame_breath': {
        if (e.telegraphTimer > 0) {
          e.telegraphTimer -= dt;
          e.vx *= 0.82;
          e.vy *= 0.82;
          if (e.telegraphTimer <= 0) {
            this.addText(e.x, e.y - 26, 'FLAME BREATH!', '#f97316');
            const base = Math.atan2(ny, nx);
            const count = e.isElite ? 5 : 3;
            for (let k = 0; k < count; k++) {
              const sp = (k / (count - 1) - 0.5) * 0.65;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 265, Math.sin(base + sp) * 265, '#f97316', 'enemy_bolt');
            }
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.abilityTimer <= 0 && dist < 290) {
            e.abilityTimer = 2.75 * cadence;
            e.telegraphTimer = 0.44;
            e.telegraphX = p.x;
            e.telegraphY = p.y;
          }
        }
        break;
      }
      case 'web_trap': {
        const pull = dist < 185 ? -0.65 : dist > 280 ? 0.65 : 0;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.6 * cadence;
          this.projectiles.push({
            x: e.x, y: e.y, vx: nx * 285, vy: ny * 285, originX: e.x, originY: e.y,
            radius: 9, damage: 1, fromPlayer: false, style: 'web_glob', color: '#e2e8f0',
            traveled: 0, maxRange: 320, age: 0, dropsWeb: true, pierce: false, homing: false,
            bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
          });
        }
        if (e.secondaryTimer <= 0) {
          e.secondaryTimer = 2.2 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of e.isElite ? [-0.16, 0.16] : [0]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 270, Math.sin(base + sp) * 270, '#818cf8', 'enemy_bolt');
          }
        }
        break;
      }
      case 'lich_fissure': {
        const pull = dist < 190 ? -0.75 : 0.3;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 3.0 * cadence;
          this.spawnParticles(e.x, e.y, '#22d3ee', 12, 120);
          const safe = this.pickFarSafeSpot(room, p.x, p.y, 190, e.radius, true);
          e.x = safe.x;
          e.y = safe.y;
          for (let k = 0; k < 4; k++) {
            const ang = (Math.PI * 2 * k) / 4;
            this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 245, Math.sin(ang) * 245, '#22d3ee', 'enemy_bolt');
          }
          const zoneCount = e.isElite ? 2 : 1;
          for (let m = 0; m < zoneCount; m++) {
            this.zones.push({
              x: Math.max(FLOOR_LEFT + 40, Math.min(FLOOR_RIGHT - 40, p.x + m * p.vx * 0.32)),
              y: Math.max(FLOOR_TOP + 40, Math.min(FLOOR_BOTTOM - 40, p.y + m * p.vy * 0.32)),
              radius: 58,
              timer: 0.9,
              maxTimer: 0.9,
              kind: 'void_zone',
              color: '#a855f7',
            });
          }
        }
        break;
      }
      case 'plague_bomber': {
        e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.6 * cadence;
          this.tempPuddles.push({ x: e.x, y: e.y, radius: 38, life: 4.8, maxLife: 4.8, color: '#4ade80' });
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.24, 0.24]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 225, Math.sin(base + sp) * 225, '#4ade80', 'enemy_bolt');
          }
        }
        break;
      }
      case 'death_knight': {
        if (e.lungeTimer > 0) {
          e.lungeTimer -= dt;
          e.vx = e.lungeVx;
          e.vy = e.lungeVy;
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 2.75 * cadence;
            const bolts = e.isElite ? 5 : 4;
            for (let k = 0; k < bolts; k++) {
              const ang = (Math.PI * 2 * k) / bolts;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 235, Math.sin(ang) * 235, '#38bdf8', 'enemy_bolt');
            }
            e.lungeTimer = 0.34;
            e.lungeVx = nx * 275;
            e.lungeVy = ny * 275;
            this.arcs.push({ x1: e.x, y1: e.y, x2: p.x, y2: p.y, life: 0.2, color: '#38bdf8' });
          }
        }
        break;
      }
      case 'meteor_caster': {
        const pull = dist < 190 ? -0.75 : dist > 290 ? 0.55 : 0;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.4 * cadence;
          const count = e.isElite ? 2 : 1;
          for (let m = 0; m < count; m++) {
            this.zones.push({
              x: Math.max(FLOOR_LEFT + 35, Math.min(FLOOR_RIGHT - 35, p.x + p.vx * (0.2 + m * 0.22) + (m > 0 ? (Math.random() - 0.5) * 90 : 0))),
              y: Math.max(FLOOR_TOP + 35, Math.min(FLOOR_BOTTOM - 35, p.y + p.vy * (0.2 + m * 0.22) + (m > 0 ? (Math.random() - 0.5) * 90 : 0))),
              radius: 58,
              timer: 0.9,
              maxTimer: 0.9,
              kind: 'meteor',
              color: e.boltColor,
            });
          }
        }
        break;
      }
      case 'treasure_goblin': {
        // Defias Loot Runner: sprints away dropping gold sparkles & channels Hearthstone escape portal (10.5s)!
        const fleeX = -nx + Math.sin(this.roomClock * 3.1) * 0.65;
        const fleeY = -ny + Math.cos(this.roomClock * 2.7) * 0.65;
        const fl = Math.hypot(fleeX, fleeY) || 1;
        e.vx += ((fleeX / fl) * e.speed * 1.15 - e.vx) * Math.min(1, dt * 5);
        e.vy += ((fleeY / fl) * e.speed * 1.15 - e.vy) * Math.min(1, dt * 5);
        if (Math.random() < dt * 9) this.spawnParticles(e.x, e.y, e.secondaryTimer < -5.5 ? '#38bdf8' : '#facc15', 1, 55);
        if (e.secondaryTimer <= -8.0) {
          this.spawnParticles(e.x, e.y, '#38bdf8', 28, 185);
          this.addText(e.x, e.y - 26, 'LOOT RUNNER HEARTHED AWAY!', '#38bdf8');
          const idx = room.enemies.indexOf(e);
          if (idx >= 0) room.enemies.splice(idx, 1);
        }
        break;
      }
      case 'splitter':
      case 'minion': {
        e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 6);
        e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 6);
        if (e.behavior === 'splitter' && e.abilityTimer <= 0) {
          e.abilityTimer = 2.4 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of e.isElite ? [-0.18, 0.18] : [0]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 245, Math.sin(base + sp) * 245, e.boltColor, 'enemy_bolt');
          }
        }
        break;
      }
    }
  }

  private updateBossArenaSystems(dt: number, room: FloorRoom): void {
    const p = this.player;

    // 1. Update bespoke rotating / sweeping Boss Beams (Whitemane, Gandling, Ragnaros, Kel'Thuzad, Thermaplugg, C'Thun)
    for (let i = this.bossBeams.length - 1; i >= 0; i--) {
      const b = this.bossBeams[i];
      if (b.followBossId !== undefined) {
        const host = room.enemies.find((en) => en.id === b.followBossId);
        if (!host) {
          this.bossBeams.splice(i, 1);
          continue;
        }
        b.x = host.x;
        b.y = host.y;
      }
      if (b.warnTimer > 0) {
        b.warnTimer = Math.max(0, b.warnTimer - dt);
        if (b.warnTimer === 0) sfx.skill();
      } else {
        b.activeTimer -= dt;
        b.angle += b.angularVel * dt;
        for (let k = 0; k < b.count; k++) {
          const ang = b.angle + (Math.PI * 2 * k) / b.count;
          const rx = Math.cos(ang);
          const ry = Math.sin(ang);
          const px = p.x - b.x;
          const py = p.y - b.y;
          const proj = px * rx + py * ry;
          if (proj > 12 && proj < b.length) {
            const perp = Math.abs(px * -ry + py * rx);
            if (perp < p.radius + b.width * 0.48) {
              this.hurtPlayer(this.floorIndex >= 6 ? 2 : 1);
            }
          }
        }
        if (b.activeTimer <= 0) this.bossBeams.splice(i, 1);
      }
    }

    // 2. Update bespoke Boss Dynamic Hazards (Dust Devils, Lava Waves, Death Runes, Bone Ring Prisons, Gravity Vortex, Steam Vents)
    for (let i = this.bossHazards.length - 1; i >= 0; i--) {
      const h = this.bossHazards[i];
      h.timer -= dt;
      if (h.warnTimer && h.warnTimer > 0) h.warnTimer = Math.max(0, h.warnTimer - dt);

      if (h.kind === 'dust_devil') {
        h.x += (h.vx ?? 0) * dt;
        h.y += (h.vy ?? 0) * dt;
        if (h.x < FLOOR_LEFT + h.radius || h.x > FLOOR_RIGHT - h.radius) h.vx = -(h.vx ?? 0);
        if (h.y < FLOOR_TOP + h.radius || h.y > FLOOR_BOTTOM - h.radius) h.vy = -(h.vy ?? 0);
        h.x = Math.max(FLOOR_LEFT + h.radius, Math.min(FLOOR_RIGHT - h.radius, h.x));
        h.y = Math.max(FLOOR_TOP + h.radius, Math.min(FLOOR_BOTTOM - h.radius, h.y));
        if (Math.hypot(p.x - h.x, p.y - h.y) < p.radius + h.radius - 4) {
          this.hurtPlayer(1);
        }
      } else if (h.kind === 'lava_wave') {
        const prog = 1 - Math.max(0, h.timer / Math.max(0.01, h.maxTimer));
        h.radius = 28 + prog * ((h.maxRadius ?? 440) - 28);
        const dist = Math.hypot(p.x - h.x, p.y - h.y);
        if (Math.abs(dist - h.radius) < p.radius + 9 && p.dashTimer <= 0) {
          const angToP = Math.atan2(p.y - h.y, p.x - h.x);
          const gap = h.gapAngle ?? 0;
          const diff = Math.abs(Math.atan2(Math.sin(angToP - gap), Math.cos(angToP - gap)));
          if (diff > (h.gapWidth ?? 0.52)) {
            this.hurtPlayer(this.floorIndex >= 7 ? 2 : 1);
          }
        }
      } else if (h.kind === 'ring_prison') {
        const prog = 1 - Math.max(0, h.timer / Math.max(0.01, h.maxTimer));
        const curR = (h.maxRadius ?? 148) * (1 - prog * 0.84);
        h.radius = curR;
        if ((h.warnTimer ?? 0) <= 0) {
          const dist = Math.hypot(p.x - h.x, p.y - h.y);
          if (Math.abs(dist - curR) < p.radius + 7 && p.dashTimer <= 0) {
            const angToP = Math.atan2(p.y - h.y, p.x - h.x);
            const gap = h.gapAngle ?? 0;
            const diff = Math.abs(Math.atan2(Math.sin(angToP - gap), Math.cos(angToP - gap)));
            if (diff > (h.gapWidth ?? 0.62)) {
              this.hurtPlayer(1);
            }
          }
        }
      } else if (h.kind === 'death_rune') {
        // Rivendare's Unholy Pact Obelisk: step on it to cleanse & expose Baron!
        if (Math.hypot(p.x - h.x, p.y - h.y) < p.radius + h.radius) {
          sfx.parryClang();
          this.spawnParticles(h.x, h.y, '#38bdf8', 22, 160);
          this.addText(h.x, h.y - 24, 'RUNE CLEANSED! BARON EXPOSED!', '#67e8f9');
          const baron = room.enemies.find((en) => en.id === h.bossId);
          if (baron) {
            baron.bossExposedTimer = Math.max(baron.bossExposedTimer ?? 0, 3.2);
            baron.stunTimer = Math.max(baron.stunTimer, 0.8);
          }
          this.bossHazards.splice(i, 1);
          continue;
        }
        if (h.timer <= 0) {
          const baron = room.enemies.find((en) => en.id === h.bossId);
          if (baron) {
            baron.hp = Math.min(baron.maxHp, baron.hp + Math.round(baron.maxHp * 0.06));
            this.addText(baron.x, baron.y - 42, 'DEATH PACT +6% HP!', '#38bdf8');
          }
          for (let k = 0; k < 8; k++) {
            const ang = (Math.PI * 2 * k) / 8;
            this.spawnEnemyBolt(h.x, h.y, Math.cos(ang) * 235, Math.sin(ang) * 235, '#38bdf8', 'boss_bolt');
          }
          this.spawnParticles(h.x, h.y, '#38bdf8', 24, 180);
          this.bossHazards.splice(i, 1);
          continue;
        }
      } else if (h.kind === 'gravity_vortex') {
        const dx = h.x - p.x;
        const dy = h.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist > 30 && dist < h.radius && p.dashTimer <= 0) {
          const pull = 128 * (1 - dist / h.radius);
          p.x += (dx / dist) * pull * dt;
          p.y += (dy / dist) * pull * dt;
        }
      } else if (h.kind === 'steam_vent') {
        if ((h.warnTimer ?? 0) <= 0 && h.x2 !== undefined && h.y2 !== undefined) {
          const vx = h.x2 - h.x;
          const vy = h.y2 - h.y;
          const len = Math.hypot(vx, vy) || 1;
          const rx = vx / len;
          const ry = vy / len;
          const px = p.x - h.x;
          const py = p.y - h.y;
          const proj = px * rx + py * ry;
          if (proj > 0 && proj < len) {
            const perp = Math.abs(px * -ry + py * rx);
            if (perp < p.radius + h.radius * 0.5) {
              this.hurtPlayer(1);
            }
          }
        }
      }

      if (h.timer <= 0) {
        this.bossHazards.splice(i, 1);
      }
    }
  }

  private updateBossAI(e: RoomEnemy, room: FloorRoom, dt: number, nx: number, ny: number, speedMult: number): void {
    const p = this.player;
    const pattern = e.bossPatternOverride ?? this.floorDef.boss.pattern;
    const tyrMult = this.runConfig.affixes.includes('tyrannical') ? 0.82 : 1;
    const phaseSpd = e.bossPhase >= 3 ? 1.18 : e.bossPhase === 2 ? 1.1 : 1;
    const phaseCd = (e.bossPhase >= 3 ? 0.78 : e.bossPhase === 2 ? 0.88 : 1) * tyrMult;
    const hpPct = e.hp / e.maxHp;

    e.abilityTimer -= dt;
    e.secondaryTimer -= dt;

    // Handle Monstro / The Cage style airborne Leap Slam trajectory!
    if ((e.bossLeapTimer ?? 0) > 0) {
      e.bossLeapTimer = Math.max(0, (e.bossLeapTimer ?? 0) - dt);
      const dur = Math.max(0.1, e.bossLeapDuration ?? 0.95);
      const t = 1 - (e.bossLeapTimer ?? 0) / dur;
      e.x = (e.bossLeapStartX ?? e.x) + ((e.bossLeapTargetX ?? e.x) - (e.bossLeapStartX ?? e.x)) * t;
      e.y = (e.bossLeapStartY ?? e.y) + ((e.bossLeapTargetY ?? e.y) - (e.bossLeapStartY ?? e.y)) * t;
      e.vx = 0;
      e.vy = 0;
      if (e.bossLeapTimer <= 0) {
        // Touchdown seismic impact!
        sfx.bombBlast();
        this.spawnParticles(e.x, e.y, e.boltColor, 32, 220);
        const burst = pattern === 'theradras_quake' ? 10 : 8;
        const off = Math.random() * 0.5;
        for (let k = 0; k < burst; k++) {
          const ang = off + (Math.PI * 2 * k) / burst;
          const spd = 215 + (k % 2) * 55;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * spd, Math.sin(ang) * spd, e.boltColor, 'boss_bolt');
        }
        if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + p.radius + 26) {
          this.hurtPlayer(this.floorIndex >= 5 ? 2 : 1);
        }
        if (pattern === 'ukorz_sandstorm') {
          // Spawn 2 wandering Sandstorm Dust Devils!
          for (let d = 0; d < 2; d++) {
            const ang = Math.atan2(ny, nx) + (d === 0 ? -0.9 : 0.9);
            this.bossHazards.push({
              kind: 'dust_devil',
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * 145,
              vy: Math.sin(ang) * 145,
              radius: 22,
              timer: 4.8,
              maxTimer: 4.8,
              color: '#fbbf24',
            });
          }
        }
      }
      return;
    }

    // ==================== 1. FLOOR I: ARCHMAGE ARUGAL (Blinking Crosses & Mirror Illusions) ====================
    if (pattern === 'arugal_teleport') {
      // Keeps medium distance instead of face-tanking
      const distToP = Math.hypot(p.x - e.x, p.y - e.y);
      const desiredSpd = distToP < 185 ? -e.speed * 0.75 : distToP > 300 ? e.speed * 0.7 : 0;
      e.vx += (nx * desiredSpd * speedMult - e.vx) * Math.min(1, dt * 4);
      e.vy += (ny * desiredSpd * speedMult - e.vy) * Math.min(1, dt * 4);

      if (e.bossPhase === 1 && hpPct < 0.55) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — BEHOLD MY MIRROR REFLECTIONS!!', '#5eead4');
        this.spawnParticles(e.x, e.y, '#5eead4', 36, 220);
        // Spawn 2 shimmering translucent Arugal Mirror Clones (not generic trash adds!)
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 22, true);
          const clone = createEnemyFromTemplate(
            { name: 'Arugal Reflection', sprite: 'boss_arugal', behavior: 'ghost_phase', hp: Math.round(e.maxHp * 0.14), speed: 68, boltColor: '#5eead4', flying: true },
            spot.x,
            spot.y,
            false
          );
          clone.isClone = true;
          clone.radius = 22;
          room.enemies.push(clone);
        }
      }

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 2.6 * phaseCd;
        // Teleport to opposite quadrant & leave a delayed Void Rune behind!
        const oldX = e.x;
        const oldY = e.y;
        this.zones.push({ x: oldX, y: oldY, radius: 56, timer: 0.9, maxTimer: 0.9, kind: 'void_zone', color: '#5eead4' });
        this.spawnParticles(oldX, oldY, '#5eead4', 18, 150);
        const blinkSpot = this.pickFarSafeSpot(room, p.x, p.y, 210, e.radius, true);
        e.x = blinkSpot.x;
        e.y = blinkSpot.y;
        this.spawnParticles(e.x, e.y, '#5eead4', 20, 160);
        this.addText(e.x, e.y - 44, 'SHADOW BLINK!', '#5eead4');
        // Krampus-style alternating '+' and '×' arcane cross burst on arrival
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        const offset = e.bossCycle % 2 === 0 ? 0 : Math.PI / 4;
        for (let k = 0; k < 4; k++) {
          const ang = offset + (Math.PI / 2) * k;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 245, Math.sin(ang) * 245, '#5eead4', 'boss_bolt');
          if (e.bossPhase >= 2) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 175, Math.sin(ang) * 175, '#818cf8', 'boss_bolt');
          }
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.65 * phaseCd;
        const base = Math.atan2(ny, nx);
        const spreads = e.bossPhase >= 2 ? [-0.24, 0, 0.24] : [-0.15, 0.15];
        for (const sp of spreads) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 255, Math.sin(base + sp) * 255, '#5eead4', 'boss_bolt');
        }
      }
      return;
    }

    // ==================== 2. FLOOR II: EDWIN VANCLEEF (3-Chain Shadowstep Dash, Smoke Broadside & Blade Parry) ====================
    if (pattern === 'vancleef_dash') {
      if (e.bossPhase === 1 && hpPct < 0.5) {
        e.bossPhase = 2;
        e.bossState = 'smoke';
        e.bossStateTimer = 2.0;
        e.bossInvulnTimer = 2.0;
        this.triggerBossPhaseBanner('PHASE 2 — SMOKE SCREEN & BROADSIDE CANNONS!!', '#f59e0b');
        this.spawnParticles(e.x, e.y, '#94a3b8', 42, 220);
        // Ship Broadside Cannon Barrage sweeping horizontally across the deck with safe gaps!
        const safeLane = Math.floor(Math.random() * 3);
        for (let row = 0; row < 3; row++) {
          if (row === safeLane) continue;
          const ly = FLOOR_TOP + 68 + row * 104;
          for (let col = 0; col < 4; col++) {
            this.zones.push({
              x: FLOOR_LEFT + 95 + col * 180,
              y: ly,
              radius: 56,
              timer: 0.75 + col * 0.18,
              maxTimer: 0.75 + col * 0.18,
              kind: 'bomb',
              color: '#f59e0b',
            });
          }
        }
        return;
      }

      if (e.bossState === 'smoke') {
        e.vx = 0;
        e.vy = 0;
        if ((e.bossStateTimer ?? 0) <= 0.08) {
          const popSpot = this.pickFarSafeSpot(room, p.x, p.y, 170, e.radius, false);
          e.x = popSpot.x;
          e.y = popSpot.y;
          e.bossState = 'deflect';
          e.bossStateTimer = 1.65;
          e.spinTimer = 1.65;
          this.addText(e.x, e.y - 44, 'BLADE PARRY SPIN!', '#fbbf24');
        }
        return;
      }

      if (e.bossState === 'winded') {
        e.vx *= 0.85;
        e.vy *= 0.85;
        return;
      }

      if (e.lungeTimer > 0) {
        e.lungeTimer -= dt;
        e.vx = e.lungeVx * speedMult;
        e.vy = e.lungeVy * speedMult;
        if (e.lungeTimer <= 0) {
          // Throw Fan of Knives at end of each dash!
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.32, 0, 0.32]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 285, Math.sin(base + sp) * 285, '#f59e0b', 'boss_bolt');
          }
          if ((e.bossBouncesLeft ?? 0) > 0) {
            e.bossBouncesLeft = (e.bossBouncesLeft ?? 1) - 1;
            const ang = Math.atan2(p.y - e.y, p.x - e.x);
            this.bossHazards.push({
              kind: 'dash_line',
              x: e.x,
              y: e.y,
              x2: e.x + Math.cos(ang) * 320,
              y2: e.y + Math.sin(ang) * 320,
              radius: 16,
              timer: 0.32,
              maxTimer: 0.32,
              color: '#ef4444',
            });
            e.lungeTimer = 0.36;
            e.lungeVx = Math.cos(ang) * 485;
            e.lungeVy = Math.sin(ang) * 485;
            sfx.skill();
          } else {
            // Brief Winded Punish Window after 3-chain shadowstep!
            e.bossState = 'winded';
            e.bossStateTimer = 1.25;
            e.bossExposedTimer = 1.25;
            this.addText(e.x, e.y - 42, 'WINDED! (1.5× DMG)', '#fef08a');
          }
        }
        return;
      }

      e.vx += (nx * e.speed * 0.8 * speedMult - e.vx) * Math.min(1, dt * 4);
      e.vy += (ny * e.speed * 0.8 * speedMult - e.vy) * Math.min(1, dt * 4);

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 3.2 * phaseCd;
        e.bossBouncesLeft = e.bossPhase >= 2 ? 2 : 1; // 2 or 3 total shadowstep chain dashes!
        const ang = Math.atan2(ny, nx);
        this.bossHazards.push({
          kind: 'dash_line',
          x: e.x,
          y: e.y,
          x2: e.x + Math.cos(ang) * 340,
          y2: e.y + Math.sin(ang) * 340,
          radius: 16,
          timer: 0.36,
          maxTimer: 0.36,
          color: '#ef4444',
        });
        e.lungeTimer = 0.36;
        e.lungeVx = Math.cos(ang) * 475;
        e.lungeVy = Math.sin(ang) * 475;
        this.addText(e.x, e.y - 42, 'SHADOWSTEP CHAIN!', '#f59e0b');
        sfx.skill();
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.9 * phaseCd;
        // Toss Powder Kegs onto deck
        for (let b = 0; b < 2; b++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 50, Math.min(FLOOR_RIGHT - 50, p.x + (b === 0 ? 0 : (Math.random() - 0.5) * 190))),
            y: Math.max(FLOOR_TOP + 50, Math.min(FLOOR_BOTTOM - 50, p.y + (b === 0 ? 0 : (Math.random() - 0.5) * 140))),
            radius: 56,
            timer: 0.92,
            maxTimer: 0.92,
            kind: 'bomb',
            color: '#f59e0b',
          });
        }
      }
      return;
    }

    // ==================== 3. FLOOR III: HIGH INQUISITOR WHITEMANE (Mograine Duo, Rotating Holy Beams & Mass Res!) ====================
    if (pattern === 'whitemane_radiance') {
      const mograineAlive = room.enemies.some((en) => en.isMograine);
      // Whitemane gracefully orbits mid-room while Mograine presses the player
      const cx = STAGE_W / 2 + Math.cos(this.roomClock * 0.75) * 180;
      const cy = STAGE_H / 2 + Math.sin(this.roomClock * 1.1) * 95;
      e.vx += ((cx - e.x) * 1.4 - e.vx) * Math.min(1, dt * 3);
      e.vy += ((cy - e.y) * 1.4 - e.vy) * Math.min(1, dt * 3);

      // Iconic Classic WoW MASS RESURRECTION when Whitemane drops <55% OR Mograine dies!
      if (e.bossPhase === 1 && (hpPct < 0.55 || !mograineAlive)) {
        e.bossPhase = 2;
        e.bossState = 'bubble';
        e.bossStateTimer = 2.4;
        e.bossInvulnTimer = 2.4;
        this.triggerBossPhaseBanner('ARISE, MY CHAMPION!! — SCARLET RESURRECTION!', '#fde047');
        this.zones.push({ x: e.x, y: e.y, radius: 135, timer: 1.15, maxTimer: 1.15, kind: 'holy_pillar', color: '#fde047' });
        if (!mograineAlive) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 175, 22, false);
          const mog = createEnemyFromTemplate(
            { name: 'Risen Commander Mograine', sprite: 'sm_crusader', behavior: 'shielded', hp: Math.round(e.maxHp * 0.34), speed: 108, boltColor: '#facc15' },
            spot.x,
            spot.y,
            true
          );
          mog.radius = 22;
          mog.isMograine = true;
          room.enemies.push(mog);
        } else {
          const mog = room.enemies.find((en) => en.isMograine);
          if (mog) {
            mog.hp = mog.maxHp;
            mog.speed *= 1.16;
            this.addText(mog.x, mog.y - 36, 'AT YOUR SIDE, MY LADY!', '#fef08a');
          }
        }
      }

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 3.8 * phaseCd;
        // 4-Way Rotating Golden Cathedral Brimstone Cross!
        this.bossBeams.push({
          x: e.x,
          y: e.y,
          angle: Math.atan2(ny, nx) + Math.PI / 4,
          angularVel: (Math.random() < 0.5 ? 1 : -1) * (e.bossPhase >= 2 ? 0.58 : 0.42),
          count: 4,
          warnTimer: 0.75,
          activeTimer: 2.1,
          length: 460,
          color: '#facc15',
          coreColor: '#fef9c3',
          width: 15,
          followBossId: e.id,
        });
        this.addText(e.x, e.y - 46, 'CATHEDRAL RADIANCE!', '#fef08a');
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 2.0 * phaseCd;
        // Consecrated Holy Pillar lane
        for (let m = 0; m < (e.bossPhase >= 2 ? 3 : 2); m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 48, Math.min(FLOOR_RIGHT - 48, p.x + (m === 0 ? p.vx * 0.25 : (Math.random() - 0.5) * 180))),
            y: Math.max(FLOOR_TOP + 48, Math.min(FLOOR_BOTTOM - 48, p.y + (m === 0 ? p.vy * 0.25 : (Math.random() - 0.5) * 140))),
            radius: 58,
            timer: 0.85,
            maxTimer: 0.85,
            kind: 'holy_pillar',
            color: '#fef08a',
          });
        }
      }
      return;
    }

    // ==================== 4. FLOOR IV: CHIEF UKORZ SANDSCALP (Monstro Leap Slams, Dust Devils, Twin Boomerangs & Wall-Bounce Bladestorm!) ====================
    if (pattern === 'ukorz_sandstorm') {
      if (e.bossPhase === 1 && hpPct < 0.5) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — SANDFURY BLADESTORM!!', '#fbbf24');
      }

      if (e.bossState === 'winded') {
        e.vx *= 0.84;
        e.vy *= 0.84;
        return;
      }

      // Gurdy Jr.-style wall-bouncing Bladestorm!
      if (e.bossState === 'bladestorm') {
        e.spinTimer = 0.2;
        e.vx = e.lungeVx * speedMult;
        e.vy = e.lungeVy * speedMult;
        let bounced = false;
        if (e.x <= FLOOR_LEFT + e.radius + 4 && e.lungeVx < 0) { e.lungeVx = -e.lungeVx; bounced = true; }
        if (e.x >= FLOOR_RIGHT - e.radius - 4 && e.lungeVx > 0) { e.lungeVx = -e.lungeVx; bounced = true; }
        if (e.y <= FLOOR_TOP + e.radius + 4 && e.lungeVy < 0) { e.lungeVy = -e.lungeVy; bounced = true; }
        if (e.y >= FLOOR_BOTTOM - e.radius - 4 && e.lungeVy > 0) { e.lungeVy = -e.lungeVy; bounced = true; }
        if (bounced) {
          sfx.bombBlast();
          for (let k = 0; k < 6; k++) {
            const ang = (Math.PI * 2 * k) / 6;
            this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 225, Math.sin(ang) * 225, '#fbbf24', 'boss_bolt');
          }
          e.bossBouncesLeft = (e.bossBouncesLeft ?? 1) - 1;
          if (e.bossBouncesLeft <= 0) {
            e.bossState = 'winded';
            e.bossStateTimer = 1.65;
            e.bossExposedTimer = 1.65;
            this.addText(e.x, e.y - 44, 'DIZZY! (1.5× DMG)', '#fef08a');
          }
        }
        return;
      }

      e.vx += (nx * e.speed * 0.82 * speedMult - e.vx) * Math.min(1, dt * 4);
      e.vy += (ny * e.speed * 0.82 * speedMult - e.vy) * Math.min(1, dt * 4);

      if (e.secondaryTimer <= 0) {
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        if (e.bossPhase >= 2 && e.bossCycle % 2 === 0) {
          // Wall-ricochet Bladestorm!
          e.secondaryTimer = 4.2 * phaseCd;
          e.bossState = 'bladestorm';
          e.bossStateTimer = 4.5;
          e.bossBouncesLeft = 3;
          const ang = Math.atan2(ny, nx);
          e.lungeVx = Math.cos(ang) * 340;
          e.lungeVy = Math.sin(ang) * 340;
          this.addText(e.x, e.y - 44, 'BLADESTORM!!', '#fbbf24');
          sfx.skill();
        } else {
          // Authentic Monstro-style Desert Leap Slam!
          e.secondaryTimer = 3.1 * phaseCd;
          e.bossLeapDuration = 0.85;
          e.bossLeapTimer = 0.85;
          e.bossLeapStartX = e.x;
          e.bossLeapStartY = e.y;
          e.bossLeapTargetX = Math.max(FLOOR_LEFT + 60, Math.min(FLOOR_RIGHT - 60, p.x));
          e.bossLeapTargetY = Math.max(FLOOR_TOP + 60, Math.min(FLOOR_BOTTOM - 60, p.y));
          this.addText(e.x, e.y - 44, 'DESERT SLAM!', '#fbbf24');
          sfx.skill();
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.7 * phaseCd;
        const base = Math.atan2(ny, nx);
        const spreads = e.bossPhase >= 2 ? [-0.34, 0, 0.34] : [-0.22, 0.22];
        for (const sp of spreads) {
          this.projectiles.push({
            x: e.x, y: e.y, vx: Math.cos(base + sp) * 340, vy: Math.sin(base + sp) * 340,
            originX: e.x, originY: e.y, radius: 11, damage: 1, fromPlayer: false, style: 'boomerang_axe',
            color: '#fbbf24', traveled: 0, maxRange: 640, age: 0, boomerang: true, pierce: false,
            homing: false, bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
          });
        }
      }
      return;
    }

    // ==================== 5. FLOOR V: SHADE OF ERANIKUS (Figure-8 Flying Dragon, Acid Breath & Full-Room Swoop Divebombs!) ====================
    if (pattern === 'eranikus_poison') {
      if (e.bossPhase === 1 && hpPct < 0.5) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — EMERALD NIGHTMARE DIVEBOMB!!', '#34d399');
      }

      if (e.bossState === 'swoop') {
        e.vx = e.lungeVx;
        e.vy = e.lungeVy;
        // Leave periodic emerald venom drops along swoop path
        if (Math.random() < dt * 10) {
          this.spawnEnemyBolt(e.x, e.y, 0, 150, '#34d399', 'boss_bolt');
          this.spawnEnemyBolt(e.x, e.y, 0, -150, '#34d399', 'boss_bolt');
        }
        if (e.x <= FLOOR_LEFT + 38 || e.x >= FLOOR_RIGHT - 38) {
          e.bossState = 'normal';
          e.bossStateTimer = 0;
        }
        return;
      }

      // Smooth figure-8 flight arc across arena
      const targetX = STAGE_W / 2 + Math.sin(this.roomClock * 0.95) * 265;
      const targetY = STAGE_H / 2 + Math.sin(this.roomClock * 1.9) * 110;
      e.vx += ((targetX - e.x) * 2.1 - e.vx) * Math.min(1, dt * 4);
      e.vy += ((targetY - e.y) * 2.1 - e.vy) * Math.min(1, dt * 4);

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = (e.bossPhase >= 2 ? 3.1 : 3.8) * phaseCd;
        // Telegraph full-room Emerald Swoop runway and charge cleanly across!
        const fromLeft = e.x < STAGE_W / 2;
        const laneY = Math.max(FLOOR_TOP + 60, Math.min(FLOOR_BOTTOM - 60, p.y));
        e.x = fromLeft ? FLOOR_LEFT + 44 : FLOOR_RIGHT - 44;
        e.y = laneY;
        this.bossHazards.push({
          kind: 'dash_line',
          x: fromLeft ? FLOOR_LEFT + 20 : FLOOR_RIGHT - 20,
          y: laneY,
          x2: fromLeft ? FLOOR_RIGHT - 20 : FLOOR_LEFT + 20,
          y2: laneY,
          radius: 34,
          timer: 0.65,
          maxTimer: 0.65,
          color: '#34d399',
        });
        e.bossState = 'swoop';
        e.bossStateTimer = 1.6;
        e.lungeVx = fromLeft ? 540 : -540;
        e.lungeVy = 0;
        this.addText(e.x, e.y - 48, 'NIGHTMARE SWOOP!', '#34d399');
        sfx.skill();
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.45 * phaseCd;
        // Sweeping Acid Cone + Splitting Nightmare Orb
        const base = Math.atan2(ny, nx);
        for (const sp of [-0.28, -0.1, 0.1, 0.28]) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 245, Math.sin(base + sp) * 245, '#34d399', 'boss_bolt');
        }
        this.projectiles.push({
          x: e.x, y: e.y, vx: nx * 210, vy: ny * 210, originX: e.x, originY: e.y,
          radius: 12, damage: 2, fromPlayer: false, style: 'venom_glob', color: '#a855f7',
          traveled: 0, maxRange: 380, age: 0, splitAfter: 0.65, pierce: false, homing: false,
          bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
        });
      }
      return;
    }

    // ==================== 6. FLOOR VI: DARKMASTER GANDLING (Contracting Bone Ring Prisons & Cross-Room Death Brimstone!) ====================
    if (pattern === 'gandling_necrosis') {
      if (e.bossPhase === 1 && hpPct < 0.5) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — DETENTION IN THE SHADOW REALM!!', '#c084fc');
      }

      e.vx += (nx * e.speed * 0.55 * speedMult - e.vx) * Math.min(1, dt * 3);
      e.vy += (ny * e.speed * 0.55 * speedMult - e.vy) * Math.min(1, dt * 3);

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 3.2 * phaseCd;
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        // Teleport to opposite side of Scholomance hall
        this.spawnParticles(e.x, e.y, '#c084fc', 20, 150);
        const blink = this.pickFarSafeSpot(room, p.x, p.y, 230, e.radius, true);
        e.x = blink.x;
        e.y = blink.y;
        this.spawnParticles(e.x, e.y, '#c084fc', 20, 150);

        if (e.bossCycle % 2 === 1) {
          // Contracting Necrotic Bone Ring Prison around player — sprint out the highlighted gap!
          this.bossHazards.push({
            kind: 'ring_prison',
            x: p.x,
            y: p.y,
            radius: 148,
            maxRadius: 148,
            gapAngle: Math.random() * Math.PI * 2,
            gapWidth: 0.65,
            timer: 1.85,
            maxTimer: 1.85,
            warnTimer: 0.45,
            color: '#c084fc',
          });
          this.addText(e.x, e.y - 46, 'NECROTIC PRISON! FIND THE GAP!', '#e879f9');
        } else {
          // Cross-Room Purple Brimstone Death Beams (4-way '+' or '×')!
          this.bossBeams.push({
            x: e.x,
            y: e.y,
            angle: e.bossPhase >= 2 ? Math.atan2(ny, nx) : 0,
            angularVel: e.bossPhase >= 2 ? 0.32 : 0,
            count: 4,
            warnTimer: 0.72,
            activeTimer: 1.35,
            length: 620,
            color: '#a855f7',
            coreColor: '#f5d0fe',
            width: 16,
            followBossId: e.id,
          });
          this.addText(e.x, e.y - 46, 'CLASS IS IN SESSION!', '#c084fc');
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.65 * phaseCd;
        const base = Math.atan2(ny, nx);
        for (const sp of e.bossPhase >= 2 ? [-0.3, 0, 0.3] : [-0.2, 0.2]) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 240, Math.sin(base + sp) * 240, '#c084fc', 'boss_bolt');
        }
      }
      return;
    }

    // ==================== 7. FLOOR VII: BARON RIVENDARE (Deathcharger Joust, Unholy Pact Runes & Headless Horseman Dismount!) ====================
    if (pattern === 'rivendare_charge') {
      if (e.bossPhase === 1 && hpPct < 0.48) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — DEATHCHARGER UNLEASHED!!', '#38bdf8');
        // Iconic Headless Horseman split: Spectral Deathcharger splits off as a fast phantom steed!
        const spot = this.pickFarSafeSpot(room, p.x, p.y, 190, 20, true);
        const charger = createEnemyFromTemplate(
          { name: 'Spectral Deathcharger', sprite: 'str_dk', behavior: 'pack_dash', hp: Math.round(e.maxHp * 0.28), speed: 128, boltColor: '#38bdf8', flying: true },
          spot.x,
          spot.y,
          true
        );
        charger.isCharger = true;
        room.enemies.push(charger);
      }

      if (e.lungeTimer > 0) {
        e.lungeTimer -= dt;
        e.vx = e.lungeVx * speedMult;
        e.vy = e.lungeVy * speedMult;
        if (Math.random() < dt * 12) {
          this.spawnParticles(e.x, e.y, '#38bdf8', 2, 65);
        }
        return;
      }

      e.vx += (nx * e.speed * 0.85 * speedMult - e.vx) * Math.min(1, dt * 4);
      e.vy += (ny * e.speed * 0.85 * speedMult - e.vy) * Math.min(1, dt * 4);

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 3.0 * phaseCd;
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        if (e.bossCycle % 2 === 1) {
          // Full-Arena Cavalry Joust Charge with glowing blue lane telegraph!
          const ang = Math.atan2(ny, nx);
          this.bossHazards.push({
            kind: 'dash_line',
            x: e.x,
            y: e.y,
            x2: e.x + Math.cos(ang) * 420,
            y2: e.y + Math.sin(ang) * 420,
            radius: 22,
            timer: 0.48,
            maxTimer: 0.48,
            color: '#38bdf8',
          });
          e.lungeTimer = 0.52;
          e.lungeVx = Math.cos(ang) * 490;
          e.lungeVy = Math.sin(ang) * 490;
          this.addText(e.x, e.y - 46, 'DEATHCHARGER JOUST!', '#38bdf8');
          sfx.skill();
        } else {
          // Unholy Death Pact Rune — step on it within 4.5s to cleanse & stun Baron!
          const runeSpot = this.pickFarSafeSpot(room, e.x, e.y, 140, 26, false);
          this.bossHazards.push({
            kind: 'death_rune',
            x: runeSpot.x,
            y: runeSpot.y,
            radius: 28,
            timer: 4.5,
            maxTimer: 4.5,
            color: '#38bdf8',
            bossId: e.id,
          });
          this.addText(runeSpot.x, runeSpot.y - 34, 'STEP ON RUNE TO CLEANSE!', '#67e8f9');
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.6 * phaseCd;
        const base = Math.atan2(ny, nx);
        for (const sp of [-0.3, -0.1, 0.1, 0.3]) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 265, Math.sin(base + sp) * 265, '#38bdf8', 'boss_bolt');
        }
      }
      return;
    }

    // ==================== 8. FLOOR VIII: RAGNAROS THE FIRELORD (Anchored Lava Titan, Expanding Lava Waves & True Submerge Phase!) ====================
    if (pattern === 'ragnaros_inferno') {
      // Ragnaros stays anchored heroically in his central molten vortex!
      e.vx = (STAGE_W / 2 - e.x) * 2;
      e.vy = (STAGE_H / 2 - 20 - e.y) * 2;

      // Iconic Molten Core SUBMERGE at 55% HP!
      if (!e.bossSubmergeDone && hpPct < 0.55) {
        e.bossSubmergeDone = true;
        e.bossPhase = 2;
        e.bossState = 'submerged';
        e.bossStateTimer = 10.5;
        e.bossInvulnTimer = 10.5;
        this.triggerBossPhaseBanner('SUBMERGE — COME FORTH, SONS OF FLAME!!', '#f97316');
        this.spawnParticles(e.x, e.y, '#f97316', 50, 260);
        // Spawn 3 glowing Sons of Flame around outer edges
        const corners: [number, number][] = [
          [FLOOR_LEFT + 60, FLOOR_TOP + 60],
          [FLOOR_RIGHT - 60, FLOOR_TOP + 60],
          [STAGE_W / 2, FLOOR_BOTTOM - 58],
        ];
        for (const [sx, sy] of corners) {
          room.enemies.push(
            createEnemyFromTemplate(
              { name: 'Son of Flame', sprite: 'imp', behavior: 'flame_breath', hp: Math.round(e.maxHp * 0.055), speed: 95, boltColor: '#f97316' },
              sx,
              sy,
              false
            )
          );
        }
        return;
      }

      if (e.bossState === 'submerged') {
        const sonsAlive = room.enemies.some((en) => !en.isBoss);
        if (!sonsAlive || (e.bossStateTimer ?? 0) <= 0.1) {
          e.bossState = 'normal';
          e.bossStateTimer = 0;
          e.bossInvulnTimer = 0;
          e.bossPhase = 3;
          this.triggerBossPhaseBanner('BY FIRE BE PURGED!! — RAGNAROS RE-EMERGES!', '#ef4444');
          this.spawnParticles(e.x, e.y, '#fef08a', 55, 290);
          sfx.bossDeathBoom();
        }
        return;
      }

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = (e.bossPhase >= 3 ? 2.7 : 3.3) * phaseCd;
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        if (e.bossCycle % 2 === 1) {
          // Sulfuras Hammer Smash -> Expanding Lava Wave with a dodgeable open gap!
          this.bossHazards.push({
            kind: 'lava_wave',
            x: e.x,
            y: e.y,
            radius: 30,
            maxRadius: 460,
            gapAngle: Math.atan2(ny, nx) + (Math.random() - 0.5) * 1.4,
            gapWidth: 0.58,
            timer: 1.85,
            maxTimer: 1.85,
            color: '#f97316',
          });
          this.addText(e.x, e.y - 58, 'SULFURAS LAVA WAVE!', '#fb923c');
          sfx.bombBlast();
        } else {
          // Twin Rotating Molten Brimstone Beams!
          this.bossBeams.push({
            x: e.x,
            y: e.y,
            angle: Math.atan2(ny, nx) + Math.PI / 2,
            angularVel: (Math.random() < 0.5 ? 1 : -1) * (e.bossPhase >= 3 ? 0.68 : 0.48),
            count: e.bossPhase >= 3 ? 3 : 2,
            warnTimer: 0.78,
            activeTimer: 2.3,
            length: 490,
            color: '#f97316',
            coreColor: '#fef08a',
            width: 18,
            followBossId: e.id,
          });
          this.addText(e.x, e.y - 58, 'WRATH OF RAGNAROS!', '#fef08a');
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.6 * phaseCd;
        const count = e.bossPhase >= 3 ? 10 : 7;
        const off = performance.now() * 0.0025;
        for (let k = 0; k < count; k++) {
          const ang = off + (Math.PI * 2 * k) / count;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 235, Math.sin(ang) * 235, '#ff6b1a', 'boss_bolt');
        }
        // Targeted Magma Meteor
        this.zones.push({
          x: Math.max(FLOOR_LEFT + 48, Math.min(FLOOR_RIGHT - 48, p.x + p.vx * 0.28)),
          y: Math.max(FLOOR_TOP + 48, Math.min(FLOOR_BOTTOM - 48, p.y + p.vy * 0.28)),
          radius: 62,
          timer: 0.85,
          maxTimer: 0.85,
          kind: 'meteor',
          color: '#facc15',
        });
      }
      return;
    }

    // ==================== 9. FLOOR IX: KEL'THUZAD (Naxxramas Shadow Fissures, Glacial Floor, Continuum Curtain & Frost Scythes!) ====================
    if (pattern === 'kelthuzad_lich') {
      const orbitX = STAGE_W / 2 + Math.cos(this.roomClock * 0.7) * 195;
      const orbitY = STAGE_H / 2 + Math.sin(this.roomClock * 1.05) * 95;
      e.vx += ((orbitX - e.x) * 1.6 - e.vx) * Math.min(1, dt * 3);
      e.vy += ((orbitY - e.y) * 1.6 - e.vy) * Math.min(1, dt * 3);

      if (e.bossPhase === 1 && hpPct < 0.5) {
        e.bossPhase = 2;
        this.kelIceZones.push({ x: 250, y: 195, r: 84 }, { x: 710, y: 345, r: 84 });
        this.triggerBossPhaseBanner('PHASE 2 — CONTINUUM OF THE FROZEN WASTES!!', '#22d3ee');
        const spot = this.pickFarSafeSpot(room, p.x, p.y, 195, 20, false);
        room.enemies.push(
          createEnemyFromTemplate(
            { name: 'Guardian of Icecrown', sprite: 'str_dk', behavior: 'death_knight', hp: Math.round(e.maxHp * 0.12), speed: 98, boltColor: '#22d3ee' },
            spot.x,
            spot.y,
            true
          )
        );
      }

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 2.9 * phaseCd;
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        if (e.bossCycle % 2 === 1) {
          // Classic Naxxramas Red-Purple Shadow Fissures under player!
          const zCount = e.bossPhase >= 2 ? 4 : 3;
          for (let m = 0; m < zCount; m++) {
            this.zones.push({
              x: Math.max(FLOOR_LEFT + 48, Math.min(FLOOR_RIGHT - 48, p.x + (m === 0 ? p.vx * 0.25 : (Math.random() - 0.5) * 210))),
              y: Math.max(FLOOR_TOP + 48, Math.min(FLOOR_BOTTOM - 48, p.y + (m === 0 ? p.vy * 0.25 : (Math.random() - 0.5) * 155))),
              radius: 64,
              timer: 0.85,
              maxTimer: 0.85,
              kind: 'void_zone',
              color: '#a855f7',
            });
          }
          this.addText(e.x, e.y - 48, 'SHADOW FISSURE!', '#c084fc');
        } else {
          // Twin Rotating Frost-Scythe Beams!
          this.bossBeams.push({
            x: e.x,
            y: e.y,
            angle: Math.atan2(ny, nx) + Math.PI / 3,
            angularVel: (Math.random() < 0.5 ? 1 : -1) * 0.62,
            count: 2,
            warnTimer: 0.72,
            activeTimer: 2.2,
            length: 480,
            color: '#22d3ee',
            coreColor: '#e0f2fe',
            width: 15,
            followBossId: e.id,
          });
          this.addText(e.x, e.y - 48, 'FROST SCYTHES!', '#67e8f9');
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.45 * phaseCd;
        // Hush-inspired undulating Frost Curtain wave with wide weave lanes
        const waveOff = Math.sin(this.roomClock * 2.2) * 0.45;
        const count = e.bossPhase >= 2 ? 10 : 7;
        for (let k = 0; k < count; k++) {
          const ang = waveOff + (Math.PI * 2 * k) / count;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 215, Math.sin(ang) * 215, '#22d3ee', 'boss_bolt');
        }
      }
      return;
    }

    // ==================== 10. ALT III-B: MEKGINEER THERMAPLUGG (Wall-Bouncing Buzzsaws, Edge Steam Vents & Dual Laser Cutter!) ====================
    if (pattern === 'thermaplugg_bombs') {
      if (e.bossPhase === 1 && hpPct < 0.5) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — EMERGENCY REACTOR OVERDRIVE!!', '#a3e635');
      }

      e.vx += (nx * e.speed * 0.72 * speedMult - e.vx) * Math.min(1, dt * 3.5);
      e.vy += (ny * e.speed * 0.72 * speedMult - e.vy) * Math.min(1, dt * 3.5);

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 3.2 * phaseCd;
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        if (e.bossCycle % 2 === 1) {
          // Perimeter Irradiated Steam Vents blasting green jets across alternating lanes!
          const laneY = e.bossCycle % 4 === 1 ? FLOOR_TOP + 85 : FLOOR_BOTTOM - 85;
          this.bossHazards.push({
            kind: 'steam_vent',
            x: FLOOR_LEFT + 8,
            y: laneY,
            x2: FLOOR_RIGHT - 8,
            y2: laneY,
            radius: 34,
            timer: 2.1,
            maxTimer: 2.1,
            warnTimer: 0.78,
            color: '#a3e635',
          });
          this.addText(e.x, e.y - 46, 'RADIATION VENT OPEN!', '#a3e635');
        } else {
          // Twin Mech Laser Cutter!
          this.bossBeams.push({
            x: e.x,
            y: e.y,
            angle: Math.atan2(ny, nx) - 0.55,
            angularVel: 0.55,
            count: 2,
            warnTimer: 0.7,
            activeTimer: 1.9,
            length: 440,
            color: '#a3e635',
            coreColor: '#ecfccb',
            width: 14,
            followBossId: e.id,
          });
          this.addText(e.x, e.y - 46, 'LASER CUTTER!', '#bef264');
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.65 * phaseCd;
        // Launch Wall-Bouncing Sawblades (bouncesLeft = 3!)
        const base = Math.atan2(ny, nx);
        for (const sp of e.bossPhase >= 2 ? [-0.35, 0, 0.35] : [-0.24, 0.24]) {
          this.projectiles.push({
            x: e.x, y: e.y, vx: Math.cos(base + sp) * 265, vy: Math.sin(base + sp) * 265,
            originX: e.x, originY: e.y, radius: 10, damage: 1, fromPlayer: false, style: 'boomerang_axe',
            color: '#a3e635', traveled: 0, maxRange: 760, age: 0, pierce: false, homing: false,
            bouncesLeft: 3, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
          });
        }
      }
      return;
    }

    // ==================== 11. ALT V-B: PRINCESS THERADRAS (The Cage Leap Slams, Dust Gravity Pull & Splitting Geodes!) ====================
    if (pattern === 'theradras_quake') {
      if (e.bossPhase === 1 && hpPct < 0.5) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — STONEMOTHER DUST VORTEX!!', '#e879f9');
      }

      e.vx += (nx * e.speed * 0.75 * speedMult - e.vx) * Math.min(1, dt * 3.5);
      e.vy += (ny * e.speed * 0.75 * speedMult - e.vy) * Math.min(1, dt * 3.5);

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 3.3 * phaseCd;
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        if (e.bossPhase >= 2 && e.bossCycle % 2 === 0) {
          // Repulsive Gaze / Dust Gravity Vortex pulling player inward + crystal ring!
          this.bossHazards.push({
            kind: 'gravity_vortex',
            x: e.x,
            y: e.y,
            radius: 310,
            timer: 2.3,
            maxTimer: 2.3,
            color: '#e879f9',
          });
          this.addText(e.x, e.y - 48, 'GRAVITY VORTEX!', '#f0abfc');
          sfx.skill();
        } else {
          // Earthshaker Leap Slam + Falling Ceiling Boulders!
          e.bossLeapDuration = 0.92;
          e.bossLeapTimer = 0.92;
          e.bossLeapStartX = e.x;
          e.bossLeapStartY = e.y;
          e.bossLeapTargetX = Math.max(FLOOR_LEFT + 64, Math.min(FLOOR_RIGHT - 64, p.x));
          e.bossLeapTargetY = Math.max(FLOOR_TOP + 64, Math.min(FLOOR_BOTTOM - 64, p.y));
          for (let b = 0; b < 3; b++) {
            this.zones.push({
              x: FLOOR_LEFT + 80 + Math.random() * (FLOOR_RIGHT - FLOOR_LEFT - 160),
              y: FLOOR_TOP + 60 + Math.random() * (FLOOR_BOTTOM - FLOOR_TOP - 120),
              radius: 56,
              timer: 1.05 + b * 0.15,
              maxTimer: 1.05 + b * 0.15,
              kind: 'void_zone',
              color: '#e879f9',
            });
          }
          this.addText(e.x, e.y - 48, 'EARTHSHAKER SLAM!', '#e879f9');
          sfx.skill();
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.8 * phaseCd;
        this.projectiles.push({
          x: e.x, y: e.y, vx: nx * 240, vy: ny * 240, originX: e.x, originY: e.y,
          radius: 13, damage: 2, fromPlayer: false, style: 'venom_glob', color: '#e879f9',
          traveled: 0, maxRange: 420, age: 0, splitAfter: 0.65, pierce: false, homing: false,
          bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
        });
      }
      return;
    }

    // ==================== 12. ALT VII-B: EMPEROR THAURISSAN (Ironfoe Magma Fissure Lines & Avatar of Flame / Overheat Cycle!) ====================
    if (pattern === 'thaurissan_avatar') {
      if (e.bossPhase === 1 && hpPct < 0.55) {
        e.bossPhase = 2;
        e.bossState = 'avatar';
        e.bossStateTimer = 3.8;
        this.triggerBossPhaseBanner('PHASE 2 — AVATAR OF FLAME!!', '#facc15');
      }

      if (e.bossState === 'avatar') {
        e.vx += (nx * e.speed * 1.15 * speedMult - e.vx) * Math.min(1, dt * 4);
        e.vy += (ny * e.speed * 1.15 * speedMult - e.vy) * Math.min(1, dt * 4);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 0.45;
          const rot = performance.now() * 0.005;
          for (let k = 0; k < 4; k++) {
            const ang = rot + (Math.PI / 2) * k;
            this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 255, Math.sin(ang) * 255, '#facc15', 'boss_bolt');
          }
        }
        if ((e.bossStateTimer ?? 0) <= 0.1) {
          e.bossState = 'winded';
          e.bossStateTimer = 2.4;
          e.bossExposedTimer = 2.4;
          this.addText(e.x, e.y - 46, 'OVERHEATED! (1.5× DMG)', '#fef08a');
        }
        return;
      }

      if (e.bossState === 'winded') {
        e.vx *= 0.85;
        e.vy *= 0.85;
        return;
      }

      e.vx += (nx * e.speed * 0.85 * speedMult - e.vx) * Math.min(1, dt * 4);
      e.vy += (ny * e.speed * 0.85 * speedMult - e.vy) * Math.min(1, dt * 4);

      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 2.8 * phaseCd;
        e.bossCycle = (e.bossCycle ?? 0) + 1;
        if (e.bossPhase >= 2 && e.bossCycle % 3 === 0) {
          e.bossState = 'avatar';
          e.bossStateTimer = 3.6;
          this.addText(e.x, e.y - 46, 'AVATAR OF FLAME!', '#facc15');
          sfx.skill();
        } else {
          // Ironfoe Hammer Directional Magma Fissure Line streaking straight toward player!
          for (let s = 1; s <= 5; s++) {
            const fx = Math.max(FLOOR_LEFT + 44, Math.min(FLOOR_RIGHT - 44, e.x + nx * s * 86));
            const fy = Math.max(FLOOR_TOP + 44, Math.min(FLOOR_BOTTOM - 44, e.y + ny * s * 86));
            this.zones.push({
              x: fx,
              y: fy,
              radius: 52,
              timer: 0.48 + s * 0.13,
              maxTimer: 0.48 + s * 0.13,
              kind: 'meteor',
              color: '#f97316',
            });
          }
          this.addText(e.x, e.y - 46, 'IRONFOE TREMOR!', '#facc15');
          sfx.bombBlast();
        }
      }
      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.65 * phaseCd;
        const base = Math.atan2(ny, nx);
        for (const sp of [-0.22, 0, 0.22]) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 265, Math.sin(base + sp) * 265, '#facc15', 'boss_bolt');
        }
      }
      return;
    }

    // ==================== 13. ENDGAME RAID IX-B: ONYXIA, BROODMOTHER (True 3-Phase Dragon Flight & Deep Breath!) ====================
    if (pattern === 'onyxia_breath') {
      if (e.bossPhase === 1 && hpPct < 0.66) {
        e.bossPhase = 2;
        e.bossState = 'flight';
        this.triggerBossPhaseBanner('PHASE 2 — SHE TAKES A DEEP BREATH!! (AIRBORNE)', '#f97316');
      } else if (e.bossPhase === 2 && hpPct < 0.33) {
        e.bossPhase = 3;
        e.bossState = 'normal';
        this.triggerBossPhaseBanner('PHASE 3 — BELLOWING ROAR! EARTH SHATTERS!', '#ef4444');
        this.spawnParticles(e.x, e.y, '#f97316', 50, 280);
      }

      if (e.bossState === 'flight') {
        // Glides cleanly along upper/lower rim during Phase 2 Airborne Flight!
        const targetX = STAGE_W / 2 + Math.cos(this.roomClock * 1.05) * 290;
        const targetY = FLOOR_TOP + 76 + Math.sin(this.roomClock * 0.7) * 32;
        e.vx += ((targetX - e.x) * 2.2 - e.vx) * Math.min(1, dt * 4);
        e.vy += ((targetY - e.y) * 2.2 - e.vy) * Math.min(1, dt * 4);
      } else {
        e.vx += (nx * e.speed * 0.85 * speedMult * phaseSpd - e.vx) * Math.min(1, dt * 4);
        e.vy += (ny * e.speed * 0.85 * speedMult * phaseSpd - e.vy) * Math.min(1, dt * 4);
      }

      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.48 * phaseCd;
        const base = Math.atan2(ny, nx);
        const fan = e.bossPhase === 3 ? 9 : e.bossPhase === 2 ? 7 : 5;
        for (let k = 0; k < fan; k++) {
          const sp = (k / (fan - 1) - 0.5) * 1.1;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 275, Math.sin(base + sp) * 275, '#f97316', 'boss_bolt');
        }
      }
      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = (e.bossState === 'flight' ? 2.15 : 2.6) * phaseCd;
        this.addText(e.x, e.y - 52, e.bossState === 'flight' ? 'DEEP BREATH LANE!!' : 'LAVA CRACKS!!', '#facc15');
        const laneY = Math.max(FLOOR_TOP + 54, Math.min(FLOOR_BOTTOM - 54, p.y));
        const leftToRight = p.x >= STAGE_W / 2;
        for (let m = 0; m < 7; m++) {
          const frac = leftToRight ? m / 6 : (6 - m) / 6;
          const zx = FLOOR_LEFT + 60 + frac * (FLOOR_RIGHT - FLOOR_LEFT - 120);
          this.zones.push({
            x: zx,
            y: laneY,
            radius: 64,
            timer: 0.65 + m * 0.11,
            maxTimer: 0.65 + m * 0.11,
            kind: 'meteor',
            color: '#f97316',
          });
        }
      }
      return;
    }

    // ==================== 14. ENDGAME RAID IX-C: C'THUN (Anchored Old God Eye, Dark Glare, Stomach Escape & Scissor Beams!) ====================
    if (pattern === 'cthun_eye') {
      // Anchored in the center of the Temple of Ahn'Qiraj!
      e.vx = (STAGE_W / 2 - e.x) * 2;
      e.vy = (STAGE_H / 2 - e.y) * 2;

      if (!this.stomachDone && !this.stomachActive && hpPct < 0.55) {
        this.stomachDone = true;
        this.stomachActive = true;
        e.bossPhase = 2;
        this.cthunBeam.active = false;
        this.bossBeams = [];
        this.savedCthunBoss = e;
        room.enemies = room.enemies.filter((x) => x.id !== e.id);
        this.tempPuddles.push({ x: STAGE_W / 2, y: STAGE_H / 2, radius: 74, life: 45, maxLife: 45, color: 'rgba(74, 222, 128, 0.34)' });
        for (const ox of [-185, 185]) {
          room.enemies.push(
            createEnemyFromTemplate(
              { name: 'Flesh Tentacle', sprite: 'sc_skull', behavior: 'orbital_laser', hp: 310, speed: 46, boltColor: '#4ade80', flying: true },
              STAGE_W / 2 + ox,
              STAGE_H / 2,
              false
            )
          );
        }
        this.triggerBossPhaseBanner("SWALLOWED INTO C'THUN'S STOMACH — SLAY FLESH TENTACLES!", '#4ade80');
        return;
      }
      if (e.bossPhase < 3 && hpPct < 0.35) {
        e.bossPhase = 3;
        this.triggerBossPhaseBanner('PHASE 3 — TWIN DARK GLARE SCISSOR!!', '#c084fc');
        this.spawnParticles(e.x, e.y, '#c084fc', 50, 280);
      }

      if (e.abilityTimer <= 0) {
        e.abilityTimer = 1.42 * phaseCd;
        const count = e.bossPhase >= 3 ? 12 : 9;
        const rot = performance.now() * 0.0032;
        for (let k = 0; k < count; k++) {
          const ang = rot + (Math.PI * 2 * k) / count;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 245, Math.sin(ang) * 245, k % 2 === 0 ? '#4ade80' : '#c084fc', 'boss_bolt');
        }
      }
      if (e.secondaryTimer <= 0) {
        e.secondaryTimer = 3.6 * phaseCd;
        this.addText(e.x, e.y - 52, e.bossPhase >= 3 ? 'TWIN DARK GLARE!!' : 'DARK GLARE!!', '#4ade80');
        if (e.bossPhase >= 3) {
          this.bossBeams.push({
            x: e.x,
            y: e.y,
            angle: Math.atan2(ny, nx) - 0.6,
            angularVel: (Math.random() < 0.5 ? 1 : -1) * 0.85,
            count: 2,
            warnTimer: 0.72,
            activeTimer: 2.6,
            length: 560,
            color: '#4ade80',
            coreColor: '#fef08a',
            width: 20,
            followBossId: e.id,
          });
        } else {
          this.cthunBeam = {
            active: true,
            warn: 0.7,
            timer: 2.6,
            angle: Math.atan2(ny, nx) - 0.65,
            dir: Math.random() < 0.5 ? 1 : -1,
            originX: e.x,
            originY: e.y,
          };
        }
      }
      return;
    }
  }

  private triggerBossPhaseBanner(text: string, color: string): void {
    this.bossPhaseBanner = { text, portrait: this.floorDef.boss.portrait, color, timer: 2.3 };
    this.hitStopTimer = Math.max(this.hitStopTimer, 0.045);
    sfx.bossIntro();
    this.emitHud();
  }

  private updateProjectiles(dt: number, room: FloorRoom): void {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;

      // Splitting Venom Glob bursts mid-flight into 3 toxic droplets + puddle!
      if (pr.splitAfter && pr.age >= pr.splitAfter) {
        this.tempPuddles.push({ x: pr.x, y: pr.y, radius: 30, life: 3.8, maxLife: 3.8, color: '#a3e635' });
        const baseSplit = Math.atan2(pr.vy, pr.vx);
        for (let k = 0; k < 3; k++) {
          const ang = baseSplit + (Math.PI * 2 * k) / 3;
          this.spawnEnemyBolt(pr.x, pr.y, Math.cos(ang) * 205, Math.sin(ang) * 205, '#a3e635', 'enemy_bolt');
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.boomerang && pr.age > (pr.fromPlayer ? 0.28 : 0.48)) {
        const tx = pr.fromPlayer ? p.x : pr.originX;
        const ty = pr.fromPlayer ? p.y : pr.originY;
        const dx = tx - pr.x;
        const dy = ty - pr.y;
        const d = Math.hypot(dx, dy) || 1;
        const pull = pr.fromPlayer ? 1280 : 780;
        pr.vx += (dx / d) * pull * dt;
        pr.vy += (dy / d) * pull * dt;
        if (pr.fromPlayer && pr.age > 0.52 && pr.hitIds.size > 0 && pr.age < 0.62) {
          // Returning boomerang can hit enemies a second time on the way back!
          pr.hitIds.clear();
        }
        if (pr.age > (pr.fromPlayer ? 0.72 : 1.3) && d < 26) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (pr.fromPlayer && pr.orbital) {
        // Tiny Planet / Maelstrom Orbit: spiral smoothly around the player!
        pr.orbitAngle = (pr.orbitAngle ?? 0) + dt * 5.6;
        pr.orbitRadius = Math.min(Math.max(110, p.range * 0.78), (pr.orbitRadius ?? 24) + dt * 95);
        const nx = p.x + Math.cos(pr.orbitAngle) * pr.orbitRadius;
        const ny = p.y + Math.sin(pr.orbitAngle) * pr.orbitRadius;
        pr.traveled += Math.hypot(nx - pr.x, ny - pr.y);
        pr.x = nx;
        pr.y = ny;
        pr.spin += dt * 12;
      } else {
        if (pr.fromPlayer && pr.homing) {
          const target = this.findNearestEnemy(pr.x, pr.y, room);
          if (target) {
            const speed = Math.hypot(pr.vx, pr.vy) || 1;
            const desiredAng = Math.atan2(target.y - pr.y, target.x - pr.x);
            const curAng = Math.atan2(pr.vy, pr.vx);
            let diff = desiredAng - curAng;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const turn = pr.isScarab ? 7.5 : 4.2;
            const nextAng = curAng + Math.max(-dt * turn, Math.min(dt * turn, diff));
            pr.vx = Math.cos(nextAng) * speed;
            pr.vy = Math.sin(nextAng) * speed;
          }
        }

        const stepX = pr.vx * dt;
        const stepY = pr.vy * dt;
        pr.x += stepX;
        pr.y += stepY;
        pr.traveled += Math.hypot(stepX, stepY);
        pr.spin += dt * 11;
      }

      // Dynamic size & damage scaling for Arcane Rings, Proptosis & Lump of Coal!
      const travelFrac = Math.max(0, Math.min(1, pr.traveled / Math.max(1, pr.maxRange)));
      if (pr.isArcaneRing) {
        pr.radius = 15 + travelFrac * 29;
        pr.ringTickTimer = Math.max(0, (pr.ringTickTimer ?? 0) - dt);
        if (pr.ringTickTimer <= 0) {
          pr.ringTickTimer = 0.18;
          pr.hitIds.clear();
        }
      } else if (pr.fromPlayer && pr.baseRadius && pr.baseDamage) {
        let sizeM = 1;
        let dmgM = 1;
        if (pr.proptosis) {
          sizeM *= 1.32 - travelFrac * 0.52;
          dmgM *= 1.9 - travelFrac * 1.22;
        }
        if (pr.lumpOfCoal) {
          sizeM *= 1 + travelFrac * 0.55;
          dmgM *= 1 + travelFrac * 0.8;
        }
        pr.radius = Math.max(4, pr.baseRadius * sizeM);
        pr.damage = Math.max(0.5, pr.baseDamage * dmgM);
      }

      // Radiant Halo (Godhead): damaging golden aura ring around player projectiles!
      if (pr.fromPlayer && pr.radiantHalo) {
        pr.haloTickTimer = Math.max(0, (pr.haloTickTimer ?? 0) - dt);
        if (pr.haloTickTimer <= 0) {
          pr.haloTickTimer = 0.15;
          const haloRad = pr.radius + 26;
          for (let h = room.enemies.length - 1; h >= 0; h--) {
            const e = room.enemies[h];
            if (Math.hypot(e.x - pr.x, e.y - pr.y) < haloRad + e.radius) {
              this.damageEnemy(e, Math.max(0.55, pr.damage * 0.28), 0, 0, false, true);
              if (e.hp <= 0) {
                this.handleEnemyKilled(e, room);
                room.enemies.splice(h, 1);
              }
            }
          }
        }
      }

      let remove = pr.traveled >= pr.maxRange || pr.age > 3.2;
      if (remove && pr.fromPlayer && pr.traveled >= pr.maxRange) {
        if (pr.isLobbedCluster) {
          this.burstLobbedCluster(pr);
        } else {
          this.spawnParticles(pr.x, pr.y, pr.color, 2, 38);
        }
      }

      if (!remove) {
        if (pr.x < room.floorLeft || pr.x > room.floorRight) {
          if (pr.bouncesLeft > 0) {
            pr.bouncesLeft--;
            pr.vx *= -1;
            pr.x = Math.max(room.floorLeft + 2, Math.min(room.floorRight - 2, pr.x));
          } else remove = true;
        }
        if (pr.y < room.floorTop || pr.y > room.floorBottom) {
          if (pr.bouncesLeft > 0) {
            pr.bouncesLeft--;
            pr.vy *= -1;
            pr.y = Math.max(room.floorTop + 2, Math.min(room.floorBottom - 2, pr.y));
          } else remove = true;
        }
        if (!remove && room.cutoutRect && this.circleHitsRect(pr.x, pr.y, pr.radius, room.cutoutRect)) {
          if (pr.bouncesLeft > 0) {
            pr.bouncesLeft--;
            pr.vx *= -1;
            pr.vy *= -1;
          } else {
            remove = true;
            this.spawnParticles(pr.x, pr.y, pr.color, 4, 70);
          }
        }
      }

      if (!remove && !pr.spectral) {
        for (const obs of room.solids) {
          if (this.circleHitsRect(pr.x, pr.y, pr.radius, obs)) {
            if (pr.bouncesLeft > 0) {
              pr.bouncesLeft--;
              pr.vx *= -1;
              pr.vy *= -1;
            } else {
              remove = true;
              this.spawnParticles(pr.x, pr.y, pr.color, 4, 70);
            }
            break;
          }
        }
      }

      if (!remove && pr.fromPlayer) {
        for (let k = room.props.length - 1; k >= 0; k--) {
          const prop = room.props[k];
          if (Math.hypot(pr.x - prop.x, pr.y - prop.y) < pr.radius + prop.radius) {
            if (prop.kind === 'tinted_rock' || prop.kind === 'fire_blue' || prop.kind === 'fire_purple') {
              // Tinted Rocks & Blue/Purple Soul Fireplaces resist regular shots — bomb them!
              prop.hitFlash = 0.14;
              sfx.locked();
              this.spawnParticles(prop.x, prop.y, prop.kind === 'fire_purple' ? '#c084fc' : '#38bdf8', 5, 90);
              if (Math.random() < 0.3) {
                const kBomb = formatKeyCode(saveStore.getData().settings.keybinds.bomb);
                this.addText(prop.x, prop.y - 22, `BOMB [${kBomb}]!`, prop.kind === 'fire_purple' ? '#d8b4fe' : '#67e8f9');
              }
              if (!pr.pierce) remove = true;
              break;
            }
            // Authentic Isaac 3-4 shot extinguishing/cracking cadence on Fires, Urns, and TNT!
            const isStageProp = prop.kind === 'fire_normal' || prop.kind === 'fire_red' || prop.kind === 'urn' || prop.kind === 'keg';
            prop.hp -= isStageProp ? 1 : pr.damage;
            prop.hitFlash = 0.1;
            sfx.enemyHit();
            if (!pr.pierce) remove = true;
            if (prop.hp <= 0) {
              room.props.splice(k, 1);
              this.triggerPropShatter(prop, room);
            }
            break;
          }
        }
      }

      if (!remove && pr.fromPlayer) {
        for (let j = room.enemies.length - 1; j >= 0; j--) {
          const e = room.enemies[j];
          if (pr.hitIds.has(e.id)) continue;
          if (Math.hypot(pr.x - e.x, pr.y - e.y) < pr.radius + e.radius) {
            pr.hitIds.add(e.id);
            const kMult = this.heroClass.id === 'warrior' ? 120 : 55;
            const len = Math.hypot(pr.vx, pr.vy) || 1;
            const preHp = e.hp;
            const rawHitDmg = pr.isArcaneRing ? pr.damage * 0.45 : pr.damage;
            const hitDmg = this.applySkillCastDiminishing(pr.skillCastId, e.id, rawHitDmg);
            const landed = this.damageEnemy(
              e,
              hitDmg,
              (pr.vx / len) * kMult,
              (pr.vy / len) * kMult,
              true,
              pr.pierce,
              pr.x - (pr.vx / len) * 14,
              pr.y - (pr.vy / len) * 14
            );

            if (landed) {
              pr.landedHit = true;
              if (pr.trackDeadEye) p.deadEyeStacks = Math.min(10, p.deadEyeStacks + 1);
              if (pr.chill) e.chillTimer = Math.max(e.chillTimer, 1.5);
              if (pr.burn) e.burnTimer = Math.max(e.burnTimer, 3.0);
              if (p.scarabSwarm && !pr.isScarab && Math.random() < 0.4) {
                this.spawnHomingScarab(pr.x, pr.y, Math.max(1.2, pr.damage * 0.65));
              }
              if (pr.isLobbedCluster) {
                this.burstLobbedCluster(pr, e.id);
              }
              if (pr.crit) {
                this.addText(e.x, e.y - 22, 'CRIT!', '#fef08a');
                if (p.freezeOnCrit) {
                  e.chillTimer = Math.max(e.chillTimer, 3.0);
                  e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.45 : 1.45);
                  this.spawnParticles(e.x, e.y, '#67e8f9', 8, 105);
                }
              }

              // Prismatic Splitter: shatter into 2 angled secondary shard projectiles!
              if (p.splitOnHit && !pr.isSplitShard) {
                const baseAng = Math.atan2(pr.vy, pr.vx);
                for (const off of [-0.46, 0.46]) {
                  this.spawnPlayerProjectile(pr.x, pr.y, baseAng + off, pr.damage * 0.52, p.range * 0.6, false, false, 1.75, {
                    isSplitShard: true,
                    excludeEnemyId: e.id,
                  });
                }
              }

              // Volatile Explosive Shot: fiery AoE blast!
              if (pr.explosive) {
                this.spawnParticles(pr.x, pr.y, '#f97316', 18, 165);
                sfx.bombBlast();
                for (const near of room.enemies) {
                  if (near.id !== e.id && Math.hypot(near.x - pr.x, near.y - pr.y) < 74) {
                    this.damageEnemy(near, pr.damage * 0.85, 0, 0, false, true);
                    near.burnTimer = Math.max(near.burnTimer, 3.0);
                  }
                }
              }

              if (pr.chainLightning) {
                const jumps = this.forgedArtifact?.id === 'thunderfury' ? 2 : 1;
                let prev = e;
                for (let jIdx = 0; jIdx < jumps; jIdx++) {
                  const chainTarget = this.findNearestEnemy(prev.x, prev.y, room, prev.id);
                  if (chainTarget && Math.hypot(chainTarget.x - prev.x, chainTarget.y - prev.y) < 215) {
                    this.damageEnemy(chainTarget, pr.damage * (jumps === 2 ? 0.62 : 0.5), 0, 0, false, true);
                    this.arcs.push({ x1: prev.x, y1: prev.y, x2: chainTarget.x, y2: chainTarget.y, life: 0.18, color: '#38bdf8' });
                    prev = chainTarget;
                  } else break;
                }
              }

              if (e.hp <= 0) {
                this.handleEnemyKilled(e, room);
                room.enemies.splice(j, 1);
                if (pr.overkillCarry && hitDmg > preHp) {
                  pr.damage = Math.max(0.8, hitDmg - preHp);
                  continue;
                }
              }
            }
            if ((!pr.pierce && !pr.isArcaneRing) || !landed) {
              remove = true;
              break;
            }
          }
        }
      } else if (!remove && !pr.fromPlayer) {
        const distToPlayer = Math.hypot(pr.x - p.x, pr.y - p.y);
        // Active Class Dash Perfect-Dodge Graze (PARRIED! / EVADED!) -> Guaranteed 2.25x next-shot Crit!
        if (p.dashTimer > 0 && !p.dashParriedThisDash && distToPlayer < pr.radius + p.radius + 14) {
          p.dashParriedThisDash = true;
          p.parryCritReady = true;
          this.totalParries += 1;
          this.hitStopTimer = Math.max(this.hitStopTimer, 0.028);
          sfx.parryClang();
          this.spawnParticles(pr.x, pr.y, '#fef08a', 18, 175);
          const isMelee =
            this.heroClass.id === 'warrior' ||
            this.heroClass.id === 'paladin' ||
            this.heroClass.id === 'rogue' ||
            this.heroClass.id === 'kage';
          this.addText(p.x, p.y - 34, isMelee ? 'PARRIED! CRIT READY!' : 'EVADED! CRIT READY!', '#fef08a');
          remove = true;
          this.emitHud();
        } else if (distToPlayer < pr.radius + p.radius - 2) {
          this.hurtPlayer(Math.max(1, Math.round(pr.damage)));
          if (pr.hookSourceId) {
            const hooker = room.enemies.find((en) => en.id === pr.hookSourceId);
            if (hooker) {
              const hx = hooker.x - p.x;
              const hy = hooker.y - p.y;
              const hd = Math.hypot(hx, hy) || 1;
              this.safeBlinkPlayer(hx / hd, hy / hd, Math.min(115, hd * 0.55), room);
              this.addText(p.x, p.y - 26, 'HOOKED!', '#fb923c');
            }
          }
          remove = true;
        }
      }

      if (remove && pr.dropsWeb) {
        this.tempPuddles.push({ x: pr.x, y: pr.y, radius: 42, life: 6.0, maxLife: 6.0, color: 'rgba(226, 232, 240, 0.45)', web: true });
      }
      if (remove && pr.trackDeadEye && !pr.landedHit) {
        p.deadEyeStacks = 0;
      }
      if (remove) this.projectiles.splice(i, 1);
    }
  }

  private burstLobbedCluster(pr: Projectile, excludeEnemyId?: number): void {
    this.spawnParticles(pr.x, pr.y, pr.color, 12, 130);
    for (let k = 0; k < 5; k++) {
      const ang = (Math.PI * 2 * k) / 5 + Math.random() * 0.35;
      this.spawnPlayerProjectile(pr.x, pr.y, ang, pr.damage * 0.44, this.player.range * 0.55, false, false, 1.75, {
        isSplitShard: true,
        excludeEnemyId,
      });
    }
  }

  private isManualPickup(kind: RoomPickup['kind']): boolean {
    return (
      kind === 'relic' ||
      kind === 'trinket' ||
      kind === 'consumable' ||
      kind === 'deal_old_god' ||
      kind === 'deal_cathedral' ||
      kind === 'enchant_anvil' ||
      kind === 'world_buff_shrine' ||
      kind === 'darkmoon_wheel' ||
      kind === 'reforge_altar' ||
      kind === 'rescue_cage' ||
      kind === 'gather_node' ||
      kind === 'locked_chest' ||
      kind === 'arcane_tome' ||
      kind === 'switch_plate' ||
      kind === 'artifact_part' ||
      kind === 'training_spec' ||
      kind === 'sayge_fortune' ||
      kind === 'blood_altar' ||
      kind === 'boss_rush_relic' ||
      kind === 'slot_machine' ||
      kind === 'shell_beggar' ||
      kind === 'bedroom_bed' ||
      kind === 'dice_floor' ||
      kind === 'red_chest' ||
      kind === 'gold_chest' ||
      kind === 'challenge_reward' ||
      kind.startsWith('shop_')
    );
  }

  private findHoveredPickup(room: FloorRoom): RoomPickup | null {
    if (!this.mouseInCanvas) return null;
    let best: RoomPickup | null = null;
    let bestDist = 42;
    for (const pk of room.pickups) {
      const cy = this.isManualPickup(pk.kind) ? pk.y - 8 : pk.y;
      const d = Math.hypot(this.mouseX - pk.x, this.mouseY - cy);
      if (d < bestDist) {
        bestDist = d;
        best = pk;
      }
    }
    return best;
  }

  private findNearbyManualPickup(room: FloorRoom): RoomPickup | null {
    const p = this.player;
    const hovered = this.findHoveredPickup(room);
    if (hovered && this.isManualPickup(hovered.kind) && Math.hypot(p.x - hovered.x, p.y - hovered.y) <= 74) {
      return hovered;
    }
    let best: RoomPickup | null = null;
    let bestDist = 68;
    for (const pk of room.pickups) {
      if (!this.isManualPickup(pk.kind)) continue;
      const d = Math.hypot(p.x - pk.x, p.y - pk.y);
      if (d < bestDist) {
        bestDist = d;
        best = pk;
      }
    }
    return best;
  }

  private isInCombat(room: FloorRoom): boolean {
    return !room.cleared && room.enemies.some((e) => !e.isDummy);
  }

  private findActiveTooltipPickup(room: FloorRoom): RoomPickup | null {
    if (this.isInCombat(room)) return null;
    const hovered = this.findHoveredPickup(room);
    if (hovered) return hovered;
    return this.findNearbyManualPickup(room);
  }

  private getActivePortals(room: FloorRoom): FloorPortal[] {
    if (!room.portalOpen) return [];
    const isMoltenCore = this.floorIndex === 7;
    const isFloor9 = this.floorIndex === 8;
    const portals: FloorPortal[] = [];

    if (room.isDarkmoonPocket) {
      const nextFloor = DUNGEON_FLOORS[this.floorIndex + 1];
      portals.push({
        id: 9012,
        x: STAGE_W / 2,
        y: STAGE_H / 2 - 78,
        color: '#c084fc',
        secondaryColor: '#fef08a',
        label: nextFloor ? `CONTINUE TO FLOOR ${nextFloor.roman}` : 'LEAVE DARKMOON FAIRE',
        sublabel: nextFloor ? `Depart the Faire & descend to ${nextFloor.name}` : 'Return to your descent',
        isRarePortal: true,
        action: 'descend_after_darkmoon',
      });
      return portals;
    }

    if (room.isBossRushArena) {
      const nextFloor = DUNGEON_FLOORS[this.floorIndex + 1];
      portals.push({
        id: 9013,
        x: STAGE_W / 2,
        y: STAGE_H / 2 - 14,
        color: '#facc15',
        secondaryColor: '#fef08a',
        label: nextFloor ? `FLOOR ${nextFloor.roman}: ${nextFloor.name.toUpperCase()}` : 'CONTINUE DESCENT',
        sublabel: 'Claim your Gurubashi glory & continue descending!',
        isRarePortal: true,
        action: 'descend_main',
      });
      return portals;
    }

    if (isMoltenCore && room.naxxPortalOpen) {
      const py = STAGE_H / 2 - 26;
      portals.push(
        {
          id: 9001,
          x: STAGE_W / 2 - 270,
          y: py,
          color: '#f97316',
          secondaryColor: '#fde047',
          label: 'CLAIM VICTORY',
          sublabel: 'Complete Run & Claim Molten Core Glory',
          action: 'victory_mc',
        },
        {
          id: 9002,
          x: STAGE_W / 2 - 135,
          y: py,
          color: '#22d3ee',
          secondaryColor: '#818cf8',
          label: 'NAXXRAMAS (IX)',
          sublabel: "Secret Dread Necropolis — Boss: Kel'Thuzad",
          isRarePortal: true,
          action: 'descend_naxx',
        },
        {
          id: 9003,
          x: STAGE_W / 2,
          y: py,
          color: '#f59e0b',
          secondaryColor: '#ef4444',
          label: "ONYXIA'S LAIR",
          sublabel: 'Endgame Raid Superboss — Black Dragonflight',
          isRarePortal: true,
          action: 'descend_onyxia',
        },
        {
          id: 9004,
          x: STAGE_W / 2 + 135,
          y: py,
          color: '#c084fc',
          secondaryColor: '#4ade80',
          label: "AHN'QIRAJ (C'THUN)",
          sublabel: "Endgame Raid Superboss — Old God of Ahn'Qiraj",
          isRarePortal: true,
          action: 'descend_cthun',
        },
        {
          id: 9014,
          x: STAGE_W / 2 + 270,
          y: py,
          color: '#e11d48',
          secondaryColor: '#facc15',
          label: `MAW LOOP +${this.loopCount + 1}`,
          sublabel: 'Endless Victory Lap: Keep your full build, scale enemies & earn +35% Renown!',
          isRarePortal: true,
          action: 'endless_loop',
        }
      );
    } else if (isFloor9 && room.loopPortalOpen) {
      const vicLabel =
        this.activeRaidLair === 'onyxia'
          ? 'CLAIM ONYXIA VICTORY'
          : this.activeRaidLair === 'cthun'
          ? "CLAIM C'THUN VICTORY"
          : 'CLAIM NECROPOLIS VICTORY';
      portals.push(
        {
          id: 9005,
          x: STAGE_W / 2 - 120,
          y: STAGE_H / 2 - 14,
          color: '#22d3ee',
          secondaryColor: '#fef08a',
          label: vicLabel,
          sublabel: 'Conclude your Legendary Raid Victory',
          action: 'victory_raid',
        },
        {
          id: 9006,
          x: STAGE_W / 2 + 120,
          y: STAGE_H / 2 - 14,
          color: '#e11d48',
          secondaryColor: '#facc15',
          label: `MAW LOOP +${this.loopCount + 1}`,
          sublabel: 'Endless Victory Lap: Carry your full build into harder Endless Floors (+35% Renown)!',
          isRarePortal: true,
          action: 'endless_loop',
        }
      );
    } else {
      const isFinal = this.floorIndex >= 8;
      const nextFloor = DUNGEON_FLOORS[this.floorIndex + 1];
      const altNext = room.altPortalOpen ? ALT_DUNGEON_FLOORS[this.floorIndex + 2] : undefined;

      const list: Omit<FloorPortal, 'x' | 'y'>[] = [];
      if (altNext && nextFloor) {
        list.push(
          {
            id: 9007,
            color: nextFloor.accentColor,
            secondaryColor: '#fef08a',
            label: `MAIN: ${nextFloor.name.toUpperCase()}`,
            sublabel: `Floor ${nextFloor.roman} — Boss: ${nextFloor.boss.name}`,
            action: 'descend_main',
          },
          {
            id: 9008,
            color: altNext.accentColor,
            secondaryColor: '#5eead4',
            label: `ALT: ${altNext.name.toUpperCase()}`,
            sublabel: `Floor ${altNext.roman} Alt Branch — Boss: ${altNext.boss.name}`,
            isRarePortal: true,
            action: 'descend_alt',
          }
        );
      } else {
        const label = isFinal
          ? 'CLAIM NECROPOLIS VICTORY'
          : isMoltenCore
          ? 'CLAIM VICTORY'
          : this.floorIndex === 0 && !this.player.activeSpec
          ? 'CHOOSE SPEC & DESCEND'
          : `FLOOR ${nextFloor.roman}: ${nextFloor.name.toUpperCase()}`;
        const sublabel = isFinal
          ? 'Complete your victorious run'
          : isMoltenCore
          ? 'Complete Molten Core run'
          : this.floorIndex === 0 && !this.player.activeSpec
          ? `Pick your Specialization & enter ${nextFloor.name}`
          : `Draft a Dungeon Talent & descend to ${nextFloor.name}`;
        list.push({
          id: 9009,
          color: isFinal ? '#22d3ee' : nextFloor?.accentColor ?? '#67f5ea',
          secondaryColor: '#fef08a',
          label,
          sublabel,
          action: isFinal ? 'victory_raid' : isMoltenCore ? 'victory_mc' : 'descend_main',
        });
      }

      if (room.bossRushPortalOpen) {
        list.push({
          id: 9010,
          color: '#f59e0b',
          secondaryColor: '#ef4444',
          label: 'GURUBASHI BOSS RUSH',
          sublabel: 'Rare Timed Gate: Pick 1 of 4 Free Relics & survive 3 Double-Boss waves for a Legendary!',
          isRarePortal: true,
          action: 'enter_boss_rush',
        });
      }
      if (room.darkmoonPortalOpen) {
        list.push({
          id: 9011,
          color: '#c084fc',
          secondaryColor: '#f472b6',
          label: 'DARKMOON FAIRE',
          sublabel: "Rare Portal: Visit Sayge's Fortune, Goblin Prize Wheel & Spirit Healer Blood Altar!",
          isRarePortal: true,
          action: 'enter_darkmoon',
        });
      }

      const spacing = list.length >= 3 ? 210 : 225;
      const startX = STAGE_W / 2 - ((list.length - 1) * spacing) / 2;
      list.forEach((item, idx) => {
        portals.push({
          ...item,
          x: Math.round(startX + idx * spacing),
          y: STAGE_H / 2 - 14,
        });
      });
    }
    return portals;
  }

  private findHoveredPortal(room: FloorRoom): FloorPortal | null {
    if (!this.mouseInCanvas || !room.portalOpen) return null;
    for (const pt of this.getActivePortals(room)) {
      if (Math.hypot(this.mouseX - pt.x, this.mouseY - pt.y) < 48) return pt;
    }
    return null;
  }

  private findNearbyPortal(room: FloorRoom): FloorPortal | null {
    if (!room.portalOpen) return null;
    const p = this.player;
    const hovered = this.findHoveredPortal(room);
    if (hovered && Math.hypot(p.x - hovered.x, p.y - hovered.y) <= 64) return hovered;
    let best: FloorPortal | null = null;
    let bestDist = 62;
    for (const pt of this.getActivePortals(room)) {
      const d = Math.hypot(p.x - pt.x, p.y - pt.y);
      if (d < bestDist) {
        bestDist = d;
        best = pt;
      }
    }
    return best;
  }

  private enterPortal(portal: FloorPortal): void {
    switch (portal.action) {
      case 'victory_mc':
        this.finishVictory(false);
        break;
      case 'victory_raid':
        this.finishVictory(true);
        break;
      case 'endless_loop':
        this.startEndlessLoop();
        break;
      case 'descend_naxx':
        this.pendingAltPath = false;
        this.pendingRaidLair = 'none';
        this.pendingTalents = rollTalentChoices(this.heroClass.id, this.pickedTalentIds);
        this.outcome = 'talent_draft';
        this.keys.clear();
        this.mouseDown = false;
        sfx.secretReveal();
        this.emitHud();
        break;
      case 'descend_onyxia':
        this.pendingAltPath = false;
        this.pendingRaidLair = 'onyxia';
        this.pendingTalents = rollTalentChoices(this.heroClass.id, this.pickedTalentIds);
        this.outcome = 'talent_draft';
        this.keys.clear();
        this.mouseDown = false;
        sfx.secretReveal();
        this.emitHud();
        break;
      case 'descend_cthun':
        this.pendingAltPath = false;
        this.pendingRaidLair = 'cthun';
        this.pendingTalents = rollTalentChoices(this.heroClass.id, this.pickedTalentIds);
        this.outcome = 'talent_draft';
        this.keys.clear();
        this.mouseDown = false;
        sfx.secretReveal();
        this.emitHud();
        break;
      case 'descend_alt':
        this.pendingAltPath = true;
        this.pendingRaidLair = 'none';
        this.openFloorTransitionModal();
        break;
      case 'enter_boss_rush': {
        const brRoom = buildGurubashiBossRushRoom(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id);
        this.rooms = new Map([[this.keyOf(START_GX, START_GY), brRoom]]);
        this.currentGx = START_GX;
        this.currentGy = START_GY;
        this.player.x = STAGE_W / 2;
        this.player.y = FLOOR_BOTTOM - 54;
        this.clearRoomEntities();
        this.roomFade = 0.85;
        this.triggerCinematicRumble(9, 0.9, '#f59e0b', 0.44, [{ x: STAGE_W / 2, y: STAGE_H / 2, color: '#f59e0b' }], true);
        this.relicBanner = 'GURUBASHI ARENA! PICK 1 OF 4 FREE RELICS TO START BOSS RUSH!';
        this.relicBannerTimer = 4.6;
        this.emitHud();
        break;
      }
      case 'enter_darkmoon': {
        const dmfRoom = buildDarkmoonPocketRoom(this.runConfig);
        this.rooms = new Map([[this.keyOf(START_GX, START_GY), dmfRoom]]);
        this.currentGx = START_GX;
        this.currentGy = START_GY;
        this.player.x = STAGE_W / 2;
        this.player.y = FLOOR_BOTTOM - 54;
        this.clearRoomEntities();
        this.roomFade = 0.85;
        this.triggerCinematicRumble(7.5, 0.85, '#c084fc', 0.42, [{ x: STAGE_W / 2, y: STAGE_H / 2, color: '#c084fc' }], true);
        this.relicBanner = 'WELCOME TO THE DARKMOON FAIRE! VISIT SAYGE, WHEEL & BLOOD ALTAR!';
        this.relicBannerTimer = 4.6;
        this.emitHud();
        break;
      }
      case 'descend_after_darkmoon':
      case 'descend_main':
      default:
        this.pendingAltPath = false;
        this.pendingRaidLair = 'none';
        this.openFloorTransitionModal();
        break;
    }
  }

  private interactNearbyPickup(): void {
    const room = this.currentRoom();
    const pk = this.findNearbyManualPickup(room);
    if (!pk) {
      const portal = this.findNearbyPortal(room);
      if (portal) this.enterPortal(portal);
      return;
    }
    const idx = room.pickups.indexOf(pk);
    if (idx < 0) return;
    const p = this.player;

    if (pk.kind === 'relic' && pk.relic) {
      if (pk.relic.itemType === 'active') {
        const { prevItem, prevCharge } = this.equipActiveRelic(pk.relic, pk.value);
        if (prevItem) {
          pk.relic = prevItem;
          pk.value = prevCharge;
        } else {
          room.pickups.splice(idx, 1);
        }
      } else {
        this.grantRelic(pk.relic);
        room.pickups.splice(idx, 1);
      }
      this.emitHud();
    } else if (pk.kind === 'artifact_part' && pk.artifactId) {
      const art = ARTIFACT_MAP[pk.artifactId];
      const nextCount = (this.artifactParts[art.id] ?? 0) + 1;
      this.artifactParts[art.id] = nextCount;
      room.pickups.splice(idx, 1);
      if (nextCount >= 2 && !this.forgedArtifact) {
        this.forgedArtifact = art;
        this.applyEffects(art.effects);
        p.dingFlashTimer = 1.25;
        sfx.legendaryBeam();
        sfx.secretReveal();
        this.spawnParticles(p.x, p.y, art.color, 44, 230);
        this.relicBanner = `ARTIFACT FORGED: ${art.name.toUpperCase()}!!`;
        this.relicBannerTimer = 5.2;
        this.addText(p.x, p.y - 46, `FORGED: ${art.shortName.toUpperCase()}!!`, art.color);
      } else {
        sfx.legendaryBeam();
        this.spawnParticles(p.x, p.y, art.color, 26, 170);
        this.relicBanner = `ARTIFACT QUEST (1/2): ${art.part1Name.toUpperCase()} — FIND ${art.part2Name.toUpperCase()}!`;
        this.relicBannerTimer = 4.6;
        this.addText(p.x, p.y - 36, `${art.shortName.toUpperCase()} (1/2)!`, art.color);
      }
      this.emitHud();
    } else if (pk.kind === 'training_spec' && pk.specDef) {
      p.activeSpec = pk.specDef;
      p.skillCooldown = 0;
      const relicRange = this.ownedRelics.reduce((sum, r) => sum + (r.effects.rangeFlat ?? 0), 0);
      p.range = Math.max(80, this.heroClass.stats.range + relicRange + (pk.specDef.effects.rangeFlat ?? 0));
      sfx.unlockFanfare();
      this.spawnParticles(p.x, p.y, pk.specDef.color, 24, 160);
      this.relicBanner = `TRAINING SPEC EQUIPPED: ${pk.specDef.name.toUpperCase()} — PRESS [SPACE] TO TEST!`;
      this.relicBannerTimer = 3.6;
      this.addText(p.x, p.y - 32, `SPEC: ${pk.specDef.name.toUpperCase()}!`, pk.specDef.color);
      this.emitHud();
    } else if (pk.kind === 'trinket' && pk.trinket) {
      p.trinket = pk.trinket;
      p.trinketCharge = pk.trinket.roomCharges;
      sfx.unlockFanfare();
      this.relicBanner = `TRINKET EQUIPPED: ${pk.trinket.name.toUpperCase()} [${formatKeyCode(saveStore.getData().settings.keybinds.trinket)}]`;
      this.relicBannerTimer = 3.6;
      room.pickups.splice(idx, 1);
      this.emitHud();
    } else if (pk.kind === 'consumable' && pk.consumable) {
      p.consumable = pk.consumable;
      sfx.pickup();
      this.relicBanner = `CONSUMABLE: ${pk.consumable.name.toUpperCase()} [${formatKeyCode(saveStore.getData().settings.keybinds.consumable)}]`;
      this.relicBannerTimer = 3.2;
      room.pickups.splice(idx, 1);
      this.emitHud();
    } else if (pk.kind === 'enchant_anvil' && pk.enchant) {
      const cost = pk.cost ?? pk.enchant.cost;
      if (p.gold < cost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, `NEED ${cost}g!`, '#ef4444');
        return;
      }
      p.gold -= cost;
      saveStore.recordStat('goldSpent', cost);
      if (p.shopCashback) {
        const rebate = Math.max(1, Math.round(cost * 0.25));
        p.gold += rebate;
        this.addText(pk.x, pk.y - 38, `CARTEL CASHBACK +${rebate}g!`, '#facc15');
      }
      p.weaponEnchant = pk.enchant;
      this.applyEffects(pk.enchant.effects);
      sfx.secretReveal();
      this.spawnParticles(p.x, p.y, pk.enchant.color, 26, 175);
      this.relicBanner = `${pk.enchant.name.toUpperCase()} APPLIED!`;
      this.relicBannerTimer = 3.8;
      room.pickups = room.pickups.filter((o) => o.kind !== 'enchant_anvil');
      this.emitHud();
    } else if (pk.kind === 'world_buff_shrine' && pk.worldBuff) {
      const bonusHits =
        (this.runConfig.challengeId === 'chal_ironman' ? 0 : saveStore.getUpgradeRank('world_buff_guard')) +
        (this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('zandalar_tribe') >= 2 ? 1 : 0);
      const totalHits = this.runConfig.curses?.includes('curse_fragile') ? 1 : pk.worldBuff.maxHits + bonusHits;
      if (!p.worldBuffs.some((w) => w.def.id === pk.worldBuff!.id)) {
        p.worldBuffs.push({ def: pk.worldBuff, hitsLeft: totalHits });
      } else {
        const ex = p.worldBuffs.find((w) => w.def.id === pk.worldBuff!.id)!;
        ex.hitsLeft = totalHits;
      }
      sfx.secretReveal();
      this.spawnParticles(p.x, p.y, pk.worldBuff.color, 30, 190);
      this.relicBanner = `WORLD BUFF: ${pk.worldBuff.name.toUpperCase()}!`;
      this.relicBannerTimer = 4.2;
      room.pickups.splice(idx, 1);
      this.emitHud();
    } else if (pk.kind === 'sayge_fortune') {
      room.pickups.splice(idx, 1);
      this.keys.clear();
      this.mouseDown = false;
      const pair = gameRng.next() < 0.5 ? [SAYGE_FORTUNES[0], SAYGE_FORTUNES[1]] : [SAYGE_FORTUNES[2], SAYGE_FORTUNES[3]];
      this.pendingSaygeChoices = pair;
      this.outcome = 'sayge_fortune';
      sfx.secretReveal();
      this.emitHud();
    } else if (pk.kind === 'blood_altar') {
      if (this.runConfig.challengeId === 'chal_hardcore') {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, 'HARDCORE: CANNOT SACRIFICE!', '#ef4444');
        return;
      }
      if (p.hp <= 1) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, 'NOT ENOUGH HEALTH!', '#ef4444');
        return;
      }
      p.hp -= 1;
      const left = (pk.usesLeft ?? 3) - 1;
      pk.usesLeft = left;
      sfx.dealPact();
      this.spawnParticles(pk.x, pk.y, '#e11d48', 22, 165);
      if (left <= 0) {
        room.pickups.splice(idx, 1);
        const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, undefined, this.getPoolOpts('treasure'));
        room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: rel, bobPhase: 0 });
        this.grantDarkmoonCard();
        this.addText(pk.x, pk.y - 32, 'BLOOD ALTAR REWARD: RELIC + CARD!', '#e11d48');
      } else {
        p.gold += 3;
        if (gameRng.next() < 0.35) {
          this.bankReagent('arcaneDust', 1, pk.x, pk.y - 18);
        }
        this.addText(pk.x, pk.y - 28, 'BLOOD SACRIFICE: +3g!', '#f43f5e');
      }
      this.emitHud();
    } else if (pk.kind === 'boss_rush_relic' && pk.relic) {
      this.grantRelic(pk.relic);
      room.pickups = room.pickups.filter((other) => other.kind !== 'boss_rush_relic');
      this.spawnGurubashiBossWave(room, 1);
      this.emitHud();
    } else if (pk.kind === 'challenge_reward' && pk.relic) {
      this.grantRelic(pk.relic);
      room.pickups.splice(idx, 1);
      room.challengeStarted = true;
      room.cleared = false;
      room.challengeWave = 0;
      sfx.bossIntro();
      this.spawnNextChallengeWave(room);
      this.emitHud();
    } else if (pk.kind === 'slot_machine') {
      const cost = pk.cost ?? 1;
      if (p.gold < cost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, `NEED ${cost}g!`, '#ef4444');
        return;
      }
      p.gold -= cost;
      saveStore.recordStat('goldSpent', cost);
      pk.usesLeft = (pk.usesLeft ?? 10) - 1;
      sfx.click();
      const roll = gameRng.next();
      if (roll < 0.24) {
        this.addText(pk.x, pk.y - 28, 'NO MATCH...', '#94a3b8');
      } else if (roll < 0.5) {
        const payout = roll < 0.36 ? 2 : 4;
        p.gold += payout;
        sfx.pickup();
        this.addText(pk.x, pk.y - 28, `SLOTS WIN: +${payout}g!`, '#facc15');
      } else if (roll < 0.66) {
        room.pickups.push({ id: nextGenId(), x: pk.x + (gameRng.next() - 0.5) * 44, y: pk.y + 40, kind: 'heart', value: 2, bobPhase: 0 });
        sfx.pickup();
        this.addText(pk.x, pk.y - 28, 'SLOTS: RED HEART!', '#f87171');
      } else if (roll < 0.8) {
        room.pickups.push({ id: nextGenId(), x: pk.x + (gameRng.next() - 0.5) * 44, y: pk.y + 40, kind: 'bomb', value: 1, bobPhase: 0 });
        sfx.pickup();
        this.addText(pk.x, pk.y - 28, 'SLOTS: +1 BOMB!', '#fb923c');
      } else if (roll < 0.9) {
        room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y + 44, kind: 'consumable', consumable: rollConsumable(p.consumable?.id), bobPhase: 0 });
        sfx.secretReveal();
        this.addText(pk.x, pk.y - 28, 'SLOTS: RAID POTION!', '#4ade80');
      } else if (roll < 0.95) {
        this.zones.push({ x: pk.x, y: pk.y + 30, radius: 74, timer: 1.0, maxTimer: 1.0, kind: 'bomb', color: '#ef4444' });
        sfx.bombPlace();
        this.addText(pk.x, pk.y - 28, 'TROLL BOMB!!', '#ef4444');
      } else {
        pk.usesLeft = 0;
        const jackpot = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, true, 'secret', this.getPoolOpts('secret'));
        room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y + 24, kind: 'relic', relic: jackpot, bobPhase: 0 });
        sfx.legendaryBeam();
        this.addText(pk.x, pk.y - 34, 'SLOTS JACKPOT!!', '#facc15');
      }
      if ((pk.usesLeft ?? 0) <= 0) {
        this.spawnParticles(pk.x, pk.y, '#f59e0b', 22, 160);
        room.pickups.splice(idx, 1);
      }
      this.emitHud();
    } else if (pk.kind === 'shell_beggar') {
      const cost = pk.cost ?? 2;
      if (p.gold < cost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, `NEED ${cost}g!`, '#ef4444');
        return;
      }
      p.gold -= cost;
      saveStore.recordStat('goldSpent', cost);
      pk.usesLeft = (pk.usesLeft ?? 6) - 1;
      const roll = gameRng.next();
      if (roll < 0.38) {
        sfx.secretReveal();
        if (roll < 0.12) {
          const prize = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, false, 'shop', this.getPoolOpts('shop'));
          room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y + 38, kind: 'relic', relic: prize, bobPhase: 0 });
          this.addText(pk.x, pk.y - 30, 'SHELL GAME GRAND PRIZE!!', '#facc15');
          pk.usesLeft = 0;
        } else if (roll < 0.25) {
          room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y + 38, kind: 'soul_heart', value: 2, bobPhase: 0 });
          this.addText(pk.x, pk.y - 28, 'YOU WIN: SOUL HEART!', '#60a5fa');
        } else {
          room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y + 38, kind: 'bomb', value: 2, bobPhase: 0 });
          this.addText(pk.x, pk.y - 28, 'YOU WIN: 2 BOMBS!', '#fb923c');
        }
      } else {
        sfx.locked();
        this.addText(pk.x, pk.y - 28, 'WRONG SHELL!', '#94a3b8');
      }
      if ((pk.usesLeft ?? 0) <= 0) {
        this.spawnParticles(pk.x, pk.y, '#c084fc', 18, 130);
        room.pickups.splice(idx, 1);
      }
      this.emitHud();
    } else if (pk.kind === 'bedroom_bed') {
      room.pickups.splice(idx, 1);
      sfx.unlockFanfare();
      this.spawnParticles(pk.x, pk.y, '#fef08a', 26, 150);
      if (this.runConfig.challengeId !== 'chal_hardcore' && p.hp < p.maxHp) {
        p.hp = p.maxHp;
        this.relicBanner = 'RESTED IN INNKEEPER BED — FULL RED HEARTS RESTORED!';
      } else {
        p.soulHp = Math.min(12, p.soulHp + 3);
        this.relicBanner = 'RESTED IN INNKEEPER BED — +1.5 SOUL SHIELDS!';
      }
      this.relicBannerTimer = 3.6;
      this.addText(pk.x, pk.y - 28, 'SWEET DREAMS! ♥', '#fef08a');
      this.emitHud();
    } else if (pk.kind === 'dice_floor') {
      const pip = (pk.value ?? room.diceNumber ?? 4) as 1 | 2 | 3 | 4 | 5 | 6;
      room.pickups.splice(idx, 1);
      room.diceUsed = true;
      this.triggerDiceRoomEffect(room, pip);
      this.emitHud();
    } else if (pk.kind === 'red_chest') {
      this.openRedChest(pk, idx, room);
    } else if (pk.kind === 'gold_chest') {
      this.openGoldChest(pk, idx, room);
    } else if (pk.kind === 'darkmoon_wheel') {
      const cost = pk.cost ?? 9;
      if (p.gold < cost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, `NEED ${cost}g!`, '#ef4444');
        return;
      }
      p.gold -= cost;
      saveStore.recordStat('goldSpent', cost);
      if (p.shopCashback) {
        const rebate = Math.max(1, Math.round(cost * 0.25));
        p.gold += rebate;
        this.addText(pk.x, pk.y - 38, `CARTEL CASHBACK +${rebate}g!`, '#facc15');
      }
      const usesLeft = (pk.usesLeft ?? 1) - 1;
      pk.usesLeft = usesLeft;
      if (usesLeft <= 0) room.pickups.splice(idx, 1);
      const roll = gameRng.next();
      sfx.secretReveal();
      if (roll < 0.28) {
        const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, undefined, this.getPoolOpts('treasure'));
        room.pickups.push({ id: nextGenId(), x: pk.x + (usesLeft > 0 ? 48 : 0), y: pk.y - 24, kind: 'relic', relic: rel, bobPhase: 0 });
        this.addText(pk.x, pk.y - 30, 'DARKMOON PRIZE: CLASS RELIC!', '#c084fc');
      } else if (roll < 0.54) {
        this.grantDarkmoonCard();
      } else if (roll < 0.78) {
        const wb = gameRng.pick(WORLD_BUFFS);
        const bonusHits = this.runConfig.challengeId === 'chal_ironman' ? 0 : saveStore.getUpgradeRank('world_buff_guard');
        const totalHits = this.runConfig.curses?.includes('curse_fragile') ? 1 : wb.maxHits + bonusHits;
        p.worldBuffs.push({ def: wb, hitsLeft: totalHits });
        this.relicBanner = `DARKMOON FORTUNE: ${wb.name.toUpperCase()}!`;
        this.relicBannerTimer = 4.0;
      } else {
        p.gold += 5;
        p.bombs += 1;
        if (gameRng.next() < 0.4) {
          p.consumable = rollConsumable(p.consumable?.id);
          this.addText(pk.x, pk.y - 30, 'DARKMOON JACKPOT! +5g +POTION!', '#facc15');
        } else {
          this.addText(pk.x, pk.y - 30, 'DARKMOON JACKPOT! +5g +1 BOMB!', '#facc15');
        }
      }
      this.emitHud();
    } else if (pk.kind === 'reforge_altar') {
      room.pickups.splice(idx, 1);
      sfx.secretReveal();
      const fresh = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, undefined, this.getPoolOpts('treasure'));
      if (this.ownedRelics.length > 0) {
        const old = this.ownedRelics.pop()!;
        this.addText(pk.x, pk.y - 34, `REFORGED ${old.name.toUpperCase()}!`, '#c084fc');
      } else {
        this.addText(pk.x, pk.y - 34, 'ARCANE REFORGE GIFT!', '#c084fc');
      }
      room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: fresh, bobPhase: 0 });
      this.emitHud();
    } else if (pk.kind === 'rescue_cage') {
      if (!room.cleared) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, 'DEFEAT GUARDS FIRST!', '#f87171');
        return;
      }
      room.pickups.splice(idx, 1);
      sfx.unlockFanfare();
      this.companions.push({
        kind: 'ally_npc',
        x: pk.x,
        y: pk.y,
        vx: 0,
        vy: 0,
        attackTimer: 0.3,
        life: -1,
        frenzyTimer: 0,
        label: pk.allyName ?? 'Guild Ally',
      });
      room.pickups.push(
        { id: nextGenId(), x: pk.x + 20, y: pk.y + 12, kind: 'gold', value: 6, bobPhase: 1 },
        ...(gameRng.next() < 0.25
          ? [{ id: nextGenId(), x: pk.x - 24, y: pk.y + 12, kind: 'consumable' as const, consumable: rollConsumable(p.consumable?.id), bobPhase: 0 }]
          : [{ id: nextGenId(), x: pk.x - 24, y: pk.y + 12, kind: 'bomb' as const, value: 1, bobPhase: 0 }])
      );
      this.relicBanner = `${(pk.allyName ?? 'ALLY').toUpperCase()} JOINS YOUR PARTY FOR THIS FLOOR!`;
      this.relicBannerTimer = 4.0;
      this.emitHud();
    } else if (pk.kind === 'gather_node') {
      const rId: ReagentId = pk.nodeKind === 'herb' ? 'blackLotus' : pk.nodeKind === 'crystal' ? 'arcaneDust' : 'thoriumOre';
      const cenarionHerb = this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('cenarion_circle') >= 2;
      const bonus =
        (rId === 'blackLotus' && (this.hasCraft('alch_herbalist_satchel') || cenarionHerb) && gameRng.next() < 0.25) ||
        (rId === 'thoriumOre' && this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('thorium_brotherhood') >= 2 && gameRng.next() < 0.25)
          ? 1
          : 0;
      sfx.pickup();
      this.spawnParticles(pk.x, pk.y, REAGENT_META[rId].color, 16, 120);
      this.bankReagent(rId, 1 + bonus, pk.x, pk.y);
      room.pickups.splice(idx, 1);
      this.emitHud();
    } else if (pk.kind === 'locked_chest') {
      const canLockpick = this.heroClass.id === 'rogue' || this.heroClass.id === 'kage';
      if (canLockpick) {
        this.openIronboundChest(pk, idx, room, 'LOCKPICKED FREE!');
      } else if (p.bombs > 0) {
        p.bombs -= 1;
        this.openIronboundChest(pk, idx, room, 'CHEST CRACKED (-1 BOMB)!');
      } else {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, 'NEED 1 BOMB (OR ROGUE)!', '#ef4444');
      }
    } else if (pk.kind === 'arcane_tome') {
      room.pickups.splice(idx, 1);
      sfx.unlockFanfare();
      const bookRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, false, 'library', this.getPoolOpts('library'));
      room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: bookRelic, bobPhase: 0 });
      this.addText(pk.x, pk.y - 26, `LIBRARY TOME: ${bookRelic.name.toUpperCase()}!`, '#38bdf8');
      this.emitHud();
    } else if (pk.kind === 'switch_plate') {
      room.pickups.splice(idx, 1);
      room.spikesDisabled = true;
      sfx.roomClear();
      this.addText(pk.x, pk.y - 24, 'SPIKE TRAPS DISABLED! +2g', '#4ade80');
      p.gold += 2;
      this.emitHud();
    } else if (pk.kind === 'shop_craft') {
      const goldCost = pk.cost ?? 14;
      if (p.gold < goldCost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, `NEED ${goldCost}g!`, '#ef4444');
        return;
      }
      p.gold -= goldCost;
      saveStore.recordStat('goldSpent', goldCost);
      p.damage += 0.7;
      p.bombs += 1;
      sfx.secretReveal();
      this.spawnParticles(p.x, p.y, '#facc15', 22, 160);
      this.addText(p.x, p.y - 26, 'FIELD SHARPENING: +0.7 DMG & +1 BOMB!', '#facc15');
      room.pickups.splice(idx, 1);
      this.emitHud();
    } else if (pk.kind === 'deal_cathedral' && pk.relic) {
      saveStore.recordStat('dealsMade', 1);
      if (pk.relic.itemType === 'active') {
        const { prevItem, prevCharge } = this.equipActiveRelic(pk.relic, pk.value);
        if (prevItem) {
          pk.kind = 'relic';
          pk.relic = prevItem;
          pk.value = prevCharge;
        } else {
          room.pickups.splice(idx, 1);
        }
      } else {
        this.grantRelic(pk.relic);
        room.pickups.splice(idx, 1);
      }
      this.emitHud();
    } else if (pk.kind === 'deal_old_god' && pk.relic) {
      const containerCost = (pk.heartCost ?? 1) * 2;
      if (p.maxHp <= containerCost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, 'NEED MORE MAX HEARTS!', '#ef4444');
        return;
      }
      p.maxHp -= containerCost;
      p.hp = Math.min(p.hp, p.maxHp);
      sfx.dealPact();
      saveStore.recordStat('dealsMade', 1);
      if (!this.runConfig.trainingMode) {
        this.runOldGodDeals += 1;
        saveStore.recordStat('oldGodDealsRun', this.runOldGodDeals);
      }
      if (pk.relic.itemType === 'active') {
        const { prevItem, prevCharge } = this.equipActiveRelic(pk.relic, pk.value);
        if (prevItem) {
          pk.kind = 'relic';
          pk.relic = prevItem;
          pk.value = prevCharge;
          pk.heartCost = undefined;
        } else {
          room.pickups.splice(idx, 1);
        }
      } else {
        this.grantRelic(pk.relic);
        room.pickups.splice(idx, 1);
      }
      this.addText(p.x, p.y - 36, 'BLOOD PACT SEALED!', '#c084fc');
      this.emitHud();
    } else if (pk.kind.startsWith('shop_')) {
      const cost = pk.cost ?? 10;
      if (p.gold < cost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, `NEED ${cost}g!`, '#ef4444');
        return;
      }
      if (pk.kind === 'shop_heart' && p.hp >= p.maxHp) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, 'ALREADY FULL HP!', '#94a3b8');
        return;
      }
      if (
        pk.kind === 'shop_battery' &&
        (!p.activeItem || (p.activeItem.activeCharge ?? 0) <= 0 || p.trinketCharge >= (p.activeItem.activeCharge ?? 0))
      ) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, p.activeItem ? 'ACTIVE ALREADY CHARGED!' : 'NO ACTIVE ITEM!', '#94a3b8');
        return;
      }
      p.gold -= cost;
      saveStore.recordStat('goldSpent', cost);
      if (p.shopCashback) {
        const rebate = Math.max(1, Math.round(cost * 0.25));
        p.gold += rebate;
        this.addText(pk.x, pk.y - 38, `CARTEL CASHBACK +${rebate}g!`, '#facc15');
      }
      if (pk.kind === 'shop_heart') {
        p.hp = Math.min(p.maxHp, p.hp + 2);
        sfx.pickup();
        this.addText(pk.x, pk.y - 20, 'Purchased +1 Heart!', '#f87171');
      } else if (pk.kind === 'shop_shield') {
        p.soulHp = Math.min(12, p.soulHp + 2);
        sfx.pickup();
        this.addText(pk.x, pk.y - 20, 'Purchased Soul Shield!', '#60a5fa');
      } else if (pk.kind === 'shop_bombs') {
        const bAmt = (pk.value ?? 1) * (p.bogoBombs ? 2 : 1);
        p.bombs += bAmt;
        sfx.pickup();
        this.addText(pk.x, pk.y - 20, `Purchased +${bAmt} Bomb${bAmt > 1 ? 's' : ''}!`, '#fb923c');
      } else if (pk.kind === 'shop_battery') {
        const maxCh = p.activeItem?.activeCharge ?? 3;
        p.trinketCharge = maxCh;
        sfx.unlockFanfare();
        this.spawnParticles(p.x, p.y, '#4ade80', 18, 130);
        this.addText(pk.x, pk.y - 22, 'ACTIVE FULLY CHARGED!', '#4ade80');
      } else if (pk.kind === 'shop_sack') {
        sfx.pickup();
        this.openGrabBag(pk.x, pk.y, room);
      } else if (pk.kind === 'shop_trinket' && pk.trinket) {
        p.trinket = pk.trinket;
        p.trinketCharge = pk.trinket.roomCharges;
        sfx.unlockFanfare();
        this.relicBanner = `TRINKET EQUIPPED: ${pk.trinket.name.toUpperCase()} [${formatKeyCode(saveStore.getData().settings.keybinds.trinket)}]`;
        this.relicBannerTimer = 3.6;
      } else if (pk.kind === 'shop_consumable' && pk.consumable) {
        p.consumable = pk.consumable;
        sfx.pickup();
        this.relicBanner = `BOUGHT POTION: ${pk.consumable.name.toUpperCase()} [${formatKeyCode(saveStore.getData().settings.keybinds.consumable)}]`;
        this.relicBannerTimer = 3.4;
      } else if (pk.kind === 'shop_relic' && pk.relic) {
        if (pk.relic.itemType === 'active') {
          const { prevItem, prevCharge } = this.equipActiveRelic(pk.relic, pk.value);
          if (prevItem) {
            pk.kind = 'relic';
            pk.relic = prevItem;
            pk.value = prevCharge;
            pk.cost = undefined;
            this.emitHud();
            return;
          }
        } else {
          this.grantRelic(pk.relic);
        }
      }
      room.pickups.splice(idx, 1);
      this.emitHud();
    }
  }

  private buildHoveredItemInfo(room: FloorRoom): HoveredItemInfo | null {
    if (this.isInCombat(room)) return null;
    const pk = this.findActiveTooltipPickup(room);
    if (!pk) {
      const portal = this.findHoveredPortal(room) ?? this.findNearbyPortal(room);
      if (!portal) return null;
      const inRange = Math.hypot(this.player.x - portal.x, this.player.y - portal.y) <= 62;
      const kInt = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      return {
        id: portal.id,
        name: portal.label,
        rarity: 'Dungeon Portal',
        color: portal.color,
        affinityLabel: 'Dimensional Descent Gateway',
        description: portal.sublabel,
        canAfford: true,
        inRange,
        actionHint: inRange ? `Press [${kInt}] to Enter Portal` : `Walk into portal & press [${kInt}]`,
        stageXPct: ((portal.x - this.camX) / STAGE_W) * 100,
        stageYPct: ((portal.y - this.camY) / STAGE_H) * 100,
      };
    }
    const p = this.player;
    const manual = this.isManualPickup(pk.kind);
    const inRange = Math.hypot(p.x - pk.x, p.y - pk.y) <= 72;
    const stageXPct = ((pk.x - this.camX) / STAGE_W) * 100;
    const stageYPct = ((pk.y - this.camY) / STAGE_H) * 100;

    // Count owned tier set pieces
    const setCounts = new Map<TierSetId, number>();
    for (const r of this.ownedRelics) {
      if (r.tierSetId) setCounts.set(r.tierSetId, (setCounts.get(r.tierSetId) ?? 0) + 1);
    }

    if (pk.kind === 'artifact_part' && pk.artifactId) {
      const art = ARTIFACT_MAP[pk.artifactId];
      const partName = pk.partIndex === 2 ? art.part2Name : art.part1Name;
      const owned = this.artifactParts[art.id] ?? 0;
      const kInteract = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      return {
        id: pk.id,
        name: partName,
        rarity: owned >= 1 ? 'FORGES ARTIFACT (2/2)!' : 'ARTIFACT QUEST (1/2)',
        color: art.color,
        affinityLabel: `Legendary Forge: ${art.name}`,
        description: formatEffectsQualitative(art.effects),
        canAfford: true,
        inRange,
        actionHint: inRange
          ? owned >= 1
            ? `Press [${kInteract}] to FORGE ${art.shortName.toUpperCase()}!!`
            : `Press [${kInteract}] to Claim Part 1/2`
          : `Walk closer & press [${kInteract}]`,
        stageXPct,
        stageYPct,
      };
    }

    if (pk.kind === 'training_spec' && pk.specDef) {
      const kInteract = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      return {
        id: pk.id,
        name: `${pk.specDef.name} Spec`,
        rarity: 'Training Spec',
        color: pk.specDef.color,
        affinityLabel: pk.specDef.specSkillName ? `Skill: ${pk.specDef.specSkillName}` : pk.specDef.subtitle,
        description: formatEffectsQualitative(pk.specDef.effects),
        canAfford: true,
        inRange,
        actionHint: inRange ? `Press [${kInteract}] to Test This Spec` : `Walk closer & press [${kInteract}]`,
        stageXPct,
        stageYPct,
      };
    }

    if (pk.relic) {
      const rel = pk.relic;
      const isShop = pk.kind === 'shop_relic';
      const isOldGod = pk.kind === 'deal_old_god';
      const isCathedral = pk.kind === 'deal_cathedral';
      const cost = pk.cost ?? rel.shopCost;
      const heartCost = pk.heartCost ?? rel.heartCost ?? 1;
      const canAfford = isShop ? p.gold >= cost : isOldGod ? p.maxHp > heartCost * 2 : true;
      const trInfos = (rel.transformTags ?? []).map((tid) => {
        const def = TRANSFORMATION_MAP[tid];
        return {
          id: tid,
          name: def.name,
          color: def.color,
          ownedCount: this.touchedTransformItems.get(tid)?.size ?? 0,
          needed: def.needed,
          description: def.description,
          plainSummary: def.plainSummary,
          statTokens: buildStatOnlyTokens(def.effects),
          alreadyOwned: this.touchedTransformItems.get(tid)?.has(rel.id) ?? false,
        };
      });

      const isActive = rel.itemType === 'active';
      const kAct = formatKeyCode(saveStore.getData().settings.keybinds.trinket);
      const activeChargeLabel = isActive
        ? rel.oneTimeUse
          ? 'Single-Use Active'
          : rel.activeCharge === -1
          ? `Timed (${rel.activeChargeTime ?? 4}s recharge)`
          : rel.activeCharge === 0
          ? 'Instant Active (no charge needed)'
          : `Recharges every ${rel.activeCharge ?? 3} cleared rooms`
        : undefined;
      const itemRoleLabel = isActive
        ? activeChargeLabel ?? 'Active Item'
        : rel.effects.familiarId
        ? 'Companion Follower'
        : rel.effects.orbitalId
        ? 'Protective Orbital'
        : isOldGod
        ? 'Old God Blood Pact'
        : isCathedral
        ? 'Cathedral Blessing'
        : isShop
        ? 'Shop Relic'
        : 'Passive Relic';
      const cleanPoolName = (rel.specLabel ?? rel.synergyTag).replace(/\s*·\s*Q\d$/i, '');
      const swapHint = isActive && p.activeItem ? ` · Replaces ${p.activeItem.name}` : '';
      const statTokens = buildStatOnlyTokens(rel.effects, { oldGodCost: isOldGod });
      const plainDetails = buildPlainMechanicDetails(rel.effects, rel);

      return {
        id: pk.id,
        name: rel.name,
        rarity: isActive ? `ACTIVE [${kAct}] · Q${rel.quality ?? 2}` : `${rel.rarity} · Q${rel.quality ?? 2}`,
        color: rel.color,
        iconDataUrl: getRelicIconDataUrl(rel),
        isActiveItem: isActive,
        activeChargeLabel,
        affinityLabel: `${cleanPoolName} · ${itemRoleLabel}${swapHint}`,
        description: formatRelicHoverText(rel),
        statTokens,
        plainDetails,
        transformations: trInfos.length > 0 ? trInfos : undefined,
        costLabel: isShop
          ? pk.onSale
            ? `★ 50% OFF SALE: ${cost}g!`
            : `Price: ${cost}g`
          : isOldGod
          ? `Blood Price: ${heartCost} Max Heart Container`
          : isCathedral
          ? 'Free Cathedral Blessing'
          : undefined,
        canAfford,
        inRange,
        actionHint: isShop
          ? canAfford
            ? inRange
              ? `Press [F] to Buy${isActive ? ' & Equip' : ''} (${cost}g)`
              : `Walk closer & press [F] to Buy (${cost}g)`
            : `Not enough gold (Need ${cost}g)`
          : isOldGod
          ? canAfford
            ? inRange
              ? `Press [F] to Seal Blood Pact (-${heartCost} Max ♥)`
              : `Walk closer & press [F] to Seal Pact`
            : 'Need more Max Hearts for Blood Pact'
          : inRange
          ? isActive
            ? `Press [F] to Equip Active [${kAct}]`
            : 'Press [F] to Pick Up'
          : 'Walk closer & press [F] to Pick Up',
        stageXPct,
        stageYPct,
      };
    }

    if (pk.trinket) {
      const tr = pk.trinket;
      const isShop = pk.kind === 'shop_trinket';
      const cost = pk.cost ?? tr.shopCost;
      const canAfford = isShop ? p.gold >= cost : true;
      const replaceNote = p.trinket ? ` (Replaces ${p.trinket.name})` : '';
      return {
        id: pk.id,
        name: tr.name,
        rarity: 'Active Relic [E]',
        color: tr.color,
        affinityLabel: `Recharges every ${tr.roomCharges} cleared rooms`,
        description: `${tr.description}${replaceNote}`,
        costLabel: isShop
          ? pk.onSale
            ? `★ 50% OFF SALE: ${cost}g!`
            : `Price: ${cost}g`
          : undefined,
        canAfford,
        inRange,
        actionHint: isShop
          ? canAfford
            ? inRange
              ? `Press [F] to Buy & Equip (${cost}g)`
              : `Walk closer & press [F] to Buy (${cost}g)`
            : `Not enough gold (Need ${cost}g)`
          : inRange
          ? 'Press [F] to Equip Trinket'
          : 'Walk closer & press [F] to Equip',
        stageXPct,
        stageYPct,
      };
    }

    if (pk.consumable) {
      const c = pk.consumable;
      const isShop = pk.kind === 'shop_consumable';
      const cost = pk.cost ?? c.shopCost;
      const canAfford = isShop ? p.gold >= cost : true;
      const kInteract = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      const kCons = formatKeyCode(saveStore.getData().settings.keybinds.consumable);
      return {
        id: pk.id,
        name: c.name,
        rarity: `Consumable [${kCons}]`,
        color: c.color,
        affinityLabel: 'Raid Potion / Flask',
        description: CONSUMABLE_QUALITATIVE[c.id] ?? c.description,
        costLabel: isShop
          ? pk.onSale
            ? `★ 50% OFF SALE: ${cost}g!`
            : `Price: ${cost}g`
          : undefined,
        canAfford,
        inRange,
        actionHint: isShop
          ? canAfford
            ? inRange
              ? `Press [${kInteract}] to Buy (${cost}g)`
              : `Walk closer & press [${kInteract}] to Buy`
            : `Not enough gold (Need ${cost}g)`
          : inRange
          ? `Press [${kInteract}] to Belt Potion`
          : `Walk closer & press [${kInteract}]`,
        stageXPct,
        stageYPct,
      };
    }

    if (pk.kind === 'enchant_anvil' && pk.enchant) {
      const cost = pk.cost ?? pk.enchant.cost;
      const canAfford = p.gold >= cost;
      const kInteract = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      return {
        id: pk.id,
        name: pk.enchant.name,
        rarity: 'Weapon Enchant',
        color: pk.enchant.color,
        affinityLabel: 'Runed Enchanting Anvil',
        description: formatEffectsQualitative(pk.enchant.effects),
        costLabel: `Price: ${cost}g`,
        canAfford,
        inRange,
        actionHint: canAfford
          ? inRange
            ? `Press [${kInteract}] to Enchant (${cost}g)`
            : `Walk closer & press [${kInteract}]`
          : `Not enough gold (Need ${cost}g)`,
        stageXPct,
        stageYPct,
      };
    }

    if (pk.kind === 'world_buff_shrine' && pk.worldBuff) {
      const kInteract = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      return {
        id: pk.id,
        name: pk.worldBuff.name,
        rarity: 'World Buff',
        color: pk.worldBuff.color,
        affinityLabel: 'Classic Raid World Buff Shrine',
        description: WORLD_BUFF_QUALITATIVE[pk.worldBuff.id] ?? pk.worldBuff.description,
        canAfford: true,
        inRange,
        actionHint: inRange ? `Press [${kInteract}] to Claim World Buff` : `Walk closer & press [${kInteract}]`,
        stageXPct,
        stageYPct,
      };
    }

    if (
      pk.kind === 'darkmoon_wheel' ||
      pk.kind === 'sayge_fortune' ||
      pk.kind === 'blood_altar' ||
      pk.kind === 'reforge_altar' ||
      pk.kind === 'rescue_cage' ||
      pk.kind === 'gather_node' ||
      pk.kind === 'locked_chest' ||
      pk.kind === 'arcane_tome' ||
      pk.kind === 'switch_plate' ||
      pk.kind === 'shop_craft' ||
      pk.kind === 'slot_machine' ||
      pk.kind === 'shell_beggar' ||
      pk.kind === 'bedroom_bed' ||
      pk.kind === 'dice_floor' ||
      pk.kind === 'red_chest' ||
      pk.kind === 'gold_chest'
    ) {
      const kInteract = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      if (pk.kind === 'slot_machine') {
        const cost = pk.cost ?? 1;
        return {
          id: pk.id,
          name: 'Goblin Slot Machine',
          rarity: 'Isaac Arcade',
          color: '#facc15',
          affinityLabel: `Spins Left: ${pk.usesLeft ?? 1}`,
          description: 'Insert 1g to spin for Coins, Hearts, Bombs, Potions, or a Jackpot Relic!',
          costLabel: `Cost: ${cost}g`,
          canAfford: p.gold >= cost,
          inRange,
          actionHint: p.gold >= cost ? `Press [${kInteract}] to Spin (${cost}g)` : `Need ${cost}g`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'shell_beggar') {
        const cost = pk.cost ?? 2;
        return {
          id: pk.id,
          name: 'Shell Game Beggar',
          rarity: 'Isaac Arcade',
          color: '#c084fc',
          affinityLabel: `Rounds Left: ${pk.usesLeft ?? 1}`,
          description: 'Gamble 2g under the three shells for Bombs, Soul Hearts, or a Shop Relic!',
          costLabel: `Cost: ${cost}g`,
          canAfford: p.gold >= cost,
          inRange,
          actionHint: p.gold >= cost ? `Press [${kInteract}] to Play (${cost}g)` : `Need ${cost}g`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'bedroom_bed') {
        return {
          id: pk.id,
          name: 'Cozy Innkeeper Bed',
          rarity: 'Clean Bedroom',
          color: '#fef08a',
          affinityLabel: 'One-Time Rest',
          description: 'Sleep to restore ALL Red Hearts (or gain +1.5 Soul Shields if already full)! Tip: Bomb the rug!',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Sleep & Heal` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'dice_floor') {
        const pip = pk.value ?? room.diceNumber ?? 4;
        const descMap: Record<number, string> = {
          1: '1-Pip (D4): Rerolls ALL of your held Passive Relics into fresh random Relics!',
          2: '2-Pip (D20): Rerolls all pickups in this room into random coins, chests, hearts & bombs!',
          3: '3-Pip: Rerolls all uncollected pickups across the ENTIRE floor!',
          4: '4-Pip (D6): Rerolls ALL uncollected Relic pedestals across the ENTIRE floor!',
          5: '5-Pip (Forget Me Now): Regenerates & restarts the current floor fresh (keep your build)!',
          6: '6-Pip (D100): Rerolls your entire build AND every pedestal & pickup on the floor!',
        };
        return {
          id: pk.id,
          name: `Giant Fate Die (${pip}-Pip)`,
          rarity: 'Dice Room',
          color: '#38bdf8',
          affinityLabel: 'One-Time Floor Ritual',
          description: descMap[pip] ?? 'Triggers a powerful floor-wide reroll!',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Roll ${pip}-Pip Die!` : `Step onto Die & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'red_chest') {
        return {
          id: pk.id,
          name: 'Cursed Red Chest',
          rarity: 'Curse Room',
          color: '#f43f5e',
          affinityLabel: 'Free to Open',
          description: 'May contain Curse Relics, Dark Hearts, Soul Shields, Bombs — or a Spider ambush!',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Open` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'gold_chest') {
        return {
          id: pk.id,
          name: 'Gilded Treasure Chest',
          rarity: 'Treasure Chest',
          color: '#facc15',
          affinityLabel: 'Free to Open',
          description: 'Contains a Relic, Raid Potion, Soul Shield, Gold Coins, or Bombs!',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Open` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'sayge_fortune') {
        return {
          id: pk.id,
          name: "Sayge's Darkmoon Fortune Teller",
          rarity: 'Darkmoon Faire',
          color: '#c084fc',
          affinityLabel: 'Classic Roleplay Fortune',
          description: "Answer Sayge's riddle for a permanent Darkmoon Fortune blessing",
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Consult Sayge` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'blood_altar') {
        const left = pk.usesLeft ?? 3;
        const canPay = this.runConfig.challengeId !== 'chal_hardcore' && p.hp > 1;
        return {
          id: pk.id,
          name: 'Spirit Healer Blood Altar',
          rarity: 'Darkmoon Faire',
          color: '#e11d48',
          affinityLabel: `Sacrifices Left: ${left}/3`,
          description:
            left === 1
              ? '-HEALTH · Guaranteed Class Relic · Darkmoon Card'
              : '-HEALTH · +GOLD · Reagent Chance',
          costLabel: 'Cost: ½ Red Heart',
          canAfford: canPay,
          inRange,
          actionHint: canPay ? `Press [${kInteract}] to Sacrifice (-½♥)` : 'Not enough Red Hearts',
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'darkmoon_wheel') {
        const cost = pk.cost ?? 9;
        const left = pk.usesLeft ?? 1;
        const canAfford = p.gold >= cost;
        return {
          id: pk.id,
          name: 'Silas Darkmoon Prize Machine',
          rarity: 'Darkmoon Faire',
          color: '#c084fc',
          affinityLabel: `Spins Left: ${left}`,
          description: 'Gamble for Class Relics, Darkmoon Cards, World Buffs, or Gold Jackpots',
          costLabel: `Spin Cost: ${cost}g`,
          canAfford,
          inRange,
          actionHint: canAfford ? `Press [${kInteract}] to Spin (${cost}g)` : `Need ${cost}g`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'reforge_altar') {
        return {
          id: pk.id,
          name: 'Arcane Disenchanter Forge',
          rarity: 'Relic Reforge',
          color: '#a855f7',
          affinityLabel: 'Special Event',
          description: 'Reforges your most recent Relic into a new Relic',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Reforge Relic` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'rescue_cage') {
        return {
          id: pk.id,
          name: `Caged Ally: ${pk.allyName ?? 'Guild Hero'}`,
          rarity: 'Rescue Event',
          color: '#4ade80',
          affinityLabel: 'Captured Azeroth Ally',
          description: 'Free Ally to fight beside you · +GOLD · +BOMBS',
          canAfford: room.cleared,
          inRange,
          actionHint: room.cleared ? `Press [${kInteract}] to Free Ally` : 'Defeat guards first!',
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'gather_node') {
        const label = pk.nodeKind === 'herb' ? 'Black Lotus' : pk.nodeKind === 'crystal' ? 'Arcane Dust' : 'Thorium Ore';
        return {
          id: pk.id,
          name: label,
          rarity: 'Persistent Reagent',
          color: pk.nodeKind === 'herb' ? '#4ade80' : pk.nodeKind === 'crystal' ? '#c084fc' : '#38bdf8',
          affinityLabel: 'Banked for Professions Hall',
          description: 'Persistent reagent banked for Professions Hall upgrades',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] (or Bomb) to Gather` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'locked_chest') {
        const free = this.heroClass.id === 'rogue' || this.heroClass.id === 'kage';
        const canOpen = free || p.bombs > 0;
        return {
          id: pk.id,
          name: 'Locked Ironbound Chest',
          rarity: 'Class Secret',
          color: '#facc15',
          affinityLabel: free ? 'Rogue/Kage Free Lockpick!' : 'Requires 1 Bomb',
          description: 'Contains a Relic or Raid Potion · +GOLD',
          canAfford: canOpen,
          inRange,
          actionHint: free ? `Press [${kInteract}] to Lockpick FREE` : canOpen ? `Press [${kInteract}] (-1 Bomb) or blast with Bomb` : 'Need 1 Bomb to open',
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'arcane_tome') {
        const isCaster = ['mage', 'warlock', 'priest', 'shaman', 'druid'].includes(this.heroClass.id);
        return {
          id: pk.id,
          name: 'Ancient Arcane Tome',
          rarity: 'Class Secret',
          color: '#818cf8',
          affinityLabel: isCaster ? 'Caster Bonus!' : 'Dungeon Curio',
          description: isCaster ? '+POWER · +SHIELD' : '+GOLD · +BOMBS',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Inspect Tome` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      if (pk.kind === 'switch_plate') {
        return {
          id: pk.id,
          name: 'Dungeon Trap Switch',
          rarity: 'Mechanism',
          color: '#4ade80',
          affinityLabel: 'Room Interaction',
          description: 'Disables all Room Spike Traps · +GOLD',
          canAfford: true,
          inRange,
          actionHint: inRange ? `Press [${kInteract}] to Flip Switch` : `Walk closer & press [${kInteract}]`,
          stageXPct,
          stageYPct,
        };
      }
      // shop_craft (Goblin Field Sharpening Anvil)
      const goldCost = pk.cost ?? 14;
      const canCraft = p.gold >= goldCost;
      return {
        id: pk.id,
        name: 'Goblin Field Sharpening Anvil',
        rarity: 'Shop Service',
        color: '#facc15',
        affinityLabel: 'Run Power Upgrade',
        description: '+POWER · +BOMBS',
        costLabel: `Price: ${goldCost}g`,
        canAfford: canCraft,
        inRange,
        actionHint: canCraft ? `Press [${kInteract}] to Hone (${goldCost}g)` : `Need ${goldCost}g`,
        stageXPct,
        stageYPct,
      };
    }

    if (
      pk.kind === 'shop_heart' ||
      pk.kind === 'shop_shield' ||
      pk.kind === 'shop_bombs' ||
      pk.kind === 'shop_battery' ||
      pk.kind === 'shop_sack'
    ) {
      const cost = pk.cost ?? 5;
      const needsCharge = Boolean(
        p.activeItem && (p.activeItem.activeCharge ?? 0) > 0 && p.trinketCharge < (p.activeItem.activeCharge ?? 0)
      );
      const blockedReason =
        pk.kind === 'shop_heart' && p.hp >= p.maxHp
          ? 'Already at full Red Hearts'
          : pk.kind === 'shop_battery' && !needsCharge
          ? p.activeItem
            ? 'Active Item already fully charged'
            : 'Requires a room-charged Active Item'
          : null;
      const canAfford = p.gold >= cost && !blockedReason;
      const name =
        pk.kind === 'shop_heart'
          ? 'Red Heart'
          : pk.kind === 'shop_shield'
          ? 'Soul Shield Heart'
          : pk.kind === 'shop_bombs'
          ? 'Goblin Bomb'
          : pk.kind === 'shop_battery'
          ? "Lil' Charge Cell"
          : 'Goblin Grab Bag';
      const desc =
        pk.kind === 'shop_heart'
          ? '+HEAL'
          : pk.kind === 'shop_shield'
          ? '+SHIELD'
          : pk.kind === 'shop_bombs'
          ? '+BOMBS · Blasts enemies & cracked secret walls'
          : pk.kind === 'shop_battery'
          ? 'Fully Recharges Your [E] Active Item'
          : 'Contains 2–3 Random Coins, Bombs, Hearts or Charge';
      const color =
        pk.kind === 'shop_heart'
          ? '#f87171'
          : pk.kind === 'shop_shield'
          ? '#60a5fa'
          : pk.kind === 'shop_bombs'
          ? '#fb923c'
          : pk.kind === 'shop_battery'
          ? '#4ade80'
          : '#c084fc';
      return {
        id: pk.id,
        name,
        rarity: pk.onSale ? '50% SALE!' : 'Shop Goods',
        color,
        affinityLabel: "Gazlowe's Goblin Stall",
        description: desc,
        costLabel: pk.onSale ? `★ 50% OFF SALE: ${cost}g!` : `Price: ${cost}g`,
        canAfford,
        inRange,
        actionHint: blockedReason
          ? blockedReason
          : p.gold < cost
          ? `Not enough gold (Need ${cost}g)`
          : inRange
          ? `Press [F] to Buy (${cost}g)`
          : `Walk closer & press [F] to Buy (${cost}g)`,
        stageXPct,
        stageYPct,
      };
    }

    // Floor consumable hover tooltips (auto-collected when walked over)
    const coinTitle =
      pk.coinKind === 'dime'
        ? 'Radiant Dime (10g)'
        : pk.coinKind === 'nickel'
        ? 'Silver Nickel (5g)'
        : pk.coinKind === 'lucky'
        ? 'Lucky Coin (+1 Luck!)'
        : pk.coinKind === 'double_penny'
        ? 'Double Coin (2g)'
        : 'Gold Penny (1g)';
    const infoMap: Record<string, { name: string; color: string; desc: string }> = {
      heart: { name: pk.value === 1 ? 'Half Red Heart' : pk.value === 4 ? 'Double Red Heart' : 'Red Heart', color: '#f87171', desc: '+HEAL' },
      soul_heart: { name: pk.isDarkHeart ? 'Dark Shadow Heart' : 'Soul Shield Heart', color: pk.isDarkHeart ? '#f43f5e' : '#60a5fa', desc: pk.isDarkHeart ? '+DARK SHIELD · Shatters with Shadow Wave' : '+SHIELD' },
      gold: { name: coinTitle, color: pk.coinKind === 'dime' ? '#38bdf8' : pk.coinKind === 'nickel' ? '#cbd5e1' : pk.coinKind === 'lucky' ? '#4ade80' : '#facc15', desc: pk.coinKind === 'lucky' ? '+GOLD · +LUCK' : '+GOLD · Spend at Shops' },
      bomb: { name: (pk.value ?? 1) > 1 ? 'Double Bomb' : 'Goblin Bomb', color: '#fb923c', desc: '+BOMBS · Blasts enemies & secret walls' },
      battery: { name: "Lil' Charge Cell", color: '#4ade80', desc: 'Fully Recharges Your [E] Active Item' },
      sack: { name: 'Goblin Grab Bag', color: '#c084fc', desc: 'Opens into 2–3 Random Pickups' },
      reroll: { name: 'Fateweaver Reroll Dice', color: '#c084fc', desc: '+REROLL · Reroll Pedestals [R], Shops or Talents' },
    };
    const meta = infoMap[pk.kind] ?? { name: 'Loot', color: '#f4d684', desc: 'Walk over to collect' };
    return {
      id: pk.id,
      name: meta.name,
      rarity: 'Pickup',
      color: meta.color,
      affinityLabel: manual ? 'Interactable' : 'Floor Resource',
      description: meta.desc,
      canAfford: true,
      inRange,
      actionHint: 'Walk over to collect',
      stageXPct,
      stageYPct,
    };
  }

  private updatePickups(dt: number, room: FloorRoom): void {
    const p = this.player;
    for (let i = room.pickups.length - 1; i >= 0; i--) {
      const pk = room.pickups[i];
      pk.bobPhase += dt * 4.5;

      // Relics, Trinkets, Shop items, and Old God / Cathedral Deals require pressing [F]!
      if (this.isManualPickup(pk.kind)) continue;
      if (
        (pk.kind === 'gold' && this.activeTransformations.has('super_bum')) ||
        (p.soulMagnet && (pk.kind === 'gold' || pk.kind === 'bomb' || pk.kind === 'heart' || pk.kind === 'soul_heart'))
      ) {
        const dx = p.x - pk.x;
        const dy = p.y - pk.y;
        const d = Math.hypot(dx, dy) || 1;
        pk.x += (dx / d) * 320 * dt;
        pk.y += (dy / d) * 320 * dt;
      }
      if (Math.hypot(p.x - pk.x, p.y - pk.y) >= p.radius + 20) continue;

      if (pk.kind === 'heart') {
        const healVal = pk.value ?? 2;
        if (p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + healVal);
          sfx.pickup();
          this.addText(pk.x, pk.y - 16, healVal === 1 ? '+½ Heart' : healVal >= 4 ? '+2 Hearts!' : '+1 Heart', '#f87171');
          room.pickups.splice(i, 1);
          this.emitHud();
        } else if (p.activeItem?.activeEffectId === 'act_the_jar' && p.jarHearts < 4) {
          p.jarHearts += 1;
          sfx.pickup();
          this.addText(pk.x, pk.y - 16, `STORED HEART (${p.jarHearts}/4)`, '#ef4444');
          room.pickups.splice(i, 1);
          this.emitHud();
        }
      } else if (pk.kind === 'soul_heart') {
        p.soulHp = Math.min(12, p.soulHp + (pk.value ?? 2));
        if (pk.isDarkHeart) p.blackHeartCount += pk.value ?? 2;
        sfx.pickup();
        this.addText(pk.x, pk.y - 16, pk.isDarkHeart ? '+1 Dark Heart!' : '+1 Shield Heart', pk.isDarkHeart ? '#f43f5e' : '#60a5fa');
        room.pickups.splice(i, 1);
        this.emitHud();
      } else if (pk.kind === 'gold') {
        const base = pk.value ?? 1;
        const greedBonus =
          this.runConfig.challengeId !== 'chal_ironman' &&
          gameRng.next() < saveStore.getUpgradeRank('gold_finder') * 0.08 + (this.floorEvent === 'fog_curse' ? 0.35 : 0)
            ? 1
            : 0;
        const amt = base + greedBonus;
        p.gold += amt;
        if (pk.coinKind === 'lucky') {
          p.luck += 1;
          p.critChance = Math.min(0.85, p.critChance + 0.04);
          sfx.unlockFanfare();
          this.addText(pk.x, pk.y - 18, `LUCKY COIN! +${amt}g +1 LUCK!`, '#4ade80');
        } else if (pk.coinKind === 'dime') {
          sfx.unlockFanfare();
          this.addText(pk.x, pk.y - 18, `DIME! +${amt}g!`, '#38bdf8');
        } else if (pk.coinKind === 'nickel') {
          sfx.pickup();
          this.addText(pk.x, pk.y - 18, `NICKEL! +${amt}g!`, '#cbd5e1');
        } else {
          sfx.pickup();
          this.addText(pk.x, pk.y - 16, `+${amt}g`, '#facc15');
        }
        room.pickups.splice(i, 1);
        this.emitHud();
      } else if (pk.kind === 'bomb') {
        const amt = (pk.value ?? 1) * (p.bogoBombs ? 2 : 1);
        p.bombs += amt;
        sfx.pickup();
        this.addText(pk.x, pk.y - 16, `+${amt} Bomb${amt > 1 ? 's' : ''}`, '#fb923c');
        room.pickups.splice(i, 1);
        this.emitHud();
      } else if (pk.kind === 'battery') {
        if (p.activeItem && (p.activeItem.activeCharge ?? 0) > 0 && p.trinketCharge < (p.activeItem.activeCharge ?? 0)) {
          p.trinketCharge = p.activeItem.activeCharge ?? 3;
          sfx.unlockFanfare();
          this.spawnParticles(p.x, p.y, '#4ade80', 16, 120);
          this.addText(pk.x, pk.y - 16, 'ACTIVE CHARGED!', '#4ade80');
          room.pickups.splice(i, 1);
          this.emitHud();
        }
      } else if (pk.kind === 'sack') {
        sfx.pickup();
        room.pickups.splice(i, 1);
        this.openGrabBag(pk.x, pk.y, room);
        this.emitHud();
      } else if (pk.kind === 'reroll') {
        p.rerolls += pk.value ?? 1;
        sfx.pickup();
        this.addText(pk.x, pk.y - 16, '+1 Reroll Dice', '#c084fc');
        room.pickups.splice(i, 1);
        this.emitHud();
      }
    }
  }

  private handleEnemyKilled(e: RoomEnemy, room: FloorRoom): void {
    sfx.enemyDie();
    this.spawnParticles(e.x, e.y, e.boltColor, e.isBoss ? 40 : 14, e.isBoss ? 220 : 120);

    // Archmage Arugal Mirror Clone shatter: exposes real Arugal for bonus damage!
    if (e.isClone) {
      const realBoss = room.enemies.find((en) => en.isBoss);
      if (realBoss) {
        realBoss.bossExposedTimer = Math.max(realBoss.bossExposedTimer ?? 0, 2.5);
        this.addText(realBoss.x, realBoss.y - 46, 'REFLECTION SHATTERED! (1.5× DMG)', '#5eead4');
      }
      return;
    }

    // Mythic+ Affixes on enemy death!
    if (!e.isBoss && this.runConfig.affixes.includes('sanguine')) {
      this.tempPuddles.push({ x: e.x, y: e.y, radius: 40, life: 5.5, maxLife: 5.5, color: 'rgba(185, 28, 28, 0.72)', sanguine: true });
    }
    if (!e.isBoss && this.runConfig.affixes.includes('bolstering')) {
      for (const ally of room.enemies) {
        if (ally.id !== e.id && !ally.isBoss) {
          ally.maxHp = Math.round(ally.maxHp * 1.15);
          ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.15);
          ally.speed *= 1.07;
          this.spawnParticles(ally.x, ally.y, '#facc15', 5, 65);
        }
      }
    }

    if (e.behavior === 'plague_bomber' || e.behavior === 'meat_hook') {
      this.addText(e.x, e.y - 24, 'TOXIC BURST!', '#4ade80');
      for (let k = 0; k < 4; k++) {
        const ang = (Math.PI * 2 * k) / 4 + Math.PI / 4;
        this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 205, Math.sin(ang) * 205, '#4ade80', 'enemy_bolt');
      }
    } else if (e.behavior === 'splitter') {
      const isOoze = e.sprite === 'st_ooze';
      this.addText(e.x, e.y - 24, isOoze ? 'OOZE SPLIT!' : 'MAGMA SPLIT!', isOoze ? '#4ade80' : '#f97316');
      for (const ox of [-24, 24]) {
        const child = createEnemyFromTemplate(
          isOoze
            ? { name: 'Mini Ooze', sprite: 'st_ooze', behavior: 'minion', hp: 18, speed: 100, boltColor: '#4ade80' }
            : { name: 'Ember Spark', sprite: 'imp', behavior: 'minion', hp: 28, speed: 112, boltColor: '#facc15' },
          Math.max(FLOOR_LEFT + 30, Math.min(FLOOR_RIGHT - 30, e.x + ox)),
          e.y,
          false
        );
        child.radius = 12;
        room.enemies.push(child);
      }
    }

    this.runStats.enemiesSlain += 1;
    saveStore.recordStat('enemiesSlain', 1);
    saveStore.recordEnemyKill(e.sprite, e.isBoss);
    if (this.heroClass.id === 'mage' || this.heroClass.id === 'hunter') saveStore.recordStat('casterKills', 1);
    if (this.heroClass.id === 'warlock') this.player.classMeter = Math.min(3, this.player.classMeter + 1);

    // Sacrifice Room Angel Mini-Boss Drops (Uriel & Gabriel)!
    if (e.isSacrificeAngel) {
      const angelRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'cathedral', this.getPoolOpts('cathedral'));
      room.pickups.push(
        { id: nextGenId(), x: e.x, y: e.y, kind: 'relic', relic: angelRelic, bobPhase: 0 },
        { id: nextGenId(), x: e.x - 36, y: e.y + 18, kind: 'soul_heart', value: 2, bobPhase: 0.7 },
        { id: nextGenId(), x: e.x + 36, y: e.y + 18, kind: 'reroll', value: 1, bobPhase: 1.4 }
      );
      sfx.legendaryBeam();
      this.relicBanner = `${e.isSacrificeAngel.toUpperCase()} VANQUISHED!! CATHEDRAL RELIC CLAIMED!`;
      this.relicBannerTimer = 4.4;
    } else if (e.sinKind) {
      // Seven Deadly Sins Mini-Boss Themed Isaac Loot!
      const sinPool = e.sinKind === 'greed' ? 'shop' : e.sinKind === 'sloth' ? 'curse' : 'boss';
      const sinRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, sinPool, this.getPoolOpts(sinPool));
      room.pickups.push({ id: nextGenId(), x: e.x, y: e.y, kind: 'relic', relic: sinRelic, bobPhase: 0 });
      if (e.sinKind === 'wrath') {
        room.pickups.push({ id: nextGenId(), x: e.x + 34, y: e.y + 12, kind: 'bomb', value: 3, bobPhase: 0.5 });
      } else if (e.sinKind === 'greed') {
        room.pickups.push(
          { id: nextGenId(), x: e.x - 32, y: e.y + 16, kind: 'gold', value: 5, coinKind: 'nickel', bobPhase: 0.5 },
          { id: nextGenId(), x: e.x + 32, y: e.y + 16, kind: 'gold', value: 5, coinKind: 'nickel', bobPhase: 1.0 }
        );
      } else if (e.sinKind === 'pride') {
        room.pickups.push({ id: nextGenId(), x: e.x + 34, y: e.y + 12, kind: 'reroll', value: 2, bobPhase: 0.5 });
      } else if (e.sinKind === 'gluttony') {
        room.pickups.push({ id: nextGenId(), x: e.x + 34, y: e.y + 12, kind: 'heart', value: 4, bobPhase: 0.5 });
      } else {
        room.pickups.push({ id: nextGenId(), x: e.x + 34, y: e.y + 12, kind: 'soul_heart', value: 2, bobPhase: 0.5 });
      }
      sfx.secretReveal();
      this.relicBanner = `DEADLY SIN ${e.sinKind.toUpperCase()} SLAIN!!`;
      this.relicBannerTimer = 4.0;
    } else if (e.isRare) {
      const rareRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
      const rc1 = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
      const rc2 = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
      room.pickups.push(
        { id: nextGenId(), x: e.x - 16, y: e.y, kind: 'relic', relic: rareRelic, bobPhase: 0 },
        { id: nextGenId(), x: e.x + 22, y: e.y - 8, kind: 'gold', value: rc1.value, coinKind: rc1.coinKind, bobPhase: 0.6 },
        { id: nextGenId(), x: e.x + 28, y: e.y + 14, kind: 'gold', value: rc2.value, coinKind: rc2.coinKind, bobPhase: 1.2 }
      );
      if (gameRng.next() < 0.4) {
        const frag = this.rollArtifactPartDrop();
        if (frag) {
          sfx.legendaryBeam();
          room.pickups.push({ id: nextGenId(), x: e.x, y: e.y - 34, kind: 'artifact_part', artifactId: frag.artifactId, partIndex: frag.partIndex, bobPhase: 0.4 });
        }
      }
      saveStore.addFactionRep('cenarion_circle', 50);
      if (gameRng.next() < 0.4) {
        this.bankReagent('blackLotus', 1, e.x, e.y - 14);
      }
      const gained = this.awardScaledRenown(e.sprite === 'rare_leeroy' ? 15 : 12);
      sfx.secretReveal();
      this.relicBanner =
        e.sprite === 'rare_leeroy'
          ? `LEEROY JENKINS SLAIN!! "AT LEAST YOU HAVE LOOT!" +${gained} RENOWN!`
          : `SILVER-DRAGON RARE SLAIN: ${e.name}! +${gained} RENOWN & +50 CENARION REP!`;
      this.relicBannerTimer = 4.4;
      this.addText(e.x, e.y - 36, `RARE SLAIN! +${gained} RENOWN!`, '#e2e8f0');
    }

    // Defias Loot Runner (Hearthstone Goblin) Jackpot!
    if (e.behavior === 'treasure_goblin') {
      const lootRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'boss');
      room.pickups.push(
        { id: nextGenId(), x: e.x - 18, y: e.y, kind: 'relic', relic: lootRelic, bobPhase: 0 },
        { id: nextGenId(), x: e.x + 22, y: e.y, kind: 'gold', value: 5, coinKind: 'nickel', bobPhase: 1 },
        { id: nextGenId(), x: e.x, y: e.y + 22, kind: 'bomb', value: 1, bobPhase: 0.5 }
      );
      saveStore.addFactionRep('cenarion_circle', 45);
      sfx.legendaryBeam();
      this.relicBanner = 'DEFIAS LOOT RUNNER BURST DOWN! RELIC + NICKEL (5g) + BOMB!';
      this.relicBannerTimer = 4.2;
    }

    // Item Passives on Kill: Blood Nova, Plague Cloud & Soul Collector!
    if (this.player.vampiricNova && !e.isDummy) {
      this.spawnParticles(e.x, e.y, '#e11d48', 18, 165);
      const novaDmg = this.effectiveDamage() * 1.65;
      for (const ally of room.enemies) {
        if (ally.id !== e.id && Math.hypot(ally.x - e.x, ally.y - e.y) < 100) {
          ally.hp -= novaDmg;
          ally.hitFlash = 0.08;
        }
      }
    }
    if (this.player.poisonCloud && !e.isDummy) {
      this.tempPuddles.push({
        x: e.x,
        y: e.y,
        radius: 48,
        life: 3.8,
        maxLife: 3.8,
        color: 'rgba(74, 222, 128, 0.35)',
        friendlyPoison: true,
      });
    }
    if (this.player.soulMagnet && !e.isDummy) {
      this.player.soulMagnetKills += 1;
      if (this.player.soulMagnetKills >= 10) {
        this.player.soulMagnetKills = 0;
        this.player.soulHp = Math.min(10, this.player.soulHp + 1);
        this.addText(this.player.x, this.player.y - 26, 'SOUL SHIELD +½🛡', '#60a5fa');
      }
    }

    // Undead Racial Passive: Will of the Forsaken / Cannibalize
    if (this.runConfig.raceId === 'undead') {
      this.player.undeadKills += 1;
      if (this.player.undeadKills >= 16) {
        this.player.undeadKills = 0;
        if (this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.addText(this.player.x, this.player.y - 26, 'Cannibalize +½♥', '#a855f7');
        }
      }
    }

    if (this.player.lifesteal) {
      this.player.lifestealKills += 1;
      if (this.player.lifestealKills >= 12) {
        this.player.lifestealKills = 0;
        if (this.player.hp < this.player.maxHp) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
          this.addText(this.player.x, this.player.y - 24, 'Leech +½♥', '#fb7185');
        }
      }
    }

    // Authentic Binding of Isaac Champion (Elite) Drop Rate: ~25% (40% with Champion Belt), regular mobs drop 0%!
    const champChance = this.player.championBelt ? 0.4 : 0.25;
    if (e.isElite && gameRng.next() < champChance) {
      const r = gameRng.next();
      if (r < 0.32) {
        const coin = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
        room.pickups.push({ id: nextGenId(), x: e.x, y: e.y, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: 0 });
      } else if (r < 0.62) {
        const ht = rollIsaacHeart(this.ownedRelicIds.has('rb_173_mitre'), this.runConfig.challengeId === 'chal_hardcore');
        room.pickups.push({ id: nextGenId(), x: e.x, y: e.y, kind: ht.kind, value: ht.value, isDarkHeart: ht.isDark, bobPhase: 0 });
      } else if (r < 0.8) {
        room.pickups.push({ id: nextGenId(), x: e.x, y: e.y, kind: 'bomb', value: 1, bobPhase: 0 });
      } else if (r < 0.9) {
        room.pickups.push({ id: nextGenId(), x: e.x, y: e.y, kind: 'battery', value: 1, bobPhase: 0 });
      } else {
        room.pickups.push({ id: nextGenId(), x: e.x, y: e.y, kind: 'consumable', consumable: rollConsumable(this.player.consumable?.id), bobPhase: 0 });
      }
    }
  }

  private openGrabBag(x: number, y: number, room: FloorRoom): void {
    const count = gameRng.next() < 0.45 ? 3 : 2;
    this.spawnParticles(x, y, '#c084fc', 18, 130);
    this.addText(x, y - 22, 'GRAB BAG OPENED!', '#c084fc');
    for (let k = 0; k < count; k++) {
      const ox = (k - (count - 1) / 2) * 28;
      const oy = k % 2 === 0 ? 12 : -10;
      const rx = Math.max(FLOOR_LEFT + 34, Math.min(FLOOR_RIGHT - 34, x + ox));
      const ry = Math.max(FLOOR_TOP + 34, Math.min(FLOOR_BOTTOM - 34, y + oy));
      const r = gameRng.next();
      if (r < 0.36) {
        const coin = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
        room.pickups.push({ id: nextGenId(), x: rx, y: ry, kind: 'gold', value: coin.value, coinKind: coin.coinKind, bobPhase: k });
      } else if (r < 0.62) {
        room.pickups.push({ id: nextGenId(), x: rx, y: ry, kind: 'bomb', value: 1, bobPhase: k });
      } else if (r < 0.84) {
        const ht = rollIsaacHeart(this.ownedRelicIds.has('rb_173_mitre'), this.runConfig.challengeId === 'chal_hardcore');
        room.pickups.push({ id: nextGenId(), x: rx, y: ry, kind: ht.kind, value: ht.value, isDarkHeart: ht.isDark, bobPhase: k });
      } else if (r < 0.94) {
        room.pickups.push({ id: nextGenId(), x: rx, y: ry, kind: 'battery', value: 1, bobPhase: k });
      } else {
        room.pickups.push({ id: nextGenId(), x: rx, y: ry, kind: 'reroll', value: 1, bobPhase: k });
      }
    }
  }

  private spawnEnemyBolt(x: number, y: number, vx: number, vy: number, color: string, style: 'enemy_bolt' | 'boss_bolt'): void {
    const spdBoost = style === 'boss_bolt' ? 1.04 + this.floorIndex * 0.028 : 1 + this.floorIndex * 0.022;
    const dmg = style === 'boss_bolt' && this.floorIndex >= 5 ? 2 : 1;
    this.projectiles.push({
      x, y, vx: vx * spdBoost, vy: vy * spdBoost, originX: x, originY: y, radius: style === 'boss_bolt' ? 7 : 6, damage: dmg,
      fromPlayer: false, style, color, traveled: 0, maxRange: style === 'boss_bolt' ? 580 : 460, age: 0, pierce: false, homing: false,
      bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
    });
  }

  private hurtPlayer(halfHearts: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || p.entryGraceTimer > 0 || p.divineShieldTimer > 0) return;

    // Gnawed Leaf (Ironbark Petrification Leaf): standing still turns you invincible stone!
    if (p.gnawedLeaf && p.stillTimer >= 1.15) {
      this.spawnParticles(p.x, p.y, '#cbd5e1', 8, 90);
      this.addText(p.x, p.y - 26, 'IRONBARK STONE!', '#cbd5e1');
      return;
    }

    // Infamy Mask: 35% chance to negate incoming hit!
    if (p.infamyBlock && Math.random() < 0.35) {
      p.invulnTimer = 0.65;
      sfx.parryClang();
      this.spawnParticles(p.x, p.y, '#e2e8f0', 12, 120);
      this.addText(p.x, p.y - 26, 'MASK DEFLECT!', '#e2e8f0');
      return;
    }

    // The Wafer / Cancer: caps all incoming damage to ½ heart maximum!
    const dmgTaken = p.wafer ? 1 : halfHearts;

    // Divine Bulwark (Holy Mantle): negates the first hit taken in every room!
    if (p.roomShieldReady) {
      p.roomShieldReady = false;
      p.invulnTimer = 0.85;
      sfx.parryClang();
      this.spawnParticles(p.x, p.y, '#fef08a', 22, 165);
      this.addText(p.x, p.y - 30, 'DIVINE BULWARK BLOCKED!', '#fef08a');
      this.emitHud();
      return;
    }

    // Elemental Ward Barrier absorbs hit completely!
    if (p.absorbCharges > 0) {
      p.absorbCharges -= 1;
      p.invulnTimer = 0.7;
      sfx.skill();
      this.spawnParticles(p.x, p.y, '#f97316', 18, 150);
      this.addText(p.x, p.y - 28, 'WARD ABSORBED!', '#f97316');
      this.emitHud();
      return;
    }

    const room = this.currentRoom();
    if (p.soulHp > 0) {
      const prevBlack = p.blackHeartCount;
      p.soulHp = Math.max(0, p.soulHp - dmgTaken);
      if (prevBlack > 0) {
        p.blackHeartCount = Math.max(0, p.blackHeartCount - dmgTaken);
        if (Math.floor(p.blackHeartCount / 2) < Math.floor(prevBlack / 2) || p.blackHeartCount === 0) {
          for (let i = room.enemies.length - 1; i >= 0; i--) {
            const e = room.enemies[i];
            if (!e.isDummy) {
              this.damageEnemy(e, this.effectiveDamage() * 3.5 + 12, 0, 0, false, true);
              if (e.hp <= 0) { this.handleEnemyKilled(e, room); room.enemies.splice(i, 1); }
            }
          }
          this.spawnParticles(p.x, p.y, '#a855f7', 30, 210);
          this.addText(p.x, p.y - 38, 'DARK HEART SHATTER!!', '#c084fc');
        }
      }
    } else {
      p.hp = Math.max(0, p.hp - dmgTaken);
    }

    // Habit: taking damage charges Active Item by +1 pip!
    if (p.batteryMods.has('habit') && p.activeItem && (p.activeItem.activeCharge ?? 0) > 0) {
      p.trinketCharge = Math.min(p.activeItem.activeCharge ?? 3, p.trinketCharge + 1);
    }

    // Isaac On-Hit Retaliation Procs
    for (const burst of p.onHitBursts) {
      if (burst === 'rage') {
        p.roomBonusDamage += 0.55;
        this.addText(p.x, p.y - 44, 'BLOOD FURY +POWER!', '#ef4444');
      } else if (burst === 'flies' || burst === 'spiders') {
        for (let k = 0; k < 2; k++) this.spawnHomingScarab(p.x, p.y, this.effectiveDamage() * 0.85, burst === 'spiders' ? '#a855f7' : '#4ade80');
      } else if (burst === 'coins' && Math.random() < 0.75) {
        room.pickups.push({ id: nextGenId(), x: p.x + 22, y: p.y, kind: 'gold', value: 2, bobPhase: 0 });
      } else if (burst === 'hearts' && Math.random() < 0.45) {
        room.pickups.push({ id: nextGenId(), x: p.x - 22, y: p.y, kind: 'soul_heart', bobPhase: 0 });
      } else if (burst === 'shield' && p.hp <= 2) {
        p.divineShieldTimer = Math.max(p.divineShieldTimer, 3.2);
        this.addText(p.x, p.y - 46, 'MARTYR SHIELD!', '#fef08a');
      } else if (burst === 'necro') {
        for (let i = room.enemies.length - 1; i >= 0; i--) {
          const e = room.enemies[i];
          if (!e.isDummy) {
            this.damageEnemy(e, this.effectiveDamage() * 2.4, 0, 0, false, true);
            if (e.hp <= 0) { this.handleEnemyKilled(e, room); room.enemies.splice(i, 1); }
          }
        }
      } else if (burst === 'fart') {
        this.tempPuddles.push({ x: p.x, y: p.y, radius: 52, life: 3.5, maxLife: 3.5, color: '#84cc16', friendlyPoison: true });
      }
    }

    p.invulnTimer = this.heroClass.id === 'priest' ? 1.25 : 0.9;
    this.roomDamageTaken += dmgTaken;
    if (this.heroClass.id === 'warrior') p.classMeter = Math.min(100, p.classMeter + 20);

    // High-stakes Classic World Buff Integrity Loss!
    if (p.worldBuffs.length > 0) {
      for (const wb of p.worldBuffs) wb.hitsLeft -= 1;
      const lost = p.worldBuffs.filter((wb) => wb.hitsLeft <= 0);
      if (lost.length > 0) {
        p.worldBuffs = p.worldBuffs.filter((wb) => wb.hitsLeft > 0);
        this.addText(p.x, p.y - 42, `WORLD BUFF DISPELLED!`, '#f87171');
      }
    }

    // Tauren Racial Passive: War Stomp stun nova!
    if (this.runConfig.raceId === 'tauren') {
      for (const e of this.currentRoom().enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 175) {
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.8 : 2.0);
          e.vx += ((e.x - p.x) / (d || 1)) * 180;
          e.vy += ((e.y - p.y) / (d || 1)) * 180;
        }
      }
      this.spawnParticles(p.x, p.y, '#d97706', 20, 175);
      this.addText(p.x, p.y - 28, 'WAR STOMP!', '#f59e0b');
    }

    if (p.thornsNova) {
      for (const e of this.currentRoom().enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 160) this.damageEnemy(e, p.damage * 1.3, 0, 0, false, true);
      }
      this.spawnParticles(p.x, p.y, '#fb923c', 20, 175);
    }

    sfx.playerHurt();
    this.triggerShake(7, 0.22); // ONLY screen shake in the entire game!
    this.spawnParticles(p.x, p.y, '#ef4444', 12, 140);

    // Passive Cheat-Death Revive (Major Soulstone OR Kel'Thuzad's Phylactery)!
    if (p.hp <= 0) {
      if (this.runConfig.trainingMode) {
        p.hp = p.maxHp;
        p.invulnTimer = 0.8;
        this.addText(p.x, p.y - 28, 'TRAINING WARD!', '#5eead4');
        this.emitHud();
        return;
      }
      if (p.consumable?.id === 'soulstone_revive') {
        p.consumable = null;
        p.hp = Math.min(p.maxHp, 4);
        p.divineShieldTimer = 2.4;
        sfx.secretReveal();
        this.spawnParticles(p.x, p.y, '#c084fc', 36, 220);
        this.relicBanner = 'MAJOR SOULSTONE REVIVE!!';
        this.relicBannerTimer = 3.6;
        this.emitHud();
        return;
      }
      if (p.cheatDeathCharges > 0) {
        p.cheatDeathCharges -= 1;
        p.hp = Math.min(p.maxHp, 4);
        p.divineShieldTimer = 2.4;
        sfx.secretReveal();
        this.spawnParticles(p.x, p.y, '#22d3ee', 36, 220);
        this.relicBanner = "PHYLACTERY OF KEL'THUZAD REVIVE!!";
        this.relicBannerTimer = 3.6;
        this.emitHud();
        return;
      }

      saveStore.clearMidRun();
      this.recordRunHistoryEntry(false);
      this.outcome = 'defeat';
      sfx.setMusicMode('menu');
    }
    this.emitHud();
  }

  private circleHitsRect(cx: number, cy: number, r: number, rect: { x: number; y: number; w: number; h: number }): boolean {
    const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
    const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
    const dx = cx - nx;
    const dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }

  private resolveEntityRects(ent: { x: number; y: number; radius: number }, rects: (SolidBlock | ChasmPit)[]): void {
    for (const obs of rects) {
      const nearestX = Math.max(obs.x, Math.min(ent.x, obs.x + obs.w));
      const nearestY = Math.max(obs.y, Math.min(ent.y, obs.y + obs.h));
      const dx = ent.x - nearestX;
      const dy = ent.y - nearestY;
      const distSq = dx * dx + dy * dy;
      if (distSq < ent.radius * ent.radius) {
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = ent.radius - dist;
        ent.x += (dx / dist) * overlap;
        ent.y += (dy / dist) * overlap;
      }
    }
  }

  private checkDoorTransition(room: FloorRoom): boolean {
    const p = this.player;
    for (const d of room.doorList) {
      if (d.isSecret) continue;
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      let hit = false;
      if (d.dir === 'N' && Math.abs(p.x - cx) < DOOR_HALF_SPAN && p.y <= d.y + d.h + p.radius + 4) {
        hit = true;
      } else if (d.dir === 'S' && Math.abs(p.x - cx) < DOOR_HALF_SPAN && p.y >= d.y - p.radius - 4) {
        hit = true;
      } else if (d.dir === 'W' && Math.abs(p.y - cy) < DOOR_HALF_SPAN && p.x <= d.x + d.w + p.radius + 4) {
        hit = true;
      } else if (d.dir === 'E' && Math.abs(p.y - cy) < DOOR_HALF_SPAN && p.x >= d.x - p.radius - 4) {
        hit = true;
      }
      if (!hit) continue;

      const nextRoom = this.rooms.get(this.keyOf(d.targetGx, d.targetGy));
      if (!nextRoom) continue;

      // ==================== AUTHENTIC ISAAC SPECIAL DOOR GATING ====================
      // 1. Arcade Coin-Slot Door: costs 1 Gold Coin to unlock!
      if (nextRoom.kind === 'arcade' && nextRoom.arcadeLocked) {
        if (p.gold >= 1) {
          p.gold -= 1;
          nextRoom.arcadeLocked = false;
          sfx.pickup();
          this.spawnParticles(cx, cy, '#facc15', 16, 130);
          this.addText(p.x, p.y - 26, 'ARCADE UNLOCKED (-1g)!', '#facc15');
          this.emitHud();
        } else {
          if (this.doorBumpToastCd <= 0) {
            this.doorBumpToastCd = 1.0;
            sfx.locked();
            this.addText(p.x, p.y - 28, 'ARCADE LOCKED — NEED 1g!', '#facc15');
          }
          continue;
        }
      }

      // 2. Bedroom Boarded Wooden Plank Door: blast with a Bomb [Q] (or smash with Stompy!)
      if (nextRoom.kind === 'bedroom' && nextRoom.bedroomBoarded) {
        if (p.stompCrush || p.roomStomp) {
          nextRoom.bedroomBoarded = false;
          sfx.secretReveal();
          this.spawnParticles(cx, cy, '#b45309', 22, 160);
          this.addText(p.x, p.y - 28, 'STOMPED PLANKS OPEN!', '#f59e0b');
        } else {
          if (this.doorBumpToastCd <= 0) {
            this.doorBumpToastCd = 1.0;
            sfx.locked();
            const kBomb = formatKeyCode(saveStore.getData().settings.keybinds.bomb);
            this.addText(p.x, p.y - 28, `BOARDED UP — BOMB [${kBomb}] TO OPEN!`, '#fbbf24');
          }
          continue;
        }
      }

      // 3. Challenge Room Health Gate (Full Health required!) & Boss Challenge Gate (<= 1 Red Heart!)
      if (nextRoom.kind === 'challenge' && !nextRoom.visited) {
        const meetsFullHp = p.hp >= p.maxHp || p.hp + p.soulHp >= p.maxHp;
        if (!meetsFullHp) {
          if (this.doorBumpToastCd <= 0) {
            this.doorBumpToastCd = 1.0;
            sfx.locked();
            this.addText(p.x, p.y - 28, 'CHALLENGE LOCKED — NEED FULL HP!', '#ef4444');
          }
          continue;
        }
      }
      if (nextRoom.kind === 'boss_challenge' && !nextRoom.visited) {
        if (p.hp > 2) {
          if (this.doorBumpToastCd <= 0) {
            this.doorBumpToastCd = 1.0;
            sfx.locked();
            this.addText(p.x, p.y - 28, 'BOSS CHALLENGE — NEED ≤1 RED HEART!', '#ef4444');
          }
          continue;
        }
      }

      // 4. Curse Room Spiked Teeth Doorway: deals ½ Heart on entry (free if Flying) & ½ Heart on exit!
      const isEnteringCurse = nextRoom.kind === 'cursed' && room.kind !== 'cursed';
      const isLeavingCurse = room.kind === 'cursed' && nextRoom.kind !== 'cursed';
      const hasFlight = p.flight || p.roomFlight;
      if (isEnteringCurse && !hasFlight && p.invulnTimer <= 0 && p.divineShieldTimer <= 0) {
        this.hurtPlayer(1);
        this.addText(p.x, p.y - 26, 'CURSE DOOR SPIKES! -½♥', '#f43f5e');
      } else if (isLeavingCurse && !hasFlight && p.invulnTimer <= 0 && p.divineShieldTimer <= 0) {
        this.hurtPlayer(1);
        this.addText(p.x, p.y - 26, 'CURSE EXIT SPIKES! -½♥', '#f43f5e');
      }

      const fromCellGx = room.gx + d.subCol;
      const fromCellGy = room.gy + d.subRow;
      const returnDoor = nextRoom.doorList.find(
        (rd) => !rd.isSecret && rd.targetGx === fromCellGx && rd.targetGy === fromCellGy
      );
      const spawnX = returnDoor ? returnDoor.entryX : nextRoom.safeCenterX;
      const spawnY = returnDoor ? returnDoor.entryY : nextRoom.safeCenterY;
      // Always pass an ACTUAL occupied grid cell (d.targetGx, d.targetGy) — never nextRoom.gx/gy which is the empty notch on L_tl rooms!
      this.enterRoom(d.targetGx, d.targetGy, spawnX, spawnY);
      return true;
    }
    return false;
  }

  private triggerSacrificeAltar(room: FloorRoom): void {
    const p = this.player;
    this.hurtPlayer(1);
    room.sacrificeCount = (room.sacrificeCount ?? 0) + 1;
    const n = room.sacrificeCount;
    const cx = STAGE_W / 2;
    const cy = STAGE_H / 2;
    this.spawnParticles(cx, cy, '#dc2626', 20, 155);

    if (n === 1 || n === 2) {
      if (gameRng.next() < 0.5) {
        room.pickups.push({ id: nextGenId(), x: cx + (n === 1 ? -48 : 48), y: cy + 28, kind: 'gold', value: 1, coinKind: 'penny', bobPhase: 0 });
        this.addText(cx, cy - 32, `SACRIFICE #${n}: +1g`, '#facc15');
      } else {
        this.addText(cx, cy - 32, `SACRIFICE #${n}...`, '#94a3b8');
      }
    } else if (n === 3) {
      if (gameRng.next() < 0.67) {
        this.sacrificeBlessingBonus = Math.min(0.45, this.sacrificeBlessingBonus + 0.2);
        sfx.secretReveal();
        this.relicBanner = 'YOU FEEL BLESSED!! (+CATHEDRAL ANGEL CHANCE)';
        this.relicBannerTimer = 3.4;
      } else {
        this.addText(cx, cy - 32, 'SACRIFICE #3...', '#94a3b8');
      }
    } else if (n === 4) {
      if (gameRng.next() < 0.5) {
        room.pickups.push({ id: nextGenId(), x: cx - 64, y: cy + 16, kind: 'gold_chest', bobPhase: 0 });
        sfx.secretReveal();
        this.addText(cx, cy - 32, 'SACRIFICE #4: TREASURE CHEST!', '#facc15');
      } else {
        this.addText(cx, cy - 32, 'SACRIFICE #4...', '#94a3b8');
      }
    } else if (n === 5) {
      if (gameRng.next() < 0.67) {
        this.sacrificeBlessingBonus = Math.min(0.45, this.sacrificeBlessingBonus + 0.25);
        sfx.secretReveal();
        this.relicBanner = 'YOU FEEL BLESSED!! (+CATHEDRAL ANGEL CHANCE)';
        this.relicBannerTimer = 3.4;
      } else {
        for (let k = -1; k <= 1; k++) {
          room.pickups.push({ id: nextGenId(), x: cx + k * 28, y: cy + 44, kind: 'gold', value: 1, coinKind: 'penny', bobPhase: k });
        }
        this.addText(cx, cy - 32, 'SACRIFICE #5: +3g!', '#facc15');
      }
    } else if (n === 6) {
      if (gameRng.next() < 0.33) {
        const angelRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, true, 'cathedral', this.getPoolOpts('cathedral'));
        room.pickups.push({ id: nextGenId(), x: cx, y: cy - 68, kind: 'relic', relic: angelRelic, bobPhase: 0 });
        sfx.legendaryBeam();
        this.relicBanner = 'SACRIFICE #6: CATHEDRAL BLESSING BESTOWED!!';
        this.relicBannerTimer = 3.8;
      } else {
        room.pickups.push({ id: nextGenId(), x: cx + 64, y: cy + 16, kind: 'gold_chest', bobPhase: 0 });
        sfx.secretReveal();
        this.addText(cx, cy - 32, 'SACRIFICE #6: TREASURE CHEST!', '#facc15');
      }
    } else if (n === 7) {
      if (gameRng.next() < 0.33) {
        const angelRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, true, 'cathedral', this.getPoolOpts('cathedral'));
        room.pickups.push({ id: nextGenId(), x: cx, y: cy - 68, kind: 'relic', relic: angelRelic, bobPhase: 0 });
        sfx.legendaryBeam();
        this.relicBanner = 'SACRIFICE #7: ANGEL RELIC MANIFESTED!!';
        this.relicBannerTimer = 3.8;
      } else {
        room.pickups.push({ id: nextGenId(), x: cx, y: cy + 56, kind: 'soul_heart', value: 2, bobPhase: 0 });
        sfx.pickup();
        this.addText(cx, cy - 32, 'SACRIFICE #7: SOUL SHIELD!', '#60a5fa');
      }
    } else if (n === 8) {
      for (let k = 0; k < 4; k++) {
        const ang = (Math.PI * 2 * k) / 4 + Math.PI / 4;
        this.zones.push({ x: cx + Math.cos(ang) * 90, y: cy + Math.sin(ang) * 75, radius: 74, timer: 1.05 + k * 0.1, maxTimer: 1.15, kind: 'bomb', color: '#ef4444' });
      }
      sfx.bombPlace();
      this.addText(cx, cy - 32, 'SACRIFICE #8: TROLL BOMBS!!', '#ef4444');
    } else if (n === 9 || n === 11) {
      const who: 'uriel' | 'gabriel' = n === 9 ? 'uriel' : 'gabriel';
      room.cleared = false;
      const mult = getDifficultyMultipliers(this.runConfig, this.loopCount);
      const angelHp = Math.round((170 + Math.pow(this.floorIndex + 1, 1.65) * 95) * (who === 'gabriel' ? 1.25 : 1) * mult.enemyHp);
      const angel = createEnemyFromTemplate(
        {
          name: who === 'uriel' ? 'URIEL, RADIANT ARCHANGEL' : 'GABRIEL, SERAPHIM LORD',
          sprite: 'boss_whitemane',
          behavior: who === 'uriel' ? 'orbital_laser' : 'meteor_caster',
          hp: angelHp,
          speed: 98,
          boltColor: '#fef08a',
          flying: true,
        },
        cx,
        cy - 92,
        false,
        1,
        mult.enemySpeed
      );
      angel.isRare = true;
      angel.rareSubtitle = 'Sacrifice Room Guardian Angel';
      angel.isSacrificeAngel = who;
      angel.radius = 25;
      room.enemies.push(angel);
      sfx.bossIntro();
      this.relicBanner = `SACRIFICE #${n}: ${angel.name} DESCENDS!!`;
      this.relicBannerTimer = 4.2;
    } else if (n === 10) {
      sfx.legendaryBeam();
      if (gameRng.next() < 0.5) {
        for (let k = -2; k <= 2; k++) {
          room.pickups.push({ id: nextGenId(), x: cx + k * 34, y: cy + 58, kind: 'soul_heart', value: 2, bobPhase: k * 0.4 });
        }
        this.relicBanner = 'SACRIFICE #10: BLESSED WITH 5 SOUL SHIELDS!!';
      } else {
        room.pickups.push(
          { id: nextGenId(), x: cx - 50, y: cy + 56, kind: 'gold', value: 10, coinKind: 'dime', bobPhase: 0 },
          { id: nextGenId(), x: cx, y: cy + 62, kind: 'gold', value: 10, coinKind: 'dime', bobPhase: 0.6 },
          { id: nextGenId(), x: cx + 50, y: cy + 56, kind: 'gold', value: 10, coinKind: 'dime', bobPhase: 1.2 }
        );
        this.relicBanner = 'SACRIFICE #10: 30 GOLD JACKPOT!!';
      }
      this.relicBannerTimer = 4.0;
    } else if (n >= 12) {
      if (gameRng.next() < 0.5) {
        const darkRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, true, 'old_god', this.getPoolOpts('old_god'));
        room.pickups.push(
          { id: nextGenId(), x: cx, y: cy - 68, kind: 'relic', relic: darkRelic, bobPhase: 0 },
          { id: nextGenId(), x: cx - 48, y: cy + 54, kind: 'soul_heart', value: 2, isDarkHeart: true, bobPhase: 0.5 },
          { id: nextGenId(), x: cx + 48, y: cy + 54, kind: 'soul_heart', value: 2, isDarkHeart: true, bobPhase: 1.0 }
        );
        sfx.legendaryBeam();
        this.relicBanner = 'SACRIFICE #12: DARK SANCTUM TREASURE UNLEASHED!!';
        this.relicBannerTimer = 4.2;
      } else {
        this.addText(cx, cy - 32, `SACRIFICE #${n}...`, '#94a3b8');
      }
    }
    this.emitHud();
  }

  private spawnNextChallengeWave(room: FloorRoom): void {
    const isBossChal = room.kind === 'boss_challenge';
    room.challengeWave = (room.challengeWave ?? 0) + 1;
    const wave = room.challengeWave;
    const total = room.challengeTotalWaves ?? (isBossChal ? 2 : 3);
    const mult = getDifficultyMultipliers(this.runConfig, this.loopCount);
    const count = isBossChal ? 2 : 3 + wave;
    const spawned: RoomEnemy[] = [];
    for (let i = 0; i < count; i++) {
      const tpl = gameRng.pick(this.floorDef.enemyPool);
      const isElite = isBossChal || (wave >= 2 && i === 0);
      const e = createEnemyFromTemplate(
        tpl,
        STAGE_W / 2,
        STAGE_H / 2,
        isElite,
        mult.enemyHp * (isBossChal ? 1.45 : 1.05),
        mult.enemySpeed
      );
      if (isBossChal) e.radius += 3;
      spawned.push(e);
    }
    this.relocateEnemiesAwayFrom(room, spawned, this.player.x, this.player.y, 210);
    for (const e of spawned) {
      e.abilityTimer = Math.max(e.abilityTimer, 0.85);
      room.enemies.push(e);
      this.spawnParticles(e.x, e.y, isBossChal ? '#ef4444' : '#facc15', 16, 140);
    }
    sfx.skill();
    this.addText(STAGE_W / 2, STAGE_H / 2 - 42, `${isBossChal ? 'BOSS CHALLENGE' : 'CHALLENGE'} WAVE ${wave}/${total}!!`, isBossChal ? '#ef4444' : '#facc15');
    this.emitHud();
  }

  private triggerDiceRoomEffect(room: FloorRoom, pip: 1 | 2 | 3 | 4 | 5 | 6): void {
    const p = this.player;
    sfx.legendaryBeam();
    this.spawnParticles(STAGE_W / 2, STAGE_H / 2, '#38bdf8', 36, 220);

    const rerollPickupsInRoom = (targetRoom: FloorRoom) => {
      for (const pk of targetRoom.pickups) {
        if (pk.kind === 'gold' || pk.kind === 'heart' || pk.kind === 'soul_heart' || pk.kind === 'bomb' || pk.kind === 'battery' || pk.kind === 'reroll' || pk.kind === 'sack') {
          const r = gameRng.next();
          if (r < 0.24) {
            const c = rollIsaacCoin(p.luck, p.humbleBundle);
            pk.kind = 'gold';
            pk.value = c.value;
            pk.coinKind = c.coinKind;
          } else if (r < 0.44) {
            const h = rollIsaacHeart(this.ownedRelicIds.has('rb_173_mitre'), this.runConfig.challengeId === 'chal_hardcore');
            pk.kind = h.kind;
            pk.value = h.value;
            pk.isDarkHeart = h.isDark;
          } else if (r < 0.62) {
            pk.kind = 'bomb';
            pk.value = gameRng.next() < 0.25 ? 2 : 1;
          } else if (r < 0.74) {
            pk.kind = 'battery';
            pk.value = 1;
          } else if (r < 0.86) {
            pk.kind = 'reroll';
            pk.value = 1;
          } else {
            pk.kind = 'gold_chest';
          }
        }
      }
    };

    const rerollFloorPedestals = () => {
      for (const r of new Set(this.rooms.values())) {
        for (const pk of r.pickups) {
          if ((pk.kind === 'relic' || pk.kind === 'shop_relic' || pk.kind === 'challenge_reward') && pk.relic) {
            const rPool =
              r.kind === 'secret' ? 'secret' : r.kind === 'observatory' ? 'observatory' : r.kind === 'shop' ? 'shop' : r.kind === 'library' ? 'library' : r.kind === 'cursed' ? 'curse' : 'treasure';
            pk.relic = rollRelic(this.ownedRelicIds, this.heroClass.id, p.activeSpec?.id, false, rPool === 'treasure' ? undefined : rPool, this.getPoolOpts(rPool));
          }
        }
      }
    };

    if (pip === 1) {
      this.rerollEntireBuild();
      this.relicBanner = 'DICE ROOM (1-PIP · D4): YOUR BUILD HAS BEEN REROLLED!!';
    } else if (pip === 2) {
      rerollPickupsInRoom(room);
      this.relicBanner = 'DICE ROOM (2-PIP · D20): ROOM PICKUPS REROLLED!!';
    } else if (pip === 3) {
      for (const r of new Set(this.rooms.values())) rerollPickupsInRoom(r);
      this.relicBanner = 'DICE ROOM (3-PIP): ALL FLOOR PICKUPS REROLLED!!';
    } else if (pip === 4) {
      rerollFloorPedestals();
      this.relicBanner = 'DICE ROOM (4-PIP · D6): ALL FLOOR ITEMS REROLLED!!';
    } else if (pip === 5) {
      this.relicBanner = 'DICE ROOM (5-PIP · FORGET ME NOW): FLOOR REGENERATED!!';
      this.relicBannerTimer = 4.2;
      this.loadFloor(this.floorIndex, this.currentUseAlt, this.activeRaidLair);
      return;
    } else {
      this.rerollEntireBuild();
      for (const r of new Set(this.rooms.values())) rerollPickupsInRoom(r);
      rerollFloorPedestals();
      this.relicBanner = 'DICE ROOM (6-PIP · D100): EVERYTHING REROLLED!!';
    }
    this.relicBannerTimer = 4.2;
  }

  private openRedChest(pk: RoomPickup, idx: number, room: FloorRoom): void {
    room.pickups.splice(idx, 1);
    sfx.secretReveal();
    this.spawnParticles(pk.x, pk.y, '#f43f5e', 24, 160);
    const roll = gameRng.next();
    if (roll < 0.3) {
      const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'curse', this.getPoolOpts('curse'));
      room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: rel, bobPhase: 0 });
      this.addText(pk.x, pk.y - 26, 'CURSE RELIC!!', '#c084fc');
    } else if (roll < 0.58) {
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 16, y: pk.y, kind: 'soul_heart', value: 2, isDarkHeart: true, bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 16, y: pk.y, kind: 'soul_heart', value: 2, bobPhase: 0.6 }
      );
      this.addText(pk.x, pk.y - 26, 'DARK & SOUL SHIELDS!', '#f43f5e');
    } else if (roll < 0.8) {
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 16, y: pk.y, kind: 'bomb', value: 2, bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 16, y: pk.y, kind: 'gold', value: 5, coinKind: 'nickel', bobPhase: 0.7 }
      );
      this.addText(pk.x, pk.y - 26, 'CURSED STASH!', '#fb923c');
    } else {
      // Iconic Isaac Red Chest Spider/Imp Ambush!
      const mult = getDifficultyMultipliers(this.runConfig, this.loopCount);
      for (const ox of [-26, 26]) {
        const sp = createEnemyFromTemplate(
          { name: 'Crypt Spider', sprite: 'sfk_bat', behavior: 'leaper', hp: Math.round(24 + this.floorIndex * 18), speed: 110, boltColor: '#f43f5e' },
          pk.x + ox,
          pk.y,
          false,
          mult.enemyHp,
          mult.enemySpeed
        );
        sp.radius = 13;
        room.enemies.push(sp);
      }
      room.cleared = false;
      this.addText(pk.x, pk.y - 26, 'AMBUSH SPIDERS!!', '#ef4444');
    }
    this.emitHud();
  }

  private openGoldChest(pk: RoomPickup, idx: number, room: FloorRoom): void {
    room.pickups.splice(idx, 1);
    sfx.secretReveal();
    this.spawnParticles(pk.x, pk.y, '#facc15', 24, 155);
    const roll = gameRng.next();
    if (roll < 0.36) {
      const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, false, undefined, this.getPoolOpts('treasure'));
      room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: rel, bobPhase: 0 });
      this.addText(pk.x, pk.y - 26, 'CHEST RELIC!!', '#facc15');
    } else if (roll < 0.7) {
      const c1 = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
      const c2 = rollIsaacCoin(this.player.luck, this.player.humbleBundle);
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 18, y: pk.y, kind: 'gold', value: c1.value, coinKind: c1.coinKind, bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 18, y: pk.y, kind: 'gold', value: c2.value, coinKind: c2.coinKind, bobPhase: 0.7 },
        { id: nextGenId(), x: pk.x, y: pk.y + 18, kind: 'bomb', value: 1, bobPhase: 1.3 }
      );
      this.addText(pk.x, pk.y - 26, 'GOLDEN LOOT!', '#facc15');
    } else {
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 18, y: pk.y, kind: 'consumable', consumable: rollConsumable(this.player.consumable?.id), bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 18, y: pk.y, kind: 'soul_heart', value: 2, bobPhase: 0.8 }
      );
      this.addText(pk.x, pk.y - 26, 'POTION & SHIELD!', '#60a5fa');
    }
    this.emitHud();
  }

  private pickFarSafeSpot(
    room: FloorRoom,
    avoidX: number,
    avoidY: number,
    minDist: number,
    radius: number,
    flying: boolean,
    occupied: { x: number; y: number }[] = []
  ): { x: number; y: number } {
    const valid: { x: number; y: number; dist: number }[] = [];
    const pad = Math.max(36, radius + 16);
    for (let gx = room.floorLeft + pad; gx <= room.floorRight - pad; gx += 48) {
      for (let gy = room.floorTop + pad; gy <= room.floorBottom - pad; gy += 44) {
        if (room.cutoutRect && this.circleHitsRect(gx, gy, radius + 10, room.cutoutRect)) continue;
        const dist = Math.hypot(gx - avoidX, gy - avoidY);
        if (dist < minDist) continue;
        if (
          !flying &&
          (room.solids.some((s) => this.circleHitsRect(gx, gy, radius + 6, s)) ||
            room.pits.some((pit) => !pit.bridged && this.circleHitsRect(gx, gy, radius + 6, pit)))
        ) {
          continue;
        }
        if (occupied.some((o) => Math.hypot(o.x - gx, o.y - gy) < 48)) continue;
        valid.push({ x: gx, y: gy, dist });
      }
    }
    if (valid.length > 0) {
      valid.sort((a, b) => b.dist - a.dist);
      const topSlice = valid.slice(0, Math.max(1, Math.min(8, Math.ceil(valid.length * 0.45))));
      const pick = topSlice[Math.floor(Math.random() * topSlice.length)];
      return { x: pick.x, y: pick.y };
    }
    return { x: room.safeCenterX, y: room.safeCenterY };
  }

  private relocateEnemiesAwayFrom(room: FloorRoom, enemies: RoomEnemy[], avoidX: number, avoidY: number, minDist: number): void {
    const placed: { x: number; y: number }[] = [];
    for (const e of enemies) {
      if (Math.hypot(e.x - avoidX, e.y - avoidY) >= minDist) placed.push({ x: e.x, y: e.y });
    }
    for (const e of enemies) {
      if (Math.hypot(e.x - avoidX, e.y - avoidY) < minDist) {
        const safe = this.pickFarSafeSpot(room, avoidX, avoidY, minDist, e.radius, e.flying, placed);
        e.x = safe.x;
        e.y = safe.y;
        e.vx = 0;
        e.vy = 0;
        placed.push({ x: e.x, y: e.y });
      }
    }
  }

  private enterRoom(gx: number, gy: number, spawnX: number, spawnY: number): void {
    const next = this.rooms.get(this.keyOf(gx, gy));
    if (!next) return;
    const validCell = next.occupiedCells[0] ?? { gx, gy };
    this.currentGx = validCell.gx;
    this.currentGy = validCell.gy;
    next.visited = true;
    next.known = true;
    this.revealNeighbors(validCell.gx, validCell.gy);

    this.player.x = spawnX;
    this.player.y = spawnY;
    this.snapCameraToPlayer(next);
    this.player.entryGraceTimer = 0.45;
    this.player.roomShieldReady = this.player.roomShield;
    this.player.roomBonusDamage = 0;
    this.player.roomFlight = false;
    this.player.roomHoming = false;
    this.player.roomStomp = false;
    this.player.stillTimer = 0;
    this.player.taurusTimer = 0;
    this.player.threeDollarRoomMod = this.player.threeDollarBill
      ? gameRng.pick(['homing', 'bounce', 'burn', 'chill', ''])
      : '';
    this.player.roomWatchMode = this.player.brokenWatch
      ? gameRng.pick(['slow', 'normal', 'normal', 'fast'] as const)
      : 'normal';
    this.player.deflectWispX = spawnX - 38;
    this.player.deflectWispY = spawnY - 18;
    for (const f of this.familiars) {
      f.x = spawnX - 24;
      f.y = spawnY + 12;
    }
    if (this.ludovicoOrb) {
      this.ludovicoOrb.x = spawnX + 48;
      this.ludovicoOrb.y = spawnY;
    }
    if (this.runConfig.raceId === 'night_elf' && !next.cleared) {
      this.player.vanishTimer = Math.max(this.player.vanishTimer, 1.4);
    }
    this.player.consecrationTimer = 0;
    this.player.whirlwindTimer = 0;
    this.player.smokeBombTimer = 0;
    this.player.poolHurtAccum = 0;
    this.clearRoomEntities();
    this.roomDamageTaken = 0;
    this.roomClock = 0;
    this.volcanicTimer = 3.2;
    this.roomFade = 0.65;
    this.portalShockwaves = [];

    if (next.isLeeroyAmbush && !next.cleared) {
      sfx.bossIntro();
      this.relicBanner = '★ "TIME\'S UP, LET\'S DO THIS — LEEEEROY JENKINS!!" ★';
      this.relicBannerTimer = 4.2;
    }

    if (!next.cleared && next.enemies.length > 0) {
      this.relocateEnemiesAwayFrom(next, next.enemies, spawnX, spawnY, 245);
      for (const e of next.enemies) {
        e.abilityTimer = Math.max(e.abilityTimer, 0.85);
        e.secondaryTimer = Math.max(e.secondaryTimer, 1.35);
        e.telegraphTimer = 0;
        e.lungeTimer = 0;
      }
    }

    // Trigger Boss VS Intro Splash Card & switch music to Boss theme!
    if (next.kind === 'boss' && !next.cleared && !next.bossIntroShown) {
      next.bossIntroShown = true;
      this.bossIntroTimer = 1.85;
      sfx.bossIntro();
      sfx.setMusicMode('boss');
      if (this.floorDef.boss.pattern === 'onyxia_breath') {
        this.onyxiaEggs = [
          { x: 148, y: 175, hatched: false },
          { x: 148, y: 365, hatched: false },
          { x: 812, y: 175, hatched: false },
          { x: 812, y: 365, hatched: false },
        ];
      }
    } else if (next.kind !== 'boss') {
      const biome = this.activeRaidLair === 'cthun' ? 'void' : biomeFromDecorStyle(this.floorDef.decorStyle);
      sfx.setMusicMode('dungeon', biome);
    }

    this.companions = this.companions.filter((c) => c.life < 0);
    for (const pet of this.companions) {
      pet.x = spawnX;
      pet.y = spawnY;
    }

    sfx.click();
    this.emitHud();
  }

  private buildMechanicHud(): { label: string; value: string; pct: number; color: string } {
    const p = this.player;
    const id = this.heroClass.id;
    switch (id) {
      case 'warrior': return { label: 'RAGE', value: `${Math.round(p.classMeter)}/100`, pct: p.classMeter, color: '#ef4444' };
      case 'mage': return { label: 'SHATTER', value: '1.35x VS FROST', pct: 100, color: '#3FC7EB' };
      case 'hunter': return { label: 'TIMBER WOLF', value: 'ACTIVE PET', pct: 100, color: '#AAD372' };
      case 'rogue': return { label: 'COMBO PTS', value: `${Math.floor(p.classMeter)} / 5`, pct: (Math.floor(p.classMeter) / 5) * 100, color: '#FFF468' };
      case 'priest': return { label: 'ATONEMENT', value: `${Math.round(p.classMeter)}%`, pct: p.classMeter, color: '#fef08a' };
      case 'warlock': return { label: 'SOUL SHARDS', value: `${Math.floor(p.classMeter)} / 3`, pct: (Math.floor(p.classMeter) / 3) * 100, color: '#c084fc' };
      case 'paladin': return { label: 'HOLY POWER', value: `${Math.floor(p.classMeter)} / 3`, pct: (Math.floor(p.classMeter) / 3) * 100, color: '#facc15' };
      case 'shaman': return { label: 'STORM TOTEM', value: this.companions.some((c) => c.kind === 'totem') ? 'ZAPPING' : 'READY', pct: this.companions.some((c) => c.kind === 'totem') ? 100 : 40, color: '#38bdf8' };
      case 'druid': return { label: 'ECLIPSE', value: p.eclipsePhase === 'solar' ? 'SOLAR (+DMG)' : 'LUNAR (+SPD)', pct: 100, color: p.eclipsePhase === 'solar' ? '#fb923c' : '#93c5fd' };
      case 'kage': return { label: 'SHADOW CLONE', value: this.companions.some((c) => c.kind === 'kage_clone') ? 'ACTIVE' : 'READY', pct: this.companions.some((c) => c.kind === 'kage_clone') ? 100 : 50, color: '#e11d48' };
    }
  }

  private emitHud(): void {
    const room = this.currentRoom();
    const p = this.player;
    if (!this.runConfig.trainingMode) {
      const st = saveStore.getData().stats;
      if (p.gold > (st.maxGoldHeldRun ?? 0)) {
        saveStore.recordStat('maxGoldHeldRun', p.gold);
      }
      const redHearts = Math.floor(p.maxHp / 2);
      if (redHearts > (st.maxHeartsRun ?? 0)) {
        saveStore.recordStat('maxHeartsRun', redHearts);
      }
    }
    const boss = room.enemies.find((e) => e.isBoss);
    const rare = room.enemies.find((e) => e.isRare);
    const mech = this.buildMechanicHud();
    const nextFloor = DUNGEON_FLOORS[this.floorIndex + 1];

    const subTag = room.isAmbush
      ? `WAVE ${room.waveNumber}/2 · ${room.templateLabel.toUpperCase()}`
      : room.templateLabel
      ? room.templateLabel.toUpperCase()
      : '';

    // Compute Tier Set counts
    const setCounts = new Map<TierSetId, number>();
    for (const r of this.ownedRelics) {
      if (r.tierSetId) setCounts.set(r.tierSetId, (setCounts.get(r.tierSetId) ?? 0) + 1);
    }
    const activeTierSets = Array.from(setCounts.entries()).map(([id, count]) => {
      const def = TIER_SETS[id];
      return {
        name: def.name,
        bonusName: def.bonusName,
        count,
        needed: def.piecesNeeded,
        fullBonusName: def.fullBonusName,
        fullNeeded: def.fullPiecesNeeded,
        color: def.color,
      };
    });

    const activeTransformations = TRANSFORMATIONS.map((tr) => {
      const count = this.touchedTransformItems.get(tr.id)?.size ?? 0;
      return {
        id: tr.id,
        name: tr.name,
        subtitle: tr.subtitle,
        description: tr.plainSummary,
        color: tr.color,
        count,
        needed: tr.needed,
        active: this.activeTransformations.has(tr.id),
      };
    }).filter((t) => t.count > 0 || t.active);

    const activeSynergies = NAMED_SYNERGIES.filter((s) => this.triggeredSynergies.has(s.id)).map((s) => ({
      name: s.name,
      desc: s.desc,
      color: s.color,
    }));

    const diffLabel =
      this.runConfig.difficulty === 'boss_rush'
        ? 'BOSS RUSH'
        : this.runConfig.difficulty === 'mythic'
        ? `MYTHIC +${this.runConfig.mythicLevel}`
        : this.runConfig.difficulty === 'heroic'
        ? 'HEROIC'
        : 'NORMAL';
    const kb = saveStore.getData().settings.keybinds;
    const raceDef = RACE_MAP[this.runConfig.raceId];
    const nextFloorDef =
      this.pendingRaidLair !== 'none'
        ? RAID_LAIR_FLOORS[this.pendingRaidLair]
        : this.pendingAltPath
        ? ALT_DUNGEON_FLOORS[this.floorIndex + 2] ?? nextFloor
        : nextFloor;
    const activeChallenge = this.runConfig.challengeId ? CHALLENGE_MAP[this.runConfig.challengeId] : null;
    const victoryTitle =
      this.activeRaidLair === 'onyxia'
        ? 'ONYXIA, BROODMOTHER SLAIN!!'
        : this.activeRaidLair === 'cthun'
        ? "C'THUN, OLD GOD VANQUISHED!!"
        : this.runStats.naxxCleared
        ? 'NAXXRAMAS CONQUERED!!'
        : 'MOLTEN CORE CONQUERED!';
    const floorEventLabel =
      this.floorEvent === 'treasure_goblin'
        ? 'TREASURE GOBLIN'
        : this.floorEvent === 'fog_curse'
        ? 'CURSE OF FOG (+50% GOLD)'
        : this.floorEvent === 'blood_moon'
        ? 'BLOOD MOON (+VAULT)'
        : this.floorEvent === 'naaru_blessing'
        ? 'NAARU BLESSING'
        : null;

    const nowSec = performance.now() / 1000;
    this.damageLog = this.damageLog.filter((d) => nowSec - d.t <= 5.0);
    const dmgWindowSum = this.damageLog.reduce((s, d) => s + d.dmg, 0);
    const liveDps = Math.round(dmgWindowSum / 5.0);
    const critRatePct = this.totalShotsHit > 0 ? Math.round((this.totalCrits / this.totalShotsHit) * 100) : 0;

    let artifactQuest: { name: string; pieceName: string; color: string } | null = null;
    if (!this.forgedArtifact) {
      for (const art of ARTIFACTS) {
        if ((this.artifactParts[art.id] ?? 0) === 1) {
          artifactQuest = { name: art.shortName, pieceName: art.part2Name, color: art.color };
          break;
        }
      }
    }

    const activeCurseNames = (this.runConfig.curses ?? []).map((id) => RAID_CURSE_MAP[id]?.shortName ?? id);

    this.onHudUpdate({
      hp: p.hp,
      maxHp: p.maxHp,
      soulHp: p.soulHp,
      gold: p.gold,
      bombs: p.bombs,
      rerolls: p.rerolls,
      materials: p.materials,
      loopCount: this.loopCount,
      raceName: raceDef?.name ?? 'Human',
      raceTrait: raceDef?.traitName ?? 'Diplomacy',
      floorEventLabel,
      floorNumber: this.floorDef.floorNumber,
      floorTotal: this.floorDef.secretWing ? 9 : 8,
      floorLabel: this.runConfig.trainingMode
        ? 'IRONFORGE TRAINING GROUNDS'
        : `${this.loopCount > 0 ? `LOOP +${this.loopCount} · ` : ''}FLOOR ${this.floorDef.roman} — ${this.floorDef.name.toUpperCase()}`,
      roomName: room.name,
      roomSubTag: subTag,
      roomKind: room.kind,
      difficultyLabel: this.runConfig.trainingMode ? 'TRAINING' : diffLabel,
      affixes: this.runConfig.affixes.map((a) => a.toUpperCase()),
      curses: activeCurseNames,
      renownMultPct: Math.round(this.renownMult() * 100),
      runSeed: this.runSeed,
      isTrainingMode: Boolean(this.runConfig.trainingMode),
      forgedArtifact: this.forgedArtifact
        ? {
            id: this.forgedArtifact.id,
            name: this.forgedArtifact.name,
            shortName: this.forgedArtifact.shortName,
            description: this.forgedArtifact.description,
            color: this.forgedArtifact.color,
          }
        : null,
      artifactQuest,
      dpsMetrics: {
        dps: liveDps,
        peakCrit: this.peakCrit,
        critRatePct,
        parries: this.totalParries,
      },
      canFastTravel: room.cleared && !this.runConfig.curses?.includes('curse_no_map') && !this.runConfig.trainingMode,
      specName: p.activeSpec?.name ?? null,
      specColor: p.activeSpec?.color ?? null,
      trinketName: p.activeItem?.name ?? null,
      trinketCharge: p.trinketCharge,
      trinketMaxCharge: p.activeItem?.activeCharge ?? 0,
      trinketColor: p.activeItem?.color ?? '#94a3b8',
      activeItemId: p.activeItem?.id ?? null,
      activeItemIcon: p.activeItem ? getRelicIconDataUrl(p.activeItem) : null,
      activeTimedPct:
        p.activeItem?.activeCharge === -1
          ? Math.max(0, Math.min(1, 1 - p.activeTimedTimer / Math.max(0.1, p.activeItem.activeChargeTime ?? 4)))
          : null,
      activeOneTime: Boolean(p.activeItem?.oneTimeUse),
      activeIsInstant: p.activeItem?.activeCharge === 0 && !p.activeItem?.oneTimeUse,
      blackHeartCount: p.blackHeartCount,
      consumableName: p.consumable?.name ?? null,
      consumableColor: p.consumable?.color ?? '#94a3b8',
      consumableDesc: p.consumable?.description ?? '',
      enchantName: p.weaponEnchant?.name ?? null,
      enchantColor: p.weaponEnchant?.color ?? '#94a3b8',
      worldBuffs: p.worldBuffs.map((w) => ({ shortName: w.def.shortName, hitsLeft: w.hitsLeft, color: w.def.color })),
      absorbCharges: p.absorbCharges,
      cheatDeathCharges: p.cheatDeathCharges + (p.consumable?.id === 'soulstone_revive' ? 1 : 0),
      bossPhaseBanner: this.bossPhaseBanner
        ? { text: this.bossPhaseBanner.text, portrait: this.bossPhaseBanner.portrait, color: this.bossPhaseBanner.color }
        : null,
      keyLabels: {
        interact: formatKeyCode(kb.interact),
        bomb: formatKeyCode(kb.bomb),
        trinket: formatKeyCode(kb.trinket),
        consumable: formatKeyCode(kb.consumable),
        reroll: formatKeyCode(kb.reroll),
        dash: formatKeyCode(kb.dash),
      },
      dashName: CLASS_DASH_NAMES[this.heroClass.id] ?? 'Combat Dash',
      dashCooldown: p.dashCooldown,
      dashMaxCooldown: p.dashMaxCooldown,
      parryCritReady: p.parryCritReady,
      rareHp: rare ? Math.max(0, rare.hp) : 0,
      rareMaxHp: rare ? rare.maxHp : 0,
      rareName: rare ? rare.name : '',
      rareSubtitle: rare?.rareSubtitle ?? '',
      challengeName: activeChallenge ? activeChallenge.name : null,
      challengeBadge: activeChallenge ? activeChallenge.badge : null,
      victoryTitle,
      skillName: p.activeSpec?.specSkillName ?? this.heroClass.signatureSkill.name,
      skillIconId: p.activeSpec?.specSkillIcon ?? this.heroClass.signatureSkill.iconId ?? 'skill_whirlwind',
      skillColor: p.activeSpec?.color ?? this.heroClass.color,
      skillDesc: p.activeSpec?.specSkillDesc ?? this.heroClass.signatureSkill.description,
      skillCooldown: p.skillCooldown,
      skillMaxCooldown: this.heroClass.signatureSkill.cooldown * this.effectiveCooldownMult(),
      mechanicLabel: mech.label,
      mechanicValue: mech.value,
      mechanicPct: mech.pct,
      mechanicColor: mech.color,
      bossHp: boss ? Math.max(0, boss.hp) : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      bossName: boss && boss.bossPhase > 1 ? `${this.floorDef.boss.name} (PHASE ${boss.bossPhase})` : this.floorDef.boss.name,
      bossSubtitle: this.floorDef.boss.subtitle,
      bossIntro:
        this.bossIntroTimer > 0
          ? {
              bossName: this.floorDef.boss.name,
              bossSubtitle: this.floorDef.boss.subtitle,
              bossPortrait: this.floorDef.boss.portrait,
              floorName: `Floor ${this.floorDef.roman} — ${this.floorDef.name}`,
              accentColor: this.floorDef.accentColor,
            }
          : null,
      hoveredItem: this.outcome === 'playing' && this.bossIntroTimer <= 0 ? this.buildHoveredItemInfo(room) : null,
      minimap: Array.from(this.rooms.entries()).map(([coordKey, r]) => {
        const [gxStr, gyStr] = coordKey.split(',');
        const gx = Number(gxStr);
        const gy = Number(gyStr);
        const nRoom = this.rooms.get(this.keyOf(gx, gy - 1));
        const sRoom = this.rooms.get(this.keyOf(gx, gy + 1));
        const eRoom = this.rooms.get(this.keyOf(gx + 1, gy));
        const wRoom = this.rooms.get(this.keyOf(gx - 1, gy));
        return {
          gx,
          gy,
          roomId: r.roomId,
          shape: r.shape,
          visited: r.visited,
          known: r.known,
          cleared: r.cleared,
          current: r.roomId === room.roomId,
          kind: r.kind,
          mergeN: Boolean(nRoom && nRoom.roomId === r.roomId),
          mergeS: Boolean(sRoom && sRoom.roomId === r.roomId),
          mergeE: Boolean(eRoom && eRoom.roomId === r.roomId),
          mergeW: Boolean(wRoom && wRoom.roomId === r.roomId),
        };
      }),
      relicBanner: this.relicBanner,
      collectedRelics: this.ownedRelics.map((r) => ({ id: r.id, name: r.name, summary: formatRelicHoverText(r), rarity: r.rarity, color: r.color })),
      collectedTalents: this.ownedTalents.map((t) => ({ id: t.id, name: t.name, description: formatEffectsQualitative(t.effects), color: t.color })),
      activeTierSets,
      activeTransformations,
      activeSynergies,
      liveStats: (() => {
        const effDmg = this.effectiveDamage();
        const effRate = 1 / this.effectiveFireDelay();
        const effSpd = this.effectiveMoveSpeed();
        const baseAltarChance = p.goatHead ? 1.0 : this.runOldGodDeals > 0 ? 0.72 : 0.44;
        const totalDealChance = this.floorIndex >= 8 ? 0 : p.goatHead || this.roomDamageTaken === 0 || this.sacrificeBlessingBonus > 0 ? 1.0 : baseAltarChance;
        const cathedralShare =
          this.runOldGodDeals === 0 && (this.roomDamageTaken === 0 || this.sacrificeBlessingBonus > 0)
            ? Math.min(0.95, 0.55 + this.sacrificeBlessingBonus)
            : this.sacrificeBlessingBonus >= 0.25
            ? Math.min(0.75, this.sacrificeBlessingBonus)
            : 0;
        return {
          damage: Number(effDmg.toFixed(1)),
          fireRate: Number(effRate.toFixed(1)),
          moveSpeed: Math.round(effSpd),
          critPct: Math.round(this.effectiveCritChance() * 100),
          range: Math.round(p.range),
          skillCd: Number((this.heroClass.signatureSkill.cooldown * this.effectiveCooldownMult()).toFixed(1)),
          speedIsaac: Number((effSpd / 200).toFixed(2)),
          tears: Number(effRate.toFixed(2)),
          damageExact: Number(effDmg.toFixed(2)),
          rangeIsaac: Number((p.range / 38).toFixed(2)),
          shotSpeed: Number((p.shotSpeedMult ?? 1).toFixed(2)),
          luck: Number((p.luck ?? 0).toFixed(2)),
          devilChancePct: Number((totalDealChance * (1 - cathedralShare) * 100).toFixed(1)),
          angelChancePct: Number((totalDealChance * cathedralShare * 100).toFixed(1)),
        };
      })(),
      difficulty: this.runConfig.difficulty,
      hasHolyMantle: p.absorbCharges > 0 || p.roomShield,
      talentChoices: this.pendingTalents,
      specChoices: this.pendingSpecs,
      saygeChoices: this.pendingSaygeChoices,
      runReagents: { ...this.runReagents },
      saygeFortune: this.saygeFortuneId
        ? (() => {
            const sf = SAYGE_FORTUNES.find((f) => f.id === this.saygeFortuneId);
            return sf ? { name: sf.buffName, color: sf.color } : null;
          })()
        : null,
      darkmoonCards: this.darkmoonCards,
      darkmoonDeckForged: this.darkmoonDeckForged,
      runElapsedSec: Math.floor(this.runElapsedSec),
      bossRushEligible:
        !this.bossRushCompletedThisRun &&
        !this.runConfig.trainingMode &&
        this.runConfig.difficulty !== 'boss_rush' &&
        this.floorIndex <= 3 &&
        this.runElapsedSec <= BOSS_RUSH_TIME_LIMIT_SEC,
      bossRushWaveInfo: room.isBossRushArena && (room.bossRushWave ?? 0) > 0 ? `WAVE ${room.bossRushWave} / 3` : null,
      nextFloorName: nextFloorDef ? `Floor ${nextFloorDef.roman} — ${nextFloorDef.name}` : 'Victory',
      runStats: { ...this.runStats },
      outcome: this.outcome,
    });
  }

  /* ==================== RENDERING (100% CRISP PIXEL ART, ZERO CANVAS EMOJIS!) ==================== */

  private render(): void {
    const ctx = this.ctx;
    const room = this.currentRoom();
    const p = this.player;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (this.shakeTime > 0 || this.cinematicShakeTimer > 0) {
      let sx = 0;
      let sy = 0;
      if (this.shakeTime > 0) {
        sx += (Math.random() - 0.5) * this.shakeIntensity * 2;
        sy += (Math.random() - 0.5) * this.shakeIntensity * 2;
      }
      if (this.cinematicShakeTimer > 0 && this.cinematicShakeDuration > 0) {
        // Controlled decaying seismic tremor for Boss Kills & Rare Portal Spawns!
        const decay = Math.pow(this.cinematicShakeTimer / this.cinematicShakeDuration, 1.35);
        const amp = this.cinematicShakeIntensity * decay;
        const tNow = performance.now() * 0.055;
        sx += Math.sin(tNow) * amp + (Math.random() - 0.5) * amp * 0.65;
        sy += Math.cos(tNow * 1.37) * amp * 0.85 + (Math.random() - 0.5) * amp * 0.5;
      }
      ctx.translate(sx, sy);
    }

    // Apply smooth Binding of Isaac room camera for multi-cell rooms (2x1, 1x2, 2x2, L-shaped)!
    ctx.save();
    ctx.translate(-Math.round(this.camX), -Math.round(this.camY));

    this.renderRoomBackground(ctx, room);

    this.renderFloorDressings(ctx, room);
    this.renderChasmPits(ctx, room);
    this.renderPools(ctx, room);
    this.renderSpikes(ctx, room);

    if (room.kind === 'start') {
      ctx.save();
      const chalk = 'rgba(232, 224, 200, 0.25)';
      const chalkDim = 'rgba(232, 224, 200, 0.16)';
      ctx.fillStyle = chalk;
      ctx.strokeStyle = chalk;
      ctx.lineWidth = 1.5;
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      if (this.runConfig.trainingMode) {
        ctx.fillText('TEST SPECS ABOVE [F]   ·   ATTACK DUMMY FOR LIVE DPS   ·   DASH [SHIFT] THROUGH BLUE BOLTS TO PARRY', STAGE_W / 2, STAGE_H / 2 + 128);
      } else if (this.floorIndex === 0) {
        // Authentic Binding of Isaac Basement Floor Chalk Controls Diagram!
        const kb = saveStore.getData().settings.keybinds;
        const kInt = formatKeyCode(kb.interact);
        const kBomb = formatKeyCode(kb.bomb);
        const kAct = formatKeyCode(kb.trinket);
        const kPot = formatKeyCode(kb.consumable);
        const kDash = formatKeyCode(kb.dash);
        const drawKey = (cx: number, cy: number, label: string, w = 22, h = 20) => {
          ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
          ctx.fillText(label, cx, cy + 4);
        };
        // Left cluster: WASD Move
        const lx = STAGE_W / 2 - 220;
        const cy = STAGE_H / 2 - 12;
        drawKey(lx, cy - 24, 'W');
        drawKey(lx - 26, cy, 'A');
        drawKey(lx, cy, 'S');
        drawKey(lx + 26, cy, 'D');
        ctx.fillStyle = chalkDim;
        ctx.fillText('MOVE', lx, cy + 28);
        ctx.fillStyle = chalk;

        // Right cluster: Arrows / Click Shoot
        const rx = STAGE_W / 2 + 220;
        drawKey(rx, cy - 24, '↑');
        drawKey(rx - 26, cy, '←');
        drawKey(rx, cy, '↓');
        drawKey(rx + 26, cy, '→');
        ctx.fillStyle = chalkDim;
        ctx.fillText('SHOOT / CLICK', rx, cy + 28);
        ctx.fillStyle = chalk;

        // Top chalk row: Bomb, Active, Potion, Pick Up
        const ty = STAGE_H / 2 - 102;
        drawKey(STAGE_W / 2 - 150, ty, kBomb, 24, 20);
        ctx.fillText('BOMB', STAGE_W / 2 - 150, ty + 24);
        drawKey(STAGE_W / 2 - 50, ty, kAct, 24, 20);
        ctx.fillText('ACTIVE', STAGE_W / 2 - 50, ty + 24);
        drawKey(STAGE_W / 2 + 50, ty, kPot, 24, 20);
        ctx.fillText('POTION', STAGE_W / 2 + 50, ty + 24);
        drawKey(STAGE_W / 2 + 150, ty, kInt, 24, 20);
        ctx.fillText('PICK UP', STAGE_W / 2 + 150, ty + 24);

        // Bottom chalk row: Class Skill & Dash/Parry
        const by = STAGE_H / 2 + 104;
        drawKey(STAGE_W / 2 - 86, by, 'SPACE', 58, 20);
        ctx.fillText('SKILL', STAGE_W / 2 - 86, by + 24);
        drawKey(STAGE_W / 2 + 86, by, kDash.slice(0, 5), 58, 20);
        ctx.fillText('DASH / PARRY', STAGE_W / 2 + 86, by + 24);
      } else {
        ctx.fillText(this.floorDef.name.toUpperCase(), STAGE_W / 2, STAGE_H / 2 - 68);
        ctx.fillStyle = chalkDim;
        ctx.fillText(this.floorDef.subtitle.toUpperCase(), STAGE_W / 2, STAGE_H / 2 - 48);
      }
      ctx.restore();
    }

    // Dynamic Boss Arena Visuals: Kel'Thuzad Frozen Ice Zones, Onyxia Egg Alcoves & C'Thun Stomach Chamber!
    for (const ice of this.kelIceZones) {
      ctx.save();
      ctx.fillStyle = 'rgba(103, 232, 249, 0.26)';
      ctx.beginPath();
      ctx.arc(ice.x, ice.y, ice.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (const egg of this.onyxiaEggs) {
      ctx.save();
      ctx.fillStyle = egg.hatched ? 'rgba(68, 64, 60, 0.45)' : '#78350f';
      ctx.beginPath();
      ctx.ellipse(egg.x, egg.y, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!egg.hatched) {
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(egg.x - 6, egg.y - 4, 6, 8, -0.2, 0, Math.PI * 2);
        ctx.ellipse(egg.x + 6, egg.y - 2, 6, 8, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 8px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('WHELP EGGS', egg.x, egg.y - 18);
      }
      ctx.restore();
    }

    if (this.stomachActive) {
      ctx.save();
      ctx.fillStyle = 'rgba(20, 83, 45, 0.34)';
      ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 4;
      ctx.strokeRect(FLOOR_LEFT + 6, FLOOR_TOP + 6, FLOOR_RIGHT - FLOOR_LEFT - 12, FLOOR_BOTTOM - FLOOR_TOP - 12);
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 11px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText("INSIDE C'THUN'S STOMACH — DESTROY BOTH FLESH TENTACLES TO ESCAPE!", STAGE_W / 2, FLOOR_TOP + 24);
      ctx.restore();
    }

    if (room.kind === 'shop') {
      const vendorSprite = getCompanionSprite('vendor');
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(STAGE_W / 2, STAGE_H / 2 - 46, 20, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(vendorSprite, STAGE_W / 2 - 26, STAGE_H / 2 - 92, 52, 52);
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('"TIME IS MONEY, FRIEND!"', STAGE_W / 2, STAGE_H / 2 - 102);
      if (p.rerolls > 0) {
        ctx.fillStyle = '#c084fc';
        ctx.fillText(`[ PRESS R TO REROLL STOCK (${p.rerolls} LEFT) ]`, STAGE_W / 2, STAGE_H / 2 - 118);
      }
    } else if (room.kind === 'sacrifice') {
      // Authentic Binding of Isaac Sacrifice Room Center Blood-Spike Cross Altar!
      const cx = STAGE_W / 2;
      const cy = STAGE_H / 2;
      ctx.save();
      ctx.fillStyle = 'rgba(127, 29, 29, 0.24)';
      ctx.fillRect(cx - 54, cy - 18, 108, 36);
      ctx.fillRect(cx - 18, cy - 54, 36, 108);
      ctx.fillStyle = '#18141c';
      ctx.fillRect(cx - 26, cy - 26, 52, 52);
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(cx - 26, cy - 26, 52, 52);
      for (const ox of [-12, 12]) {
        for (const oy of [-12, 12]) {
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(cx + ox, cy + oy - 10);
          ctx.lineTo(cx + ox - 7, cy + oy + 7);
          ctx.lineTo(cx + ox + 7, cy + oy + 7);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.moveTo(cx + ox, cy + oy - 10);
          ctx.lineTo(cx + ox - 3.5, cy + oy - 1);
          ctx.lineTo(cx + ox + 3.5, cy + oy - 1);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#090a0f';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 9px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`BLOOD SACRIFICE ALTAR (${room.sacrificeCount ?? 0}/12)`, cx, cy - 38);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
      ctx.fillText('STEP ON SPIKES TO OFFER ½♥', cx, cy + 44);
      ctx.restore();
    } else if (room.kind === 'dice') {
      // Authentic Binding of Isaac Giant 1-6 Pip Carved Floor Die!
      const cx = STAGE_W / 2;
      const cy = STAGE_H / 2;
      const pip = room.diceNumber ?? 4;
      const used = Boolean(room.diceUsed);
      ctx.save();
      ctx.fillStyle = used ? 'rgba(30, 41, 59, 0.45)' : 'rgba(226, 232, 240, 0.16)';
      ctx.fillRect(cx - 64, cy - 64, 128, 128);
      ctx.strokeStyle = used ? '#475569' : '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.strokeRect(cx - 62, cy - 62, 124, 124);
      ctx.strokeStyle = used ? '#334155' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 54, cy - 54, 108, 108);
      const pipCoords: Record<number, [number, number][]> = {
        1: [[0, 0]],
        2: [[-30, -30], [30, 30]],
        3: [[-30, -30], [0, 0], [30, 30]],
        4: [[-30, -30], [30, -30], [-30, 30], [30, 30]],
        5: [[-30, -30], [30, -30], [0, 0], [-30, 30], [30, 30]],
        6: [[-30, -32], [30, -32], [-30, 0], [30, 0], [-30, 32], [30, 32]],
      };
      for (const [px, py] of pipCoords[pip] ?? pipCoords[4]) {
        ctx.fillStyle = '#090a0f';
        ctx.beginPath();
        ctx.arc(cx + px, cy + py, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = used ? '#334155' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(cx + px, cy + py, 9, 0, Math.PI * 2);
        ctx.fill();
        if (!used) {
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.arc(cx + px - 2, cy + py - 2, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    } else if (room.kind === 'bedroom') {
      // Authentic Isaac Clean / Dirty Bedroom Center Rug & Bombable Crawl Space Hatch!
      const cx = STAGE_W / 2;
      const cy = STAGE_H / 2 + 24;
      const clean = Boolean(room.bedroomClean);
      ctx.save();
      if (!room.bedroomRugBombed) {
        ctx.fillStyle = clean ? 'rgba(153, 27, 27, 0.52)' : 'rgba(71, 85, 105, 0.44)';
        ctx.fillRect(cx - 86, cy - 50, 172, 100);
        ctx.strokeStyle = clean ? '#facc15' : '#64748b';
        ctx.lineWidth = 3;
        ctx.strokeRect(cx - 82, cy - 46, 164, 92);
        ctx.strokeStyle = clean ? 'rgba(254, 240, 138, 0.5)' : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(cx - 72, cy - 36, 144, 72);
        ctx.fillStyle = clean ? 'rgba(254, 240, 138, 0.55)' : 'rgba(203, 213, 225, 0.5)';
        ctx.font = 'bold 8px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LOOSE FLOORBOARDS UNDER RUG', cx, cy + 62);
      } else {
        // Revealed Crawl Space Trapdoor Hatch!
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(cx - 34, cy - 28, 68, 56);
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 4;
        ctx.strokeRect(cx - 34, cy - 28, 68, 56);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(cx - 12, cy - 24, 4, 48);
        ctx.fillRect(cx + 8, cy - 24, 4, 48);
        for (let ry = cy - 16; ry <= cy + 18; ry += 10) {
          ctx.fillRect(cx - 10, ry, 20, 3);
        }
      }
      ctx.restore();
    } else if (room.kind === 'library') {
      // Scholar's Burgundy Carpet + Mahogany Bookshelves along top wall!
      ctx.save();
      ctx.fillStyle = 'rgba(127, 29, 29, 0.38)';
      ctx.fillRect(STAGE_W / 2 - 190, STAGE_H / 2 - 42, 380, 96);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(STAGE_W / 2 - 186, STAGE_H / 2 - 38, 372, 88);
      for (const sx of [165, 295, 595, 725]) {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(sx - 36, FLOOR_TOP + 2, 72, 34);
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - 36, FLOOR_TOP + 2, 72, 34);
        const bookCols = ['#dc2626', '#2563eb', '#16a34a', '#ca8a04', '#9333ea', '#0891b2'];
        for (let b = 0; b < 9; b++) {
          ctx.fillStyle = bookCols[(b + sx) % bookCols.length];
          ctx.fillRect(sx - 31 + b * 7, FLOOR_TOP + 6, 5, 11);
          ctx.fillStyle = bookCols[(b + 3) % bookCols.length];
          ctx.fillRect(sx - 31 + b * 7, FLOOR_TOP + 20, 5, 11);
        }
      }
      ctx.restore();
    } else if (room.kind === 'arcade') {
      // Checkered Red & Gold Arcade Floor Mat!
      ctx.save();
      ctx.fillStyle = 'rgba(180, 83, 9, 0.24)';
      ctx.fillRect(STAGE_W / 2 - 230, STAGE_H / 2 - 58, 460, 128);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(STAGE_W / 2 - 230, STAGE_H / 2 - 58, 460, 128);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 10px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('★ GOBLIN COIN ARCADE ★', STAGE_W / 2, STAGE_H / 2 - 70);
      ctx.restore();
    } else if (room.kind === 'cursed') {
      // Occult Crimson Circle etched on Curse Room floor!
      ctx.save();
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.34)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(STAGE_W / 2, STAGE_H / 2, 92, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(STAGE_W / 2, STAGE_H / 2, 64, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (room.kind === 'observatory') {
      // Swirling Cosmic Starfield Mosaic on Planetarium floor!
      const t = performance.now() * 0.001;
      ctx.save();
      const grad = ctx.createRadialGradient(STAGE_W / 2, STAGE_H / 2, 16, STAGE_W / 2, STAGE_H / 2, 155);
      grad.addColorStop(0, 'rgba(34, 211, 238, 0.22)');
      grad.addColorStop(0.55, 'rgba(30, 27, 75, 0.45)');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(STAGE_W / 2, STAGE_H / 2, 155, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(STAGE_W / 2, STAGE_H / 2, 118, 48, 0.28, 0, Math.PI * 2);
      ctx.stroke();
      for (let s = 0; s < 14; s++) {
        const a = s * 1.9 + t * 0.15;
        const r = 45 + (s % 4) * 28;
        ctx.fillStyle = s % 3 === 0 ? '#fef08a' : '#67e8f9';
        ctx.fillRect(STAGE_W / 2 + Math.cos(a) * r, STAGE_H / 2 + Math.sin(a) * r * 0.72, 2.5, 2.5);
      }
      ctx.restore();
    } else if (room.kind === 'vault') {
      // Riveted Iron Floor Vault Grating!
      ctx.save();
      ctx.fillStyle = 'rgba(51, 65, 85, 0.36)';
      ctx.fillRect(STAGE_W / 2 - 150, STAGE_H / 2 - 86, 300, 172);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(STAGE_W / 2 - 150, STAGE_H / 2 - 86, 300, 172);
      ctx.restore();
    }

    this.renderDoorsAndSecretWalls(ctx, room);

    // Telegraphed Zones (clean translucent threat rings so player & bolts stay legible!)
    for (const z of this.zones) {
      const prog = Math.max(0, Math.min(1, 1 - z.timer / Math.max(0.01, z.maxTimer)));
      ctx.save();
      ctx.fillStyle = z.kind === 'player_bomb' || z.kind === 'mortar' ? 'rgba(249, 115, 22, 0.1)' : 'rgba(220, 38, 38, 0.1)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, Math.max(1, z.radius), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.82;
      ctx.stroke();
      ctx.fillStyle = z.color;
      ctx.globalAlpha = 0.1 + prog * 0.2;
      ctx.beginPath();
      ctx.arc(z.x, z.y, Math.max(1, z.radius * prog), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = z.color;
      ctx.globalAlpha = 0.45 + prog * 0.4;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      const iconKind =
        z.kind === 'bomb' || z.kind === 'player_bomb' || z.kind === 'mortar'
          ? 'bomb'
          : z.kind === 'meteor'
          ? 'meteor_icon'
          : z.kind === 'holy_pillar'
          ? 'lightwell'
          : 'poison_icon';
      ctx.drawImage(getIconSprite(iconKind, z.color), z.x - 10, z.y - 10, 20, 20);
      ctx.restore();
    }

    if (p.consecrationTimer > 0) {
      ctx.save();
      const pulse = 0.24 + Math.sin(performance.now() * 0.015) * 0.1;
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
      ctx.beginPath();
      ctx.arc(p.consecrationX, p.consecrationY, 96, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.8)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    if (p.smokeBombTimer > 0) {
      ctx.save();
      const fade = Math.min(1, p.smokeBombTimer / 0.8);
      ctx.fillStyle = `rgba(30, 41, 59, ${0.46 * fade})`;
      ctx.beginPath();
      ctx.arc(p.smokeBombX, p.smokeBombY, 105, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.55 * fade})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.restore();
    }

    // Runic Warcraft Descent Portals (require pressing [F] so you never accidentally drop down!)
    if (room.portalOpen) {
      const t = performance.now() * 0.0038;
      const nearbyPortal = this.findNearbyPortal(room);
      const hoveredPortal = this.findHoveredPortal(room);
      const kInt = formatKeyCode(saveStore.getData().settings.keybinds.interact);
      for (const pt of this.getActivePortals(room)) {
        this.renderPortal(
          ctx,
          pt,
          t,
          nearbyPortal?.id === pt.id,
          hoveredPortal?.id === pt.id,
          kInt
        );
      }
    }

    // Authentic Binding of Isaac Obstacles: Bombable Rocks, Tinted Rocks, Iron Metal Blocks, Spiked Rocks & Pillars!
    for (const obs of room.solids) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(obs.x + 4, obs.y + 7, obs.w, obs.h);

      if (obs.kind === 'rock' || obs.kind === 'tinted_rock' || obs.kind === 'spike_rock') {
        const isTinted = obs.kind === 'tinted_rock';
        const isSpiked = obs.kind === 'spike_rock';
        const baseCol = isTinted ? '#45556e' : isSpiked ? '#33303a' : this.floorDef.obstacleFill;
        const topCol = isTinted ? '#5d7393' : isSpiked ? '#4c4757' : this.floorDef.obstacleTop;
        const hiCol = isTinted ? '#7e99bc' : isSpiked ? '#6c667a' : '#9ca3af';

        // Chunky rounded-corner Isaac boulder silhouette
        ctx.fillStyle = '#090b10';
        ctx.fillRect(obs.x + 3, obs.y, obs.w - 6, obs.h);
        ctx.fillRect(obs.x, obs.y + 4, obs.w, obs.h - 8);
        ctx.fillStyle = baseCol;
        ctx.fillRect(obs.x + 4, obs.y + 3, obs.w - 8, obs.h - 6);
        ctx.fillRect(obs.x + 2, obs.y + 6, obs.w - 4, obs.h - 12);
        // Sculpted upper crown facet
        ctx.fillStyle = topCol;
        ctx.fillRect(obs.x + 5, obs.y + 4, obs.w - 10, obs.h - 15);
        ctx.fillStyle = hiCol;
        ctx.fillRect(obs.x + 8, obs.y + 6, Math.max(8, obs.w - 22), 4);
        // Subtle boulder fracture lines
        ctx.fillStyle = '#141720';
        ctx.fillRect(obs.x + obs.w * 0.34, obs.y + obs.h * 0.45, 2, 10);
        ctx.fillRect(obs.x + obs.w * 0.62, obs.y + obs.h * 0.52, 8, 2);

        if (isTinted) {
          // Authentic Binding of Isaac Tinted Rock subtle carved X mark on upper-right!
          const gx = obs.x + obs.w - 15;
          const gy = obs.y + 8;
          ctx.strokeStyle = '#93c5fd';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.lineTo(gx + 7, gy + 7);
          ctx.moveTo(gx + 7, gy);
          ctx.lineTo(gx, gy + 7);
          ctx.stroke();
        } else if (isSpiked) {
          // Iron thorns bristling around Spiked Rock perimeter
          ctx.fillStyle = '#cbd5e1';
          const cx = obs.x + obs.w / 2;
          const cy = obs.y + obs.h / 2;
          const spikes: [number, number, number, number, number, number][] = [
            [cx, obs.y - 4, cx - 5, obs.y + 5, cx + 5, obs.y + 5],
            [cx, obs.y + obs.h + 3, cx - 5, obs.y + obs.h - 5, cx + 5, obs.y + obs.h - 5],
            [obs.x - 4, cy, obs.x + 5, cy - 5, obs.x + 5, cy + 5],
            [obs.x + obs.w + 4, cy, obs.x + obs.w - 5, cy - 5, obs.x + obs.w - 5, cy + 5],
          ];
          for (const [x1, y1, x2, y2, x3, y3] of spikes) {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineTo(x3, y3);
            ctx.closePath();
            ctx.fill();
          }
        }
      } else if (obs.kind === 'metal') {
        // Authentic Binding of Isaac Indestructible Riveted Iron Block!
        ctx.fillStyle = '#1e2430';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = '#333d4f';
        ctx.fillRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 9);
        ctx.fillStyle = '#4b5870';
        ctx.fillRect(obs.x + 5, obs.y + 5, obs.w - 10, 4);
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        // 4 corner steel rivets
        ctx.fillStyle = '#94a3b8';
        for (const [rx, ry] of [
          [obs.x + 6, obs.y + 6],
          [obs.x + obs.w - 9, obs.y + 6],
          [obs.x + 6, obs.y + obs.h - 11],
          [obs.x + obs.w - 9, obs.y + obs.h - 11],
        ]) {
          ctx.fillRect(rx, ry, 3, 3);
        }
      } else {
        ctx.fillStyle = this.floorDef.obstacleFill;
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = this.floorDef.obstacleTop;
        ctx.fillRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 10);
        ctx.strokeStyle = '#141720';
        ctx.lineWidth = 3;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        ctx.fillStyle = this.floorDef.obstacleRune;
        ctx.fillRect(obs.x + obs.w / 2 - 4, obs.y + obs.h / 2 - 6, 8, 8);
      }
      ctx.restore();
    }

    // Authentic Binding of Isaac Stone Grimace Turrets!
    if (room.turrets && room.turrets.length > 0) {
      const armed = room.enemies.length > 0;
      for (const tur of room.turrets) {
        ctx.save();
        const cx = tur.x + tur.w / 2;
        const cy = tur.y + tur.h / 2;
        // Carved gargoyle face plate
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(tur.x + 4, tur.y + 4, tur.w - 8, tur.h - 8);
        ctx.strokeStyle = '#090a0f';
        ctx.lineWidth = 2;
        ctx.strokeRect(tur.x + 4, tur.y + 4, tur.w - 8, tur.h - 8);
        // Eyes (glow crimson while active, dull dark gray once room is cleared!)
        const eyeCol = armed ? '#ef4444' : '#18181b';
        ctx.fillStyle = eyeCol;
        if (tur.dir === 'N' || tur.dir === 'S') {
          const ey = tur.dir === 'S' ? cy - 5 : cy + 2;
          ctx.fillRect(cx - 10, ey, 5, 4);
          ctx.fillRect(cx + 5, ey, 5, 4);
          // Firing mouth aperture
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(cx - 6, tur.dir === 'S' ? cy + 4 : cy - 11, 12, 7);
        } else {
          const ex = tur.dir === 'E' ? cx - 6 : cx + 2;
          ctx.fillRect(ex, cy - 9, 4, 5);
          ctx.fillRect(ex, cy + 4, 4, 5);
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(tur.dir === 'E' ? cx + 4 : cx - 11, cy - 5, 7, 10);
        }
        ctx.restore();
      }
    }

    for (const prop of room.props) {
      ctx.save();
      if (prop.hitFlash > 0) ctx.filter = 'brightness(2.2)';
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(prop.x, prop.y + 13, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (prop.kind === 'tinted_rock') {
        // Bombable Runic Tinted Rock (blue-slate boulder with pulsing glowing cyan X fissure!)
        const glow = 0.55 + Math.sin(performance.now() * 0.006 + prop.id) * 0.35;
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(prop.x - 15, prop.y + 8);
        ctx.lineTo(prop.x - 13, prop.y - 10);
        ctx.lineTo(prop.x + 2, prop.y - 15);
        ctx.lineTo(prop.x + 15, prop.y - 7);
        ctx.lineTo(prop.x + 14, prop.y + 11);
        ctx.lineTo(prop.x - 4, prop.y + 13);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.fillRect(prop.x - 9, prop.y - 9, 16, 12);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = `rgba(56, 189, 248, ${glow})`;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 9;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(prop.x - 6, prop.y - 6);
        ctx.lineTo(prop.x + 6, prop.y + 6);
        ctx.moveTo(prop.x + 6, prop.y - 6);
        ctx.lineTo(prop.x - 6, prop.y + 6);
        ctx.stroke();
      } else if (prop.kind === 'fire_normal' || prop.kind === 'fire_red' || prop.kind === 'fire_blue' || prop.kind === 'fire_purple') {
        // Authentic Binding of Isaac Fireplaces (Orange, Red Shooting, Blue Soul, Purple Void!)
        const t = performance.now() * 0.012 + prop.id;
        const maxH = prop.maxHp ?? 4;
        const ratio = prop.kind === 'fire_blue' || prop.kind === 'fire_purple' ? 1 : Math.max(0.32, prop.hp / maxH);
        // Hearth logs / dark stone base
        ctx.fillStyle = prop.kind === 'fire_blue' || prop.kind === 'fire_purple' ? '#334155' : '#57361d';
        ctx.fillRect(prop.x - 13, prop.y + 4, 26, 7);
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(prop.x - 10, prop.y + 8, 20, 4);
        const outerCol =
          prop.kind === 'fire_blue' ? '#0284c7' : prop.kind === 'fire_purple' ? '#7c3aed' : prop.kind === 'fire_red' ? '#dc2626' : '#ea580c';
        const midCol =
          prop.kind === 'fire_blue' ? '#38bdf8' : prop.kind === 'fire_purple' ? '#c084fc' : prop.kind === 'fire_red' ? '#f97316' : '#facc15';
        const coreCol =
          prop.kind === 'fire_blue' ? '#e0f2fe' : prop.kind === 'fire_purple' ? '#f3e8ff' : '#fef9c3';
        const sway = Math.sin(t) * 2.2;
        const fh = (18 + Math.sin(t * 1.4) * 2.5) * ratio;
        const fw = 12 * (0.65 + 0.35 * ratio);
        // Subtle glow halo
        ctx.fillStyle = `${outerCol}38`;
        ctx.beginPath();
        ctx.arc(prop.x, prop.y - 2, 18 * ratio, 0, Math.PI * 2);
        ctx.fill();
        // Outer flame silhouette
        ctx.fillStyle = outerCol;
        ctx.beginPath();
        ctx.moveTo(prop.x - fw, prop.y + 6);
        ctx.quadraticCurveTo(prop.x - fw * 0.9, prop.y - fh * 0.45, prop.x + sway, prop.y + 4 - fh);
        ctx.quadraticCurveTo(prop.x + fw * 0.9, prop.y - fh * 0.45, prop.x + fw, prop.y + 6);
        ctx.closePath();
        ctx.fill();
        // Mid flame
        ctx.fillStyle = midCol;
        ctx.beginPath();
        ctx.moveTo(prop.x - fw * 0.65, prop.y + 6);
        ctx.quadraticCurveTo(prop.x - fw * 0.45, prop.y - fh * 0.25, prop.x + sway * 0.7, prop.y + 5 - fh * 0.72);
        ctx.quadraticCurveTo(prop.x + fw * 0.45, prop.y - fh * 0.25, prop.x + fw * 0.65, prop.y + 6);
        ctx.closePath();
        ctx.fill();
        // Hot core
        ctx.fillStyle = coreCol;
        ctx.beginPath();
        ctx.ellipse(prop.x, prop.y + 3 - fh * 0.16, fw * 0.32, fh * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.kind === 'urn') {
        // Authentic Isaac Dungeon Clay Urn / Pot (shows cracks as shot!)
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.ellipse(prop.x, prop.y + 2, 13, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(prop.x - 1, prop.y, 10, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d97706';
        ctx.fillRect(prop.x - 7, prop.y - 14, 14, 5);
        ctx.strokeStyle = '#1c1008';
        ctx.lineWidth = 2;
        ctx.strokeRect(prop.x - 7, prop.y - 14, 14, 5);
        if (prop.hp < (prop.maxHp ?? 3)) {
          ctx.strokeStyle = '#1c1008';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(prop.x - 4, prop.y - 6);
          ctx.lineTo(prop.x + 2, prop.y + 1);
          ctx.lineTo(prop.x - 2, prop.y + 8);
          ctx.stroke();
        }
      } else if (prop.kind === 'scarlet_urn') {
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.ellipse(prop.x, prop.y + 1, 11, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(prop.x - 7, prop.y - 14, 14, 5);
        ctx.fillRect(prop.x - 10, prop.y - 2, 20, 3);
        ctx.strokeStyle = '#1c090c';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (prop.kind === 'plague_crate') {
        ctx.fillStyle = '#365314';
        ctx.fillRect(prop.x - 13, prop.y - 13, 26, 26);
        ctx.fillStyle = '#65a30d';
        ctx.fillRect(prop.x - 9, prop.y - 9, 18, 18);
        ctx.strokeStyle = '#1a2e05';
        ctx.lineWidth = 2;
        ctx.strokeRect(prop.x - 13, prop.y - 13, 26, 26);
        ctx.drawImage(getIconSprite('poison_icon'), prop.x - 8, prop.y - 8, 16, 16);
      } else if (prop.kind === 'magma_vent') {
        ctx.fillStyle = '#292524';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y + 1, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y - 1, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(prop.x, prop.y - 1, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (prop.kind === 'keg') {
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(prop.x - 13, prop.y - 14, 26, 26);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(prop.x - 11, prop.y - 12, 22, 18);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(prop.x - 13, prop.y - 5, 26, 4);
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 2;
        ctx.strokeRect(prop.x - 13, prop.y - 14, 26, 26);
        ctx.drawImage(getIconSprite('fire_icon'), prop.x - 8, prop.y - 9, 16, 16);
      } else if (prop.kind === 'frost_crystal') {
        ctx.drawImage(getIconSprite('frost_crystal'), prop.x - 16, prop.y - 18, 32, 32);
      } else if (prop.kind === 'fel_brazier') {
        ctx.fillStyle = '#14532d';
        ctx.fillRect(prop.x - 12, prop.y - 10, 24, 20);
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(prop.x - 12, prop.y - 10, 24, 20);
        ctx.drawImage(getIconSprite('fire_icon'), prop.x - 9, prop.y - 18, 18, 18);
      } else {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(prop.x - 13, prop.y - 13, 26, 26);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(prop.x - 10, prop.y - 10, 20, 18);
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2;
        ctx.strokeRect(prop.x - 13, prop.y - 13, 26, 26);
        ctx.beginPath();
        ctx.moveTo(prop.x - 11, prop.y - 11);
        ctx.lineTo(prop.x + 11, prop.y + 11);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Pickups, Shop Pedestals & Old God / Cathedral Deal Altars (100% Pixel Art!)
    this.renderPickups(ctx, room);

    for (const e of room.enemies) {
      if (e.healTargetId !== null) {
        const target = room.enemies.find((a) => a.id === e.healTargetId);
        if (target) {
          ctx.save();
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 4;
          ctx.shadowColor = '#4ade80';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    for (const c of this.companions) {
      const sprite = getCompanionSprite(c.kind);
      const sz = c.kind === 'kage_clone' ? 46 : 36;
      ctx.save();
      if (c.kind === 'kage_clone') ctx.globalAlpha = 0.78;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y + 14, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sprite, c.x - sz / 2, c.y - sz / 2, sz, sz);
      ctx.restore();
    }

    for (const e of room.enemies) {
      const sprite =
        e.sheepTimer > 0
          ? getCompanionSprite('sheep')
          : e.burrowTimer > 0
          ? getEnemySprite('sand_mound')
          : getEnemySprite(e.sprite);
      const size =
        e.sheepTimer > 0
          ? 34
          : e.isBoss
          ? e.sprite === 'boss_ragnaros' || e.sprite === 'boss_cthun' || e.sprite === 'boss_onyxia'
            ? 112
            : 94
          : e.isClone
          ? 76
          : e.isRare
          ? 58
          : e.isElite
          ? 52
          : e.radius <= 12
          ? 30
          : 44;

      // Monstro / The Cage airborne leap parabola + Onyxia Phase 2 flight elevation!
      let bossLift = 0;
      if ((e.bossLeapTimer ?? 0) > 0) {
        const dur = Math.max(0.1, e.bossLeapDuration ?? 0.9);
        const prog = 1 - (e.bossLeapTimer ?? 0) / dur;
        bossLift = -Math.sin(prog * Math.PI) * 118;
      } else if (e.bossState === 'flight') {
        bossLift = -36 + Math.sin(performance.now() * 0.008) * 8;
      }
      const leapLift = e.behavior === 'leaper' && e.lungeTimer > 0 ? -14 : 0;
      const bounce = Math.sin(performance.now() * 0.008 + e.id) * 2 + leapLift + bossLift;

      if (e.behavior === 'sniper_laser' && e.laserWarnTimer > 0 && e.sheepTimer <= 0) {
        ctx.save();
        ctx.strokeStyle = e.laserWarnTimer < 0.32 ? '#ef4444' : 'rgba(239, 68, 68, 0.55)';
        ctx.lineWidth = e.laserWarnTimer < 0.32 ? 3 : 1.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.laserAngle) * 540, e.y + Math.sin(e.laserAngle) * 540);
        ctx.stroke();
        ctx.restore();
      }

      if (e.behavior === 'orbital_laser' && (e.laserWarnTimer > 0 || e.laserFlashTimer > 0) && e.sheepTimer <= 0) {
        ctx.save();
        const firing = e.laserFlashTimer > 0;
        ctx.strokeStyle = firing ? '#e879f9' : 'rgba(168, 85, 247, 0.45)';
        ctx.lineWidth = firing ? 12 : 2;
        if (firing) {
          ctx.shadowColor = '#c084fc';
          ctx.shadowBlur = 16;
        } else {
          ctx.setLineDash([6, 6]);
        }
        for (let k = 0; k < 4; k++) {
          const ang = e.laserAngle + (Math.PI / 2) * k;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + Math.cos(ang) * 420, e.y + Math.sin(ang) * 420);
          ctx.stroke();
        }
        ctx.restore();
      }

      if ((e.behavior === 'leaper' || e.behavior === 'flame_breath') && e.telegraphTimer > 0 && e.sheepTimer <= 0) {
        ctx.save();
        ctx.strokeStyle = e.behavior === 'flame_breath' ? '#f97316' : '#ef4444';
        ctx.lineWidth = 2;
        if (e.behavior === 'leaper') {
          ctx.beginPath();
          ctx.arc(e.telegraphX, e.telegraphY, 20, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = e.behavior === 'flame_breath' ? '#facc15' : '#ef4444';
        ctx.font = 'bold 14px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', e.x, e.y - size / 2 - 10);
        ctx.restore();
      }

      if (e.isRare && e.sheepTimer <= 0 && e.burrowTimer <= 0) {
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + size * 0.34, e.radius + 10, (e.radius + 10) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (e.isElite && e.sheepTimer <= 0 && e.burrowTimer <= 0) {
        ctx.save();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + size * 0.34, e.radius + 7, (e.radius + 7) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Special ground visuals under specific bosses (Ragnaros lava vortex, Leap target reticle, Exposed vulnerability ring!)
      if (e.isBoss && e.sprite === 'boss_ragnaros') {
        const t = performance.now() * 0.005;
        ctx.save();
        ctx.fillStyle = e.bossState === 'submerged' ? 'rgba(249, 115, 22, 0.55)' : 'rgba(234, 88, 12, 0.38)';
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 34, 62 + Math.sin(t) * 4, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 34, 46 + Math.cos(t * 1.4) * 5, 17, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if ((e.bossLeapTimer ?? 0) > 0 && e.bossLeapTargetX !== undefined && e.bossLeapTargetY !== undefined) {
        ctx.save();
        ctx.strokeStyle = e.boltColor;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.ellipse(e.bossLeapTargetX, e.bossLeapTargetY + 12, e.radius + 14, (e.radius + 14) * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if ((e.bossExposedTimer ?? 0) > 0) {
        ctx.save();
        ctx.strokeStyle = '#fef08a';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + size * 0.34, e.radius + 10, (e.radius + 10) * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const shadowScale = bossLift < 0 ? Math.max(0.35, 1 + bossLift / 190) : 1;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + size * 0.36, e.radius * 0.92 * shadowScale, e.radius * 0.42 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hide submerged Ragnaros or smoke-vanished VanCleef cleanly while keeping arena FX visible
      if (e.bossState !== 'submerged' && e.bossState !== 'smoke') {
        ctx.save();
        if (e.ghostPhaseTimer > 0) ctx.globalAlpha = 0.24;
        else if (e.isClone) ctx.globalAlpha = 0.62;
        if (e.hitFlash > 0) ctx.filter = 'brightness(2.6) contrast(1.4)';
        else if (e.stoneTimer > 0) ctx.filter = 'grayscale(1) brightness(1.35) contrast(1.3)';
        else if (e.stunTimer > 0 || e.chillTimer > 0) ctx.filter = 'hue-rotate(155deg) brightness(1.3)';
        else if (e.bossState === 'avatar') ctx.filter = 'brightness(1.45) saturate(1.7)';

        if (e.spinTimer > 0) {
          ctx.translate(e.x, e.y + bounce);
          ctx.rotate(performance.now() * 0.025);
          ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        } else {
          ctx.drawImage(sprite, e.x - size / 2, e.y - size / 2 + bounce, size, size);
        }
        ctx.restore();
      } else if (e.bossState === 'smoke') {
        ctx.save();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
        ctx.beginPath();
        ctx.arc(e.x, e.y, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Boss Status Auras: Whitemane Divine Bubble, Thaurissan Avatar of Flame, VanCleef Parry Ring!
      if (e.bossState === 'bubble') {
        ctx.save();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.2)';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      } else if (e.bossState === 'avatar') {
        ctx.save();
        ctx.strokeStyle = '#f97316';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 14 + Math.sin(performance.now() * 0.02) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (e.bossState === 'deflect') {
        ctx.save();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (e.stoneTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (e.behavior === 'shielded' && e.sheepTimer <= 0) {
        const ang = Math.atan2(e.facingY, e.facingX);
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 5;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 7, ang - 0.85, ang + 0.85);
        ctx.stroke();
        ctx.restore();
      }

      if (e.isDummy) {
        ctx.fillStyle = e.isParryTurret ? '#38bdf8' : '#facc15';
        ctx.font = 'bold 8px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(e.isParryTurret ? 'PARRY TURRET [SHIFT]' : 'TRAINING DUMMY', e.x, e.y - size / 2 - 10);
      } else if (e.behavior === 'treasure_goblin') {
        // Defias Loot Runner Hearthstone Cast Bar + Blue Swirling Escape Ring!
        const secLeft = Math.max(0, e.secondaryTimer + 8.0);
        const pct = Math.max(0, Math.min(1, 1 - secLeft / 10.5));
        if (secLeft < 3.6) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 12;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(e.x, e.y + 12, 22, 10, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = '#090d16';
        ctx.fillRect(e.x - 28, e.y - size / 2 - 14, 56, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(e.x - 27, e.y - size / 2 - 13, 54 * pct, 4);
        ctx.fillStyle = '#bae6fd';
        ctx.font = 'bold 8px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`HEARTH ${secLeft.toFixed(1)}s`, e.x, e.y - size / 2 - 17);
      } else if (!e.isBoss && (e.hp < e.maxHp || e.isElite || e.isRare)) {
        const bw = e.isRare ? 48 : e.isElite ? 38 : 30;
        ctx.fillStyle = '#141722';
        ctx.fillRect(e.x - bw / 2, e.y - size / 2 - 8, bw, 5);
        ctx.fillStyle = e.isRare ? '#e2e8f0' : e.isElite ? '#facc15' : '#ef4444';
        ctx.fillRect(e.x - bw / 2 + 1, e.y - size / 2 - 7, (bw - 2) * Math.max(0, e.hp / e.maxHp), 3);
        if (e.isRare) {
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 8px Silkscreen, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`★ ${e.name}`, e.x, e.y - size / 2 - 12);
        }
      }
    }

    // Bespoke 14-Boss Dynamic Hazards (Dust Devils, Lava Waves, Death Runes, Bone Ring Prisons, Dash Lines, Gravity Vortex, Steam Vents)!
    for (const h of this.bossHazards) {
      ctx.save();
      if (h.kind === 'dash_line' && h.x2 !== undefined && h.y2 !== undefined) {
        ctx.strokeStyle = h.color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = Math.max(4, h.radius * 0.7);
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(h.x2, h.y2);
        ctx.stroke();
      } else if (h.kind === 'dust_devil') {
        const t = performance.now() * 0.015;
        ctx.strokeStyle = '#fbbf24';
        ctx.fillStyle = 'rgba(217, 165, 76, 0.28)';
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2.5;
        for (let r = 0; r < 3; r++) {
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius * (0.4 + r * 0.28), t + r * 2, t + r * 2 + Math.PI * 1.25);
          ctx.stroke();
        }
      } else if (h.kind === 'lava_wave' || h.kind === 'ring_prison') {
        const gap = h.gapAngle ?? 0;
        const gw = h.gapWidth ?? 0.55;
        const isWarn = (h.warnTimer ?? 0) > 0;
        ctx.strokeStyle = h.color;
        ctx.lineWidth = isWarn ? 3 : 10;
        ctx.globalAlpha = isWarn ? 0.55 : 0.85;
        if (!isWarn) {
          ctx.shadowColor = h.color;
          ctx.shadowBlur = 14;
        } else {
          ctx.setLineDash([8, 6]);
        }
        ctx.beginPath();
        ctx.arc(h.x, h.y, Math.max(6, h.radius), gap + gw, gap + Math.PI * 2 - gw);
        ctx.stroke();
        // Clearly highlight the safe dodge gap arc!
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#4ade80';
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(h.x, h.y, Math.max(6, h.radius), gap - gw * 0.85, gap + gw * 0.85);
        ctx.stroke();
      } else if (h.kind === 'death_rune') {
        const pulse = 0.7 + Math.sin(performance.now() * 0.014) * 0.25;
        ctx.fillStyle = `rgba(56, 189, 248, ${0.22 * pulse})`;
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 9px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`STEP! ${h.timer.toFixed(1)}s`, h.x, h.y - h.radius - 6);
      } else if (h.kind === 'gravity_vortex') {
        const t = performance.now() * 0.008;
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
        ctx.lineWidth = 2;
        for (let r = 1; r <= 3; r++) {
          const rad = ((h.radius * r) / 3 - ((t * 45) % (h.radius / 3)) + h.radius) % h.radius;
          ctx.beginPath();
          ctx.arc(h.x, h.y, Math.max(12, rad), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (h.kind === 'steam_vent' && h.x2 !== undefined && h.y2 !== undefined) {
        const firing = (h.warnTimer ?? 0) <= 0;
        ctx.strokeStyle = firing ? 'rgba(163, 230, 53, 0.68)' : 'rgba(163, 230, 53, 0.55)';
        ctx.lineWidth = firing ? h.radius : 4;
        if (!firing) ctx.setLineDash([10, 8]);
        else {
          ctx.shadowColor = '#a3e635';
          ctx.shadowBlur = 16;
        }
        ctx.beginPath();
        ctx.moveTo(h.x, h.y);
        ctx.lineTo(h.x2, h.y2);
        ctx.stroke();
        if (firing) {
          ctx.strokeStyle = '#ecfccb';
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.moveTo(h.x, h.y);
          ctx.lineTo(h.x2, h.y2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Bespoke 14-Boss Rotating / Cross-Room Brimstone Beams!
    for (const b of this.bossBeams) {
      ctx.save();
      for (let k = 0; k < b.count; k++) {
        const ang = b.angle + (Math.PI * 2 * k) / b.count;
        const ex = b.x + Math.cos(ang) * b.length;
        const ey = b.y + Math.sin(ang) * b.length;
        if (b.warnTimer > 0) {
          ctx.strokeStyle = b.color;
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        } else {
          ctx.setLineDash([]);
          ctx.globalAlpha = 0.72;
          ctx.strokeStyle = b.color;
          ctx.shadowColor = b.color;
          ctx.shadowBlur = 20;
          ctx.lineWidth = b.width;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.globalAlpha = 0.95;
          ctx.shadowBlur = 0;
          ctx.strokeStyle = b.coreColor;
          ctx.lineWidth = Math.max(4, b.width * 0.34);
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // C'Thun Dark Glare Sweeping Eye Beam!
    if (this.cthunBeam.active) {
      ctx.save();
      const bx = this.cthunBeam.originX;
      const by = this.cthunBeam.originY;
      const ex = bx + Math.cos(this.cthunBeam.angle) * 560;
      const ey = by + Math.sin(this.cthunBeam.angle) * 560;
      if (this.cthunBeam.warn > 0) {
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.72)';
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 22;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Player Hero + Transmog Wardrobe Palette + Spec visual tint + Giant Growth + Vanish
    const heroSprite = getHeroSprite(this.heroClass.id, this.runConfig.transmogId);
    const blinkHide = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0;
    if (!blinkHide) {
      const hoverLift = p.flight || p.roomFlight ? -6 + Math.sin(performance.now() * 0.0065) * 3 : 0;
      const walkBob = p.flight || p.roomFlight ? hoverLift : Math.hypot(p.vx, p.vy) > 15 ? Math.abs(Math.sin(p.walkPhase)) * -4 : 0;
      const colossusScale = this.activeTransformations.has('stompy') ? 1.18 : 1;
      const scale = (p.giantTimer > 0 ? 1.3 : 1) * (p.noggenBuff === 'tiny' ? 0.72 : 1) * colossusScale;
      ctx.fillStyle = p.flight || p.roomFlight ? 'rgba(0, 0, 0, 0.34)' : 'rgba(0, 0, 0, 0.52)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 16 * scale, 15 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (p.activeSpec?.visualTint) {
        ctx.save();
        ctx.fillStyle = p.activeSpec.visualTint;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 24 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Visual Tier Set Auras & Weapon Enchant Rings (Isaac-style visual progression!)
      if (this.activatedTierSets.size > 0) {
        const firstSetId = Array.from(this.activatedTierSets)[0];
        const setColor = TIER_SETS[firstSetId]?.color ?? '#facc15';
        const rot = performance.now() * 0.003;
        ctx.save();
        ctx.strokeStyle = setColor;
        ctx.lineWidth = 2;
        ctx.shadowColor = setColor;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y + 4, 24 * scale, rot, rot + Math.PI * 1.25);
        ctx.stroke();
        // Orbiting Tier Crown / Rune pips
        for (let k = 0; k < 3; k++) {
          const a = rot * 1.4 + (Math.PI * 2 * k) / 3;
          ctx.fillStyle = setColor;
          ctx.fillRect(p.x + Math.cos(a) * 26 - 2, p.y + Math.sin(a) * 18 - 2, 4, 4);
        }
        ctx.restore();
      }

      if (p.weaponEnchant) {
        ctx.save();
        ctx.strokeStyle = p.weaponEnchant.color;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 20 * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (p.absorbCharges > 0) {
        ctx.save();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 26 * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(p.x, p.y + walkBob);
      if (p.vanishTimer > 0) ctx.globalAlpha = 0.42;

      // Isaac-Style Live Hero Sprite Transformations (Gear Paper-Doll Layers!)
      const specId = p.activeSpec?.id;
      // Gnawed Leaf Stone Statue Filter!
      if (p.gnawedLeaf && p.stillTimer >= 1.15) {
        ctx.filter = 'grayscale(1) contrast(1.25) brightness(0.95)';
      } else if (specId === 'spec_priest_shadow') {
        ctx.filter = 'hue-rotate(255deg) saturate(1.8) brightness(0.78)';
      } else if (specId === 'spec_druid_balance') {
        ctx.filter = 'hue-rotate(175deg) brightness(1.22)';
      }

      if (p.facingX < -0.25) ctx.scale(-scale, scale);
      else ctx.scale(scale, scale);

      // Retribution Paladin Avenging Wings OR Seraphim / Leviathan / Guppy / Beelzebub Flight Wings!
      if (
        specId === 'spec_paladin_ret' ||
        this.activeTransformations.has('seraphim') ||
        this.activeTransformations.has('leviathan') ||
        this.activeTransformations.has('guppy') ||
        this.activeTransformations.has('beelzebub')
      ) {
        const wingY = Math.sin(performance.now() * 0.012) * 2.5;
        const isDemon = this.activeTransformations.has('leviathan') && !this.activeTransformations.has('seraphim');
        const isHive = this.activeTransformations.has('beelzebub') && !this.activeTransformations.has('seraphim');
        ctx.fillStyle = isDemon
          ? 'rgba(244, 63, 94, 0.88)'
          : isHive
          ? 'rgba(74, 222, 128, 0.85)'
          : 'rgba(254, 240, 138, 0.85)';
        ctx.fillRect(-28, -19 + wingY, 12, 4);
        ctx.fillRect(-24, -15 + wingY, 10, 5);
        ctx.fillRect(16, -19 + wingY, 12, 4);
        ctx.fillRect(14, -15 + wingY, 10, 5);
      }

      ctx.drawImage(heroSprite, -24, -26, 48, 48);

      // Seraphim Golden Halo / Crown of Light Halo!
      if (this.activeTransformations.has('seraphim') || (p.crownOfLight && p.hp >= p.maxHp)) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -30, 10, 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Leviathan Illidari Demon Horns!
      if (this.activeTransformations.has('leviathan')) {
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-10, -29, 3, 7);
        ctx.fillRect(-13, -32, 3, 4);
        ctx.fillRect(7, -29, 3, 7);
        ctx.fillRect(10, -32, 3, 4);
      }

      // Super Bum Undermine Gilded Crown!
      if (this.activeTransformations.has('super_bum')) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-8, -28, 16, 3);
        ctx.fillRect(-6, -31, 3, 3);
        ctx.fillRect(3, -31, 3, 3);
      }

      // Shadowpanther (Guppy) Cat Ears!
      if (this.activeTransformations.has('guppy')) {
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(-10, -29, 4, 5);
        ctx.fillRect(6, -29, 4, 5);
      }

      // Equipped Exalted Classic Faction Tabard rendered on Hero's chest!
      const activeTabard = saveStore.getData().activeTabard;
      if (activeTabard && activeTabard !== 'none' && FACTION_MAP[activeTabard]) {
        const fDef = FACTION_MAP[activeTabard];
        ctx.fillStyle = fDef.color;
        ctx.fillRect(-6, -4, 12, 14);
        ctx.fillStyle = fDef.tabardTrim;
        ctx.fillRect(-3, -1, 6, 7);
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 1;
        ctx.strokeRect(-6, -4, 12, 14);
      }

      // Tier 1 / Tier 2 Glowing Classic Warcraft Shoulderpads!
      const ownedTierRelic = this.ownedRelics.find((r) => Boolean(r.tierSetId));
      if (ownedTierRelic?.tierSetId) {
        const tierCol = TIER_SETS[ownedTierRelic.tierSetId]?.color ?? '#facc15';
        const setComplete = this.activatedTierSets.has(ownedTierRelic.tierSetId);
        ctx.fillStyle = tierCol;
        ctx.fillRect(-17, -9, 7, 7);
        ctx.fillRect(10, -9, 7, 7);
        if (setComplete) {
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-19, -12, 4, 4);
          ctx.fillRect(15, -12, 4, 4);
        }
      }

      // Demonology Warlock Metamorphosis Horns!
      if (specId === 'spec_warlock_demo') {
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(-10, -28, 3, 7);
        ctx.fillRect(-12, -31, 3, 4);
        ctx.fillRect(7, -28, 3, 7);
        ctx.fillRect(9, -31, 3, 4);
      }

      // Weapon Enchant / Forged Artifact Glowing Hand Blade!
      const bladeCol = this.forgedArtifact?.color ?? p.weaponEnchant?.color;
      if (bladeCol) {
        ctx.fillStyle = bladeCol;
        ctx.shadowColor = bladeCol;
        ctx.shadowBlur = 10;
        ctx.fillRect(12, -6, 5, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(13, -4, 2, 10);
      }

      ctx.restore();

      // Parry/Evade Guaranteed Crit Ready Golden Glint!
      if (p.parryCritReady) {
        const pulse = 0.65 + Math.sin(performance.now() * 0.02) * 0.3;
        ctx.save();
        ctx.strokeStyle = `rgba(254, 240, 138, ${pulse})`;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 26 * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Legendary Artifact Forge Golden Light Pillar!
    if (p.dingFlashTimer > 0) {
      const alpha = Math.min(1, p.dingFlashTimer / 0.85);
      ctx.save();
      const grad = ctx.createLinearGradient(p.x, p.y - 260, p.x, p.y + 24);
      grad.addColorStop(0, `rgba(254, 240, 138, 0)`);
      grad.addColorStop(0.55, `rgba(250, 204, 21, ${alpha * 0.42})`);
      grad.addColorStop(1, `rgba(254, 240, 138, ${alpha * 0.72})`);
      ctx.fillStyle = grad;
      ctx.fillRect(p.x - 24, p.y - 260, 48, 284);
      ctx.strokeStyle = `rgba(254, 240, 138, ${alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 14, 28 + (1 - alpha) * 26, 12 + (1 - alpha) * 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (p.divineShieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Divine Bulwark (Holy Mantle) Active Room Shield Bubble!
    if (p.roomShieldReady) {
      ctx.save();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Mirror Familiar (Incubus / Twisted Pair) floating beside the hero!
    if (p.mirrorFamiliar) {
      const mx = p.x - p.facingX * 26 - p.facingY * 22;
      const my = p.y - p.facingY * 26 + p.facingX * 22 + Math.sin(performance.now() * 0.008) * 3;
      ctx.save();
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = '#f472b6';
      ctx.shadowColor = '#f472b6';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(mx - 4, my - 2, 2.5, 2.5);
      ctx.fillRect(mx + 1.5, my - 2, 2.5, 2.5);
      ctx.restore();
    }

    // Guardian Wisp of Medivh (Psy Fly) autonomous bullet-deflecting orb!
    if (p.bulletDeflectWisp) {
      ctx.save();
      ctx.fillStyle = '#e879f9';
      ctx.shadowColor = '#c084fc';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(p.deflectWispX, p.deflectWispY, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.deflectWispX, p.deflectWispY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Bookworm Floating Arcane Tome & Beelzebub/Guppy Swarm Motes!
    if (this.activeTransformations.has('bookworm')) {
      const bx = p.x + Math.cos(p.orbitalAngle * 0.9) * 30;
      const by = p.y - 16 + Math.sin(p.orbitalAngle * 1.8) * 5;
      ctx.save();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx - 5, by - 4, 10, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx - 3, by - 2, 6, 4);
      ctx.restore();
    }
    if (this.activeTransformations.has('beelzebub') || this.activeTransformations.has('guppy')) {
      for (let q = 0; q < 3; q++) {
        const qa = p.orbitalAngle * 1.6 + (Math.PI * 2 * q) / 3;
        ctx.fillStyle = this.activeTransformations.has('guppy') ? '#c084fc' : '#4ade80';
        ctx.fillRect(p.x + Math.cos(qa) * 28 - 2, p.y + Math.sin(qa) * 18 - 2, 4, 4);
      }
    }

    // Warrior Spinning Whirlwind / Bladestorm Vortex, Retribution Crusader Wings & Recklessness Aura!
    if (p.whirlwindTimer > 0) {
      const spin = performance.now() * 0.024;
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4;
      for (let b = 0; b < 3; b++) {
        const a = spin + (Math.PI * 2 * b) / 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 64, a, a + 1.15);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (p.crusaderWingsTimer > 0) {
      const flap = Math.sin(performance.now() * 0.014) * 5;
      ctx.save();
      ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 16;
      // Left & right golden Crusader Wings behind hero!
      ctx.beginPath();
      ctx.moveTo(p.x - 10, p.y - 4);
      ctx.lineTo(p.x - 42, p.y - 24 + flap);
      ctx.lineTo(p.x - 36, p.y + 8 + flap * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p.x + 10, p.y - 4);
      ctx.lineTo(p.x + 42, p.y - 24 + flap);
      ctx.lineTo(p.x + 36, p.y + 8 + flap * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (p.recklessTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26 + Math.sin(performance.now() * 0.025) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Trinity Shield Golden Front-Arc Barrier!
    if (p.trinityShield) {
      const faceA = Math.atan2(p.facingY, p.facingX);
      ctx.save();
      ctx.strokeStyle = '#fef08a';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 29, faceA - 0.85, faceA + 0.85);
      ctx.stroke();
      ctx.restore();
    }

    // Autonomous Isaac Orbitals!
    for (const orb of this.orbitals) {
      const ox = p.x + Math.cos(orb.angle) * orb.radius;
      const oy = p.y + Math.sin(orb.angle) * orb.radius;
      ctx.save();
      ctx.fillStyle = orb.color;
      ctx.strokeStyle = '#090b10';
      ctx.shadowColor = orb.color;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.5;
      if (orb.kind === 'sac_dagger' || orb.kind === 'guillotine') {
        ctx.translate(ox, oy);
        ctx.rotate(orb.angle + Math.PI / 2);
        ctx.fillRect(-9, -3, 18, 6);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-6, -1.5, 12, 3);
      } else {
        ctx.beginPath();
        ctx.arc(ox, oy, orb.kind === 'big_fan' ? 10 : 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Autonomous Isaac Familiars!
    for (const f of this.familiars) {
      const bob = Math.sin(performance.now() * 0.009 + f.x) * 2.5;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y + 10, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = f.color;
      ctx.strokeStyle = '#090b10';
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(f.x, f.y + bob, p.bffs ? 10 : 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090b10';
      ctx.fillRect(f.x - 3.5, f.y - 2 + bob, 2.2, 2.5);
      ctx.fillRect(f.x + 1.3, f.y - 2 + bob, 2.2, 2.5);
      ctx.restore();
    }

    // Controllable Ludovico Technique Orb!
    if (p.ludovico && this.ludovicoOrb) {
      const lo = this.ludovicoOrb;
      ctx.save();
      if (p.felBeam) {
        ctx.strokeStyle = '#f43f5e';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(lo.x, lo.y, 40, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.strokeStyle = '#e0f2fe';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(lo.x, lo.y, 20 * p.projectileScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (p.orbitalWisp) {
      const wx = p.x + Math.cos(p.orbitalAngle) * 44;
      const wy = p.y + Math.sin(p.orbitalAngle) * 44;
      ctx.save();
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(wx, wy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (p.orbitingBlades) {
      for (let b = 0; b < 2; b++) {
        const ang = p.orbitalAngle * 1.45 + b * Math.PI;
        const bx = p.x + Math.cos(ang) * 52;
        const by = p.y + Math.sin(ang) * 52;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(ang + Math.PI / 2);
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.fillRect(-10, -3, 20, 6);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-6, -1.5, 12, 3);
        ctx.restore();
      }
    }

    if (p.novaRingTimer > 0) {
      const progress = Math.max(0, Math.min(1, 1 - p.novaRingTimer / 0.36));
      ctx.save();
      ctx.strokeStyle = p.novaRingColor;
      ctx.globalAlpha = Math.max(0, 1 - progress);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, 24 + progress * 155), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const a of this.arcs) {
      ctx.save();
      ctx.strokeStyle = a.color;
      ctx.lineWidth = 3;
      ctx.shadowColor = a.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo((a.x1 + a.x2) / 2 + (Math.random() - 0.5) * 18, (a.y1 + a.y2) / 2 + (Math.random() - 0.5) * 18);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Active Fel Beams (Isaac Brimstone — scaled to class range!)
    for (const bm of this.activeBeams) {
      const alpha = Math.max(0, bm.life / bm.maxLife);
      ctx.save();
      ctx.lineCap = 'round';
      if (bm.halo) {
        ctx.strokeStyle = `rgba(254, 240, 138, ${alpha * 0.45})`;
        ctx.lineWidth = bm.width + 14;
        ctx.beginPath();
        ctx.moveTo(bm.x1, bm.y1);
        ctx.lineTo(bm.x2, bm.y2);
        ctx.stroke();
      }
      ctx.strokeStyle = bm.color;
      ctx.globalAlpha = alpha * 0.9;
      ctx.shadowColor = bm.color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = bm.width * (0.7 + alpha * 0.3);
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(3, bm.width * 0.35 * alpha);
      ctx.beginPath();
      ctx.moveTo(bm.x1, bm.y1);
      ctx.lineTo(bm.x2, bm.y2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pr of this.projectiles) {
      // Radiant Halo (Godhead) glowing aura ring around projectile!
      if (pr.fromPlayer && pr.radiantHalo) {
        ctx.save();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius + 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Arcane Ring (Tech X) hollow expanding laser ring!
      if (pr.isArcaneRing) {
        ctx.save();
        ctx.strokeStyle = pr.color;
        ctx.shadowColor = pr.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.spin);
      ctx.fillStyle = pr.color;
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 10;
      if (pr.spectral) ctx.globalAlpha = 0.78;
      if (pr.style === 'sawblade') {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-9, -9, 18, 18);
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.style === 'meat_hook_proj') {
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(pr.originX, pr.originY);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.style === 'boomerang_axe') {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-10, -3, 20, 6);
        ctx.fillStyle = pr.color;
        ctx.fillRect(-10, -9, 7, 18);
        ctx.fillRect(3, -9, 7, 18);
      } else if (pr.style === 'cleave_wave' || pr.style === 'eclipse_blade') {
        const w = pr.radius * 2.2;
        ctx.fillRect(-w / 2, -4, w, 8);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-w / 3, -2, (w * 2) / 3, 4);
      } else if (pr.style === 'arrow' || pr.style === 'dagger') {
        ctx.fillRect(-8, -2, 16, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(3, -3, 5, 6);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, pr.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    for (const tx of this.texts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, tx.life / tx.maxLife);
      ctx.font = 'bold 12px Silkscreen, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090b10';
      ctx.fillText(tx.text, tx.x + 2, tx.y + 2);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y);
      ctx.restore();
    }

    // World-space Volumetric Portal Light Beams (Boss Kills & Rare Portals!)
    if (this.bossLightShift > 0.02) {
      const activePts = this.getActivePortals(room);
      const rarePts = activePts.filter((pt) => pt.isRarePortal);
      const beamPts = rarePts.length > 0 ? rarePts : activePts;
      ctx.save();
      const tPulse = 0.85 + Math.sin(performance.now() * 0.0045) * 0.15;
      for (const pt of beamPts) {
        const beamH = Math.max(120, pt.y + 30);
        const shaft = ctx.createLinearGradient(pt.x, pt.y - beamH, pt.x, pt.y + 24);
        shaft.addColorStop(0, 'rgba(255, 255, 255, 0)');
        shaft.addColorStop(0.65, `${pt.color}30`);
        shaft.addColorStop(1, `${pt.secondaryColor}48`);
        ctx.globalAlpha = this.bossLightShift * (pt.isRarePortal ? 0.95 : 0.55) * tPulse;
        ctx.fillStyle = shaft;
        ctx.beginPath();
        ctx.moveTo(pt.x - (pt.isRarePortal ? 46 : 32), pt.y - beamH);
        ctx.lineTo(pt.x + (pt.isRarePortal ? 46 : 32), pt.y - beamH);
        ctx.lineTo(pt.x + (pt.isRarePortal ? 68 : 48), pt.y + 28);
        ctx.lineTo(pt.x - (pt.isRarePortal ? 68 : 48), pt.y + 28);
        ctx.closePath();
        ctx.fill();

        const spot = ctx.createRadialGradient(pt.x, pt.y, 12, pt.x, pt.y, pt.isRarePortal ? 128 : 88);
        spot.addColorStop(0, `${pt.secondaryColor}44`);
        spot.addColorStop(0.55, `${pt.color}1c`);
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = this.bossLightShift * tPulse;
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.isRarePortal ? 128 : 88, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Expanding Portal Tear Shockwave Rings!
    for (const sw of this.portalShockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = sw.alpha * 0.85;
      ctx.lineWidth = Math.max(1.5, 6 * sw.alpha);
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, Math.max(1, sw.radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // End world-space camera transform before full-viewport atmosphere overlays, flashes & room fade!
    ctx.restore();

    // Dynamic Floor Events (Screen-space so Curse of Fog & Blood Moon cover 100% of 2x1 / 1x2 / 2x2 / L rooms!)
    if (this.floorEvent === 'fog_curse') {
      const spx = p.x - Math.round(this.camX);
      const spy = p.y - Math.round(this.camY);
      ctx.save();
      const grad = ctx.createRadialGradient(spx, spy, 95, spx, spy, 330);
      grad.addColorStop(0, 'rgba(6, 8, 16, 0)');
      grad.addColorStop(1, 'rgba(4, 6, 14, 0.78)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    } else if (this.floorEvent === 'blood_moon') {
      ctx.save();
      ctx.fillStyle = 'rgba(153, 27, 27, 0.14)';
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }

    // Screen-space atmospheric dusk vignette & biome wash during Boss Kill / Rare Portal light shift
    if (this.bossLightShift > 0.02) {
      ctx.save();
      const vig = ctx.createRadialGradient(STAGE_W / 2, STAGE_H / 2, 160, STAGE_W / 2, STAGE_H / 2, 540);
      vig.addColorStop(0, 'rgba(4, 6, 14, 0)');
      vig.addColorStop(1, `rgba(6, 4, 18, ${(this.bossLightShift * 0.44).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      ctx.globalAlpha = this.bossLightShift * 0.12;
      ctx.fillStyle = this.bossLightColor;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }

    // Boss Death / Rare Portal Spawn Luminous Flash!
    if (this.lightFlashAlpha > 0.01) {
      ctx.save();
      ctx.fillStyle = this.lightFlashColor;
      ctx.globalAlpha = Math.min(0.55, this.lightFlashAlpha);
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }

    if (this.roomFade > 0) {
      ctx.fillStyle = `rgba(6, 8, 13, ${this.roomFade})`;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }

    ctx.restore();
  }

  private renderRoomBackground(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    const bgImg = this.bgCache.get(this.floorDef.bgImage);
    const hasImg = Boolean(bgImg && bgImg.complete && bgImg.naturalWidth > 0);
    const cellW = 744;
    const cellH = 344;

    if (room.shape === '1x1') {
      if (hasImg && bgImg) {
        ctx.save();
        if (this.floorDef.bgFilter) ctx.filter = this.floorDef.bgFilter;
        ctx.drawImage(bgImg, 0, 0, STAGE_W, STAGE_H);
        ctx.restore();
        if (this.floorDef.tintOverlay) {
          ctx.fillStyle = this.floorDef.tintOverlay;
          ctx.fillRect(0, 0, STAGE_W, STAGE_H);
        }
      } else {
        ctx.fillStyle = '#1b1f2a';
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }
      return;
    }

    // Multi-Size / Narrow / L-Shaped Room Background: crisp tiled floor flagstones + pixel-consistent stone masonry walls!
    ctx.fillStyle = '#0c0f17';
    ctx.fillRect(0, 0, room.worldW, room.worldH);

    if (hasImg && bgImg) {
      const sxRatio = bgImg.naturalWidth / STAGE_W;
      const syRatio = bgImg.naturalHeight / STAGE_H;
      const srcFloorX = FLOOR_LEFT * sxRatio;
      const srcFloorY = FLOOR_TOP * syRatio;
      const srcFloorW = cellW * sxRatio;
      const srcFloorH = cellH * syRatio;

      ctx.save();
      if (this.floorDef.bgFilter) ctx.filter = this.floorDef.bgFilter;

      // 1. Tile crisp dungeon wall strips around outer perimeter
      for (let dc = 0; dc < room.cellCols; dc++) {
        const dx = FLOOR_LEFT + dc * cellW;
        // Top wall strip
        ctx.drawImage(bgImg, srcFloorX, 0, srcFloorW, FLOOR_TOP * syRatio, dx, 0, cellW, FLOOR_TOP);
        // Bottom wall strip
        ctx.drawImage(bgImg, srcFloorX, FLOOR_BOTTOM * syRatio, srcFloorW, (STAGE_H - FLOOR_BOTTOM) * syRatio, dx, room.floorBottom, cellW, STAGE_H - FLOOR_BOTTOM);
      }
      for (let dr = 0; dr < room.cellRows; dr++) {
        const dy = FLOOR_TOP + dr * cellH;
        // Left wall strip
        ctx.drawImage(bgImg, 0, srcFloorY, FLOOR_LEFT * sxRatio, srcFloorH, 0, dy, FLOOR_LEFT, cellH);
        // Right wall strip
        ctx.drawImage(bgImg, FLOOR_RIGHT * sxRatio, srcFloorY, (STAGE_W - FLOOR_RIGHT) * sxRatio, srcFloorH, room.floorRight, dy, STAGE_W - FLOOR_RIGHT, cellH);
      }
      // 4 outer corners
      ctx.drawImage(bgImg, 0, 0, FLOOR_LEFT * sxRatio, FLOOR_TOP * syRatio, 0, 0, FLOOR_LEFT, FLOOR_TOP);
      ctx.drawImage(bgImg, FLOOR_RIGHT * sxRatio, 0, (STAGE_W - FLOOR_RIGHT) * sxRatio, FLOOR_TOP * syRatio, room.floorRight, 0, STAGE_W - FLOOR_RIGHT, FLOOR_TOP);
      ctx.drawImage(bgImg, 0, FLOOR_BOTTOM * syRatio, FLOOR_LEFT * sxRatio, (STAGE_H - FLOOR_BOTTOM) * syRatio, 0, room.floorBottom, FLOOR_LEFT, STAGE_H - FLOOR_BOTTOM);
      ctx.drawImage(bgImg, FLOOR_RIGHT * sxRatio, FLOOR_BOTTOM * syRatio, (STAGE_W - FLOOR_RIGHT) * sxRatio, (STAGE_H - FLOOR_BOTTOM) * syRatio, room.floorRight, room.floorBottom, STAGE_W - FLOOR_RIGHT, STAGE_H - FLOOR_BOTTOM);

      // 2. Tile crisp interior stone flagstones across every sub-cell
      for (let dc = 0; dc < room.cellCols; dc++) {
        for (let dr = 0; dr < room.cellRows; dr++) {
          ctx.drawImage(
            bgImg,
            srcFloorX,
            srcFloorY,
            srcFloorW,
            srcFloorH,
            FLOOR_LEFT + dc * cellW,
            FLOOR_TOP + dr * cellH,
            cellW,
            cellH
          );
        }
      }
      ctx.restore();

      if (this.floorDef.tintOverlay) {
        ctx.fillStyle = this.floorDef.tintOverlay;
        ctx.fillRect(0, 0, room.worldW, room.worldH);
      }
    } else {
      ctx.fillStyle = '#1b1f2a';
      ctx.fillRect(room.floorLeft, room.floorTop, room.floorRight - room.floorLeft, room.floorBottom - room.floorTop);
    }

    // 3. Draw solid dungeon stone wall bands for Isaac Narrow Rooms (narrow_h / narrow_v)!
    const drawStoneSlab = (x: number, y: number, w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      ctx.save();
      ctx.fillStyle = '#141822';
      ctx.fillRect(x, y, w, h);
      // Chiseled dungeon masonry bevels
      ctx.fillStyle = this.floorDef.obstacleFill;
      ctx.fillRect(x + 4, y + 4, Math.max(0, w - 8), Math.max(0, h - 8));
      ctx.fillStyle = this.floorDef.obstacleTop;
      ctx.fillRect(x + 6, y + 6, Math.max(0, w - 12), Math.min(10, Math.max(0, h - 12)));
      // Brick courses
      ctx.strokeStyle = 'rgba(9, 11, 16, 0.55)';
      ctx.lineWidth = 2;
      for (let by = y + 28; by < y + h - 8; by += 28) {
        ctx.beginPath();
        ctx.moveTo(x + 4, by);
        ctx.lineTo(x + w - 4, by);
        ctx.stroke();
      }
      for (let bx = x + 48; bx < x + w - 8; bx += 48) {
        ctx.beginPath();
        ctx.moveTo(bx, y + 4);
        ctx.lineTo(bx, y + h - 4);
        ctx.stroke();
      }
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, Math.max(0, w - 4), Math.max(0, h - 4));
      ctx.restore();
    };

    if (room.shape === 'narrow_h') {
      drawStoneSlab(FLOOR_LEFT - 12, FLOOR_TOP - 8, cellW + 24, room.floorTop - FLOOR_TOP + 8);
      drawStoneSlab(FLOOR_LEFT - 12, room.floorBottom, cellW + 24, FLOOR_BOTTOM - room.floorBottom + 8);
    } else if (room.shape === 'narrow_v') {
      drawStoneSlab(FLOOR_LEFT - 8, FLOOR_TOP - 12, room.floorLeft - FLOOR_LEFT + 8, cellH + 24);
      drawStoneSlab(room.floorRight, FLOOR_TOP - 12, FLOOR_RIGHT - room.floorRight + 8, cellH + 24);
    }

    // 4. Draw authentic L-Room inner solid masonry corner cutout!
    if (room.cutoutRect) {
      const c = room.cutoutRect;
      drawStoneSlab(c.x - 4, c.y - 4, c.w + 16, c.h + 16);
    }
  }

  private renderPortal(
    ctx: CanvasRenderingContext2D,
    pt: FloorPortal,
    t: number,
    isNearby: boolean,
    isHovered: boolean,
    kInt: string
  ): void {
    const { x, y, color, secondaryColor, label } = pt;
    const pulse = Math.sin(t * 2.2) * 2.5;
    ctx.save();
    ctx.translate(x, y);

    // 1. Grounded floor shadow & arcane rune circle under the stone pedestal
    ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 30, 42, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isNearby ? '#fef08a' : color;
    ctx.globalAlpha = isNearby || isHovered ? 0.9 : 0.45;
    ctx.lineWidth = isNearby ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 28, 38 + pulse * 0.6, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 2. Outer Dimensional Aura Glow
    const aura = ctx.createRadialGradient(0, -2, 6, 0, -2, 46 + pulse);
    aura.addColorStop(0, `${color}aa`);
    aura.addColorStop(0.55, `${color}38`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -2, 46 + pulse, 0, Math.PI * 2);
    ctx.fill();

    // 3. Carved Classic Warcraft Obsidian Stone Archway & Pedestal Steps
    ctx.fillStyle = '#1a1f2c';
    ctx.fillRect(-34, 20, 68, 12);
    ctx.fillStyle = '#2d3548';
    ctx.fillRect(-30, 22, 60, 6);
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 2;
    ctx.strokeRect(-34, 20, 68, 12);

    // Left & right carved stone pillars
    ctx.fillStyle = '#252c3d';
    ctx.fillRect(-32, -26, 10, 48);
    ctx.fillRect(22, -26, 10, 48);
    ctx.fillStyle = '#3b455e';
    ctx.fillRect(-30, -24, 4, 44);
    ctx.fillRect(24, -24, 4, 44);
    ctx.strokeStyle = '#0b0e16';
    ctx.strokeRect(-32, -26, 10, 48);
    ctx.strokeRect(22, -26, 10, 48);

    // Top arched lintel & keystone
    ctx.fillStyle = '#23293a';
    ctx.fillRect(-34, -36, 68, 13);
    ctx.fillStyle = '#3b455e';
    ctx.fillRect(-30, -34, 60, 5);
    ctx.strokeStyle = '#0b0e16';
    ctx.strokeRect(-34, -36, 68, 13);

    // Glowing etched runes on pillars & keystone!
    ctx.fillStyle = isNearby ? '#fef08a' : color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fillRect(-29, -16, 4, 6);
    ctx.fillRect(-29, 2, 4, 6);
    ctx.fillRect(25, -16, 4, 6);
    ctx.fillRect(25, 2, 4, 6);
    // Center diamond keystone gem
    ctx.fillStyle = secondaryColor;
    ctx.fillRect(-4, -34, 8, 9);
    ctx.shadowBlur = 0;

    // 4. Deep Swirling Dimensional Vortex inside the Archway!
    const vGrad = ctx.createRadialGradient(0, -2, 2, 0, -2, 26);
    vGrad.addColorStop(0, '#ffffff');
    vGrad.addColorStop(0.24, secondaryColor);
    vGrad.addColorStop(0.62, color);
    vGrad.addColorStop(1, '#070a14');
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.ellipse(0, -2, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Counter-rotating swirling energy ribbons
    ctx.save();
    ctx.translate(0, -2);
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 2.5;
    for (let r = 0; r < 2; r++) {
      const a0 = t * 1.8 + r * Math.PI;
      ctx.beginPath();
      ctx.arc(0, 0, 17, a0, a0 + Math.PI * 0.72);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let r = 0; r < 2; r++) {
      const a0 = -t * 2.5 + r * Math.PI;
      ctx.beginPath();
      ctx.arc(0, 0, 10, a0, a0 + Math.PI * 0.65);
      ctx.stroke();
    }
    ctx.restore();

    // Rising sparkling dimensional motes
    for (let m = 0; m < 5; m++) {
      const phase = ((t * 0.65 + m * 0.2) % 1);
      const mx = Math.sin(t * 2 + m * 2.1) * 18;
      const my = 18 - phase * 48;
      ctx.fillStyle = m % 2 === 0 ? secondaryColor : '#ffffff';
      ctx.globalAlpha = Math.sin(phase * Math.PI);
      ctx.fillRect(mx - 1.5, my - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;

    // 5. Crisp Portal Nameplate Banner & [F] ENTER Prompt Pill
    ctx.font = 'bold 9px Silkscreen, monospace';
    ctx.textAlign = 'center';
    const displayLabel = pt.isRarePortal ? `★ ${label}` : label;
    const labelW = Math.max(96, displayLabel.length * 6.4 + 14);
    ctx.fillStyle = pt.isRarePortal ? 'rgba(18, 10, 32, 0.94)' : 'rgba(8, 10, 18, 0.9)';
    ctx.fillRect(-labelW / 2, -56, labelW, 16);
    ctx.strokeStyle = isNearby || isHovered ? '#fef08a' : pt.isRarePortal ? secondaryColor : color;
    ctx.lineWidth = pt.isRarePortal ? 2 : 1.5;
    ctx.strokeRect(-labelW / 2, -56, labelW, 16);
    ctx.fillStyle = isNearby ? '#fef08a' : pt.isRarePortal ? secondaryColor : '#f8fafc';
    ctx.fillText(displayLabel, 0, -45);

    if (isNearby) {
      const prompt = `[${kInt}] ENTER PORTAL`;
      const pw = Math.max(108, prompt.length * 6.8 + 14);
      ctx.fillStyle = 'rgba(12, 16, 26, 0.96)';
      ctx.fillRect(-pw / 2, -77, pw, 17);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(-pw / 2, -77, pw, 17);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(prompt, 0, -65);
    } else {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
      ctx.font = 'bold 8px Silkscreen, monospace';
      ctx.fillText(`[${kInt}] TO ENTER`, 0, 44);
    }

    ctx.restore();
  }

  private renderPickups(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    const p = this.player;
    const inCombat = this.isInCombat(room);
    const hoveredPk = inCombat ? null : this.findHoveredPickup(room);
    const nearbyPk = inCombat ? null : this.findNearbyManualPickup(room);

    for (const pk of room.pickups) {
      const bob = Math.sin(pk.bobPhase) * 4;
      const isHovered = hoveredPk?.id === pk.id;
      const isNearby = nearbyPk?.id === pk.id;

      if (
        pk.kind === 'heart' ||
        pk.kind === 'soul_heart' ||
        pk.kind === 'gold' ||
        pk.kind === 'bomb' ||
        pk.kind === 'reroll' ||
        pk.kind === 'battery' ||
        pk.kind === 'sack'
      ) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(pk.x, pk.y + 12, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (pk.kind === 'battery') {
          ctx.fillStyle = '#090b10';
          ctx.fillRect(pk.x - 8, pk.y - 11 + bob, 16, 20);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(pk.x - 4, pk.y - 14 + bob, 8, 3);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(pk.x - 6, pk.y - 9 + bob, 12, 16);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(pk.x - 2, pk.y - 5 + bob, 4, 8);
        } else if (pk.kind === 'sack') {
          ctx.fillStyle = '#090b10';
          ctx.beginPath();
          ctx.arc(pk.x, pk.y + bob, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#7c3aed';
          ctx.beginPath();
          ctx.arc(pk.x, pk.y + 1 + bob, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#facc15';
          ctx.fillRect(pk.x - 4, pk.y - 8 + bob, 8, 3);
        } else {
          const iconKind =
            pk.kind === 'heart'
              ? 'heart'
              : pk.kind === 'soul_heart'
              ? 'soul_heart'
              : pk.kind === 'gold'
              ? 'gold'
              : pk.kind === 'bomb'
              ? 'bomb'
              : 'trinket_box';
          ctx.save();
          if (pk.kind === 'gold' && pk.coinKind === 'nickel') ctx.filter = 'saturate(0) brightness(1.25)';
          else if (pk.kind === 'gold' && pk.coinKind === 'dime') ctx.filter = 'hue-rotate(155deg) brightness(1.2)';
          else if (pk.kind === 'gold' && pk.coinKind === 'lucky') ctx.filter = 'hue-rotate(65deg) brightness(1.25)';
          else if (pk.kind === 'soul_heart' && pk.isDarkHeart) ctx.filter = 'hue-rotate(140deg) brightness(0.65) contrast(1.4)';
          ctx.drawImage(getIconSprite(iconKind, '#c084fc'), pk.x - 12, pk.y - 12 + bob, 24, 24);
          ctx.restore();
        }
        ctx.font = 'bold 9px Silkscreen, monospace';
        ctx.textAlign = 'center';
        if (pk.kind === 'gold') {
          ctx.fillStyle =
            pk.coinKind === 'dime'
              ? '#38bdf8'
              : pk.coinKind === 'nickel'
              ? '#e2e8f0'
              : pk.coinKind === 'lucky'
              ? '#4ade80'
              : '#fef08a';
          ctx.fillText(pk.coinKind === 'lucky' ? '1g★' : `${pk.value ?? 1}g`, pk.x, pk.y - 16);
        } else if (pk.kind === 'bomb') {
          ctx.fillStyle = '#fb923c';
          ctx.fillText(`x${pk.value ?? 1}`, pk.x, pk.y - 16);
        } else if (pk.kind === 'battery') {
          ctx.fillStyle = '#4ade80';
          ctx.fillText('CHG', pk.x, pk.y - 17);
        } else if (pk.kind === 'sack') {
          ctx.fillStyle = '#c084fc';
          ctx.fillText('BAG', pk.x, pk.y - 16);
        } else if (pk.kind === 'reroll') {
          ctx.fillStyle = '#c084fc';
          ctx.fillText('DICE', pk.x, pk.y - 16);
        } else if (pk.kind === 'heart' && pk.value === 1) {
          ctx.fillStyle = '#fda4af';
          ctx.fillText('½♥', pk.x, pk.y - 16);
        } else if (pk.kind === 'soul_heart' && pk.isDarkHeart) {
          ctx.fillStyle = '#f43f5e';
          ctx.fillText('DARK', pk.x, pk.y - 16);
        }
      } else {
        const isShop = pk.kind.startsWith('shop_');
        const isOldGod = pk.kind === 'deal_old_god';
        const isCathedral = pk.kind === 'deal_cathedral';
        const kInt = formatKeyCode(saveStore.getData().settings.keybinds.interact);
        const canAfford =
          pk.kind === 'shop_craft'
            ? p.gold >= (pk.cost ?? 14)
            : pk.kind === 'enchant_anvil' || pk.kind === 'darkmoon_wheel'
            ? p.gold >= (pk.cost ?? 9)
            : pk.kind === 'slot_machine'
            ? p.gold >= (pk.cost ?? 1)
            : pk.kind === 'shell_beggar'
            ? p.gold >= (pk.cost ?? 2)
            : pk.kind === 'blood_altar'
            ? this.runConfig.challengeId !== 'chal_hardcore' && p.hp > 1
            : pk.kind === 'locked_chest'
            ? this.heroClass.id === 'rogue' || this.heroClass.id === 'kage' || p.bombs > 0
            : pk.kind === 'rescue_cage'
            ? room.cleared
            : isShop
            ? p.gold >= (pk.cost ?? 0)
            : isOldGod
            ? p.maxHp > (pk.heartCost ?? 1) * 2
            : true;
        const col =
          pk.kind === 'artifact_part' && pk.artifactId
            ? ARTIFACT_MAP[pk.artifactId].color
            : pk.kind === 'training_spec' && pk.specDef
            ? pk.specDef.color
            : pk.kind === 'slot_machine' || pk.kind === 'gold_chest'
            ? '#facc15'
            : pk.kind === 'shell_beggar'
            ? '#c084fc'
            : pk.kind === 'bedroom_bed'
            ? '#fef08a'
            : pk.kind === 'dice_floor'
            ? '#38bdf8'
            : pk.kind === 'red_chest'
            ? '#f43f5e'
            : pk.kind === 'challenge_reward'
            ? room.kind === 'boss_challenge'
              ? '#ef4444'
              : '#facc15'
            : pk.relic
            ? getRarityColor(pk.relic.rarity)
            : pk.trinket?.color ??
              pk.consumable?.color ??
              pk.enchant?.color ??
              pk.worldBuff?.color ??
              (pk.kind === 'shop_bombs'
                ? '#f97316'
                : pk.kind === 'shop_shield'
                ? '#38bdf8'
                : pk.kind === 'shop_battery'
                ? '#4ade80'
                : pk.kind === 'shop_sack'
                ? '#c084fc'
                : pk.kind === 'shop_craft'
                ? '#facc15'
                : pk.kind === 'darkmoon_wheel' || pk.kind === 'reforge_altar' || pk.kind === 'sayge_fortune'
                ? '#c084fc'
                : pk.kind === 'blood_altar'
                ? '#e11d48'
                : pk.kind === 'rescue_cage' || pk.kind === 'switch_plate'
                ? '#4ade80'
                : pk.kind === 'gather_node'
                ? pk.nodeKind === 'herb'
                  ? '#4ade80'
                  : pk.nodeKind === 'crystal'
                  ? '#c084fc'
                  : '#38bdf8'
                : pk.kind === 'locked_chest'
                ? '#facc15'
                : pk.kind === 'arcane_tome'
                ? '#818cf8'
                : '#ef4444');
        const label =
          pk.kind === 'artifact_part' && pk.artifactId
            ? `${ARTIFACT_MAP[pk.artifactId].shortName} (${pk.partIndex ?? 1}/2)`
            : pk.kind === 'training_spec' && pk.specDef
            ? `SPEC: ${pk.specDef.name}`
            : pk.relic?.name ??
          pk.trinket?.name ??
          pk.consumable?.name ??
          pk.enchant?.name ??
          pk.worldBuff?.shortName ??
          (pk.kind === 'shop_bombs'
            ? 'Bomb'
            : pk.kind === 'shop_shield'
            ? 'Soul Heart'
            : pk.kind === 'shop_battery'
            ? 'Charge Cell'
            : pk.kind === 'shop_sack'
            ? 'Grab Bag'
            : pk.kind === 'shop_craft'
            ? 'Field Anvil'
            : pk.kind === 'sayge_fortune'
            ? "Sayge's Fortune"
            : pk.kind === 'blood_altar'
            ? `Blood Altar (${pk.usesLeft ?? 3})`
            : pk.kind === 'darkmoon_wheel'
            ? `Prize Wheel (${pk.usesLeft ?? 1})`
            : pk.kind === 'reforge_altar'
            ? 'Reforge Forge'
            : pk.kind === 'rescue_cage'
            ? pk.allyName ?? 'Guild Ally'
            : pk.kind === 'gather_node'
            ? pk.nodeKind === 'herb'
              ? 'Black Lotus'
              : pk.nodeKind === 'crystal'
              ? 'Arcane Crystal'
              : 'Thorium Vein'
            : pk.kind === 'locked_chest'
            ? 'Locked Chest'
            : pk.kind === 'arcane_tome'
            ? 'Arcane Tome'
            : pk.kind === 'switch_plate'
            ? 'Trap Switch'
            : pk.kind === 'slot_machine'
            ? `Slot Machine (${pk.cost ?? 1}g)`
            : pk.kind === 'shell_beggar'
            ? `Shell Game (${pk.cost ?? 2}g)`
            : pk.kind === 'bedroom_bed'
            ? 'Innkeeper Bed'
            : pk.kind === 'dice_floor'
            ? `Roll ${pk.value ?? room.diceNumber ?? 4}-Pip Die`
            : pk.kind === 'red_chest'
            ? 'Red Chest'
            : pk.kind === 'gold_chest'
            ? 'Golden Chest'
            : 'Red Heart');

        if (isHovered || isNearby) {
          ctx.save();
          ctx.strokeStyle = isNearby ? '#fef08a' : col;
          ctx.lineWidth = isNearby ? 2 : 1.5;
          ctx.shadowColor = isNearby ? '#facc15' : col;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.ellipse(pk.x, pk.y + 13, 27, 11, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Authentic Binding of Isaac Chiseled Stone Pedestal (skipped for floor-embedded Dice & Bed/Machines!)
        if (pk.kind !== 'dice_floor' && pk.kind !== 'bedroom_bed' && pk.kind !== 'slot_machine') {
          ctx.save();
          // Ground contact shadow
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.ellipse(pk.x, pk.y + 18, 22, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          // Pedestal pillar body
          const pedBase = isOldGod ? '#2c1528' : isCathedral ? '#3b4354' : '#3a3b42';
          const pedTop = isOldGod ? '#4b1f43' : isCathedral ? '#64748b' : '#5e5f68';
          const pedHi = isOldGod ? '#9333ea' : isCathedral ? '#fef08a' : '#8e8f9a';
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(pk.x - 19, pk.y + 1, 38, 17);
          ctx.fillRect(pk.x - 21, pk.y + 13, 42, 6);
          // Stone pillar & stepped cap
          ctx.fillStyle = pedBase;
          ctx.fillRect(pk.x - 17, pk.y + 6, 34, 11);
          ctx.fillStyle = pedTop;
          ctx.fillRect(pk.x - 17, pk.y + 2, 34, 5);
          ctx.fillStyle = pedHi;
          ctx.fillRect(pk.x - 16, pk.y + 2, 32, 2);
          // Subtle chiseled cracks
          ctx.fillStyle = '#18181f';
          ctx.fillRect(pk.x - 9, pk.y + 8, 2, 6);
          ctx.fillRect(pk.x + 8, pk.y + 9, 2, 5);
          if (isHovered || isNearby) {
            ctx.strokeStyle = isNearby ? '#fef08a' : col;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(pk.x - 19, pk.y + 1, 38, 17);
          }
          ctx.restore();
        }

        const sprite = pk.kind === 'artifact_part'
          ? getIconSprite('crown_crest', col)
          : pk.kind === 'training_spec'
          ? getIconSprite('arcane_tome', col)
          : pk.relic
          ? getRelicItemSprite(pk.relic)
          : isOldGod
          ? getIconSprite('old_god_eye')
          : isCathedral
          ? getIconSprite('lightwell')
          : pk.kind === 'shop_heart'
          ? getIconSprite('heart')
          : pk.kind === 'shop_shield'
          ? getIconSprite('soul_heart')
          : pk.kind === 'shop_bombs'
          ? getIconSprite('bomb')
          : pk.kind === 'shop_battery'
          ? getRelicItemSprite({ id: 'shop_bat_ic', name: 'Battery', color: '#4ade80', rarity: 'Uncommon', icon: { shape: 'battery', c1: '#eab308', c2: '#713f12', c3: '#4ade80', badge: 'bolt' } })
          : pk.kind === 'shop_sack'
          ? getRelicItemSprite({ id: 'shop_sack_ic', name: 'Grab Bag', color: '#c084fc', rarity: 'Rare', icon: { shape: 'sack', c1: '#7c3aed', c2: '#4c1d95', c3: '#facc15', badge: 'spark' } })
          : pk.kind === 'shop_consumable' || pk.kind === 'consumable'
          ? getIconSprite('potion', col)
          : pk.kind === 'shop_craft' || pk.kind === 'enchant_anvil'
          ? getIconSprite('enchant_anvil', col)
          : pk.kind === 'world_buff_shrine'
          ? getIconSprite('world_buff', col)
          : pk.kind === 'darkmoon_wheel'
          ? getIconSprite('darkmoon_wheel')
          : pk.kind === 'sayge_fortune'
          ? getIconSprite('arcane_tome', '#c084fc')
          : pk.kind === 'blood_altar'
          ? getIconSprite('old_god_eye')
          : pk.kind === 'reforge_altar'
          ? getIconSprite('reforge_altar')
          : pk.kind === 'rescue_cage'
          ? getCompanionSprite('ally_npc')
          : pk.kind === 'gather_node'
          ? getIconSprite(pk.nodeKind === 'herb' ? 'herb_node' : pk.nodeKind === 'crystal' ? 'crystal_node' : 'ore_node')
          : pk.kind === 'locked_chest' || pk.kind === 'gold_chest'
          ? getIconSprite('chest_locked')
          : pk.kind === 'red_chest'
          ? getIconSprite('cursed_crest', '#f43f5e')
          : pk.kind === 'shell_beggar'
          ? getIconSprite('coin_crest', '#c084fc')
          : pk.kind === 'arcane_tome'
          ? getIconSprite('arcane_tome')
          : pk.kind === 'switch_plate'
          ? getIconSprite('event_crest')
          : pk.kind === 'shop_trinket' || pk.kind === 'trinket'
          ? getIconSprite('trinket_box', col)
          : getIconSprite('relic_orb', col);

        // Legendary Drop Light Beam for Artifact Fragments & Legendary Relics!
        if (pk.kind === 'artifact_part' || pk.relic?.rarity === 'Legendary') {
          ctx.save();
          const bGrad = ctx.createLinearGradient(pk.x, pk.y - 140, pk.x, pk.y + 4);
          bGrad.addColorStop(0, 'rgba(255, 140, 26, 0)');
          bGrad.addColorStop(1, `${col}55`);
          ctx.fillStyle = bGrad;
          ctx.fillRect(pk.x - 10, pk.y - 140, 20, 144);
          ctx.restore();
        }

        if (pk.kind === 'slot_machine') {
          // Crisp Pixel-Art Goblin Slot Machine Cabinet!
          ctx.save();
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(pk.x - 20, pk.y - 30, 40, 44);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(pk.x - 18, pk.y - 28, 36, 40);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(pk.x - 15, pk.y - 25, 30, 6);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(pk.x - 14, pk.y - 16, 28, 13);
          for (const rx of [-9, 0, 9]) {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(pk.x + rx - 3, pk.y - 14, 6, 9);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(pk.x + rx - 1, pk.y - 11, 2, 3);
          }
          // Lever handle
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(pk.x + 20, pk.y - 18, 4, 16);
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(pk.x + 22, pk.y - 20, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (pk.kind === 'bedroom_bed') {
          // Crisp Pixel-Art Cozy Innkeeper Bed!
          ctx.save();
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(pk.x - 28, pk.y - 26, 56, 40);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(pk.x - 26, pk.y - 24, 52, 36);
          ctx.fillStyle = '#b45309';
          ctx.fillRect(pk.x - 26, pk.y - 24, 52, 8);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(pk.x - 20, pk.y - 14, 16, 10);
          ctx.fillRect(pk.x + 4, pk.y - 14, 16, 10);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(pk.x - 24, pk.y - 3, 48, 15);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(pk.x - 24, pk.y - 3, 48, 3);
          ctx.restore();
        } else if (pk.kind === 'red_chest') {
          // Authentic Isaac Cursed Crimson Red Chest!
          ctx.save();
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(pk.x - 16, pk.y - 22 + bob * 0.4, 32, 24);
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(pk.x - 14, pk.y - 20 + bob * 0.4, 28, 20);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(pk.x - 14, pk.y - 20 + bob * 0.4, 28, 8);
          ctx.fillStyle = '#18181b';
          ctx.fillRect(pk.x - 14, pk.y - 12 + bob * 0.4, 28, 3);
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(pk.x - 3, pk.y - 14 + bob * 0.4, 6, 7);
          ctx.restore();
        } else if (pk.kind !== 'dice_floor') {
          // Draw subtle item aura behind bobbing Isaac pedestal sprite
          ctx.save();
          ctx.fillStyle = `${col}24`;
          ctx.beginPath();
          ctx.arc(pk.x, pk.y - 15 + bob, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          ctx.drawImage(sprite, pk.x - 16, pk.y - 31 + bob, 32, 32);
        }

        // Clean Isaac pedestal presentation: keep item/shop pedestals pure (icon + price tag + EID hover tooltip),
        // and only render floating world labels on interactive shrines/altars/spec stands or when hovered/nearby.
        const isWorldInteractable =
          pk.kind === 'training_spec' ||
          pk.kind === 'artifact_part' ||
          pk.kind === 'sayge_fortune' ||
          pk.kind === 'blood_altar' ||
          pk.kind === 'darkmoon_wheel' ||
          pk.kind === 'reforge_altar' ||
          pk.kind === 'rescue_cage' ||
          pk.kind === 'gather_node' ||
          pk.kind === 'locked_chest' ||
          pk.kind === 'arcane_tome' ||
          pk.kind === 'switch_plate' ||
          pk.kind === 'world_buff_shrine' ||
          pk.kind === 'enchant_anvil' ||
          pk.kind === 'slot_machine' ||
          pk.kind === 'shell_beggar' ||
          pk.kind === 'bedroom_bed' ||
          pk.kind === 'dice_floor' ||
          pk.kind === 'red_chest' ||
          pk.kind === 'gold_chest';
        if (isWorldInteractable) {
          const rawUpper = label.toUpperCase();
          ctx.font = 'bold 9px Silkscreen, monospace';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#090a0f';
          ctx.strokeText(rawUpper, pk.x, pk.y - 36);
          ctx.fillStyle = col;
          ctx.fillText(rawUpper, pk.x, pk.y - 36);
        }

        if (isNearby) {
          const promptText =
            pk.kind === 'artifact_part'
              ? `[${kInt}] CLAIM ARTIFACT`
              : pk.kind === 'training_spec'
              ? `[${kInt}] EQUIP SPEC`
              : pk.kind === 'shop_craft'
              ? `[${kInt}] HONE ${pk.cost}g`
              : pk.kind === 'sayge_fortune'
              ? `[${kInt}] CONSULT SAYGE`
              : pk.kind === 'blood_altar'
              ? `[${kInt}] SACRIFICE (-½♥)`
              : pk.kind === 'boss_rush_relic'
              ? `[${kInt}] CHOOSE & FIGHT!`
              : pk.kind === 'enchant_anvil'
              ? `[${kInt}] ENCHANT ${pk.cost}g`
              : pk.kind === 'darkmoon_wheel'
              ? `[${kInt}] SPIN ${pk.cost}g`
              : pk.kind === 'reforge_altar'
              ? `[${kInt}] REFORGE`
              : pk.kind === 'rescue_cage'
              ? `[${kInt}] FREE ALLY`
              : pk.kind === 'gather_node'
              ? `[${kInt}] GATHER`
              : pk.kind === 'locked_chest'
              ? this.heroClass.id === 'rogue' || this.heroClass.id === 'kage'
                ? `[${kInt}] LOCKPICK`
                : `[${kInt}] OPEN (-1 BOMB)`
              : pk.kind === 'arcane_tome'
              ? `[${kInt}] READ TOME`
              : pk.kind === 'switch_plate'
              ? `[${kInt}] FLIP SWITCH`
              : pk.kind === 'world_buff_shrine'
              ? `[${kInt}] CLAIM BUFF`
              : pk.kind === 'slot_machine'
              ? `[${kInt}] SPIN (${pk.cost ?? 1}g)`
              : pk.kind === 'shell_beggar'
              ? `[${kInt}] PLAY (${pk.cost ?? 2}g)`
              : pk.kind === 'bedroom_bed'
              ? `[${kInt}] SLEEP & HEAL`
              : pk.kind === 'dice_floor'
              ? `[${kInt}] ROLL ${pk.value ?? room.diceNumber ?? 4}-PIP DIE!`
              : pk.kind === 'red_chest' || pk.kind === 'gold_chest'
              ? `[${kInt}] OPEN CHEST`
              : pk.kind === 'challenge_reward'
              ? `[${kInt}] CLAIM & FIGHT!`
              : isShop
              ? `[${kInt}] BUY ${pk.cost}g`
              : isOldGod
              ? `[${kInt}] PACT (-${pk.heartCost ?? 1}♥)`
              : isCathedral
              ? `[${kInt}] CLAIM`
              : `[${kInt}] PICK UP`;
          const pillW = Math.max(82, promptText.length * 7 + 12);
          ctx.fillStyle = 'rgba(9, 11, 17, 0.92)';
          ctx.fillRect(pk.x - pillW / 2, pk.y - 59, pillW, 17);
          ctx.strokeStyle = canAfford ? '#facc15' : '#ef4444';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(pk.x - pillW / 2, pk.y - 59, pillW, 17);
          ctx.fillStyle = canAfford ? '#fef08a' : '#fca5a5';
          ctx.fillText(promptText, pk.x, pk.y - 47);
        }

        // Authentic Binding of Isaac Pedestal Price Tags (crisp chalk-white / red-sale ¢ & Devil ♥♥!)
        ctx.save();
        ctx.textAlign = 'center';
        const drawOutlinedTag = (text: string, x: number, y: number, fill: string, size = 11) => {
          ctx.font = `bold ${size}px Silkscreen, monospace`;
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#090a0f';
          ctx.strokeText(text, x, y);
          ctx.fillStyle = fill;
          ctx.fillText(text, x, y);
        };
        if (pk.kind === 'blood_altar') {
          drawOutlinedTag('-½♥', pk.x, pk.y + 34, canAfford ? '#ef4444' : '#7f1d1d', 11);
        } else if (pk.kind === 'sayge_fortune') {
          drawOutlinedTag('FREE', pk.x, pk.y + 34, col, 10);
        } else if (pk.kind === 'boss_rush_relic') {
          drawOutlinedTag('PICK 1', pk.x, pk.y + 34, '#fef08a', 10);
        } else if (isShop || pk.kind === 'enchant_anvil' || pk.kind === 'darkmoon_wheel') {
          if (pk.onSale) {
            drawOutlinedTag(`${pk.cost}¢`, pk.x, pk.y + 34, canAfford ? '#ef4444' : '#991b1b', 12);
          } else {
            drawOutlinedTag(`${pk.cost}¢`, pk.x, pk.y + 34, canAfford ? '#f8fafc' : '#94a3b8', 11);
          }
        } else if (isOldGod) {
          const hearts = '♥'.repeat(Math.max(1, pk.heartCost ?? 1));
          drawOutlinedTag(hearts, pk.x, pk.y + 34, canAfford ? '#ef4444' : '#7f1d1d', 13);
        } else if (isCathedral) {
          drawOutlinedTag('BLESSING', pk.x, pk.y + 34, '#fef08a', 9);
        }
        ctx.restore();
      }
    }
  }

  private renderFloorDressings(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    ctx.save();
    const style = this.floorDef.decorStyle;

    if (room.kind === 'observatory') {
      const grad = ctx.createRadialGradient(STAGE_W / 2, STAGE_H / 2, 16, STAGE_W / 2, STAGE_H / 2, 175);
      grad.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
      grad.addColorStop(0.6, 'rgba(99, 102, 241, 0.14)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RIGHT - FLOOR_LEFT, FLOOR_BOTTOM - FLOOR_TOP);
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(STAGE_W / 2, STAGE_H / 2, 94, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(STAGE_W / 2, STAGE_H / 2, 132, 0, Math.PI * 2);
      ctx.stroke();
      for (let st = 0; st < 12; st++) {
        const a = (Math.PI * 2 * st) / 12 + performance.now() * 0.0004;
        ctx.fillStyle = st % 2 === 0 ? '#fef08a' : '#67e8f9';
        ctx.fillRect(STAGE_W / 2 + Math.cos(a) * 114 - 2, STAGE_H / 2 + Math.sin(a) * 114 - 2, 4, 4);
      }
    } else if (room.kind === 'treasure' || room.kind === 'secret') {
      ctx.fillStyle = 'rgba(202, 138, 4, 0.16)';
      ctx.fillRect(STAGE_W / 2 - 110, STAGE_H / 2 - 64, 220, 128);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(STAGE_W / 2 - 104, STAGE_H / 2 - 58, 208, 116);
    } else if (room.kind === 'shop') {
      ctx.fillStyle = 'rgba(22, 163, 74, 0.14)';
      ctx.fillRect(STAGE_W / 2 - 250, STAGE_H / 2 - 48, 500, 125);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(STAGE_W / 2 - 244, STAGE_H / 2 - 42, 488, 113);
    } else if (room.kind === 'cursed') {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.32)';
      ctx.lineWidth = 3;
      ctx.strokeRect(FLOOR_LEFT + 22, FLOOR_TOP + 22, FLOOR_RIGHT - FLOOR_LEFT - 44, FLOOR_BOTTOM - FLOOR_TOP - 44);
    } else if (style === 'mine') {
      ctx.strokeStyle = 'rgba(148, 130, 108, 0.3)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(FLOOR_LEFT, STAGE_H / 2 - 14);
      ctx.lineTo(FLOOR_RIGHT, STAGE_H / 2 - 14);
      ctx.moveTo(FLOOR_LEFT, STAGE_H / 2 + 14);
      ctx.lineTo(FLOOR_RIGHT, STAGE_H / 2 + 14);
      ctx.stroke();
    } else if (style === 'cathedral') {
      ctx.fillStyle = 'rgba(153, 27, 27, 0.25)';
      ctx.fillRect(STAGE_W / 2 - 38, FLOOR_TOP, 76, FLOOR_BOTTOM - FLOOR_TOP);
    } else if (style === 'academy' || style === 'necropolis') {
      ctx.strokeStyle = style === 'necropolis' ? 'rgba(34, 211, 238, 0.26)' : 'rgba(168, 85, 247, 0.24)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(STAGE_W / 2, STAGE_H / 2, 92, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderChasmPits(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    for (const pit of room.pits) {
      ctx.save();
      if (pit.bridged) {
        // Authentic Binding of Isaac Rock-Bridged Pit (walkable cobbled stone rubble bridge!)
        ctx.fillStyle = '#090b10';
        ctx.fillRect(pit.x, pit.y, pit.w, pit.h);
        ctx.fillStyle = '#57534e';
        ctx.fillRect(pit.x + 2, pit.y + 2, pit.w - 4, pit.h - 4);
        ctx.fillStyle = '#78716c';
        ctx.fillRect(pit.x + 5, pit.y + 5, pit.w - 10, pit.h - 10);
        // Rubble stone tile cracks
        ctx.strokeStyle = '#292524';
        ctx.lineWidth = 2;
        ctx.strokeRect(pit.x + 3, pit.y + 3, pit.w - 6, pit.h - 6);
        ctx.beginPath();
        ctx.moveTo(pit.x + pit.w * 0.45, pit.y + 4);
        ctx.lineTo(pit.x + pit.w * 0.52, pit.y + pit.h - 4);
        ctx.moveTo(pit.x + 4, pit.y + pit.h * 0.5);
        ctx.lineTo(pit.x + pit.w - 4, pit.y + pit.h * 0.46);
        ctx.stroke();
      } else {
        ctx.fillStyle = this.floorDef.pitEdgeColor;
        ctx.fillRect(pit.x, pit.y, pit.w, pit.h);
        ctx.fillStyle = this.floorDef.pitColor;
        ctx.fillRect(pit.x + 4, pit.y + 8, pit.w - 8, pit.h - 12);
        if (this.floorDef.poolTheme === 'lava') {
          const g = 0.35 + Math.sin(performance.now() * 0.006 + pit.x) * 0.15;
          ctx.fillStyle = `rgba(249, 115, 22, ${g})`;
          ctx.fillRect(pit.x + 10, pit.y + 14, pit.w - 20, pit.h - 24);
        } else if (this.floorDef.poolTheme === 'frost') {
          ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
          ctx.fillRect(pit.x + 8, pit.y + 12, pit.w - 16, pit.h - 20);
        }
        ctx.strokeStyle = '#090b10';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(pit.x, pit.y, pit.w, pit.h);
      }
      ctx.restore();
    }
  }

  private renderPools(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    const theme = this.floorDef.poolTheme;
    const fill =
      theme === 'lava' ? 'rgba(234, 88, 12, 0.42)'
      : theme === 'frost' ? 'rgba(34, 211, 238, 0.28)'
      : theme === 'acid' ? 'rgba(16, 185, 129, 0.34)'
      : theme === 'plague' ? 'rgba(132, 204, 22, 0.32)'
      : theme === 'sand' ? 'rgba(217, 165, 76, 0.35)'
      : 'rgba(56, 78, 92, 0.42)';
    const edge =
      theme === 'lava' ? '#facc15' : theme === 'frost' ? '#67e8f9' : theme === 'acid' ? '#34d399' : '#64748b';

    for (const pl of room.pools) {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(pl.x, pl.y, pl.rx, pl.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    for (const pud of this.tempPuddles) {
      ctx.save();
      const fade = Math.min(1, pud.life / 0.9);
      if (pud.web) {
        ctx.globalAlpha = 0.42 * fade;
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 4; a++) {
          const ang = (Math.PI * a) / 4;
          ctx.beginPath();
          ctx.moveTo(pud.x - Math.cos(ang) * pud.radius, pud.y - Math.sin(ang) * pud.radius);
          ctx.lineTo(pud.x + Math.cos(ang) * pud.radius, pud.y + Math.sin(ang) * pud.radius);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(pud.x, pud.y, pud.radius * 0.55, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pud.friendlyPoison) {
        // Subtle, clean organic Isaac floor creep (no bright distracting neon rings!)
        const rx = pud.radius * 0.92;
        const ry = pud.radius * 0.68;
        ctx.globalAlpha = 0.2 * fade;
        ctx.fillStyle = pud.color;
        ctx.beginPath();
        ctx.ellipse(pud.x, pud.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.16 * fade;
        ctx.beginPath();
        ctx.ellipse(pud.x - rx * 0.42, pud.y + ry * 0.28, rx * 0.42, ry * 0.36, 0.3, 0, Math.PI * 2);
        ctx.ellipse(pud.x + rx * 0.46, pud.y - ry * 0.24, rx * 0.34, ry * 0.32, -0.4, 0, Math.PI * 2);
        ctx.fill();
        // Tiny subtle surface specular dots
        ctx.globalAlpha = 0.28 * fade;
        ctx.fillStyle = '#d9f99d';
        ctx.fillRect(Math.round(pud.x - rx * 0.22), Math.round(pud.y - ry * 0.16), 3, 2);
        ctx.fillRect(Math.round(pud.x + rx * 0.18), Math.round(pud.y + ry * 0.12), 2, 2);
      } else {
        // Enemy hazard pool: compact organic multi-lobe scorch/acid puddle (no giant distracting geometric circle!)
        const rx = pud.radius * 0.88;
        const ry = pud.radius * 0.66;
        ctx.globalAlpha = 0.24 * fade;
        ctx.fillStyle = pud.color;
        ctx.beginPath();
        ctx.ellipse(pud.x, pud.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(pud.x - rx * 0.38, pud.y + ry * 0.25, rx * 0.45, ry * 0.38, 0.25, 0, Math.PI * 2);
        ctx.ellipse(pud.x + rx * 0.4, pud.y - ry * 0.2, rx * 0.38, ry * 0.35, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.34 * fade;
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(Math.round(pud.x - rx * 0.25), Math.round(pud.y - ry * 0.14), 3, 2);
        ctx.fillRect(Math.round(pud.x + rx * 0.2), Math.round(pud.y + ry * 0.12), 2, 2);
      }
      ctx.restore();
    }
  }

  private renderSpikes(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    // Authentic Isaac Sticky Spider Webs on floor layer
    if (room.webs && room.webs.length > 0) {
      for (const web of room.webs) {
        if (!web.intact) continue;
        ctx.save();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 4; a++) {
          const ang = (Math.PI * a) / 4;
          ctx.beginPath();
          ctx.moveTo(web.x - Math.cos(ang) * web.radius, web.y - Math.sin(ang) * web.radius);
          ctx.lineTo(web.x + Math.cos(ang) * web.radius, web.y + Math.sin(ang) * web.radius);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(web.x, web.y, web.radius * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(web.x, web.y, web.radius * 0.82, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Authentic Isaac Floor Pressure Buttons (step to retract spikes!)
    if (room.buttons && room.buttons.length > 0) {
      for (const btn of room.buttons) {
        ctx.save();
        ctx.fillStyle = '#090b10';
        ctx.fillRect(btn.x - 15, btn.y - 13, 30, 26);
        ctx.fillStyle = btn.pressed ? '#334155' : '#ca8a04';
        ctx.fillRect(btn.x - 13, btn.y - (btn.pressed ? 10 : 12), 26, btn.pressed ? 20 : 22);
        ctx.fillStyle = btn.pressed ? '#475569' : '#facc15';
        ctx.fillRect(btn.x - 9, btn.y - (btn.pressed ? 7 : 9), 18, 14);
        if (!btn.pressed) {
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(btn.x - 6, btn.y - 7, 12, 3);
        }
        ctx.restore();
      }
    }

    for (const sp of room.spikes) {
      const state = room.spikesDisabled ? 'safe' : sp.staticSpike ? 'active' : this.getSpikePhase(sp.phaseOffset);
      ctx.save();
      ctx.fillStyle = '#181c26';
      ctx.fillRect(sp.x, sp.y, sp.w, sp.h);
      ctx.strokeStyle = state === 'warn' ? '#f59e0b' : state === 'active' ? (sp.staticSpike ? '#94a3b8' : '#ef4444') : '#3b4459';
      ctx.lineWidth = 2;
      ctx.strokeRect(sp.x, sp.y, sp.w, sp.h);
      if (state === 'warn') {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
        ctx.fillRect(sp.x + 3, sp.y + 3, sp.w - 6, sp.h - 6);
      } else if (state === 'active') {
        ctx.fillStyle = sp.staticSpike
          ? 'rgba(148, 163, 184, 0.16)'
          : this.floorDef.poolTheme === 'lava'
          ? 'rgba(249, 115, 22, 0.55)'
          : 'rgba(220, 38, 38, 0.32)';
        ctx.fillRect(sp.x + 2, sp.y + 2, sp.w - 4, sp.h - 4);
      }
      for (const sx of [sp.x + 12, sp.x + sp.w - 12]) {
        for (const sy of [sp.y + 12, sp.y + sp.h - 12]) {
          if (state === 'active') {
            ctx.fillStyle = this.floorDef.poolTheme === 'lava' && !sp.staticSpike ? '#fef08a' : '#e2e8f0';
            ctx.beginPath();
            ctx.moveTo(sx, sy - 9);
            ctx.lineTo(sx - 6, sy + 6);
            ctx.lineTo(sx + 6, sy + 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#090b10';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          } else {
            ctx.fillStyle = state === 'warn' ? '#fbbf24' : '#475569';
            ctx.beginPath();
            ctx.arc(sx, sy, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }
  }

  private renderDoorsAndSecretWalls(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    const p = this.player;
    for (const d of room.doorList) {
      const cx = d.x + d.w / 2;
      const cy = d.y + d.h / 2;
      const target = this.rooms.get(this.keyOf(d.targetGx, d.targetGy));

      // Subtle hairline masonry fissure hiding an unrevealed Secret or Super Secret Room!
      if (d.isSecret) {
        const isSuper = target?.kind === 'super_secret';
        ctx.save();
        ctx.strokeStyle = isSuper ? 'rgba(192, 132, 252, 0.45)' : 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy - 10);
        ctx.lineTo(cx - 2, cy - 2);
        ctx.lineTo(cx + 12, cy - 12);
        ctx.moveTo(cx - 2, cy - 2);
        ctx.lineTo(cx + 5, cy + 12);
        ctx.moveTo(cx - 10, cy + 10);
        ctx.lineTo(cx - 2, cy - 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Determine the dominant visual door theme (special room door shows from BOTH outside and inside!)
      const isSpecialVisual = (k?: RoomKind) =>
        k !== undefined && k !== 'combat' && k !== 'start' && k !== 'miniboss';
      const doorKind: RoomKind = isSpecialVisual(target?.kind)
        ? target!.kind
        : isSpecialVisual(room.kind)
        ? room.kind
        : 'combat';

      // Determine whether this door is currently barred/locked
      const challengeHpLocked =
        target?.kind === 'challenge' &&
        !target.visited &&
        !(p.hp >= p.maxHp || p.hp + p.soulHp >= p.maxHp);
      const bossChalHpLocked =
        target?.kind === 'boss_challenge' && !target.visited && p.hp > 2;
      const isBoarded = Boolean(target?.kind === 'bedroom' && target.bedroomBoarded);
      const isArcadeLocked = Boolean(target?.kind === 'arcade' && target.arcadeLocked);
      const dicePip = target?.kind === 'dice' ? target.diceNumber ?? 4 : room.kind === 'dice' ? room.diceNumber ?? 4 : 4;

      const rot = d.dir === 'N' ? 0 : d.dir === 'S' ? Math.PI : d.dir === 'E' ? Math.PI / 2 : -Math.PI / 2;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      this.drawIsaacDoorArchway(ctx, {
        kind: doorKind,
        isOpen: room.cleared && !challengeHpLocked && !bossChalHpLocked && !isBoarded && !isArcadeLocked,
        inCombatLocked: !room.cleared,
        healthGateLocked: challengeHpLocked || bossChalHpLocked,
        isBoarded,
        isArcadeLocked,
        dicePip,
      });
      ctx.restore();
    }
  }

  /**
   * Authentic Binding of Isaac Architectural Doorway Renderer!
   * Drawn in canonical North-facing local space (width 76, height 58, room interior at y = +28)
   * and rotated cleanly onto N / S / E / W dungeon walls.
   */
  private drawIsaacDoorArchway(
    ctx: CanvasRenderingContext2D,
    opts: {
      kind: RoomKind;
      isOpen: boolean;
      inCombatLocked: boolean;
      healthGateLocked: boolean;
      isBoarded: boolean;
      isArcadeLocked: boolean;
      dicePip: number;
    }
  ): void {
    const { kind, isOpen, inCombatLocked, healthGateLocked, isBoarded, isArcadeLocked, dicePip } = opts;
    const t = performance.now() * 0.004;

    // 1. Secret / Super Secret Bombed Cavern Opening (irregular craggy hole blown through wall!)
    if (kind === 'secret' || kind === 'super_secret') {
      const isSuper = kind === 'super_secret';
      // Dark jagged stone blast silhouette
      ctx.fillStyle = '#090a0f';
      ctx.beginPath();
      ctx.moveTo(-34, 28);
      ctx.lineTo(-32, 6);
      ctx.lineTo(-26, -12);
      ctx.lineTo(-14, -22);
      ctx.lineTo(0, -26);
      ctx.lineTo(16, -22);
      ctx.lineTo(28, -10);
      ctx.lineTo(33, 8);
      ctx.lineTo(34, 28);
      ctx.closePath();
      ctx.fill();

      // Craggy inner stone rim
      ctx.strokeStyle = isSuper ? '#7c3aed' : '#78716c';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Deep cavern darkness + shimmer
      ctx.fillStyle = isSuper ? 'rgba(139, 92, 246, 0.24)' : 'rgba(250, 204, 21, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Scattered rubble chunks around threshold
      ctx.fillStyle = '#57534e';
      ctx.fillRect(-35, 22, 8, 5);
      ctx.fillRect(27, 21, 9, 6);
      ctx.fillRect(-26, 26, 5, 4);
      ctx.fillRect(19, 25, 6, 4);
      if (isSuper) {
        ctx.fillStyle = '#c084fc';
        ctx.fillRect(-22, -12, 3, 3);
        ctx.fillRect(18, -14, 3, 3);
      }
      return;
    }

    // 2. Choose Biome-Matched or Special Room Architectural Palette!
    const palettes: Record<
      string,
      { outer: string; main: string; hi: string; trim: string; glow: string; doorWood: string }
    > = {
      combat: {
        outer: '#090b10',
        main: this.floorDef.obstacleFill,
        hi: this.floorDef.obstacleTop,
        trim: '#94a3b8',
        glow: 'rgba(148, 163, 184, 0.14)',
        doorWood: '#4a3222',
      },
      treasure: {
        outer: '#1c1104',
        main: '#b45309',
        hi: '#facc15',
        trim: '#fef08a',
        glow: 'rgba(250, 204, 21, 0.36)',
        doorWood: '#92400e',
      },
      boss: {
        outer: '#160407',
        main: '#7f1d1d',
        hi: '#dc2626',
        trim: '#e2e8f0',
        glow: 'rgba(220, 38, 38, 0.42)',
        doorWood: '#450a0a',
      },
      shop: {
        outer: '#140c06',
        main: '#78350f',
        hi: '#d97706',
        trim: '#fde047',
        glow: 'rgba(34, 197, 94, 0.28)',
        doorWood: '#5c2d0e',
      },
      cursed: {
        outer: '#0d0410',
        main: '#4c1d3d',
        hi: '#9f1239',
        trim: '#f43f5e',
        glow: 'rgba(190, 18, 60, 0.42)',
        doorWood: '#2e1027',
      },
      sacrifice: {
        outer: '#0f0b0e',
        main: '#44403c',
        hi: '#78716c',
        trim: '#dc2626',
        glow: 'rgba(220, 38, 38, 0.3)',
        doorWood: '#292524',
      },
      challenge: {
        outer: '#090d14',
        main: '#334155',
        hi: '#64748b',
        trim: '#e2e8f0',
        glow: 'rgba(250, 204, 21, 0.22)',
        doorWood: '#1e293b',
      },
      boss_challenge: {
        outer: '#140507',
        main: '#450a0a',
        hi: '#991b1b',
        trim: '#f87171',
        glow: 'rgba(239, 68, 68, 0.35)',
        doorWood: '#2c0709',
      },
      arcade: {
        outer: '#1a0d05',
        main: '#9a3412',
        hi: '#f59e0b',
        trim: '#fef08a',
        glow: 'rgba(250, 204, 21, 0.32)',
        doorWood: '#7c2d12',
      },
      library: {
        outer: '#120804',
        main: '#5c240c',
        hi: '#b45309',
        trim: '#fbbf24',
        glow: 'rgba(251, 191, 36, 0.25)',
        doorWood: '#451a03',
      },
      vault: {
        outer: '#080b10',
        main: '#374151',
        hi: '#6b7280',
        trim: '#cbd5e1',
        glow: 'rgba(203, 213, 225, 0.26)',
        doorWood: '#1f2937',
      },
      bedroom: {
        outer: '#120a05',
        main: '#6b3e1e',
        hi: '#a16207',
        trim: '#fde68a',
        glow: 'rgba(253, 230, 138, 0.26)',
        doorWood: '#4d2b12',
      },
      dice: {
        outer: '#090b12',
        main: '#1e293b',
        hi: '#e2e8f0',
        trim: '#38bdf8',
        glow: 'rgba(56, 189, 248, 0.32)',
        doorWood: '#0f172a',
      },
      observatory: {
        outer: '#050817',
        main: '#1e1b4b',
        hi: '#3b82f6',
        trim: '#67e8f9',
        glow: 'rgba(34, 211, 238, 0.42)',
        doorWood: '#0f172a',
      },
      event: {
        outer: '#060d18',
        main: '#1d4ed8',
        hi: '#38bdf8',
        trim: '#bae6fd',
        glow: 'rgba(56, 189, 248, 0.32)',
        doorWood: '#1e3a8a',
      },
    };
    const pal = palettes[kind] ?? palettes.combat;

    // 3. Outer Stepped Stone Archway Silhouette (True Rounded-Top Isaac Dungeon Arch!)
    ctx.fillStyle = pal.outer;
    ctx.beginPath();
    ctx.moveTo(-38, 28);
    ctx.lineTo(-38, -2);
    ctx.arc(0, -2, 38, Math.PI, 0, false);
    ctx.lineTo(38, 28);
    ctx.closePath();
    ctx.fill();

    // Inner Arch Stonework Body
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.moveTo(-34, 28);
    ctx.lineTo(-34, -2);
    ctx.arc(0, -2, 34, Math.PI, 0, false);
    ctx.lineTo(34, 28);
    ctx.closePath();
    ctx.fill();

    // Top-Bevel Highlight Rim + Segmented Voussoir Masonry Cuts!
    ctx.strokeStyle = pal.hi;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -2, 32, Math.PI + 0.12, -0.12, false);
    ctx.stroke();

    // Stone arch masonry joints (voussoir lines)
    ctx.strokeStyle = pal.outer;
    ctx.lineWidth = 2;
    for (const ang of [Math.PI * 1.18, Math.PI * 1.36, Math.PI * 1.64, Math.PI * 1.82]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * 23, -2 + Math.sin(ang) * 23);
      ctx.lineTo(Math.cos(ang) * 35, -2 + Math.sin(ang) * 35);
      ctx.stroke();
    }
    // Side pillar plinth blocks & horizontal stone grooves
    ctx.fillStyle = pal.hi;
    ctx.fillRect(-35, 22, 12, 6);
    ctx.fillRect(23, 22, 12, 6);
    ctx.fillStyle = pal.outer;
    ctx.fillRect(-35, 10, 11, 2);
    ctx.fillRect(24, 10, 11, 2);

    // Special Arch Details: Boss Bone Horns / Vault Rivets / Planetarium Stars / Arcade Stripes!
    if (kind === 'boss') {
      // Curved ivory bone horns flanking Boss archway!
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-40, -18, 7, 16);
      ctx.fillRect(-43, -26, 6, 10);
      ctx.fillRect(33, -18, 7, 16);
      ctx.fillRect(37, -26, 6, 10);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-38, -8, 5, 5);
      ctx.fillRect(33, -8, 5, 5);
    } else if (kind === 'vault') {
      // Heavy steel rivets around Vault arch!
      ctx.fillStyle = '#e2e8f0';
      for (const [rx, ry] of [[-29, 4], [-29, 16], [27, 4], [27, 16], [-20, -22], [18, -22]]) {
        ctx.fillRect(rx, ry, 3, 3);
      }
    } else if (kind === 'observatory') {
      // Twinkling starlight inlaid in Planetarium arch!
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-29, 2, 2.5, 2.5);
      ctx.fillRect(27, 6, 2.5, 2.5);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(-23, -18, 2.5, 2.5);
      ctx.fillRect(21, -16, 2.5, 2.5);
    } else if (kind === 'arcade') {
      // Red & gold carnival awning stripes on top rim
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-28, -16, 8, 5);
      ctx.fillRect(-10, -26, 8, 5);
      ctx.fillRect(10, -26, 8, 5);
      ctx.fillRect(20, -16, 8, 5);
    }

    // 4. Inner Doorway Passage Opening (Arched Void!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-23, 28);
    ctx.lineTo(-23, 0);
    ctx.arc(0, 0, 23, Math.PI, 0, false);
    ctx.lineTo(23, 28);
    ctx.closePath();
    ctx.clip();

    if (isOpen) {
      // Deep black open passageway with atmospheric room glow!
      ctx.fillStyle = '#05070c';
      ctx.fillRect(-24, -24, 48, 54);
      const glowGrad = ctx.createRadialGradient(0, 22, 2, 0, 14, 28);
      glowGrad.addColorStop(0, pal.glow);
      glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(-24, -24, 48, 54);
      if (kind === 'boss' || kind === 'observatory' || kind === 'cursed') {
        ctx.fillStyle = pal.glow;
        ctx.globalAlpha = 0.45 + Math.sin(t * 2) * 0.25;
        ctx.fillRect(-24, -24, 48, 54);
        ctx.globalAlpha = 1;
      }
    } else {
      // CLOSED DOOR INTERIOR (Combat Timber Doors / Iron Portcullis / Arcade Coin Door / Boarded Planks)
      if (healthGateLocked) {
        // Challenge / Boss Challenge: Dark void behind gleaming Iron Portcullis Bars!
        ctx.fillStyle = '#07090f';
        ctx.fillRect(-24, -24, 48, 54);
        ctx.fillStyle = kind === 'boss_challenge' ? '#991b1b' : '#64748b';
        for (let bx = -16; bx <= 16; bx += 8) {
          ctx.fillRect(bx - 1.5, -24, 3, 52);
        }
        ctx.fillStyle = kind === 'boss_challenge' ? '#f87171' : '#cbd5e1';
        ctx.fillRect(-24, 4, 48, 4);
        ctx.fillRect(-24, 18, 48, 4);
      } else {
        // Banded Double Wooden / Iron Dungeon Doors slammed shut!
        ctx.fillStyle = pal.doorWood;
        ctx.fillRect(-24, -24, 48, 54);
        // Vertical plank seams & central split
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(-12, -24, 2, 54);
        ctx.fillRect(10, -24, 2, 54);
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(-1.5, -24, 3, 54);
        // Iron cross-bands & door rings
        ctx.fillStyle = '#334155';
        ctx.fillRect(-24, -2, 48, 4);
        ctx.fillRect(-24, 15, 48, 4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-9, 6, 4, 4);
        ctx.fillRect(5, 6, 4, 4);
        if (inCombatLocked) {
          // Subtle red iron lock sheen during active combat
          ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
          ctx.fillRect(-24, -24, 48, 54);
        }
      }

      // Arcade Locked Brass Coin-Slot Plate right on the door!
      if (isArcadeLocked) {
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(-11, -6, 22, 24);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-9, -4, 18, 20);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-7, -2, 14, 2);
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(-1.5, 1, 3, 11);
      }
    }

    // 5. Curse Room Razor Steel Spikes / Teeth lining the inner jambs & arch!
    if (kind === 'cursed') {
      const drawTooth = (tx: number, ty: number, dx: number, dy: number) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(tx - dy * 4.5, ty + dx * 4.5);
        ctx.lineTo(tx + dy * 4.5, ty - dx * 4.5);
        ctx.lineTo(tx + dx * 10, ty + dy * 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(tx + dx * 5 - dy * 2, ty + dy * 5 + dx * 2);
        ctx.lineTo(tx + dx * 5 + dy * 2, ty + dy * 5 - dx * 2);
        ctx.lineTo(tx + dx * 10, ty + dy * 10);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#090a0f';
        ctx.lineWidth = 1;
        ctx.stroke();
      };
      drawTooth(-23, 20, 1, 0);
      drawTooth(-23, 8, 1, 0);
      drawTooth(-21, -4, 0.9, 0.35);
      drawTooth(23, 20, -1, 0);
      drawTooth(23, 8, -1, 0);
      drawTooth(21, -4, -0.9, 0.35);
      drawTooth(-10, -21, 0.35, 0.9);
      drawTooth(0, -23, 0, 1);
      drawTooth(10, -21, -0.35, 0.9);
    }

    ctx.restore();

    // Inner arch outline crisp ink border
    ctx.strokeStyle = '#090a0f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-23, 28);
    ctx.lineTo(-23, 0);
    ctx.arc(0, 0, 23, Math.PI, 0, false);
    ctx.lineTo(23, 28);
    ctx.stroke();

    // 6. Bedroom Double-Boarded Diagonal Wooden Planks (until bombed open!)
    if (kind === 'bedroom') {
      if (isBoarded) {
        const drawPlank = (yOff: number, ang: number) => {
          ctx.save();
          ctx.translate(0, yOff);
          ctx.rotate(ang);
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(-31, -5, 62, 10);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(-29, -3.5, 58, 7);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-28, -3, 56, 2);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(-25, -1, 3, 3);
          ctx.fillRect(22, -1, 3, 3);
          ctx.restore();
        };
        drawPlank(4, -0.22);
        drawPlank(15, 0.24);
      } else {
        // Splintered plank stubs left on frame after bombing!
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-30, 1, 9, 5);
        ctx.fillRect(21, 14, 9, 5);
      }
    }

    // 7. Keystone Crest Mounted at Top of Archway (y = -27) — Authentic Isaac Room Identifiers!
    const ky = -27;
    if (kind === 'boss') {
      // Iconic Crimson Horned Boss Skull Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-13, ky - 11, 26, 20);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-11, ky - 9, 22, 12);
      ctx.fillRect(-8, ky + 3, 16, 5);
      // Glowing crimson eyes
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-8, ky - 4, 5, 5);
      ctx.fillRect(3, ky - 4, 5, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-6, ky - 2, 2.5, 2.5);
      ctx.fillRect(4.5, ky - 2, 2.5, 2.5);
      // Skull teeth
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-5, ky + 4, 2, 4);
      ctx.fillRect(-1, ky + 4, 2, 4);
      ctx.fillRect(3, ky + 4, 2, 4);
    } else if (kind === 'treasure') {
      // Embossed Golden Crown Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-12, ky - 8, 24, 15);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-10, ky - 6, 4, 10);
      ctx.fillRect(-2, ky - 8, 4, 12);
      ctx.fillRect(6, ky - 6, 4, 10);
      ctx.fillRect(-10, ky + 1, 20, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-1, ky + 1, 2, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-8, ky + 1, 2, 2);
      ctx.fillRect(6, ky + 1, 2, 2);
    } else if (kind === 'shop') {
      // Embossed Gold Coin Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.beginPath();
      ctx.arc(0, ky, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, ky, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a16207';
      ctx.fillRect(-1.5, ky - 5, 3, 10);
    } else if (kind === 'cursed') {
      // Dark Crimson Fanged Skull Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-10, ky - 8, 20, 15);
      ctx.fillStyle = '#be123c';
      ctx.fillRect(-8, ky - 6, 16, 11);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-5, ky - 3, 3, 3);
      ctx.fillRect(2, ky - 3, 3, 3);
    } else if (kind === 'sacrifice') {
      // Crimson Blood-Spike Cross Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-9, ky - 9, 18, 18);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-2.5, ky - 7, 5, 14);
      ctx.fillRect(-7, ky - 2.5, 14, 5);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(-1, ky - 6, 2, 12);
    } else if (kind === 'challenge' || kind === 'boss_challenge') {
      // Crossed Broadswords (+ Crimson Skull for Boss Challenge!)
      const isBossC = kind === 'boss_challenge';
      ctx.strokeStyle = '#090a0f';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-10, ky - 8);
      ctx.lineTo(10, ky + 8);
      ctx.moveTo(10, ky - 8);
      ctx.lineTo(-10, ky + 8);
      ctx.stroke();
      ctx.strokeStyle = isBossC ? '#ef4444' : '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      if (isBossC) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-4, ky - 5, 8, 7);
        ctx.fillStyle = '#090a0f';
        ctx.fillRect(-3, ky - 3, 2, 2);
        ctx.fillRect(1, ky - 3, 2, 2);
      }
    } else if (kind === 'arcade') {
      // Bright Gold Slot Coin / Star Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-11, ky - 7, 22, 14);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-9, ky - 5, 18, 10);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-7, ky - 3, 4, 6);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(-2, ky - 3, 4, 6);
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(3, ky - 3, 4, 6);
    } else if (kind === 'library') {
      // Open Illuminated Tome Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-12, ky - 7, 24, 14);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-10, ky - 5, 20, 10);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-8, ky - 4, 7, 8);
      ctx.fillRect(1, ky - 4, 7, 8);
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-1, ky - 5, 2, 10);
    } else if (kind === 'vault') {
      // Heavy Iron Vault Padlock / Chest Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-9, ky - 8, 18, 16);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-5, ky - 7, 10, 5);
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-3, ky - 5, 6, 3);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-7, ky - 2, 14, 9);
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-1.5, ky + 1, 3, 4);
    } else if (kind === 'bedroom') {
      // Cozy Bed & Pillow Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-11, ky - 6, 22, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-9, ky - 2, 18, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-8, ky - 4, 7, 4);
    } else if (kind === 'dice') {
      // Crisp 1-6 Pip Die Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.fillRect(-10, ky - 10, 20, 20);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-8, ky - 8, 16, 16);
      const miniPips: Record<number, [number, number][]> = {
        1: [[0, 0]],
        2: [[-4, -4], [4, 4]],
        3: [[-4, -4], [0, 0], [4, 4]],
        4: [[-4, -4], [4, -4], [-4, 4], [4, 4]],
        5: [[-4, -4], [4, -4], [0, 0], [-4, 4], [4, 4]],
        6: [[-4, -5], [4, -5], [-4, 0], [4, 0], [-4, 5], [4, 5]],
      };
      ctx.fillStyle = '#0284c7';
      for (const [mx, my] of miniPips[dicePip] ?? miniPips[4]) {
        ctx.fillRect(mx - 1.5, ky + my - 1.5, 3, 3);
      }
    } else if (kind === 'observatory') {
      // Ringed Celestial Planet (Saturn) Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.beginPath();
      ctx.arc(0, ky, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, ky, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, ky, 12, 3.8, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'event') {
      // Glowing Dalaran Arcane Diamond Keystone!
      ctx.fillStyle = '#090a0f';
      ctx.beginPath();
      ctx.moveTo(0, ky - 9);
      ctx.lineTo(9, ky);
      ctx.lineTo(0, ky + 9);
      ctx.lineTo(-9, ky);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(0, ky - 6.5);
      ctx.lineTo(6.5, ky);
      ctx.lineTo(0, ky + 6.5);
      ctx.lineTo(-6.5, ky);
      ctx.closePath();
      ctx.fill();
    }
  }
}
