import { biomeFromDecorStyle, sfx } from '../audio/sfx';
import { ARTIFACTS, ARTIFACT_MAP } from '../data/artifacts';
import { CHALLENGE_MAP } from '../data/challenges';
import { CONSUMABLES, WEAPON_ENCHANTS, WORLD_BUFFS } from '../data/consumables';
import { RAID_CURSE_MAP } from '../data/curses';
import { FACTION_MAP, getFactionForDungeon } from '../data/factions';
import { ALL_DUNGEON_FLOORS, ALT_DUNGEON_FLOORS, DUNGEON_FLOORS, RAID_LAIR_FLOORS } from '../data/floors';
import { getRelicById, NAMED_SYNERGIES, RELIC_ITEMS, TIER_SETS } from '../data/items';
import { getUnlockedStartingBrews, getUnlockedStartingEnchants, REAGENT_META } from '../data/professions';
import { RACE_MAP } from '../data/races';
import { getSpecsForClass } from '../data/specs';
import { rollTalentChoices, TALENTS } from '../data/talents';
import { ACTIVE_TRINKETS } from '../data/trinkets';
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
  FloorEventId,
  ItemEffects,
  ReagentBag,
  ReagentId,
  RelicItemDef,
  RunConfig,
  SavedRunSnapshot,
  SaygeFortuneChoice,
  TalentDef,
  TierSetId,
  WorldBuffDef,
} from '../types/game';
import {
  CONSUMABLE_QUALITATIVE,
  formatEffectsQualitative,
  formatRelicHoverText,
  TRINKET_QUALITATIVE,
  WORLD_BUFF_QUALITATIVE,
} from '../utils/qualitativeText';
import { gameRng, generateRandomSeed } from '../utils/rng';
import {
  buildDarkmoonPocketRoom,
  buildGurubashiBossRushRoom,
  createEnemyFromTemplate,
  generateProceduralFloor,
  generateTrainingGroundsFloor,
  GRID_SIZE,
  nextGenId,
  restockShopRoom,
  rollConsumable,
  rollRelic,
  rollTrinket,
  STAGE_H,
  STAGE_W,
  START_GX,
  START_GY,
  type Dir,
  type FloorRoom,
  type RoomEnemy,
  type RoomKind,
  type RoomPickup,
} from './floorGenerator';
import { getRarityColor, getRelicItemSprite } from './itemSprites';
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
  hitIds: Set<number>;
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

interface XpOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  age: number;
}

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
  level: number;
  xp: number;
  xpToNext: number;
  dingFlashTimer: number;
  unlockedCapstones: string[];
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
  consumable: ConsumableDef | null;
  weaponEnchant: EnchantDef | null;
  worldBuffs: { def: WorldBuffDef; hitsLeft: number }[];

  consecrationTimer: number;
  consecrationX: number;
  consecrationY: number;
  novaRingTimer: number;
  novaRingColor: string;
  orbitalAngle: number;
}

