export type ClassId =
  | 'warrior'
  | 'mage'
  | 'hunter'
  | 'rogue'
  | 'priest'
  | 'warlock'
  | 'paladin'
  | 'shaman'
  | 'druid'
  | 'kage';

export type ResourceType = 'rage' | 'mana' | 'focus' | 'energy' | 'eclipse' | 'shadow';

export type AttackStyle =
  | 'cleave_wave'
  | 'frostbolt'
  | 'arrow'
  | 'dagger'
  | 'smite'
  | 'shadowbolt'
  | 'hammer'
  | 'lightning'
  | 'moonfire'
  | 'eclipse_blade';

export interface ClassStats {
  maxHearts: number;
  startingSoulHearts?: number;
  moveSpeed: number;
  damage: number;
  fireDelay: number;
  projectileSpeed: number;
  range: number;
  resourceType: ResourceType;
  maxResource: number;
}

export interface ClassAbility {
  name: string;
  description: string;
  cooldown: number;
  keyHint: string;
  iconId?: string;
}

export interface ClassDefinition {
  id: ClassId;
  name: string;
  title: string;
  role: string;
  color: string;
  glowColor: string;
  portrait: string;
  starterUnlocked: boolean;
  secret?: boolean;
  unlockRequirement?: {
    label: string;
    targetAchievementId?: string;
    targetQuestId?: string;
  };
  stats: ClassStats;
  primaryAttack: {
    name: string;
    description: string;
    style: AttackStyle;
  };
  signatureSkill: ClassAbility;
  passive: {
    name: string;
    description: string;
  };
  mechanic: {
    name: string;
    description: string;
  };
  lore: string;
}

export type RaceId =
  | 'human'
  | 'dwarf'
  | 'night_elf'
  | 'gnome'
  | 'orc'
  | 'undead'
  | 'tauren'
  | 'troll';

export interface RaceDef {
  id: RaceId;
  name: string;
  faction: 'Alliance' | 'Horde';
  traitName: string;
  description: string;
  color: string;
  allowedClasses: ClassId[];
}

export type ConsumableId =
  | 'flask_titans'
  | 'free_action'
  | 'greater_prot'
  | 'swiftness_pot'
  | 'soulstone_revive'
  | 'mighty_rage'
  | 'lip_invuln'
  | 'sapper_charge'
  | 'noggenfogger'
  | 'mongoose_elixir';

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  description: string;
  color: string;
  shopCost: number;
}

export type EnchantId =
  | 'crusader'
  | 'fiery_weapon'
  | 'icy_chill'
  | 'lifestealing'
  | 'spellpower'
  | 'mongoose'
  | 'executioner'
  | 'unholy_weapon'
  | 'winters_might';

export interface EnchantDef {
  id: EnchantId;
  name: string;
  description: string;
  color: string;
  cost: number;
  effects: ItemEffects;
}

export type WorldBuffId = 'dragonslayer' | 'songflower' | 'warchief' | 'zandalar';

export interface WorldBuffDef {
  id: WorldBuffId;
  name: string;
  shortName: string;
  description: string;
  color: string;
  maxHits: number;
}

export type FloorEventId = 'none' | 'treasure_goblin' | 'fog_curse' | 'blood_moon' | 'naaru_blessing';

export type KeybindAction = 'interact' | 'bomb' | 'trinket' | 'consumable' | 'reroll' | 'dash';

export interface KeybindConfig {
  interact: string;
  bomb: string;
  trinket: string;
  consumable: string;
  reroll: string;
  dash: string;
}

export type ChallengeId =
  | 'chal_hardcore'
  | 'chal_demo'
  | 'chal_menagerie'
  | 'chal_ironman'
  | 'chal_brood'
  | 'chal_chrono';

export interface ChallengeDef {
  id: ChallengeId;
  name: string;
  subtitle: string;
  description: string;
  rewardRenown: number;
  color: string;
  badge: string;
}

export type TransmogId =
  | 'default'
  | 'scarlet'
  | 'shadow_scourge'
  | 'fel_forged'
  | 'tier2_gold'
  | 'bloodfang_eclipse';

