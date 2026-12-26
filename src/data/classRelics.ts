import type { ClassId, ItemEffects, RelicItemDef, TierSetId } from '../types/game';

interface SpecRelicBlueprint {
  id: string;
  name: string;
  rarity: 'Rare' | 'Epic' | 'Legendary';
  summary: string;
  tag: string;
  color: string;
  cost: number;
  effects: ItemEffects;
}

interface TierPieceBlueprint {
  id: string;
  name: string;
  tierSetId: TierSetId;
  tierLabel: string;
  summary: string;
  color: string;
  effects: ItemEffects;
}

function makeTierPieces(classId: ClassId, list: TierPieceBlueprint[]): RelicItemDef[] {
  return list.map((p) => ({
    id: p.id,
    name: p.name,
    rarity: 'Epic',
    summary: p.summary,
    synergyTag: p.tierLabel.toUpperCase(),
    color: p.color,
    shopCost: 19,
    pool: 'tier_set',
    classId,
    specLabel: p.tierLabel,
    tierSetId: p.tierSetId,
    effects: p.effects,
  }));
}

function makeCoreRelics(classId: ClassId, classLabel: string, list: SpecRelicBlueprint[]): RelicItemDef[] {
  return list.map((r) => ({
    id: r.id,
    name: r.name,
    rarity: r.rarity,
    summary: r.summary,
    synergyTag: r.tag,
    color: r.color,
    shopCost: r.cost,
    pool: 'class_core',
    classId,
    specLabel: `${classLabel} Class Relic`,
    effects: r.effects,
  }));
}

function makeSpecRelics(
  classId: ClassId,
  specId: string,
  specLabel: string,
  list: SpecRelicBlueprint[]
): RelicItemDef[] {
  return list.map((r) => ({
    id: r.id,
    name: r.name,
    rarity: r.rarity,
    summary: r.summary,
    synergyTag: r.tag,
    color: r.color,
    shopCost: r.cost,
    pool: 'spec_relic',
    classId,
    specId,
    specLabel: `${specLabel} Relic`,
    effects: r.effects,
  }));
}

