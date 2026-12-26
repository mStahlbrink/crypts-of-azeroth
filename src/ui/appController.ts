import { sfx } from '../audio/sfx';
import { CHALLENGES, CHALLENGE_MAP } from '../data/challenges';
import { CLASSES, CLASS_MAP } from '../data/classes';
import { CONSUMABLES, WEAPON_ENCHANTS } from '../data/consumables';
import { RAID_CURSES } from '../data/curses';
import { FACTIONS, getFactionStanding } from '../data/factions';
import { ALL_DUNGEON_FLOORS, DUNGEON_FLOORS } from '../data/floors';
import { ACTIVE_RELIC_ITEMS, getRelicById, PASSIVE_RELIC_ITEMS, RELIC_ITEMS } from '../data/items';
import { TRANSFORMATIONS } from '../data/transformations';
import { getRelicIconDataUrl } from '../game/itemSprites';
import {
  getUnlockedStartingBrews,
  getUnlockedStartingEnchants,
  PROFESSION_CRAFTS,
  PROFESSION_LIST,
  REAGENT_META,
} from '../data/professions';
import { ACHIEVEMENTS, QUESTS } from '../data/progression';
import { getDefaultRaceForClass, getRacesForClass, RACE_MAP } from '../data/races';
import { getUpgradeCost, RENOWN_CATEGORIES, RENOWN_UPGRADES } from '../data/renownUpgrades';
import { getSpecsForClass } from '../data/specs';
import { TRANSMOGS, TRANSMOG_MAP } from '../data/transmogs';
import { DungeonEngine, GRID_SIZE, type HudSnapshot } from '../game/dungeonEngine';
import { formatKeyCode, saveStore, type UnlockToast } from '../state/saveStore';
import { renderEffectsHtml, renderFriendlyBodyHtml, renderQualitativeHtml, renderStatTokensHtml } from '../utils/qualitativeText';
import type {
  ChallengeId,
  ClassDefinition,
  ClassId,
  ConsumableId,
  EnchantId,
  FactionId,
  KeybindAction,
  MythicAffixId,
  RaceId,
  RaidCurseId,
  ReagentId,
  RenownUpgradeId,
  RunConfig,
  RunDifficulty,
  SavedRunSnapshot,
  ScreenId,
  TransmogId,
} from '../types/game';
import { attachEmberOverlay } from './emberLayer';
import { renderSkillIconSvg } from './skillIcons';
import {
  isaacBossSkullSvg,
  isaacHeartSvg,
  isaacPickupSvg,
  isaacRoomBadgeSvg,
  isaacStatIconSvg,
  type IsaacRoomBadgeId,
} from './isaacHudIcons';
import {
  CHALLENGE_ICONS,
  CRAFT_ICONS,
  CURSE_ICONS,
  DIFFICULTY_ICONS,
  FACTION_ICONS,
  inlineIcon,
  PROFESSION_ICONS,
  RACE_ICONS,
  REAGENT_ICONS,
  RENOWN_UPGRADE_ICONS,
  wowIcon,
  type WowIconId,
} from './wowIcons';

type JournalTab =
  | 'tavern'
  | 'professions'
  | 'reputations'
  | 'challenges'
  | 'armory'
  | 'history'
  | 'quests'
  | 'achievements'
  | 'unlocks'
  | 'dungeons'
  | 'settings';

const MYSTERY_PORTRAIT = './assets/art/portrait-mystery.svg';

function getAffixesForKeystone(level: number): MythicAffixId[] {
  const list: MythicAffixId[] = ['sanguine'];
  if (level >= 4) list.push('volcanic');
  if (level >= 7) list.push('bolstering');
  if (level >= 9) list.push('tyrannical');
  return list;
}

export class AppController {
  private root: HTMLElement;
  private toastContainer: HTMLElement;
  private screen: ScreenId = 'title';
  private selectedClass: ClassId;
  private selectedRace: RaceId;
  private selectedTransmog: TransmogId;
  private selectedChallenge: ChallengeId | null = null;
  private journalTab: JournalTab = 'tavern';
  private confirmResetProgress = false;
  private listeningKeybind: KeybindAction | null = null;
  private keybindListener: ((e: KeyboardEvent) => void) | null = null;

  private runDifficulty: RunDifficulty = 'normal';
  private mythicLevel = 2;
  private selectedCurses: RaidCurseId[] = [];
  private customSeedInput = '';
  private pendingResumeSnapshot: SavedRunSnapshot | null = null;
  private launchTrainingMode = false;
  private codexFilter = 'all';

  private cleanupEmbers: (() => void) | null = null;
  private engine: DungeonEngine | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    const initData = saveStore.getData();
    this.selectedClass = initData.lastSelectedClass;
    const savedRace = initData.lastSelectedRace;
    const allowed = getRacesForClass(this.selectedClass);
    this.selectedRace = allowed.some((r) => r.id === savedRace) ? savedRace : getDefaultRaceForClass(this.selectedClass);
    const savedTransmog = initData.lastSelectedTransmog ?? 'default';
    this.selectedTransmog = TRANSMOG_MAP[savedTransmog]?.isUnlocked(initData) ? savedTransmog : 'default';

    this.toastContainer = document.createElement('div');
    this.toastContainer.className = 'toast-stack';
    document.body.appendChild(this.toastContainer);

    saveStore.onToast((toast) => this.showToast(toast));
    saveStore.subscribe(() => {
      if (this.screen !== 'playing') {
        this.render();
      }
    });