export type ArtifactId = 'thunderfury' | 'sulfuras' | 'atiesh' | 'ashbringer';

export interface ArtifactDef {
  id: ArtifactId;
  name: string;
  shortName: string;
  part1Name: string;
  part2Name: string;
  description: string;
  color: string;
  effects: ItemEffects;
}

export type RaidCurseId =
  | 'curse_double_boss'
  | 'curse_no_map'
  | 'curse_elite_swarms'
  | 'curse_inflation'
  | 'curse_fragile';

export interface RaidCurseDef {
  id: RaidCurseId;
  name: string;
  shortName: string;
  description: string;
  renownBonusPct: number;
  color: string;
}

export type ProfessionId = 'alchemy' | 'blacksmithing' | 'enchanting' | 'engineering';

export type ReagentId = 'thoriumOre' | 'blackLotus' | 'arcaneDust';

export type ReagentBag = Record<ReagentId, number>;

export interface ProfessionCraftDef {
  id: string;
  professionId: ProfessionId;
  tier: 1 | 2 | 3 | 4;
  skillGain: number;
  requiresId?: string;
  name: string;
  description: string;
  cost: Partial<ReagentBag>;
}

export type FactionId = 'argent_dawn' | 'thorium_brotherhood' | 'zandalar_tribe' | 'cenarion_circle';

export type FactionStanding = 'Neutral' | 'Friendly' | 'Honored' | 'Revered' | 'Exalted';

export interface FactionDef {
  id: FactionId;
  name: string;
  subtitle: string;
  color: string;
  tabardTrim: string;
  sourceHint: string;
  exaltedRelicId: string;
  perks: {
    friendly: string;
    honored: string;
    revered: string;
    exalted: string;
  };
}

export interface SaygeFortuneChoice {
  id: string;
  prompt: string;
  label: string;
  buffName: string;
  description: string;
  color: string;
}

export interface SavedRunSnapshot {
  version: number;
  savedAt: string;
  runConfig: RunConfig;
  runSeed: string;
  floorIndex: number;
  loopCount: number;
  activeRaidLair: 'none' | 'onyxia' | 'cthun';
  useAltPath: boolean;
  hp: number;
  maxHp: number;
  soulHp: number;
  gold: number;
  bombs: number;
  rerolls: number;
  materials: number;
  level?: number;
  xp?: number;
  xpToNext?: number;
  unlockedCapstones?: string[];
  activeSpecId: string | null;
  darkmoonCards?: number;
  darkmoonDeckForged?: boolean;
  saygeFortuneId?: string | null;
  runElapsedSec?: number;
  bossRushCompletedThisRun?: boolean;
  trinketId: string | null;
  trinketCharge: number;
  consumableId: ConsumableId | null;
  enchantId: EnchantId | null;
  worldBuffs: { id: WorldBuffId; hitsLeft: number }[];
  ownedRelicIds: string[];
  ownedTalentIds: string[];
  artifactParts: Partial<Record<ArtifactId, number>>;
  forgedArtifactId: ArtifactId | null;
  runStats: {
    floorReached: number;
    roomsCleared: number;
    enemiesSlain: number;
    flawlessRooms: number;
    bossesSlain: number;
    itemsCollected: number;
    naxxCleared: boolean;
  };
}

export interface TransmogDef {
  id: TransmogId;
  name: string;
  description: string;
  unlockHint: string;
  color: string;
  isUnlocked: (save: SaveData) => boolean;
  palette?: Record<string, string>;
}

export interface RunHistoryEntry {
  date: string;
  classId: ClassId;
  raceId: RaceId;
  specName?: string;
  modeLabel: string;
  floorReached: number;
  loopCount: number;
  enemiesSlain: number;
  bossesSlain: number;
  victory: boolean;
}

