import { CLASSES, CLASS_MAP } from '../data/classes';
import { FACTION_MAP, getFactionStanding } from '../data/factions';
import { getClassUnlockRelic } from '../data/items';
import { CRAFT_MAP, getUnlockedStartingBrews, getUnlockedStartingEnchants, PROFESSION_CRAFTS } from '../data/professions';
import { ACHIEVEMENTS, QUESTS } from '../data/progression';
import { getUpgradeCost, RENOWN_UPGRADES } from '../data/renownUpgrades';
import type {
  ChallengeId,
  ClassCompletionMarks,
  ClassId,
  ConsumableId,
  EnchantId,
  FactionId,
  GameSettings,
  KeybindAction,
  KeybindConfig,
  LifetimeStats,
  ProfessionId,
  ProgressionMetric,
  RaceId,
  ReagentBag,
  ReagentId,
  RenownUpgradeId,
  RunHistoryEntry,
  SaveData,
  SavedRunSnapshot,
  TransmogId,
} from '../types/game';

export const DEFAULT_KEYBINDS: KeybindConfig = {
  interact: 'KeyF',
  bomb: 'KeyQ',
  trinket: 'KeyE',
  consumable: 'KeyC',
  reroll: 'KeyR',
  dash: 'ShiftLeft',
};

export function formatKeyCode(code: string): string {
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'SHIFT';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.toUpperCase();
}

const STORAGE_KEY = 'crypts_of_azeroth_save_v3';
const LEGACY_KEYS = ['crypts_of_azeroth_save_v2', 'crypts_of_azeroth_save_v1'];
const MIDRUN_KEY = 'crypts_of_azeroth_midrun_v1';

export interface UnlockToast {
  id: string;
  kind: 'achievement' | 'quest' | 'class' | 'relic' | 'system';
  title: string;
  subtitle: string;
  accentColor: string;
}

type Listener = () => void;
type ToastListener = (toast: UnlockToast) => void;

function createDefaultSave(): SaveData {
  return {
    version: 3,
    unlockedClasses: CLASSES.filter((c) => c.starterUnlocked).map((c) => c.id),
    unlockedRelics: [],
    completedAchievements: [],
    completedQuests: [],
    completedChallenges: [],
    completionMarks: {},
    renownSpent: 0,
    renownBonus: 0,
    renownUpgrades: {},
    discoveredRelics: [],
    discoveredTierSets: [],
    enemyKills: {},
    bossKills: {},
    runHistory: [],
    factionRep: {
      argent_dawn: 0,
      thorium_brotherhood: 0,
      zandalar_tribe: 0,
      cenarion_circle: 0,
    },
    activeTabard: 'none',
    materials: {
      thoriumOre: 0,
      blackLotus: 0,
      arcaneDust: 0,
    },
    professionUnlocks: [],
    startingEnchant: 'none',
    startingBrew: 'none',
    stats: {
      runsStarted: 0,
      roomsCleared: 0,
      enemiesSlain: 0,
      flawlessRooms: 0,
      bossesDefeated: 0,
      casterKills: 0,
      deepestFloor: 1,
      moltenCoreClears: 0,
      naxxramasClears: 0,
      flawlessBosses: 0,
      itemsCollected: 0,
      goldSpent: 0,
      secretsFound: 0,
      dealsMade: 0,
      highestLoop: 0,
      bossRushClears: 0,
      maxGoldHeldRun: 0,
      oldGodDealsRun: 0,
      maxHeartsRun: 0,
    },
    settings: {
      sfxEnabled: true,
      musicEnabled: true,
      screenShake: true,
      showMinimap: true,
      showDamageNumbers: true,
      showDpsMeter: true,
      keybinds: { ...DEFAULT_KEYBINDS },
    },
    lastSelectedClass: 'warrior',
    lastSelectedRace: 'human',
    lastSelectedTransmog: 'default',
  };
}