    this.render();
  }

  private isMaskedSecret(cls: ClassDefinition): boolean {
    return Boolean(cls.secret) && !saveStore.isClassUnlocked(cls.id);
  }

  private displayHeroName(cls: ClassDefinition): string {
    return this.isMaskedSecret(cls) ? '???' : cls.name;
  }

  private displayHeroPortrait(cls: ClassDefinition): string {
    return this.isMaskedSecret(cls) ? MYSTERY_PORTRAIT : cls.portrait;
  }

  private showToast(toast: UnlockToast): void {
    if (toast.kind === 'system') {
      sfx.click();
    } else {
      sfx.unlockFanfare();
    }
    const el = document.createElement('div');
    el.className = 'unlock-toast';
    el.style.setProperty('--toast-color', toast.accentColor);

    const icon =
      toast.kind === 'class'
        ? '🛡️'
        : toast.kind === 'quest'
        ? '📜'
        : toast.kind === 'relic'
        ? '💎'
        : toast.kind === 'system'
        ? '⚠️'
        : '🏆';

    el.innerHTML = `
      <div class="toast-emblem">${icon}</div>
      <div class="toast-copy">
        <div class="toast-title">${this.escapeHtml(toast.title)}</div>
        <div class="toast-sub">${this.escapeHtml(toast.subtitle)}</div>
      </div>
    `;

    this.toastContainer.appendChild(el);
    window.setTimeout(() => {
      el.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(-10px)';
      window.setTimeout(() => el.remove(), 360);
    }, 4500);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private teardownCurrent(): void {
    if (this.cleanupEmbers) {
      this.cleanupEmbers();
      this.cleanupEmbers = null;
    }
    if (this.keybindListener) {
      window.removeEventListener('keydown', this.keybindListener);
      this.keybindListener = null;
      this.listeningKeybind = null;
    }
    if (this.engine) {
      this.engine.destroy();
      this.engine = null;
    }
  }

  private navigate(screen: ScreenId, tab?: JournalTab): void {
    sfx.click();
    this.confirmResetProgress = false;
    if (tab) this.journalTab = tab;
    this.screen = screen;
    this.render();
  }

  private performFullProgressReset(): void {
    this.confirmResetProgress = false;
    this.selectedClass = 'warrior';
    this.selectedRace = getDefaultRaceForClass('warrior');
    this.selectedTransmog = 'default';
    this.selectedChallenge = null;
    this.selectedCurses = [];
    this.customSeedInput = '';
    this.runDifficulty = 'normal';
    this.mythicLevel = 2;
    this.pendingResumeSnapshot = null;
    this.launchTrainingMode = false;
    saveStore.resetProgress();
  }

  private buildRunConfig(classId: ClassId): RunConfig {
    const data = saveStore.getData();
    const allowed = getRacesForClass(classId);
    const raceId = allowed.some((r) => r.id === this.selectedRace)
      ? this.selectedRace
      : getDefaultRaceForClass(classId);
    const transmogId = TRANSMOG_MAP[this.selectedTransmog]?.isUnlocked(data) ? this.selectedTransmog : 'default';
    if (this.launchTrainingMode) {
      return {
        classId,
        raceId,
        transmogId,
        difficulty: 'normal',
        mythicLevel: 0,
        affixes: [],
        trainingMode: true,
      };
    }
    if (this.selectedChallenge) {
      return {
        classId,
        raceId,
        transmogId,
        difficulty: 'normal',
        mythicLevel: 0,
        affixes: [],
        challengeId: this.selectedChallenge,
      };
    }
    return {
      classId,
      raceId,
      transmogId,
      difficulty: this.runDifficulty,
      mythicLevel: this.runDifficulty === 'mythic' ? this.mythicLevel : 0,
      affixes: this.runDifficulty === 'mythic' ? getAffixesForKeystone(this.mythicLevel) : [],
      curses: [...this.selectedCurses],
      customSeed: this.customSeedInput.trim() ? this.customSeedInput.trim().toUpperCase() : undefined,
    };
  }

  private startRun(classId: ClassId, training = false): void {
    if (!saveStore.isClassUnlocked(classId)) {
      sfx.locked();
      return;
    }
    this.pendingResumeSnapshot = null;
    this.launchTrainingMode = training;
    saveStore.setLastSelectedClass(classId);
    this.selectedClass = classId;
    sfx.startRun();
    this.screen = 'playing';
    this.render();
  }

  private continueSavedRun(snap: SavedRunSnapshot): void {
    this.pendingResumeSnapshot = snap;
    this.launchTrainingMode = false;
    this.selectedClass = snap.runConfig.classId;
    this.selectedRace = snap.runConfig.raceId;
    this.selectedTransmog = snap.runConfig.transmogId;
    sfx.startRun();
    this.screen = 'playing';
    this.render();
  }

  private render(): void {
    this.teardownCurrent();
    switch (this.screen) {
      case 'title':
        this.renderTitleScreen();
        break;
      case 'class_select':
        this.renderClassSelect();
        break;
      case 'progression':
        this.renderProgressionJournal();
        break;
      case 'playing':
        this.renderGameplayScreen();
        break;
    }
  }

  private mountEmbers(): void {
    const canvas = this.root.querySelector<HTMLCanvasElement>('.ember-canvas');
    if (canvas) this.cleanupEmbers = attachEmberOverlay(canvas);
  }

  private renderMarksHtml(classId: ClassId): string {
    const m = saveStore.getClassMarks(classId);
    return `
      <div class="marks-row" title="Completion Marks: Floor I, Molten Core, Hitless Boss, Gurubashi Boss Rush, Secret Naxxramas, Heroic/Mythic">
        <span class="mark-stamp ${m.shadowfangCleared ? 'earned' : ''}">I</span>
        <span class="mark-stamp ${m.moltenCoreCleared ? 'earned' : ''}">VIII</span>
        <span class="mark-stamp ${m.hitlessBoss ? 'earned' : ''}">0-HIT</span>
        <span class="mark-stamp ${m.bossRushCleared ? 'earned' : ''}">BR</span>
        <span class="mark-stamp ${m.naxxramasCleared ? 'earned secret-mark' : ''}">IX</span>
        <span class="mark-stamp ${m.mythicCleared ? 'earned' : ''}">M+</span>
      </div>
    `;
  }

  /* ==================== TITLE SCREEN ==================== */

  private renderTitleScreen(): void {
    const data = saveStore.getData();
    const activeHero = CLASS_MAP[data.lastSelectedClass] ?? CLASSES[0];
    const classicUnlocked = data.unlockedClasses.filter((id) => !CLASS_MAP[id]?.secret).length;
    const kageUnlocked = saveStore.isClassUnlocked('kage');
    const heroBadge = kageUnlocked ? `${data.unlockedClasses.length}/10` : `${classicUnlocked}/9 + ???`;
    const renown = saveStore.getRenownPoints();
    const mats = saveStore.getMaterials();
    const totalMats = (mats.thoriumOre ?? 0) + (mats.blackLotus ?? 0) + (mats.arcaneDust ?? 0);
    const deepest = DUNGEON_FLOORS[Math.min(DUNGEON_FLOORS.length - 1, Math.max(0, data.stats.deepestFloor - 1))];
    const savedRun = saveStore.getMidRun();
    const savedHero = savedRun ? CLASS_MAP[savedRun.runConfig.classId] : null;
    const craftsDone = (data.professionUnlocks ?? []).length;

    this.root.innerHTML = `
      <div class="screen-shell">
        <div class="backdrop-layer"></div>
        <div class="backdrop-vignette"></div>
        <canvas class="ember-canvas"></canvas>
        <div class="screen-content">
          <div class="title-layout">
            <div class="title-column">
              <div class="crest-tag">
                <span class="crest-dot"></span>
                <span>CLASSIC WOW ROGUELIKE · 8 DUNGEONS + ENDGAME RAIDS</span>
              </div>
              <h1 class="game-title">Crypts of<br/>Azeroth</h1>
              <p class="game-subtitle">
                Delve into Classic Azeroth dungeons, master 30 WoW specs, forge permanent crafts, and conquer Raid Superbosses.
              </p>

              <nav class="menu-nav-clean">
                <div class="menu-primary-stack">
                  ${
                    savedRun && savedHero
                      ? `<button class="menu-hero-cta continue-btn" data-action="continue-run">
                          <img class="pixel-art menu-cta-portrait" src="${savedHero.portrait}" alt="${this.escapeHtml(savedHero.name)}" style="border-color:${savedHero.color}" />
                          <div class="menu-cta-copy">
                            <span class="menu-btn-label">Continue Run · ${this.escapeHtml(savedHero.name)}</span>
                            <span class="menu-cta-sub">Floor ${savedRun.floorIndex + 1} · Resume Descent</span>
                          </div>
                          ${wowIcon('play_arrow', '#5eead4', 'sm')}
                        </button>`
                      : ''
                  }
                  <button class="menu-hero-cta ${savedRun ? '' : 'primary'}" data-action="play">
                    ${wowIcon('portal', '#f0b849', 'md')}
                    <div class="menu-cta-copy">
                      <span class="menu-btn-label">Enter the Crypts</span>
                      <span class="menu-cta-sub">Choose Hero, Difficulty, Curses &amp; Seed</span>
                    </div>
                    <span class="menu-btn-meta">PLAY ▶</span>
                  </button>
                </div>

                <div class="main-selection-grid">
                  <button class="menu-tile-btn" data-action="tavern" style="--tile-col:#f0b849;">
                    ${wowIcon('tavern_mug', '#f0b849', 'md')}
                    <div class="menu-tile-copy">
                      <strong>Renown Tavern</strong>
                      <span>${renown} Renown</span>
                    </div>
                  </button>
                  <button class="menu-tile-btn" data-action="professions" style="--tile-col:#f97316;">
                    ${wowIcon('anvil', '#f97316', 'md')}
                    <div class="menu-tile-copy">
                      <strong>Professions Hall</strong>
                      <span>${craftsDone}/${PROFESSION_CRAFTS.length} · ${totalMats} Mats</span>
                    </div>
                  </button>
                  <button class="menu-tile-btn" data-action="challenges" style="--tile-col:#ef4444;">
                    ${wowIcon('swords', '#ef4444', 'md')}
                    <div class="menu-tile-copy">
                      <strong>Challenge Runs</strong>
                      <span>${(data.completedChallenges ?? []).length}/${CHALLENGES.length} Cleared</span>
                    </div>
                  </button>
                  <button class="menu-tile-btn" data-action="training" style="--tile-col:#38bdf8;">
                    ${wowIcon('target_dummy', '#38bdf8', 'md')}
                    <div class="menu-tile-copy">
                      <strong>Training Grounds</strong>
                      <span>DPS · Specs · Parry</span>
                    </div>
                  </button>
                  <button class="menu-tile-btn" data-action="quests" style="--tile-col:#c084fc;">
                    ${wowIcon('book', '#c084fc', 'md')}
                    <div class="menu-tile-copy">
                      <strong>Guild Journal</strong>
                      <span>${data.completedAchievements.length}/${ACHIEVEMENTS.length} Feats · Rep</span>
                    </div>
                  </button>
                  <button class="menu-tile-btn" data-action="settings" style="--tile-col:#94a3b8;">
                    ${wowIcon('gear', '#94a3b8', 'md')}
                    <div class="menu-tile-copy">
                      <strong>Settings</strong>
                      <span>Audio · Keys · Save</span>
                    </div>
                  </button>
                </div>
              </nav>
            </div>

            <div class="quick-hero-card">
              <img class="pixel-art" src="${this.displayHeroPortrait(activeHero)}" alt="${this.escapeHtml(activeHero.name)}" style="border-color: ${activeHero.color}" />
              <div class="quick-hero-meta">
                <span class="quick-hero-kicker">Active Champion</span>
                <span class="quick-hero-name" style="color: ${activeHero.color}">${this.escapeHtml(activeHero.name)}</span>
                <span class="quick-hero-sub">${this.escapeHtml(activeHero.title)}</span>
                ${this.renderMarksHtml(activeHero.id)}
                <button class="subtle-btn" data-action="play" style="margin-top:8px; width:100%; border-color:${activeHero.color}; color:${activeHero.color};">SWITCH HERO ▶</button>
              </div>
            </div>
          </div>

          <footer class="title-footer-bar">
            <div class="footer-pills">
              <span class="footer-pill">${inlineIcon('shield_hero', '#f0b849', 13)} HEROES <strong>${heroBadge}</strong></span>
              <span class="footer-pill">${inlineIcon('dungeon_gate', '#5eead4', 13)} DEEPEST <strong>${deepest.roman} · ${this.escapeHtml(deepest.name.toUpperCase())}</strong></span>
              <span class="footer-pill">${inlineIcon('tavern_mug', '#facc15', 13)} RENOWN <strong>${renown}</strong></span>
              <span class="footer-pill">${inlineIcon('ore_chunk', '#38bdf8', 13)} <strong>${mats.thoriumOre ?? 0}</strong> ${inlineIcon('black_lotus', '#4ade80', 13)} <strong>${mats.blackLotus ?? 0}</strong> ${inlineIcon('arcane_dust', '#c084fc', 13)} <strong>${mats.arcaneDust ?? 0}</strong></span>
            </div>
            <div class="footer-keycaps">
              <span><b>WASD</b> Move</span>
              <span><b>SHIFT</b> Dash</span>
              <span><b>F</b> Interact</span>
              <span><b>SPACE</b> Skill</span>
              <span><b>Q</b> Bomb</span>
            </div>
          </footer>
        </div>
      </div>
    `;

    this.mountEmbers();

    this.root.querySelector('[data-action="continue-run"]')?.addEventListener('click', () => {
      if (savedRun) this.continueSavedRun(savedRun);
    });
    this.root.querySelectorAll('[data-action="play"]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedChallenge = null;
        this.navigate('class_select');
      });
    });
    this.root.querySelector('[data-action="challenges"]')?.addEventListener('click', () => {
      this.navigate('progression', 'challenges');
    });
    this.root.querySelector('[data-action="training"]')?.addEventListener('click', () => {
      this.selectedChallenge = null;
      this.startRun(activeHero.id, true);
    });
    this.root.querySelector('[data-action="tavern"]')?.addEventListener('click', () => {
      this.navigate('progression', 'tavern');
    });
    this.root.querySelector('[data-action="professions"]')?.addEventListener('click', () => {
      this.navigate('progression', 'professions');
    });
    this.root.querySelector('[data-action="quests"]')?.addEventListener('click', () => {
      this.navigate('progression', 'reputations');
    });
    this.root.querySelector('[data-action="settings"]')?.addEventListener('click', () => {
      this.navigate('progression', 'settings');
    });
  }

  /* ==================== CLASS SELECT SCREEN ==================== */

  private renderClassSelect(): void {
    const data = saveStore.getData();
    const cls = CLASS_MAP[this.selectedClass] ?? CLASSES[0];
    const isUnlocked = saveStore.isClassUnlocked(cls.id);
    const masked = this.isMaskedSecret(cls);

    const classicClasses = CLASSES.filter((c) => !c.secret);
    const secretHero = CLASSES.find((c) => c.secret)!;
    const secretUnlocked = saveStore.isClassUnlocked(secretHero.id);
    const kageProgress = saveStore.getMetricValue('kageChallenge');
    const specs = getSpecsForClass(cls.id);
    const allowedRaces = getRacesForClass(cls.id);
    if (!allowedRaces.some((r) => r.id === this.selectedRace)) {
      this.selectedRace = getDefaultRaceForClass(cls.id);
    }
    const activeRace = RACE_MAP[this.selectedRace];
    if (!TRANSMOG_MAP[this.selectedTransmog]?.isUnlocked(data)) {
      this.selectedTransmog = 'default';
    }
    const activeTransmog = TRANSMOG_MAP[this.selectedTransmog];
    const activeChallenge = this.selectedChallenge ? CHALLENGE_MAP[this.selectedChallenge] : null;

    const tilesHtml = classicClasses
      .map((item) => {
        const unlocked = saveStore.isClassUnlocked(item.id);
        const selected = item.id === cls.id;
        const marks = saveStore.getClassMarks(item.id);
        const markCount = Object.values(marks).filter(Boolean).length;
        return `
          <button
            class="class-tile ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
            data-class-id="${item.id}"
            style="--class-color: ${item.color}; --class-glow: ${item.glowColor}"
          >
            <div class="class-tile-art">
              <img class="pixel-art" src="${item.portrait}" alt="${this.escapeHtml(item.name)}" />
              ${
                unlocked
                  ? ''
                  : `<div class="lock-overlay">
                      <div class="lock-badge">🔒</div>
                      <span class="lock-label">LOCKED</span>
                    </div>`
              }
            </div>
            <div class="class-tile-footer">
              <span class="class-tile-name">${this.escapeHtml(item.name)}</span>
              <span class="class-tile-state">${unlocked ? (markCount > 0 ? `★${markCount}/5` : 'READY') : 'LOCKED'}</span>
            </div>
          </button>
        `;
      })
      .join('');

    const dmgPct = Math.min(100, Math.round((cls.stats.damage / 4.2) * 100));
    const spdPct = Math.min(100, Math.round(((cls.stats.moveSpeed - 170) / 100) * 100));
    const ratePct = Math.min(100, Math.round(((0.54 - cls.stats.fireDelay) / 0.36) * 100));
    const vitPct = Math.min(100, Math.round((cls.stats.maxHearts / 4) * 100));

    const dossierBodyHtml = masked
      ? `
        <div class="dossier-hero-top">
          <div class="dossier-portrait-frame" style="border-color:#e11d48">
            <img class="pixel-art" src="${MYSTERY_PORTRAIT}" alt="???" />
          </div>
          <div class="dossier-identity">
            <span class="dossier-role-pill" style="border-color:#e11d48; color:#fb7185">SECRET CHAMPION</span>
            <div class="dossier-name" style="color:#fb7185">???</div>
            <div class="dossier-title">Enigma of the Volcanic Core</div>
            <p class="dossier-lore">Whispers in the deepest vaults speak of a shadow that walks unscathed through fire and bone...</p>
          </div>
        </div>

        <div class="unlock-callout" style="border-color:#e11d48; background:rgba(68,14,32,0.58);">
          <strong>🌑 HARD SECRET ACHIEVEMENT (${kageProgress} / 3)</strong>
          <span>${this.escapeHtml(cls.unlockRequirement?.label ?? '')}</span>
          <div class="prog-checklist" style="margin-top:6px;">
            <span class="prog-check-chip ${data.stats.moltenCoreClears >= 1 ? 'met' : ''}">
              ${data.stats.moltenCoreClears >= 1 ? '✓' : '○'} Molten Core (Floor VIII)
            </span>
            <span class="prog-check-chip ${data.stats.naxxramasClears >= 1 ? 'met' : ''}">
              ${data.stats.naxxramasClears >= 1 ? '✓' : '○'} Floor IX Raid Clear
            </span>
            <span class="prog-check-chip ${data.stats.flawlessBosses >= 3 ? 'met' : ''}">
              ${data.stats.flawlessBosses >= 3 ? '✓' : '○'} 3 Hitless Boss Kills (${Math.min(3, data.stats.flawlessBosses)}/3)
            </span>
          </div>
        </div>

        <div class="ability-stack">
          <div class="ability-card" style="border-left-color:#e11d48">
            <div class="ability-card-head">
              <span class="ability-card-name">???</span>
              <span class="ability-key">SEALED</span>
            </div>
            <p>Complete Phantom of the Core to reveal this champion’s true name, artwork, specs, and forbidden shadow arts.</p>
          </div>
        </div>
      `
      : `
        <div class="dossier-hero-top">
          <div class="dossier-portrait-frame ${isUnlocked ? '' : 'locked'}">
            <img class="pixel-art" src="${cls.portrait}" alt="${this.escapeHtml(cls.name)}" />
          </div>
          <div class="dossier-identity">
            <span class="dossier-role-pill">${this.escapeHtml(cls.role)}</span>
            <div class="dossier-name">${this.escapeHtml(cls.name)}</div>
            <div class="dossier-title">${this.escapeHtml(cls.title)}</div>
            ${this.renderMarksHtml(cls.id)}
          </div>
        </div>

        ${
          !isUnlocked && cls.unlockRequirement
            ? `<div class="unlock-callout">
                <strong>🔒 Unlock Requirement</strong>
                <span>${this.escapeHtml(cls.unlockRequirement.label)}</span>
              </div>`
            : ''
        }

        <div class="stats-grid">
          <div class="stat-row">
            <div class="stat-label-line"><span>VITALITY</span><strong>${'♥'.repeat(cls.stats.maxHearts)}${cls.stats.startingSoulHearts ? ` +${cls.stats.startingSoulHearts / 2}🛡` : ''}</strong></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${vitPct}%; background:#ef4444"></div></div>
          </div>
          <div class="stat-row">
            <div class="stat-label-line"><span>POWER</span><strong>${cls.stats.damage.toFixed(1)}</strong></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${dmgPct}%"></div></div>
          </div>
          <div class="stat-row">
            <div class="stat-label-line"><span>SPEED</span><strong>${cls.stats.moveSpeed}</strong></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${spdPct}%; background:#46e0d6"></div></div>
          </div>
          <div class="stat-row">
            <div class="stat-label-line"><span>CADENCE</span><strong>${(1 / cls.stats.fireDelay).toFixed(1)}/s</strong></div>
            <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${ratePct}%; background:#a78bfa"></div></div>
          </div>
        </div>

        <div class="ability-stack">
          <div class="ability-card">
            <div class="ability-card-head">
              <span class="ability-card-name">${inlineIcon('star_skill', cls.color, 14)} ${this.escapeHtml(cls.mechanic.name)}</span>
              <span class="ability-key">CLASS MECHANIC</span>
            </div>
            <p>${this.escapeHtml(cls.mechanic.description)}</p>
          </div>
          <div class="ability-card">
            <div class="ability-card-head">
              <span class="ability-card-name">${inlineIcon('book', '#5eead4', 14)} Floor II Specs: ${specs.map((s) => this.escapeHtml(s.name)).join(' / ')}</span>
              <span class="ability-key">SPECIALIZATIONS</span>
            </div>
            <p>${specs.map((s) => `<b>${this.escapeHtml(s.name)}:</b> ${this.escapeHtml(s.subtitle)}`).join(' · ')}</p>
          </div>
        </div>
      `;

    const affixes = this.runDifficulty === 'mythic' ? getAffixesForKeystone(this.mythicLevel) : [];

    this.root.innerHTML = `
      <div class="screen-shell">
        <div class="backdrop-layer dimmed"></div>
        <div class="backdrop-vignette"></div>
        <canvas class="ember-canvas"></canvas>
        <div class="screen-content">
          <header class="sub-header">
            <div class="sub-header-left">
              <button class="back-btn" data-action="back">◀ MAIN MENU</button>
              <h1 class="sub-title">Select Champion &amp; Mode</h1>
            </div>
            <div style="display:flex; gap:10px; align-items:center;">
              <span class="header-stat-badge">RENOWN: ${saveStore.getRenownPoints()}</span>
              <button class="subtle-btn" data-action="launch-training" ${isUnlocked ? '' : 'disabled'} style="border-color:#5eead4; color:#5eead4;">TRAINING DUMMY</button>
              <button class="subtle-btn" data-action="open-tavern">RENOWN TAVERN</button>
            </div>
          </header>

          <main class="roster-layout">
            <section class="roster-grid-panel">
              <div class="panel-heading">
                <h2>Classic Azeroth Roster</h2>
                <span>9 CLASSIC + 1 SECRET</span>
              </div>
              <div class="class-grid">
                ${tilesHtml}
              </div>
              <div class="secret-slot-wrap">
                <button
                  class="secret-banner-tile ${cls.id === secretHero.id ? 'selected' : ''}"
                  data-class-id="${secretHero.id}"
                >
                  <img class="pixel-art" src="${this.displayHeroPortrait(secretHero)}" alt="${this.displayHeroName(secretHero)}" />
                  <div class="secret-banner-copy">
                    <span class="secret-banner-kicker">${secretUnlocked ? 'SECRET CHAMPION UNLOCKED' : `SECRET CHAMPION · HARD ACHIEVEMENT (${kageProgress}/3)`}</span>
                    <span class="secret-banner-name">${secretUnlocked ? 'Kage — Phantom of the Eclipse' : '???'}</span>
                    <span class="secret-banner-sub">${
                      secretUnlocked
                        ? 'Eclipse Ronin / Void Phantom / Blood Moon · Shadow Clone & Blink'
                        : 'Clear Molten Core, Floor IX Raid & 3 Hitless Bosses to reveal'
                    }</span>
                  </div>
                  <span class="prog-pill" style="border-color:#e11d48; color:#fda4af;">${secretUnlocked ? 'READY' : '???'}</span>
                </button>
              </div>
            </section>

            <aside class="dossier-panel" style="--class-color: ${cls.color}; --class-glow: ${cls.glowColor}">
              <div class="panel-heading">
                <h2>Champion Dossier</h2>
                <span>${isUnlocked ? 'READY FOR DESCENT' : masked ? 'SEALED SECRET' : 'LOCKED CLASS'}</span>
              </div>

              <div class="dossier-scroll">
                ${dossierBodyHtml}
              </div>

              <div class="mode-bar">
                ${
                  !masked
                    ? `<div class="race-picker-row">
                        <span class="race-picker-label">RACE:</span>
                        ${allowedRaces
                          .map(
                            (r) =>
                              `<button class="mode-pill ${this.selectedRace === r.id ? 'active' : ''}" data-race-id="${r.id}" style="${this.selectedRace === r.id ? `border-color:${r.color}; color:${r.color};` : ''}">${inlineIcon(RACE_ICONS[r.id], r.color, 13)} ${this.escapeHtml(r.name.toUpperCase())}</button>`
                          )
                          .join('')}
                      </div>
                      <div class="race-trait-line" style="color:${activeRace.color}">
                        ${inlineIcon(RACE_ICONS[activeRace.id], activeRace.color, 13)} <b>${this.escapeHtml(activeRace.traitName)}:</b> ${this.escapeHtml(activeRace.description)}
                      </div>
                      <div class="race-picker-row transmog-picker-row">
                        <span class="race-picker-label">TRANSMOG:</span>
                        ${TRANSMOGS.map((tm) => {
                          const tmUnlocked = tm.isUnlocked(data);
                          const active = this.selectedTransmog === tm.id;
                          return `<button class="mode-pill transmog-pill ${active ? 'active' : ''} ${tmUnlocked ? '' : 'locked-pill'}" data-transmog-id="${tm.id}" ${tmUnlocked ? '' : 'disabled'} title="${this.escapeHtml(tmUnlocked ? tm.description : tm.unlockHint)}" style="${active ? `border-color:${tm.color}; color:${tm.color};` : ''}">
                            <span class="tm-swatch" style="background:${tm.color}"></span>${tmUnlocked ? this.escapeHtml(tm.name.split(' ')[0].toUpperCase()) : `🔒 ${this.escapeHtml(tm.name.split(' ')[0].toUpperCase())}`}
                          </button>`;
                        }).join('')}
                      </div>
                      <div class="race-trait-line" style="color:${activeTransmog.color}; font-size:12px;">
                        <b>Wardrobe: ${this.escapeHtml(activeTransmog.name)}</b> — ${this.escapeHtml(activeTransmog.description)}
                      </div>`
                    : ''
                }
                ${
                  activeChallenge
                    ? `<div class="challenge-active-banner" style="border-color:${activeChallenge.color}">
                        <div>
                          <span class="challenge-badge-pill" style="border-color:${activeChallenge.color}; color:${activeChallenge.color}">CHALLENGE: ${this.escapeHtml(activeChallenge.badge)}</span>
                          <strong style="color:${activeChallenge.color}; margin-left:6px;">${this.escapeHtml(activeChallenge.name)}</strong>
                          <div style="font-size:12px; color:#cbd5e1; margin-top:2px;">${this.escapeHtml(activeChallenge.description)} (+${activeChallenge.rewardRenown} Renown)</div>
                        </div>
                        <button class="subtle-btn" data-clear-challenge="1">EXIT CHALLENGE</button>
                      </div>`
                    : `<div class="mode-pills">
                        <button class="mode-pill ${this.runDifficulty === 'normal' ? 'active' : ''}" data-diff="normal">${inlineIcon(DIFFICULTY_ICONS.normal, '#f0b849', 13)} NORMAL</button>
                        <button class="mode-pill ${this.runDifficulty === 'heroic' ? 'active' : ''}" data-diff="heroic">${inlineIcon(DIFFICULTY_ICONS.heroic, '#f97316', 13)} HEROIC (+32%)</button>
                        <button class="mode-pill mythic ${this.runDifficulty === 'mythic' ? 'active' : ''}" data-diff="mythic">${inlineIcon(DIFFICULTY_ICONS.mythic, '#c084fc', 13)} MYTHIC +${this.mythicLevel}</button>
                        <button class="mode-pill boss-rush ${this.runDifficulty === 'boss_rush' ? 'active' : ''}" data-diff="boss_rush">${inlineIcon(DIFFICULTY_ICONS.boss_rush, '#ef4444', 13)} BOSS RUSH</button>
                        ${
                          this.runDifficulty === 'mythic'
                            ? `<button class="mode-pill" data-keystone="-1">−</button><button class="mode-pill" data-keystone="1">+</button>`
                            : ''
                        }
                        <button class="mode-pill" data-open-challenges="1" style="border-color:#f97316; color:#fdba74;">${inlineIcon('swords', '#fb923c', 13)} CHALLENGES (${(data.completedChallenges ?? []).length}/6)</button>
                      </div>
                      <div class="race-picker-row curse-picker-row">
                        <span class="race-picker-label">CURSES${this.selectedCurses.length > 0 ? ` (+${this.selectedCurses.length * 20}% RENOWN)` : ''}:</span>
                        ${RAID_CURSES.map((cu) => {
                          const on = this.selectedCurses.includes(cu.id);
                          return `<button class="mode-pill curse-pill ${on ? 'active' : ''}" data-curse-id="${cu.id}" title="${this.escapeHtml(cu.name)}: ${this.escapeHtml(cu.description)} (+20% Renown)" style="${on ? `border-color:${cu.color}; color:${cu.color}; background:rgba(127,29,29,0.28);` : ''}">${inlineIcon(CURSE_ICONS[cu.id], on ? cu.color : '#94a3b8', 12)} ${this.escapeHtml(cu.shortName)}</button>`;
                        }).join('')}
                      </div>
                      <div class="seed-input-row">
                        <span class="race-picker-label">SEED:</span>
                        <input class="seed-input" type="text" maxlength="20" placeholder="AUTO RANDOM SEED (OR PASTE SEED)" value="${this.escapeHtml(this.customSeedInput)}" data-seed-input="1" />
                      </div>`
                }
                ${
                  !activeChallenge && affixes.length > 0
                    ? `<div class="affix-strip"><span>AFFIXES:</span>${affixes.map((a) => `<span class="affix-chip">${a.toUpperCase()}</span>`).join('')}</div>`
                    : !activeChallenge && this.runDifficulty === 'boss_rush'
                    ? `<div class="affix-strip"><span class="affix-chip" style="border-color:#f97316; color:#fed7aa;">BLACKROCK GAUNTLET: START WITH SPEC + 2 RELICS · 9 BOSSES BACK-TO-BACK</span></div>`
                    : ''
                }
              </div>

              <div class="dossier-actions">
                <button class="cta-enter-btn" data-action="enter" ${isUnlocked ? '' : 'disabled'}>
                  ${
                    isUnlocked
                      ? activeChallenge
                        ? `Launch ${this.escapeHtml(activeChallenge.name)} (${this.escapeHtml(cls.name)})`
                        : `Descend as ${this.escapeHtml(activeRace.name)} ${this.escapeHtml(cls.name)} (${this.runDifficulty === 'mythic' ? `M+${this.mythicLevel}` : this.runDifficulty === 'boss_rush' ? 'BOSS RUSH' : this.runDifficulty.toUpperCase()})`
                      : masked
                      ? 'Complete Phantom of the Core to Unlock ???'
                      : `Unlock ${this.escapeHtml(cls.name)} First`
                  }
                </button>
              </div>
            </aside>
          </main>
        </div>
      </div>
    `;

    this.mountEmbers();

    this.root.querySelector('[data-action="back"]')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelector('[data-action="launch-training"]')?.addEventListener('click', () => this.startRun(cls.id, true));
    this.root.querySelector('[data-action="open-tavern"]')?.addEventListener('click', () => this.navigate('progression', 'tavern'));
    this.root.querySelector('[data-action="enter"]')?.addEventListener('click', () => this.startRun(cls.id));

    this.root.querySelectorAll<HTMLButtonElement>('[data-curse-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        const id = btn.dataset.curseId as RaidCurseId;
        if (this.selectedCurses.includes(id)) {
          this.selectedCurses = this.selectedCurses.filter((c) => c !== id);
        } else {
          this.selectedCurses = [...this.selectedCurses, id];
        }
        this.renderClassSelect();
      });
    });

    this.root.querySelector<HTMLInputElement>('[data-seed-input]')?.addEventListener('input', (e) => {
      this.customSeedInput = (e.target as HTMLInputElement).value;
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-race-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.selectedRace = btn.dataset.raceId as RaceId;
        saveStore.setLastSelectedRace(this.selectedRace);
        this.renderClassSelect();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-transmog-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tmId = btn.dataset.transmogId as TransmogId;
        if (!TRANSMOG_MAP[tmId]?.isUnlocked(saveStore.getData())) {
          sfx.locked();
          return;
        }
        sfx.click();
        this.selectedTransmog = tmId;
        saveStore.setLastSelectedTransmog(tmId);
        this.renderClassSelect();
      });
    });

    this.root.querySelector('[data-clear-challenge]')?.addEventListener('click', () => {
      sfx.click();
      this.selectedChallenge = null;
      this.renderClassSelect();
    });

    this.root.querySelector('[data-open-challenges]')?.addEventListener('click', () => {
      this.navigate('progression', 'challenges');
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.runDifficulty = btn.dataset.diff as RunDifficulty;
        this.renderClassSelect();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-keystone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.mythicLevel = Math.max(2, Math.min(10, this.mythicLevel + Number(btn.dataset.keystone)));
        this.renderClassSelect();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-class-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.classId as ClassId;
        this.selectedClass = id;
        if (saveStore.isClassUnlocked(id)) {
          saveStore.setLastSelectedClass(id);
          sfx.click();
        } else {
          sfx.hover();
        }
        this.renderClassSelect();
      });
    });
  }

  /* ==================== PROGRESSION JOURNAL & RENOWN TAVERN ==================== */

  private renderProgressionJournal(): void {
    const data = saveStore.getData();
    const renown = saveStore.getRenownPoints();
    const secretUnlocked = saveStore.isClassUnlocked('kage');

    let bodyHtml = '';

    if (this.journalTab === 'tavern') {
      const totalRanks = RENOWN_UPGRADES.reduce((sum, u) => sum + u.maxRank, 0);
      const ownedRanks = RENOWN_UPGRADES.reduce((sum, u) => sum + saveStore.getUpgradeRank(u.id), 0);
      const spent = data.renownSpent ?? 0;

      bodyHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div style="font-size:15px; color:#cbd5e1;">
            Spend <strong>Guild Renown</strong> (${renown} available · ${ownedRanks}/${totalRanks} total ranks unlocked) across 18 permanent upgrades. Earn Renown from Boss kills (4–7), Clears &amp; Feats!
          </div>
          ${
            spent > 0
              ? `<button class="subtle-btn" data-action="respec-tavern" style="border-color:#5eead4; color:#5eead4;">REFUND ALL RENOWN (+${spent})</button>`
              : ''
          }
        </div>
        ${RENOWN_CATEGORIES.map((cat) => {
          const catUpgrades = RENOWN_UPGRADES.filter((u) => u.category === cat.id);
          const catOwned = catUpgrades.reduce((s, u) => s + saveStore.getUpgradeRank(u.id), 0);
          const catMax = catUpgrades.reduce((s, u) => s + u.maxRank, 0);
          const catIcon: WowIconId =
            cat.id === 'combat'
              ? 'swords'
              : cat.id === 'survival'
              ? 'arcane_shield'
              : cat.id === 'loot'
              ? 'coin_purse'
              : 'star_skill';
          return `
            <h3 class="codex-section-title icon-section-title" style="color:${cat.color}; margin-top:16px;">
              ${inlineIcon(catIcon, cat.color, 16)}
              <span>${this.escapeHtml(cat.label)} (${catOwned} / ${catMax} Ranks)</span>
            </h3>
            <div class="cards-grid" style="margin-bottom:8px;">
              ${catUpgrades
                .map((u) => {
                  const rank = saveStore.getUpgradeRank(u.id);
                  const maxed = rank >= u.maxRank;
                  const cost = getUpgradeCost(u, rank);
                  const canBuy = !maxed && renown >= cost;
                  return `
                    <article class="prog-card ${maxed ? 'done' : ''}" style="border-left: 3px solid ${u.color}">
                      <div class="prog-card-head">
                        <div class="card-title-with-icon">
                          ${wowIcon(RENOWN_UPGRADE_ICONS[u.id], u.color, 'md')}
                          <div>
                            <div class="prog-card-giver" style="color:${u.color}">RANK ${rank} / ${u.maxRank}</div>
                            <div class="prog-card-title">${this.escapeHtml(u.name)}</div>
                          </div>
                        </div>
                        <span class="prog-pill">${maxed ? 'MAXED' : `${cost} RENOWN`}</span>
                      </div>
                      <p class="prog-desc">${this.escapeHtml(u.description)}</p>
                      <div class="prog-progress-wrap">
                        <button
                          class="subtle-btn"
                          data-buy-upgrade="${u.id}"
                          ${canBuy ? '' : 'disabled'}
                          style="width:100%; ${canBuy ? `border-color:${u.color}; color:${u.color};` : 'opacity:0.45; cursor:not-allowed;'}"
                        >
                          ${maxed ? 'PERMANENTLY MAXED' : canBuy ? `UPGRADE FOR ${cost} RENOWN` : `NEED ${cost} RENOWN`}
                        </button>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          `;
        }).join('')}
      `;
    } else if (this.journalTab === 'professions') {
      const mats = saveStore.getMaterials();
      const unlocks = data.professionUnlocks ?? [];
      const unlockedEnchants = getUnlockedStartingEnchants(unlocks);
      const unlockedBrews = getUnlockedStartingBrews(unlocks);
      const totalCrafts = PROFESSION_CRAFTS.length;

      bodyHtml = `
        <div class="reagent-stash-bar">
          ${(['thoriumOre', 'blackLotus', 'arcaneDust'] as ReagentId[])
            .map((rid) => {
              const meta = REAGENT_META[rid];
              return `
                <div class="reagent-pill-card" style="border-color:${meta.color}">
                  <div style="display:flex; align-items:center; gap:10px;">
                    ${wowIcon(REAGENT_ICONS[rid], meta.color, 'sm')}
                    <div style="flex:1; min-width:0;">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <strong style="color:${meta.color};">${this.escapeHtml(meta.name)}</strong>
                        <span class="reagent-count" style="color:${meta.color};">${mats[rid] ?? 0}</span>
                      </div>
                      <span>${this.escapeHtml(meta.source)}</span>
                    </div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>

        <div class="prerun-loadout-grid">
          <div class="prerun-box">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
              <div style="display:flex; align-items:center; gap:8px;">
                ${wowIcon('fiery_blade', '#c084fc', 'xs')}
                <strong style="color:#c084fc; font-family:var(--font-display); font-size:14px;">Starting Weapon Enchant</strong>
              </div>
              <span class="prog-pill">${unlockedEnchants.length > 0 ? `${unlockedEnchants.length} UNLOCKED` : 'ENCHANTING 150'}</span>
            </div>
            ${
              unlockedEnchants.length === 0
                ? `<p style="font-size:13px; color:#94a3b8;">Craft <strong>Formula: Fiery &amp; Icy Chill</strong> (Enchanting Tier 2) to begin every run with an active Weapon Enchant.</p>`
                : `<div class="prerun-chip-row">
                    <button class="qs-pill ${data.startingEnchant === 'none' ? 'on' : ''}" data-start-enchant="none">NONE</button>
                    ${unlockedEnchants
                      .map((eid) => {
                        const ed = WEAPON_ENCHANTS.find((e) => e.id === eid);
                        if (!ed) return '';
                        const active = data.startingEnchant === eid;
                        return `<button class="qs-pill ${active ? 'on' : ''}" data-start-enchant="${eid}" title="${this.escapeHtml(ed.description)}" style="${active ? `border-color:${ed.color}; color:${ed.color};` : ''}">${this.escapeHtml(ed.name.replace('Enchant: ', '').toUpperCase())}</button>`;
                      })
                      .join('')}
                  </div>`
            }
          </div>

          <div class="prerun-box">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
              <div style="display:flex; align-items:center; gap:8px;">
                ${wowIcon('alchemy_flask', '#4ade80', 'xs')}
                <strong style="color:#4ade80; font-family:var(--font-display); font-size:14px;">Pre-Run Alchemy Brew</strong>
              </div>
              <span class="prog-pill">${unlockedBrews.length > 0 ? `${unlockedBrews.length} UNLOCKED` : 'ALCHEMY 225'}</span>
            </div>
            ${
              unlockedBrews.length === 0
                ? `<p style="font-size:13px; color:#94a3b8;">Craft <strong>Pre-Run Brew: Combat Elixirs</strong> (Alchemy Tier 3) to start every run with a crafted Flask or Potion equipped.</p>`
                : `<div class="prerun-chip-row">
                    <button class="qs-pill ${data.startingBrew === 'none' ? 'on' : ''}" data-start-brew="none">NONE</button>
                    ${unlockedBrews
                      .map((cid) => {
                        const cd = CONSUMABLES.find((c) => c.id === cid);
                        if (!cd) return '';
                        const active = data.startingBrew === cid;
                        return `<button class="qs-pill ${active ? 'on' : ''}" data-start-brew="${cid}" title="${this.escapeHtml(cd.description)}" style="${active ? `border-color:${cd.color}; color:${cd.color};` : ''}">${this.escapeHtml(cd.name.toUpperCase())}</button>`;
                      })
                      .join('')}
                  </div>`
            }
          </div>
        </div>

        <div style="font-size:14px; color:#cbd5e1; margin-bottom:10px;">
          Gather rare reagents inside runs and permanently craft upgrades across all 4 Classic Professions (<strong>${unlocks.length}/${totalCrafts}</strong> crafted). Each upgrade takes ~2–3 full runs of reagents!
        </div>

        ${PROFESSION_LIST.map((prof) => {
          const skill = saveStore.getProfessionSkill(prof.id);
          const pct = Math.min(100, Math.round((skill / 300) * 100));
          const crafts = PROFESSION_CRAFTS.filter((c) => c.professionId === prof.id);
          return `
            <div class="prof-section-head" style="border-left:3px solid ${prof.color};">
              <div style="display:flex; align-items:center; gap:9px;">
                ${wowIcon(PROFESSION_ICONS[prof.id], prof.color, 'xs')}
                <h3 class="codex-section-title" style="color:${prof.color}; margin:0;">${this.escapeHtml(prof.name)} — ${this.escapeHtml(prof.tagline)}</h3>
              </div>
              <div style="display:flex; align-items:center; gap:10px; min-width:190px;">
                <span style="font-family:var(--font-pixel); font-size:10px; color:${prof.color}; white-space:nowrap;">SKILL ${skill} / 300</span>
                <div class="stat-bar-track" style="flex:1; min-width:80px;"><div class="stat-bar-fill" style="width:${pct}%; background:${prof.color};"></div></div>
              </div>
            </div>
            <div class="cards-grid" style="margin-bottom:14px;">
              ${crafts
                .map((c) => {
                  const owned = saveStore.hasProfessionCraft(c.id);
                  const prereqMet = !c.requiresId || saveStore.hasProfessionCraft(c.requiresId);
                  const canBuy = saveStore.canAffordCraft(c.id);
                  const costPills = (Object.entries(c.cost) as [ReagentId, number][])
                    .map(([rid, qty]) => {
                      const have = mats[rid] ?? 0;
                      const meta = REAGENT_META[rid];
                      const ok = have >= qty || owned;
                      return `<span class="cost-reagent-chip" style="border-color:${ok ? meta.color : '#7f1d1d'}; color:${ok ? meta.color : '#fca5a5'};">${inlineIcon(REAGENT_ICONS[rid], ok ? meta.color : '#fca5a5', 11)} ${qty}</span>`;
                    })
                    .join('');
                  const btnLabel = owned
                    ? '★ PERMANENTLY CRAFTED'
                    : !prereqMet
                    ? `REQUIRES TIER ${c.tier - 1}`
                    : canBuy
                    ? `CRAFT (+${c.skillGain} SKILL)`
                    : 'NEED MORE REAGENTS';
                  return `
                    <article class="prog-card ${owned ? 'done' : ''}" style="border-left:3px solid ${prof.color}; ${!prereqMet && !owned ? 'opacity:0.65;' : ''}">
                      <div class="prog-card-head">
                        <div class="card-title-with-icon">
                          ${wowIcon(CRAFT_ICONS[c.id] ?? 'anvil', prof.color, 'md')}
                          <div>
                            <div class="prog-card-giver" style="color:${prof.color}">TIER ${c.tier} · +${c.skillGain} SKILL</div>
                            <div class="prog-card-title">${this.escapeHtml(c.name)}</div>
                          </div>
                        </div>
                        <div style="display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end;">${costPills}</div>
                      </div>
                      <p class="prog-desc">${this.escapeHtml(c.description)}</p>
                      <div class="prog-progress-wrap">
                        <button
                          class="subtle-btn"
                          data-buy-craft="${c.id}"
                          ${canBuy ? '' : 'disabled'}
                          style="width:100%; ${canBuy ? `border-color:${prof.color}; color:${prof.color};` : 'opacity:0.48; cursor:not-allowed;'}"
                        >
                          ${btnLabel}
                        </button>
                      </div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          `;
        }).join('')}
      `;
    } else if (this.journalTab === 'reputations') {
      const activeTabard = data.activeTabard ?? 'none';
      bodyHtml = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div style="font-size:15px; color:#cbd5e1;">
            Earn persistent <strong>Classic Faction Standing</strong> (Neutral → Friendly → Honored → Revered → Exalted) by defeating dungeon bosses, Rare spawns, and Boss Rush! Reach <strong>Exalted</strong> to unlock Legendary Relics and wearable Hero Tabards.
          </div>
          ${
            activeTabard !== 'none'
              ? `<button class="subtle-btn" data-equip-tabard="none">UNEQUIP TABARD</button>`
              : ''
          }
        </div>
        <div class="cards-grid">
          ${FACTIONS.map((f) => {
            const rep = saveStore.getFactionRep(f.id);
            const info = getFactionStanding(rep);
            const pct = info.nextThreshold
              ? Math.min(100, Math.round(((rep - info.currentFloor) / Math.max(1, info.nextThreshold - info.currentFloor)) * 100))
              : 100;
            const exalted = info.rankIndex >= 4;
            const equipped = activeTabard === f.id;
            const perkRows = [
              { label: 'Friendly (150)', text: f.perks.friendly, unlocked: info.rankIndex >= 1 },
              { label: 'Honored (400)', text: f.perks.honored, unlocked: info.rankIndex >= 2 },
              { label: 'Revered (800)', text: f.perks.revered, unlocked: info.rankIndex >= 3 },
              { label: 'Exalted (1400)', text: f.perks.exalted, unlocked: exalted },
            ];
            return `
              <article class="prog-card ${exalted ? 'done' : ''}" style="border-left: 3px solid ${f.color}">
                <div class="prog-card-head">
                  <div class="card-title-with-icon">
                    ${wowIcon(FACTION_ICONS[f.id], f.color, 'md')}
                    <div>
                      <div class="prog-card-giver" style="color:${f.color}">${this.escapeHtml(f.subtitle)}</div>
                      <div class="prog-card-title">${this.escapeHtml(f.name)}</div>
                    </div>
                  </div>
                  <span class="prog-pill" style="border-color:${info.color}; color:${info.color};">${info.standing.toUpperCase()}</span>
                </div>
                <p class="prog-desc" style="font-size:13px; opacity:0.85;">${this.escapeHtml(f.sourceHint)}</p>
                <div class="prog-progress-wrap">
                  <div class="prog-progress-row">
                    <span>STANDING</span>
                    <span>${rep} / ${info.nextThreshold ?? 1400} REP</span>
                  </div>
                  <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${pct}%; background:${f.color};"></div></div>
                </div>
                <div class="rep-perk-list">
                  ${perkRows
                    .map(
                      (pr) => `
                      <div class="rep-perk-row ${pr.unlocked ? 'unlocked' : ''}">
                        <strong>${pr.unlocked ? '✓' : '○'} ${pr.label}:</strong>
                        <span>${this.escapeHtml(pr.text)}</span>
                      </div>`
                    )
                    .join('')}
                </div>
                ${
                  exalted
                    ? `<button class="subtle-btn" data-equip-tabard="${equipped ? 'none' : f.id}" style="width:100%; border-color:${f.color}; color:${equipped ? '#fef08a' : f.color};">${equipped ? '★ TABARD EQUIPPED ON HERO (CLICK TO REMOVE)' : 'EQUIP FACTION TABARD ON HERO'}</button>`
                    : `<div class="prog-reward" style="opacity:0.75;">REACH EXALTED TO WEAR ${this.escapeHtml(f.name.toUpperCase())} TABARD</div>`
                }
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.journalTab === 'challenges') {
      const doneList = data.completedChallenges ?? [];
      bodyHtml = `
        <div style="margin-bottom:14px; font-size:15px; color:#cbd5e1;">
          Conquer <strong>6 Handcrafted Classic Trials</strong> (${doneList.length}/${CHALLENGES.length} cleared) with custom Isaac-style rulesets! Each first-time clear awards massive bonus Renown and unlocks the <strong>Bloodfang Eclipse</strong> Transmog.
        </div>
        <div class="cards-grid">
          ${CHALLENGES.map((c) => {
            const done = doneList.includes(c.id);
            return `
              <article class="prog-card ${done ? 'done' : ''}" style="border-left: 3px solid ${c.color}">
                <div class="prog-card-head">
                  <div class="card-title-with-icon">
                    ${wowIcon(CHALLENGE_ICONS[c.id], c.color, 'md')}
                    <div>
                      <div class="prog-card-giver" style="color:${c.color}">${this.escapeHtml(c.badge)} · ${this.escapeHtml(c.subtitle.toUpperCase())}</div>
                      <div class="prog-card-title">${this.escapeHtml(c.name)}</div>
                    </div>
                  </div>
                  <span class="prog-pill" style="${done ? 'border-color:#4ade80; color:#4ade80;' : `border-color:${c.color}; color:${c.color};`}">${done ? 'CLEARED' : `+${c.rewardRenown} RENOWN`}</span>
                </div>
                <p class="prog-desc">${this.escapeHtml(c.description)}</p>
                <div class="prog-progress-wrap">
                  <button
                    class="subtle-btn"
                    data-launch-challenge="${c.id}"
                    style="width:100%; border-color:${c.color}; color:${c.color};"
                  >
                    ${done ? 'REPLAY CHALLENGE (SELECT HERO) ▶' : 'SELECT HERO & LAUNCH CHALLENGE ▶'}
                  </button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.journalTab === 'quests') {
      bodyHtml = `
        <div class="cards-grid">
          ${QUESTS.map((q) => {
            const done = data.completedQuests.includes(q.id);
            const cur = Math.min(q.target, saveStore.getMetricValue(q.metric));
            const pct = Math.round((cur / q.target) * 100);
            const qCol = q.difficulty === 'Epic' ? '#c084fc' : q.difficulty === 'Rare' ? '#38bdf8' : '#f0b849';
            const qIcon: WowIconId =
              q.metric === 'bossesDefeated'
                ? 'skull_hardcore'
                : q.metric === 'secretsFound'
                ? 'key_secret'
                : q.metric === 'enemiesSlain' || q.metric === 'casterKills'
                ? 'swords'
                : 'scroll';
            return `
              <article class="prog-card ${done ? 'done' : ''}">
                <div class="prog-card-head">
                  <div class="card-title-with-icon">
                    ${wowIcon(qIcon, qCol, 'md')}
                    <div>
                      <div class="prog-card-giver">${this.escapeHtml(q.giver)}</div>
                      <div class="prog-card-title">${this.escapeHtml(q.title)}</div>
                    </div>
                  </div>
                  <span class="prog-pill">${done ? 'COMPLETED' : q.difficulty.toUpperCase()}</span>
                </div>
                <p class="prog-desc">${this.escapeHtml(q.description)}</p>
                <div class="prog-progress-wrap">
                  <div class="prog-progress-row"><span>PROGRESS</span><span>${cur} / ${q.target}</span></div>
                  <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${pct}%"></div></div>
                  <div class="prog-reward">REWARD: ${this.escapeHtml(q.rewardText)}</div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.journalTab === 'achievements') {
      bodyHtml = `
        <div class="cards-grid">
          ${ACHIEVEMENTS.map((a) => {
            const done = data.completedAchievements.includes(a.id);
            const cur = Math.min(a.target, saveStore.getMetricValue(a.metric));
            const pct = Math.round((cur / a.target) * 100);
            const rewardLabel = a.unlockClassId === 'kage' && secretUnlocked ? 'Unlocked KAGE (Secret Champion)' : a.rewardText;
            const kageBreakdown =
              a.id === 'ach_phantom_core'
                ? `<div class="prog-checklist">
                    <span class="prog-check-chip ${data.stats.moltenCoreClears >= 1 ? 'met' : ''}">${data.stats.moltenCoreClears >= 1 ? '✓' : '○'} Molten Core (Floor VIII)</span>
                    <span class="prog-check-chip ${data.stats.naxxramasClears >= 1 ? 'met' : ''}">${data.stats.naxxramasClears >= 1 ? '✓' : '○'} Floor IX Raid Clear</span>
                    <span class="prog-check-chip ${data.stats.flawlessBosses >= 3 ? 'met' : ''}">${data.stats.flawlessBosses >= 3 ? '✓' : '○'} 3 Hitless Boss Kills (${Math.min(3, data.stats.flawlessBosses)}/3)</span>
                  </div>`
                : '';

            const aCol = a.hard ? '#f43f5e' : done ? '#facc15' : '#f0b849';
            const aIcon: WowIconId =
              a.hard
                ? 'skull_hardcore'
                : a.metric === 'secretsFound'
                ? 'key_secret'
                : a.metric === 'goldSpent'
                ? 'coin_purse'
                : a.metric === 'itemsCollected'
                ? 'epic_gem'
                : a.metric === 'bossesDefeated' || a.metric === 'flawlessBosses' || a.metric === 'moltenCoreClears' || a.metric === 'naxxramasClears'
                ? 'dragon_head'
                : 'trophy';
            return `
              <article class="prog-card ${done ? 'done' : ''} ${a.hard && !done ? 'hard-feat' : ''}">
                <div class="prog-card-head">
                  <div class="card-title-with-icon">
                    ${wowIcon(aIcon, aCol, 'md')}
                    <div>
                      <div class="prog-card-giver" style="color:${aCol};">${a.points} RENOWN</div>
                      <div class="prog-card-title">${this.escapeHtml(a.name)}</div>
                    </div>
                  </div>
                  <span class="prog-pill">${done ? 'UNLOCKED' : a.hard ? 'HARD FEAT' : 'IN PROGRESS'}</span>
                </div>
                <p class="prog-desc">${this.escapeHtml(a.description)}</p>
                ${kageBreakdown}
                <div class="prog-progress-wrap">
                  <div class="prog-progress-row"><span>PROGRESS</span><span>${cur} / ${a.target}</span></div>
                  <div class="stat-bar-track"><div class="stat-bar-fill" style="width:${pct}%; ${a.hard ? 'background:#e11d48;' : ''}"></div></div>
                  <div class="prog-reward">REWARD: ${this.escapeHtml(rewardLabel)}</div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.journalTab === 'unlocks') {
      bodyHtml = `
        <div class="cards-grid">
          ${CLASSES.map((c) => {
            const unlocked = saveStore.isClassUnlocked(c.id);
            const masked = this.isMaskedSecret(c);
            const portrait = this.displayHeroPortrait(c);
            const name = this.displayHeroName(c);
            const subtitle = masked ? 'Secret Champion' : c.title;
            return `
              <article class="prog-card ${unlocked ? 'done' : ''} ${masked ? 'hard-feat' : ''}">
                <div style="display:flex; gap:12px; align-items:center;">
                  <img class="pixel-art" src="${portrait}" alt="${this.escapeHtml(name)}" style="width:60px; height:60px; border:2px solid ${c.color}; ${!unlocked && !masked ? 'filter:grayscale(0.9) brightness(0.45);' : ''}" />
                  <div>
                    <div class="prog-card-title" style="color:${c.color}">${this.escapeHtml(name)}</div>
                    <div class="prog-card-giver">${this.escapeHtml(subtitle)}</div>
                    ${unlocked ? this.renderMarksHtml(c.id) : `<span class="prog-pill" style="display:inline-block; margin-top:4px;">${masked ? 'SECRET ???' : 'LOCKED'}</span>`}
                  </div>
                </div>
                <p class="prog-desc">${
                  unlocked
                    ? this.escapeHtml(c.lore)
                    : this.escapeHtml(c.unlockRequirement?.label ?? 'Complete guild objectives.')
                }</p>
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.journalTab === 'armory') {
      const discRelics = data.discoveredRelics ?? [];
      const bossKills = data.bossKills ?? {};
      const enemyKills = data.enemyKills ?? {};
      const uniqueEnemies = ALL_DUNGEON_FLOORS.flatMap((f) =>
        f.enemyPool.map((e) => ({ name: e.name, sprite: e.sprite, floor: f.name, color: f.accentColor }))
      );

      const qCounts = ([4, 3, 2, 1, 0] as const).map((q) => {
        const total = RELIC_ITEMS.filter((r) => (r.quality ?? 2) === q).length;
        const found = RELIC_ITEMS.filter((r) => (r.quality ?? 2) === q && discRelics.includes(r.id)).length;
        const col = q === 4 ? '#ff8c1a' : q === 3 ? '#c05eff' : q === 2 ? '#3b9eff' : q === 1 ? '#22c55e' : '#f1f5f9';
        return `<span class="header-stat-badge" style="border-color:${col}; color:${col}">Q${q}: ${found}/${total}</span>`;
      });

      const filters: { id: string; label: string }[] = [
        { id: 'all', label: `ALL (${RELIC_ITEMS.length})` },
        { id: 'active', label: `ACTIVES (${ACTIVE_RELIC_ITEMS.length})` },
        { id: 'passive', label: `PASSIVES (${PASSIVE_RELIC_ITEMS.length})` },
        { id: 'q4', label: 'Q4 LEGENDARY' },
        { id: 'q3', label: 'Q3 EPIC' },
        { id: 'q2', label: 'Q2 RARE' },
        { id: 'q1', label: 'Q1 UNCOMMON' },
        { id: 'q0', label: 'Q0 COMMON' },
        { id: 'old_god', label: 'OLD GOD' },
        { id: 'cathedral', label: 'CATHEDRAL' },
        { id: 'shop', label: 'SHOP' },
        { id: 'secret', label: 'SECRET' },
        { id: 'library', label: 'LIBRARY' },
      ];

      const filteredRelics = RELIC_ITEMS.filter((r) => {
        const f = this.codexFilter;
        if (f === 'all') return true;
        if (f === 'active') return r.itemType === 'active';
        if (f === 'passive') return r.itemType !== 'active';
        if (f === 'q4') return r.quality === 4;
        if (f === 'q3') return r.quality === 3;
        if (f === 'q2') return r.quality === 2;
        if (f === 'q1') return r.quality === 1;
        if (f === 'q0') return r.quality === 0;
        return (r.pools ?? [r.pool]).includes(f as any);
      });

      bodyHtml = `
        <div class="codex-summary-bar">
          <span class="header-stat-badge" style="border-color:#ff8c1a; color:#fef08a;">REBIRTH CATALOG: ${RELIC_ITEMS.length} ITEMS</span>
          <span class="header-stat-badge" style="border-color:#4ade80; color:#4ade80;">ACTIVES: ${ACTIVE_RELIC_ITEMS.length}</span>
          <span class="header-stat-badge" style="border-color:#38bdf8; color:#38bdf8;">PASSIVES: ${PASSIVE_RELIC_ITEMS.length}</span>
          <span class="header-stat-badge">DISCOVERED: ${discRelics.length} / ${RELIC_ITEMS.length}</span>
          ${qCounts.join('')}
        </div>

        <h3 class="codex-section-title">14 Isaac Transformations — WoW-Flavored (Collect Any 3 Tagged Items)</h3>
        <div class="floors-roadmap" style="margin-bottom:18px;">
          ${TRANSFORMATIONS.map((tr) => {
            const matching = RELIC_ITEMS.filter((r) => r.transformTags?.includes(tr.id));
            const foundCount = matching.filter((r) => discRelics.includes(r.id)).length;
            return `
              <article class="floor-chip ${foundCount >= tr.needed ? 'reached' : ''}" style="--floor-color:${tr.color}">
                <span class="floor-chip-num">SET BONUS · ANY ${tr.needed} ITEMS (${matching.length} IN POOL)</span>
                <span class="floor-chip-name" style="color:${tr.color}">${this.escapeHtml(tr.name)}</span>
                <span class="floor-chip-boss">${this.escapeHtml(tr.plainSummary)}</span>
              </article>
            `;
          }).join('')}
        </div>

        <h3 class="codex-section-title">Rebirth Collectible Compendium (${filteredRelics.length} Shown · Milestone 1: #001–#346)</h3>
        <div class="codex-filter-bar">
          ${filters
            .map(
              (flt) => `<button class="codex-filter-btn ${this.codexFilter === flt.id ? 'active' : ''}" data-codex-filter="${flt.id}">${flt.label}</button>`
            )
            .join('')}
        </div>
        <div class="codex-item-grid" style="margin-bottom:20px;">
          ${filteredRelics
            .map((r) => {
              const found = discRelics.includes(r.id);
              const iconUrl = getRelicIconDataUrl(r);
              const numStr = r.isaacId ? `#${String(r.isaacId).padStart(3, '0')}` : '';
              const badgeStr =
                r.itemType === 'active'
                  ? r.oneTimeUse
                    ? 'ACTIVE · 1×'
                    : r.activeCharge === -1
                    ? `ACTIVE · ${r.activeChargeTime ?? 4}S`
                    : r.activeCharge === 0
                    ? 'ACTIVE · INSTANT'
                    : `ACTIVE · ${r.activeCharge} CHG`
                  : `Q${r.quality ?? 2} · ${(r.pools?.[0] ?? r.pool).replace('_', ' ').toUpperCase()}`;
              return `
                <article class="codex-item-card ${found ? 'found' : ''}" style="--item-col:${r.color}">
                  <div class="codex-item-head">
                    <img class="codex-item-icon pixel-art" src="${iconUrl}" alt="${this.escapeHtml(r.name)}" />
                    <div class="codex-item-meta">
                      <span class="codex-item-num">${numStr} · ${badgeStr}</span>
                      <strong class="codex-item-name" style="color:${r.color}">${this.escapeHtml(r.name)}</strong>
                    </div>
                  </div>
                  <div class="codex-item-desc">${renderQualitativeHtml(r.summary)}</div>
                </article>
              `;
            })
            .join('')}
        </div>

        <h3 class="codex-section-title">Boss Bestiary (${ALL_DUNGEON_FLOORS.length} Classic Raid &amp; Dungeon Bosses)</h3>
        <div class="floors-roadmap" style="margin-bottom:18px;">
          ${ALL_DUNGEON_FLOORS.map((f) => {
            const kills = bossKills[f.boss.sprite] ?? 0;
            return `
              <article class="floor-chip ${kills > 0 ? 'reached' : ''}" style="--floor-color:${f.accentColor}">
                <div style="display:flex; gap:10px; align-items:center;">
                  <img class="pixel-art" src="${f.boss.portrait}" alt="${this.escapeHtml(f.boss.name)}" style="width:46px; height:46px; border:2px solid ${f.accentColor}; ${kills === 0 ? 'filter:grayscale(0.75) brightness(0.65);' : ''}" />
                  <div>
                    <span class="floor-chip-num">${this.escapeHtml(f.name.toUpperCase())}${f.altPath ? ' · ALT PATH' : ''}</span>
                    <div class="floor-chip-name">${this.escapeHtml(f.boss.name)}</div>
                    <span class="floor-chip-boss" style="color:${kills > 0 ? '#4ade80' : '#94a3b8'};">Defeated: ${kills}x</span>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>

        <h3 class="codex-section-title">Dungeon Enemy Bestiary (${uniqueEnemies.length} Unique Monsters)</h3>
        <div class="bestiary-chip-grid">
          ${uniqueEnemies
            .map((en) => {
              const k = enemyKills[en.sprite] ?? 0;
              return `<span class="bestiary-pill ${k > 0 ? 'seen' : ''}" style="border-color:${k > 0 ? en.color : '#2c3547'}"><b>${this.escapeHtml(en.name)}</b> <em>${k} kills</em></span>`;
            })
            .join('')}
        </div>
      `;
    } else if (this.journalTab === 'history') {
      const runs = data.runHistory ?? [];
      const loopRuns = [...runs].filter((r) => r.loopCount > 0).sort((a, b) => b.loopCount - a.loopCount || b.floorReached - a.floorReached).slice(0, 5);
      const loopBoardHtml = `
        <div class="loop-leaderboard-box">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <strong style="font-family:var(--font-display); font-size:16px; color:#f43f5e;">★ MAW ASCENSION LOOP LEADERBOARD</strong>
            <span class="prog-pill" style="border-color:#f43f5e; color:#fda4af;">HIGHEST LOOP: +${data.stats.highestLoop ?? 0} · BOSS RUSHES: ${data.stats.bossRushClears ?? 0}</span>
          </div>
          ${
            loopRuns.length === 0
              ? `<p style="font-size:13px; color:#94a3b8; margin-top:6px;">Defeat Molten Core or Floor IX and step through the crimson <strong>Maw Loop +1</strong> portal to begin an Endless Victory Lap!</p>`
              : `<div class="loop-rank-list">
                  ${loopRuns
                    .map((lr, i) => {
                      const h = CLASS_MAP[lr.classId] ?? CLASSES[0];
                      return `<div class="loop-rank-row">
                        <span style="color:#facc15; font-family:var(--font-pixel); font-size:10px;">#${i + 1}</span>
                        <strong style="color:${h.color};">${this.escapeHtml(h.name)}${lr.specName ? ` (${this.escapeHtml(lr.specName)})` : ''}</strong>
                        <span style="color:#fda4af; font-family:var(--font-pixel); font-size:10px;">LOOP +${lr.loopCount}</span>
                        <span style="color:#cbd5e1; font-size:13px;">Floor ${lr.floorReached} · ${lr.bossesSlain} Bosses · ${lr.enemiesSlain} Slain</span>
                      </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
      `;
      bodyHtml =
        runs.length === 0
          ? `${loopBoardHtml}<div style="padding:24px; color:#94a3b8; font-size:16px;">No completed runs recorded yet. Descend into the Crypts to build your Azeroth Chronicle!</div>`
          : `
            ${loopBoardHtml}
            <div class="cards-grid">
              ${runs
                .map((r) => {
                  const hero = CLASS_MAP[r.classId] ?? CLASSES[0];
                  const race = RACE_MAP[r.raceId];
                  return `
                    <article class="prog-card ${r.victory ? 'done' : ''}" style="border-left:3px solid ${r.victory ? '#4ade80' : '#ef4444'}">
                      <div style="display:flex; gap:10px; align-items:center;">
                        <img class="pixel-art" src="${hero.portrait}" alt="${this.escapeHtml(hero.name)}" style="width:46px; height:46px; border:2px solid ${hero.color};" />
                        <div style="flex:1;">
                          <div class="prog-card-title" style="color:${hero.color}">${this.escapeHtml(race?.name ?? '')} ${this.escapeHtml(hero.name)}${r.specName ? ` (${this.escapeHtml(r.specName)})` : ''}</div>
                          <div class="prog-card-giver">${this.escapeHtml(r.modeLabel)}${r.loopCount > 0 ? ` · LOOP +${r.loopCount}` : ''} · ${this.escapeHtml(r.date)}</div>
                        </div>
                        <span class="prog-pill" style="color:${r.victory ? '#4ade80' : '#f87171'}">${r.victory ? 'VICTORY' : 'FALLEN'}</span>
                      </div>
                      <div class="prog-reward">FLOOR ${r.floorReached} · ${r.bossesSlain} BOSSES · ${r.enemiesSlain} ENEMIES SLAIN</div>
                    </article>
                  `;
                })
                .join('')}
            </div>
          `;
    } else if (this.journalTab === 'dungeons') {
      bodyHtml = `
        <div class="floors-roadmap">
          ${ALL_DUNGEON_FLOORS.map((f) => {
            const reached = data.stats.deepestFloor >= f.floorNumber;
            const enemiesList = f.enemyPool.map((e) => e.name).join(' · ');
            return `
              <article class="floor-chip ${reached ? 'reached' : ''}" style="--floor-color:${f.accentColor}">
                <div style="display:flex; gap:10px; align-items:center;">
                  <img class="pixel-art" src="${f.boss.portrait}" alt="${this.escapeHtml(f.boss.name)}" style="width:46px; height:46px; border:2px solid ${f.accentColor}; flex-shrink:0;" />
                  <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                    <span class="floor-chip-num">FLOOR ${f.roman} ${f.secretWing && f.altPath ? '· RAID SUPERBOSS' : f.altPath ? '· ALT BRANCH' : f.secretWing ? '· SECRET WING' : reached ? '· DISCOVERED' : '· UNDISCOVERED'}</span>
                    <span class="floor-chip-name">${this.escapeHtml(f.name)}</span>
                    <span class="floor-chip-boss" style="color:${f.accentColor};">Boss: ${this.escapeHtml(f.boss.name)} (${f.boss.hp} HP)</span>
                  </div>
                </div>
                <span class="floor-chip-boss" style="margin-top:4px;">${this.escapeHtml(enemiesList)}</span>
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else {
      const kb = data.settings.keybinds;
      const bindRows: { action: KeybindAction; label: string }[] = [
        { action: 'dash', label: 'Class Dash / Parry Evade' },
        { action: 'interact', label: 'Pick Up / Buy / Interact' },
        { action: 'bomb', label: 'Place Goblin Bomb' },
        { action: 'trinket', label: 'Use Active Item' },
        { action: 'consumable', label: 'Use Raid Consumable' },
        { action: 'reroll', label: 'Reroll Goblin Shop' },
      ];
      bodyHtml = `
        <div class="settings-panel">
          <div class="setting-row">
            <div class="setting-label-wrap">
              ${wowIcon('speaker', '#5eead4', 'sm')}
              <div>
                <strong>Retro Sound Effects</strong>
                <span>Procedural fantasy combat chimes, bomb blasts, and unlock fanfares.</span>
              </div>
            </div>
            <button class="toggle-btn ${data.settings.sfxEnabled ? 'on' : ''}" data-setting="sfxEnabled">${data.settings.sfxEnabled ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row">
            <div class="setting-label-wrap">
              ${wowIcon('music_note', '#c084fc', 'sm')}
              <div>
                <strong>Dark-Fantasy Dungeon Music</strong>
                <span>Procedural ambient crypt theme that escalates during Boss fights.</span>
              </div>
            </div>
            <button class="toggle-btn ${data.settings.musicEnabled ? 'on' : ''}" data-setting="musicEnabled">${data.settings.musicEnabled ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row">
            <div class="setting-label-wrap">
              ${wowIcon('quake_wave', '#f97316', 'sm')}
              <div>
                <strong>Screen Shake</strong>
                <span>Camera recoil when taking damage, slaying bosses, and tearing open rare portals.</span>
              </div>
            </div>
            <button class="toggle-btn ${data.settings.screenShake ? 'on' : ''}" data-setting="screenShake">${data.settings.screenShake ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row">
            <div class="setting-label-wrap">
              ${wowIcon('crit_eye', '#facc15', 'sm')}
              <div>
                <strong>Floating Damage Numbers</strong>
                <span>Show crisp combat hit numbers and gold critical popups on enemies.</span>
              </div>
            </div>
            <button class="toggle-btn ${data.settings.showDamageNumbers ? 'on' : ''}" data-setting="showDamageNumbers">${data.settings.showDamageNumbers ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row">
            <div class="setting-label-wrap">
              ${wowIcon('dps_bars', '#38bdf8', 'sm')}
              <div>
                <strong>Details! Live Combat DPS Meter</strong>
                <span>Display live 5-second DPS, Peak Crit, Crit %, and Parry counter in HUD.</span>
              </div>
            </div>
            <button class="toggle-btn ${data.settings.showDpsMeter ? 'on' : ''}" data-setting="showDpsMeter">${data.settings.showDpsMeter ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row">
            <div class="setting-label-wrap">
              ${wowIcon('minimap_grid', '#4ade80', 'sm')}
              <div>
                <strong>Dungeon Minimap</strong>
                <span>Display the 7×7 Isaac floor grid in the top-right corner (click cleared rooms to fast-travel).</span>
              </div>
            </div>
            <button class="toggle-btn ${data.settings.showMinimap ? 'on' : ''}" data-setting="showMinimap">${data.settings.showMinimap ? 'ON' : 'OFF'}</button>
          </div>
          <div class="setting-row" style="flex-direction:column; align-items:stretch; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <div class="setting-label-wrap">
                ${wowIcon('keyboard', '#f0b849', 'sm')}
                <strong>Customizable Keybinds</strong>
              </div>
              <button class="subtle-btn" data-action="reset-keys">RESET DEFAULTS</button>
            </div>
            ${bindRows
              .map(
                (b) => `
                <div style="display:flex; justify-content:space-between; align-items:center; padding:4px 0; border-top:1px solid #262e42;">
                  <span>${b.label}</span>
                  <button class="toggle-btn ${this.listeningKeybind === b.action ? 'on' : ''}" data-rebind="${b.action}">
                    ${this.listeningKeybind === b.action ? 'PRESS KEY...' : formatKeyCode(kb[b.action])}
                  </button>
                </div>`
              )
              .join('')}
          </div>
          <div class="setting-row">
            <div class="setting-label-wrap">
              ${wowIcon('hourglass', '#94a3b8', 'sm')}
              <div>
                <strong>Lifetime Azeroth Record</strong>
                <span>Runs: ${data.stats.runsStarted} · Deepest: Floor ${data.stats.deepestFloor} · Highest Loop: +${data.stats.highestLoop ?? 0} · Bosses: ${data.stats.bossesDefeated} · Boss Rushes: ${data.stats.bossRushClears ?? 0} · Secrets: ${data.stats.secretsFound} · Naxxramas: ${data.stats.naxxramasClears}</span>
              </div>
            </div>
          </div>
          <div class="setting-row setting-danger" data-section="reset-progress">
            <div class="setting-label-wrap">
              ${wowIcon('warning_wipe', '#ef4444', 'sm')}
              <div>
                <strong>Reset All Progress</strong>
                <span>${
                  this.confirmResetProgress
                    ? 'Are you sure? This permanently erases all heroes, Renown upgrades, Professions, Reputations, quests, achievements, challenges, codex, run history, and any saved run!'
                    : 'Permanently wipe all unlocked heroes, Renown Tavern, Professions, Reputations, quests, achievements, challenges, codex, run history, and any saved run (keeps audio &amp; keybinds).'
                }</span>
              </div>
            </div>
            <div class="setting-danger-actions">
              ${
                this.confirmResetProgress
                  ? `
                    <button class="subtle-btn" data-action="cancel-reset-all">CANCEL</button>
                    <button class="subtle-btn danger confirm-danger" data-action="confirm-reset-all">CONFIRM WIPE</button>
                  `
                  : `<button class="subtle-btn danger" data-action="request-reset-all">RESET ALL PROGRESS</button>`
              }
            </div>
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="screen-shell">
        <div class="backdrop-layer dimmed"></div>
        <div class="backdrop-vignette"></div>
        <canvas class="ember-canvas"></canvas>
        <div class="screen-content">
          <header class="sub-header">
            <div class="sub-header-left">
              <button class="back-btn" data-action="back">◀ MAIN MENU</button>
              <h1 class="sub-title">Guild Journal &amp; Tavern</h1>
            </div>
            <span class="header-stat-badge">${inlineIcon('tavern_mug', '#facc15', 14)} RENOWN: ${renown}</span>
          </header>

          <main class="journal-shell">
            <div class="tab-strip">
              <div class="tab-buttons">
                <button class="tab-btn ${this.journalTab === 'tavern' ? 'active' : ''}" data-tab="tavern">${inlineIcon('tavern_mug', '#f0b849', 13)} Tavern</button>
                <button class="tab-btn ${this.journalTab === 'professions' ? 'active' : ''}" data-tab="professions">${inlineIcon('anvil', '#f97316', 13)} Professions (${(data.professionUnlocks ?? []).length}/${PROFESSION_CRAFTS.length})</button>
                <button class="tab-btn ${this.journalTab === 'reputations' ? 'active' : ''}" data-tab="reputations">${inlineIcon('banner', '#38bdf8', 13)} Reputations</button>
                <button class="tab-btn ${this.journalTab === 'challenges' ? 'active' : ''}" data-tab="challenges">${inlineIcon('swords', '#ef4444', 13)} Challenges (${(data.completedChallenges ?? []).length}/${CHALLENGES.length})</button>
                <button class="tab-btn ${this.journalTab === 'armory' ? 'active' : ''}" data-tab="armory">${inlineIcon('book', '#c084fc', 13)} Codex</button>
                <button class="tab-btn ${this.journalTab === 'history' ? 'active' : ''}" data-tab="history">${inlineIcon('hourglass', '#94a3b8', 13)} History</button>
                <button class="tab-btn ${this.journalTab === 'quests' ? 'active' : ''}" data-tab="quests">${inlineIcon('scroll', '#5eead4', 13)} Quests (${data.completedQuests.length}/${QUESTS.length})</button>
                <button class="tab-btn ${this.journalTab === 'achievements' ? 'active' : ''}" data-tab="achievements">${inlineIcon('trophy', '#facc15', 13)} Feats (${data.completedAchievements.length}/${ACHIEVEMENTS.length})</button>
                <button class="tab-btn ${this.journalTab === 'unlocks' ? 'active' : ''}" data-tab="unlocks">${inlineIcon('shield_hero', '#f0b849', 13)} Heroes (${secretUnlocked ? `${data.unlockedClasses.length}/10` : `${data.unlockedClasses.length}/9+???`})</button>
                <button class="tab-btn ${this.journalTab === 'dungeons' ? 'active' : ''}" data-tab="dungeons">${inlineIcon('dungeon_gate', '#f59e0b', 13)} Dungeons</button>
                <button class="tab-btn ${this.journalTab === 'settings' ? 'active' : ''}" data-tab="settings">${inlineIcon('gear', '#cbd5e1', 13)} Settings</button>
              </div>
              <div class="utility-actions">
                <button class="subtle-btn" data-action="unlock-classic">UNLOCK CLASSIC 9</button>
                <button class="subtle-btn" data-action="unlock-all" style="border-color:#9f1239; color:#fda4af;">REVEAL ALL + SECRET</button>
                <button class="subtle-btn danger" data-action="reset-save">RESET SAVE</button>
              </div>
            </div>

            <section class="journal-body">
              ${bodyHtml}
            </section>
          </main>
        </div>
      </div>
    `;

    this.mountEmbers();

    this.root.querySelector('[data-action="back"]')?.addEventListener('click', () => this.navigate('title'));
    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.confirmResetProgress = false;
        this.journalTab = btn.dataset.tab as JournalTab;
        this.renderProgressionJournal();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-codex-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        this.codexFilter = btn.dataset.codexFilter ?? 'all';
        this.renderProgressionJournal();
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-buy-upgrade]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveStore.buyRenownUpgrade(btn.dataset.buyUpgrade as RenownUpgradeId);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-buy-craft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (saveStore.buyProfessionCraft(btn.dataset.buyCraft!)) {
          sfx.unlockFanfare();
        }
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-start-enchant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        saveStore.setStartingEnchant(btn.dataset.startEnchant as EnchantId | 'none');
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-start-brew]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        saveStore.setStartingBrew(btn.dataset.startBrew as ConsumableId | 'none');
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-equip-tabard]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        saveStore.setActiveTabard(btn.dataset.equipTabard as FactionId | 'none');
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-launch-challenge]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedChallenge = btn.dataset.launchChallenge as ChallengeId;
        this.navigate('class_select');
      });
    });
    this.root.querySelector('[data-action="respec-tavern"]')?.addEventListener('click', () => {
      sfx.click();
      saveStore.respecRenownUpgrades();
    });
    this.root.querySelector('[data-action="unlock-classic"]')?.addEventListener('click', () => saveStore.unlockClassicNineForPreview());
    this.root.querySelector('[data-action="unlock-all"]')?.addEventListener('click', () => saveStore.unlockAllIncludingSecret());
    this.root.querySelector('[data-action="reset-save"]')?.addEventListener('click', () => {
      sfx.click();
      this.journalTab = 'settings';
      this.confirmResetProgress = true;
      this.renderProgressionJournal();
      this.root.querySelector('[data-section="reset-progress"]')?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
    this.root.querySelector('[data-action="request-reset-all"]')?.addEventListener('click', () => {
      sfx.click();
      this.confirmResetProgress = true;
      this.renderProgressionJournal();
      this.root.querySelector('[data-section="reset-progress"]')?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
    this.root.querySelector('[data-action="cancel-reset-all"]')?.addEventListener('click', () => {
      sfx.click();
      this.confirmResetProgress = false;
      this.renderProgressionJournal();
    });
    this.root.querySelector('[data-action="confirm-reset-all"]')?.addEventListener('click', () => {
      this.performFullProgressReset();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-setting]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.setting as
          | 'sfxEnabled'
          | 'musicEnabled'
          | 'screenShake'
          | 'showMinimap'
          | 'showDamageNumbers'
          | 'showDpsMeter';
        const cur = saveStore.getData().settings[key];
        saveStore.updateSettings({ [key]: !cur });
        if (key === 'musicEnabled') sfx.syncMusicSetting();
        sfx.click();
      });
    });
    this.root.querySelector('[data-action="reset-keys"]')?.addEventListener('click', () => {
      sfx.click();
      saveStore.resetKeybinds();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-rebind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfx.click();
        const action = btn.dataset.rebind as KeybindAction;
        if (this.keybindListener) window.removeEventListener('keydown', this.keybindListener);
        this.listeningKeybind = action;
        this.renderProgressionJournal();
        this.keybindListener = (e: KeyboardEvent) => {
          e.preventDefault();
          if (e.code !== 'Escape') {
            saveStore.setKeybind(action, e.code);
          }
          if (this.keybindListener) window.removeEventListener('keydown', this.keybindListener);
          this.keybindListener = null;
          this.listeningKeybind = null;
          this.renderProgressionJournal();
        };
        window.addEventListener('keydown', this.keybindListener);
      });
    });
  }

  /* ==================== GAMEPLAY SCREEN ==================== */

  private renderGameplayScreen(): void {
    const resumeSnap = this.pendingResumeSnapshot;
    this.pendingResumeSnapshot = null;
    const cls = CLASS_MAP[resumeSnap ? resumeSnap.runConfig.classId : this.selectedClass] ?? CLASSES[0];
    const runConfig = resumeSnap ? resumeSnap.runConfig : this.buildRunConfig(cls.id);

    this.root.innerHTML = `
      <div class="game-shell">
        <div class="game-stage-wrap isaac-hud-mode">
          <canvas class="game-canvas"></canvas>

          <!-- TOP-LEFT: AUTHENTIC BINDING OF ISAAC ACTIVE ITEM + CHARGE BAR + HEARTS -->
          <div class="isaac-hud-tl">
            <div class="isaac-active-wrap" data-hud="active-wrap" title="Active Item [E]">
              <div class="isaac-active-slot-frame">
                <img class="isaac-active-sprite pixel-art" data-hud="active-icon" src="" alt="" style="display:none;" />
                <span class="isaac-active-empty" data-hud="active-empty"></span>
                <span class="isaac-key-corner" data-hud="active-key">E</span>
              </div>
              <div class="isaac-charge-bar" data-hud="active-charge-bar" style="display:none;"></div>
            </div>

            <div class="isaac-hearts-col">
              <div class="isaac-hearts-grid" data-hud="hearts"></div>
              <div class="isaac-class-strip">
                <span class="isaac-class-name" style="color:${cls.color}">${this.escapeHtml(cls.name.toUpperCase())}</span>
                <span class="isaac-spec-tag" data-hud="spec" style="display:none;"></span>
                <div class="isaac-mech-mini">
                  <span class="isaac-mech-lbl" data-hud="mech-label"></span>
                  <div class="isaac-mech-bar"><div class="isaac-mech-fill" data-hud="mech-fill"></div></div>
                  <span class="isaac-mech-val" data-hud="mech-val"></span>
                </div>
              </div>
            </div>
          </div>

          <!-- LEFT EDGE: AUTHENTIC ISAAC PICKUP COUNTERS + MODE BADGES + FOUND HUD STATS -->
          <div class="isaac-hud-left-rail">
            <div class="isaac-pickups">
              <div class="isaac-pickup-row" title="Gold Coins">
                ${isaacPickupSvg('coin')}
                <span class="isaac-pickup-num" data-hud="gold">00</span>
              </div>
              <div class="isaac-pickup-row" title="Bombs [Q]">
                ${isaacPickupSvg('bomb')}
                <span class="isaac-pickup-num" data-hud="bombs">01</span>
              </div>
              <div class="isaac-pickup-row" title="Keys / Reroll Dice [R]">
                ${isaacPickupSvg('key')}
                <span class="isaac-pickup-num" data-hud="rerolls">00</span>
              </div>
              <div class="isaac-mode-badges" data-hud="mode-badges"></div>
              <div class="isaac-reagents-mini" data-hud="mats" style="display:none;"></div>
            </div>

            <div class="isaac-found-hud" data-hud="found-hud">
              <div class="found-row" data-stat="speed" title="Movement Speed">
                ${isaacStatIconSvg('speed')}<span class="found-val" data-fval="speed">1.00</span><span class="found-delta" data-fdelta="speed"></span>
              </div>
              <div class="found-row" data-stat="tears" title="Tears / Attack Rate">
                ${isaacStatIconSvg('tears')}<span class="found-val" data-fval="tears">2.73</span><span class="found-delta" data-fdelta="tears"></span>
              </div>
              <div class="found-row" data-stat="damage" title="Damage">
                ${isaacStatIconSvg('damage')}<span class="found-val" data-fval="damage">3.50</span><span class="found-delta" data-fdelta="damage"></span>
              </div>
              <div class="found-row" data-stat="range" title="Range">
                ${isaacStatIconSvg('range')}<span class="found-val" data-fval="range">6.50</span><span class="found-delta" data-fdelta="range"></span>
              </div>
              <div class="found-row" data-stat="shot_speed" title="Shot Speed">
                ${isaacStatIconSvg('shot_speed')}<span class="found-val" data-fval="shot_speed">1.00</span><span class="found-delta" data-fdelta="shot_speed"></span>
              </div>
              <div class="found-row" data-stat="luck" title="Luck">
                ${isaacStatIconSvg('luck')}<span class="found-val" data-fval="luck">0.00</span><span class="found-delta" data-fdelta="luck"></span>
              </div>
              <div class="found-row found-deal" data-stat="devil" title="Old God Altar (Devil Deal) Chance">
                ${isaacStatIconSvg('devil')}<span class="found-val" data-fval="devil">45.0%</span><span class="found-delta" data-fdelta="devil"></span>
              </div>
              <div class="found-row found-deal" data-stat="angel" title="Cathedral Lightwell (Angel Deal) Chance">
                ${isaacStatIconSvg('angel')}<span class="found-val" data-fval="angel">55.0%</span><span class="found-delta" data-fdelta="angel"></span>
              </div>
            </div>
          </div>

          <!-- TOP-RIGHT: AUTHENTIC ISAAC MINIMAP + SUBTLE FLOOR META + EXTRA HUD PASSIVE ITEM TRACKER -->
          <div class="isaac-hud-tr">
            <div class="isaac-minimap" data-hud="minimap"></div>
            <div class="isaac-floor-meta">
              <div class="isaac-floor-title" data-hud="floor">I — SHADOWFANG KEEP</div>
              <div class="isaac-floor-sub" data-hud="room-tag" style="display:none;"></div>
              <div class="isaac-floor-timer" data-hud="timer-tag" style="display:none;"></div>
              <div class="isaac-floor-event" data-hud="event-tag" style="display:none;"></div>
              <div class="isaac-floor-event isaac-chal" data-hud="chal-tag" style="display:none;"></div>
            </div>
            <div class="isaac-dps-mini" data-hud="dps-meter" style="display:none;">
              <span>DPS <b data-hud="dps-val">0</b></span>
              <span>PK <b data-hud="dps-peak">0</b></span>
              <span>CR <b data-hud="dps-crit">0%</b></span>
              <span>PR <b data-hud="dps-parry">0</b></span>
            </div>
            <div class="isaac-extra-hud" data-hud="relics" title="Collected Items (Extra HUD)"></div>
          </div>

          <!-- BOTTOM-LEFT: COMPACT ISAAC-TRINKET STYLE CLASS SKILL & DASH + ACTIVE BUFFS -->
          <div class="isaac-hud-bl">
            <div class="isaac-buff-stack" data-hud="world-buffs"></div>
            <div class="isaac-trinket-row">
              <div class="isaac-action-pip" data-hud="skill-wrap" title="${this.escapeHtml(cls.signatureSkill.name)} [SPACE]: ${this.escapeHtml(cls.signatureSkill.description)}">
                <div class="isaac-action-icon-box" data-hud="skill-box" style="--act-col:${cls.color}">
                  <span class="skill-icon-slot" data-hud="skill-icon">${renderSkillIconSvg(cls.signatureSkill.iconId ?? 'skill_whirlwind', cls.color, 22)}</span>
                  <span class="isaac-key-corner">SPC</span>
                </div>
                <div class="isaac-action-meta">
                  <span class="isaac-action-name" data-hud="skill-name" style="color:${cls.color}">${this.escapeHtml(cls.signatureSkill.name)}</span>
                  <span class="isaac-action-cd" data-hud="skill-cd">READY</span>
                </div>
              </div>
              <div class="isaac-action-pip" data-hud="dash-wrap" title="Dash / Parry [SHIFT]">
                <div class="isaac-action-icon-box" style="--act-col:#5eead4">
                  ${wowIcon('dash_wind', '#5eead4', 'sm')}
                  <span class="isaac-key-corner" data-hud="dash-key">SHF</span>
                </div>
                <div class="isaac-action-meta">
                  <span class="isaac-action-name" data-hud="dash-name" style="color:#5eead4;">DASH</span>
                  <span class="isaac-action-cd" data-hud="dash-cd">READY</span>
                </div>
              </div>
            </div>
          </div>

          <!-- BOTTOM-RIGHT: AUTHENTIC ISAAC CONSUMABLE / PILL / CARD SLOT + PAUSE -->
          <div class="isaac-hud-br">
            <div class="isaac-consumable-slot" data-hud="cons-wrap" style="display:none;">
              <div class="isaac-cons-icon-wrap">
                ${wowIcon('elixir_vial', '#4ade80', 'sm')}
                <span class="isaac-key-corner" data-hud="cons-key">C</span>
              </div>
              <span class="isaac-cons-name" data-hud="cons-name">POTION</span>
            </div>
            <button class="isaac-pause-btn" data-action="pause" title="Pause & Build Inspector [ESC]">${inlineIcon('gear', '#d6d3d1', 16)} ESC</button>
          </div>

          <!-- BOTTOM-CENTER: AUTHENTIC BINDING OF ISAAC BOSS HEALTH BAR (RED SKULL CAP) -->
          <div class="isaac-boss-bar-wrap" data-hud="boss-wrap" style="display:none;">
            <div class="isaac-boss-label">
              <span data-hud="boss-name">BOSS</span>
              <span class="isaac-boss-pct" data-hud="boss-pct">100%</span>
            </div>
            <div class="isaac-boss-bar-shell">
              <div class="isaac-boss-skull-cap">${isaacBossSkullSvg()}</div>
              <div class="isaac-boss-track">
                <div class="isaac-boss-fill" data-hud="boss-fill" style="width:100%"></div>
              </div>
            </div>
          </div>

          <!-- TOP-CENTER: RARE SPAWN BAR -->
          <div class="rare-bar-wrap" data-hud="rare-wrap" style="display:none;">
            <div class="rare-bar-label">
              <span data-hud="rare-name">★ RARE SPAWN</span>
              <span data-hud="rare-pct">100%</span>
            </div>
            <div class="rare-bar-track">
              <div class="rare-bar-fill" data-hud="rare-fill" style="width:100%"></div>
            </div>
          </div>

          <!-- UPPER-CENTER: AUTHENTIC ISAAC TATTERED SCROLL STREAK BANNER -->
          <div class="isaac-streak-banner" data-hud="relic-toast" style="display:none;">
            <div class="isaac-streak-title" data-hud="streak-title"></div>
            <div class="isaac-streak-sub" data-hud="streak-sub"></div>
          </div>

          <div class="boss-phase-banner" data-hud="boss-phase" style="display:none;"></div>

          <!-- EXTERNAL ITEM DESCRIPTIONS (EID) STYLE HOVER TOOLTIP -->
          <div class="item-hover-tooltip isaac-eid-tooltip" data-hud="item-tooltip" style="display:none;"></div>

          <div class="boss-vs-overlay" data-hud="boss-vs" style="display:none;"></div>
          <div class="modal-backdrop" data-hud="modal" style="display:none;"></div>
        </div>
      </div>
    `;

    const stageWrapEl = this.root.querySelector<HTMLElement>('.game-stage-wrap')!;
    const canvas = this.root.querySelector<HTMLCanvasElement>('.game-canvas')!;
    const heartsEl = this.root.querySelector<HTMLElement>('[data-hud="hearts"]')!;
    const goldEl = this.root.querySelector<HTMLElement>('[data-hud="gold"]')!;
    const bombsEl = this.root.querySelector<HTMLElement>('[data-hud="bombs"]')!;
    const rerollsEl = this.root.querySelector<HTMLElement>('[data-hud="rerolls"]')!;
    const modeBadgesEl = this.root.querySelector<HTMLElement>('[data-hud="mode-badges"]')!;
    const matsEl = this.root.querySelector<HTMLElement>('[data-hud="mats"]')!;
    const worldBuffsEl = this.root.querySelector<HTMLElement>('[data-hud="world-buffs"]')!;
    const specEl = this.root.querySelector<HTMLElement>('[data-hud="spec"]')!;
    const mechLabelEl = this.root.querySelector<HTMLElement>('[data-hud="mech-label"]')!;
    const mechFillEl = this.root.querySelector<HTMLElement>('[data-hud="mech-fill"]')!;
    const mechValEl = this.root.querySelector<HTMLElement>('[data-hud="mech-val"]')!;
    const floorEl = this.root.querySelector<HTMLElement>('[data-hud="floor"]')!;
    const roomTagEl = this.root.querySelector<HTMLElement>('[data-hud="room-tag"]')!;
    const eventTagEl = this.root.querySelector<HTMLElement>('[data-hud="event-tag"]')!;
    const chalTagEl = this.root.querySelector<HTMLElement>('[data-hud="chal-tag"]')!;
    const timerTagEl = this.root.querySelector<HTMLElement>('[data-hud="timer-tag"]')!;
    const minimapEl = this.root.querySelector<HTMLElement>('[data-hud="minimap"]')!;
    const dpsMeterEl = this.root.querySelector<HTMLElement>('[data-hud="dps-meter"]')!;
    const dpsValEl = this.root.querySelector<HTMLElement>('[data-hud="dps-val"]')!;
    const dpsPeakEl = this.root.querySelector<HTMLElement>('[data-hud="dps-peak"]')!;
    const dpsCritEl = this.root.querySelector<HTMLElement>('[data-hud="dps-crit"]')!;
    const dpsParryEl = this.root.querySelector<HTMLElement>('[data-hud="dps-parry"]')!;
    const bossWrap = this.root.querySelector<HTMLElement>('[data-hud="boss-wrap"]')!;
    const bossName = this.root.querySelector<HTMLElement>('[data-hud="boss-name"]')!;
    const bossPct = this.root.querySelector<HTMLElement>('[data-hud="boss-pct"]')!;
    const bossFill = this.root.querySelector<HTMLElement>('[data-hud="boss-fill"]')!;
    const rareWrap = this.root.querySelector<HTMLElement>('[data-hud="rare-wrap"]')!;
    const rareNameEl = this.root.querySelector<HTMLElement>('[data-hud="rare-name"]')!;
    const rarePctEl = this.root.querySelector<HTMLElement>('[data-hud="rare-pct"]')!;
    const rareFillEl = this.root.querySelector<HTMLElement>('[data-hud="rare-fill"]')!;
    const consWrap = this.root.querySelector<HTMLElement>('[data-hud="cons-wrap"]')!;
    const consName = this.root.querySelector<HTMLElement>('[data-hud="cons-name"]')!;
    const consKeyEl = this.root.querySelector<HTMLElement>('[data-hud="cons-key"]')!;
    const activeWrap = this.root.querySelector<HTMLElement>('[data-hud="active-wrap"]')!;
    const activeIconEl = this.root.querySelector<HTMLImageElement>('[data-hud="active-icon"]')!;
    const activeEmptyEl = this.root.querySelector<HTMLElement>('[data-hud="active-empty"]')!;
    const activeKeyEl = this.root.querySelector<HTMLElement>('[data-hud="active-key"]')!;
    const activeChargeBarEl = this.root.querySelector<HTMLElement>('[data-hud="active-charge-bar"]')!;
    const dashKeyEl = this.root.querySelector<HTMLElement>('[data-hud="dash-key"]')!;
    const dashNameEl = this.root.querySelector<HTMLElement>('[data-hud="dash-name"]')!;
    const dashCdEl = this.root.querySelector<HTMLElement>('[data-hud="dash-cd"]')!;
    const skillWrapEl = this.root.querySelector<HTMLElement>('[data-hud="skill-wrap"]')!;
    const skillBoxEl = this.root.querySelector<HTMLElement>('[data-hud="skill-box"]')!;
    const skillIconEl = this.root.querySelector<HTMLElement>('[data-hud="skill-icon"]')!;
    const skillNameEl = this.root.querySelector<HTMLElement>('[data-hud="skill-name"]')!;
    const skillCdEl = this.root.querySelector<HTMLElement>('[data-hud="skill-cd"]')!;
    const relicsEl = this.root.querySelector<HTMLElement>('[data-hud="relics"]')!;
    const relicToastEl = this.root.querySelector<HTMLElement>('[data-hud="relic-toast"]')!;
    const streakTitleEl = this.root.querySelector<HTMLElement>('[data-hud="streak-title"]')!;
    const streakSubEl = this.root.querySelector<HTMLElement>('[data-hud="streak-sub"]')!;
    const bossPhaseEl = this.root.querySelector<HTMLElement>('[data-hud="boss-phase"]')!;
    const itemTooltipEl = this.root.querySelector<HTMLElement>('[data-hud="item-tooltip"]')!;
    const bossVsEl = this.root.querySelector<HTMLElement>('[data-hud="boss-vs"]')!;
    const modalEl = this.root.querySelector<HTMLElement>('[data-hud="modal"]')!;

    const foundKeys = ['speed', 'tears', 'damage', 'range', 'shot_speed', 'luck', 'devil', 'angel'] as const;
    type FoundKey = (typeof foundKeys)[number];
    const foundValEls = Object.fromEntries(
      foundKeys.map((k) => [k, this.root.querySelector<HTMLElement>(`[data-fval="${k}"]`)!])
    ) as Record<FoundKey, HTMLElement>;
    const foundDeltaEls = Object.fromEntries(
      foundKeys.map((k) => [k, this.root.querySelector<HTMLElement>(`[data-fdelta="${k}"]`)!])
    ) as Record<FoundKey, HTMLElement>;
    const prevFound: Partial<Record<FoundKey, number>> = {};
    const deltaClearTimers: Partial<Record<FoundKey, number>> = {};

    let lastOutcome: HudSnapshot['outcome'] = 'playing';
    let lastPauseRelicCount = -1;
    let lastBossIntroKey = '';
    let lastBossPhaseKey = '';
    let lastTooltipKey = '';
    let lastHeartsKey = '';
    let lastMinimapKey = '';
    let lastExtraHudKey = '';
    let lastBannerText = '';
    let lastSkillKey = `${cls.signatureSkill.iconId ?? ''}|${cls.color}|${cls.signatureSkill.name}`;

    this.root.querySelector('[data-action="pause"]')?.addEventListener('click', () => this.engine?.togglePause());
    bossVsEl.addEventListener('click', () => this.engine?.dismissBossIntro());
    minimapEl.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>('[data-mm-gx]');
      if (!target) return;
      const gx = Number(target.dataset.mmGx);
      const gy = Number(target.dataset.mmGy);
      if (!Number.isNaN(gx) && !Number.isNaN(gy)) {
        this.engine?.fastTravelTo(gx, gy);
      }
    });

    const updateHud = (snap: HudSnapshot) => {
      // 1. Authentic Isaac Pixel-Art Hearts Grid (Red Full/Half/Empty + Blue Soul + Obsidian Black + Holy Mantle outline)
      const heartsKey = `${snap.hp}|${snap.maxHp}|${snap.soulHp}|${snap.blackHeartCount}|${snap.hasHolyMantle ? 1 : 0}`;
      if (heartsKey !== lastHeartsKey) {
        lastHeartsKey = heartsKey;
        const heartKinds: Parameters<typeof isaacHeartSvg>[0][] = [];
        const totalRed = Math.ceil(snap.maxHp / 2);
        for (let i = 0; i < totalRed; i++) {
          const val = snap.hp - i * 2;
          if (val >= 2) heartKinds.push('red_full');
          else if (val === 1) heartKinds.push('red_half');
          else heartKinds.push('red_empty');
        }
        const totalSoulContainers = Math.ceil(snap.soulHp / 2);
        const blackContainers = Math.min(totalSoulContainers, Math.max(0, snap.blackHeartCount));
        const blueContainers = Math.max(0, totalSoulContainers - blackContainers);
        let soulLeft = snap.soulHp;
        for (let i = 0; i < blueContainers; i++) {
          heartKinds.push(soulLeft >= 2 ? 'soul_full' : 'soul_half');
          soulLeft = Math.max(0, soulLeft - 2);
        }
        for (let i = 0; i < blackContainers; i++) {
          heartKinds.push(soulLeft >= 2 ? 'black_full' : 'black_half');
          soulLeft = Math.max(0, soulLeft - 2);
        }
        heartsEl.innerHTML = heartKinds
          .map((kind, idx) => isaacHeartSvg(kind, snap.hasHolyMantle && idx === heartKinds.length - 1))
          .join('');
      }

      // 2. Top-Left Isaac Active Item Slot + Segmented Green Charge Bar
      activeKeyEl.textContent = snap.keyLabels.trinket;
      if (snap.trinketName) {
        activeWrap.classList.remove('empty');
        activeWrap.title = `${snap.trinketName} [${snap.keyLabels.trinket}]`;
        activeEmptyEl.style.display = 'none';
        activeIconEl.style.display = 'block';
        if (snap.activeItemIcon && activeIconEl.src !== snap.activeItemIcon) {
          activeIconEl.src = snap.activeItemIcon;
        }
        const isTimed = snap.activeTimedPct !== null;
        const isInstantOrOneTime = snap.activeIsInstant || snap.activeOneTime;
        const ready = isInstantOrOneTime
          ? true
          : isTimed
          ? (snap.activeTimedPct ?? 0) >= 0.99
          : snap.trinketCharge >= snap.trinketMaxCharge;
        activeWrap.classList.toggle('active-ready', ready);
        activeChargeBarEl.style.display = 'flex';
        if (isInstantOrOneTime) {
          activeChargeBarEl.innerHTML = `<div class="isaac-charge-fill ${snap.activeOneTime ? 'onetime' : 'ready'}" style="height:100%"></div>`;
        } else if (isTimed) {
          const pct = Math.round((snap.activeTimedPct ?? 0) * 100);
          activeChargeBarEl.innerHTML = `<div class="isaac-charge-fill ${ready ? 'ready' : ''}" style="height:${pct}%"></div>`;
        } else {
          const maxPips = Math.max(1, snap.trinketMaxCharge);
          activeChargeBarEl.innerHTML = Array.from({ length: maxPips }, (_, i) => {
            const filled = maxPips - 1 - i < snap.trinketCharge;
            return `<span class="isaac-charge-pip ${filled ? (ready ? 'ready' : 'filled') : ''}"></span>`;
          }).join('');
        }
      } else {
        activeWrap.classList.add('empty');
        activeWrap.classList.remove('active-ready');
        activeWrap.title = `Empty Active Item Slot [${snap.keyLabels.trinket}]`;
        activeIconEl.style.display = 'none';
        activeEmptyEl.style.display = 'block';
        activeChargeBarEl.style.display = 'none';
      }

      // 3. Left-Rail Isaac Pickup Counters (2-digit zero-padded like Binding of Isaac!)
      goldEl.textContent = String(Math.min(999, Math.max(0, snap.gold))).padStart(2, '0');
      bombsEl.textContent = String(Math.min(99, Math.max(0, snap.bombs))).padStart(2, '0');
      rerollsEl.textContent = String(Math.min(99, Math.max(0, snap.rerolls))).padStart(2, '0');

      const badges: string[] = [];
      if (snap.difficulty === 'heroic' || snap.difficulty === 'mythic') {
        badges.push(`<span class="isaac-mode-badge" title="${this.escapeHtml(snap.difficultyLabel)}">${isaacPickupSvg('hard_mode')}</span>`);
      }
      if (snap.difficulty === 'boss_rush' || snap.bossRushWaveInfo) {
        badges.push(`<span class="isaac-mode-badge" title="Boss Rush">${isaacPickupSvg('boss_rush')}</span>`);
      }
      if (snap.curses.length > 0) {
        badges.push(`<span class="isaac-mode-badge" title="Curses: ${this.escapeHtml(snap.curses.join(', '))}">${isaacPickupSvg('curse')}</span>`);
      }
      modeBadgesEl.innerHTML = badges.join('');

      const r = snap.runReagents;
      const haulParts: string[] = [];
      if (r.thoriumOre > 0) haulParts.push(`<span style="color:#38bdf8">${inlineIcon('ore_chunk', '#38bdf8', 12)}${r.thoriumOre}</span>`);
      if (r.blackLotus > 0) haulParts.push(`<span style="color:#4ade80">${inlineIcon('black_lotus', '#4ade80', 12)}${r.blackLotus}</span>`);
      if (r.arcaneDust > 0) haulParts.push(`<span style="color:#c084fc">${inlineIcon('arcane_dust', '#c084fc', 12)}${r.arcaneDust}</span>`);
      if (haulParts.length > 0) {
        matsEl.style.display = 'flex';
        matsEl.innerHTML = haulParts.join('');
      } else {
        matsEl.style.display = 'none';
      }

      // 4. Authentic Binding of Isaac: Repentance Found HUD Stat Column + Live Green/Red Deltas!
      const currentFound: Record<FoundKey, number> = {
        speed: snap.liveStats.speedIsaac,
        tears: snap.liveStats.tears,
        damage: snap.liveStats.damageExact,
        range: snap.liveStats.rangeIsaac,
        shot_speed: snap.liveStats.shotSpeed,
        luck: snap.liveStats.luck,
        devil: snap.liveStats.devilChancePct,
        angel: snap.liveStats.angelChancePct,
      };
      for (const k of foundKeys) {
        const val = currentFound[k];
        const isPct = k === 'devil' || k === 'angel';
        foundValEls[k].textContent = isPct ? `${val.toFixed(1)}%` : val.toFixed(2);
        const prev = prevFound[k];
        if (prev !== undefined && Math.abs(val - prev) >= (isPct ? 0.5 : 0.02)) {
          const diff = val - prev;
          const dEl = foundDeltaEls[k];
          dEl.textContent = `${diff > 0 ? '+' : ''}${isPct ? `${diff.toFixed(1)}%` : diff.toFixed(2)}`;
          dEl.className = `found-delta show ${diff > 0 ? 'up' : 'down'}`;
          if (deltaClearTimers[k]) window.clearTimeout(deltaClearTimers[k]);
          deltaClearTimers[k] = window.setTimeout(() => {
            dEl.className = 'found-delta';
            dEl.textContent = '';
          }, 2600);
        }
        prevFound[k] = val;
      }

      // 5. Compact Class / Spec & Mechanic Hairline under Hearts
      if (snap.specName && snap.specColor) {
        specEl.style.display = 'inline';
        specEl.textContent = snap.specName.toUpperCase();
        specEl.style.color = snap.specColor;
      } else {
        specEl.style.display = 'none';
      }
      mechLabelEl.textContent = snap.mechanicLabel;
      mechValEl.textContent = snap.mechanicValue;
      mechFillEl.style.width = `${Math.max(0, Math.min(100, snap.mechanicPct))}%`;
      mechFillEl.style.background = snap.mechanicColor;

      // 6. Subtle Buff / Enchant / Artifact Mini Chips (Bottom-Left above Skill/Dash)
      const wbChips: string[] = [];
      for (const wb of snap.worldBuffs) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:${wb.color}">${this.escapeHtml(wb.shortName)} (${wb.hitsLeft})</span>`);
      }
      if (snap.enchantName) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:${snap.enchantColor}">${this.escapeHtml(snap.enchantName.replace('Enchant: ', ''))}</span>`);
      }
      if (snap.saygeFortune) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:${snap.saygeFortune.color}">✦ SAYGE</span>`);
      }
      if (snap.darkmoonDeckForged) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:#facc15">★ DARKMOON DECK</span>`);
      } else if (snap.darkmoonCards > 0) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:#c084fc">DM CARD ${snap.darkmoonCards}/2</span>`);
      }
      if (snap.forgedArtifact) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:${snap.forgedArtifact.color}">★ ${this.escapeHtml(snap.forgedArtifact.shortName.toUpperCase())}</span>`);
      } else if (snap.artifactQuest) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:${snap.artifactQuest.color}">QUEST 1/2: ${this.escapeHtml(snap.artifactQuest.name.toUpperCase())}</span>`);
      }
      if (snap.cheatDeathCharges > 0) {
        wbChips.push(`<span class="isaac-buff-chip" style="color:#c084fc">REVIVE ×${snap.cheatDeathCharges}</span>`);
      }
      worldBuffsEl.innerHTML = wbChips.join('');

      // 7. Top-Right Authentic Isaac Minimap (with in-cell room icons & one-click Fast-Travel!)
      const showMap =
        saveStore.getData().settings.showMinimap &&
        !snap.curses.includes('NO MAP') &&
        !snap.isTrainingMode;
      minimapEl.style.display = showMap ? 'grid' : 'none';
      if (showMap) {
        const mmKey =
          `${snap.canFastTravel ? 1 : 0}|` +
          snap.minimap
            .map(
              (c) =>
                `${c.gx},${c.gy},${c.known ? 1 : 0}${c.visited ? 1 : 0}${c.cleared ? 1 : 0}${c.current ? 1 : 0}${c.kind},${c.shape},${c.mergeN ? 1 : 0}${c.mergeS ? 1 : 0}${c.mergeE ? 1 : 0}${c.mergeW ? 1 : 0}`
            )
            .join(';');
        if (mmKey !== lastMinimapKey) {
          lastMinimapKey = mmKey;
          const byCoord = new Map(snap.minimap.map((c) => [`${c.gx},${c.gy}`, c]));
          const badgeKinds = new Set<IsaacRoomBadgeId>([
            'boss',
            'treasure',
            'shop',
            'secret',
            'super_secret',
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
            'observatory',
            'event',
          ]);
          let mmHtml = '';
          for (let y = 0; y < GRID_SIZE; y++) {
            for (let x = 0; x < GRID_SIZE; x++) {
              const cell = byCoord.get(`${x},${y}`);
              if (!cell || !cell.known) {
                mmHtml += '<div class="imm-cell"></div>';
              } else {
                const clsList = ['imm-cell'];
                if (cell.current) clsList.push('current');
                else if (cell.visited) clsList.push('visited');
                else clsList.push('known');
                if (cell.mergeN) clsList.push('merge-n');
                if (cell.mergeS) clsList.push('merge-s');
                if (cell.mergeE) clsList.push('merge-e');
                if (cell.mergeW) clsList.push('merge-w');
                if (cell.shape === 'narrow_h') clsList.push('narrow-h');
                if (cell.shape === 'narrow_v') clsList.push('narrow-v');
                const clickable = snap.canFastTravel && cell.visited && cell.cleared && !cell.current;
                if (clickable) clsList.push('fast-travel');
                // Classic Isaac surprise: Mini-Boss Sin room only reveals its skull badge once visited!
                const showBadge =
                  badgeKinds.has(cell.kind as IsaacRoomBadgeId) && (cell.kind !== 'miniboss' || cell.visited);
                const badgeHtml = showBadge ? isaacRoomBadgeSvg(cell.kind as IsaacRoomBadgeId) : '';
                mmHtml += clickable
                  ? `<div class="${clsList.join(' ')}" data-mm-gx="${x}" data-mm-gy="${y}" title="Click to Fast-Travel">${badgeHtml}</div>`
                  : `<div class="${clsList.join(' ')}">${badgeHtml}</div>`;
              }
            }
          }
          minimapEl.innerHTML = mmHtml;
        }
      }

      // Floor / Timer Meta directly under Minimap
      floorEl.textContent = snap.floorLabel.replace(/^FLOOR /, '');
      if (snap.roomSubTag) {
        roomTagEl.style.display = 'block';
        roomTagEl.textContent = snap.roomSubTag;
      } else {
        roomTagEl.style.display = 'none';
      }
      if (snap.floorEventLabel) {
        eventTagEl.style.display = 'block';
        eventTagEl.textContent = snap.floorEventLabel;
      } else {
        eventTagEl.style.display = 'none';
      }
      if (snap.challengeName) {
        chalTagEl.style.display = 'block';
        chalTagEl.textContent = snap.challengeName.toUpperCase();
      } else {
        chalTagEl.style.display = 'none';
      }
      if (!snap.isTrainingMode) {
        const mins = Math.floor(snap.runElapsedSec / 60);
        const secs = snap.runElapsedSec % 60;
        const mmss = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        timerTagEl.style.display = 'block';
        if (snap.bossRushWaveInfo) {
          timerTagEl.className = 'isaac-floor-timer rush-ready';
          timerTagEl.textContent = `${snap.bossRushWaveInfo} · ${mmss}`;
        } else if (snap.bossRushEligible) {
          const rem = Math.max(0, 480 - snap.runElapsedSec);
          const rm = Math.floor(rem / 60);
          const rs = rem % 60;
          timerTagEl.className = 'isaac-floor-timer rush-ready';
          timerTagEl.textContent = `RUSH ${String(rm).padStart(2, '0')}:${String(rs).padStart(2, '0')}`;
        } else {
          timerTagEl.className = 'isaac-floor-timer';
          timerTagEl.textContent = `${snap.loopCount > 0 ? `+${snap.loopCount} · ` : ''}${mmss}`;
        }
      } else {
        timerTagEl.style.display = 'none';
      }

      // Optional Details! DPS Mini Readout (toggled via Settings)
      const showDps = saveStore.getData().settings.showDpsMeter || snap.isTrainingMode;
      dpsMeterEl.style.display = showDps ? 'grid' : 'none';
      if (showDps) {
        dpsValEl.textContent = `${snap.dpsMetrics.dps}`;
        dpsPeakEl.textContent = `${snap.dpsMetrics.peakCrit}`;
        dpsCritEl.textContent = `${snap.dpsMetrics.critRatePct}%`;
        dpsParryEl.textContent = `${snap.dpsMetrics.parries}`;
      }

      // 8. Right-Edge Authentic Binding of Isaac "Extra HUD" Floating Passive Item Sprite Tracker!
      const extraKey = snap.collectedRelics.map((r) => r.id).join(',');
      if (extraKey !== lastExtraHudKey) {
        lastExtraHudKey = extraKey;
        const maxShown = 16;
        const recent = snap.collectedRelics.slice(-maxShown);
        const hiddenCount = Math.max(0, snap.collectedRelics.length - maxShown);
        relicsEl.innerHTML =
          recent
            .map((r) => {
              const def = getRelicById(r.id);
              const src = def ? getRelicIconDataUrl(def) : '';
              return src
                ? `<img class="isaac-extra-icon pixel-art" src="${src}" alt="${this.escapeHtml(r.name)}" title="${this.escapeHtml(r.name)} — ${this.escapeHtml(r.summary)}" />`
                : '';
            })
            .join('') +
          (hiddenCount > 0 ? `<span class="isaac-extra-more">+${hiddenCount}</span>` : '');
      }

      // 9. Bottom-Center Authentic Isaac Boss Health Bar (with Crimson Skull Cap!)
      const isBossFight = snap.bossMaxHp > 0 && snap.bossHp > 0;
      stageWrapEl.classList.toggle('boss-fight-active', isBossFight);
      if (isBossFight) {
        bossWrap.style.display = 'flex';
        bossName.textContent = snap.bossName;
        const pct = Math.max(0, Math.round((snap.bossHp / snap.bossMaxHp) * 100));
        bossPct.textContent = `${pct}%`;
        bossFill.style.width = `${pct}%`;
      } else {
        bossWrap.style.display = 'none';
      }

      if (snap.rareMaxHp > 0 && snap.rareHp > 0) {
        rareWrap.style.display = 'block';
        rareNameEl.textContent = `★ ${snap.rareName}`;
        const rPct = Math.max(0, Math.round((snap.rareHp / snap.rareMaxHp) * 100));
        rarePctEl.textContent = `${rPct}%`;
        rareFillEl.style.width = `${rPct}%`;
      } else {
        rareWrap.style.display = 'none';
      }

      // 10. Boss VS Splash Card with Boss Portrait!
      const introKey = snap.bossIntro ? snap.bossIntro.bossName : '';
      if (introKey !== lastBossIntroKey) {
        lastBossIntroKey = introKey;
        if (snap.bossIntro) {
          bossVsEl.style.display = 'flex';
          bossVsEl.innerHTML = `
            <span class="crest-tag">${this.escapeHtml(snap.bossIntro.floorName)}</span>
            <div class="boss-vs-row">
              <div class="boss-vs-hero">
                <img class="pixel-art" src="${cls.portrait}" alt="${this.escapeHtml(cls.name)}" style="border-color:${cls.color}" />
                <span class="hud-hero-title" style="color:${cls.color}; font-size:18px;">${this.escapeHtml(cls.name.toUpperCase())}</span>
                ${snap.specName ? `<span class="boss-vs-sub" style="font-size:13px; color:${snap.specColor ?? '#cbd5e1'}">${this.escapeHtml(snap.specName)}</span>` : ''}
              </div>
              <div class="boss-vs-badge">VS</div>
              <div class="boss-vs-hero boss-side">
                <img class="pixel-art boss-vs-portrait" src="${snap.bossIntro.bossPortrait}" alt="${this.escapeHtml(snap.bossIntro.bossName)}" style="border-color:${snap.bossIntro.accentColor}; box-shadow: 0 0 32px ${snap.bossIntro.accentColor}66;" />
                <div class="boss-vs-title" style="color:${snap.bossIntro.accentColor}">${this.escapeHtml(snap.bossIntro.bossName)}</div>
                <div class="boss-vs-sub">${this.escapeHtml(snap.bossIntro.bossSubtitle)}</div>
              </div>
            </div>
            <span style="font-family:var(--font-pixel); font-size:10px; color:#94a3b8;">CLICK OR PRESS SPACE TO FIGHT</span>
          `;
        } else {
          bossVsEl.style.display = 'none';
          bossVsEl.innerHTML = '';
        }
      }

      // 11. External Item Descriptions (EID) Style Hover / Proximity Tooltip (Hidden in Combat!)
      const tip = snap.hoveredItem;
      const tipKey = tip
        ? `${tip.id}|${tip.inRange}|${tip.canAfford}|${tip.tierSet?.ownedCount ?? -1}|${tip.actionHint}`
        : '';
      if (tipKey !== lastTooltipKey) {
        lastTooltipKey = tipKey;
        if (tip) {
          itemTooltipEl.style.display = 'flex';
          itemTooltipEl.style.setProperty('--tip-color', tip.color);

          const trHtml =
            tip.transformations && tip.transformations.length > 0
              ? tip.transformations
                  .map((tr) => {
                    const completes = !tr.alreadyOwned && tr.ownedCount + 1 === tr.needed;
                    const active = tr.ownedCount >= tr.needed;
                    const pips = Array.from({ length: tr.needed }, (_, idx) => {
                      const filled = idx < tr.ownedCount;
                      const nextPip = !filled && !tr.alreadyOwned && idx === tr.ownedCount;
                      return `<span class="tip-pip ${filled ? 'filled' : nextPip ? 'next' : ''}"></span>`;
                    }).join('');
                    const statHtml = tr.statTokens.length > 0 ? `<div class="tip-tier-stats">${renderStatTokensHtml(tr.statTokens)}</div>` : '';
                    return `
                      <div class="tip-tier-box" style="--tier-col:${tr.color}">
                        <div class="tip-tier-head">
                          <span class="tip-tier-name">SET BONUS · ${this.escapeHtml(tr.name.toUpperCase())}</span>
                          <span class="tip-tier-prog">${pips}<strong>${tr.ownedCount}/${tr.needed}</strong></span>
                        </div>
                        <div class="tip-tier-caption">
                          ${
                            active
                              ? '✓ Transformation active for this run:'
                              : completes
                              ? '★ Picking this up activates this transformation:'
                              : `Collect ${tr.needed} items in this set to transform:`
                          }
                        </div>
                        <div class="tip-tier-explain">${this.escapeHtml(tr.plainSummary)}</div>
                        ${statHtml}
                      </div>
                    `;
                  })
                  .join('')
              : '';

          itemTooltipEl.innerHTML = `
            <div class="tip-header">
              <div style="display:flex; align-items:center; gap:9px; min-width:0;">
                ${tip.iconDataUrl ? `<img class="tip-item-icon pixel-art" src="${tip.iconDataUrl}" alt="" style="border-color:${tip.color}" />` : ''}
                <strong class="tip-title" style="color:${tip.color}">${this.escapeHtml(tip.name)}</strong>
              </div>
              <span class="tip-rarity" style="border-color:${tip.color}; color:${tip.color}">${this.escapeHtml(tip.rarity.toUpperCase())}</span>
            </div>
            <div class="tip-affinity">${this.escapeHtml(tip.affinityLabel)}</div>
            <div class="tip-desc">${renderFriendlyBodyHtml(tip.statTokens, tip.plainDetails, tip.description)}</div>
            ${trHtml}
            ${
              tip.costLabel
                ? `<div class="tip-cost ${tip.canAfford ? '' : 'unaffordable'}">${this.escapeHtml(tip.costLabel)}</div>`
                : ''
            }
            <div class="tip-action ${tip.inRange && tip.canAfford ? 'ready' : !tip.canAfford ? 'blocked' : ''}">
              ${this.escapeHtml(tip.actionHint)}
            </div>
          `;

          // Smart viewport-clamped EID placement: never clips top/bottom/side edges even on multi-transformation items!
          const stageW = stageWrapEl.clientWidth || 1280;
          const stageH = stageWrapEl.clientHeight || 720;
          const tipW = itemTooltipEl.offsetWidth || 356;
          const tipH = itemTooltipEl.offsetHeight || 200;
          const anchorX = (tip.stageXPct / 100) * stageW;
          const anchorY = (tip.stageYPct / 100) * stageH;
          const margin = 14;

          let finalLeft = Math.max(tipW / 2 + margin, Math.min(stageW - tipW / 2 - margin, anchorX));
          const aboveTop = anchorY - tipH - 72;
          const belowTop = anchorY + 46;
          let finalTop: number;
          if (aboveTop >= margin) {
            finalTop = aboveTop;
          } else if (belowTop + tipH <= stageH - margin) {
            finalTop = belowTop;
          } else {
            // Very tall tooltip near center: dock cleanly beside the pedestal without covering it or clipping top/bottom!
            finalTop = Math.max(margin, Math.min(stageH - tipH - margin, anchorY - tipH / 2));
            const sideRight = anchorX + 54 + tipW / 2;
            const sideLeft = anchorX - 54 - tipW / 2;
            finalLeft =
              anchorX < stageW * 0.5 && sideRight + tipW / 2 <= stageW - margin
                ? sideRight
                : Math.max(tipW / 2 + margin, sideLeft);
          }
          itemTooltipEl.style.left = `${finalLeft}px`;
          itemTooltipEl.style.top = `${finalTop}px`;
          itemTooltipEl.style.bottom = 'auto';
        } else {
          itemTooltipEl.style.display = 'none';
          itemTooltipEl.innerHTML = '';
        }
      }

      // 12. Boss Phase Cut-in Banner!
      const phaseKey = snap.bossPhaseBanner ? snap.bossPhaseBanner.text : '';
      if (phaseKey !== lastBossPhaseKey) {
        lastBossPhaseKey = phaseKey;
        if (snap.bossPhaseBanner) {
          bossPhaseEl.style.display = 'flex';
          bossPhaseEl.style.setProperty('--phase-col', snap.bossPhaseBanner.color);
          bossPhaseEl.innerHTML = `
            <img class="pixel-art" src="${snap.bossPhaseBanner.portrait}" alt="Boss" />
            <span>${this.escapeHtml(snap.bossPhaseBanner.text)}</span>
          `;
        } else {
          bossPhaseEl.style.display = 'none';
          bossPhaseEl.innerHTML = '';
        }
      }

      // 13. Bottom-Right Authentic Isaac Consumable / Pill / Card Slot
      consKeyEl.textContent = snap.keyLabels.consumable;
      if (snap.consumableName) {
        consWrap.style.display = 'flex';
        consName.textContent = snap.consumableName;
        consName.style.color = snap.consumableColor;
      } else {
        consWrap.style.display = 'none';
      }

      // 14. Bottom-Left Compact Skill & Dash Slots
      dashKeyEl.textContent = snap.keyLabels.dash.slice(0, 3);
      dashNameEl.textContent = snap.dashName;
      if (snap.parryCritReady) {
        dashNameEl.style.color = '#fef08a';
        dashCdEl.textContent = 'PARRY CRIT!';
        dashCdEl.classList.remove('cooling');
        dashCdEl.classList.add('parry-ready');
      } else {
        dashNameEl.style.color = '#5eead4';
        dashCdEl.classList.remove('parry-ready');
        if (snap.dashCooldown > 0.05) {
          dashCdEl.textContent = `${snap.dashCooldown.toFixed(1)}s`;
          dashCdEl.classList.add('cooling');
        } else {
          dashCdEl.textContent = 'READY';
          dashCdEl.classList.remove('cooling');
        }
      }

      const skillKey = `${snap.skillIconId}|${snap.skillColor}|${snap.skillName}`;
      if (skillKey !== lastSkillKey) {
        lastSkillKey = skillKey;
        skillNameEl.textContent = snap.skillName;
        skillNameEl.style.color = snap.skillColor;
        skillBoxEl.style.setProperty('--act-col', snap.skillColor);
        skillIconEl.innerHTML = renderSkillIconSvg(snap.skillIconId, snap.skillColor, 22);
        skillWrapEl.title = `${snap.skillName} [SPACE]: ${snap.skillDesc}`;
        skillBoxEl.classList.remove('skill-evolved');
        void skillBoxEl.offsetWidth;
        skillBoxEl.classList.add('skill-evolved');
      }
      if (snap.skillCooldown > 0.05) {
        skillCdEl.textContent = `${snap.skillCooldown.toFixed(1)}s`;
        skillCdEl.classList.add('cooling');
      } else {
        skillCdEl.textContent = 'READY';
        skillCdEl.classList.remove('cooling');
      }

      // 15. Authentic Binding of Isaac Tattered-Scroll Streak Banner (Title + Subtitle)
      const bannerText = snap.relicBanner ?? '';
      if (bannerText !== lastBannerText) {
        lastBannerText = bannerText;
        if (bannerText) {
          const clean = bannerText.replace(/^★\s*/, '');
          const splitDash = clean.split(/\s+[—–]\s+/);
          let title = clean;
          let sub = '';
          if (splitDash.length >= 2) {
            title = splitDash[0];
            sub = splitDash.slice(1).join(' · ');
          } else {
            const splitColon = clean.split(/:\s+/);
            if (splitColon.length >= 2 && splitColon[0].length <= 26) {
              sub = splitColon[0];
              title = splitColon.slice(1).join(': ');
            }
          }
          streakTitleEl.textContent = title;
          streakSubEl.textContent = sub;
          streakSubEl.style.display = sub ? 'block' : 'none';
          relicToastEl.style.display = 'flex';
          relicToastEl.classList.remove('animate-streak');
          void relicToastEl.offsetWidth;
          relicToastEl.classList.add('animate-streak');
        } else {
          relicToastEl.style.display = 'none';
          relicToastEl.classList.remove('animate-streak');
        }
      }

      if (
        snap.outcome !== lastOutcome ||
        snap.outcome === 'talent_draft' ||
        (snap.outcome === 'paused' && snap.collectedRelics.length !== lastPauseRelicCount)
      ) {
        lastOutcome = snap.outcome;
        lastPauseRelicCount = snap.collectedRelics.length;
        if (snap.outcome === 'playing') {
          modalEl.style.display = 'none';
          modalEl.innerHTML = '';
        } else if (snap.outcome === 'spec_select') {
          this.renderSpecModal(modalEl, snap);
        } else if (snap.outcome === 'talent_draft') {
          this.renderTalentDraftModal(modalEl, snap);
        } else if (snap.outcome === 'sayge_fortune') {
          this.renderSaygeModal(modalEl, snap);
        } else {
          this.renderRunModal(modalEl, snap);
        }
      }
    };

    this.engine = new DungeonEngine(canvas, cls, runConfig, updateHud, resumeSnap ?? undefined);
    this.engine.start();
  }

  private renderSpecModal(modalEl: HTMLElement, snap: HudSnapshot): void {
    modalEl.style.display = 'flex';
    modalEl.innerHTML = `
      <div class="modal-box wide">
        <span class="crest-tag" style="margin:0 auto;">FLOOR I CLEARED · NEXT: ${this.escapeHtml(snap.nextFloorName.toUpperCase())}</span>
        <h2 class="modal-title">Choose Your Specialization</h2>
        <p class="modal-sub">Commit to one of your 3 Classic WoW Specializations — permanently empowering your hero and transforming your [SPACE] ability!</p>
        <div class="spec-grid">
          ${snap.specChoices
            .map(
              (s) => `
              <button class="talent-card" data-spec-id="${s.id}" style="--talent-color:${s.color}">
                <span class="talent-tag">${this.escapeHtml(s.subtitle.toUpperCase())}</span>
                <div class="talent-name" style="font-size:22px; color:${s.color}">${this.escapeHtml(s.name)}</div>
                <div class="talent-desc">${renderEffectsHtml(s.effects)}</div>
                ${
                  s.specSkillName
                    ? `
                      <div class="spec-skill-card" style="--spec-col:${s.color}">
                        <div class="spec-skill-head">
                          <span class="spec-skill-ico">${renderSkillIconSvg(s.specSkillIcon ?? 'skill_whirlwind', s.color, 20)}</span>
                          <span class="spec-skill-title">[SPACE] ${this.escapeHtml(s.specSkillName)}</span>
                        </div>
                        ${s.specSkillDesc ? `<div class="spec-skill-desc">${this.escapeHtml(s.specSkillDesc)}</div>` : ''}
                      </div>
                    `
                    : ''
                }
                <span class="talent-pick-hint">CHOOSE ${this.escapeHtml(s.name.toUpperCase())} &amp; DESCEND ▶</span>
              </button>
            `
            )
            .join('')}
        </div>
      </div>
    `;
    modalEl.querySelectorAll<HTMLButtonElement>('[data-spec-id]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine?.selectSpec(btn.dataset.specId!));
    });
  }

  private renderTalentDraftModal(modalEl: HTMLElement, snap: HudSnapshot): void {
    modalEl.style.display = 'flex';
    modalEl.innerHTML = `
      <div class="modal-box wide">
        <span class="crest-tag" style="margin:0 auto;">FLOOR ${snap.floorNumber} CONQUERED · NEXT: ${this.escapeHtml(snap.nextFloorName.toUpperCase())}</span>
        <h2 class="modal-title">Choose a Dungeon Talent</h2>
        <p class="modal-sub">Select one permanent talent upgrade before descending deeper into Azeroth.</p>
        <div class="talent-grid">
          ${snap.talentChoices
            .map(
              (t) => `
              <button class="talent-card" data-talent-id="${t.id}" style="--talent-color:${t.color}">
                <span class="talent-tag">${this.escapeHtml(t.tag)}</span>
                <div class="talent-name">${this.escapeHtml(t.name)}</div>
                <div class="talent-desc">${renderEffectsHtml(t.effects)}</div>
                <span class="talent-pick-hint">EQUIP &amp; DESCEND ▶</span>
              </button>
            `
            )
            .join('')}
        </div>
        ${
          snap.rerolls > 0
            ? `<div style="margin-top:6px;"><button class="subtle-btn" data-action="reroll-talents" style="border-color:#c084fc; color:#e9d5ff;">REROLL TALENTS (${snap.rerolls} DICE LEFT)</button></div>`
            : ''
        }
      </div>
    `;

    modalEl.querySelectorAll<HTMLButtonElement>('[data-talent-id]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine?.selectTalent(btn.dataset.talentId!));
    });
    modalEl.querySelector('[data-action="reroll-talents"]')?.addEventListener('click', () => this.engine?.rerollTalents());
  }

  private renderSaygeModal(modalEl: HTMLElement, snap: HudSnapshot): void {
    const prompt = snap.saygeChoices[0]?.prompt ?? 'Choose your path carefully, traveler...';
    modalEl.style.display = 'flex';
    modalEl.innerHTML = `
      <div class="modal-box wide">
        <span class="crest-tag" style="margin:0 auto; border-color:#c084fc; color:#e9d5ff;">DARKMOON FAIRE · SAYGE THE FORTUNE TELLER</span>
        <h2 class="modal-title" style="color:#e9d5ff;">Consult Sayge's Darkmoon Fortune</h2>
        <p class="modal-sub" style="font-style:italic; color:#f4d684;">"${this.escapeHtml(prompt)}"</p>
        <div class="sayge-grid">
          ${snap.saygeChoices
            .map(
              (ch) => `
              <button class="talent-card" data-sayge-id="${ch.id}" style="--talent-color:${ch.color}">
                <span class="talent-tag">${this.escapeHtml(ch.buffName.toUpperCase())}</span>
                <div class="talent-name" style="font-size:17px; color:${ch.color}">"${this.escapeHtml(ch.label)}"</div>
                <div class="talent-desc">${renderQualitativeHtml(ch.description)}</div>
                <span class="talent-pick-hint">CLAIM THIS FORTUNE ▶</span>
              </button>
            `
            )
            .join('')}
        </div>
      </div>
    `;
    modalEl.querySelectorAll<HTMLButtonElement>('[data-sayge-id]').forEach((btn) => {
      btn.addEventListener('click', () => this.engine?.selectSaygeFortune(btn.dataset.saygeId!));
    });
  }

  private renderRunModal(modalEl: HTMLElement, snap: HudSnapshot): void {
    const isPause = snap.outcome === 'paused';
    const isVictory = snap.outcome === 'victory';

    const title = isPause
      ? 'Paused — Champion & Build Inspector'
      : isVictory
      ? snap.victoryTitle
      : 'Fallen in the Crypt';

    const subtitle = isPause
      ? `${snap.floorLabel} · ${snap.challengeName ? `TRIAL: ${snap.challengeName}` : snap.difficultyLabel}`
      : isVictory
      ? snap.challengeName
        ? `Challenge "${snap.challengeName}" conquered! Bonus Renown & Bloodfang Eclipse Transmog awarded!`
        : 'Legendary victory! Check Hero Unlocks for new Completion Marks, Transmogs, and Signature Legendaries added to the Relic Pool.'
      : `Fell on Floor ${snap.runStats.floorReached} — every Boss slain, Rare hunted, and Secret blasted carries forward.`;

    const buildRowsHtml =
      snap.collectedRelics.length === 0 && snap.collectedTalents.length === 0
        ? '<p style="font-size:13px; color:#94a3b8;">No Relics or Talents collected yet — explore Relic Vaults, Goblin Shops, Secret Walls, and Boss rooms!</p>'
        : [
            ...snap.collectedRelics.map((r) => {
              const def = getRelicById(r.id);
              const ic = def ? `<img class="codex-item-icon pixel-art" style="width:26px; height:26px;" src="${getRelicIconDataUrl(def)}" alt="" />` : '';
              return `<div class="build-item-row" style="--item-col:${r.color}; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="display:flex; align-items:center; gap:9px;">${ic}<div><strong>${this.escapeHtml(r.name)} (${r.rarity})</strong><div>${renderQualitativeHtml(r.summary)}</div></div></div>
                ${isPause ? `<button class="subtle-btn disenchant-btn" data-disenchant-id="${r.id}" title="Disenchant into +6g & +1 Material">DE</button>` : ''}
              </div>`;
            }),
            ...snap.collectedTalents.map(
              (t) => `<div class="build-item-row" style="--item-col:${t.color}"><strong>Talent: ${this.escapeHtml(t.name)}</strong><div>${renderQualitativeHtml(t.description)}</div></div>`
            ),
          ].join('');

    const setsAndSynergiesHtml = [
      ...snap.activeTransformations.map(
        (tr) => `<div class="build-item-row" style="--item-col:${tr.color}"><strong>${tr.active ? '★ ' : ''}${this.escapeHtml(tr.name)} (${tr.count}/${tr.needed})</strong><span>${this.escapeHtml(tr.description)}${tr.active ? '' : ` — Collect ${tr.needed - tr.count} more to activate`}</span></div>`
      ),
      ...snap.activeTierSets.map(
        (s) => `<div class="build-item-row" style="--item-col:${s.color}"><strong>${this.escapeHtml(s.name)} (${s.count}/${s.fullNeeded ?? s.needed})</strong><span>${s.fullNeeded && s.count >= s.fullNeeded && s.fullBonusName ? `★ 3PC AVATAR: ${this.escapeHtml(s.fullBonusName)}` : s.count >= s.needed ? `2PC ACTIVE: ${this.escapeHtml(s.bonusName)}` : 'Collect 2 pieces for Set Bonus, 3 for Tier Avatar'}</span></div>`
      ),
      ...snap.activeSynergies.map(
        (syn) => `<div class="build-item-row" style="--item-col:${syn.color}"><strong>SYNERGY: ${this.escapeHtml(syn.name)}</strong><span>${this.escapeHtml(syn.desc)}</span></div>`
      ),
    ].join('');

    const qs = saveStore.getData().settings;
    const pauseQuickSettingsHtml = isPause
      ? `
        <div class="pause-quick-settings">
          <span class="pause-qs-label">QUICK SETTINGS</span>
          <div class="pause-qs-pills">
            <button class="qs-pill ${qs.sfxEnabled ? 'on' : ''}" data-pqs="sfxEnabled">SFX: ${qs.sfxEnabled ? 'ON' : 'OFF'}</button>
            <button class="qs-pill ${qs.musicEnabled ? 'on' : ''}" data-pqs="musicEnabled">MUSIC: ${qs.musicEnabled ? 'ON' : 'OFF'}</button>
            <button class="qs-pill ${qs.screenShake ? 'on' : ''}" data-pqs="screenShake">SHAKE: ${qs.screenShake ? 'ON' : 'OFF'}</button>
            <button class="qs-pill ${qs.showDamageNumbers ? 'on' : ''}" data-pqs="showDamageNumbers">DMG #: ${qs.showDamageNumbers ? 'ON' : 'OFF'}</button>
            <button class="qs-pill ${qs.showMinimap ? 'on' : ''}" data-pqs="showMinimap">MINIMAP: ${qs.showMinimap ? 'ON' : 'OFF'}</button>
            <button class="qs-pill ${qs.showDpsMeter ? 'on' : ''}" data-pqs="showDpsMeter">DPS METER: ${qs.showDpsMeter ? 'ON' : 'OFF'}</button>
          </div>
        </div>
      `
      : '';

    modalEl.style.display = 'flex';
    modalEl.innerHTML = `
      <div class="modal-box ${isPause ? 'wide' : ''}">
        <h2 class="modal-title ${snap.outcome === 'defeat' ? 'defeat' : ''}">${title}</h2>
        <p class="modal-sub">${subtitle}</p>
        ${pauseQuickSettingsHtml}
        ${
          !snap.isTrainingMode
            ? `<div class="seed-share-strip">
                <span>RUN SEED: <strong>${this.escapeHtml(snap.runSeed)}</strong>${snap.curses.length > 0 ? ` · CURSES: ${this.escapeHtml(snap.curses.join(', '))} (${snap.renownMultPct}% RENOWN)` : ''}</span>
                <button class="subtle-btn" data-copy-seed="${this.escapeHtml(snap.runSeed)}">COPY SEED</button>
              </div>`
            : ''
        }

        ${
          isPause
            ? `
            <div class="pause-inspector">
              <div class="inspector-col">
                <h3>Live Champion Stats</h3>
                <div class="stat-kv-grid">
                  <div class="stat-kv"><span>POWER</span><strong>${snap.liveStats.damage}</strong></div>
                  <div class="stat-kv"><span>FIRE RATE</span><strong>${snap.liveStats.fireRate}/s</strong></div>
                  <div class="stat-kv"><span>SPEED</span><strong>${snap.liveStats.moveSpeed}</strong></div>
                  <div class="stat-kv"><span>CRIT</span><strong>${snap.liveStats.critPct}%</strong></div>
                  <div class="stat-kv"><span>RANGE</span><strong>${snap.liveStats.range}</strong></div>
                  <div class="stat-kv"><span>SKILL CD</span><strong>${snap.liveStats.skillCd}s</strong></div>
                </div>
                ${
                  snap.runReagents.thoriumOre + snap.runReagents.blackLotus + snap.runReagents.arcaneDust > 0
                    ? `<div class="build-item-row" style="--item-col:#38bdf8"><strong>Banked Run Reagents</strong><span>Thorium Ore: ${snap.runReagents.thoriumOre} · Black Lotus: ${snap.runReagents.blackLotus} · Arcane Dust: ${snap.runReagents.arcaneDust}</span></div>`
                    : ''
                }
                ${snap.saygeFortune ? `<div class="build-item-row" style="--item-col:${snap.saygeFortune.color}"><strong>${this.escapeHtml(snap.saygeFortune.name)}</strong></div>` : ''}
                ${snap.forgedArtifact ? `<div class="build-item-row" style="--item-col:${snap.forgedArtifact.color}"><strong>★ FORGED ARTIFACT: ${this.escapeHtml(snap.forgedArtifact.name)}</strong><span>${this.escapeHtml(snap.forgedArtifact.description)}</span></div>` : snap.artifactQuest ? `<div class="build-item-row" style="--item-col:${snap.artifactQuest.color}"><strong>Artifact Quest (1/2): ${this.escapeHtml(snap.artifactQuest.name)}</strong><span>Find ${this.escapeHtml(snap.artifactQuest.pieceName)} from Bosses, Rares, or Locked Chests!</span></div>` : ''}
                <div class="build-item-row" style="--item-col:#5eead4"><strong>Race: ${this.escapeHtml(snap.raceName)} (${this.escapeHtml(snap.raceTrait)})</strong></div>
                ${snap.specName ? `<div class="build-item-row" style="--item-col:${snap.specColor}"><strong>Active Spec: ${this.escapeHtml(snap.specName)} — ${this.escapeHtml(snap.skillName)}</strong></div>` : ''}
                ${snap.enchantName ? `<div class="build-item-row" style="--item-col:${snap.enchantColor}"><strong>${this.escapeHtml(snap.enchantName)}</strong></div>` : ''}
                ${snap.worldBuffs.map((wb) => `<div class="build-item-row" style="--item-col:${wb.color}"><strong>World Buff: ${this.escapeHtml(wb.shortName)} (${wb.hitsLeft} hits left)</strong></div>`).join('')}
                ${setsAndSynergiesHtml}
              </div>
              <div class="inspector-col">
                <h3>Relics &amp; Talents (${snap.collectedRelics.length + snap.collectedTalents.length})</h3>
                ${buildRowsHtml}
              </div>
            </div>`
            : `
            <div class="modal-stats">
              <div class="modal-stat-item"><strong>${snap.runStats.floorReached}</strong><span>FLOOR</span></div>
              <div class="modal-stat-item"><strong>${snap.runStats.enemiesSlain}</strong><span>SLAIN</span></div>
              <div class="modal-stat-item"><strong>${snap.runStats.itemsCollected}</strong><span>RELICS</span></div>
            </div>`
        }

        <div class="modal-actions">
          ${isPause ? '<button class="menu-btn primary" data-modal="resume"><span class="menu-btn-label">Resume Descent</span><span class="menu-btn-meta">ESC</span></button>' : ''}
          <button class="menu-btn ${isPause ? '' : 'primary'}" data-modal="retry">
            <span class="menu-btn-label">${isVictory ? 'Start New Run' : 'Restart Run'}</span>
            <span class="menu-btn-meta">${this.escapeHtml(CLASS_MAP[this.selectedClass].name.toUpperCase())}</span>
          </button>
          <button class="menu-btn" data-modal="roster">
            <span class="menu-btn-label">Change Champion / Difficulty</span>
            <span class="menu-btn-meta">ROSTER</span>
          </button>
          <button class="menu-btn" data-modal="menu">
            <span class="menu-btn-label">Return to Main Menu</span>
            <span class="menu-btn-meta">TITLE</span>
          </button>
        </div>
      </div>
    `;

    modalEl.querySelector('[data-modal="resume"]')?.addEventListener('click', () => this.engine?.togglePause());
    modalEl.querySelector('[data-modal="retry"]')?.addEventListener('click', () => this.startRun(this.selectedClass, snap.isTrainingMode));
    modalEl.querySelector('[data-modal="roster"]')?.addEventListener('click', () => this.navigate('class_select'));
    modalEl.querySelector('[data-modal="menu"]')?.addEventListener('click', () => this.navigate('title'));
    modalEl.querySelector<HTMLButtonElement>('[data-copy-seed]')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const seed = btn.dataset.copySeed ?? '';
      navigator.clipboard?.writeText(seed).catch(() => {});
      btn.textContent = 'COPIED!';
      sfx.click();
    });
    modalEl.querySelectorAll<HTMLButtonElement>('[data-disenchant-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.dataset.disenchantId;
        if (rid) this.engine?.disenchantRelic(rid);
      });
    });
    modalEl.querySelectorAll<HTMLButtonElement>('[data-pqs]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.pqs as
          | 'sfxEnabled'
          | 'musicEnabled'
          | 'screenShake'
          | 'showMinimap'
          | 'showDamageNumbers'
          | 'showDpsMeter';
        const cur = saveStore.getData().settings[key];
        saveStore.updateSettings({ [key]: !cur });
        if (key === 'musicEnabled') sfx.syncMusicSetting();
        sfx.click();
        this.engine?.notifySettingsChanged();
        this.renderRunModal(modalEl, snap);
      });
    });
  }
}