export interface ClassSpecDef {
  id: string;
  classId: ClassId;
  name: string;
  subtitle: string;
  specSkillName?: string;
  specSkillIcon?: string;
  specSkillDesc?: string;
  color: string;
  description: string;
  visualTint?: string;
  projectileColorOverride?: string;
  effects: ItemEffects & {
    petDamageBonus?: number;
    resourceGainBonus?: number;
  };
}

export type TrinketId = string;

export interface ActiveTrinketDef {
  id: string;
  name: string;
  description: string;
  color: string;
  roomCharges: number; // Rooms cleared to recharge (0 = free/spam or one-time; -1 = timed)
  shopCost: number;
}

export type TierSetId = string;

export interface TierSetDef {
  id: TierSetId;
  classId: ClassId;
  name: string;
  bonusName: string;
  bonusDescription: string;
  color: string;
  piecesNeeded: number;
  bonusEffects: ItemEffects;
  fullPiecesNeeded?: number;
  fullBonusName?: string;
  fullBonusDescription?: string;
  fullBonusEffects?: ItemEffects;
}

export type TransformationId =
  | 'guppy'
  | 'beelzebub'
  | 'leviathan'
  | 'seraphim'
  | 'spun'
  | 'yes_mother'
  | 'bob'
  | 'fun_guy'
  | 'conjoined'
  | 'bookworm'
  | 'stompy'
  | 'spider_baby'
  | 'oh_crap'
  | 'super_bum';

export type FamiliarKind =
  | 'shooter_bolt'
  | 'shooter_heavy'
  | 'shooter_homing'
  | 'shooter_laser'
  | 'shooter_spectral'
  | 'shooter_twin'
  | 'shooter_rainbow'
  | 'shooter_brim'
  | 'shooter_demon'
  | 'shooter_mirror'
  | 'shooter_rotten'
  | 'chaser_haunt'
  | 'chaser_leech'
  | 'chaser_gemini'
  | 'chaser_peeper'
  | 'chaser_spider'
  | 'stomp_leg'
  | 'creep_trail'
  | 'decoy_bag'
  | 'blocker_dry'
  | 'bum_coin'
  | 'bum_dark'
  | 'bum_key'
  | 'drop_heart'
  | 'drop_soul'
  | 'drop_sack'
  | 'drop_bomb'
  | 'drop_battery'
  | 'drop_rune'
  | 'turret_smart_fly';

export type OrbitalKind =
  | 'cube_meat'
  | 'bandages'
  | 'guardian_angel'
  | 'distant_fly'
  | 'forever_fly'
  | 'halo_flies'
  | 'sac_dagger'
  | 'big_fan'
  | 'best_bud'
  | 'guillotine'
  | 'psy_wisp'
  | 'peeper_eye';

export interface ItemIconSpec {
  shape: string;
  c1: string;
  c2: string;
  c3: string;
  badge?: string;
}

export interface TransformationDef {
  id: TransformationId;
  name: string;
  subtitle: string;
  description: string;
  plainSummary: string;
  color: string;
  needed: number;
  effects: ItemEffects;
}

export type RunDifficulty = 'normal' | 'heroic' | 'mythic' | 'boss_rush';

export type MythicAffixId = 'sanguine' | 'volcanic' | 'bolstering' | 'tyrannical';

export interface RunConfig {
  classId: ClassId;
  raceId: RaceId;
  transmogId: TransmogId;
  difficulty: RunDifficulty;
  mythicLevel: number; // 0 when normal/heroic/boss_rush, 2..10 when mythic
  affixes: MythicAffixId[];
  curses?: RaidCurseId[];
  challengeId?: ChallengeId;
  customSeed?: string;
  trainingMode?: boolean;
}

export interface ClassCompletionMarks {
  shadowfangCleared?: boolean;
  moltenCoreCleared?: boolean;
  hitlessBoss?: boolean;
  naxxramasCleared?: boolean;
  mythicCleared?: boolean;
  bossRushCleared?: boolean;
}

export type RenownUpgradeCategory = 'combat' | 'survival' | 'loot' | 'mastery';