export interface HoveredItemInfo {
  id: number;
  name: string;
  rarity: string;
  color: string;
  affinityLabel: string;
  description: string;
  tierSet?: {
    name: string;
    bonusName: string;
    bonusDescription: string;
    ownedCount: number;
    needed: number;
    color: string;
    alreadyOwned: boolean;
  };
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
  level: number;
  xp: number;
  xpToNext: number;
  capstones: string[];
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
    visited: boolean;
    known: boolean;
    cleared: boolean;
    current: boolean;
    kind: RoomKind;
  }[];
  relicBanner: string | null;
  collectedRelics: { id: string; name: string; summary: string; rarity: string; color: string }[];
  collectedTalents: { id: string; name: string; description: string; color: string }[];
  activeTierSets: { name: string; bonusName: string; count: number; needed: number; color: string }[];
  activeSynergies: { name: string; desc: string; color: string }[];
  liveStats: {
    damage: number;
    fireRate: number;
    moveSpeed: number;
    critPct: number;
    range: number;
    skillCd: number;
  };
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
  private texts: FloatingText[] = [];
  private xpOrbs: XpOrb[] = [];

  private ownedRelics: RelicItemDef[] = [];
  private ownedRelicIds = new Set<string>();
  private ownedTalents: TalentDef[] = [];
  private pickedTalentIds = new Set<string>();
  private activatedTierSets = new Set<TierSetId>();
  private triggeredSynergies = new Set<string>();
  private pendingTalents: TalentDef[] = [];
  private pendingSpecs: ClassSpecDef[] = [];
  private runReagents: ReagentBag = { thoriumOre: 0, blackLotus: 0, arcaneDust: 0 };
  private saygeFortuneId: string | null = null;
  private darkmoonCards = 0;
  private darkmoonDeckForged = false;
  private runElapsedSec = 0;
  private runOldGodDeals = 0;
  private bossRushCompletedThisRun = false;
  private pendingSaygeChoices: SaygeFortuneChoice[] = [];

  private keys = new Set<string>();
  private mouseDown = false;
  private mouseInCanvas = false;
  private mouseX = STAGE_W / 2;
  private mouseY = STAGE_H / 2;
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
      // Boss Rush starts with Spec selection + 2 Starter Class Relics + 12g!
      this.player.gold += 12;
      for (let i = 0; i < 2; i++) {
        const rel = rollRelic(this.ownedRelicIds, heroClass.id, null, false);
        this.ownedRelics.push(rel);
        this.ownedRelicIds.add(rel.id);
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
      level: p.level,
      xp: p.xp,
      xpToNext: p.xpToNext,
      unlockedCapstones: [...p.unlockedCapstones],
      activeSpecId: p.activeSpec?.id ?? null,
      darkmoonCards: this.darkmoonCards,
      darkmoonDeckForged: this.darkmoonDeckForged,
      saygeFortuneId: this.saygeFortuneId,
      runElapsedSec: Math.round(this.runElapsedSec),
      bossRushCompletedThisRun: this.bossRushCompletedThisRun,
      trinketId: p.trinket?.id ?? null,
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
    // Re-apply level-up scaling
    for (let lv = 2; lv <= snap.level; lv++) {
      p.damage += 0.25;
      p.fireDelay = Math.max(0.11, p.fireDelay * 0.96);
      if (lv === 9) {
        p.damage *= 1.18;
        p.critChance = Math.min(0.82, p.critChance + 0.15);
      }
    }
    this.checkTierSets();

    p.maxHp = snap.maxHp;
    p.hp = Math.max(1, Math.min(snap.maxHp, snap.hp));
    p.soulHp = snap.soulHp;
    p.gold = snap.gold;
    p.bombs = snap.bombs;
    p.rerolls = snap.rerolls;
    p.materials = snap.materials;
    p.level = snap.level;
    p.xp = snap.xp;
    p.xpToNext = snap.xpToNext;
    p.unlockedCapstones = [...(snap.unlockedCapstones ?? [])];
    p.trinket = snap.trinketId ? ACTIVE_TRINKETS.find((t) => t.id === snap.trinketId) ?? null : null;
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
    if (!target || !target.visited || !target.cleared || (gx === this.currentGx && gy === this.currentGy)) return;

    this.enterRoom(gx, gy, STAGE_W / 2, STAGE_H / 2);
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
    if (eff.critChance) p.critChance = Math.max(0.05, p.critChance - eff.critChance);
    if (eff.maxHearts) {
      p.maxHp = Math.max(2, p.maxHp - eff.maxHearts * 2);
      p.hp = Math.min(p.hp, p.maxHp);
    }

    const hasExtraction = this.hasCraft('ench_arcane_extraction');
    const goldYield = hasExtraction ? 10 : 6;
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
      p.gold += 14;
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
    const starterTrinket = kitRank >= 1 ? rollTrinket() : null;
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
      gold: 3 + goldRank * 2,
      bombs: chal === 'chal_demo' ? 5 : 2 + bombRank + thoriumBomb + engBombs,
      rerolls: diceRank + (race === 'gnome' ? 1 : 0) + engDice,
      materials: 0,
      moveSpeed: Math.min(375, baseMove),
      damage: s.damage + (race === 'orc' ? 0.4 : 0) + whetRank * 0.18 + bsPower,
      fireDelay: Math.max(0.11, baseDelay),
      projectileSpeed: s.projectileSpeed,
      range: s.range,
      critChance:
        (id === 'kage' ? 0.18 : id === 'rogue' ? 0.12 : 0.05) +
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
      level: 1,
      xp: 0,
      xpToNext: 55,
      dingFlashTimer: 0,
      unlockedCapstones: [],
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
      trinketCharge: starterTrinket ? starterTrinket.roomCharges : 0,
      consumable: startBrew ?? starterConsumable,
      weaponEnchant: startEnchant,
      worldBuffs: [],

      consecrationTimer: 0,
      consecrationX: 0,
      consecrationY: 0,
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

  private loadFloor(index: number, useAlt = false, raidLair: 'none' | 'onyxia' | 'cthun' = 'none', skipSave = false): void {
    this.floorIndex = index;
    this.currentUseAlt = useAlt;
    this.activeRaidLair = raidLair;
    this.pendingRaidLair = 'none';
    const altFloor = useAlt ? ALT_DUNGEON_FLOORS[index + 1] : undefined;
    this.floorDef = raidLair !== 'none' ? RAID_LAIR_FLOORS[raidLair] : altFloor ?? DUNGEON_FLOORS[index];
    this.pendingAltPath = false;
    // Derive deterministic per-floor sub-seed from runSeed so resumed runs reproduce identical floors!
    gameRng.setSeed(`${this.runSeed}-L${this.loopCount}-F${index}-${useAlt ? 'A' : 'M'}-${raidLair}`);
    const gen = generateProceduralFloor(
      this.floorDef,
      this.ownedRelicIds,
      this.runConfig,
      this.player.activeSpec?.id,
      this.loopCount
    );
    this.rooms = gen.rooms;
    this.floorEvent = gen.floorEvent;
    this.currentGx = START_GX;
    this.currentGy = START_GY;
    this.player.x = STAGE_W / 2;
    this.player.y = STAGE_H / 2;
    this.player.consecrationTimer = 0;
    this.player.flaskActive = false;
    this.player.mongooseActive = false;
    this.player.noggenBuff = 'none';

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
    this.relicBanner = `${loopPrefix}FLOOR ${this.floorDef.roman} — ${this.floorDef.name.toUpperCase()}${evSuffix}`;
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
    this.xpOrbs = [];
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
        restockShopRoom(startRoom, this.ownedRelicIds, this.heroClass.id, spec.id, this.player.trinket?.id, this.runConfig.raceId);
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
    if (eff.damageMult) p.damage *= eff.damageMult;
    if (eff.fireDelayMult) p.fireDelay = Math.max(0.13, p.fireDelay * eff.fireDelayMult);
    if (eff.moveSpeedFlat) p.moveSpeed = Math.min(340, p.moveSpeed + eff.moveSpeedFlat);
    if (eff.rangeFlat) p.range += eff.rangeFlat;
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
        this.relicBanner = `TIER SET ACTIVATED: ${def.bonusName.toUpperCase()}!`;
        this.relicBannerTimer = 4.6;
        this.addText(this.player.x, this.player.y - 44, `SET BONUS: ${def.bonusName}!`, def.color);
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

  private grantRelic(relic: RelicItemDef): void {
    this.ownedRelics.push(relic);
    this.ownedRelicIds.add(relic.id);
    this.applyEffects(relic.effects);
    this.runStats.itemsCollected += 1;
    saveStore.recordStat('itemsCollected', 1);
    saveStore.recordRelicDiscovery(relic.id, relic.tierSetId);
    sfx.unlockFanfare();
    this.relicBanner = `${relic.name} — ${relic.synergyTag}`;
    this.relicBannerTimer = 4.0;
    this.spawnParticles(this.player.x, this.player.y, relic.color, 26, 165);
    this.checkTierSets();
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
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [1, 0],
      [-1, 0],
    ]) {
      const r = this.rooms.get(this.keyOf(gx + dx, gy + dy));
      if (r && r.kind !== 'secret') r.known = true;
    }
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
    this.mouseX = ((e.clientX - rect.left) / rect.width) * STAGE_W;
    this.mouseY = ((e.clientY - rect.top) / rect.height) * STAGE_H;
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

  private grantXp(amount: number): void {
    const p = this.player;
    if (p.level >= 10) return;
    const cenarionXp = this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('cenarion_circle') >= 2 ? 1.15 : 1;
    p.xp += Math.round(amount * (p.soulMagnet ? 1.35 : 1) * cenarionXp);
    let leveled = false;
    while (p.level < 10 && p.xp >= p.xpToNext) {
      p.xp -= p.xpToNext;
      p.level += 1;
      p.xpToNext = Math.round(55 + (p.level - 1) * 40);
      p.dingFlashTimer = 1.15;
      p.damage += 0.18;
      p.fireDelay = Math.max(0.11, p.fireDelay * 0.97);
      if (this.runConfig.challengeId !== 'chal_hardcore' && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + 1);
      }
      leveled = true;
      sfx.dingChime();
      this.spawnParticles(p.x, p.y, '#fef08a', 26, 185);
      this.addText(p.x, p.y - 42, `DING! LEVEL ${p.level}!`, '#fef08a');

      if (p.level === 3) {
        p.unlockedCapstones.push('Lv.3 Executioner (+35% DMG vs <30% HP)');
        this.relicBanner = 'DING! LV.3 CAPSTONE: EXECUTIONER (+35% DMG VS LOW HP)!';
        this.relicBannerTimer = 4.2;
      } else if (p.level === 6) {
        p.unlockedCapstones.push('Lv.6 Hot Streak (Every 6th shot fires Crit Volley)');
        this.relicBanner = 'DING! LV.6 CAPSTONE: HOT STREAK OVERLOAD!';
        this.relicBannerTimer = 4.2;
      } else if (p.level === 9) {
        p.unlockedCapstones.push("Lv.9 Titan's Ascension (+18% DMG, +15% Crit, +1 Shield)");
        p.damage *= 1.18;
        p.critChance = Math.min(0.82, p.critChance + 0.15);
        p.soulHp = Math.min(10, p.soulHp + 2);
        this.relicBanner = "DING! LV.9 CAPSTONE: TITAN'S ASCENSION!!";
        this.relicBannerTimer = 4.5;
      }
    }
    if (leveled) this.emitHud();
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
    const tr = p.trinket;
    if (!tr || p.trinketCharge < tr.roomCharges) {
      sfx.locked();
      return;
    }
    p.trinketCharge = 0;
    const room = this.currentRoom();

    if (tr.id === 'polymorph') {
      sfx.polymorph();
      let count = 0;
      for (const e of room.enemies) {
        if (!e.isBoss) {
          e.sheepTimer = 4.6;
          this.spawnParticles(e.x, e.y, '#f8fafc', 12, 110);
          count++;
        }
      }
      this.addText(p.x, p.y - 28, count > 0 ? 'POLYMORPH: SHEEP!' : 'POLYMORPH!', '#c084fc');
    } else if (tr.id === 'tidal_charm') {
      sfx.skill();
      for (const e of room.enemies) {
        e.stunTimer = e.isBoss ? 1.5 : 2.9;
        e.chillTimer = 3.5;
      }
      this.spawnParticles(p.x, p.y, '#38bdf8', 32, 220);
      this.addText(p.x, p.y - 28, 'TIDAL SURGE STUN!', '#38bdf8');
    } else if (tr.id === 'hearthstone') {
      sfx.secretReveal();
      if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1);
      this.enterRoom(START_GX, START_GY, STAGE_W / 2, STAGE_H / 2);
      this.addText(STAGE_W / 2, STAGE_H / 2 - 28, 'HEARTHSTONE WARP!', '#5eead4');
    } else if (tr.id === 'vanish_powder') {
      sfx.skill();
      p.vanishTimer = 3.0;
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 3.0);
      this.spawnParticles(p.x, p.y, '#facc15', 22, 150);
      this.addText(p.x, p.y - 28, 'VANISH STEALTH!', '#facc15');
    } else if (tr.id === 'giant_growth') {
      sfx.skill();
      p.giantTimer = 6.0;
      this.spawnParticles(p.x, p.y, '#4ade80', 22, 150);
      this.addText(p.x, p.y - 28, 'GIANT GROWTH!', '#4ade80');
    } else if (tr.id === 'goblin_mortar') {
      sfx.bombPlace();
      for (let i = 0; i < 4; i++) {
        const target = room.enemies[i % Math.max(1, room.enemies.length)];
        const tx = target ? target.x : FLOOR_LEFT + 120 + Math.random() * 500;
        const ty = target ? target.y : FLOOR_TOP + 80 + Math.random() * 200;
        const delayTimer = 0.55 + i * 0.14;
        this.zones.push({
          x: tx,
          y: ty,
          radius: 75,
          timer: delayTimer,
          maxTimer: delayTimer,
          kind: 'mortar',
          color: '#f97316',
          damagesEnemies: true,
        });
      }
      this.addText(p.x, p.y - 28, 'GOBLIN MORTAR!', '#f97316');
    } else if (tr.id === 'shrink_ray') {
      sfx.polymorph();
      for (const e of room.enemies) {
        if (!e.isBoss && !e.isDummy) {
          e.hp = Math.max(1, e.hp * 0.65);
          e.chillTimer = Math.max(e.chillTimer, 4.2);
          this.spawnParticles(e.x, e.y, '#a3e635', 10, 100);
        }
      }
      this.addText(p.x, p.y - 28, 'GNOMISH SHRINK RAY!', '#a3e635');
    } else if (tr.id === 'peasant_bell') {
      sfx.unlockFanfare();
      for (let k = 0; k < 3; k++) {
        const ang = (Math.PI * 2 * k) / 3;
        this.companions.push({
          kind: 'ally_npc',
          x: p.x + Math.cos(ang) * 32,
          y: p.y + Math.sin(ang) * 32,
          vx: 0,
          vy: 0,
          attackTimer: 0.2,
          life: 9.0,
          frenzyTimer: 0,
          label: 'Barov Peasant',
        });
      }
      this.addText(p.x, p.y - 28, 'BAROV PEASANTS SUMMONED!', '#fbbf24');
    } else if (tr.id === 'skull_doom') {
      sfx.dealPact();
      if (p.soulHp > 0) p.soulHp -= 1;
      else if (p.hp > 1) p.hp -= 1;
      p.skullDoomTimer = 4.5;
      this.spawnParticles(p.x, p.y, '#ef4444', 26, 180);
      this.addText(p.x, p.y - 28, 'IMPENDING DOOM SURGE!', '#ef4444');
    } else if (tr.id === 'six_demon_bag') {
      sfx.skill();
      const baseDmg = this.effectiveDamage();
      for (let k = 0; k < 12; k++) {
        const ang = (Math.PI * 2 * k) / 12;
        this.spawnPlayerProjectile(p.x, p.y, ang, baseDmg * 1.35, 380, k % 2 === 0, k % 3 === 0);
      }
      for (const e of room.enemies.slice(0, 3)) {
        this.damageEnemy(e, baseDmg * 2.1, 0, 0, false, true);
        this.arcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.25, color: '#e879f9' });
      }
      this.addText(p.x, p.y - 28, 'SIX DEMON BAG CHAOS!', '#e879f9');
    } else if (tr.id === 'arena_master') {
      sfx.skill();
      this.projectiles = this.projectiles.filter((pr) => pr.fromPlayer);
      p.soulHp = Math.min(10, p.soulHp + 3);
      this.spawnParticles(p.x, p.y, '#60a5fa', 30, 195);
      this.addText(p.x, p.y - 28, 'ARENA GRAND MASTER WARD!', '#60a5fa');
    } else if (tr.id === 'linken_boomerang') {
      sfx.shoot('cleave_wave');
      const baseAng = Math.atan2(p.facingY, p.facingX);
      const baseDmg = this.effectiveDamage() * 2.1;
      for (const sp of [-0.32, 0, 0.32]) {
        this.projectiles.push({
          x: p.x, y: p.y, vx: Math.cos(baseAng + sp) * 380, vy: Math.sin(baseAng + sp) * 380,
          originX: p.x, originY: p.y, radius: 13, damage: baseDmg, fromPlayer: true,
          style: 'boomerang_axe', color: '#fde047', traveled: 0, maxRange: 760, age: 0,
          boomerang: true, pierce: true, homing: false, bouncesLeft: 0, chainLightning: false,
          burn: false, chill: true, crit: true, spin: 0, hitIds: new Set(),
        });
      }
      this.addText(p.x, p.y - 28, "LINKEN'S BOOMERANG!", '#fde047');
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
    if (room.kind !== 'shop' || this.player.rerolls <= 0) return;
    this.player.rerolls -= 1;
    restockShopRoom(
      room,
      this.ownedRelicIds,
      this.heroClass.id,
      this.player.activeSpec?.id,
      this.player.trinket?.id,
      this.runConfig.raceId,
      this.runConfig.challengeId,
      this.runConfig.curses
    );
    sfx.click();
    this.addText(STAGE_W / 2, STAGE_H / 2 - 44, 'SHOP RESTOCKED!', '#c084fc');
    this.emitHud();
  }

  private tryRevealSecretWalls(blastX: number, blastY: number, blastRadius: number, room: FloorRoom): void {
    const wallPoints: { dir: Dir; x: number; y: number }[] = [
      { dir: 'N', x: STAGE_W / 2, y: FLOOR_TOP },
      { dir: 'S', x: STAGE_W / 2, y: FLOOR_BOTTOM },
      { dir: 'W', x: FLOOR_LEFT, y: STAGE_H / 2 },
      { dir: 'E', x: FLOOR_RIGHT, y: STAGE_H / 2 },
    ];
    for (const wp of wallPoints) {
      if (!room.secretWalls[wp.dir]) continue;
      if (Math.hypot(blastX - wp.x, blastY - wp.y) <= blastRadius + 46) {
        room.secretWalls[wp.dir] = false;
        room.doors[wp.dir] = true;
        const dx = wp.dir === 'E' ? 1 : wp.dir === 'W' ? -1 : 0;
        const dy = wp.dir === 'S' ? 1 : wp.dir === 'N' ? -1 : 0;
        const secret = this.rooms.get(this.keyOf(room.gx + dx, room.gy + dy));
        if (secret) secret.known = true;
        sfx.secretReveal();
        saveStore.recordStat('secretsFound', 1);
        this.relicBanner = 'SECRET ROOM DISCOVERED!';
        this.relicBannerTimer = 3.6;
        this.spawnParticles(wp.x, wp.y, '#facc15', 30, 180);
        this.emitHud();
      }
    }
  }

  private effectiveDamage(): number {
    const p = this.player;
    // Isaac-style soft diminishing curve above 5.2 raw power so Floor 1 stays identical
    // while Floors II-IX stay tactical & never turn into effortless 1-shot snowballs!
    let dmg =
      p.damage <= 5.2
        ? p.damage
        : p.damage <= 10.5
        ? 5.2 + (p.damage - 5.2) * 0.62
        : 8.486 + (p.damage - 10.5) * 0.42;
    if (this.heroClass.id === 'warrior') dmg *= 1 + (p.classMeter / 100) * 0.35;
    else if (this.heroClass.id === 'druid' && p.eclipsePhase === 'solar') dmg *= 1.25;
    if (this.runConfig.raceId === 'orc' && p.hp <= p.maxHp * 0.5) dmg *= 1.24;
    if (p.berserkLowHp) {
      const missingRatio = Math.max(0, 1 - p.hp / Math.max(1, p.maxHp));
      dmg *= 1 + missingRatio * 0.65;
    }
    if (p.coinPower) dmg *= 1 + Math.min(0.6, p.gold * 0.012);
    if (p.glassCannon) dmg *= 1.4;
    if (p.mightyRageTimer > 0) dmg *= 1.42;
    if (p.flaskActive) dmg *= this.hasCraft('alch_mixology') ? 1.24 : 1.18;
    if (this.hasWorldBuff('dragonslayer')) dmg *= 1.22;
    if (this.hasWorldBuff('songflower')) dmg *= 1.15;
    if (this.hasWorldBuff('zandalar')) dmg *= 1.18;
    if (p.giantTimer > 0) dmg *= 1.55;
    if (p.extraShots > 0) dmg *= 0.74;
    if (p.spreadShots > 0) dmg *= 0.72;
    if (this.runConfig.challengeId === 'chal_hardcore') dmg *= 2.0;
    else if (this.runConfig.challengeId === 'chal_menagerie') dmg *= 0.25;
    return dmg;
  }

  private effectiveCritChance(): number {
    const p = this.player;
    let crit = p.critChance;
    if (p.mightyRageTimer > 0) crit += 0.22;
    if (p.mongooseActive) crit += 0.18;
    if (p.noggenBuff === 'skeleton') crit += 0.25;
    if (this.hasWorldBuff('dragonslayer')) crit += 0.2;
    if (this.hasWorldBuff('zandalar')) crit += 0.15;
    return Math.min(0.85, crit);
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
    return Math.min(430, spd);
  }

  private effectiveFireDelay(): number {
    const p = this.player;
    let delay = p.fireDelay;
    if (this.heroClass.id === 'druid' && p.eclipsePhase === 'lunar') delay *= 0.82;
    else if (this.heroClass.id === 'warrior') delay *= 1 - (p.classMeter / 100) * 0.18;
    if (this.runConfig.raceId === 'troll') {
      const missingPct = Math.max(0, 1 - p.hp / Math.max(1, p.maxHp));
      delay *= 1 - missingPct * 0.24;
    }
    if (p.berserkLowHp) {
      const missingPct = Math.max(0, 1 - p.hp / Math.max(1, p.maxHp));
      delay *= 1 - missingPct * 0.25;
    }
    if (this.hasWorldBuff('songflower')) delay *= 0.86;
    if (this.hasWorldBuff('warchief')) delay *= 0.74;
    if (p.freeActionTimer > 0) delay *= 0.76;
    if (p.swiftnessTimer > 0) delay *= 0.75;
    if (p.skullDoomTimer > 0) delay *= 0.65;
    return Math.max(0.095, delay);
  }

  private effectiveCooldownMult(): number {
    let mult = this.player.cooldownMult;
    if (this.hasWorldBuff('warchief')) mult *= 0.8;
    return Math.max(0.38, mult);
  }

  private safeBlinkPlayer(dx: number, dy: number, distance: number, room: FloorRoom): void {
    const p = this.player;
    for (let frac = 1; frac >= 0.2; frac -= 0.15) {
      const tx = Math.max(FLOOR_LEFT + p.radius, Math.min(FLOOR_RIGHT - p.radius, p.x + dx * distance * frac));
      const ty = Math.max(FLOOR_TOP + p.radius, Math.min(FLOOR_BOTTOM - p.radius, p.y + dy * distance * frac));
      const blocked =
        room.solids.some((s) => this.circleHitsRect(tx, ty, p.radius, s)) ||
        room.pits.some((pit) => this.circleHitsRect(tx, ty, p.radius, pit));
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
    const moveLen = Math.hypot(p.vx, p.vy);
    const faceLen = Math.hypot(p.facingX, p.facingY) || 1;
    const dirX = moveLen > 15 ? p.vx / moveLen : p.facingX / faceLen;
    const dirY = moveLen > 15 ? p.vy / moveLen : p.facingY / faceLen;
    const aimAng = Math.atan2(p.facingY, p.facingX);

    // ==================== 30 SPEC-TRANSFORMED SIGNATURE SKILLS ====================
    if (specId === 'spec_warrior_prot') {
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 2.2);
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 195) {
          this.damageEnemy(e, baseDmg * 1.4, 0, 0, false, true);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.1 : 2.5);
        }
      }
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.2, baseDmg * 1.1, 260, true, false);
      }
      this.spawnParticles(p.x, p.y, '#60a5fa', 28, 190);
      this.addText(p.x, p.y - 26, 'SHOCKWAVE + SHIELD WALL!', '#60a5fa');
    } else if (specId === 'spec_warrior_fury') {
      p.swiftnessTimer = Math.max(p.swiftnessTimer, 2.2);
      for (let i = 0; i < 14; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 14, baseDmg * 1.15, 230, true, i % 2 === 0);
      }
      this.addText(p.x, p.y - 26, 'RECKLESSNESS FLURRY!!', '#ef4444');
    } else if (specId === 'spec_mage_fire') {
      for (let i = -4; i <= 4; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.13, baseDmg * 1.25, 290, true, Math.abs(i) <= 1);
      }
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 185) {
          this.damageEnemy(e, baseDmg * 1.4, 0, 0, false, true);
          e.burnTimer = Math.max(e.burnTimer, 4.5);
        }
      }
      this.spawnParticles(p.x, p.y, '#f97316', 32, 210);
      this.addText(p.x, p.y - 26, "DRAGON'S BREATH!!", '#f97316');
    } else if (specId === 'spec_mage_arcane') {
      this.safeBlinkPlayer(dirX, dirY, 130, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.4);
      for (let i = 0; i < 10; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 10, baseDmg * 1.05, 420, true, false);
      }
      this.spawnParticles(p.x, p.y, '#e879f9', 26, 175);
      this.addText(p.x, p.y - 26, 'ARCANE BARRAGE + BLINK!', '#e879f9');
    } else if (specId === 'spec_hunter_mm') {
      for (let i = -2; i <= 2; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.08, baseDmg * 1.55, p.range + 150, true, true);
      }
      this.addText(p.x, p.y - 26, 'AIMED TRUESHOT VOLLEY!', '#4ade80');
    } else if (specId === 'spec_hunter_survival') {
      for (let i = 0; i < 3; i++) {
        const ang = aimAng + (i - 1) * 0.4;
        const trapTimer = 0.48 + i * 0.12;
        this.zones.push({
          x: Math.max(FLOOR_LEFT + 40, Math.min(FLOOR_RIGHT - 40, p.x + Math.cos(ang) * 95)),
          y: Math.max(FLOOR_TOP + 40, Math.min(FLOOR_BOTTOM - 40, p.y + Math.sin(ang) * 95)),
          radius: 82,
          timer: trapTimer,
          maxTimer: trapTimer,
          kind: 'mortar',
          color: '#f59e0b',
          damagesEnemies: true,
        });
      }
      this.safeBlinkPlayer(-dirX, -dirY, 115, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.4);
      this.addText(p.x, p.y - 26, 'EXPLOSIVE TRAP + DISENGAGE!', '#f59e0b');
    } else if (specId === 'spec_rogue_subtlety') {
      const cp = Math.floor(p.classMeter);
      p.classMeter = 0;
      this.safeBlinkPlayer(dirX, dirY, 130, room);
      p.vanishTimer = Math.max(p.vanishTimer, 1.5);
      p.invulnTimer = Math.max(p.invulnTimer, 0.7);
      const count = 8 + cp * 2;
      for (let i = 0; i < count; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / count, baseDmg * (1.0 + cp * 0.2), 340, true, true);
      }
      this.addText(p.x, p.y - 26, 'SHADOW DANCE!!', '#facc15');
    } else if (specId === 'spec_rogue_combat') {
      const cp = Math.floor(p.classMeter);
      p.classMeter = 0;
      this.safeBlinkPlayer(dirX, dirY, 110, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.6);
      for (let ring = 0; ring < 2; ring++) {
        for (let i = 0; i < 8; i++) {
          this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 8 + ring * 0.2, baseDmg * (0.95 + cp * 0.16), 280, true, ring === 1);
        }
      }
      this.addText(p.x, p.y - 26, 'KILLING SPREE!!', '#fb923c');
    } else if (specId === 'spec_priest_shadow') {
      for (const e of room.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < 210) {
          const pushX = ((e.x - p.x) / (d || 1)) * 220;
          const pushY = ((e.y - p.y) / (d || 1)) * 220;
          this.damageEnemy(e, baseDmg * 1.55, pushX, pushY, false, true);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.9 : 2.2);
        }
      }
      for (let i = -1; i <= 1; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.14, baseDmg * 1.7, 450, true, true);
      }
      this.spawnParticles(p.x, p.y, '#a855f7', 30, 210);
      this.addText(p.x, p.y - 26, 'PSYCHIC SCREAM + MIND BLAST!', '#c084fc');
    } else if (specId === 'spec_priest_disc') {
      p.soulHp = Math.min(10, p.soulHp + 3);
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 2.0);
      for (let i = 0; i < 10; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 10, baseDmg * 1.15, 360, true, false);
      }
      this.spawnParticles(p.x, p.y, '#93c5fd', 28, 180);
      this.addText(p.x, p.y - 26, 'POWER WORD: BARRIER!', '#93c5fd');
    } else if (specId === 'spec_warlock_destruction') {
      const shards = Math.floor(p.classMeter);
      p.classMeter = 0;
      const drops = 4 + shards;
      for (let i = 0; i < drops; i++) {
        const target = room.enemies.length > 0 ? room.enemies[i % room.enemies.length] : null;
        const spreadX = i >= room.enemies.length ? (Math.random() - 0.5) * 110 : 0;
        const spreadY = i >= room.enemies.length ? (Math.random() - 0.5) * 90 : 0;
        const tx = Math.max(
          FLOOR_LEFT + 48,
          Math.min(FLOOR_RIGHT - 48, target ? target.x + spreadX : FLOOR_LEFT + 140 + Math.random() * 500)
        );
        const ty = Math.max(
          FLOOR_TOP + 48,
          Math.min(FLOOR_BOTTOM - 48, target ? target.y + spreadY : FLOOR_TOP + 80 + Math.random() * 200)
        );
        const rainTimer = 0.42 + i * 0.12;
        this.zones.push({
          x: tx,
          y: ty,
          radius: 82,
          timer: rainTimer,
          maxTimer: rainTimer,
          kind: 'mortar',
          color: '#4ade80',
          damagesEnemies: true,
        });
      }
      this.addText(p.x, p.y - 26, 'RAIN OF FEL FIRE!!', '#4ade80');
    } else if (specId === 'spec_warlock_demo') {
      p.soulHp = Math.min(10, p.soulHp + 2);
      for (const pet of this.companions) if (pet.kind === 'fel_imp') pet.frenzyTimer = 5.0;
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 210) this.damageEnemy(e, baseDmg * 1.8, 0, 0, false, true);
      }
      for (let i = 0; i < 10; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 10, baseDmg * 1.1, 340, true, false);
      }
      this.spawnParticles(p.x, p.y, '#ec4899', 30, 200);
      this.addText(p.x, p.y - 26, 'METAMORPHOSIS SURGE!', '#f472b6');
    } else if (specId === 'spec_paladin_ret') {
      p.classMeter = 0;
      for (let i = 0; i < 12; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 12, baseDmg * 1.35, 360, true, true);
      }
      this.spawnParticles(p.x, p.y, '#fde047', 30, 195);
      this.addText(p.x, p.y - 26, 'AVENGING WRATH!!', '#fde047');
    } else if (specId === 'spec_paladin_prot') {
      p.consecrationTimer = 4.2;
      p.consecrationX = p.x;
      p.consecrationY = p.y;
      p.divineShieldTimer = Math.max(p.divineShieldTimer, 2.1);
      for (let i = 0; i < 6; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + (Math.PI * 2 * i) / 6, baseDmg * 1.1, 380, false, false);
      }
      this.addText(p.x, p.y - 26, "AVENGER'S SHIELD!", '#60a5fa');
    } else if (specId === 'spec_paladin_holy') {
      p.hp = Math.min(p.maxHp, p.hp + 2);
      p.consecrationTimer = 4.0;
      p.consecrationX = p.x;
      p.consecrationY = p.y;
      for (let i = 0; i < 8; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 8, baseDmg * 1.25, 340, true, true);
      }
      this.addText(p.x, p.y - 26, 'HOLY SHOCK BEACON! +1♥', '#fef08a');
    } else if (specId === 'spec_shaman_elemental') {
      this.companions = this.companions.filter((c) => c.kind !== 'totem' || c.life < 0);
      this.companions.push({ kind: 'totem', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0.15, life: 6.5, frenzyTimer: 0 });
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 280) {
          this.damageEnemy(e, baseDmg * 1.45, 0, 0, false, true);
          this.arcs.push({ x1: p.x, y1: p.y, x2: e.x, y2: e.y, life: 0.24, color: '#38bdf8' });
        }
      }
      this.addText(p.x, p.y - 26, 'CHAIN STORM OVERLOAD!', '#38bdf8');
    } else if (specId === 'spec_shaman_resto') {
      this.companions = this.companions.filter((c) => c.kind !== 'totem' || c.life < 0);
      this.companions.push({ kind: 'totem', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0.18, life: 7.0, frenzyTimer: 0 });
      if (this.runConfig.challengeId !== 'chal_hardcore' && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1);
      else p.soulHp = Math.min(10, p.soulHp + 2);
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 200) e.chillTimer = 3.5;
      }
      this.addText(p.x, p.y - 26, 'HEALING TIDE TOTEM! +½♥', '#2dd4bf');
    } else if (specId === 'spec_druid_feral') {
      this.safeBlinkPlayer(dirX, dirY, 145, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.55);
      for (let i = 0; i < 10; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 10, baseDmg * 1.25, 250, true, true);
      }
      this.addText(p.x, p.y - 26, 'FERAL DASH-SHRED!', '#ea580c');
    } else if (specId === 'spec_druid_resto') {
      p.hp = Math.min(p.maxHp, p.hp + 2);
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 220) {
          this.damageEnemy(e, baseDmg * 1.15, 0, 0, false, true);
          e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.0 : 2.6);
        }
      }
      this.spawnParticles(p.x, p.y, '#4ade80', 30, 195);
      this.addText(p.x, p.y - 26, 'TRANQUILITY + ROOTS! +1♥', '#4ade80');
    } else if (specId === 'spec_kage_void') {
      const oldX = p.x;
      const oldY = p.y;
      this.companions = this.companions.filter((c) => c.kind !== 'kage_clone');
      this.companions.push({ kind: 'kage_clone', x: oldX, y: oldY, vx: 0, vy: 0, attackTimer: 0.2, life: 4.0, frenzyTimer: 0 });
      this.safeBlinkPlayer(dirX, dirY, 155, room);
      p.vanishTimer = Math.max(p.vanishTimer, 1.4);
      p.invulnTimer = Math.max(p.invulnTimer, 0.6);
      for (let i = 0; i < 8; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 8, baseDmg * 1.1, 380, true, false);
      }
      this.addText(p.x, p.y - 26, 'VOID RIFT STEP!', '#c084fc');
    } else if (specId === 'spec_kage_bloodmoon') {
      const oldX = p.x;
      const oldY = p.y;
      this.companions = this.companions.filter((c) => c.kind !== 'kage_clone');
      this.companions.push({ kind: 'kage_clone', x: oldX, y: oldY, vx: 0, vy: 0, attackTimer: 0.2, life: 4.0, frenzyTimer: 0 });
      this.safeBlinkPlayer(dirX, dirY, 125, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.45);
      for (let i = 0; i < 12; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / 12, baseDmg * 1.15, 340, true, i % 2 === 0);
      }
      this.addText(p.x, p.y - 26, 'CRIMSON LOTUS NOVA!!', '#f43f5e');
    } else if (id === 'warrior') {
      const empowered = p.classMeter >= 80 || specId === 'spec_warrior_arms';
      const rings = empowered ? 12 : 8;
      if (p.classMeter >= 80) {
        p.classMeter = 20;
        p.divineShieldTimer = Math.max(p.divineShieldTimer, 1.1);
      }
      for (let i = 0; i < rings; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / rings, baseDmg * (empowered ? 1.35 : 1.05), 210, true, specId === 'spec_warrior_arms' && i % 3 === 0);
      }
      this.addText(p.x, p.y - 26, specId === 'spec_warrior_arms' ? 'COLOSSUS BLADESTORM!!' : empowered ? 'BLADESTORM!!' : 'Whirlwind!', '#f4d684');
    } else if (id === 'mage') {
      const oldX = p.x;
      const oldY = p.y;
      for (const e of room.enemies) {
        if (Math.hypot(e.x - oldX, e.y - oldY) < 175) {
          this.damageEnemy(e, baseDmg * 1.4, 0, 0, false, true);
          e.chillTimer = 3.0;
          if (specId === 'spec_mage_frost') e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 0.8 : 1.8);
        }
      }
      this.spawnParticles(oldX, oldY, '#67e8f9', 26, 190);
      this.safeBlinkPlayer(dirX, dirY, 120, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.35);
      this.spawnParticles(p.x, p.y, '#3FC7EB', 18, 130);
      this.addText(p.x, p.y - 26, specId === 'spec_mage_frost' ? 'DEEP FREEZE NOVA!' : 'Frost Nova + Blink!', '#3FC7EB');
    } else if (id === 'hunter') {
      const span = specId === 'spec_hunter_bm' ? 3 : 2;
      for (let i = -span; i <= span; i++) {
        this.spawnPlayerProjectile(p.x, p.y, aimAng + i * 0.16, baseDmg * 1.05, p.range, p.pierce, false);
      }
      for (const pet of this.companions) if (pet.kind === 'wolf') pet.frenzyTimer = specId === 'spec_hunter_bm' ? 5.2 : 3.6;
      this.addText(p.x, p.y - 26, specId === 'spec_hunter_bm' ? 'BESTIAL WRATH!!' : 'Multi-Shot & Wolf Frenzy!', '#AAD372');
    } else if (id === 'rogue') {
      const cp = Math.floor(p.classMeter);
      p.classMeter = 0;
      const blades = 6 + cp * 2;
      const mult = 0.95 + cp * 0.22;
      this.safeBlinkPlayer(dirX, dirY, 105, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.5);
      for (let i = 0; i < blades; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / blades, baseDmg * mult, 300, true, cp >= 4);
      }
      this.addText(p.x, p.y - 26, specId === 'spec_rogue_assassination' ? 'ENVENOM FAN!' : cp > 0 ? `Shadow Fan (${cp} CP)!` : 'Shadowstep!', '#FFF468');
    } else if (id === 'priest') {
      if (this.runConfig.challengeId !== 'chal_hardcore' && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 1);
      else p.soulHp = Math.min(10, p.soulHp + 1);
      const novaRad = specId === 'spec_priest_holy' ? 210 : 175;
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < novaRad) this.damageEnemy(e, baseDmg * 1.4, 0, 0, false, true);
      }
      this.spawnParticles(p.x, p.y, '#fde047', 26, 175);
      this.addText(p.x, p.y - 26, specId === 'spec_priest_holy' ? 'RADIANT HOLY NOVA! +½♥' : 'Holy Nova! +½♥', '#fef08a');
    } else if (id === 'warlock') {
      const shards = Math.floor(p.classMeter);
      p.classMeter = 0;
      const dmgMult = 1.4 + shards * 0.45;
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < 195) {
          this.damageEnemy(e, baseDmg * dmgMult, 0, 0, false, true);
          e.burnTimer = Math.max(e.burnTimer, 3.0);
          if (specId === 'spec_warlock_affliction') e.chillTimer = 3.0;
        }
      }
      const extraBolts = 4 + shards * 2;
      for (let i = 0; i < extraBolts; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / extraBolts, baseDmg * (0.9 + shards * 0.2), 340, true, shards >= 2);
      }
      this.spawnParticles(p.x, p.y, '#4ade80', 30, 200);
      this.addText(p.x, p.y - 26, specId === 'spec_warlock_affliction' ? 'SEED OF CORRUPTION!' : shards > 0 ? `Chaos Nova (${shards} Shards)!` : 'Fel Nova!', '#4ade80');
    } else if (id === 'paladin') {
      p.consecrationTimer = 3.8;
      p.consecrationX = p.x;
      p.consecrationY = p.y;
      const shielded = p.classMeter >= 3;
      if (shielded) {
        p.classMeter = 0;
        p.divineShieldTimer = 2.0;
      }
      this.spawnParticles(p.x, p.y, '#facc15', 24, 150);
      this.addText(p.x, p.y - 26, shielded ? 'DIVINE SHIELD + CONSECRATION!' : 'Consecration!', '#fde047');
    } else if (id === 'shaman') {
      this.companions = this.companions.filter((c) => c.kind !== 'totem' || c.life < 0);
      this.companions.push({ kind: 'totem', x: p.x, y: p.y, vx: 0, vy: 0, attackTimer: 0.2, life: 6.0, frenzyTimer: 0 });
      const bolts = specId === 'spec_shaman_enhancement' ? 10 : 6;
      if (specId === 'spec_shaman_enhancement') p.swiftnessTimer = Math.max(p.swiftnessTimer, 2.2);
      for (let i = 0; i < bolts; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / bolts, baseDmg * 0.95, 300, false, false);
      }
      this.addText(p.x, p.y - 26, specId === 'spec_shaman_enhancement' ? 'WINDFURY SPIRIT SURGE!' : 'Storm Totem Deployed!', '#38bdf8');
    } else if (id === 'druid') {
      p.eclipsePhase = p.eclipsePhase === 'lunar' ? 'solar' : 'lunar';
      const bolts = specId === 'spec_druid_balance' ? 10 : 8;
      for (let i = 0; i < bolts; i++) {
        this.spawnPlayerProjectile(p.x, p.y, (Math.PI * 2 * i) / bolts, baseDmg * 1.15, 350, true, false);
      }
      this.addText(p.x, p.y - 26, specId === 'spec_druid_balance' ? 'CELESTIAL STARFALL!' : p.eclipsePhase === 'solar' ? 'SOLAR STARFALL!' : 'LUNAR STARFALL!', p.eclipsePhase === 'solar' ? '#fb923c' : '#93c5fd');
    } else if (id === 'kage') {
      const oldX = p.x;
      const oldY = p.y;
      this.companions = this.companions.filter((c) => c.kind !== 'kage_clone');
      this.companions.push({ kind: 'kage_clone', x: oldX, y: oldY, vx: 0, vy: 0, attackTimer: 0.25, life: 3.5, frenzyTimer: 0 });
      this.safeBlinkPlayer(dirX, dirY, 130, room);
      p.invulnTimer = Math.max(p.invulnTimer, 0.4);
      this.spawnParticles(oldX, oldY, '#e11d48', 22, 160);
      this.spawnParticles(p.x, p.y, '#fb7185', 18, 140);
      this.addText(p.x, p.y - 26, specId === 'spec_kage_ronin' ? 'SHADOW CLONE IAIDO!' : 'SHADOW CLONE!', '#fb7185');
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
    critMult = 1.75,
    opts?: { isSplitShard?: boolean; explosive?: boolean; excludeEnemyId?: number }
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

    this.projectiles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * p.projectileSpeed,
      vy: Math.sin(angle) * p.projectileSpeed,
      originX,
      originY,
      radius: baseRad * p.projectileScale * giantMult,
      damage: finalDmg,
      fromPlayer: true,
      style: projStyle,
      color,
      traveled: 0,
      maxRange,
      age: 0,
      pierce,
      homing: p.homing,
      bouncesLeft: p.bounce ? 1 : 0,
      chainLightning: p.chainLightning,
      burn: p.burn || Boolean(opts?.explosive) || (this.heroClass.id === 'druid' && p.eclipsePhase === 'solar'),
      chill: p.chill,
      crit: isCrit,
      spin: angle,
      isSplitShard: opts?.isSplitShard,
      explosive: opts?.explosive,
      hitIds: hitSet,
    });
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
    const critMult = parryBoost ? 2.25 : 1.75;
    const baseAngle = Math.atan2(ny, nx);
    const dmg = this.effectiveDamage();

    sfx.shoot(this.heroClass.primaryAttack.style);

    const spreadAngles = [0];
    for (let s = 1; s <= p.spreadShots; s++) spreadAngles.push(-0.18 * s, 0.18 * s);
    const parallelCount = 1 + p.extraShots;
    const perpX = -ny;
    const perpY = nx;

    const isVolatile = p.explosiveShots && p.shotCounter % 4 === 0;
    for (const sAng of spreadAngles) {
      for (let k = 0; k < parallelCount; k++) {
        const offset = (k - (parallelCount - 1) / 2) * 14;
        this.spawnPlayerProjectile(
          p.x + nx * 16 + perpX * offset,
          p.y + ny * 16 + perpY * offset,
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

    // Echo of the Elements: chance to fire an instant free secondary Echo Volley!
    if (p.doubleCastChance > 0 && Math.random() < p.doubleCastChance) {
      const echoSpread = (Math.random() - 0.5) * 0.14;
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
      if (Math.random() < 0.35) this.addText(p.x, p.y - 26, 'ECHO!', '#5eead4');
    }

    // Forged Artifact: Atiesh launches an extra homing Karazhan Arcane Raven every 4th shot!
    if (this.forgedArtifact?.id === 'atiesh' && p.shotCounter % 4 === 0) {
      this.spawnPlayerProjectile(p.x + nx * 18, p.y + ny * 18, baseAngle + (Math.random() - 0.5) * 0.4, dmg * 1.35, p.range + 120, false, true, 1.85);
      this.addText(p.x, p.y - 34, 'ATIESH RAVEN!', '#c084fc');
    }

    // Level 6 Spec Capstone: Hot Streak Overload (every 6th shot fires a flanking empowered Crit Volley!)
    if (p.level >= 6 && p.shotCounter % 6 === 0) {
      for (const flAng of [-0.15, 0.15]) {
        this.spawnPlayerProjectile(p.x + nx * 16, p.y + ny * 16, baseAngle + flAng, dmg * 1.1, p.range + 40, true, true, 1.85);
      }
      this.addText(p.x, p.y - 24, 'HOT STREAK!', '#facc15');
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
    // Invulnerable states: Phased Ghost, Burrowed Scarab, or Stone-Form Gargoyle!
    if (e.ghostPhaseTimer > 0 || e.burrowTimer > 0 || e.stoneTimer > 0) {
      if (e.stoneTimer > 0) {
        this.spawnParticles(e.x, e.y, '#94a3b8', 5, 90);
        this.addText(e.x, e.y - 24, 'STONE!', '#cbd5e1');
        sfx.locked();
      }
      return false;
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
      finalDmg *= 1.5;
      this.addText(e.x, e.y - 24, 'SHATTER!', '#67e8f9');
    }
    // Level 3 Capstone: Executioner's Precision (+35% DMG vs targets below 30% HP!)
    if (isFromPlayerShot && p.level >= 3 && e.hp / e.maxHp < 0.3) {
      finalDmg *= 1.35;
      if (!e.isBoss || Math.random() < 0.35) {
        this.addText(e.x, e.y - 30, 'EXECUTE!', '#f87171');
      }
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
    // C'Thun Post-Stomach Exposure: 2x Damage!
    if (e.isBoss && this.cthunVulnerableTimer > 0) {
      finalDmg *= 2.0;
    }
    // Argent Dawn Revered Perk: +8% Damage against all Dungeon Bosses!
    if (e.isBoss && this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('argent_dawn') >= 3) {
      finalDmg *= 1.08;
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
    fromPlayerBomb = false
  ): void {
    sfx.bombBlast();
    const hasIronGrenade = fromPlayerBomb && this.hasCraft('eng_iron_grenades');
    const hasTargetDummy = fromPlayerBomb && this.hasCraft('eng_target_dummy');
    const hasArcReactor = fromPlayerBomb && this.hasCraft('eng_arc_reactor');
    const thoriumMult =
      this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('thorium_brotherhood') >= 3 ? 1.25 : 1;
    const scaledDmg = Math.round(dmg * thoriumMult * (hasIronGrenade ? 1.15 : 1));
    this.spawnParticles(x, y, hasIronGrenade ? '#38bdf8' : '#f97316', 28, 220);
    this.spawnParticles(x, y, '#fef08a', 14, 150);
    this.addText(x, y - 24, hasArcReactor ? 'ARC-BLAST!!' : hasIronGrenade ? 'GRENADE STUN!!' : 'BOOM!!', hasIronGrenade ? '#38bdf8' : '#f97316');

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
          const bonus =
            (rId === 'blackLotus' && this.hasCraft('alch_herbalist_satchel') && gameRng.next() < 0.25) ||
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

    // Smash nearby props & chain kegs / frost crystals / fel braziers / Runic Tinted Rocks!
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
        this.damageEnemy(e, scaledDmg, 0, 0, false, true);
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

    if (canHurtPlayer && !hasArcReactor && Math.hypot(this.player.x - x, this.player.y - y) < radius * 0.65) {
      this.hurtPlayer(1);
    }
  }

  private triggerPropShatter(
    prop: {
      x: number;
      y: number;
      kind: 'crate' | 'keg' | 'frost_crystal' | 'fel_brazier' | 'tinted_rock' | 'scarlet_urn' | 'plague_crate' | 'magma_vent';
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
        const bonusRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, false);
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
        this.bankReagent('blackLotus', 1, prop.x, prop.y - 16);
      }
    } else if (prop.kind === 'scarlet_urn') {
      this.spawnParticles(prop.x, prop.y, '#facc15', 14, 120);
      const r = gameRng.next();
      if (r < 0.38) {
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'gold', value: 2, bobPhase: 0 });
      } else if (r < 0.52 && this.runConfig.challengeId !== 'chal_hardcore') {
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'heart', bobPhase: 0 });
      } else if (r < 0.6) {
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
      if (gameRng.next() < 0.24) {
        room.pickups.push({ id: nextGenId(), x: prop.x, y: prop.y, kind: 'gold', value: 1, bobPhase: 0 });
      } else if (gameRng.next() < 0.12) {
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
    if (roll < 0.62) {
      const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
      room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: rel, bobPhase: 0 });
    } else if (roll < 0.82) {
      const pot = rollConsumable(this.player.consumable?.id);
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 18, y: pk.y, kind: 'consumable', consumable: pot, bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 22, y: pk.y, kind: 'gold', value: 4, bobPhase: 1 }
      );
    } else {
      room.pickups.push(
        { id: nextGenId(), x: pk.x - 16, y: pk.y, kind: 'gold', value: 7, bobPhase: 0 },
        { id: nextGenId(), x: pk.x + 18, y: pk.y, kind: 'bomb', value: 2, bobPhase: 1 }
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

    // C'Thun Dark Glare Eye Beam sweep!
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
      const consDps = (6.5 + Math.pow(this.floorIndex + 1, 1.45) * 3.8);
      for (const e of room.enemies) {
        if (Math.hypot(e.x - p.consecrationX, e.y - p.consecrationY) < 96) {
          e.hp -= consDps * dt;
          e.hitFlash = 0.05;
        }
      }
    }

    // Floor pools & temp puddles (Dwarf Stoneform, Undead WotF & Free Action Potion immunities!)
    const slowImmune = this.runConfig.raceId === 'undead' || p.freeActionTimer > 0;
    const poolImmune =
      p.freeActionTimer > 0 ||
      (this.runConfig.raceId === 'dwarf' &&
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
        const cloudDps = 7 + Math.pow(this.floorIndex + 1, 1.45) * 4.5;
        for (const e of room.enemies) {
          if (!e.isDummy && Math.hypot(e.x - pud.x, e.y - pud.y) < pud.radius + e.radius) {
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

    if (!room.spikesDisabled) {
      for (const sp of room.spikes) {
        if (this.getSpikePhase(sp.phaseOffset) === 'active') {
          if (this.circleHitsRect(p.x, p.y, p.radius - 3, sp)) this.hurtPlayer(1);
          for (const e of room.enemies) {
            if (!e.flying && this.circleHitsRect(e.x, e.y, e.radius, sp)) {
              e.hp -= (24 + this.floorIndex * 4) * dt;
              e.hitFlash = 0.06;
            }
          }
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
    this.resolveEntityRects(p, room.solids);
    this.resolveEntityRects(p, room.pits);

    if (room.cleared && this.checkDoorTransition(room)) return;

    p.x = Math.max(FLOOR_LEFT + p.radius, Math.min(FLOOR_RIGHT - p.radius, p.x));
    p.y = Math.max(FLOOR_TOP + p.radius, Math.min(FLOOR_BOTTOM - p.radius, p.y));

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
      } else {
        this.completeRoom(room);
      }
    }

    // Boss Descent Portals now require pressing [F] (interact keybind) so you NEVER accidentally drop down!

    this.updateProjectiles(dt, room);
    this.updatePickups(dt, room);

    // Update & Magnetize Golden XP Orbs!
    for (let i = this.xpOrbs.length - 1; i >= 0; i--) {
      const orb = this.xpOrbs[i];
      orb.age += dt;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      orb.vx *= Math.pow(0.02, dt);
      orb.vy *= Math.pow(0.02, dt);
      const dx = p.x - orb.x;
      const dy = p.y - orb.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (orb.age > 0.14 && (dist < 220 || room.cleared)) {
        const pull = (room.cleared ? 360 : 250) + orb.age * 240;
        orb.x += (dx / dist) * pull * dt;
        orb.y += (dy / dist) * pull * dt;
      }
      if (dist < p.radius + 14) {
        this.grantXp(orb.value);
        this.xpOrbs.splice(i, 1);
      }
    }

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
    sfx.roomClear();
    this.runStats.roomsCleared += 1;
    saveStore.recordStat('roomsCleared', 1);

    // Recharge active trinket on room clear!
    if (p.trinket && p.trinketCharge < p.trinket.roomCharges) {
      p.trinketCharge += 1;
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

      const zandalarGold = this.runConfig.challengeId !== 'chal_ironman' && saveStore.getFactionRank('zandalar_tribe') >= 1 ? 2 : 0;
      const bossRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 105, y: STAGE_H / 2 + 86, kind: 'relic', relic: bossRelic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 105, y: STAGE_H / 2 + 86, kind: 'gold', value: 5 + Math.floor(this.floorIndex * 0.8) + zandalarGold, bobPhase: 1 }
      );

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

      // Unique Boss Trophy Chase Drop (100% on Hitless Kill, 35% normally)!
      const trophy = getRelicById(this.floorDef.boss.trophyRelicId);
      if (trophy && !this.ownedRelicIds.has(trophy.id) && (this.roomDamageTaken === 0 || gameRng.next() < 0.35)) {
        sfx.legendaryBeam();
        room.pickups.push({
          id: nextGenId(),
          x: STAGE_W / 2,
          y: STAGE_H / 2 + 104,
          kind: 'relic',
          relic: trophy,
          bobPhase: 0.7,
        });
        this.addText(STAGE_W / 2, STAGE_H / 2 + 64, `BOSS TROPHY: ${trophy.name.toUpperCase()}!`, trophy.color);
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
      // Isaac-style Devil Deal lock-in: once you take an Old God Blood Pact, future boss altars heavily favor Altars of N'Zoth!
      const altarChance = this.runOldGodDeals > 0 ? 0.72 : 0.44;
      if (this.floorIndex < 8 && (this.roomDamageTaken === 0 || gameRng.next() < altarChance)) {
        const isCathedral = this.runOldGodDeals === 0 && this.roomDamageTaken === 0 && gameRng.next() < 0.55;
        if (isCathedral) {
          const blessing = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'cathedral');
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
          const pact = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'old_god');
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
    } else if (room.kind === 'cursed') {
      const tierRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'tier_set');
      room.pickups.push(
        { id: nextGenId(), x: STAGE_W / 2 - 36, y: STAGE_H / 2, kind: 'relic', relic: tierRelic, bobPhase: 0 },
        { id: nextGenId(), x: STAGE_W / 2 + 44, y: STAGE_H / 2, kind: 'reroll', value: 1, bobPhase: 1.2 }
      );
      this.addText(STAGE_W / 2, STAGE_H / 2 - 44, 'CURSED BOUNTY CLAIMED!', '#c084fc');
    } else {
      const drop = this.findSafeFloorSpot(room, STAGE_W / 2, STAGE_H / 2);
      // Tight Isaac-style coin economy: 52% chance of a small coin pouch on normal clears (always on Ambush)!
      if (room.isAmbush || gameRng.next() < 0.52) {
        const goldBonus = room.isAmbush ? 4 + gameRng.int(0, 1) : 2 + gameRng.int(0, 1);
        room.pickups.push({ id: nextGenId(), x: drop.x - 16, y: drop.y, kind: 'gold', value: goldBonus, bobPhase: 0 });
      }

      const heartChance =
        this.floorEvent === 'naaru_blessing'
          ? 0.58
          : room.isAmbush
          ? 0.52
          : Math.max(0.14, 0.25 - this.floorIndex * 0.015);
      if (gameRng.next() < heartChance) {
        const dropSoul =
          this.runConfig.challengeId === 'chal_hardcore' ||
          this.floorEvent === 'naaru_blessing' ||
          room.isAmbush ||
          gameRng.next() < 0.25;
        room.pickups.push({
          id: nextGenId(),
          x: drop.x + 20,
          y: drop.y,
          kind: dropSoul ? 'soul_heart' : 'heart',
          bobPhase: 1.5,
        });
      } else if (gameRng.next() < (this.floorEvent === 'naaru_blessing' ? 0.1 : 0.04)) {
        room.pickups.push({
          id: nextGenId(),
          x: drop.x + 22,
          y: drop.y,
          kind: 'consumable',
          consumable: rollConsumable(p.consumable?.id),
          bobPhase: 1.5,
        });
      } else if (gameRng.next() < 0.24) {
        room.pickups.push({ id: nextGenId(), x: drop.x + 20, y: drop.y, kind: 'bomb', value: 1, bobPhase: 1.5 });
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
        room.pits.some((pit) => this.circleHitsRect(cx, cy, 22, pit));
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
        const scale = 1 + Math.pow(this.floorIndex, 1.45) * 0.55;
        const dmg =
          z.kind === 'player_bomb'
            ? Math.round(38 * scale * (isDemo ? 1.65 : 1))
            : Math.round(24 * scale);
        this.detonateExplosion(z.x, z.y, z.radius, dmg, room, z.kind === 'player_bomb' && !isDemo, z.kind === 'player_bomb');
      } else {
        sfx.enemyDie();
        this.spawnParticles(z.x, z.y, z.color, 18, 165);
        if (Math.hypot(p.x - z.x, p.y - z.y) < z.radius + p.radius * 0.6) {
          const zoneDmg =
            this.floorIndex >= 5 && (z.kind === 'meteor' || z.kind === 'void_zone' || z.kind === 'holy_pillar') ? 2 : 1;
          this.hurtPlayer(zoneDmg);
        }
        if (z.kind === 'void_zone') {
          this.tempPuddles.push({ x: z.x, y: z.y, radius: z.radius * 0.9, life: 4.5, maxLife: 4.5, color: z.color });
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
          c.attackTimer = c.frenzyTimer > 0 ? 0.45 : 0.78;
          const petScale = 1 + Math.pow(this.floorIndex, 1.35) * 0.45;
          const biteDmg = 1.8 * petScale * p.petDamageMult * (c.frenzyTimer > 0 ? 1.45 : 1);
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
          c.attackTimer = 0.95;
          const ang = Math.atan2(target.y - c.y, target.x - c.x);
          const petScale = 1 + Math.pow(this.floorIndex, 1.35) * 0.45;
          this.projectiles.push({
            x: c.x, y: c.y, vx: Math.cos(ang) * 410, vy: Math.sin(ang) * 410, originX: c.x, originY: c.y,
            radius: 5.2, damage: 1.7 * petScale * p.petDamageMult, fromPlayer: true, style: 'shadowbolt',
            color: '#4ade80', traveled: 0, maxRange: 420, age: 0, pierce: false, homing: false, bouncesLeft: 0,
            chainLightning: false, burn: false, chill: false, crit: false, spin: ang, hitIds: new Set(),
          });
        }
      } else if (c.kind === 'totem') {
        if (c.life < 0) {
          c.x += (p.x - c.x) * Math.min(1, dt * 3.5);
          c.y += (p.y + 34 - c.y) * Math.min(1, dt * 3.5);
        }
        if (target && c.attackTimer <= 0) {
          c.attackTimer = 0.75;
          const petScale = 1 + Math.pow(this.floorIndex, 1.35) * 0.45;
          const dmg = 2.4 * petScale * p.petDamageMult;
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
          c.attackTimer = c.kind === 'ally_npc' ? 0.58 : 0.42;
          const ang = Math.atan2(target.y - c.y, target.x - c.x);
          this.projectiles.push({
            x: c.x, y: c.y, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 520, originX: c.x, originY: c.y,
            radius: 5.8,
            damage: c.kind === 'ally_npc' ? (2.2 + this.floorIndex * 0.5) : p.damage * 0.58 * p.petDamageMult,
            fromPlayer: true,
            style: c.kind === 'ally_npc' ? 'hammer' : 'eclipse_blade',
            color: c.kind === 'ally_npc' ? '#fde047' : '#fb7185',
            traveled: 0, maxRange: 440, age: 0, pierce: true, homing: c.kind === 'kage_clone', bouncesLeft: 0,
            chainLightning: false, burn: false, chill: false, crit: false, spin: ang, hitIds: new Set(),
          });
        }
      }
    }
  }

  private updateEnemies(dt: number, room: FloorRoom): void {
    const p = this.player;
    const speedScale = 1 + this.floorIndex * 0.045;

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
      e.healTargetId = null;

      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.hp -= (2.8 + Math.pow(this.floorIndex, 1.4) * 2.2) * dt;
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
        const speedMult = (e.chillTimer > 0 ? 0.56 : 1) * speedScale;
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

        const eliteCadence = Math.max(0.65, 0.88 - this.floorIndex * 0.02) * (e.isElite ? 0.78 : 1);
        if (e.isBoss) {
          this.updateBossAI(e, room, dt, nx, ny, speedMult);
        } else {
          this.updateEnemyAbilityAI(e, room, dt, dist, nx, ny, speedMult, eliteCadence);
        }
      }

      e.x += e.vx * dt;
      e.y += e.vy * dt;

      const airborne =
        e.flying ||
        e.ghostPhaseTimer > 0 ||
        e.burrowTimer > 0 ||
        (e.behavior === 'leaper' && e.lungeTimer > 0);
      if (!airborne) {
        this.resolveEntityRects(e, room.solids);
        this.resolveEntityRects(e, room.pits);
      }
      e.x = Math.max(FLOOR_LEFT + e.radius, Math.min(FLOOR_RIGHT - e.radius, e.x));
      e.y = Math.max(FLOOR_TOP + e.radius, Math.min(FLOOR_BOTTOM - e.radius, e.y));

      if (
        e.sheepTimer <= 0 &&
        e.stunTimer <= 0 &&
        e.ghostPhaseTimer <= 0 &&
        e.burrowTimer <= 0 &&
        e.stoneTimer <= 0 &&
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
            e.lungeVx = (lx / ld) * Math.min(490, Math.max(320, ld / 0.3));
            e.lungeVy = (ly / ld) * Math.min(490, Math.max(320, ld / 0.3));
          }
        } else if (e.lungeTimer > 0) {
          e.lungeTimer -= dt;
          e.vx = e.lungeVx;
          e.vy = e.lungeVy;
          if (e.lungeTimer <= 0 && (e.isElite || this.floorIndex >= 2)) {
            const bolts = e.isElite ? 6 : 4;
            for (let k = 0; k < bolts; k++) {
              const ang = (Math.PI * 2 * k) / bolts + Math.PI / 4;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 235, Math.sin(ang) * 235, e.boltColor, 'enemy_bolt');
            }
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.abilityTimer <= 0 && dist < 340) {
            e.abilityTimer = 2.15 * cadence;
            e.telegraphTimer = 0.36;
            e.telegraphX = p.x + p.vx * 0.16;
            e.telegraphY = p.y + p.vy * 0.16;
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
          e.abilityTimer = 2.1 * cadence;
          const count = e.isElite || this.floorIndex >= 3 ? 2 : 1;
          for (let b = 0; b < count; b++) {
            this.zones.push({
              x: Math.max(FLOOR_LEFT + 35, Math.min(FLOOR_RIGHT - 35, p.x + p.vx * (0.28 + b * 0.28) + (b > 0 ? (Math.random() - 0.5) * 90 : 0))),
              y: Math.max(FLOOR_TOP + 35, Math.min(FLOOR_BOTTOM - 35, p.y + p.vy * (0.28 + b * 0.28) + (b > 0 ? (Math.random() - 0.5) * 90 : 0))),
              radius: 58,
              timer: 0.84,
              maxTimer: 0.84,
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
          e.abilityTimer = 1.95 * cadence;
          const base = Math.atan2(e.facingY, e.facingX);
          const spreads = e.isElite ? [-0.3, -0.15, 0, 0.15, 0.3] : [-0.24, 0, 0.24];
          for (const spread of spreads) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + spread) * 270, Math.sin(base + spread) * 270, e.boltColor, 'enemy_bolt');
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
          e.abilityTimer = 1.85 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of e.isElite ? [-0.2, 0, 0.2] : [-0.14, 0.14]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 265, Math.sin(base + sp) * 265, e.boltColor, 'enemy_bolt');
          }
        }
        break;
      }
      case 'summoner': {
        const pull = dist < 200 ? -0.75 : dist > 300 ? 0.55 : 0;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 3.2 * cadence;
          if (room.enemies.length < 10) {
            const spot = this.pickFarSafeSpot(room, p.x, p.y, 175, 12, false);
            const minion = createEnemyFromTemplate(
              { name: 'Minion', sprite: 'skeleton', behavior: 'minion', hp: 26 + this.floorIndex * 18, speed: 158 + this.floorIndex * 5, boltColor: e.boltColor },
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
            for (const sp of [-0.22, 0, 0.22]) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 265, Math.sin(base + sp) * 265, e.boltColor, 'enemy_bolt');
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
          e.abilityTimer = 1.95 * cadence;
          const base = Math.atan2(ny, nx);
          for (const spread of e.isElite ? [-0.28, 0, 0.28] : [-0.16, 0.16]) {
            this.projectiles.push({
              x: e.x, y: e.y, vx: Math.cos(base + spread) * 355, vy: Math.sin(base + spread) * 355,
              originX: e.x, originY: e.y, radius: 8, damage: 1, fromPlayer: false, style: 'boomerang_axe',
              color: e.boltColor, traveled: 0, maxRange: 740, age: 0, boomerang: true, pierce: false,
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
          e.secondaryTimer = 1.25;
          this.tempPuddles.push({ x: e.x, y: e.y, radius: 34, life: 4.8, maxLife: 4.8, color: e.boltColor });
        }
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 1.85 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.33, -0.11, 0.11, 0.33]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 265, Math.sin(base + sp) * 265, e.boltColor, 'enemy_bolt');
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
          e.vx = (fdx / fd) * e.speed * 1.55;
          e.vy = (fdy / fd) * e.speed * 1.55;
          if (e.ghostPhaseTimer <= dt + 0.02) {
            this.addText(e.x, e.y - 26, 'SONIC WAIL!', '#38bdf8');
            const bolts = e.isElite ? 12 : 9;
            for (let k = 0; k < bolts; k++) {
              const ang = (Math.PI * 2 * k) / bolts;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 235, Math.sin(ang) * 235, '#38bdf8', 'enemy_bolt');
            }
          }
        } else {
          const strafe = Math.sin(this.roomClock * 2.4 + e.id) * 0.75;
          e.vx += ((nx * 0.6 - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += ((ny * 0.6 + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 3.1 * cadence;
            e.ghostPhaseTimer = 1.25;
            this.spawnParticles(e.x, e.y, '#38bdf8', 10, 100);
          }
        }
        break;
      }
      case 'swoop_echo': {
        const sw = Math.sin(this.roomClock * 4.6 + e.id);
        e.vx += ((nx * 0.72 - ny * sw * 0.98) * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
        e.vy += ((ny * 0.72 + nx * sw * 0.98) * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 1.8 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.34, -0.11, 0.11, 0.34]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 275, Math.sin(base + sp) * 275, e.boltColor, 'enemy_bolt');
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
            this.spawnEnemyBolt(e.x, e.y, Math.cos(e.laserAngle) * 490, Math.sin(e.laserAngle) * 490, '#ef4444', 'boss_bolt');
            if (e.isElite || this.floorIndex >= 2) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(e.laserAngle + 0.14) * 440, Math.sin(e.laserAngle + 0.14) * 440, '#fb923c', 'enemy_bolt');
              this.spawnEnemyBolt(e.x, e.y, Math.cos(e.laserAngle - 0.14) * 440, Math.sin(e.laserAngle - 0.14) * 440, '#fb923c', 'enemy_bolt');
            }
          }
        } else {
          const pull = dist < 210 ? -0.75 : dist > 320 ? 0.65 : 0;
          e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 2.35 * cadence;
            e.laserWarnTimer = 0.68;
            e.laserAngle = Math.atan2(ny, nx);
          }
        }
        break;
      }
      case 'saw_whirlwind': {
        if (e.spinTimer > 0) {
          e.vx += (nx * e.speed * 1.65 * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * 1.65 * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.secondaryTimer <= 0) {
            e.secondaryTimer = 0.34;
            const ang = Math.atan2(ny, nx) + (Math.random() - 0.5) * 0.35;
            this.projectiles.push({
              x: e.x, y: e.y, vx: Math.cos(ang) * 305, vy: Math.sin(ang) * 305,
              originX: e.x, originY: e.y, radius: 9, damage: 1, fromPlayer: false, style: 'sawblade',
              color: '#e2e8f0', traveled: 0, maxRange: 700, age: 0, pierce: false, homing: false,
              bouncesLeft: 3, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
            });
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 2.9 * cadence;
            e.spinTimer = 1.8;
            e.secondaryTimer = 0.12;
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
            e.lungeVx = Math.cos(ang) * 405;
            e.lungeVy = Math.sin(ang) * 405;
          }
        } else {
          const strafe = Math.sin(this.roomClock * 3.8 + e.id) * 0.85;
          e.vx += ((nx * 0.75 - ny * strafe) * e.speed * speedMult - e.vx) * Math.min(1, dt * 6);
          e.vy += ((ny * 0.75 + nx * strafe) * e.speed * speedMult - e.vy) * Math.min(1, dt * 6);
          if (e.abilityTimer <= 0 && dist < 340) {
            e.abilityTimer = 2.2 * cadence;
            e.dashBurstLeft = 3;
            e.lungeTimer = 0.25;
            e.lungeVx = nx * 405;
            e.lungeVy = ny * 405;
            this.addText(e.x, e.y - 24, 'RUSH!', '#f87171');
          }
        }
        break;
      }
      case 'burrow_ambush': {
        if (e.burrowTimer > 0) {
          e.vx = nx * e.speed * 1.62;
          e.vy = ny * e.speed * 1.62;
          if (Math.random() < dt * 12) this.spawnParticles(e.x, e.y, '#d97706', 1, 50);
          if (e.burrowTimer <= dt + 0.02 || dist < 66) {
            e.burrowTimer = 0;
            this.addText(e.x, e.y - 26, 'BURST!', '#fbbf24');
            this.spawnParticles(e.x, e.y, '#fbbf24', 16, 150);
            const shards = e.isElite ? 10 : 8;
            for (let k = 0; k < shards; k++) {
              const ang = (Math.PI * 2 * k) / shards;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 265, Math.sin(ang) * 265, '#2dd4bf', 'enemy_bolt');
            }
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.abilityTimer <= 0) {
            e.abilityTimer = 3.0 * cadence;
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
          e.abilityTimer = 3.0 * cadence;
          const activeTotems = room.enemies.filter((a) => a.behavior === 'enemy_totem').length;
          if (activeTotems < 3 && room.enemies.length < 10) {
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
            for (const sp of [-0.2, 0, 0.2]) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 270, Math.sin(base + sp) * 270, '#4ade80', 'enemy_bolt');
            }
          }
        }
        break;
      }
      case 'enemy_totem': {
        e.vx = 0;
        e.vy = 0;
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 1.25;
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.15, 0.15]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 260, Math.sin(base + sp) * 260, '#4ade80', 'enemy_bolt');
          }
        }
        break;
      }
      case 'acid_spitter': {
        const pull = dist < 175 ? -0.65 : dist > 270 ? 0.65 : 0;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 1.95 * cadence;
          const base = Math.atan2(ny, nx);
          const spreads = e.isElite || this.floorIndex >= 4 ? [-0.22, 0.22] : [0];
          for (const sp of spreads) {
            this.projectiles.push({
              x: e.x, y: e.y, vx: Math.cos(base + sp) * 265, vy: Math.sin(base + sp) * 265, originX: e.x, originY: e.y,
              radius: 10, damage: 1, fromPlayer: false, style: 'venom_glob', color: '#a3e635',
              traveled: 0, maxRange: 400, age: 0, splitAfter: 0.6, pierce: false, homing: false,
              bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
            });
          }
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
            e.abilityTimer = 2.55 * cadence;
            e.laserWarnTimer = 0.72;
            e.laserAngle = Math.random() < 0.5 ? 0 : Math.PI / 4;
          }
        }
        break;
      }
      case 'meat_hook': {
        e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0 && dist < 380) {
          e.abilityTimer = 2.4 * cadence;
          this.addText(e.x, e.y - 28, 'MEAT HOOK!', '#fb923c');
          const base = Math.atan2(ny, nx);
          this.projectiles.push({
            x: e.x, y: e.y, vx: nx * 420, vy: ny * 420, originX: e.x, originY: e.y,
            radius: 9, damage: 1, fromPlayer: false, style: 'meat_hook_proj', color: '#cbd5e1',
            traveled: 0, maxRange: 360, age: 0, hookSourceId: e.id, pierce: false, homing: false,
            bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: base, hitIds: new Set(),
          });
          for (const sp of [-0.25, 0.25]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 255, Math.sin(base + sp) * 255, '#86efac', 'enemy_bolt');
          }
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
            for (let k = 0; k < 12; k++) {
              const ang = (Math.PI * 2 * k) / 12;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 265, Math.sin(ang) * 265, '#fb923c', 'enemy_bolt');
            }
          }
        } else {
          const sw = Math.sin(this.roomClock * 3.0 + e.id) * 0.8;
          e.vx += ((nx * 0.7 - ny * sw) * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
          e.vy += ((ny * 0.7 + nx * sw) * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
          if (e.secondaryTimer <= 0) {
            e.secondaryTimer = 1.65 * cadence;
            const base = Math.atan2(ny, nx);
            for (const sp of [-0.18, 0, 0.18]) {
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 280, Math.sin(base + sp) * 280, '#fb923c', 'enemy_bolt');
            }
          }
          if (e.abilityTimer <= 0 && e.hp < e.maxHp * 0.85) {
            e.abilityTimer = 4.4 * cadence;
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
            const count = e.isElite ? 11 : 9;
            for (let k = 0; k < count; k++) {
              const sp = (k / (count - 1) - 0.5) * 1.05;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 290, Math.sin(base + sp) * 290, '#f97316', 'enemy_bolt');
            }
          }
        } else {
          e.vx += (nx * e.speed * speedMult - e.vx) * Math.min(1, dt * 5.5);
          e.vy += (ny * e.speed * speedMult - e.vy) * Math.min(1, dt * 5.5);
          if (e.abilityTimer <= 0 && dist < 310) {
            e.abilityTimer = 2.2 * cadence;
            e.telegraphTimer = 0.4;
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
          e.abilityTimer = 2.0 * cadence;
          this.projectiles.push({
            x: e.x, y: e.y, vx: nx * 310, vy: ny * 310, originX: e.x, originY: e.y,
            radius: 9, damage: 1, fromPlayer: false, style: 'web_glob', color: '#e2e8f0',
            traveled: 0, maxRange: 340, age: 0, dropsWeb: true, pierce: false, homing: false,
            bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
          });
        }
        if (e.secondaryTimer <= 0) {
          e.secondaryTimer = 1.55 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.2, 0, 0.2]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 300, Math.sin(base + sp) * 300, '#818cf8', 'enemy_bolt');
          }
        }
        break;
      }
      case 'lich_fissure': {
        const pull = dist < 190 ? -0.75 : 0.3;
        e.vx += (nx * pull * e.speed * speedMult - e.vx) * Math.min(1, dt * 4.5);
        e.vy += (ny * pull * e.speed * speedMult - e.vy) * Math.min(1, dt * 4.5);
        if (e.abilityTimer <= 0) {
          e.abilityTimer = 2.4 * cadence;
          this.spawnParticles(e.x, e.y, '#22d3ee', 12, 120);
          const safe = this.pickFarSafeSpot(room, p.x, p.y, 190, e.radius, true);
          e.x = safe.x;
          e.y = safe.y;
          for (let k = 0; k < 8; k++) {
            const ang = (Math.PI * 2 * k) / 8;
            this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 270, Math.sin(ang) * 270, '#22d3ee', 'enemy_bolt');
          }
          for (let m = 0; m < 2; m++) {
            this.zones.push({
              x: Math.max(FLOOR_LEFT + 40, Math.min(FLOOR_RIGHT - 40, p.x + m * p.vx * 0.32)),
              y: Math.max(FLOOR_TOP + 40, Math.min(FLOOR_BOTTOM - 40, p.y + m * p.vy * 0.32)),
              radius: 60,
              timer: 0.85,
              maxTimer: 0.85,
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
          e.abilityTimer = 1.9 * cadence;
          this.tempPuddles.push({ x: e.x, y: e.y, radius: 40, life: 5.2, maxLife: 5.2, color: '#4ade80' });
          for (let k = 0; k < 4; k++) {
            const ang = (Math.PI / 2) * k + Math.PI / 4;
            this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 240, Math.sin(ang) * 240, '#4ade80', 'enemy_bolt');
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
            e.abilityTimer = 2.2 * cadence;
            for (let k = 0; k < 8; k++) {
              const ang = (Math.PI * 2 * k) / 8;
              this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 255, Math.sin(ang) * 255, '#38bdf8', 'enemy_bolt');
            }
            e.lungeTimer = 0.36;
            e.lungeVx = nx * 385;
            e.lungeVy = ny * 385;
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
          e.abilityTimer = 1.9 * cadence;
          const count = e.isElite ? 3 : 2;
          for (let m = 0; m < count; m++) {
            this.zones.push({
              x: Math.max(FLOOR_LEFT + 35, Math.min(FLOOR_RIGHT - 35, p.x + p.vx * (0.2 + m * 0.22) + (m > 0 ? (Math.random() - 0.5) * 90 : 0))),
              y: Math.max(FLOOR_TOP + 35, Math.min(FLOOR_BOTTOM - 35, p.y + p.vy * (0.2 + m * 0.22) + (m > 0 ? (Math.random() - 0.5) * 90 : 0))),
              radius: 60,
              timer: 0.84,
              maxTimer: 0.84,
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
          e.abilityTimer = 1.75 * cadence;
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.22, 0, 0.22]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 275, Math.sin(base + sp) * 275, e.boltColor, 'enemy_bolt');
          }
        }
        break;
      }
    }
  }

  private updateBossAI(e: RoomEnemy, room: FloorRoom, dt: number, nx: number, ny: number, speedMult: number): void {
    const p = this.player;
    const pattern = e.bossPatternOverride ?? this.floorDef.boss.pattern;
    const tyrMult = this.runConfig.affixes.includes('tyrannical') ? 0.8 : 1;
    const phaseSpd = e.bossPhase >= 3 ? 1.2 : e.bossPhase === 2 ? 1.1 : 1;
    const phaseCd = (e.bossPhase >= 3 ? 0.76 : e.bossPhase === 2 ? 0.89 : 1) * tyrMult;
    const addHpBase = Math.round(24 + Math.pow(this.floorIndex + 1, 1.5) * 20);
    e.abilityTimer -= dt;
    e.secondaryTimer -= dt;

    if (e.lungeTimer > 0) {
      e.lungeTimer -= dt;
      e.vx = e.lungeVx * speedMult * phaseSpd;
      e.vy = e.lungeVy * speedMult * phaseSpd;
    } else {
      e.vx += (nx * e.speed * speedMult * phaseSpd - e.vx) * Math.min(1, dt * 4.5);
      e.vy += (ny * e.speed * speedMult * phaseSpd - e.vy) * Math.min(1, dt * 4.5);
    }

    const hpPct = e.hp / e.maxHp;

    if (pattern === 'onyxia_breath') {
      if (e.bossPhase === 1 && hpPct < 0.66) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — TAKE A DEEP BREATH!!', '#f97316');
        for (let k = 0; k < 3; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 16, true);
          room.enemies.push(
            createEnemyFromTemplate(
              { name: 'Onyxian Whelp', sprite: 'st_whelp', behavior: 'flame_breath', hp: 210, speed: 168, boltColor: '#f97316', flying: true },
              spot.x,
              spot.y,
              false
            )
          );
        }
      } else if (e.bossPhase === 2 && hpPct < 0.33) {
        e.bossPhase = 3;
        this.triggerBossPhaseBanner('PHASE 3 — WRATH OF THE BLACK FLIGHT!!', '#ef4444');
        this.spawnParticles(e.x, e.y, '#f97316', 50, 280);
        for (let k = 0; k < 3; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 16, true);
          room.enemies.push(
            createEnemyFromTemplate(
              { name: 'Onyxian Whelp', sprite: 'st_whelp', behavior: 'flame_breath', hp: 240, speed: 175, boltColor: '#ef4444', flying: true },
              spot.x,
              spot.y,
              k === 0
            )
          );
        }
      }
    } else if (pattern === 'cthun_eye') {
      if (!this.stomachDone && !this.stomachActive && hpPct < 0.55) {
        this.stomachDone = true;
        this.stomachActive = true;
        e.bossPhase = 2;
        this.cthunBeam.active = false;
        this.savedCthunBoss = e;
        room.enemies = room.enemies.filter((x) => x.id !== e.id);
        this.tempPuddles.push({ x: STAGE_W / 2, y: STAGE_H / 2, radius: 82, life: 45, maxLife: 45, color: 'rgba(74, 222, 128, 0.36)' });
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
      if (e.bossPhase === 1 && hpPct < 0.62) {
        e.bossPhase = 2;
        this.triggerBossPhaseBanner('PHASE 2 — YOUR HEART WILL EXPLODE!!', '#c084fc');
        for (let k = 0; k < 3; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 16, true);
          room.enemies.push(
            createEnemyFromTemplate(
              { name: 'Eye Tentacle', sprite: 'sc_skull', behavior: 'orbital_laser', hp: 260, speed: 108, boltColor: '#4ade80', flying: true },
              spot.x,
              spot.y,
              false
            )
          );
        }
      } else if (e.bossPhase === 2 && hpPct < 0.3) {
        e.bossPhase = 3;
        this.triggerBossPhaseBanner('PHASE 3 — YOU WILL DIE!!', '#ef4444');
        this.spawnParticles(e.x, e.y, '#c084fc', 50, 280);
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 16, true);
          room.enemies.push(
            createEnemyFromTemplate(
              { name: 'Giant Eye Tentacle', sprite: 'sc_skull', behavior: 'orbital_laser', hp: 310, speed: 112, boltColor: '#c084fc', flying: true },
              spot.x,
              spot.y,
              true
            )
          );
        }
      }
    } else if (pattern === 'ragnaros_inferno' || pattern === 'kelthuzad_lich') {
      if (e.bossPhase === 1 && hpPct < 0.65) {
        e.bossPhase = 2;
        if (pattern === 'ragnaros_inferno') {
          room.pools.push(
            { x: STAGE_W / 2 - 140, y: STAGE_H / 2 - 75, rx: 56, ry: 38, damagesPlayer: true },
            { x: STAGE_W / 2 + 140, y: STAGE_H / 2 + 75, rx: 56, ry: 38, damagesPlayer: true }
          );
        } else {
          this.kelIceZones.push(
            { x: 245, y: 185, r: 84 },
            { x: 715, y: 355, r: 84 }
          );
        }
        const callout = pattern === 'kelthuzad_lich' ? 'GLACIAL ICE & GUARDIANS, RISE!!' : 'MAGMA FISSURES & SONS OF FLAME!!';
        this.triggerBossPhaseBanner(`PHASE 2 — ${callout}`, e.boltColor);
        this.addText(e.x, e.y - 54, callout, e.boltColor);
        for (let k = 0; k < 4; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 15, false);
          room.enemies.push(
            createEnemyFromTemplate(
              pattern === 'kelthuzad_lich'
                ? { name: 'Guardian of Icecrown', sprite: 'str_dk', behavior: 'death_knight', hp: 240, speed: 158, boltColor: '#22d3ee' }
                : { name: 'Son of Flame', sprite: 'imp', behavior: 'flame_breath', hp: 165, speed: 170, boltColor: '#f97316' },
              spot.x,
              spot.y,
              k === 0
            )
          );
        }
      } else if (e.bossPhase === 2 && hpPct < 0.32) {
        e.bossPhase = 3;
        if (pattern === 'ragnaros_inferno') {
          room.pools.push(
            { x: STAGE_W / 2 + 140, y: STAGE_H / 2 - 75, rx: 52, ry: 36, damagesPlayer: true },
            { x: STAGE_W / 2 - 140, y: STAGE_H / 2 + 75, rx: 52, ry: 36, damagesPlayer: true }
          );
        } else {
          this.kelIceZones.push(
            { x: 715, y: 185, r: 84 },
            { x: 245, y: 355, r: 84 }
          );
        }
        const callout = pattern === 'kelthuzad_lich' ? 'MINIONS OF THE COLD DARK!!' : 'BY FIRE BE PURGED!!';
        this.triggerBossPhaseBanner(`PHASE 3 — ${callout}`, e.boltColor);
        this.addText(e.x, e.y - 58, callout, e.boltColor);
        this.spawnParticles(e.x, e.y, e.boltColor, 50, 280);
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 15, false);
          room.enemies.push(
            createEnemyFromTemplate(
              pattern === 'kelthuzad_lich'
                ? { name: 'Dread Archlich', sprite: 'nx_lich', behavior: 'lich_fissure', hp: 280, speed: 145, boltColor: '#22d3ee', flying: true }
                : { name: 'Flamewaker Elite', sprite: 'mc_flamewaker', behavior: 'meteor_caster', hp: 260, speed: 136, boltColor: '#facc15' },
              spot.x,
              spot.y,
              true
            )
          );
        }
      }
    } else if (e.bossPhase === 1 && hpPct < 0.62) {
      e.bossPhase = 2;
      if (pattern === 'whitemane_radiance') {
        this.triggerBossPhaseBanner('PHASE 2 — ARISE, MY CHAMPIONS!!', '#fde047');
        this.addText(e.x, e.y - 48, 'ARISE, MY CHAMPIONS!!', '#fde047');
        for (let k = 0; k < 3; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 16, false);
          room.enemies.push(createEnemyFromTemplate({ name: 'Risen Crusader', sprite: 'sm_crusader', behavior: 'shielded', hp: addHpBase, speed: 126, boltColor: '#facc15' }, spot.x, spot.y, k === 0));
        }
      } else if (pattern === 'thermaplugg_bombs') {
        this.triggerBossPhaseBanner('PHASE 2 — MORE BOMBS!!', '#a3e635');
        for (let k = 0; k < 3; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 15, false);
          room.enemies.push(createEnemyFromTemplate({ name: 'Walking Bomb', sprite: 'gn_leper', behavior: 'bomber', hp: addHpBase, speed: 162, boltColor: '#a3e635' }, spot.x, spot.y, k === 0));
        }
      } else if (pattern === 'theradras_quake') {
        this.triggerBossPhaseBanner('PHASE 2 — STONEMOTHER QUAKE!!', '#e879f9');
        this.spawnParticles(e.x, e.y, '#e879f9', 42, 240);
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 15, false);
          room.enemies.push(createEnemyFromTemplate({ name: 'Noxious Lasher', sprite: 'mar_lasher', behavior: 'acid_spitter', hp: addHpBase, speed: 130, boltColor: '#4ade80' }, spot.x, spot.y, false));
        }
      } else if (pattern === 'thaurissan_avatar') {
        this.triggerBossPhaseBanner('PHASE 2 — AVATAR OF FLAME!!', '#facc15');
        for (let k = 0; k < 3; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 15, false);
          room.enemies.push(createEnemyFromTemplate({ name: 'Dark Iron Guard', sprite: 'brd_pyro', behavior: 'meteor_caster', hp: addHpBase, speed: 132, boltColor: '#f97316' }, spot.x, spot.y, k === 0));
        }
      } else if (pattern === 'vancleef_dash') {
        this.triggerBossPhaseBanner('PHASE 2 — LAPDOGS, ALL OF YOU!!', '#f59e0b');
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 15, false);
          room.enemies.push(createEnemyFromTemplate({ name: 'Defias Blackguard', sprite: 'dm_pirate', behavior: 'sniper_laser', hp: addHpBase, speed: 118, boltColor: '#ef4444' }, spot.x, spot.y, false));
        }
      } else if (pattern === 'ukorz_sandstorm') {
        this.triggerBossPhaseBanner('PHASE 2 — FURY OF THE SANDS!!', '#fbbf24');
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 15, false);
          room.enemies.push(createEnemyFromTemplate({ name: 'Sandfury Striker', sprite: 'zf_troll', behavior: 'boomerang', hp: addHpBase, speed: 138, boltColor: '#fbbf24' }, spot.x, spot.y, false));
        }
      } else if (pattern === 'eranikus_poison') {
        this.triggerBossPhaseBanner('PHASE 2 — NIGHTMARE BREATH!!', '#34d399');
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 15, true);
          room.enemies.push(createEnemyFromTemplate({ name: 'Emerald Whelp', sprite: 'st_whelp', behavior: 'poison_strafer', hp: addHpBase, speed: 162, boltColor: '#34d399', flying: true }, spot.x, spot.y, false));
        }
      } else {
        this.triggerBossPhaseBanner('PHASE 2 — MINIONS, OBEY!!', e.boltColor);
        this.addText(e.x, e.y - 48, 'MINIONS, OBEY!!', e.boltColor);
        for (let k = 0; k < 2; k++) {
          const spot = this.pickFarSafeSpot(room, p.x, p.y, 180, 15, false);
          const tpl = this.floorDef.enemyPool[k % this.floorDef.enemyPool.length];
          room.enemies.push(createEnemyFromTemplate({ ...tpl, hp: Math.round(addHpBase * 0.9) }, spot.x, spot.y, false));
        }
      }
    } else if (e.bossPhase === 2 && hpPct < 0.3) {
      // Universal Phase 3 ENRAGE for every dungeon boss (Floors I–VII & Alt Paths)!
      e.bossPhase = 3;
      this.triggerBossPhaseBanner(`PHASE 3 — ${e.name} ENRAGES!!`, '#ef4444');
      this.addText(e.x, e.y - 54, 'ENRAGED!!', '#ef4444');
      this.spawnParticles(e.x, e.y, '#ef4444', 44, 260);
      for (let k = 0; k < 2; k++) {
        const spot = this.pickFarSafeSpot(room, p.x, p.y, 185, 15, false);
        const tpl = this.floorDef.enemyPool[k % this.floorDef.enemyPool.length];
        room.enemies.push(createEnemyFromTemplate({ ...tpl, hp: Math.round(addHpBase * 0.95) }, spot.x, spot.y, k === 0));
      }
    }

    if (e.abilityTimer <= 0) {
      if (pattern === 'onyxia_breath') {
        e.abilityTimer = 1.12 * phaseCd;
        const base = Math.atan2(ny, nx);
        const fan = e.bossPhase === 3 ? 15 : e.bossPhase === 2 ? 11 : 9;
        for (let k = 0; k < fan; k++) {
          const sp = (k / (fan - 1) - 0.5) * 1.3;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 295, Math.sin(base + sp) * 295, '#f97316', 'boss_bolt');
        }
      } else if (pattern === 'cthun_eye') {
        e.abilityTimer = 1.05 * phaseCd;
        const count = e.bossPhase >= 3 ? 20 : e.bossPhase === 2 ? 16 : 12;
        const rot = performance.now() * 0.0038;
        for (let k = 0; k < count; k++) {
          const ang = rot + (Math.PI * 2 * k) / count;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 265, Math.sin(ang) * 265, k % 2 === 0 ? '#4ade80' : '#c084fc', 'boss_bolt');
        }
      } else if (pattern === 'ragnaros_inferno' || pattern === 'kelthuzad_lich') {
        e.abilityTimer = 1.08 * phaseCd;
        const count = e.bossPhase === 3 ? 22 : e.bossPhase === 2 ? 16 : 12;
        const rot = performance.now() * (e.bossPhase === 3 ? 0.0048 : 0.003);
        for (let k = 0; k < count; k++) {
          const ang = rot + (Math.PI * 2 * k) / count;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 265, Math.sin(ang) * 265, e.boltColor, 'boss_bolt');
        }
        // Aimed high-pressure follow-up fan!
        const base = Math.atan2(ny, nx);
        for (const sp of e.bossPhase >= 2 ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.2, 0, 0.2]) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 315, Math.sin(base + sp) * 315, '#fef08a', 'boss_bolt');
        }
      } else if (pattern === 'whitemane_radiance') {
        e.abilityTimer = 1.15 * phaseCd;
        const rot = performance.now() * 0.0036;
        const count = e.bossPhase >= 3 ? 14 : e.bossPhase === 2 ? 12 : 10;
        for (let k = 0; k < count; k++) {
          const ang = rot + (Math.PI * 2 * k) / count;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 260, Math.sin(ang) * 260, '#fde047', 'boss_bolt');
        }
        if (e.bossPhase >= 2) {
          const base = Math.atan2(ny, nx);
          for (const sp of [-0.22, 0, 0.22]) {
            this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 305, Math.sin(base + sp) * 305, '#f87171', 'boss_bolt');
          }
        }
      } else if (pattern === 'ukorz_sandstorm') {
        e.abilityTimer = 1.25 * phaseCd;
        const base = Math.atan2(ny, nx);
        const spreads = e.bossPhase >= 2 ? [-0.46, -0.23, 0, 0.23, 0.46] : [-0.32, 0, 0.32];
        for (const sp of spreads) {
          this.projectiles.push({
            x: e.x, y: e.y, vx: Math.cos(base + sp) * 375, vy: Math.sin(base + sp) * 375,
            originX: e.x, originY: e.y, radius: 10, damage: this.floorIndex >= 4 ? 2 : 1, fromPlayer: false, style: 'boomerang_axe',
            color: '#fbbf24', traveled: 0, maxRange: 780, age: 0, boomerang: true, pierce: false,
            homing: false, bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
          });
        }
        if (e.bossPhase >= 2) {
          for (let k = 0; k < 8; k++) {
            const ang = (Math.PI * 2 * k) / 8;
            this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 250, Math.sin(ang) * 250, '#2dd4bf', 'boss_bolt');
          }
        }
      } else if (pattern === 'vancleef_dash' || pattern === 'rivendare_charge') {
        e.abilityTimer = 1.2 * phaseCd;
        const base = Math.atan2(ny, nx);
        const spreads =
          e.bossPhase >= 3
            ? [-0.52, -0.39, -0.26, -0.13, 0, 0.13, 0.26, 0.39, 0.52]
            : [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45];
        for (const s of spreads) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + s) * 295, Math.sin(base + s) * 295, e.boltColor, 'boss_bolt');
        }
      } else {
        e.abilityTimer = 1.25 * phaseCd;
        const count = (e.bossPhase >= 3 ? 16 : e.bossPhase === 2 ? 14 : 11) + Math.min(4, Math.floor(this.floorIndex / 2));
        const off = performance.now() * 0.0028;
        for (let k = 0; k < count; k++) {
          const ang = off + (Math.PI * 2 * k) / count;
          this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 255, Math.sin(ang) * 255, e.boltColor, 'boss_bolt');
        }
        // Aimed 3-bolt (P3: 5-bolt) follow-up shot so players must actively weave!
        const base = Math.atan2(ny, nx);
        const aimFan = e.bossPhase >= 3 ? [-0.3, -0.15, 0, 0.15, 0.3] : [-0.18, 0, 0.18];
        for (const sp of aimFan) {
          this.spawnEnemyBolt(e.x, e.y, Math.cos(base + sp) * 295, Math.sin(base + sp) * 295, '#fef08a', 'boss_bolt');
        }
        if (pattern === 'eranikus_poison') {
          this.projectiles.push({
            x: e.x, y: e.y, vx: nx * 270, vy: ny * 270, originX: e.x, originY: e.y,
            radius: 11, damage: 2, fromPlayer: false, style: 'venom_glob', color: '#a3e635',
            traveled: 0, maxRange: 420, age: 0, splitAfter: 0.58, pierce: false, homing: false,
            bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
          });
        }
      }
    }

    if (e.secondaryTimer <= 0) {
      if (pattern === 'onyxia_breath') {
        e.secondaryTimer = 2.4 * phaseCd;
        this.addText(e.x, e.y - 46, 'DEEP BREATH!!', '#facc15');
        const laneY = Math.max(FLOOR_TOP + 54, Math.min(FLOOR_BOTTOM - 54, p.y));
        const leftToRight = p.x >= STAGE_W / 2;
        for (let m = 0; m < 7; m++) {
          const frac = leftToRight ? m / 6 : (6 - m) / 6;
          const zx = FLOOR_LEFT + 60 + frac * (FLOOR_RIGHT - FLOOR_LEFT - 120);
          this.zones.push({
            x: zx,
            y: laneY,
            radius: 68,
            timer: 0.65 + m * 0.11,
            maxTimer: 0.65 + m * 0.11,
            kind: 'meteor',
            color: '#f97316',
          });
        }
      } else if (pattern === 'cthun_eye') {
        e.secondaryTimer = 3.5 * phaseCd;
        this.addText(e.x, e.y - 48, 'DARK GLARE!!', '#4ade80');
        this.cthunBeam = {
          active: true,
          warn: 0.7,
          timer: 2.6,
          angle: Math.atan2(ny, nx) - 0.65,
          dir: Math.random() < 0.5 ? 1 : -1,
          originX: e.x,
          originY: e.y,
        };
      } else if (pattern === 'kelthuzad_lich') {
        e.secondaryTimer = 1.75 * phaseCd;
        const zCount = e.bossPhase === 3 ? 5 : e.bossPhase === 2 ? 4 : 3;
        for (let m = 0; m < zCount; m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 45, Math.min(FLOOR_RIGHT - 45, p.x + (m === 0 ? p.vx * 0.25 : (Math.random() - 0.5) * 210))),
            y: Math.max(FLOOR_TOP + 45, Math.min(FLOOR_BOTTOM - 45, p.y + (m === 0 ? p.vy * 0.25 : (Math.random() - 0.5) * 160))),
            radius: 66,
            timer: 0.82,
            maxTimer: 0.82,
            kind: 'void_zone',
            color: '#a855f7',
          });
        }
        this.addText(e.x, e.y - 44, 'SHADOW FISSURE!', '#c084fc');
      } else if (pattern === 'ragnaros_inferno') {
        e.secondaryTimer = 1.85 * phaseCd;
        const zCount = e.bossPhase === 3 ? 5 : e.bossPhase === 2 ? 4 : 3;
        for (let m = 0; m < zCount; m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 45, Math.min(FLOOR_RIGHT - 45, p.x + (m === 0 ? p.vx * 0.25 : (Math.random() - 0.5) * 210))),
            y: Math.max(FLOOR_TOP + 45, Math.min(FLOOR_BOTTOM - 45, p.y + (m === 0 ? p.vy * 0.25 : (Math.random() - 0.5) * 160))),
            radius: 66,
            timer: 0.84,
            maxTimer: 0.84,
            kind: 'meteor',
            color: '#facc15',
          });
        }
      } else if (pattern === 'vancleef_dash') {
        e.secondaryTimer = 2.0 * phaseCd;
        e.lungeTimer = 0.4;
        e.lungeVx = nx * 440;
        e.lungeVy = ny * 440;
        const bombs = e.bossPhase >= 2 ? 3 : 2;
        for (let m = 0; m < bombs; m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 45, Math.min(FLOOR_RIGHT - 45, p.x + (m === 0 ? p.vx * 0.22 : (Math.random() - 0.5) * 165))),
            y: Math.max(FLOOR_TOP + 45, Math.min(FLOOR_BOTTOM - 45, p.y + (m === 0 ? p.vy * 0.22 : (Math.random() - 0.5) * 130))),
            radius: 58,
            timer: 0.82,
            maxTimer: 0.82,
            kind: 'bomb',
            color: '#f59e0b',
          });
        }
        this.addText(e.x, e.y - 42, 'SMOKE BOMB!', '#fbbf24');
      } else if (pattern === 'whitemane_radiance') {
        e.secondaryTimer = 1.9 * phaseCd;
        const pillars = e.bossPhase >= 2 ? 3 : 2;
        for (let m = 0; m < pillars; m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 45, Math.min(FLOOR_RIGHT - 45, p.x + (m === 0 ? p.vx * 0.25 : (Math.random() - 0.5) * 175))),
            y: Math.max(FLOOR_TOP + 45, Math.min(FLOOR_BOTTOM - 45, p.y + (m === 0 ? p.vy * 0.25 : (Math.random() - 0.5) * 135))),
            radius: 62,
            timer: 0.82,
            maxTimer: 0.82,
            kind: 'holy_pillar',
            color: '#fef08a',
          });
        }
        this.addText(e.x, e.y - 42, 'HOLY SMITE!', '#fef08a');
      } else if (pattern === 'eranikus_poison' || pattern === 'rivendare_charge') {
        e.secondaryTimer = 1.95 * phaseCd;
        const zones = e.bossPhase >= 2 ? 3 : 2;
        for (let m = 0; m < zones; m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 45, Math.min(FLOOR_RIGHT - 45, p.x + (m === 0 ? p.vx * 0.24 : (Math.random() - 0.5) * 185))),
            y: Math.max(FLOOR_TOP + 45, Math.min(FLOOR_BOTTOM - 45, p.y + (m === 0 ? p.vy * 0.24 : (Math.random() - 0.5) * 145))),
            radius: 64,
            timer: 0.84,
            maxTimer: 0.84,
            kind: 'void_zone',
            color: e.boltColor,
          });
        }
        if (pattern === 'rivendare_charge') {
          e.lungeTimer = 0.42;
          e.lungeVx = nx * 450;
          e.lungeVy = ny * 450;
        }
      } else if (pattern === 'arugal_teleport' || pattern === 'gandling_necrosis') {
        e.secondaryTimer = 2.35 * phaseCd;
        this.spawnParticles(e.x, e.y, e.boltColor, 18, 150);
        const blinkSpot = this.pickFarSafeSpot(room, p.x, p.y, 195, e.radius, e.flying);
        e.x = blinkSpot.x;
        e.y = blinkSpot.y;
        this.spawnParticles(e.x, e.y, e.boltColor, 18, 150);
        const vzCount = pattern === 'gandling_necrosis' ? (e.bossPhase >= 2 ? 3 : 2) : e.bossPhase >= 2 ? 2 : 1;
        for (let m = 0; m < vzCount; m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 45, Math.min(FLOOR_RIGHT - 45, p.x + (m === 0 ? p.vx * 0.22 : (Math.random() - 0.5) * 170))),
            y: Math.max(FLOOR_TOP + 45, Math.min(FLOOR_BOTTOM - 45, p.y + (m === 0 ? p.vy * 0.22 : (Math.random() - 0.5) * 130))),
            radius: 60,
            timer: 0.86,
            maxTimer: 0.86,
            kind: 'void_zone',
            color: pattern === 'gandling_necrosis' ? '#a855f7' : e.boltColor,
          });
        }
        this.addText(e.x, e.y - 38, 'SHADOW BLINK!', e.boltColor);
      } else if (pattern === 'thermaplugg_bombs' || pattern === 'theradras_quake' || pattern === 'thaurissan_avatar') {
        e.secondaryTimer = 1.85 * phaseCd;
        const kind = pattern === 'thermaplugg_bombs' ? 'bomb' : pattern === 'thaurissan_avatar' ? 'meteor' : 'void_zone';
        const zCount = e.bossPhase === 3 ? 5 : e.bossPhase === 2 ? 4 : 3;
        for (let m = 0; m < zCount; m++) {
          this.zones.push({
            x: Math.max(FLOOR_LEFT + 45, Math.min(FLOOR_RIGHT - 45, p.x + (m === 0 ? p.vx * 0.25 : (Math.random() - 0.5) * 200))),
            y: Math.max(FLOOR_TOP + 45, Math.min(FLOOR_BOTTOM - 45, p.y + (m === 0 ? p.vy * 0.25 : (Math.random() - 0.5) * 155))),
            radius: 64,
            timer: 0.84,
            maxTimer: 0.84,
            kind,
            color: e.boltColor,
          });
        }
      } else {
        e.secondaryTimer = 2.2 * phaseCd;
        e.lungeTimer = 0.44;
        e.lungeVx = nx * 430;
        e.lungeVy = ny * 430;
        this.zones.push({ x: p.x, y: p.y, radius: 60, timer: 0.85, maxTimer: 0.85, kind: 'void_zone', color: e.boltColor });
        this.addText(e.x, e.y - 40, 'WHIRLWIND CHARGE!', e.boltColor);
      }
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

      // Splitting Venom Glob bursts mid-flight into 6 toxic droplets + puddle!
      if (pr.splitAfter && pr.age >= pr.splitAfter) {
        this.tempPuddles.push({ x: pr.x, y: pr.y, radius: 32, life: 4.0, maxLife: 4.0, color: '#a3e635' });
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI * 2 * k) / 6;
          this.spawnEnemyBolt(pr.x, pr.y, Math.cos(ang) * 215, Math.sin(ang) * 215, '#a3e635', 'enemy_bolt');
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.boomerang && pr.age > 0.48) {
        const dx = pr.originX - pr.x;
        const dy = pr.originY - pr.y;
        const d = Math.hypot(dx, dy) || 1;
        pr.vx += (dx / d) * 780 * dt;
        pr.vy += (dy / d) * 780 * dt;
        if (pr.age > 1.3 && d < 28) {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (pr.fromPlayer && pr.homing) {
        const target = this.findNearestEnemy(pr.x, pr.y, room);
        if (target) {
          const speed = Math.hypot(pr.vx, pr.vy) || 1;
          const desiredAng = Math.atan2(target.y - pr.y, target.x - pr.x);
          const curAng = Math.atan2(pr.vy, pr.vx);
          let diff = desiredAng - curAng;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAng = curAng + Math.max(-dt * 4.2, Math.min(dt * 4.2, diff));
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

      let remove = pr.traveled >= pr.maxRange || pr.age > 3.2;

      if (!remove) {
        if (pr.x < FLOOR_LEFT || pr.x > FLOOR_RIGHT) {
          if (pr.bouncesLeft > 0) {
            pr.bouncesLeft--;
            pr.vx *= -1;
            pr.x = Math.max(FLOOR_LEFT + 2, Math.min(FLOOR_RIGHT - 2, pr.x));
          } else remove = true;
        }
        if (pr.y < FLOOR_TOP || pr.y > FLOOR_BOTTOM) {
          if (pr.bouncesLeft > 0) {
            pr.bouncesLeft--;
            pr.vy *= -1;
            pr.y = Math.max(FLOOR_TOP + 2, Math.min(FLOOR_BOTTOM - 2, pr.y));
          } else remove = true;
        }
      }

      if (!remove) {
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
            if (prop.kind === 'tinted_rock') {
              // Runic Tinted Rocks resist regular shots — bomb them for Ward & loot!
              prop.hitFlash = 0.14;
              sfx.locked();
              this.spawnParticles(prop.x, prop.y, '#38bdf8', 5, 90);
              if (Math.random() < 0.35) {
                const kBomb = formatKeyCode(saveStore.getData().settings.keybinds.bomb);
                this.addText(prop.x, prop.y - 22, `BOMB [${kBomb}]!`, '#67e8f9');
              }
              if (!pr.pierce) remove = true;
              break;
            }
            prop.hp -= pr.damage;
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
            const landed = this.damageEnemy(
              e,
              pr.damage,
              (pr.vx / len) * kMult,
              (pr.vy / len) * kMult,
              true,
              pr.pierce,
              pr.x - (pr.vx / len) * 14,
              pr.y - (pr.vy / len) * 14
            );

            if (landed) {
              if (pr.chill) e.chillTimer = Math.max(e.chillTimer, 1.5);
              if (pr.burn) e.burnTimer = Math.max(e.burnTimer, 3.0);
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
              }
            }
            if (!pr.pierce || !landed) {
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
      if (remove) this.projectiles.splice(i, 1);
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
      this.grantRelic(pk.relic);
      room.pickups.splice(idx, 1);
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
        const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
        room.pickups.push({ id: nextGenId(), x: pk.x, y: pk.y, kind: 'relic', relic: rel, bobPhase: 0 });
        this.grantDarkmoonCard();
        this.addText(pk.x, pk.y - 32, 'BLOOD ALTAR REWARD: RELIC + CARD!', '#e11d48');
      } else {
        p.gold += 8;
        if (gameRng.next() < 0.35) {
          this.bankReagent('arcaneDust', 1, pk.x, pk.y - 18);
        }
        this.addText(pk.x, pk.y - 28, 'BLOOD SACRIFICE: +8g!', '#f43f5e');
      }
      this.emitHud();
    } else if (pk.kind === 'boss_rush_relic' && pk.relic) {
      this.grantRelic(pk.relic);
      room.pickups = room.pickups.filter((other) => other.kind !== 'boss_rush_relic');
      this.spawnGurubashiBossWave(room, 1);
      this.emitHud();
    } else if (pk.kind === 'darkmoon_wheel') {
      const cost = pk.cost ?? 9;
      if (p.gold < cost) {
        sfx.locked();
        this.addText(pk.x, pk.y - 26, `NEED ${cost}g!`, '#ef4444');
        return;
      }
      p.gold -= cost;
      saveStore.recordStat('goldSpent', cost);
      const usesLeft = (pk.usesLeft ?? 1) - 1;
      pk.usesLeft = usesLeft;
      if (usesLeft <= 0) room.pickups.splice(idx, 1);
      const roll = gameRng.next();
      sfx.secretReveal();
      if (roll < 0.28) {
        const rel = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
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
        p.gold += 13;
        p.bombs += 2;
        if (gameRng.next() < 0.4) {
          p.consumable = rollConsumable(p.consumable?.id);
          this.addText(pk.x, pk.y - 30, 'DARKMOON JACKPOT! +13g +POTION!', '#facc15');
        } else {
          this.addText(pk.x, pk.y - 30, 'DARKMOON JACKPOT! +13g +2 BOMBS!', '#facc15');
        }
      }
      this.emitHud();
    } else if (pk.kind === 'reforge_altar') {
      room.pickups.splice(idx, 1);
      sfx.secretReveal();
      const fresh = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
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
      const bonus =
        (rId === 'blackLotus' && this.hasCraft('alch_herbalist_satchel') && gameRng.next() < 0.25) ||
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
      const isCaster = ['mage', 'warlock', 'priest', 'shaman', 'druid'].includes(this.heroClass.id);
      if (isCaster) {
        p.damage += 0.6;
        p.soulHp = Math.min(10, p.soulHp + 2);
        this.addText(pk.x, pk.y - 24, 'ARCANE LORE: +0.6 DMG & +1 SHIELD!', '#818cf8');
      } else {
        p.gold += 4;
        p.bombs += 1;
        this.addText(pk.x, pk.y - 24, 'LOOTED TOME: +4g & +1 BOMB!', '#facc15');
      }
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
      this.grantRelic(pk.relic);
      room.pickups.splice(idx, 1);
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
      this.grantRelic(pk.relic);
      this.addText(p.x, p.y - 36, 'BLOOD PACT SEALED!', '#c084fc');
      room.pickups.splice(idx, 1);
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
      p.gold -= cost;
      saveStore.recordStat('goldSpent', cost);
      if (pk.kind === 'shop_heart') {
        p.hp = Math.min(p.maxHp, p.hp + 2);
        sfx.pickup();
        this.addText(pk.x, pk.y - 20, 'Purchased +1 Heart!', '#f87171');
      } else if (pk.kind === 'shop_shield') {
        p.soulHp = Math.min(10, p.soulHp + 2);
        sfx.pickup();
        this.addText(pk.x, pk.y - 20, 'Purchased Shield!', '#60a5fa');
      } else if (pk.kind === 'shop_bombs') {
        p.bombs += pk.value ?? 2;
        sfx.pickup();
        this.addText(pk.x, pk.y - 20, 'Purchased +2 Bombs!', '#fb923c');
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
        this.grantRelic(pk.relic);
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
        stageXPct: (portal.x / STAGE_W) * 100,
        stageYPct: (portal.y / STAGE_H) * 100,
      };
    }
    const p = this.player;
    const manual = this.isManualPickup(pk.kind);
    const inRange = Math.hypot(p.x - pk.x, p.y - pk.y) <= 72;
    const stageXPct = (pk.x / STAGE_W) * 100;
    const stageYPct = (pk.y / STAGE_H) * 100;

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
      const tierDef = rel.tierSetId ? TIER_SETS[rel.tierSetId] : undefined;

      return {
        id: pk.id,
        name: rel.name,
        rarity: rel.rarity,
        color: rel.color,
        affinityLabel: rel.specLabel ?? rel.synergyTag,
        description: formatRelicHoverText(rel),
        tierSet: tierDef
          ? {
              name: tierDef.name,
              bonusName: tierDef.bonusName,
              bonusDescription: formatEffectsQualitative(tierDef.bonusEffects),
              ownedCount: setCounts.get(tierDef.id) ?? 0,
              needed: tierDef.piecesNeeded,
              color: tierDef.color,
              alreadyOwned: this.ownedRelicIds.has(rel.id),
            }
          : undefined,
        costLabel: isShop
          ? `Price: ${cost}g`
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
              ? `Press [F] to Buy (${cost}g)`
              : `Walk closer & press [F] to Buy (${cost}g)`
            : `Not enough gold (Need ${cost}g)`
          : isOldGod
          ? canAfford
            ? inRange
              ? `Press [F] to Seal Blood Pact (-${heartCost} Max ♥)`
              : `Walk closer & press [F] to Seal Pact`
            : 'Need more Max Hearts for Blood Pact'
          : inRange
          ? 'Press [F] to Pick Up'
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
        rarity: 'Active Trinket [E]',
        color: tr.color,
        affinityLabel: `Recharges every ${tr.roomCharges} cleared rooms`,
        description: `${TRINKET_QUALITATIVE[tr.id] ?? tr.description}${replaceNote}`,
        costLabel: isShop ? `Price: ${cost}g` : undefined,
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
        costLabel: isShop ? `Price: ${cost}g` : undefined,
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
      pk.kind === 'shop_craft'
    ) {
      const kInteract = formatKeyCode(saveStore.getData().settings.keybinds.interact);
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

    if (pk.kind === 'shop_heart' || pk.kind === 'shop_shield' || pk.kind === 'shop_bombs') {
      const cost = pk.cost ?? 8;
      const canAfford = p.gold >= cost && !(pk.kind === 'shop_heart' && p.hp >= p.maxHp);
      const name =
        pk.kind === 'shop_heart'
          ? 'Health Potion'
          : pk.kind === 'shop_shield'
          ? 'Arcane Ward'
          : 'Goblin Bomb Pack';
      const desc =
        pk.kind === 'shop_heart'
          ? '+HEAL'
          : pk.kind === 'shop_shield'
          ? '+SHIELD'
          : '+BOMBS · Blasts enemies & cracked secret walls';
      const color = pk.kind === 'shop_heart' ? '#f87171' : pk.kind === 'shop_shield' ? '#60a5fa' : '#fb923c';
      return {
        id: pk.id,
        name,
        rarity: 'Goblin Goods',
        color,
        affinityLabel: "Gazlowe's Goblin Stall",
        description: desc,
        costLabel: `Price: ${cost}g`,
        canAfford,
        inRange,
        actionHint:
          pk.kind === 'shop_heart' && p.hp >= p.maxHp
            ? 'Already at full Red Hearts'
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
    const infoMap: Record<string, { name: string; color: string; desc: string }> = {
      heart: { name: 'Red Heart', color: '#f87171', desc: '+HEAL' },
      soul_heart: { name: 'Arcane Shield Heart', color: '#60a5fa', desc: '+SHIELD' },
      gold: { name: 'Gold Coins', color: '#facc15', desc: '+GOLD · Spend at Goblin Stalls' },
      bomb: { name: 'Goblin Bomb', color: '#fb923c', desc: '+BOMBS · Blasts enemies & secret walls' },
      reroll: { name: 'Fateweaver Reroll Dice', color: '#c084fc', desc: '+REROLL · Restock Shops or Talent drafts' },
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
      if (Math.hypot(p.x - pk.x, p.y - pk.y) >= p.radius + 20) continue;

      if (pk.kind === 'heart') {
        if (p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + 2);
          sfx.pickup();
          this.addText(pk.x, pk.y - 16, '+1 Heart', '#f87171');
          room.pickups.splice(i, 1);
          this.emitHud();
        }
      } else if (pk.kind === 'soul_heart') {
        p.soulHp = Math.min(10, p.soulHp + 2);
        sfx.pickup();
        this.addText(pk.x, pk.y - 16, '+1 Shield Heart', '#60a5fa');
        room.pickups.splice(i, 1);
        this.emitHud();
      } else if (pk.kind === 'gold') {
        const base = pk.value ?? 2;
        const raceMult = this.runConfig.raceId === 'human' ? 1.15 : 1;
        const fogMult = this.floorEvent === 'fog_curse' ? 1.4 : 1;
        const greedMult = this.runConfig.challengeId === 'chal_ironman' ? 1 : 1 + saveStore.getUpgradeRank('gold_finder') * 0.08;
        const amt = Math.max(1, Math.round(base * raceMult * fogMult * greedMult));
        p.gold += amt;
        sfx.pickup();
        this.addText(pk.x, pk.y - 16, `+${amt}g`, '#facc15');
        room.pickups.splice(i, 1);
        this.emitHud();
      } else if (pk.kind === 'bomb') {
        const amt = pk.value ?? 1;
        p.bombs += amt;
        sfx.pickup();
        this.addText(pk.x, pk.y - 16, `+${amt} Bomb`, '#fb923c');
        room.pickups.splice(i, 1);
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
      for (let k = 0; k < 8; k++) {
        const ang = (Math.PI * 2 * k) / 8;
        this.spawnEnemyBolt(e.x, e.y, Math.cos(ang) * 215, Math.sin(ang) * 215, '#4ade80', 'enemy_bolt');
      }
    } else if (e.behavior === 'splitter') {
      const isOoze = e.sprite === 'st_ooze';
      this.addText(e.x, e.y - 24, isOoze ? 'OOZE SPLIT!' : 'MAGMA SPLIT!', isOoze ? '#4ade80' : '#f97316');
      for (const ox of [-24, 24]) {
        const child = createEnemyFromTemplate(
          isOoze
            ? { name: 'Mini Ooze', sprite: 'st_ooze', behavior: 'minion', hp: 18, speed: 146, boltColor: '#4ade80' }
            : { name: 'Ember Spark', sprite: 'imp', behavior: 'minion', hp: 28, speed: 162, boltColor: '#facc15' },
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

    // Drop Magnetized Golden XP Orbs for In-Run DING! Leveling!
    if (this.player.level < 10) {
      const totalXp = e.isBoss
        ? 75 + this.floorIndex * 10
        : e.isRare
        ? 48 + this.floorIndex * 6
        : e.isElite
        ? 26 + this.floorIndex * 6
        : 10 + this.floorIndex * 4;
      const orbCount = e.isBoss ? 4 : e.isRare || e.isElite ? 3 : 1;
      const perOrb = Math.max(1, Math.round(totalXp / orbCount));
      for (let k = 0; k < orbCount; k++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = orbCount > 1 ? 65 + Math.random() * 55 : 35;
        this.xpOrbs.push({ x: e.x, y: e.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, value: perOrb, age: 0 });
      }
    }

    // Silver-Dragon Classic Rare Spawn Jackpot!
    if (e.isRare) {
      const rareRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true);
      room.pickups.push(
        { id: nextGenId(), x: e.x - 16, y: e.y, kind: 'relic', relic: rareRelic, bobPhase: 0 },
        { id: nextGenId(), x: e.x + 24, y: e.y, kind: 'gold', value: e.sprite === 'rare_leeroy' ? 9 : 6, bobPhase: 1 }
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
      const tierRelic = rollRelic(this.ownedRelicIds, this.heroClass.id, this.player.activeSpec?.id, true, 'tier_set');
      room.pickups.push(
        { id: nextGenId(), x: e.x - 16, y: e.y, kind: 'relic', relic: tierRelic, bobPhase: 0 },
        { id: nextGenId(), x: e.x + 24, y: e.y, kind: 'gold', value: 10, bobPhase: 1 },
        { id: nextGenId(), x: e.x, y: e.y + 22, kind: 'bomb', value: 2, bobPhase: 0.5 }
      );
      saveStore.addFactionRep('cenarion_circle', 45);
      sfx.legendaryBeam();
      this.relicBanner = 'DEFIAS LOOT RUNNER BURST DOWN! TIER RELIC + 10g + 2 BOMBS!';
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

    if (e.isElite && gameRng.next() < 0.07) {
      room.pickups.push({
        id: nextGenId(),
        x: e.x + 18,
        y: e.y,
        kind: 'consumable',
        consumable: rollConsumable(this.player.consumable?.id),
        bobPhase: 0.6,
      });
    }

    if ((e.isElite && gameRng.next() < 0.55) || (!e.isBoss && !e.isElite && gameRng.next() < 0.12)) {
      room.pickups.push({
        id: nextGenId(),
        x: e.x,
        y: e.y,
        kind: 'gold',
        value: e.isElite ? 2 + (gameRng.next() < 0.4 ? 1 : 0) : 1,
        bobPhase: 0,
      });
    }
  }

  private spawnEnemyBolt(x: number, y: number, vx: number, vy: number, color: string, style: 'enemy_bolt' | 'boss_bolt'): void {
    const spdBoost = (1 + this.floorIndex * 0.036) * (style === 'boss_bolt' ? 1.06 : 1);
    const dmg = style === 'boss_bolt' && this.floorIndex >= 5 ? 2 : 1;
    this.projectiles.push({
      x, y, vx: vx * spdBoost, vy: vy * spdBoost, originX: x, originY: y, radius: style === 'boss_bolt' ? 7 : 6, damage: dmg,
      fromPlayer: false, style, color, traveled: 0, maxRange: 620, age: 0, pierce: false, homing: false,
      bouncesLeft: 0, chainLightning: false, burn: false, chill: false, crit: false, spin: 0, hitIds: new Set(),
    });
  }

  private hurtPlayer(halfHearts: number): void {
    const p = this.player;
    if (p.invulnTimer > 0 || p.entryGraceTimer > 0 || p.divineShieldTimer > 0) return;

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

    if (p.soulHp > 0) p.soulHp = Math.max(0, p.soulHp - halfHearts);
    else p.hp = Math.max(0, p.hp - halfHearts);

    p.invulnTimer = this.heroClass.id === 'priest' ? 1.25 : 0.9;
    this.roomDamageTaken += halfHearts;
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
    const cx = STAGE_W / 2;
    const cy = STAGE_H / 2;

    if (room.doors.N && Math.abs(p.x - cx) < DOOR_HALF_SPAN && p.y <= FLOOR_TOP + p.radius + 2) {
      this.enterRoom(room.gx, room.gy - 1, cx, FLOOR_BOTTOM - p.radius - 16);
      return true;
    }
    if (room.doors.S && Math.abs(p.x - cx) < DOOR_HALF_SPAN && p.y >= FLOOR_BOTTOM - p.radius - 2) {
      this.enterRoom(room.gx, room.gy + 1, cx, FLOOR_TOP + p.radius + 16);
      return true;
    }
    if (room.doors.W && Math.abs(p.y - cy) < DOOR_HALF_SPAN && p.x <= FLOOR_LEFT + p.radius + 2) {
      this.enterRoom(room.gx - 1, room.gy, FLOOR_RIGHT - p.radius - 16, cy);
      return true;
    }
    if (room.doors.E && Math.abs(p.y - cy) < DOOR_HALF_SPAN && p.x >= FLOOR_RIGHT - p.radius - 2) {
      this.enterRoom(room.gx + 1, room.gy, FLOOR_LEFT + p.radius + 16, cy);
      return true;
    }
    return false;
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
    for (let gx = FLOOR_LEFT + pad; gx <= FLOOR_RIGHT - pad; gx += 48) {
      for (let gy = FLOOR_TOP + pad; gy <= FLOOR_BOTTOM - pad; gy += 44) {
        const dist = Math.hypot(gx - avoidX, gy - avoidY);
        if (dist < minDist) continue;
        if (
          !flying &&
          (room.solids.some((s) => this.circleHitsRect(gx, gy, radius + 6, s)) ||
            room.pits.some((pit) => this.circleHitsRect(gx, gy, radius + 6, pit)))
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
    return { x: STAGE_W / 2, y: STAGE_H / 2 };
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
    this.currentGx = gx;
    this.currentGy = gy;
    next.visited = true;
    next.known = true;
    this.revealNeighbors(gx, gy);

    this.player.x = spawnX;
    this.player.y = spawnY;
    this.player.entryGraceTimer = 0.45;
    if (this.runConfig.raceId === 'night_elf' && !next.cleared) {
      this.player.vanishTimer = Math.max(this.player.vanishTimer, 1.4);
    }
    this.player.consecrationTimer = 0;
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
      case 'mage': return { label: 'SHATTER', value: '1.5x VS FROST', pct: 100, color: '#3FC7EB' };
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
      return { name: def.name, bonusName: def.bonusName, count, needed: def.piecesNeeded, color: def.color };
    });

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
      trinketName: p.trinket?.name ?? null,
      trinketCharge: p.trinketCharge,
      trinketMaxCharge: p.trinket?.roomCharges ?? 0,
      trinketColor: p.trinket?.color ?? '#94a3b8',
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
      level: p.level,
      xp: p.xp,
      xpToNext: p.xpToNext,
      capstones: [...p.unlockedCapstones],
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
      minimap: Array.from(this.rooms.values()).map((r) => ({
        gx: r.gx,
        gy: r.gy,
        visited: r.visited,
        known: r.known,
        cleared: r.cleared,
        current: r.gx === this.currentGx && r.gy === this.currentGy,
        kind: r.kind,
      })),
      relicBanner: this.relicBanner,
      collectedRelics: this.ownedRelics.map((r) => ({ id: r.id, name: r.name, summary: formatRelicHoverText(r), rarity: r.rarity, color: r.color })),
      collectedTalents: this.ownedTalents.map((t) => ({ id: t.id, name: t.name, description: formatEffectsQualitative(t.effects), color: t.color })),
      activeTierSets,
      activeSynergies,
      liveStats: {
        damage: Number(this.effectiveDamage().toFixed(1)),
        fireRate: Number((1 / this.effectiveFireDelay()).toFixed(1)),
        moveSpeed: Math.round(this.effectiveMoveSpeed()),
        critPct: Math.round(this.effectiveCritChance() * 100),
        range: Math.round(p.range),
        skillCd: Number((this.heroClass.signatureSkill.cooldown * this.effectiveCooldownMult()).toFixed(1)),
      },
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

    const bgImg = this.bgCache.get(this.floorDef.bgImage);
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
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

    this.renderFloorDressings(ctx, room);
    this.renderChasmPits(ctx, room);
    this.renderPools(ctx, room);
    this.renderSpikes(ctx, room);

    if (room.kind === 'start') {
      ctx.save();
      ctx.fillStyle = 'rgba(232, 224, 200, 0.28)';
      ctx.font = 'bold 11px Silkscreen, monospace';
      ctx.textAlign = 'center';
      if (this.runConfig.trainingMode) {
        ctx.fillText('TEST SPECS ABOVE [F]   ·   ATTACK DUMMY FOR LIVE DPS   ·   DASH [SHIFT] THROUGH BLUE BOLTS TO PARRY', STAGE_W / 2, STAGE_H / 2 + 128);
      } else if (this.floorIndex === 0) {
        ctx.fillText('[ WASD ] MOVE   ·   [ SHIFT ] DASH / PARRY   ·   [ ARROWS / CLICK ] ATTACK   ·   [ F ] PICK UP', STAGE_W / 2, STAGE_H / 2 - 72);
        ctx.fillText('[ SPACE ] SKILL   ·   [ Q ] BOMB CRACKED WALLS   ·   [ E ] TRINKET   ·   CLICK CLEARED MINIMAP TO TELEPORT', STAGE_W / 2, STAGE_H / 2 + 112);
      } else {
        ctx.fillText(this.floorDef.name.toUpperCase(), STAGE_W / 2, STAGE_H / 2 - 68);
        ctx.fillStyle = 'rgba(232, 224, 200, 0.22)';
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
    }

    this.renderDoorsAndSecretWalls(ctx, room);

    // Telegraphed Zones (pixel-art icon markers!)
    for (const z of this.zones) {
      const prog = Math.max(0, Math.min(1, 1 - z.timer / Math.max(0.01, z.maxTimer)));
      ctx.save();
      ctx.fillStyle = z.kind === 'player_bomb' || z.kind === 'mortar' ? 'rgba(249, 115, 22, 0.16)' : 'rgba(220, 38, 38, 0.16)';
      ctx.beginPath();
      ctx.arc(z.x, z.y, Math.max(1, z.radius), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = z.color;
      ctx.globalAlpha = 0.25 + prog * 0.35;
      ctx.beginPath();
      ctx.arc(z.x, z.y, Math.max(1, z.radius * prog), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      const iconKind =
        z.kind === 'bomb' || z.kind === 'player_bomb' || z.kind === 'mortar'
          ? 'bomb'
          : z.kind === 'meteor'
          ? 'meteor_icon'
          : z.kind === 'holy_pillar'
          ? 'lightwell'
          : 'poison_icon';
      ctx.drawImage(getIconSprite(iconKind, z.color), z.x - 12, z.y - 12, 24, 24);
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

    for (const obs of room.solids) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fillRect(obs.x + 5, obs.y + 8, obs.w, obs.h);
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
          ? this.floorIndex >= 7
            ? 96
            : 80
          : e.isRare
          ? 58
          : e.isElite
          ? 50
          : e.radius <= 12
          ? 30
          : 44;
      const leapLift = e.behavior === 'leaper' && e.lungeTimer > 0 ? -14 : 0;
      const bounce = Math.sin(performance.now() * 0.008 + e.id) * 2 + leapLift;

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

      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + size * 0.36, e.radius * 0.92, e.radius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      if (e.ghostPhaseTimer > 0) ctx.globalAlpha = 0.24;
      if (e.hitFlash > 0) ctx.filter = 'brightness(2.6) contrast(1.4)';
      else if (e.stoneTimer > 0) ctx.filter = 'grayscale(1) brightness(1.35) contrast(1.3)';
      else if (e.stunTimer > 0 || e.chillTimer > 0) ctx.filter = 'hue-rotate(155deg) brightness(1.3)';

      if (e.spinTimer > 0) {
        ctx.translate(e.x, e.y + bounce);
        ctx.rotate(performance.now() * 0.025);
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
      } else {
        ctx.drawImage(sprite, e.x - size / 2, e.y - size / 2 + bounce, size, size);
      }
      ctx.restore();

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

    // Magnetized Golden XP Orbs!
    for (const orb of this.xpOrbs) {
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(orb.x - 3, orb.y - 3, 6, 6);
      ctx.restore();
    }

    // Player Hero + Transmog Wardrobe Palette + Spec visual tint + Giant Growth + Vanish
    const heroSprite = getHeroSprite(this.heroClass.id, this.runConfig.transmogId);
    const blinkHide = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0;
    if (!blinkHide) {
      const walkBob = Math.hypot(p.vx, p.vy) > 15 ? Math.abs(Math.sin(p.walkPhase)) * -4 : 0;
      const scale = (p.giantTimer > 0 ? 1.3 : 1) * (p.noggenBuff === 'tiny' ? 0.72 : 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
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
      if (specId === 'spec_priest_shadow') {
        ctx.filter = 'hue-rotate(255deg) saturate(1.8) brightness(0.78)';
      } else if (specId === 'spec_druid_balance') {
        ctx.filter = 'hue-rotate(175deg) brightness(1.22)';
      }

      if (p.facingX < -0.25) ctx.scale(-scale, scale);
      else ctx.scale(scale, scale);

      // Retribution Paladin Avenging Wings behind shoulders!
      if (specId === 'spec_paladin_ret') {
        const wingY = Math.sin(performance.now() * 0.012) * 2;
        ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
        ctx.fillRect(-26, -18 + wingY, 10, 4);
        ctx.fillRect(-22, -14 + wingY, 8, 5);
        ctx.fillRect(16, -18 + wingY, 10, 4);
        ctx.fillRect(14, -14 + wingY, 8, 5);
      }

      ctx.drawImage(heroSprite, -24, -26, 48, 48);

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

      // Level 9+ Golden Titan Crown!
      if (p.level >= 9) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-7, -30, 14, 3);
        ctx.fillRect(-7, -33, 3, 3);
        ctx.fillRect(-1, -34, 3, 4);
        ctx.fillRect(4, -33, 3, 3);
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

    // Classic Warcraft Golden DING! Level-Up Light Pillar!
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

    for (const pr of this.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.spin);
      ctx.fillStyle = pr.color;
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 10;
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

    // Dynamic Floor Events: Curse of Fog spotlight & Blood Moon crimson sky!
    if (this.floorEvent === 'fog_curse') {
      ctx.save();
      const grad = ctx.createRadialGradient(p.x, p.y, 95, p.x, p.y, 330);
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

    // Boss Kill & Rare Portal Dynamic Lighting Shift + Volumetric Portal Light Beams + Shockwaves!
    if (this.bossLightShift > 0.02) {
      const activePts = this.getActivePortals(room);
      const rarePts = activePts.filter((pt) => pt.isRarePortal);
      const beamPts = rarePts.length > 0 ? rarePts : activePts;
      ctx.save();
      // Atmospheric colored dusk vignette around room perimeter
      const vig = ctx.createRadialGradient(STAGE_W / 2, STAGE_H / 2, 160, STAGE_W / 2, STAGE_H / 2, 540);
      vig.addColorStop(0, 'rgba(4, 6, 14, 0)');
      vig.addColorStop(1, `rgba(6, 4, 18, ${(this.bossLightShift * 0.44).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Subtle biome/rare-portal tint wash across arena
      ctx.globalAlpha = this.bossLightShift * 0.12;
      ctx.fillStyle = this.bossLightColor;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Volumetric sky light shafts & radial spotlight glow on every spawned portal!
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

        // Warm overhead radial spotlight around the portal archway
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

      if (pk.kind === 'heart' || pk.kind === 'soul_heart' || pk.kind === 'gold' || pk.kind === 'bomb' || pk.kind === 'reroll') {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(pk.x, pk.y + 12, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();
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
        ctx.drawImage(getIconSprite(iconKind, '#c084fc'), pk.x - 12, pk.y - 12 + bob, 24, 24);
        if (pk.kind === 'gold' || pk.kind === 'bomb' || pk.kind === 'reroll') {
          ctx.fillStyle = pk.kind === 'gold' ? '#fef08a' : pk.kind === 'bomb' ? '#fb923c' : '#c084fc';
          ctx.font = 'bold 9px Silkscreen, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(pk.kind === 'gold' ? `${pk.value ?? 5}g` : pk.kind === 'bomb' ? `x${pk.value ?? 1}` : 'DICE', pk.x, pk.y - 16);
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
            ? 'Bombs x2'
            : pk.kind === 'shop_shield'
            ? 'Arcane Ward'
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
            : 'Health Potion');

        if (isHovered || isNearby) {
          ctx.save();
          ctx.strokeStyle = isNearby ? '#fef08a' : col;
          ctx.lineWidth = isNearby ? 2.5 : 2;
          ctx.shadowColor = isNearby ? '#facc15' : col;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.ellipse(pk.x, pk.y + 10, 30, 14, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = isOldGod ? '#240b2e' : isCathedral ? '#1f2638' : '#252b3b';
        ctx.fillRect(pk.x - 22, pk.y + 2, 44, 18);
        ctx.strokeStyle = isHovered || isNearby ? '#fef08a' : col;
        ctx.lineWidth = 2;
        ctx.strokeRect(pk.x - 22, pk.y + 2, 44, 18);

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
          : pk.kind === 'locked_chest'
          ? getIconSprite('chest_locked')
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

        // Draw subtle rarity halo behind pedestal icon
        ctx.save();
        ctx.fillStyle = `${col}2e`;
        ctx.beginPath();
        ctx.arc(pk.x, pk.y - 14 + bob, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.drawImage(sprite, pk.x - 15, pk.y - 29 + bob, 30, 30);

        // Tier Set tag badge (T1 / T2) on pedestal corner!
        if (pk.relic?.tierSetId) {
          const tierBadge = pk.relic.tierSetId.startsWith('t2_') ? 'T2' : 'T1';
          ctx.fillStyle = '#090b10';
          ctx.fillRect(pk.x + 11, pk.y - 31 + bob, 18, 12);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(pk.x + 11, pk.y - 31 + bob, 18, 12);
          ctx.fillStyle = col;
          ctx.font = 'bold 8px Silkscreen, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(tierBadge, pk.x + 20, pk.y - 22 + bob);
        }

        // Rarity-colored pedestal title (compact in shops so neighboring items NEVER overlap!)
        const rawUpper = label.toUpperCase();
        const displayLabel = isShop && rawUpper.length > 14 ? `${rawUpper.slice(0, 13)}…` : rawUpper;
        ctx.font = 'bold 9px Silkscreen, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090b10';
        ctx.fillText(displayLabel, pk.x + 1, pk.y - 34);
        ctx.fillStyle = pk.relic ? col : '#f8fafc';
        ctx.fillText(displayLabel, pk.x, pk.y - 35);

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

        if (pk.kind === 'blood_altar') {
          ctx.fillStyle = canAfford ? '#fb7185' : '#ef4444';
          ctx.fillText(`-½ HEART`, pk.x, pk.y + 34);
        } else if (pk.kind === 'sayge_fortune') {
          ctx.fillStyle = col;
          ctx.fillText(`FREE`, pk.x, pk.y + 34);
        } else if (pk.kind === 'boss_rush_relic') {
          ctx.fillStyle = '#facc15';
          ctx.fillText(`PICK 1 OF 4`, pk.x, pk.y + 34);
        } else if (isShop || pk.kind === 'enchant_anvil' || pk.kind === 'darkmoon_wheel') {
          ctx.fillStyle = canAfford ? '#facc15' : '#ef4444';
          ctx.fillText(`${pk.cost}g`, pk.x, pk.y + 34);
        } else if (isOldGod) {
          ctx.fillStyle = canAfford ? '#e879f9' : '#ef4444';
          ctx.fillText(`COST: ${pk.heartCost ?? 1} MAX HEART`, pk.x, pk.y + 34);
        } else if (isCathedral) {
          ctx.fillStyle = '#fef08a';
          ctx.fillText('FREE BLESSING', pk.x, pk.y + 34);
        }
      }
    }
  }

  private renderFloorDressings(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    ctx.save();
    const style = this.floorDef.decorStyle;

    if (room.kind === 'treasure' || room.kind === 'secret') {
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
      ctx.fillStyle = this.floorDef.pitEdgeColor;
      ctx.fillRect(pit.x, pit.y, pit.w, pit.h);
      ctx.fillStyle = this.floorDef.pitColor;
      ctx.fillRect(pit.x + 5, pit.y + 9, pit.w - 10, pit.h - 14);
      if (this.floorDef.poolTheme === 'lava') {
        const g = 0.35 + Math.sin(performance.now() * 0.006 + pit.x) * 0.15;
        ctx.fillStyle = `rgba(249, 115, 22, ${g})`;
        ctx.fillRect(pit.x + 12, pit.y + 16, pit.w - 24, pit.h - 28);
      } else if (this.floorDef.poolTheme === 'frost') {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
        ctx.fillRect(pit.x + 10, pit.y + 14, pit.w - 20, pit.h - 24);
      }
      ctx.strokeStyle = '#090b10';
      ctx.lineWidth = 3;
      ctx.strokeRect(pit.x, pit.y, pit.w, pit.h);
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
      ctx.globalAlpha = Math.min(0.68, pud.life / 1.5);
      ctx.fillStyle = pud.color;
      ctx.beginPath();
      ctx.arc(pud.x, pud.y, pud.radius, 0, Math.PI * 2);
      ctx.fill();
      if (pud.web) {
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1.5;
        for (let a = 0; a < 4; a++) {
          const ang = (Math.PI * a) / 4;
          ctx.beginPath();
          ctx.moveTo(pud.x - Math.cos(ang) * pud.radius, pud.y - Math.sin(ang) * pud.radius);
          ctx.lineTo(pud.x + Math.cos(ang) * pud.radius, pud.y + Math.sin(ang) * pud.radius);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private renderSpikes(ctx: CanvasRenderingContext2D, room: FloorRoom): void {
    for (const sp of room.spikes) {
      const state = room.spikesDisabled ? 'safe' : this.getSpikePhase(sp.phaseOffset);
      ctx.save();
      ctx.fillStyle = '#181c26';
      ctx.fillRect(sp.x, sp.y, sp.w, sp.h);
      ctx.strokeStyle = state === 'warn' ? '#f59e0b' : state === 'active' ? '#ef4444' : '#3b4459';
      ctx.lineWidth = 2;
      ctx.strokeRect(sp.x, sp.y, sp.w, sp.h);
      if (state === 'warn') {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
        ctx.fillRect(sp.x + 3, sp.y + 3, sp.w - 6, sp.h - 6);
      } else if (state === 'active') {
        ctx.fillStyle = this.floorDef.poolTheme === 'lava' ? 'rgba(249, 115, 22, 0.55)' : 'rgba(220, 38, 38, 0.32)';
        ctx.fillRect(sp.x + 2, sp.y + 2, sp.w - 4, sp.h - 4);
      }
      for (const sx of [sp.x + 12, sp.x + sp.w - 12]) {
        for (const sy of [sp.y + 12, sp.y + sp.h - 12]) {
          if (state === 'active') {
            ctx.fillStyle = this.floorDef.poolTheme === 'lava' ? '#fef08a' : '#e2e8f0';
            ctx.beginPath();
            ctx.moveTo(sx, sy - 9);
            ctx.lineTo(sx - 6, sy + 6);
            ctx.lineTo(sx + 6, sy + 6);
            ctx.closePath();
            ctx.fill();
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
    const dirs: { dir: Dir; x: number; y: number; w: number; h: number; gx: number; gy: number }[] = [
      { dir: 'N', x: STAGE_W / 2 - 36, y: 42, w: 72, h: 56, gx: room.gx, gy: room.gy - 1 },
      { dir: 'S', x: STAGE_W / 2 - 36, y: 442, w: 72, h: 56, gx: room.gx, gy: room.gy + 1 },
      { dir: 'W', x: 52, y: STAGE_H / 2 - 36, w: 56, h: 72, gx: room.gx - 1, gy: room.gy },
      { dir: 'E', x: 852, y: STAGE_H / 2 - 36, w: 56, h: 72, gx: room.gx + 1, gy: room.gy },
    ];

    for (const d of dirs) {
      // Draw subtle glowing Cracked Stone Wall if hiding a Secret Room!
      if (room.secretWalls[d.dir] && !room.doors[d.dir]) {
        ctx.save();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
        ctx.lineWidth = 2.5;
        const cx = d.x + d.w / 2;
        const cy = d.y + d.h / 2;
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

      if (!room.doors[d.dir]) continue;
      const target = this.rooms.get(this.keyOf(d.gx, d.gy));
      const isBoss = target?.kind === 'boss';
      const isTreasure = target?.kind === 'treasure';
      const isShop = target?.kind === 'shop';
      const isCursed = target?.kind === 'cursed';
      const isSecret = target?.kind === 'secret';
      const isEvent = target?.kind === 'event';

      const frameColor = isBoss
        ? '#dc2626'
        : isTreasure || isSecret
        ? '#eab308'
        : isShop
        ? '#22c55e'
        : isCursed
        ? '#9333ea'
        : isEvent
        ? '#38bdf8'
        : '#7a879e';

      ctx.fillStyle = '#181c26';
      ctx.fillRect(d.x - 4, d.y - 4, d.w + 8, d.h + 8);
      ctx.strokeStyle = frameColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(d.x - 2, d.y - 2, d.w + 4, d.h + 4);

      if (room.cleared) {
        ctx.fillStyle = '#07090f';
        ctx.fillRect(d.x + 4, d.y + 4, d.w - 8, d.h - 8);
        ctx.fillStyle = isBoss
          ? 'rgba(220, 38, 38, 0.25)'
          : isTreasure || isSecret
          ? 'rgba(234, 179, 8, 0.28)'
          : isShop
          ? 'rgba(34, 197, 94, 0.25)'
          : isCursed
          ? 'rgba(147, 51, 234, 0.28)'
          : 'rgba(70, 224, 214, 0.16)';
        ctx.fillRect(d.x + 8, d.y + 8, d.w - 16, d.h - 16);
      } else {
        ctx.fillStyle = '#232838';
        ctx.fillRect(d.x + 4, d.y + 4, d.w - 8, d.h - 8);
        ctx.fillStyle = '#5c667d';
        if (d.dir === 'N' || d.dir === 'S') {
          for (let bx = d.x + 12; bx < d.x + d.w - 10; bx += 14) ctx.fillRect(bx, d.y + 4, 4, d.h - 8);
        } else {
          for (let by = d.y + 12; by < d.y + d.h - 10; by += 14) ctx.fillRect(d.x + 4, by, d.w - 8, 4);
        }
      }

      // Crisp Pixel-Art Door Crests (zero emojis!)
      const crest = isBoss
        ? getIconSprite('skull_crest')
        : isTreasure || isSecret
        ? getIconSprite('crown_crest')
        : isShop
        ? getIconSprite('coin_crest')
        : isCursed
        ? getIconSprite('cursed_crest')
        : isEvent
        ? getIconSprite('event_crest')
        : null;
      if (crest) {
        ctx.drawImage(crest, d.x + d.w / 2 - 12, d.y + d.h / 2 - 12, 24, 24);
      }
    }
  }
}