class SaveStore {
  private data: SaveData;
  private listeners = new Set<Listener>();
  private toastListeners = new Set<ToastListener>();

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    const fallback = createDefaultSave();
    try {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        for (const k of LEGACY_KEYS) {
          raw = localStorage.getItem(k);
          if (raw) break;
        }
      }
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      return {
        ...fallback,
        ...parsed,
        version: 3,
        stats: { ...fallback.stats, ...(parsed.stats ?? {}) },
        settings: {
          ...fallback.settings,
          ...(parsed.settings ?? {}),
          keybinds: { ...DEFAULT_KEYBINDS, ...(parsed.settings?.keybinds ?? {}) },
        },
        completedChallenges: parsed.completedChallenges ?? [],
        completionMarks: parsed.completionMarks ?? {},
        renownUpgrades: parsed.renownUpgrades ?? {},
        unlockedRelics: parsed.unlockedRelics ?? [],
        discoveredRelics: parsed.discoveredRelics ?? [],
        discoveredTierSets: parsed.discoveredTierSets ?? [],
        enemyKills: parsed.enemyKills ?? {},
        bossKills: parsed.bossKills ?? {},
        runHistory: parsed.runHistory ?? [],
        factionRep: { ...fallback.factionRep, ...(parsed.factionRep ?? {}) },
        activeTabard: parsed.activeTabard ?? 'none',
        materials: { ...fallback.materials, ...(parsed.materials ?? {}) },
        professionUnlocks: parsed.professionUnlocks ?? [],
        startingEnchant: parsed.startingEnchant ?? 'none',
        startingBrew: parsed.startingBrew ?? 'none',
        lastSelectedRace: parsed.lastSelectedRace ?? 'human',
        lastSelectedTransmog: parsed.lastSelectedTransmog ?? 'default',
        unlockedClasses: Array.from(
          new Set([
            ...fallback.unlockedClasses,
            ...(parsed.unlockedClasses ?? []),
          ])
        ) as ClassId[],
      };
    } catch {
      return fallback;
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore
    }
    this.listeners.forEach((fn) => fn());
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  onToast(fn: ToastListener): () => void {
    this.toastListeners.add(fn);
    return () => this.toastListeners.delete(fn);
  }

  private emitToast(toast: UnlockToast): void {
    this.toastListeners.forEach((fn) => fn(toast));
  }

  getData(): SaveData {
    return this.data;
  }

  isClassUnlocked(id: ClassId): boolean {
    return this.data.unlockedClasses.includes(id);
  }

  isRelicUnlocked(id: string): boolean {
    return this.data.unlockedRelics.includes(id);
  }

  getClassMarks(id: ClassId): ClassCompletionMarks {
    return this.data.completionMarks[id] ?? {};
  }

  getUpgradeRank(id: RenownUpgradeId): number {
    return this.data.renownUpgrades[id] ?? 0;
  }

  setLastSelectedClass(id: ClassId): void {
    if (this.isClassUnlocked(id)) {
      this.data.lastSelectedClass = id;
      this.persist();
    }
  }

  setLastSelectedRace(raceId: RaceId): void {
    this.data.lastSelectedRace = raceId;
    this.persist();
  }

  setLastSelectedTransmog(transmogId: TransmogId): void {
    this.data.lastSelectedTransmog = transmogId;
    this.persist();
  }

  completeChallenge(id: ChallengeId, name: string, rewardRenown: number): void {
    const firstTime = !this.data.completedChallenges.includes(id);
    if (firstTime) {
      this.data.completedChallenges.push(id);
      this.data.renownBonus = (this.data.renownBonus ?? 0) + rewardRenown;
      this.persist();
      this.emitToast({
        id: `chal_${id}_${Date.now()}`,
        kind: 'achievement',
        title: `Challenge Complete: ${name}!`,
        subtitle: `+${rewardRenown} Guild Renown & Bloodfang Eclipse Transmog unlocked!`,
        accentColor: '#facc15',
      });
    }
  }

  setKeybind(action: KeybindAction, code: string): void {
    this.data.settings.keybinds = {
      ...this.data.settings.keybinds,
      [action]: code,
    };
    this.persist();
  }

  resetKeybinds(): void {
    this.data.settings.keybinds = { ...DEFAULT_KEYBINDS };
    this.persist();
  }

  recordRelicDiscovery(relicId: string, tierSetId?: string): void {
    let changed = false;
    if (!this.data.discoveredRelics.includes(relicId)) {
      this.data.discoveredRelics.push(relicId);
      changed = true;
    }
    if (tierSetId && !this.data.discoveredTierSets.includes(tierSetId)) {
      this.data.discoveredTierSets.push(tierSetId);
      changed = true;
    }
    if (changed) this.persist();
  }

  recordEnemyKill(enemyKey: string, isBoss: boolean): void {
    if (isBoss) {
      this.data.bossKills[enemyKey] = (this.data.bossKills[enemyKey] ?? 0) + 1;
    } else {
      this.data.enemyKills[enemyKey] = (this.data.enemyKills[enemyKey] ?? 0) + 1;
    }
    this.persist();
  }

  recordRunHistory(entry: RunHistoryEntry): void {
    this.data.runHistory = [entry, ...(this.data.runHistory ?? [])].slice(0, 20);
    if (entry.loopCount > (this.data.stats.highestLoop ?? 0)) {
      this.data.stats.highestLoop = entry.loopCount;
    }
    this.persist();
  }

  getFactionRep(id: FactionId): number {
    return this.data.factionRep?.[id] ?? 0;
  }

  getFactionRank(id: FactionId): number {
    return getFactionStanding(this.getFactionRep(id)).rankIndex;
  }

  isFactionExalted(id: FactionId): boolean {
    return this.getFactionRank(id) >= 4;
  }

  setActiveTabard(id: FactionId | 'none'): void {
    if (id !== 'none' && !this.isFactionExalted(id)) return;
    this.data.activeTabard = id;
    this.persist();
  }

  addFactionRep(id: FactionId, amount: number): { rankedUp: boolean; standing: string } {
    if (!this.data.factionRep) {
      this.data.factionRep = { argent_dawn: 0, thorium_brotherhood: 0, zandalar_tribe: 0, cenarion_circle: 0 };
    }
    const prev = getFactionStanding(this.data.factionRep[id] ?? 0);
    this.data.factionRep[id] = Math.min(1400, (this.data.factionRep[id] ?? 0) + amount);
    const next = getFactionStanding(this.data.factionRep[id]);
    const rankedUp = next.rankIndex > prev.rankIndex;
    this.persist();
    if (rankedUp) {
      const def = FACTION_MAP[id];
      this.emitToast({
        id: `rep_${id}_${next.standing}_${Date.now()}`,
        kind: next.rankIndex === 4 ? 'relic' : 'achievement',
        title: `${def.name}: ${next.standing}!`,
        subtitle:
          next.rankIndex === 4
            ? `EXALTED! ${def.perks.exalted}`
            : next.rankIndex === 3
            ? def.perks.revered
            : next.rankIndex === 2
            ? def.perks.honored
            : def.perks.friendly,
        accentColor: def.color,
      });
    }
    return { rankedUp, standing: next.standing };
  }

  recordHighestLoop(loopCount: number): void {
    if (loopCount > (this.data.stats.highestLoop ?? 0)) {
      this.data.stats.highestLoop = loopCount;
      this.persist();
    }
  }

  getMaterials(): ReagentBag {
    return this.data.materials ?? { thoriumOre: 0, blackLotus: 0, arcaneDust: 0 };
  }

  addReagent(id: ReagentId, amount: number): void {
    if (amount <= 0) return;
    if (!this.data.materials) {
      this.data.materials = { thoriumOre: 0, blackLotus: 0, arcaneDust: 0 };
    }
    this.data.materials[id] = (this.data.materials[id] ?? 0) + amount;
    this.persist();
  }

  hasProfessionCraft(craftId: string): boolean {
    return (this.data.professionUnlocks ?? []).includes(craftId);
  }

  getProfessionSkill(professionId: ProfessionId): number {
    const unlocks = this.data.professionUnlocks ?? [];
    return PROFESSION_CRAFTS.filter((c) => c.professionId === professionId && unlocks.includes(c.id)).reduce(
      (sum, c) => sum + c.skillGain,
      0
    );
  }

  canAffordCraft(craftId: string): boolean {
    const def = CRAFT_MAP[craftId];
    if (!def) return false;
    if (this.hasProfessionCraft(craftId)) return false;
    if (def.requiresId && !this.hasProfessionCraft(def.requiresId)) return false;
    const mats = this.getMaterials();
    for (const [k, v] of Object.entries(def.cost) as [ReagentId, number][]) {
      if ((mats[k] ?? 0) < v) return false;
    }
    return true;
  }

  buyProfessionCraft(craftId: string): boolean {
    const def = CRAFT_MAP[craftId];
    if (!def || !this.canAffordCraft(craftId)) return false;
    const mats = this.getMaterials();
    for (const [k, v] of Object.entries(def.cost) as [ReagentId, number][]) {
      mats[k] = Math.max(0, (mats[k] ?? 0) - v);
    }
    this.data.materials = { ...mats };
    this.data.professionUnlocks = [...(this.data.professionUnlocks ?? []), craftId];

    // Auto-select first unlocked starting enchant / brew for instant gratification!
    if (craftId === 'ench_starter_elements' && this.data.startingEnchant === 'none') {
      this.data.startingEnchant = 'fiery_weapon';
    }
    if (craftId === 'alch_starter_elixirs' && this.data.startingBrew === 'none') {
      this.data.startingBrew = 'mongoose_elixir';
    }

    this.persist();
    const skill = this.getProfessionSkill(def.professionId);
    this.emitToast({
      id: `craft_${craftId}_${Date.now()}`,
      kind: 'relic',
      title: `Crafted: ${def.name}`,
      subtitle: `${def.professionId.toUpperCase()} Skill increased to ${skill} / 300!`,
      accentColor:
        def.professionId === 'blacksmithing'
          ? '#f97316'
          : def.professionId === 'alchemy'
          ? '#4ade80'
          : def.professionId === 'enchanting'
          ? '#c084fc'
          : '#38bdf8',
    });
    return true;
  }

  setStartingEnchant(enchantId: EnchantId | 'none'): void {
    if (enchantId !== 'none') {
      const allowed = getUnlockedStartingEnchants(this.data.professionUnlocks ?? []);
      if (!allowed.includes(enchantId)) return;
    }
    this.data.startingEnchant = enchantId;
    this.persist();
  }

  setStartingBrew(consumableId: ConsumableId | 'none'): void {
    if (consumableId !== 'none') {
      const allowed = getUnlockedStartingBrews(this.data.professionUnlocks ?? []);
      if (!allowed.includes(consumableId)) return;
    }
    this.data.startingBrew = consumableId;
    this.persist();
  }

  updateSettings(patch: Partial<GameSettings>): void {
    this.data.settings = { ...this.data.settings, ...patch };
    this.persist();
  }

  getMetricValue(metric: ProgressionMetric): number {
    if (metric === 'questsCompleted') {
      return this.data.completedQuests.length;
    }
    if (metric === 'kageChallenge') {
      const a = this.data.stats.moltenCoreClears >= 1 ? 1 : 0;
      const b = this.data.stats.naxxramasClears >= 1 ? 1 : 0;
      const c = this.data.stats.flawlessBosses >= 3 ? 1 : 0;
      return a + b + c;
    }
    return this.data.stats[metric] ?? 0;
  }

  getTotalRenownEarned(): number {
    const achPts = ACHIEVEMENTS.filter((a) =>
      this.data.completedAchievements.includes(a.id)
    ).reduce((sum, a) => sum + a.points, 0);
    return achPts + (this.data.renownBonus ?? 0);
  }

  getRenownPoints(): number {
    return Math.max(0, this.getTotalRenownEarned() - (this.data.renownSpent ?? 0));
  }

  awardBonusRenown(amount: number): void {
    this.data.renownBonus = (this.data.renownBonus ?? 0) + amount;
    this.persist();
  }

  buyRenownUpgrade(id: RenownUpgradeId): boolean {
    const def = RENOWN_UPGRADES.find((u) => u.id === id);
    if (!def) return false;
    const rank = this.getUpgradeRank(id);
    if (rank >= def.maxRank) return false;
    const cost = getUpgradeCost(def, rank);
    if (this.getRenownPoints() < cost) return false;

    this.data.renownSpent = (this.data.renownSpent ?? 0) + cost;
    this.data.renownUpgrades[id] = rank + 1;
    this.persist();
    this.emitToast({
      id: `upg_${id}_${Date.now()}`,
      kind: 'achievement',
      title: `Tavern Upgrade: ${def.name}`,
      subtitle: `Rank ${rank + 1} / ${def.maxRank} permanently active!`,
      accentColor: def.color,
    });
    return true;
  }

  respecRenownUpgrades(): void {
    if ((this.data.renownSpent ?? 0) === 0 && Object.keys(this.data.renownUpgrades ?? {}).length === 0) return;
    this.data.renownUpgrades = {};
    this.data.renownSpent = 0;
    this.persist();
    this.emitToast({
      id: `respec_${Date.now()}`,
      kind: 'achievement',
      title: 'Tavern Renown Refunded',
      subtitle: 'All Tavern upgrades reset — your full Guild Renown is ready to re-invest!',
      accentColor: '#5eead4',
    });
  }

  recordClassMark(classId: ClassId, mark: keyof ClassCompletionMarks): void {
    const cur = this.data.completionMarks[classId] ?? {};
    if (cur[mark]) return;
    cur[mark] = true;
    this.data.completionMarks[classId] = cur;

    const toasts: UnlockToast[] = [];
    if (mark === 'moltenCoreCleared') {
      const sigRelic = getClassUnlockRelic(classId);
      if (sigRelic && !this.data.unlockedRelics.includes(sigRelic.id)) {
        this.data.unlockedRelics.push(sigRelic.id);
        toasts.push({
          id: `rel_${sigRelic.id}_${Date.now()}`,
          kind: 'relic',
          title: `Legendary Unlocked: ${sigRelic.name}`,
          subtitle: `Added permanently to the global Relic drop pool!`,
          accentColor: sigRelic.color,
        });
      }
    }
    this.persist();
    toasts.forEach((t) => this.emitToast(t));
  }

  recordStat(key: keyof LifetimeStats, delta = 1): UnlockToast[] {
    if (
      key === 'deepestFloor' ||
      key === 'maxGoldHeldRun' ||
      key === 'oldGodDealsRun' ||
      key === 'maxHeartsRun'
    ) {
      this.data.stats[key] = Math.max(this.data.stats[key] ?? 0, delta);
    } else {
      this.data.stats[key] = (this.data.stats[key] ?? 0) + delta;
    }
    const toasts = this.evaluateProgression();
    this.persist();
    toasts.forEach((t) => this.emitToast(t));
    return toasts;
  }

  private unlockClass(classId: ClassId, toasts: UnlockToast[]): void {
    if (!this.data.unlockedClasses.includes(classId)) {
      this.data.unlockedClasses.push(classId);
      const cls = CLASS_MAP[classId];
      toasts.push({
        id: `cls_${classId}_${Date.now()}`,
        kind: 'class',
        title: cls.secret
          ? `SECRET CHAMPION UNLOCKED: ${cls.name.toUpperCase()}!`
          : `Class Unlocked: ${cls.name}`,
        subtitle: cls.secret
          ? `${cls.title} emerges from the shadow — now playable in the Hero Roster!`
          : `${cls.title} is now playable from the Hero Roster!`,
        accentColor: cls.color,
      });
    }
  }

  private evaluateProgression(): UnlockToast[] {
    const toasts: UnlockToast[] = [];
    let changed = true;

    while (changed) {
      changed = false;

      for (const ach of ACHIEVEMENTS) {
        if (this.data.completedAchievements.includes(ach.id)) continue;
        if (this.getMetricValue(ach.metric) >= ach.target) {
          this.data.completedAchievements.push(ach.id);
          changed = true;
          toasts.push({
            id: `ach_${ach.id}_${Date.now()}`,
            kind: 'achievement',
            title: `Achievement: ${ach.name}`,
            subtitle: ach.rewardText,
            accentColor: ach.hard ? '#e11d48' : '#f0b849',
          });
          if (ach.unlockClassId) {
            this.unlockClass(ach.unlockClassId, toasts);
          }
        }
      }

      for (const quest of QUESTS) {
        if (this.data.completedQuests.includes(quest.id)) continue;
        if (this.getMetricValue(quest.metric) >= quest.target) {
          this.data.completedQuests.push(quest.id);
          changed = true;
          toasts.push({
            id: `q_${quest.id}_${Date.now()}`,
            kind: 'quest',
            title: `Quest Complete: ${quest.title}`,
            subtitle: quest.rewardText,
            accentColor: '#5eead4',
          });
          if (quest.unlockClassId) {
            this.unlockClass(quest.unlockClassId, toasts);
          }
        }
      }
    }

    return toasts;
  }

  unlockClassicNineForPreview(): void {
    this.data.unlockedClasses = Array.from(
      new Set([
        ...this.data.unlockedClasses,
        ...CLASSES.filter((c) => !c.secret).map((c) => c.id),
      ])
    );
    this.persist();
    this.emitToast({
      id: `preview9_${Date.now()}`,
      kind: 'class',
      title: '9 Classic Heroes Unlocked',
      subtitle: 'All 9 Classic WoW classes unlocked (secret ??? remains hidden).',
      accentColor: '#f0b849',
    });
  }

  unlockAllIncludingSecret(): void {
    this.data.unlockedClasses = CLASSES.map((c) => c.id);
    this.persist();
    this.emitToast({
      id: `preview_all_${Date.now()}`,
      kind: 'class',
      title: 'All Heroes + Secret Kage Unlocked',
      subtitle: 'Full Preview Mode enabled — Kage is now revealed in the Roster!',
      accentColor: '#e11d48',
    });
  }

  resetProgress(): void {
    const preservedSettings: GameSettings = {
      ...this.data.settings,
      keybinds: { ...this.data.settings.keybinds },
    };
    this.data = createDefaultSave();
    this.data.settings = preservedSettings;
    this.clearMidRun();
    try {
      for (const k of LEGACY_KEYS) {
        localStorage.removeItem(k);
      }
    } catch {
      // ignore storage errors
    }
    this.persist();
    this.emitToast({
      id: `reset_all_${Date.now()}`,
      kind: 'system',
      title: 'All Progress Reset',
      subtitle: 'Heroes, Renown, Quests, Achievements, Codex & Saved Run wiped.',
      accentColor: '#ef4444',
    });
  }

  saveMidRun(snap: SavedRunSnapshot): void {
    try {
      localStorage.setItem(MIDRUN_KEY, JSON.stringify(snap));
    } catch {
      // ignore quota errors
    }
  }

  getMidRun(): SavedRunSnapshot | null {
    try {
      const raw = localStorage.getItem(MIDRUN_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedRunSnapshot;
      if (!parsed || parsed.version !== 1 || !parsed.runConfig) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  clearMidRun(): void {
    try {
      localStorage.removeItem(MIDRUN_KEY);
    } catch {
      // ignore
    }
  }
}

export const saveStore = new SaveStore();