export type RenownUpgradeId =
  | 'whetstone_edge'
  | 'swift_reflexes'
  | 'keen_instinct'
  | 'arcane_cadence'
  | 'beast_tamer'
  | 'titan_vitality'
  | 'ironforge_fortitude'
  | 'swift_strider'
  | 'second_wind'
  | 'soulstone_pact'
  | 'goblin_bribe'
  | 'cartel_discount'
  | 'relic_appraisal'
  | 'gold_finder'
  | 'sapper_satchel'
  | 'fateweaver_dice'
  | 'world_buff_guard'
  | 'starter_trinket';

export interface RenownUpgradeDef {
  id: RenownUpgradeId;
  category: RenownUpgradeCategory;
  name: string;
  description: string;
  maxRank: number;
  costs: number[];
  color: string;
}

export type ProgressionMetric =
  | 'runsStarted'
  | 'roomsCleared'
  | 'enemiesSlain'
  | 'flawlessRooms'
  | 'bossesDefeated'
  | 'questsCompleted'
  | 'casterKills'
  | 'deepestFloor'
  | 'moltenCoreClears'
  | 'naxxramasClears'
  | 'flawlessBosses'
  | 'kageChallenge'
  | 'itemsCollected'
  | 'goldSpent'
  | 'secretsFound'
  | 'dealsMade'
  | 'maxGoldHeldRun'
  | 'oldGodDealsRun'
  | 'maxHeartsRun';

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  metric: ProgressionMetric;
  target: number;
  rewardText: string;
  unlockClassId?: ClassId;
  points: number;
  hard?: boolean;
}

export interface QuestDef {
  id: string;
  giver: string;
  title: string;
  description: string;
  metric: ProgressionMetric;
  target: number;
  rewardText: string;
  unlockClassId?: ClassId;
  difficulty: 'Common' | 'Rare' | 'Epic';
}

export interface LifetimeStats {
  runsStarted: number;
  roomsCleared: number;
  enemiesSlain: number;
  flawlessRooms: number;
  bossesDefeated: number;
  casterKills: number;
  deepestFloor: number;
  moltenCoreClears: number;
  naxxramasClears: number;
  flawlessBosses: number;
  itemsCollected: number;
  goldSpent: number;
  secretsFound: number;
  dealsMade: number;
  highestLoop: number;
  bossRushClears: number;
  maxGoldHeldRun: number;
  oldGodDealsRun: number;
  maxHeartsRun: number;
}

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  screenShake: boolean;
  showMinimap: boolean;
  showDamageNumbers: boolean;
  showDpsMeter: boolean;
  keybinds: KeybindConfig;
}

export interface SaveData {
  version: number;
  unlockedClasses: ClassId[];
  unlockedRelics: string[]; // Class Completion Mark unlocks
  completedAchievements: string[];
  completedQuests: string[];
  completedChallenges: ChallengeId[];
  completionMarks: Partial<Record<ClassId, ClassCompletionMarks>>;
  renownSpent: number;
  renownBonus: number;
  renownUpgrades: Partial<Record<RenownUpgradeId, number>>;
  discoveredRelics: string[];
  discoveredTierSets: string[];
  enemyKills: Record<string, number>;
  bossKills: Record<string, number>;
  runHistory: RunHistoryEntry[];
  factionRep: Record<FactionId, number>;
  activeTabard: FactionId | 'none';
  materials: ReagentBag;
  professionUnlocks: string[];
  startingEnchant: EnchantId | 'none';
  startingBrew: ConsumableId | 'none';
  stats: LifetimeStats;
  settings: GameSettings;
  lastSelectedClass: ClassId;
  lastSelectedRace: RaceId;
  lastSelectedTransmog: TransmogId;
}

export type ScreenId = 'title' | 'class_select' | 'progression' | 'playing';

