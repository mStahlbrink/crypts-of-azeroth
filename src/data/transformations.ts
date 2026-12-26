import type { RelicItemDef, TransformationDef, TransformationId } from '../types/game';

/**
 * All 14 Authentic Binding of Isaac Transformations — WoW-Flavored!
 * Collect any 3 items carrying a transformation's tag to ascend permanently for the run.
 */
export const TRANSFORMATIONS: TransformationDef[] = [
  {
    id: 'guppy',
    name: 'Shadowpanther Avatar',
    subtitle: 'Loa of the Nine Lives',
    description: 'Flight · Homing Swarm on Hit',
    plainSummary: 'Fly over rocks & pits, and spawn homing attack scarabs whenever your shots hit enemies.',
    color: '#c084fc',
    needed: 3,
    effects: { flight: true, scarabSwarm: true, petDamageBonus: 0.35 },
  },
  {
    id: 'beelzebub',
    name: "Ahn'Qiraj Swarm Lord",
    subtitle: 'Lord of the Hive',
    description: 'Flight · Scarab Swarm · +PET POWER',
    plainSummary: 'Fly over rocks & pits, spawn homing scarabs on hit, and double the size & damage of swarms.',
    color: '#4ade80',
    needed: 3,
    effects: { flight: true, scarabSwarm: true, hiveMind: true },
  },
  {
    id: 'leviathan',
    name: 'Illidari Demon',
    subtitle: 'Fel Pact Ascension',
    description: 'Flight · +DARK SHIELD · +POWER',
    plainSummary: 'Fly freely over obstacles & chasms and gain Dark Shield hearts that blast the room when broken.',
    color: '#f43f5e',
    needed: 3,
    effects: { flight: true, blackHearts: 4, damageFlat: 0.7 },
  },
  {
    id: 'seraphim',
    name: 'Avatar of the Naaru',
    subtitle: 'Lightwell Ascension',
    description: 'Flight · +SHIELD · Room Shield',
    plainSummary: 'Fly over obstacles & pits, gain Soul Shields, and block the first hit taken in every room.',
    color: '#fef08a',
    needed: 3,
    effects: { flight: true, soulHearts: 6, roomShield: true },
  },
  {
    id: 'spun',
    name: 'Alchemical Abomination',
    subtitle: 'Mutagen Overdose',
    description: '+POWER · +MOVE SPEED · Plague Trail',
    plainSummary: 'Huge boost to Power & Move Speed, and leave damaging toxic creep behind you in combat.',
    color: '#a3e635',
    needed: 3,
    effects: { damageFlat: 2.0, moveSpeedFlat: 24, plagueTrail: true },
  },
  {
    id: 'yes_mother',
    name: "Matriarch's Shadow",
    subtitle: 'Trailing Execution Blade',
    description: 'Orbiting Blades · +POWER · +CRIT',
    plainSummary: 'Twin spectral blades constantly orbit around you, slicing through enemies on contact.',
    color: '#fb7185',
    needed: 3,
    effects: { orbitingBlades: true, damageFlat: 0.8, critChance: 0.1 },
  },
  {
    id: 'bob',
    name: 'Blighted Plaguebringer',
    subtitle: 'Putress Toxic Form',
    description: 'Plague Trail · Blast Immunity · Poison Shots',
    plainSummary: 'Immune to all explosions, leave toxic creep in combat, and enemies explode into poison on death.',
    color: '#22c55e',
    needed: 3,
    effects: { plagueTrail: true, poisonCloud: true, hostHat: true },
  },
  {
    id: 'fun_guy',
    name: 'Zangarmarsh Sporelord',
    subtitle: 'Fungal Giant Form',
    description: '+MAX HEALTH · +HEAL · +SHOT SIZE',
    plainSummary: 'Gain an extra Red Heart container, heal up, and fire larger heavy projectiles.',
    color: '#34d399',
    needed: 3,
    effects: { maxHearts: 1, healHearts: 2, projectileScale: 0.16 },
  },
  {
    id: 'conjoined',
    name: 'Twin-Soul Hydra',
    subtitle: 'Tri-Headed Volley',
    description: 'Triple Volley · +PET POWER',
    plainSummary: 'Every attack fires 3 shots at once in a wide spread, and companions deal extra damage.',
    color: '#f472b6',
    needed: 3,
    effects: { conjoinedVolley: true, petDamageBonus: 0.25 },
  },
  {
    id: 'bookworm',
    name: 'Kirin Tor Archmage',
    subtitle: 'Arcane Codex Mastery',
    description: 'Echo Cast · +RANGE · -COOLDOWN',
    plainSummary: 'Every shot has a chance to echo-fire a bonus duplicate projectile alongside faster skill cooldowns.',
    color: '#38bdf8',
    needed: 3,
    effects: { doubleCastChance: 0.25, rangeFlat: 35, cooldownMult: 0.9 },
  },
  {
    id: 'stompy',
    name: 'Mountain Colossus',
    subtitle: 'Titan Siege Form',
    description: 'Crush Obstacles · Dash Shockwave · +MAX HEALTH',
    plainSummary: 'Grow larger to smash rocks & tinted rocks by walking into them, and unleash shockwaves on dash.',
    color: '#f59e0b',
    needed: 3,
    effects: { stompCrush: true, dashShockwave: true, maxHearts: 1, healHearts: 1 },
  },
  {
    id: 'spider_baby',
    name: 'Nerubian Broodmother',
    subtitle: 'Azjol-Nerub Swarm',
    description: 'Spiderling Familiar · Plague Cloud · +MOVE SPEED',
    plainSummary: 'Gain a relentless Spiderling ally that leaps at foes, plus poison clouds whenever enemies die.',
    color: '#a855f7',
    needed: 3,
    effects: { familiarId: 'chaser_spider', poisonCloud: true, moveSpeedFlat: 16 },
  },
  {
    id: 'oh_crap',
    name: 'Mire Scavenger',
    subtitle: 'Swamp Alchemist',
    description: '+MAX HEALTH · +HEAL · +SHIELD',
    plainSummary: 'Gain an extra Red Heart container, restore missing health, and fortify yourself with Soul Shields.',
    color: '#ca8a04',
    needed: 3,
    effects: { maxHearts: 1, healHearts: 2, soulHearts: 2 },
  },
  {
    id: 'super_bum',
    name: 'Undermine Trade Prince',
    subtitle: 'Cartel Sovereign',
    description: 'Gold Scales Power · Shop Cashback · Soul Magnet',
    plainSummary: 'Your gold hoard boosts your damage, shops refund part of your spending, and kills build Soul Shields.',
    color: '#facc15',
    needed: 3,
    effects: { coinPower: true, shopCashback: true, soulMagnet: true },
  },
];

export const TRANSFORMATION_MAP: Record<TransformationId, TransformationDef> = TRANSFORMATIONS.reduce(
  (acc, tr) => {
    acc[tr.id] = tr;
    return acc;
  },
  {} as Record<TransformationId, TransformationDef>
);

export function inferTransformationTags(r: RelicItemDef): TransformationId[] {
  return r.transformTags ?? [];
}
