import type { ClassId, RelicItemDef, TierSetDef, TierSetId } from '../types/game';
import { ACTIVE_ISAAC_ITEMS, ALL_ISAAC_ITEMS, PASSIVE_ISAAC_ITEMS } from './isaac';

/**
 * Pure 100% Binding of Isaac Item Pool (WoW-Flavored Names & Icons, 1-to-1 Mechanics).
 * All legacy pre-overhaul WoW relics and Tier Sets have been removed.
 */
export const TIER_SETS: Record<TierSetId, TierSetDef> = {};

export const RELIC_ITEMS: RelicItemDef[] = ALL_ISAAC_ITEMS;
export const PASSIVE_RELIC_ITEMS: RelicItemDef[] = PASSIVE_ISAAC_ITEMS;
export const ACTIVE_RELIC_ITEMS: RelicItemDef[] = ACTIVE_ISAAC_ITEMS;

const RELIC_BY_ID = new Map<string, RelicItemDef>(RELIC_ITEMS.map((r) => [r.id, r]));

export function getRelicById(id: string): RelicItemDef | undefined {
  return RELIC_BY_ID.get(id);
}

export function getClassUnlockRelic(_classId: ClassId): RelicItemDef | undefined {
  // All Isaac items are immediately available in the global run pools!
  return undefined;
}

export interface NamedSynergy {
  id: string;
  name: string;
  desc: string;
  color: string;
  check: (flags: {
    burn: boolean;
    chill: boolean;
    chainLightning: boolean;
    extraShots: number;
    spreadShots: number;
    homing: boolean;
    bounce: boolean;
    pierce: boolean;
    lifesteal: boolean;
    critChance: number;
    splitOnHit?: boolean;
    explosiveShots?: boolean;
    orbitingBlades?: boolean;
    poisonCloud?: boolean;
    freezeOnCrit?: boolean;
    vampiricNova?: boolean;
    dashShockwave?: boolean;
    doubleCastChance?: number;
    felBeam?: boolean;
    arcaneRing?: boolean;
    lobbedCluster?: boolean;
    radiantHalo?: boolean;
    boomerangShots?: boolean;
    soyMilk?: boolean;
    polyphemus?: boolean;
    rockBottom?: boolean;
    roomShield?: boolean;
    bulletDeflectWisp?: boolean;
    scarabSwarm?: boolean;
    sadBombs?: boolean;
    scatterBombs?: boolean;
    pyromaniac?: boolean;
    momKnife?: boolean;
    techLaser?: boolean;
    drFetus?: boolean;
    ipecac?: boolean;
    ludovico?: boolean;
    gnawedLeaf?: boolean;
    tripleShot?: boolean;
    quadShot?: boolean;
    twentyTwenty?: boolean;
  }) => boolean;
}

export const NAMED_SYNERGIES: NamedSynergy[] = [
  {
    id: 'syn_fel_prism',
    name: 'HOMING FEL BEAM',
    desc: 'Homing bends your Eye of Sargeras Fel Beam into foes!',
    color: '#f43f5e',
    check: (f) => Boolean(f.felBeam && f.homing),
  },
  {
    id: 'syn_knife_brim',
    name: 'CLEAVER BARRAGE',
    desc: 'Throwing Cleaver + Fel Beam unleashes a fan of piercing blades!',
    color: '#ef4444',
    check: (f) => Boolean(f.momKnife && f.felBeam),
  },
  {
    id: 'syn_ludo_brim',
    name: 'CONTROLLED FEL RING',
    desc: 'Controlled Orb + Fel Beam creates a movable searing ring!',
    color: '#f43f5e',
    check: (f) => Boolean(f.ludovico && f.felBeam),
  },
  {
    id: 'syn_pyro_fetus',
    name: 'IMMORTAL SAPPER',
    desc: 'Bomb Launcher / Explosive Venom + Blastproof heals on every blast!',
    color: '#f97316',
    check: (f) => Boolean(f.pyromaniac && (f.drFetus || f.ipecac || f.explosiveShots)),
  },
  {
    id: 'syn_hyper_procs',
    name: 'HYPER-MILK OVERLOAD',
    desc: 'Hyper-Speed Milk unleashing non-stop proc triggers!',
    color: '#84cc16',
    check: (f) => Boolean(f.soyMilk && (f.chainLightning || f.splitOnHit || f.scarabSwarm || f.explosiveShots || f.radiantHalo)),
  },
  {
    id: 'syn_poly_knife',
    name: 'COLOSSAL CLEAVER',
    desc: 'Cyclops Eye supercharges your Throwing Cleaver!',
    color: '#f59e0b',
    check: (f) => Boolean(f.polyphemus && f.momKnife),
  },
  {
    id: 'syn_blast_volley',
    name: 'SAPPER APOCALYPSE',
    desc: 'Volley-Rigged Bombs flood the room with your modified shots!',
    color: '#fb923c',
    check: (f) => Boolean(f.sadBombs && (f.felBeam || f.homing || f.radiantHalo || f.ipecac || f.drFetus)),
  },
  {
    id: 'syn_return_sender',
    name: 'DOUBLE-CUT MIRROR',
    desc: 'Piercing Boomerangs shred foes coming and going!',
    color: '#38bdf8',
    check: (f) => Boolean(f.boomerangShots && f.pierce),
  },
  {
    id: 'syn_untouchable',
    name: 'UNTOUCHABLE SERAPH',
    desc: 'Divine Bulwark + Repelling Ward shields every chamber!',
    color: '#fde047',
    check: (f) => Boolean(f.roomShield && f.bulletDeflectWisp),
  },
  {
    id: 'syn_stone_fortress',
    name: 'UNBREAKABLE MONOLITH',
    desc: 'Ironbark Petrification lets orbitals & familiars clear rooms safely!',
    color: '#4ade80',
    check: (f) => Boolean(f.gnawedLeaf && (f.orbitingBlades || f.scarabSwarm)),
  },
  {
    id: 'syn_multishot_chaos',
    name: 'VOLLEY TEMPEST',
    desc: 'Stacked Multi-Shot relics flood the arena!',
    color: '#4ade80',
    check: (f) =>
      Number(Boolean(f.tripleShot)) + Number(Boolean(f.quadShot)) + Number(Boolean(f.twentyTwenty)) + Number(f.extraShots >= 1) >= 2,
  },
  {
    id: 'syn_prism',
    name: 'ARCANE PRISM',
    desc: 'Homing + Ricochet Bounce turns every shot into a heat-seeker!',
    color: '#c084fc',
    check: (f) => f.homing && f.bounce,
  },
  {
    id: 'syn_railgun',
    name: 'ARCANE RAILGUN',
    desc: 'Laser Monocle + Homing bends instant piercing beams!',
    color: '#fde047',
    check: (f) => Boolean(f.techLaser && f.homing),
  },
  {
    id: 'syn_shatterstorm',
    name: 'SHATTERSTORM CLUSTER',
    desc: 'Splitting Larva + Explosive Venom carpets the room in blasts!',
    color: '#f97316',
    check: (f) => Boolean(f.splitOnHit && (f.explosiveShots || f.ipecac)),
  },
];