export type EnemySpriteKind =
  // Floor I: Shadowfang Keep
  | 'sfk_worgen'
  | 'sfk_ghost'
  | 'sfk_bat'
  // Floor II: The Deadmines
  | 'dm_pirate'
  | 'dm_goblin'
  | 'dm_shredder'
  // Floor III: Scarlet Monastery
  | 'sm_crusader'
  | 'sm_hound'
  | 'sm_inquisitor'
  // Floor IV: Zul'Farrak
  | 'zf_troll'
  | 'zf_scarab'
  | 'zf_witchdoc'
  // Floor V: Sunken Temple
  | 'st_whelp'
  | 'st_serpent'
  | 'st_ooze'
  // Floor VI: Scholomance
  | 'sc_necro'
  | 'sc_golem'
  | 'sc_skull'
  // Floor VII: Stratholme
  | 'str_abom'
  | 'str_gargoyle'
  | 'str_dk'
  // Floor VIII: Molten Core
  | 'mc_hound'
  | 'mc_flamewaker'
  | 'mc_giant'
  // Floor IX: Naxxramas
  | 'nx_fiend'
  | 'nx_wyrm'
  | 'nx_lich'
  // Alt-Path Floor III: Gnomeregan
  | 'gn_leper'
  | 'gn_mech'
  | 'gn_sentry'
  // Alt-Path Floor V: Maraudon
  | 'mar_dryad'
  | 'mar_rock'
  | 'mar_lasher'
  // Alt-Path Floor VII: Blackrock Depths
  | 'brd_pyro'
  | 'brd_golem'
  | 'brd_hound'
  // Summoned / Special structures
  | 'skeleton'
  | 'imp'
  | 'voodoo_totem'
  | 'sand_mound'
  | 'treasure_goblin'
  // Silver-Dragon Classic Rare Spawns (5)
  | 'rare_hogger'
  | 'rare_stitches'
  | 'rare_gamon'
  | 'rare_morladim'
  | 'rare_timelost'
  | 'rare_leeroy'
  // Bosses (9 Main + 3 Alt-Path + 2 Endgame Raid Superbosses)
  | 'boss_arugal'
  | 'boss_vancleef'
  | 'boss_whitemane'
  | 'boss_ukorz'
  | 'boss_eranikus'
  | 'boss_gandling'
  | 'boss_rivendare'
  | 'boss_ragnaros'
  | 'boss_kelthuzad'
  | 'boss_thermaplugg'
  | 'boss_theradras'
  | 'boss_thaurissan'
  | 'boss_onyxia'
  | 'boss_cthun';

export type EnemyAbilityBehavior =
  | 'leaper'
  | 'ghost_phase'
  | 'swoop_echo'
  | 'sniper_laser'
  | 'bomber'
  | 'saw_whirlwind'
  | 'shielded'
  | 'pack_dash'
  | 'healer'
  | 'boomerang'
  | 'burrow_ambush'
  | 'totem_hexer'
  | 'enemy_totem'
  | 'poison_strafer'
  | 'acid_spitter'
  | 'splitter'
  | 'summoner'
  | 'plague_bomber'
  | 'orbital_laser'
  | 'meat_hook'
  | 'stone_form'
  | 'death_knight'
  | 'flame_breath'
  | 'meteor_caster'
  | 'web_trap'
  | 'lich_fissure'
  | 'treasure_goblin'
  | 'minion';

export type BossPattern =
  | 'arugal_teleport'
  | 'vancleef_dash'
  | 'whitemane_radiance'
  | 'ukorz_sandstorm'
  | 'eranikus_poison'
  | 'gandling_necrosis'
  | 'rivendare_charge'
  | 'ragnaros_inferno'
  | 'kelthuzad_lich'
  | 'thermaplugg_bombs'
  | 'theradras_quake'
  | 'thaurissan_avatar'
  | 'onyxia_breath'
  | 'cthun_eye';

export interface FloorBossDef {
  id: string;
  name: string;
  subtitle: string;
  sprite: EnemySpriteKind;
  portrait: string;
  trophyRelicId: string;
  hp: number;
  speed: number;
  pattern: BossPattern;
  boltColor: string;
}

export interface FloorEnemyTemplate {
  name: string;
  sprite: EnemySpriteKind;
  behavior: EnemyAbilityBehavior;
  hp: number;
  speed: number;
  boltColor: string;
  flying?: boolean;
}