export const CLASS_SPECIALIZED_RELICS: RelicItemDef[] = [
  // =========================================================================
  // WARRIOR — T1 Battlegear of Might, T2 Battlegear of Wrath + Arms/Fury/Prot
  // =========================================================================
  ...makeTierPieces('warrior', [
    { id: 't1_might_helm', name: 'Helm of Might', tierSetId: 't1_might', tierLabel: 'Warrior Tier 1', color: '#f97316', summary: '+1 Max Red Heart & +0.7 Attack Power.', effects: { maxHearts: 1, healHearts: 1, damageFlat: 0.7 } },
    { id: 't1_might_bracers', name: 'Bracers of Might', tierSetId: 't1_might', tierLabel: 'Warrior Tier 1', color: '#f97316', summary: '+24% Cleave size & +0.8 Attack Power.', effects: { projectileScale: 0.24, damageFlat: 0.8 } },
    { id: 't1_might_sabatons', name: 'Sabatons of Might', tierSetId: 't1_might', tierLabel: 'Warrior Tier 1', color: '#f97316', summary: '+22 Move Speed & +2 Goblin Bombs.', effects: { moveSpeedFlat: 22, bonusBombs: 2 } },
    { id: 't2_wrath_helm', name: 'Helm of Wrath', tierSetId: 't2_wrath', tierLabel: 'Warrior Tier 2', color: '#ef4444', summary: '+1.5 Shield Hearts & +14% Attack Speed.', effects: { soulHearts: 3, fireDelayMult: 0.86 } },
    { id: 't2_wrath_pauldrons', name: 'Pauldrons of Wrath', tierSetId: 't2_wrath', tierLabel: 'Warrior Tier 2', color: '#ef4444', summary: '+1.0 Attack Power & +25% Rage gain.', effects: { damageFlat: 1.0, resourceGainBonus: 0.25 } },
    { id: 't2_wrath_plate', name: 'Breastplate of Wrath', tierSetId: 't2_wrath', tierLabel: 'Warrior Tier 2', color: '#ef4444', summary: '+1 Max Heart & fiery Thorns blast when hit.', effects: { maxHearts: 1, thornsNova: true } },
  ]),
  ...makeCoreRelics('warrior', 'Warrior', [
    { id: 'war_core_lionheart', name: 'Lionheart Helm', rarity: 'Legendary', tag: 'WARRIOR CRIT', color: '#facc15', cost: 23, summary: '+1.1 DMG, +18% Crit Chance & +10% Attack Speed.', effects: { damageFlat: 1.1, critChance: 0.18, fireDelayMult: 0.9 } },
    { id: 'war_core_hoj', name: 'Hand of Justice', rarity: 'Epic', tag: 'EXTRA STRIKE', color: '#d97706', cost: 21, summary: '+14% Attack Cadence, +0.6 DMG & +25% Rage gain.', effects: { fireDelayMult: 0.86, damageFlat: 0.6, resourceGainBonus: 0.25 } },
    { id: 'war_core_onslaught', name: 'Onslaught Girdle', rarity: 'Epic', tag: 'HEAVY CLEAVE', color: '#C69B6D', cost: 19, summary: '+0.9 DMG, +22% heavier Cleave wave & +12% Crit.', effects: { damageFlat: 0.9, projectileScale: 0.22, critChance: 0.12 } },
    { id: 'war_core_dft', name: 'Drake Fang Talisman', rarity: 'Legendary', tag: 'BRUTALITY', color: '#fb923c', cost: 22, summary: '+22 Move Speed, +0.8 DMG & +1 Shield Heart.', effects: { moveSpeedFlat: 22, damageFlat: 0.8, soulHearts: 2 } },
  ]),
  ...makeSpecRelics('warrior', 'spec_warrior_arms', 'Arms Warrior', [
    { id: 'war_arms_reaper', name: 'Arcanite Reaper Edge', rarity: 'Legendary', tag: 'MORTAL STRIKE', color: '#f5d08a', cost: 24, summary: '+1.6 DMG, +28% oversized Cleaves & +15% Crit.', effects: { damageFlat: 1.6, projectileScale: 0.28, critChance: 0.15 } },
    { id: 'war_arms_sweeping', name: 'Sweeping Strikes Halberd', rarity: 'Epic', tag: 'SPREAD CLEAVE', color: '#d9a464', cost: 22, summary: 'Adds flanking Spread Cleave fan & +60 Range.', effects: { spreadShots: 1, rangeFlat: 60 } },
    { id: 'war_arms_overpower', name: 'Overpower Bracers', rarity: 'Rare', tag: 'EXECUTION', color: '#fbbf24', cost: 17, summary: '+22% Crit Chance & 18% faster Whirlwind cooldown.', effects: { critChance: 0.22, cooldownMult: 0.82 } },
    { id: 'war_arms_deepwounds', name: 'Deep Wounds Whetstone', rarity: 'Epic', tag: 'BLEED BURN', color: '#dc2626', cost: 19, summary: 'Cleaves inflict Bleeding Burn DoT +0.9 DMG.', effects: { burn: true, damageFlat: 0.9 } },
  ]),
  ...makeSpecRelics('warrior', 'spec_warrior_fury', 'Fury Warrior', [
    { id: 'war_fury_bloodthirst', name: 'Bloodthirst Cleaver', rarity: 'Legendary', tag: 'BLOODTHIRST', color: '#ef4444', cost: 24, summary: 'Vampiric Lifesteal, +14% Attack Speed & +0.7 DMG.', effects: { lifesteal: true, fireDelayMult: 0.86, damageFlat: 0.7 } },
    { id: 'war_fury_crusader', name: 'Crusader Enchant Shard', rarity: 'Epic', tag: 'FRENZY', color: '#f87171', cost: 20, summary: '+18% Attack Cadence, +26 Move Speed & +30% Rage.', effects: { fireDelayMult: 0.82, moveSpeedFlat: 26, resourceGainBonus: 0.3 } },
    { id: 'war_fury_deathwish', name: 'Death Wish Idol', rarity: 'Epic', tag: 'BERSERKER', color: '#fb923c', cost: 21, summary: '+1.3 DMG, +16% Crit & faster Bladestorm recharge.', effects: { damageFlat: 1.3, critChance: 0.16, cooldownMult: 0.84 } },
    { id: 'war_fury_flurry', name: 'Flurry Iron Gauntlets', rarity: 'Rare', tag: 'DUAL FLURRY', color: '#f59e0b', cost: 17, summary: '+15% Attack Speed, Chain Lightning sparks & +55 Range.', effects: { fireDelayMult: 0.85, chainLightning: true, rangeFlat: 55 } },
  ]),
  ...makeSpecRelics('warrior', 'spec_warrior_prot', 'Protection Warrior', [
    { id: 'war_prot_bulwark', name: 'Bulwark of Azzinoth', rarity: 'Legendary', tag: 'IRON BULWARK', color: '#60a5fa', cost: 24, summary: '+2 Shield Hearts, +1 Max Heart & Orbital Shield Wisp.', effects: { soulHearts: 4, maxHearts: 1, orbitalWisp: true } },
    { id: 'war_prot_slam', name: 'Shield Slam Buckler', rarity: 'Epic', tag: 'RICOCHET SLAM', color: '#93c5fd', cost: 20, summary: 'Bouncing Chilling Shield waves +1.0 DMG & +70 Range.', effects: { bounce: true, chill: true, damageFlat: 1.0, rangeFlat: 70 } },
    { id: 'war_prot_laststand', name: 'Last Stand Emblem', rarity: 'Epic', tag: 'VANGUARD', color: '#38bdf8', cost: 19, summary: '+2 Max Red Hearts (heals +1) & fiery Thorns blast.', effects: { maxHearts: 2, healHearts: 1, thornsNova: true } },
    { id: 'war_prot_thunderclap', name: 'Thunderclap Gauntlets', rarity: 'Rare', tag: 'THUNDERCLAP', color: '#67e8f9', cost: 17, summary: 'Chain Lightning arcs + 22% faster Bladestorm CD.', effects: { chainLightning: true, cooldownMult: 0.78, damageFlat: 0.5 } },
  ]),

  // =========================================================================
  // MAGE — T1 Arcanist Regalia, T2 Netherwind Regalia + Frost/Fire/Arcane
  // =========================================================================
  ...makeTierPieces('mage', [
    { id: 't1_arcanist_crown', name: 'Arcanist Crown', tierSetId: 't1_arcanist', tierLabel: 'Mage Tier 1', color: '#c084fc', summary: '+0.8 Spell Power & +75 Spell Range.', effects: { damageFlat: 0.8, rangeFlat: 75 } },
    { id: 't1_arcanist_mantle', name: 'Arcanist Mantle', tierSetId: 't1_arcanist', tierLabel: 'Mage Tier 1', color: '#c084fc', summary: '+14% Cast Speed & 16% faster Frost Nova Blink.', effects: { fireDelayMult: 0.86, cooldownMult: 0.84 } },
    { id: 't1_arcanist_robes', name: 'Arcanist Robes', tierSetId: 't1_arcanist', tierLabel: 'Mage Tier 1', color: '#c084fc', summary: '+1.5 Shield Hearts & +18 Move Speed.', effects: { soulHearts: 3, moveSpeedFlat: 18 } },
    { id: 't2_netherwind_cowl', name: 'Netherwind Cowl', tierSetId: 't2_netherwind', tierLabel: 'Mage Tier 2', color: '#38bdf8', summary: '+1.0 Spell Power & +15% Spell Crit.', effects: { damageFlat: 1.0, critChance: 0.15 } },
    { id: 't2_netherwind_mantle', name: 'Netherwind Mantle', tierSetId: 't2_netherwind', tierLabel: 'Mage Tier 2', color: '#38bdf8', summary: 'Ricochet Bounce spells & +12% Cast Speed.', effects: { bounce: true, fireDelayMult: 0.88 } },
    { id: 't2_netherwind_robes', name: 'Netherwind Robes', tierSetId: 't2_netherwind', tierLabel: 'Mage Tier 2', color: '#38bdf8', summary: '+1.5 Shield Hearts & Chilling Frost bolts.', effects: { soulHearts: 3, chill: true } },
  ]),
  ...makeCoreRelics('mage', 'Mage', [
    { id: 'mage_core_mqg', name: 'Mind Quickening Gem', rarity: 'Legendary', tag: 'SPELL HASTE', color: '#3FC7EB', cost: 23, summary: '+22% Cast Speed & 18% faster Blink cooldown.', effects: { fireDelayMult: 0.78, cooldownMult: 0.82 } },
    { id: 'mage_core_dominance', name: 'Staff of Dominance', rarity: 'Legendary', tag: 'KIRIN TOR', color: '#818cf8', cost: 24, summary: '+1.2 Spell Power, +16% Crit & Piercing bolts.', effects: { damageFlat: 1.2, critChance: 0.16, pierce: true } },
    { id: 'mage_core_choker', name: 'Choker of the Fire Lord', rarity: 'Epic', tag: 'SPELL POWER', color: '#fb923c', cost: 20, summary: '+1.0 Spell Power & +70 Spell Range.', effects: { damageFlat: 1.0, rangeFlat: 70 } },
    { id: 'mage_core_archmage', name: 'Robe of the Archmage', rarity: 'Epic', tag: 'MANA SHIELD', color: '#60a5fa', cost: 19, summary: '+1.5 Shield Hearts, +14% Cast Speed & +1 Reroll Dice.', effects: { soulHearts: 3, fireDelayMult: 0.86, bonusRerolls: 1 } },
  ]),
  ...makeSpecRelics('mage', 'spec_mage_frost', 'Frost Mage', [
    { id: 'mage_frost_veins', name: 'Icy Veins Prism', rarity: 'Legendary', tag: 'ICY VEINS', color: '#38bdf8', cost: 24, summary: 'Twin Parallel Frostbolts + Chilling Frost & +12% Crit.', effects: { extraShots: 1, chill: true, critChance: 0.12 } },
    { id: 'mage_frost_winter', name: "Winter's Chill Grimoire", rarity: 'Epic', tag: 'SHATTER CRIT', color: '#67e8f9', cost: 20, summary: '+24% Shatter Crit Chance & +0.9 Spell Power.', effects: { critChance: 0.24, damageFlat: 0.9, chill: true } },
    { id: 'mage_frost_barrier', name: 'Ice Barrier Signet', rarity: 'Epic', tag: 'ICE BARRIER', color: '#93c5fd', cost: 19, summary: '+2 Shield Hearts, Orbital Frost Wisp & 20% faster Nova.', effects: { soulHearts: 4, orbitalWisp: true, cooldownMult: 0.8 } },
    { id: 'mage_frost_cone', name: 'Cone of Cold Shard', rarity: 'Rare', tag: 'FROST FAN', color: '#22d3ee', cost: 18, summary: 'Triple Spread Frostbolts + Ricochet Bounce.', effects: { spreadShots: 1, bounce: true } },
  ]),
  ...makeSpecRelics('mage', 'spec_mage_fire', 'Fire Mage', [
    { id: 'mage_fire_combustion', name: 'Combustion Igniter', rarity: 'Legendary', tag: 'COMBUSTION', color: '#f97316', cost: 24, summary: '+1.5 Spell Power, +24% Crit & searing Firelord Burn.', effects: { damageFlat: 1.5, critChance: 0.24, burn: true } },
    { id: 'mage_fire_pyro', name: 'Pyroblast Emberstone', rarity: 'Epic', tag: 'PYROBLAST', color: '#ef4444', cost: 21, summary: '+1.3 Spell Power, +32% massive Fireballs & Piercing.', effects: { damageFlat: 1.3, projectileScale: 0.32, pierce: true } },
    { id: 'mage_fire_hotstreak', name: 'Hot Streak Ruby', rarity: 'Epic', tag: 'HOT STREAK', color: '#fb923c', cost: 20, summary: '+20% Cast Speed, +16% Crit & +20 Move Speed.', effects: { fireDelayMult: 0.8, critChance: 0.16, moveSpeedFlat: 20 } },
    { id: 'mage_fire_blastwave', name: 'Blast Wave Bracers', rarity: 'Rare', tag: 'BLAST WAVE', color: '#facc15', cost: 17, summary: 'Spread Fireball fan + fiery Thorns blast when hit.', effects: { spreadShots: 1, thornsNova: true, burn: true } },
  ]),
  ...makeSpecRelics('mage', 'spec_mage_arcane', 'Arcane Mage', [
    { id: 'mage_arc_power', name: 'Arcane Power Crystal', rarity: 'Legendary', tag: 'ARCANE POWER', color: '#c084fc', cost: 24, summary: 'Twin Homing Arcane Bolts +1.0 Spell Power.', effects: { extraShots: 1, homing: true, damageFlat: 1.0 } },
    { id: 'mage_arc_pom', name: 'Presence of Mind Scroll', rarity: 'Epic', tag: 'INSTANT CAST', color: '#e879f9', cost: 20, summary: '+22% Cast Speed, Chain Lightning & 20% faster Blink.', effects: { fireDelayMult: 0.78, chainLightning: true, cooldownMult: 0.8 } },
    { id: 'mage_arc_evocation', name: 'Evocation Conduit', rarity: 'Epic', tag: 'ARCANE SURGE', color: '#a855f7', cost: 19, summary: '+1.5 Shield Hearts, Ricochet Bounce & +100 Range.', effects: { soulHearts: 3, bounce: true, rangeFlat: 100 } },
    { id: 'mage_arc_ring', name: 'Kirin Tor Spellweave Ring', rarity: 'Rare', tag: 'ARCANE BARRAGE', color: '#818cf8', cost: 18, summary: '+18% Crit Chance, +0.8 DMG & +24 Move Speed.', effects: { critChance: 0.18, damageFlat: 0.8, moveSpeedFlat: 24 } },
  ]),

  // =========================================================================
  // HUNTER — T1 Giantstalker, T2 Dragonstalker + BM / MM / Survival
  // =========================================================================
  ...makeTierPieces('hunter', [
    { id: 't1_giant_helm', name: 'Giantstalker Helmet', tierSetId: 't1_giantstalker', tierLabel: 'Hunter Tier 1', color: '#84cc16', summary: '+0.8 DMG & +90 Arrow Range.', effects: { damageFlat: 0.8, rangeFlat: 90 } },
    { id: 't1_giant_epaulets', name: 'Giantstalker Epaulets', tierSetId: 't1_giantstalker', tierLabel: 'Hunter Tier 1', color: '#84cc16', summary: '+14% Draw Speed & +45% Timber Wolf damage.', effects: { fireDelayMult: 0.86, petDamageBonus: 0.45 } },
    { id: 't1_giant_belt', name: 'Giantstalker Belt', tierSetId: 't1_giantstalker', tierLabel: 'Hunter Tier 1', color: '#84cc16', summary: '+1 Max Heart & +20% heavy arrows.', effects: { maxHearts: 1, projectileScale: 0.2, damageFlat: 0.5 } },
    { id: 't2_dragon_helm', name: 'Dragonstalker Helm', tierSetId: 't2_dragonstalker', tierLabel: 'Hunter Tier 2', color: '#22c55e', summary: '+1.0 DMG & +16% Critical Strike.', effects: { damageFlat: 1.0, critChance: 0.16 } },
    { id: 't2_dragon_spaulders', name: 'Dragonstalker Spaulders', tierSetId: 't2_dragonstalker', tierLabel: 'Hunter Tier 2', color: '#22c55e', summary: '+24 Move Speed & Piercing arrows.', effects: { moveSpeedFlat: 24, pierce: true } },
    { id: 't2_dragon_chest', name: 'Dragonstalker Breastplate', tierSetId: 't2_dragonstalker', tierLabel: 'Hunter Tier 2', color: '#22c55e', summary: '+1.5 Shield Hearts & 20% faster Multi-Shot.', effects: { soulHearts: 3, cooldownMult: 0.8 } },
  ]),
  ...makeCoreRelics('hunter', 'Hunter', [
    { id: 'hun_core_rhok', name: "Rhok'delar Bowstring", rarity: 'Legendary', tag: 'TRIPLE VOLLEY', color: '#a3e635', cost: 23, summary: 'Adds flanking Spread Shot fan +0.6 DMG.', effects: { spreadShots: 1, damageFlat: 0.6 } },
    { id: 'hun_core_ashjrethul', name: "Ashjre'thul Crossbow", rarity: 'Legendary', tag: 'HEAVY BOLT', color: '#4ade80', cost: 24, summary: '+1.3 DMG, Piercing Shots & +80 Range.', effects: { damageFlat: 1.3, pierce: true, rangeFlat: 80 } },
    { id: 'hun_core_quiver', name: 'Ancient Sinew Quiver', rarity: 'Epic', tag: 'RAPID FIRE', color: '#86efac', cost: 19, summary: '+18% Draw Speed & +22 Move Speed.', effects: { fireDelayMult: 0.82, moveSpeedFlat: 22 } },
    { id: 'hun_core_accuria', name: 'Band of Accuria', rarity: 'Rare', tag: 'DEADEYE', color: '#fbbf24', cost: 17, summary: '+18% Crit Chance & +10% Draw Speed.', effects: { critChance: 0.18, fireDelayMult: 0.9 } },
  ]),
  ...makeSpecRelics('hunter', 'spec_hunter_bm', 'Beast Mastery Hunter', [
    { id: 'hun_bm_wrath', name: 'Bestial Wrath Collar', rarity: 'Legendary', tag: 'BESTIAL WRATH', color: '#84cc16', cost: 24, summary: 'Timber Wolf deals +110% DMG, +0.9 DMG & 22% faster Frenzy.', effects: { petDamageBonus: 1.1, damageFlat: 0.9, cooldownMult: 0.78 } },
    { id: 'hun_bm_spiritbond', name: 'Spirit Bond Totem', rarity: 'Epic', tag: 'SPIRIT BOND', color: '#4ade80', cost: 20, summary: 'Lifesteal sustain, +1 Max Heart & +60% Wolf DMG.', effects: { lifesteal: true, maxHearts: 1, healHearts: 1, petDamageBonus: 0.6 } },
    { id: 'hun_bm_killcmd', name: 'Kill Command Whistle', rarity: 'Epic', tag: 'ALPHA PACK', color: '#a3e635', cost: 19, summary: '+18% Attack Speed, +24 Move Speed & +55% Wolf DMG.', effects: { fireDelayMult: 0.82, moveSpeedFlat: 24, petDamageBonus: 0.55 } },
    { id: 'hun_bm_intimidate', name: 'Intimidation Fang', rarity: 'Rare', tag: 'FROST FANG', color: '#38bdf8', cost: 17, summary: 'Arrows Chill foes, +16% Crit & +45% Wolf DMG.', effects: { chill: true, critChance: 0.16, petDamageBonus: 0.45 } },
  ]),
  ...makeSpecRelics('hunter', 'spec_hunter_mm', 'Marksmanship Hunter', [
    { id: 'hun_mm_aimed', name: 'Aimed Shot Sight', rarity: 'Legendary', tag: 'AIMED SHOT', color: '#4ade80', cost: 24, summary: '+1.5 DMG, +24% Crit Chance & +120 Range.', effects: { damageFlat: 1.5, critChance: 0.24, rangeFlat: 120 } },
    { id: 'hun_mm_trueshot', name: 'Trueshot Aura Crest', rarity: 'Epic', tag: 'TRUESHOT', color: '#86efac', cost: 21, summary: 'Twin Parallel Arrows +0.7 DMG.', effects: { extraShots: 1, damageFlat: 0.7 } },
    { id: 'hun_mm_barrage', name: 'Barrage Fletcher Gloves', rarity: 'Epic', tag: 'RICOCHET SHOT', color: '#22c55e', cost: 19, summary: 'Ricochet Bouncing Arrows +18% Draw Speed.', effects: { bounce: true, fireDelayMult: 0.82 } },
    { id: 'hun_mm_hawk', name: 'Aspect of the Hawk Charm', rarity: 'Rare', tag: 'HAWKEYE', color: '#facc15', cost: 17, summary: 'Homing Arrows +12% Draw Speed & +18 Move Speed.', effects: { homing: true, fireDelayMult: 0.88, moveSpeedFlat: 18 } },
  ]),
  ...makeSpecRelics('hunter', 'spec_hunter_survival', 'Survival Hunter', [
    { id: 'hun_surv_explosive', name: 'Explosive Trap Satchel', rarity: 'Legendary', tag: 'EXPLOSIVE SHOT', color: '#f97316', cost: 23, summary: '+1.2 DMG, Fire Burn DoT, +4 Bombs & Thorns blast.', effects: { damageFlat: 1.2, burn: true, bonusBombs: 4, thornsNova: true } },
    { id: 'hun_surv_wyvern', name: 'Wyvern Sting Vial', rarity: 'Epic', tag: 'WYVERN VENOM', color: '#a3e635', cost: 20, summary: 'Chilling + Burning arrows, +14% Draw Speed & Lifesteal.', effects: { chill: true, burn: true, fireDelayMult: 0.86, lifesteal: true } },
    { id: 'hun_surv_cheetah', name: 'Aspect of the Cheetah Boots', rarity: 'Epic', tag: 'TRAPPER AGILITY', color: '#f59e0b', cost: 19, summary: '+38 Move Speed, +1 Max Heart & 20% faster Multi-Shot.', effects: { moveSpeedFlat: 38, maxHearts: 1, cooldownMult: 0.8 } },
    { id: 'hun_surv_blackarrow', name: 'Black Arrow Quiver', rarity: 'Rare', tag: 'BLACK ARROW', color: '#c084fc', cost: 18, summary: 'Homing Piercing Arrows +0.8 DMG.', effects: { homing: true, pierce: true, damageFlat: 0.8 } },
  ]),

  // =========================================================================
  // ROGUE — T1 Nightslayer, T2 Bloodfang + Assassination / Subtlety / Combat
  // =========================================================================
  ...makeTierPieces('rogue', [
    { id: 't1_night_cover', name: 'Nightslayer Cover', tierSetId: 't1_nightslayer', tierLabel: 'Rogue Tier 1', color: '#facc15', summary: '+16% Crit Chance & +22 Move Speed.', effects: { critChance: 0.16, moveSpeedFlat: 22 } },
    { id: 't1_night_gloves', name: 'Nightslayer Gloves', tierSetId: 't1_nightslayer', tierLabel: 'Rogue Tier 1', color: '#facc15', summary: '+15% Attack Speed & +30% Combo Point gain.', effects: { fireDelayMult: 0.85, resourceGainBonus: 0.3 } },
    { id: 't1_night_boots', name: 'Nightslayer Boots', tierSetId: 't1_nightslayer', tierLabel: 'Rogue Tier 1', color: '#facc15', summary: '+26 Move Speed & 18% faster Shadowstep.', effects: { moveSpeedFlat: 26, cooldownMult: 0.82 } },
    { id: 't2_bloodfang_hood', name: 'Bloodfang Hood', tierSetId: 't2_bloodfang', tierLabel: 'Rogue Tier 2', color: '#ef4444', summary: '+18% Crit Chance & +0.8 DMG.', effects: { critChance: 0.18, damageFlat: 0.8 } },
    { id: 't2_bloodfang_gloves', name: 'Bloodfang Gloves', tierSetId: 't2_bloodfang', tierLabel: 'Rogue Tier 2', color: '#ef4444', summary: '+15% Attack Cadence & Vampiric Lifesteal.', effects: { fireDelayMult: 0.85, lifesteal: true } },
    { id: 't2_bloodfang_boots', name: 'Bloodfang Boots', tierSetId: 't2_bloodfang', tierLabel: 'Rogue Tier 2', color: '#ef4444', summary: '+28 Move Speed & +1 Reroll Dice.', effects: { moveSpeedFlat: 28, bonusRerolls: 1 } },
  ]),
  ...makeCoreRelics('rogue', 'Rogue', [
    { id: 'rog_core_warglaive', name: 'Warglaive of Azzinoth', rarity: 'Legendary', tag: 'TWIN BLADES', color: '#4ade80', cost: 25, summary: 'Fires Twin Parallel Daggers +0.5 DMG.', effects: { extraShots: 1, damageFlat: 0.5 } },
    { id: 'rog_core_felstriker', name: 'Felstriker', rarity: 'Legendary', tag: 'GUARANTEED CRIT', color: '#fde047', cost: 23, summary: '+26% Critical Strike Chance & +12% Attack Speed.', effects: { critChance: 0.26, fireDelayMult: 0.88 } },
    { id: 'rog_core_barman', name: 'Barman Shanker', rarity: 'Epic', tag: 'BLEED SHANK', color: '#fb7185', cost: 19, summary: 'Burn DoT, +0.9 DMG & +25% Combo Point gain.', effects: { burn: true, damageFlat: 0.9, resourceGainBonus: 0.25 } },
    { id: 'rog_core_cloak', name: 'Cloak of Shadows', rarity: 'Epic', tag: 'EVASION', color: '#c084fc', cost: 20, summary: '+1.5 Shield Hearts, +22 Move Speed & 18% faster Skill.', effects: { soulHearts: 3, moveSpeedFlat: 22, cooldownMult: 0.82 } },
  ]),
  ...makeSpecRelics('rogue', 'spec_rogue_assassination', 'Assassination Rogue', [
    { id: 'rog_ass_envenom', name: 'Envenom Poison Vial', rarity: 'Legendary', tag: 'DEADLY POISON', color: '#84cc16', cost: 24, summary: '+1.2 DMG, Burn + Chill Dual Poisons & +14% Haste.', effects: { damageFlat: 1.2, burn: true, chill: true, fireDelayMult: 0.86 } },
    { id: 'rog_ass_mutilate', name: 'Mutilate Twin Fangs', rarity: 'Epic', tag: 'MUTILATE', color: '#a3e635', cost: 22, summary: 'Twin Daggers + +35% Combo Point generation.', effects: { extraShots: 1, resourceGainBonus: 0.35 } },
    { id: 'rog_ass_coldblood', name: 'Cold Blood Signet', rarity: 'Epic', tag: 'COLD BLOOD', color: '#67e8f9', cost: 20, summary: '+25% Crit Chance, Piercing Daggers & +0.7 DMG.', effects: { critChance: 0.25, pierce: true, damageFlat: 0.7 } },
    { id: 'rog_ass_leeching', name: 'Leeching Venom Flask', rarity: 'Rare', tag: 'LEECH VENOM', color: '#4ade80', cost: 17, summary: 'Vampiric Lifesteal, +1 Max Heart & +16 Move Speed.', effects: { lifesteal: true, maxHearts: 1, moveSpeedFlat: 16 } },
  ]),
  ...makeSpecRelics('rogue', 'spec_rogue_subtlety', 'Subtlety Rogue', [
    { id: 'rog_sub_ambush', name: 'Shadowstrike Dirk', rarity: 'Legendary', tag: 'AMBUSH CRIT', color: '#facc15', cost: 24, summary: '+1.4 DMG, +26% Crit & Piercing Shadow Daggers.', effects: { damageFlat: 1.4, critChance: 0.26, pierce: true } },
    { id: 'rog_sub_dance', name: 'Shadow Dance Cowl', rarity: 'Epic', tag: 'SHADOW DANCE', color: '#c084fc', cost: 21, summary: '28% faster Shadowstep, +28 Move Speed & +1.5 Shield Hearts.', effects: { cooldownMult: 0.72, moveSpeedFlat: 28, soulHearts: 3 } },
    { id: 'rog_sub_premed', name: 'Premeditation Seal', rarity: 'Epic', tag: 'COMBO MASTER', color: '#fef08a', cost: 19, summary: 'Homing Daggers, +50% Combo Points & +12% Haste.', effects: { homing: true, resourceGainBonus: 0.5, fireDelayMult: 0.88 } },
    { id: 'rog_sub_smoke', name: 'Vanish Smoke Pouch', rarity: 'Rare', tag: 'TRICKSTER', color: '#94a3b8', cost: 17, summary: 'Ricochet Bouncing Daggers, +2 Bombs & +70 Range.', effects: { bounce: true, bonusBombs: 2, rangeFlat: 70 } },
  ]),
  ...makeSpecRelics('rogue', 'spec_rogue_combat', 'Combat Rogue', [
    { id: 'rog_com_adrenaline', name: 'Adrenaline Rush Emblem', rarity: 'Legendary', tag: 'ADRENALINE', color: '#fb923c', cost: 24, summary: '+24% Attack Speed, +24 Move Speed & +0.8 DMG.', effects: { fireDelayMult: 0.76, moveSpeedFlat: 24, damageFlat: 0.8 } },
    { id: 'rog_com_flurry', name: 'Blade Flurry Scimitar', rarity: 'Epic', tag: 'BLADE FLURRY', color: '#f97316', cost: 22, summary: 'Spread Fan of Blades + Chain Lightning sparks.', effects: { spreadShots: 1, chainLightning: true } },
    { id: 'rog_com_riposte', name: 'Riposte Buckler', rarity: 'Epic', tag: 'DUELIST', color: '#facc15', cost: 19, summary: '+1 Max Heart, +1 Shield Heart & Thorns counterblast.', effects: { maxHearts: 1, soulHearts: 2, thornsNova: true } },
    { id: 'rog_com_swords', name: 'Sword Specialization Hilt', rarity: 'Rare', tag: 'EXTRA SWING', color: '#fdba74', cost: 18, summary: '+1.0 DMG, +16% Crit & +20% larger blades.', effects: { damageFlat: 1.0, critChance: 0.16, projectileScale: 0.2 } },
  ]),

  // =========================================================================
  // PRIEST — T1 Prophecy, T2 Transcendence + Holy / Shadow / Discipline
  // =========================================================================
  ...makeTierPieces('priest', [
    { id: 't1_proph_circlet', name: 'Circlet of Prophecy', tierSetId: 't1_prophecy', tierLabel: 'Priest Tier 1', color: '#fef08a', summary: '+1.5 Shield Hearts & +0.7 Spell Power.', effects: { soulHearts: 3, damageFlat: 0.7 } },
    { id: 't1_proph_mantle', name: 'Mantle of Prophecy', tierSetId: 't1_prophecy', tierLabel: 'Priest Tier 1', color: '#fef08a', summary: '+15% Cast Speed & 18% faster Holy Nova.', effects: { fireDelayMult: 0.85, cooldownMult: 0.82 } },
    { id: 't1_proph_robes', name: 'Robes of Prophecy', tierSetId: 't1_prophecy', tierLabel: 'Priest Tier 1', color: '#fef08a', summary: '+1 Max Heart (heals +1) & +35% Atonement gain.', effects: { maxHearts: 1, healHearts: 1, resourceGainBonus: 0.35 } },
    { id: 't2_trans_halo', name: 'Halo of Transcendence', tierSetId: 't2_transcendence', tierLabel: 'Priest Tier 2', color: '#c084fc', summary: '+1.0 Spell Power & Orbital Light Wisp.', effects: { damageFlat: 1.0, orbitalWisp: true } },
    { id: 't2_trans_pauldrons', name: 'Pauldrons of Transcendence', tierSetId: 't2_transcendence', tierLabel: 'Priest Tier 2', color: '#c084fc', summary: '+2 Shield Hearts & +14% Cast Speed.', effects: { soulHearts: 4, fireDelayMult: 0.86 } },
    { id: 't2_trans_robes', name: 'Robes of Transcendence', tierSetId: 't2_transcendence', tierLabel: 'Priest Tier 2', color: '#c084fc', summary: 'Piercing Bolts & +20 Move Speed.', effects: { pierce: true, moveSpeedFlat: 20 } },
  ]),
  ...makeCoreRelics('priest', 'Priest', [
    { id: 'pri_core_eye', name: 'Eye of Divinity', rarity: 'Legendary', tag: 'HOLY ORBIT', color: '#fef08a', cost: 22, summary: 'Orbital Holy Wisp +1.0 Spell Power & +1 Shield Heart.', effects: { orbitalWisp: true, damageFlat: 1.0, soulHearts: 2 } },
    { id: 'pri_core_rejuv', name: 'Rejuvenating Gem', rarity: 'Epic', tag: 'SANCTUARY', color: '#4ade80', cost: 20, summary: '+1 Max Heart, Lifesteal sustain & +12% Cast Speed.', effects: { maxHearts: 1, healHearts: 1, lifesteal: true, fireDelayMult: 0.88 } },
    { id: 'pri_core_truefaith', name: 'Truefaith Vestments', rarity: 'Epic', tag: 'LIGHTWELL', color: '#93c5fd', cost: 20, summary: '+2 Shield Hearts & 22% faster Holy Nova CD.', effects: { soulHearts: 4, cooldownMult: 0.78 } },
    { id: 'pri_core_scroll', name: 'Prayer of Fortitude Scroll', rarity: 'Rare', tag: 'FORTITUDE', color: '#e2e8f0', cost: 17, summary: '+2 Max Red Hearts & +65 Spell Range.', effects: { maxHearts: 2, healHearts: 1, rangeFlat: 65 } },
  ]),
  ...makeSpecRelics('priest', 'spec_priest_holy', 'Holy Priest', [
    { id: 'pri_holy_naaru', name: 'Naaru Beacon Censer', rarity: 'Legendary', tag: 'RADIANT NOVA', color: '#fde047', cost: 24, summary: 'Spread Radiant Bolts, +1.0 DMG & 22% faster Holy Nova.', effects: { spreadShots: 1, damageFlat: 1.0, cooldownMult: 0.78 } },
    { id: 'pri_holy_spirit', name: 'Spirit of Redemption Chalice', rarity: 'Epic', tag: 'REDEMPTION', color: '#fef08a', cost: 20, summary: '+2 Shield Hearts, Lifesteal & +16% Cast Speed.', effects: { soulHearts: 4, lifesteal: true, fireDelayMult: 0.84 } },
    { id: 'pri_holy_fire', name: 'Holy Fire Scepter', rarity: 'Epic', tag: 'HOLY FIRE', color: '#fb923c', cost: 20, summary: 'Searing Burn DoT, +1.2 Spell Power & +16% Crit.', effects: { burn: true, damageFlat: 1.2, critChance: 0.16 } },
    { id: 'pri_holy_seraph', name: 'Seraphic Wings Mantle', rarity: 'Rare', tag: 'ANGELIC', color: '#f8fafc', cost: 17, summary: '+28 Move Speed, Homing Smite & +1 Max Heart.', effects: { moveSpeedFlat: 28, homing: true, maxHearts: 1 } },
  ]),
  ...makeSpecRelics('priest', 'spec_priest_shadow', 'Shadow Priest', [
    { id: 'pri_shad_weaving', name: 'Shadow Weaving Grimoire', rarity: 'Legendary', tag: 'SHADOWFORM', color: '#a855f7', cost: 24, summary: 'Twin Homing Void Bolts +1.1 Spell Power.', effects: { extraShots: 1, homing: true, damageFlat: 1.1 } },
    { id: 'pri_shad_vampiric', name: 'Vampiric Embrace Urn', rarity: 'Epic', tag: 'VAMPIRIC', color: '#e11d48', cost: 20, summary: 'Lifesteal, +1.0 DMG & Void Burn DoT.', effects: { lifesteal: true, damageFlat: 1.0, burn: true } },
    { id: 'pri_shad_mindflay', name: 'Mind Flay Focus', rarity: 'Epic', tag: 'MIND FLAY', color: '#c084fc', cost: 20, summary: 'Chilling Void Bolts, +20% Cast Speed & Piercing.', effects: { chill: true, fireDelayMult: 0.8, pierce: true } },
    { id: 'pri_shad_blackout', name: 'Blackout Runestone', rarity: 'Rare', tag: 'VOID CRIT', color: '#818cf8', cost: 18, summary: '+22% Crit Chance, Chain Lightning & +70 Range.', effects: { critChance: 0.22, chainLightning: true, rangeFlat: 70 } },
  ]),
  ...makeSpecRelics('priest', 'spec_priest_disc', 'Discipline Priest', [
    { id: 'pri_disc_penance', name: 'Penance Prism', rarity: 'Legendary', tag: 'PENANCE VOLLEY', color: '#60a5fa', cost: 24, summary: 'Twin Piercing Penance Bolts +18% Cast Speed.', effects: { extraShots: 1, pierce: true, fireDelayMult: 0.82 } },
    { id: 'pri_disc_powerinf', name: 'Power Infusion Sigil', rarity: 'Epic', tag: 'POWER INFUSION', color: '#93c5fd', cost: 21, summary: '+22% Cast Speed, +1.0 DMG & 20% faster Skill.', effects: { fireDelayMult: 0.78, damageFlat: 1.0, cooldownMult: 0.8 } },
    { id: 'pri_disc_aegis', name: 'Divine Aegis Mantle', rarity: 'Epic', tag: 'DIVINE AEGIS', color: '#38bdf8', cost: 20, summary: '+2.5 Shield Hearts, Thorns blast & +50% Atonement.', effects: { soulHearts: 5, thornsNova: true, resourceGainBonus: 0.5 } },
    { id: 'pri_disc_reflect', name: 'Reflective Shield Mirror', rarity: 'Rare', tag: 'RICOCHET WARD', color: '#bfdbfe', cost: 17, summary: 'Ricochet Bouncing Bolts, Orbital Wisp & +14% Crit.', effects: { bounce: true, orbitalWisp: true, critChance: 0.14 } },
  ]),

  // =========================================================================
  // WARLOCK — T1 Felheart, T2 Nemesis + Affliction / Destruction / Demonology
  // =========================================================================
  ...makeTierPieces('warlock', [
    { id: 't1_fel_horns', name: 'Felheart Horns', tierSetId: 't1_felheart', tierLabel: 'Warlock Tier 1', color: '#a855f7', summary: '+1.0 Spell Power & +1 Max Heart.', effects: { damageFlat: 1.0, maxHearts: 1 } },
    { id: 't1_fel_shoulder', name: 'Felheart Shoulder Pads', tierSetId: 't1_felheart', tierLabel: 'Warlock Tier 1', color: '#a855f7', summary: 'Fel Burn DoT & +45% Fel Imp damage.', effects: { burn: true, petDamageBonus: 0.45 } },
    { id: 't1_fel_robes', name: 'Felheart Robes', tierSetId: 't1_felheart', tierLabel: 'Warlock Tier 1', color: '#a855f7', summary: 'Vampiric Drain Lifesteal & +14% Cast Speed.', effects: { lifesteal: true, fireDelayMult: 0.86 } },
    { id: 't2_nem_skullcap', name: 'Nemesis Skullcap', tierSetId: 't2_nemesis', tierLabel: 'Warlock Tier 2', color: '#4ade80', summary: '+1.2 Spell Power & +16% Spell Crit.', effects: { damageFlat: 1.2, critChance: 0.16 } },
    { id: 't2_nem_spaulders', name: 'Nemesis Spaulders', tierSetId: 't2_nemesis', tierLabel: 'Warlock Tier 2', color: '#4ade80', summary: '+22% heavier Chaos Bolts & Piercing Fel.', effects: { projectileScale: 0.22, pierce: true } },
    { id: 't2_nem_robes', name: 'Nemesis Robes', tierSetId: 't2_nemesis', tierLabel: 'Warlock Tier 2', color: '#4ade80', summary: '+1.5 Shield Hearts & 20% faster Chaos Nova.', effects: { soulHearts: 3, cooldownMult: 0.8 } },
  ]),
  ...makeCoreRelics('warlock', 'Warlock', [
    { id: 'warl_core_guldan', name: "Skull of Gul'dan", rarity: 'Legendary', tag: 'HOMING FEL', color: '#c084fc', cost: 24, summary: 'Homing Fel Bolts, +0.9 Spell Power & +12% Haste.', effects: { homing: true, damageFlat: 0.9, fireDelayMult: 0.88 } },
    { id: 'warl_core_tear', name: "Neltharion's Tear", rarity: 'Legendary', tag: 'SHADOW POWER', color: '#8788EE', cost: 23, summary: '+1.3 Spell Power & +85 Spell Range.', effects: { damageFlat: 1.3, rangeFlat: 85 } },
    { id: 'warl_core_soulstone', name: 'Major Soulstone', rarity: 'Epic', tag: 'SOUL WARD', color: '#4ade80', cost: 19, summary: '+1 Max Heart, +1.5 Shield Hearts & Lifesteal.', effects: { maxHearts: 1, soulHearts: 3, lifesteal: true } },
    { id: 'warl_core_void', name: 'Robe of the Void', rarity: 'Epic', tag: 'DARK PACT', color: '#9333ea', cost: 19, summary: '+16% Cast Speed, +20 Move Speed & +1 Reroll Dice.', effects: { fireDelayMult: 0.84, moveSpeedFlat: 20, bonusRerolls: 1 } },
  ]),
  ...makeSpecRelics('warlock', 'spec_warlock_affliction', 'Affliction Warlock', [
    { id: 'warl_aff_siphon', name: 'Siphon Life Phylactery', rarity: 'Legendary', tag: 'SIPHON LIFE', color: '#a855f7', cost: 24, summary: 'Spread Curse Bolts, Lifesteal & Burn DoT.', effects: { spreadShots: 1, lifesteal: true, burn: true } },
    { id: 'warl_aff_agony', name: 'Curse of Agony Tome', rarity: 'Epic', tag: 'AGONY DOT', color: '#c084fc', cost: 20, summary: 'Homing Chilling Curses +1.1 Spell Power.', effects: { homing: true, chill: true, damageFlat: 1.1 } },
    { id: 'warl_aff_nightfall', name: 'Nightfall Shadow Band', rarity: 'Epic', tag: 'NIGHTFALL', color: '#818cf8', cost: 20, summary: '+24% Cast Speed & 22% faster Chaos Nova.', effects: { fireDelayMult: 0.76, cooldownMult: 0.78 } },
    { id: 'warl_aff_exhaust', name: 'Dark Pact Talisman', rarity: 'Rare', tag: 'SOUL DRAIN', color: '#e879f9', cost: 17, summary: '+1 Max Heart, +1.5 Shield Hearts & +80 Range.', effects: { maxHearts: 1, soulHearts: 3, rangeFlat: 80 } },
  ]),
  ...makeSpecRelics('warlock', 'spec_warlock_destruction', 'Destruction Warlock', [
    { id: 'warl_des_ruin', name: 'Ruin Grimoire', rarity: 'Legendary', tag: 'RUIN CRIT', color: '#4ade80', cost: 24, summary: '+1.6 Spell Power, +26% Crit & oversized Fel Bolts.', effects: { damageFlat: 1.6, critChance: 0.26, projectileScale: 0.28 } },
    { id: 'warl_des_conflag', name: 'Conflagrate Brazier', rarity: 'Epic', tag: 'CONFLAGRATE', color: '#f97316', cost: 21, summary: 'Twin Chaos Bolts + searing Firelord Burn.', effects: { extraShots: 1, burn: true } },
    { id: 'warl_des_shadowburn', name: 'Shadowburn Shard', rarity: 'Epic', tag: 'SHADOWBURN', color: '#22c55e', cost: 20, summary: 'Piercing Bolts, +18% Cast Speed & +0.8 DMG.', effects: { pierce: true, fireDelayMult: 0.82, damageFlat: 0.8 } },
    { id: 'warl_des_hellfire', name: 'Hellfire Bracers', rarity: 'Rare', tag: 'HELLFIRE', color: '#ef4444', cost: 17, summary: 'Thorns Fire Nova, +2 Bombs & +0.9 DMG.', effects: { thornsNova: true, bonusBombs: 2, damageFlat: 0.9 } },
  ]),
  ...makeSpecRelics('warlock', 'spec_warlock_demo', 'Demonology Warlock', [
    { id: 'warl_dem_soullink', name: 'Soul Link Medallion', rarity: 'Legendary', tag: 'SOUL LINK', color: '#ec4899', cost: 24, summary: '+2 Shield Hearts, +1 Max Heart & Fel Imp hits +120% harder.', effects: { soulHearts: 4, maxHearts: 1, healHearts: 1, petDamageBonus: 1.2 } },
    { id: 'warl_dem_master', name: 'Master Demonologist Crest', rarity: 'Epic', tag: 'FEL LEGION', color: '#f472b6', cost: 21, summary: 'Orbital Soul Wisp, +80% Fel Imp DMG & +1.0 DMG.', effects: { orbitalWisp: true, petDamageBonus: 0.8, damageFlat: 1.0 } },
    { id: 'warl_dem_demonic', name: 'Demonic Sacrifice Skull', rarity: 'Epic', tag: 'FEL POWER', color: '#c084fc', cost: 20, summary: 'Chain Lightning Fel Arcs, +16% Cast Speed & +60% Imp DMG.', effects: { chainLightning: true, fireDelayMult: 0.84, petDamageBonus: 0.6 } },
    { id: 'warl_dem_felarmor', name: 'Fel Armor Mantle', rarity: 'Rare', tag: 'FEL ARMOR', color: '#4ade80', cost: 18, summary: 'Lifesteal, Thorns Nova & +20 Move Speed.', effects: { lifesteal: true, thornsNova: true, moveSpeedFlat: 20 } },
  ]),

  // =========================================================================
  // PALADIN — T1 Lawbringer, T2 Judgment + Retribution / Protection / Holy
  // =========================================================================
  ...makeTierPieces('paladin', [
    { id: 't1_law_helm', name: 'Lawbringer Helm', tierSetId: 't1_lawbringer', tierLabel: 'Paladin Tier 1', color: '#fef08a', summary: '+1 Max Red Heart & +1 Shield Heart.', effects: { maxHearts: 1, healHearts: 1, soulHearts: 2 } },
    { id: 't1_law_spaulders', name: 'Lawbringer Spaulders', tierSetId: 't1_lawbringer', tierLabel: 'Paladin Tier 1', color: '#fef08a', summary: '+0.8 DMG & +35% Holy Power generation.', effects: { damageFlat: 0.8, resourceGainBonus: 0.35 } },
    { id: 't1_law_chest', name: 'Lawbringer Chestguard', tierSetId: 't1_lawbringer', tierLabel: 'Paladin Tier 1', color: '#fef08a', summary: '20% faster Consecration & +18 Move Speed.', effects: { cooldownMult: 0.8, moveSpeedFlat: 18 } },
    { id: 't2_judgment_crown', name: 'Judgment Crown', tierSetId: 't2_judgment', tierLabel: 'Paladin Tier 2', color: '#facc15', summary: '+0.9 DMG & +1.5 Shield Hearts.', effects: { damageFlat: 0.9, soulHearts: 3 } },
    { id: 't2_judgment_spaulders', name: 'Judgment Spaulders', tierSetId: 't2_judgment', tierLabel: 'Paladin Tier 2', color: '#facc15', summary: '+14% Attack Speed & Piercing Light.', effects: { fireDelayMult: 0.86, pierce: true } },
    { id: 't2_judgment_plate', name: 'Judgment Breastplate', tierSetId: 't2_judgment', tierLabel: 'Paladin Tier 2', color: '#facc15', summary: '+1 Max Heart & 18% faster Divine Shield.', effects: { maxHearts: 1, cooldownMult: 0.82 } },
  ]),
  ...makeCoreRelics('paladin', 'Paladin', [
    { id: 'pal_core_ashbringer', name: 'Ashbringer Fragment', rarity: 'Legendary', tag: 'ASHBRINGER', color: '#fde047', cost: 24, summary: 'Piercing Radiant Hammers +1.2 DMG & Burn DoT.', effects: { pierce: true, damageFlat: 1.2, burn: true } },
    { id: 'pal_core_libram', name: 'Libram of Hope', rarity: 'Epic', tag: 'HOLY POWER', color: '#F48CBA', cost: 20, summary: '+1.5 Shield Hearts, +40% Holy Power & +12% Haste.', effects: { soulHearts: 3, resourceGainBonus: 0.4, fireDelayMult: 0.88 } },
    { id: 'pal_core_crusader', name: 'Seal of the Crusader', rarity: 'Epic', tag: 'ZEALOT', color: '#facc15', cost: 19, summary: '+18% Attack Cadence & +22 Move Speed.', effects: { fireDelayMult: 0.82, moveSpeedFlat: 22 } },
    { id: 'pal_core_aegis', name: 'Shield of the Light', rarity: 'Rare', tag: 'LIGHT WARD', color: '#93c5fd', cost: 17, summary: 'Orbital Holy Wisp & +1 Max Heart.', effects: { orbitalWisp: true, maxHearts: 1 } },
  ]),
  ...makeSpecRelics('paladin', 'spec_paladin_ret', 'Retribution Paladin', [
    { id: 'pal_ret_command', name: 'Seal of Command Blade', rarity: 'Legendary', tag: 'SEAL OF COMMAND', color: '#f472b6', cost: 24, summary: 'Twin Radiant Hammers +1.0 DMG & +16% Crit.', effects: { extraShots: 1, damageFlat: 1.0, critChance: 0.16 } },
    { id: 'pal_ret_vengeance', name: 'Vengeance Signet', rarity: 'Epic', tag: 'VENGEANCE', color: '#fde047', cost: 20, summary: '+24% Crit Chance, +1.1 DMG & +24% larger Hammers.', effects: { critChance: 0.24, damageFlat: 1.1, projectileScale: 0.24 } },
    { id: 'pal_ret_wings', name: 'Avenging Wrath Plume', rarity: 'Epic', tag: 'CRUSADE WINGS', color: '#facc15', cost: 21, summary: '+18% Attack Speed, Chain Lightning & +24 Move Speed.', effects: { fireDelayMult: 0.82, chainLightning: true, moveSpeedFlat: 24 } },
    { id: 'pal_ret_sanctity', name: 'Sanctity Aura Chalice', rarity: 'Rare', tag: 'SANCTITY', color: '#fb923c', cost: 18, summary: 'Spread Hammer Volley + Fire Burn DoT.', effects: { spreadShots: 1, burn: true } },
  ]),
  ...makeSpecRelics('paladin', 'spec_paladin_prot', 'Protection Paladin', [
    { id: 'pal_prot_avenger', name: "Avenger's Shield Crest", rarity: 'Legendary', tag: 'AVENGER SHIELD', color: '#60a5fa', cost: 24, summary: 'Bouncing Chilling Shields + Chain Lightning & +1.0 DMG.', effects: { bounce: true, chill: true, chainLightning: true, damageFlat: 1.0 } },
    { id: 'pal_prot_redoubt', name: 'Redoubt Tower Shield', rarity: 'Epic', tag: 'REDOUBT', color: '#93c5fd', cost: 20, summary: '+2.5 Shield Hearts & fiery Thorns counterblast.', effects: { soulHearts: 5, thornsNova: true } },
    { id: 'pal_prot_sanctuary', name: 'Blessing of Sanctuary', rarity: 'Epic', tag: 'SANCTUARY', color: '#38bdf8', cost: 19, summary: '+2 Max Hearts (heals +1) & 22% faster Divine Shield.', effects: { maxHearts: 2, healHearts: 1, cooldownMult: 0.78 } },
    { id: 'pal_prot_reckoning', name: 'Reckoning Gauntlets', rarity: 'Rare', tag: 'RECKONING', color: '#fde047', cost: 18, summary: 'Orbital Wisp, +16% Attack Speed & +35% Holy Power.', effects: { orbitalWisp: true, fireDelayMult: 0.84, resourceGainBonus: 0.35 } },
  ]),
  ...makeSpecRelics('paladin', 'spec_paladin_holy', 'Holy Paladin', [
    { id: 'pal_holy_shock', name: 'Holy Shock Relic', rarity: 'Legendary', tag: 'HOLY SHOCK', color: '#fef08a', cost: 24, summary: 'Homing Crit Light (+22% Crit, +1.1 DMG, +16% Cast Speed).', effects: { homing: true, critChance: 0.22, damageFlat: 1.1, fireDelayMult: 0.84 } },
    { id: 'pal_holy_illumination', name: 'Illumination Libram', rarity: 'Epic', tag: 'ILLUMINATION', color: '#fde047', cost: 20, summary: '26% faster Consecration, +1.5 Shield Hearts & Lifesteal.', effects: { cooldownMult: 0.74, soulHearts: 3, lifesteal: true } },
    { id: 'pal_holy_beacon', name: 'Beacon of Light Lantern', rarity: 'Epic', tag: 'BEACON OF LIGHT', color: '#facc15', cost: 20, summary: 'Orbital Holy Wisp, +1 Max Heart & +80 Range.', effects: { orbitalWisp: true, maxHearts: 1, healHearts: 1, rangeFlat: 80 } },
    { id: 'pal_holy_favor', name: 'Divine Favor Ring', rarity: 'Rare', tag: 'DIVINE FAVOR', color: '#f8fafc', cost: 18, summary: 'Spread Radiant Bolts & +18 Move Speed.', effects: { spreadShots: 1, moveSpeedFlat: 18 } },
  ]),

  // =========================================================================
  // SHAMAN — T1 Earthfury, T2 Ten Storms + Elemental / Enhancement / Resto
  // =========================================================================
  ...makeTierPieces('shaman', [
    { id: 't1_earth_helm', name: 'Earthfury Helmet', tierSetId: 't1_earthfury', tierLabel: 'Shaman Tier 1', color: '#38bdf8', summary: '+1 Max Heart & +55% Storm Totem zap power.', effects: { maxHearts: 1, petDamageBonus: 0.55 } },
    { id: 't1_earth_epaulets', name: 'Earthfury Epaulets', tierSetId: 't1_earthfury', tierLabel: 'Shaman Tier 1', color: '#38bdf8', summary: '+0.9 DMG & 18% faster Storm Totem CD.', effects: { damageFlat: 0.9, cooldownMult: 0.82 } },
    { id: 't1_earth_vest', name: 'Earthfury Vestments', tierSetId: 't1_earthfury', tierLabel: 'Shaman Tier 1', color: '#38bdf8', summary: '+1.5 Shield Hearts & +14% Cast Speed.', effects: { soulHearts: 3, fireDelayMult: 0.86 } },
    { id: 't2_storms_helm', name: 'Helmet of Ten Storms', tierSetId: 't2_ten_storms', tierLabel: 'Shaman Tier 2', color: '#0070DD', summary: 'Chain Lightning arcs +1.0 Spell Power.', effects: { chainLightning: true, damageFlat: 1.0 } },
    { id: 't2_storms_epaulets', name: 'Epaulets of Ten Storms', tierSetId: 't2_ten_storms', tierLabel: 'Shaman Tier 2', color: '#0070DD', summary: '+16% Crit Chance & +22 Move Speed.', effects: { critChance: 0.16, moveSpeedFlat: 22 } },
    { id: 't2_storms_plate', name: 'Breastplate of Ten Storms', tierSetId: 't2_ten_storms', tierLabel: 'Shaman Tier 2', color: '#0070DD', summary: '+1.5 Shield Hearts & Ricochet Storm bolts.', effects: { soulHearts: 3, bounce: true } },
  ]),
  ...makeCoreRelics('shaman', 'Shaman', [
    { id: 'sha_core_thunderfury', name: 'Thunderfury Shard', rarity: 'Legendary', tag: 'CHAIN STORM', color: '#38bdf8', cost: 24, summary: 'Chain Lightning arcs +1.0 DMG & +12% Haste.', effects: { chainLightning: true, damageFlat: 1.0, fireDelayMult: 0.88 } },
    { id: 'sha_core_sulfuras', name: 'Sulfuras Flame Totem', rarity: 'Legendary', tag: 'MOLTEN SHOCK', color: '#f97316', cost: 24, summary: '+1.3 DMG, Firelord Burn & +20% heavy bolts.', effects: { damageFlat: 1.3, burn: true, projectileScale: 0.2 } },
    { id: 'sha_core_ghostwolf', name: 'Ghost Wolf Pelt', rarity: 'Epic', tag: 'GHOST WOLF', color: '#60a5fa', cost: 18, summary: '+32 Move Speed & 18% faster Totem recharge.', effects: { moveSpeedFlat: 32, cooldownMult: 0.82 } },
    { id: 'sha_core_ankh', name: 'Reincarnation Ankh', rarity: 'Epic', tag: 'ANKH WARD', color: '#facc15', cost: 20, summary: '+1 Max Heart, +1.5 Shield Hearts & +1 Reroll Dice.', effects: { maxHearts: 1, healHearts: 1, soulHearts: 3, bonusRerolls: 1 } },
  ]),
  ...makeSpecRelics('shaman', 'spec_shaman_elemental', 'Elemental Shaman', [
    { id: 'sha_ele_mastery', name: 'Elemental Mastery Coil', rarity: 'Legendary', tag: 'STORM OVERLOAD', color: '#38bdf8', cost: 24, summary: 'Twin Chain Lightning Bolts +20% Crit Chance.', effects: { extraShots: 1, chainLightning: true, critChance: 0.2 } },
    { id: 'sha_ele_lava', name: 'Lava Burst Magma Stone', rarity: 'Epic', tag: 'LAVA BURST', color: '#f97316', cost: 21, summary: '+1.4 Spell Power, Burn DoT & Piercing bolts.', effects: { damageFlat: 1.4, burn: true, pierce: true } },
    { id: 'sha_ele_fury', name: 'Elemental Fury Totem', rarity: 'Epic', tag: 'LIGHTNING FURY', color: '#67e8f9', cost: 20, summary: '+20% Cast Speed, +80 Range & +65% Totem DMG.', effects: { fireDelayMult: 0.8, rangeFlat: 80, petDamageBonus: 0.65 } },
    { id: 'sha_ele_forked', name: 'Forked Lightning Rod', rarity: 'Rare', tag: 'FORKED STORM', color: '#60a5fa', cost: 18, summary: 'Spread Lightning Fan + Ricochet Bounce.', effects: { spreadShots: 1, bounce: true } },
  ]),
  ...makeSpecRelics('shaman', 'spec_shaman_enhancement', 'Enhancement Shaman', [
    { id: 'sha_enh_windfury', name: 'Windfury Totem Heart', rarity: 'Legendary', tag: 'WINDFURY', color: '#fb923c', cost: 24, summary: '+24% Attack Speed, +28 Move Speed & +1.0 DMG.', effects: { fireDelayMult: 0.76, moveSpeedFlat: 28, damageFlat: 1.0 } },
    { id: 'sha_enh_stormstrike', name: 'Stormstrike Axe Shard', rarity: 'Epic', tag: 'STORMSTRIKE', color: '#facc15', cost: 21, summary: 'Chain Lightning + +22% Crit & +0.9 DMG.', effects: { chainLightning: true, critChance: 0.22, damageFlat: 0.9 } },
    { id: 'sha_enh_frostbrand', name: 'Frostbrand Weapon Oil', rarity: 'Epic', tag: 'FROSTFIRE AXE', color: '#38bdf8', cost: 20, summary: 'Chilling + Burning strikes & Lifesteal sustain.', effects: { chill: true, burn: true, lifesteal: true } },
    { id: 'sha_enh_flurry', name: 'Shamanistic Rage Band', rarity: 'Rare', tag: 'RAGE WARD', color: '#f97316', cost: 18, summary: '+1 Max Heart, +1 Shield Heart & Thorns shockwave.', effects: { maxHearts: 1, soulHearts: 2, thornsNova: true } },
  ]),
  ...makeSpecRelics('shaman', 'spec_shaman_resto', 'Restoration Shaman', [
    { id: 'sha_res_tide', name: 'Mana Tide Totem Relic', rarity: 'Legendary', tag: 'TOTEM MASTER', color: '#2dd4bf', cost: 24, summary: 'Storm Totem hits +120% harder, 26% faster CD & +2 Shield Hearts.', effects: { petDamageBonus: 1.2, cooldownMult: 0.74, soulHearts: 4 } },
    { id: 'sha_res_earthshield', name: 'Earth Shield Orb', rarity: 'Epic', tag: 'EARTH SHIELD', color: '#4ade80', cost: 20, summary: 'Orbital Shield Wisp, +1 Max Heart & Lifesteal.', effects: { orbitalWisp: true, maxHearts: 1, healHearts: 1, lifesteal: true } },
    { id: 'sha_res_riptide', name: 'Riptide Coral Charm', rarity: 'Epic', tag: 'RIPTIDE', color: '#5eead4', cost: 20, summary: 'Homing Chilling Tidal Bolts +18% Cast Speed.', effects: { homing: true, chill: true, fireDelayMult: 0.82 } },
    { id: 'sha_res_ancestral', name: 'Ancestral Awakening Idol', rarity: 'Rare', tag: 'ANCESTRAL', color: '#67e8f9', cost: 18, summary: '+1.0 DMG, +16% Crit & +70% Totem DMG.', effects: { damageFlat: 1.0, critChance: 0.16, petDamageBonus: 0.7 } },
  ]),

  // =========================================================================
  // DRUID — T1 Cenarion, T2 Stormrage + Balance / Feral / Restoration
  // =========================================================================
  ...makeTierPieces('druid', [
    { id: 't1_cen_helm', name: 'Cenarion Helm', tierSetId: 't1_cenarion', tierLabel: 'Druid Tier 1', color: '#4ade80', summary: '+1 Max Heart & +0.8 Spell Power.', effects: { maxHearts: 1, healHearts: 1, damageFlat: 0.8 } },
    { id: 't1_cen_spaulders', name: 'Cenarion Spaulders', tierSetId: 't1_cenarion', tierLabel: 'Druid Tier 1', color: '#4ade80', summary: '+14% Attack Speed & 18% faster Starfall.', effects: { fireDelayMult: 0.86, cooldownMult: 0.82 } },
    { id: 't1_cen_vest', name: 'Cenarion Vestments', tierSetId: 't1_cenarion', tierLabel: 'Druid Tier 1', color: '#4ade80', summary: 'Orbital Emerald Wisp & +18 Move Speed.', effects: { orbitalWisp: true, moveSpeedFlat: 18 } },
    { id: 't2_storm_cover', name: 'Stormrage Cover', tierSetId: 't2_stormrage', tierLabel: 'Druid Tier 2', color: '#FF7C0A', summary: '+1.1 Power & +16% Crit Chance.', effects: { damageFlat: 1.1, critChance: 0.16 } },
    { id: 't2_storm_pauldrons', name: 'Stormrage Pauldrons', tierSetId: 't2_stormrage', tierLabel: 'Druid Tier 2', color: '#FF7C0A', summary: 'Homing Nature Bolts & +75 Range.', effects: { homing: true, rangeFlat: 75 } },
    { id: 't2_storm_chest', name: 'Stormrage Chestguard', tierSetId: 't2_stormrage', tierLabel: 'Druid Tier 2', color: '#FF7C0A', summary: '+1.5 Shield Hearts & Thorns Barkskin.', effects: { soulHearts: 3, thornsNova: true } },
  ]),
  ...makeCoreRelics('druid', 'Druid', [
    { id: 'dru_core_wild', name: 'Mark of the Wild Idol', rarity: 'Epic', tag: 'WILD BLESSING', color: '#4ade80', cost: 20, summary: '+1 Max Heart, +0.7 DMG, +18 Speed & +1 Shield Heart.', effects: { maxHearts: 1, damageFlat: 0.7, moveSpeedFlat: 18, soulHearts: 2 } },
    { id: 'dru_core_eclipse', name: 'Sun & Moon Medallion', rarity: 'Legendary', tag: 'ECLIPSE CYCLE', color: '#fb923c', cost: 24, summary: 'Both Solar Burn & Lunar Chill active +1.0 DMG.', effects: { burn: true, chill: true, damageFlat: 1.0 } },
    { id: 'dru_core_innervate', name: 'Innervate Lotus', rarity: 'Epic', tag: 'INNERVATE', color: '#93c5fd', cost: 19, summary: '+18% Cast Speed & 22% faster Starfall CD.', effects: { fireDelayMult: 0.82, cooldownMult: 0.78 } },
    { id: 'dru_core_barkskin', name: 'Ironwood Barkskin', rarity: 'Rare', tag: 'BARKSKIN', color: '#a16207', cost: 17, summary: '+1.5 Shield Hearts & Thorns shockwave when hit.', effects: { soulHearts: 3, thornsNova: true } },
  ]),
  ...makeSpecRelics('druid', 'spec_druid_balance', 'Balance Druid', [
    { id: 'dru_bal_starfire', name: 'Starfire Lunar Prism', rarity: 'Legendary', tag: 'STARFIRE', color: '#93c5fd', cost: 24, summary: 'Twin Homing Starbolts +1.1 Spell Power.', effects: { extraShots: 1, homing: true, damageFlat: 1.1 } },
    { id: 'dru_bal_moonkin', name: 'Moonkin Aura Feather', rarity: 'Epic', tag: 'MOONKIN CRIT', color: '#f59e0b', cost: 20, summary: '+24% Crit Chance, Piercing Moonfire & +80 Range.', effects: { critChance: 0.24, pierce: true, rangeFlat: 80 } },
    { id: 'dru_bal_solar', name: 'Solar Beam Lens', rarity: 'Epic', tag: 'SOLAR BEAM', color: '#fb923c', cost: 20, summary: 'Burn DoT, +1.3 Spell Power & +25% heavy starbolts.', effects: { burn: true, damageFlat: 1.3, projectileScale: 0.25 } },
    { id: 'dru_bal_starfall', name: 'Starfall Astral Bell', rarity: 'Rare', tag: 'STARFALL', color: '#c084fc', cost: 18, summary: 'Spread Starbolt Fan & 24% faster Starfall CD.', effects: { spreadShots: 1, cooldownMult: 0.76 } },
  ]),
  ...makeSpecRelics('druid', 'spec_druid_feral', 'Feral Druid', [
    { id: 'dru_fer_pummeler', name: 'Manual Crowd Pummeler', rarity: 'Legendary', tag: 'FERAL HASTE', color: '#ea580c', cost: 24, summary: '+26% Attack Cadence, +28 Move Speed & +0.9 DMG.', effects: { fireDelayMult: 0.74, moveSpeedFlat: 28, damageFlat: 0.9 } },
    { id: 'dru_fer_rake', name: 'Ferocious Bite Fang', rarity: 'Epic', tag: 'FERAL BLEED', color: '#ef4444', cost: 21, summary: '+1.3 DMG, Bleed Burn, +20% Crit & Lifesteal.', effects: { damageFlat: 1.3, burn: true, critChance: 0.2, lifesteal: true } },
    { id: 'dru_fer_wolfshead', name: 'Wolfshead Helm', rarity: 'Epic', tag: 'POWERSHIFT', color: '#fdba74', cost: 20, summary: 'Twin Claw Swipes +24 Move Speed.', effects: { extraShots: 1, moveSpeedFlat: 24 } },
    { id: 'dru_fer_direbear', name: 'Dire Bear Hide', rarity: 'Rare', tag: 'BEAR FORM', color: '#b45309', cost: 18, summary: '+2 Max Hearts (heals +1) & Piercing Maul swipes.', effects: { maxHearts: 2, healHearts: 1, pierce: true } },
  ]),
  ...makeSpecRelics('druid', 'spec_druid_resto', 'Restoration Druid', [
    { id: 'dru_res_tranquil', name: 'Tranquility Seed', rarity: 'Legendary', tag: 'TRANQUILITY', color: '#4ade80', cost: 24, summary: '+2 Max Hearts, Lifesteal, Orbital Wisp & +1.0 DMG.', effects: { maxHearts: 2, healHearts: 2, lifesteal: true, orbitalWisp: true, damageFlat: 1.0 } },
    { id: 'dru_res_swiftmend', name: 'Swiftmend Blossom', rarity: 'Epic', tag: 'SWIFTMEND', color: '#86efac', cost: 20, summary: '+2 Shield Hearts, 26% faster Starfall & +16% Cast Speed.', effects: { soulHearts: 4, cooldownMult: 0.74, fireDelayMult: 0.84 } },
    { id: 'dru_res_thorns', name: 'Entangling Roots Staff', rarity: 'Epic', tag: 'ROOTS & THORNS', color: '#22c55e', cost: 19, summary: 'Chilling Bolts, Ricochet Bounce & Thorns shockwave.', effects: { chill: true, bounce: true, thornsNova: true, damageFlat: 0.8 } },
    { id: 'dru_res_wildgrowth', name: 'Wild Growth Branch', rarity: 'Rare', tag: 'WILD GROWTH', color: '#a3e635', cost: 18, summary: 'Spread Nature Bolts + Homing seeking.', effects: { spreadShots: 1, homing: true } },
  ]),

  // =========================================================================
  // KAGE (SECRET HERO) — T1 Eclipse Shroud, T2 Nightfall + Ronin/Void/BloodMoon
  // =========================================================================
  ...makeTierPieces('kage', [
    { id: 't1_ecl_mask', name: 'Eclipse Oni Mask', tierSetId: 't1_eclipse', tierLabel: 'Kage Tier 1', color: '#e11d48', summary: '+18% Crit Chance & +0.9 Blade Power.', effects: { critChance: 0.18, damageFlat: 0.9 } },
    { id: 't1_ecl_mantle', name: 'Eclipse Shadow Mantle', tierSetId: 't1_eclipse', tierLabel: 'Kage Tier 1', color: '#e11d48', summary: '+26 Move Speed & +55% Shadow Clone DMG.', effects: { moveSpeedFlat: 26, petDamageBonus: 0.55 } },
    { id: 't1_ecl_wraps', name: 'Eclipse Wristwraps', tierSetId: 't1_eclipse', tierLabel: 'Kage Tier 1', color: '#e11d48', summary: '+16% Attack Speed & 18% faster Shadow Clone.', effects: { fireDelayMult: 0.84, cooldownMult: 0.82 } },
    { id: 't2_nightfall_hood', name: 'Nightfall Phantom Cowl', tierSetId: 't2_nightfall', tierLabel: 'Kage Tier 2', color: '#c084fc', summary: 'Homing Eclipse Blades & +1.0 Power.', effects: { homing: true, damageFlat: 1.0 } },
    { id: 't2_nightfall_garb', name: 'Nightfall Silk Garb', tierSetId: 't2_nightfall', tierLabel: 'Kage Tier 2', color: '#c084fc', summary: '+2 Shield Hearts & Ricochet Kunai.', effects: { soulHearts: 4, bounce: true } },
    { id: 't2_nightfall_tabi', name: 'Nightfall Shadow Tabi', tierSetId: 't2_nightfall', tierLabel: 'Kage Tier 2', color: '#c084fc', summary: '+30 Move Speed & Vampiric Lifesteal.', effects: { moveSpeedFlat: 30, lifesteal: true } },
  ]),
  ...makeCoreRelics('kage', 'Kage', [
    { id: 'kag_core_muramasa', name: 'Obsidian Muramasa Edge', rarity: 'Legendary', tag: 'CURSED KATANA', color: '#fb7185', cost: 24, summary: '+1.4 DMG, +20% Crit & Piercing Eclipse Blades.', effects: { damageFlat: 1.4, critChance: 0.2, pierce: true } },
    { id: 'kag_core_mirror', name: 'Mirror of the Twin Moon', rarity: 'Legendary', tag: 'CLONE MASTERY', color: '#e11d48', cost: 23, summary: 'Shadow Clone deals +90% DMG & 22% faster Clone Blink.', effects: { petDamageBonus: 0.9, cooldownMult: 0.78 } },
    { id: 'kag_core_scarf', name: 'Crimson Dusk Scarf', rarity: 'Epic', tag: 'PHANTOM STEP', color: '#f43f5e', cost: 19, summary: '+28 Move Speed, +14% Attack Speed & +1 Shield Heart.', effects: { moveSpeedFlat: 28, fireDelayMult: 0.86, soulHearts: 2 } },
    { id: 'kag_core_lantern', name: 'Umbral Spirit Lantern', rarity: 'Epic', tag: 'SHADOW WARD', color: '#a855f7', cost: 20, summary: 'Orbital Wisp, +1 Max Heart & +80 Range.', effects: { orbitalWisp: true, maxHearts: 1, rangeFlat: 80 } },
  ]),
  ...makeSpecRelics('kage', 'spec_kage_ronin', 'Eclipse Ronin Kage', [
    { id: 'kag_ron_iaido', name: 'Iaido Flash Scabbard', rarity: 'Legendary', tag: 'IAIDO SLASH', color: '#fb7185', cost: 24, summary: '+1.4 DMG, +24% Crit & +18% Attack Cadence.', effects: { damageFlat: 1.4, critChance: 0.24, fireDelayMult: 0.82 } },
    { id: 'kag_ron_mirror', name: 'Thousand Clones Scroll', rarity: 'Epic', tag: 'SHADOW LEGION', color: '#e11d48', cost: 21, summary: 'Shadow Clone hits +110% harder & 24% faster Blink.', effects: { petDamageBonus: 1.1, cooldownMult: 0.76 } },
    { id: 'kag_ron_storm', name: 'Thunderblade Tsuba', rarity: 'Epic', tag: 'STORM BLADE', color: '#38bdf8', cost: 20, summary: 'Chain Lightning Blades +22% larger waves.', effects: { chainLightning: true, projectileScale: 0.22, damageFlat: 0.8 } },
    { id: 'kag_ron_steel', name: 'Ronin Steel Greaves', rarity: 'Rare', tag: 'BLADE DANCE', color: '#fda4af', cost: 18, summary: '+26 Move Speed, +1 Max Heart & Ricochet blades.', effects: { moveSpeedFlat: 26, maxHearts: 1, bounce: true } },
  ]),
  ...makeSpecRelics('kage', 'spec_kage_void', 'Void Phantom Kage', [
    { id: 'kag_voi_rift', name: 'Void Rift Kunai', rarity: 'Legendary', tag: 'VOID KUNAI', color: '#c084fc', cost: 24, summary: 'Twin Homing Void Kunai +1.0 Power.', effects: { extraShots: 1, homing: true, damageFlat: 1.0 } },
    { id: 'kag_voi_veil', name: 'Astral Veil Cloak', rarity: 'Epic', tag: 'UNTOUCHABLE', color: '#e879f9', cost: 20, summary: '+2.5 Shield Hearts, Orbital Wisp & 24% faster Blink.', effects: { soulHearts: 5, orbitalWisp: true, cooldownMult: 0.76 } },
    { id: 'kag_voi_frost', name: 'Netherchill Edge', rarity: 'Epic', tag: 'VOID CHILL', color: '#38bdf8', cost: 20, summary: 'Chilling Void Blades, +18% Cast Speed & +95 Range.', effects: { chill: true, fireDelayMult: 0.82, rangeFlat: 95 } },
    { id: 'kag_voi_chain', name: 'Phantom Conduit Band', rarity: 'Rare', tag: 'VOID ARC', color: '#a855f7', cost: 18, summary: 'Chain Lightning +18% Crit & +50% Clone DMG.', effects: { chainLightning: true, critChance: 0.18, petDamageBonus: 0.5 } },
  ]),
  ...makeSpecRelics('kage', 'spec_kage_bloodmoon', 'Blood Moon Kage', [
    { id: 'kag_bld_crimson', name: 'Crimson Lotus Shuriken', rarity: 'Legendary', tag: 'BLOOD LOTUS', color: '#f43f5e', cost: 24, summary: '+1.5 DMG, Searing Blood Burn & +22% Crit.', effects: { damageFlat: 1.5, burn: true, critChance: 0.22 } },
    { id: 'kag_bld_chalice', name: 'Blood Moon Chalice', rarity: 'Epic', tag: 'CRIMSON LEECH', color: '#e11d48', cost: 20, summary: 'Vampiric Lifesteal, +1 Max Heart & Thorns Blood Nova.', effects: { lifesteal: true, maxHearts: 1, healHearts: 1, thornsNova: true } },
    { id: 'kag_bld_fan', name: 'Scarlet Fan of Knives', rarity: 'Epic', tag: 'SCARLET FAN', color: '#fb7185', cost: 21, summary: 'Twin + Spread Shuriken boost & +14% Attack Speed.', effects: { extraShots: 1, fireDelayMult: 0.86 } },
    { id: 'kag_bld_crescent', name: 'Lunar Crescent Charm', rarity: 'Rare', tag: 'BLOOD ECLIPSE', color: '#fda4af', cost: 18, summary: 'Homing Crimson Shuriken +26 Move Speed.', effects: { homing: true, moveSpeedFlat: 26, damageFlat: 0.6 } },
  ]),
];