export type FloorPoolTheme = 'mire' | 'sand' | 'acid' | 'plague' | 'lava' | 'frost';

export interface DungeonFloorDef {
  floorNumber: number; // 1..9 (9 = Secret Naxxramas!)
  roman: string;
  name: string;
  subtitle: string;
  secretWing?: boolean;
  altPath?: boolean;
  bgImage: string;
  bgFilter?: string;
  tintOverlay?: string;
  accentColor: string;
  obstacleFill: string;
  obstacleTop: string;
  obstacleRune: string;
  pitColor: string;
  pitEdgeColor: string;
  poolTheme: FloorPoolTheme;
  decorStyle:
    | 'crypt'
    | 'mine'
    | 'cathedral'
    | 'desert'
    | 'temple'
    | 'academy'
    | 'burning'
    | 'volcanic'
    | 'necropolis';
  roomCount: number;
  eliteChance: number;
  waveRoomChance: number;
  roomNames: string[];
  enemyPool: FloorEnemyTemplate[];
  boss: FloorBossDef;
}

export interface ItemEffects {
  damageFlat?: number;
  damageMult?: number;
  fireDelayMult?: number;
  moveSpeedFlat?: number;
  rangeFlat?: number;
  maxHearts?: number;
  healHearts?: number;
  soulHearts?: number;
  critChance?: number;
  cooldownMult?: number;
  extraShots?: number;
  spreadShots?: number;
  pierce?: boolean;
  homing?: boolean;
  bounce?: boolean;
  chainLightning?: boolean;
  burn?: boolean;
  chill?: boolean;
  lifesteal?: boolean;
  orbitalWisp?: boolean;
  projectileScale?: number;
  thornsNova?: boolean;
  bonusBombs?: number;
  bonusRerolls?: number;
  petDamageBonus?: number;
  resourceGainBonus?: number;
  cheatDeath?: boolean;
  // 14 Unique Isaac-Style Passive Item Mechanics!
  splitOnHit?: boolean;
  explosiveShots?: boolean;
  executeBonus?: boolean;
  berserkLowHp?: boolean;
  freezeOnCrit?: boolean;
  vampiricNova?: boolean;
  coinPower?: boolean;
  dashShockwave?: boolean;
  orbitingBlades?: boolean;
  poisonCloud?: boolean;
  backstabCrit?: boolean;
  glassCannon?: boolean;
  soulMagnet?: boolean;
  doubleCastChance?: number;
  // Isaac-Inspired Composable Attack Overrides, Physics, Tradeoffs & Rule-Breakers!
  felBeam?: boolean;
  arcaneRing?: boolean;
  lobbedCluster?: boolean;
  radiantHalo?: boolean;
  boomerangShots?: boolean;
  orbitalShots?: boolean;
  spectralShots?: boolean;
  tractorBeam?: boolean;
  soyMilk?: boolean;
  polyphemus?: boolean;
  proptosis?: boolean;
  lumpOfCoal?: boolean;
  deadEye?: boolean;
  epiphora?: boolean;
  crownOfLight?: boolean;
  flight?: boolean;
  roomShield?: boolean;
  bulletDeflectWisp?: boolean;
  rockBottom?: boolean;
  sacredOrb?: boolean;
  chaosPool?: boolean;
  pyromaniac?: boolean;
  mirrorFamiliar?: boolean;
  sadBombs?: boolean;
  scatterBombs?: boolean;
  scarabSwarm?: boolean;
  nineLives?: boolean;
  shopCashback?: boolean;
  plagueTrail?: boolean;
  stompCrush?: boolean;
  conjoinedVolley?: boolean;
  // Complete 1-to-1 Binding of Isaac: Rebirth Mechanics!
  blackHearts?: number;
  damageScaleMult?: number;
  fireDelayFlat?: number;
  shotSpeedMult?: number;
  luckFlat?: number;
  bonusGold?: number;
  momKnife?: boolean;
  techLaser?: boolean;
  drFetus?: boolean;
  epicFetus?: boolean;
  ludovico?: boolean;
  monstroLung?: boolean;
  chocolateMilk?: boolean;
  ipecac?: boolean;
  antiGravity?: boolean;
  cursedEye?: boolean;
  deathsTouch?: boolean;
  tripleShot?: boolean;
  quadShot?: boolean;
  twentyTwenty?: boolean;
  threeDollarBill?: boolean;
  wafer?: boolean;
  stopWatch?: boolean;
  brokenWatch?: boolean;
  gnawedLeaf?: boolean;
  midasTouch?: boolean;
  goatHead?: boolean;
  steamSale?: boolean;
  humbleBundle?: boolean;
  bogoBombs?: boolean;
  moreOptions?: boolean;
  compassReveal?: 'layout' | 'icons' | 'secrets' | 'all';
  fearShots?: boolean;
  charmShots?: boolean;
  knockbackUp?: boolean;
  holyWater?: boolean;
  onHitBurst?: 'blood_tears' | 'spiders' | 'flies' | 'coins' | 'hearts' | 'necro' | 'shield' | 'rage' | 'fart' | 'beams';
  bombMod?: 'homing' | 'poison' | 'burn' | 'mega' | 'butt' | 'remote' | 'sad' | 'scatter';
  reviveKind?: '1up' | 'ankh' | 'guppy_collar' | 'lazarus' | 'judas_shadow';
  familiarId?: FamiliarKind;
  orbitalId?: OrbitalKind;
  batteryMod?: '9volt' | 'car_battery' | 'charged_baby' | 'aaa' | 'habit' | 'sharp_plug';
  contactDamage?: number;
  blackCandle?: boolean;
  hiveMind?: boolean;
  bffs?: boolean;
  libraBalance?: boolean;
  missingNo?: boolean;
  championBelt?: boolean;
  contractBelow?: boolean;
  phdLuck?: boolean;
  trinityShield?: boolean;
  infamyBlock?: boolean;
  isaacHeart?: boolean;
  taurusRamp?: boolean;
  continuum?: boolean;
  flatStone?: boolean;
  hostHat?: boolean;
}

export type RelicPoolTag =
  | 'standard'
  | 'boss'
  | 'shop'
  | 'old_god'
  | 'cathedral'
  | 'secret'
  | 'curse'
  | 'library'
  | 'observatory'
  | 'class_core'
  | 'spec_relic'
  | 'tier_set'
  | 'boss_trophy'
  | 'class_unlock'
  | 'faction_exalted'
  | 'profession_craft';

export type IsaacDlcWave = 'rebirth' | 'afterbirth' | 'afterbirth_plus' | 'repentance';

export interface RelicItemDef {
  id: string;
  isaacId?: number;
  dlc?: IsaacDlcWave;
  quality?: 0 | 1 | 2 | 3 | 4;
  itemType?: 'passive' | 'active';
  activeCharge?: number; // 0 = free/one-time, 1..12 = room clears, -1 = timed recharge
  activeChargeTime?: number; // seconds when activeCharge === -1
  oneTimeUse?: boolean;
  activeEffectId?: string;
  activeUsage?: string;
  icon?: ItemIconSpec;
  pools?: RelicPoolTag[];
  name: string;
  rarity: 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary' | 'Cursed';
  summary: string;
  synergyTag: string;
  color: string;
  shopCost: number;
  pool: RelicPoolTag;
  classId?: ClassId;
  specId?: string;
  specLabel?: string;
  tierSetId?: TierSetId;
  transformTags?: TransformationId[];
  unlockedByClass?: ClassId;
  factionId?: FactionId;
  professionCraftId?: string;
  heartCost?: number; // Old God Devil Deal heart container price!
  effects: ItemEffects;
}

export interface TalentDef {
  id: string;
  name: string;
  classId?: ClassId;
  description: string;
  tag: string;
  color: string;
  effects: ItemEffects & {
    petDamageBonus?: number;
    resourceGainBonus?: number;
    skillPowerBonus?: number;
  };
}
