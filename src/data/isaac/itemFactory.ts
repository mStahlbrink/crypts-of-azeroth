import { qualityToRarity, RARITY_COLORS } from '../../game/itemSprites';
import type {
  IsaacDlcWave,
  ItemEffects,
  ItemIconSpec,
  RelicItemDef,
  RelicPoolTag,
  TransformationId,
} from '../../types/game';
import { formatEffectsQualitative } from '../../utils/qualitativeText';

export interface PassiveSpec {
  isaacId: number;
  id: string;
  name: string;
  quality: 0 | 1 | 2 | 3 | 4;
  pools: RelicPoolTag[];
  icon: ItemIconSpec;
  effects: ItemEffects;
  transformTags?: TransformationId[];
  heartCost?: 1 | 2;
  synergyTag?: string;
  dlc?: IsaacDlcWave;
}

export interface ActiveSpec {
  isaacId: number;
  id: string;
  name: string;
  quality: 0 | 1 | 2 | 3 | 4;
  pools: RelicPoolTag[];
  icon: ItemIconSpec;
  charge: number; // 0 = free/one-time, 1..12 = room clears, -1 = timed seconds
  chargeTime?: number;
  oneTimeUse?: boolean;
  activeEffectId: string;
  activeUsage: string;
  passiveEffects?: ItemEffects;
  transformTags?: TransformationId[];
  heartCost?: 1 | 2;
  synergyTag?: string;
  dlc?: IsaacDlcWave;
}

const POOL_LABELS: Record<RelicPoolTag, string> = {
  standard: 'Relic Vault',
  boss: 'Boss Drop',
  shop: 'Goblin Shop',
  old_god: 'Old God Blood Pact',
  cathedral: 'Cathedral Blessing',
  secret: 'Secret Cache',
  curse: 'Cursed Chamber',
  library: 'Arcane Library',
  observatory: 'Celestial Observatory',
  class_core: 'Relic Vault',
  spec_relic: 'Relic Vault',
  tier_set: 'Relic Vault',
  boss_trophy: 'Boss Drop',
  class_unlock: 'Relic Vault',
  faction_exalted: 'Relic Vault',
  profession_craft: 'Relic Vault',
};

function defaultShopCost(_quality: 0 | 1 | 2 | 3 | 4, primaryPool: RelicPoolTag): number {
  if (primaryPool === 'old_god' || primaryPool === 'cathedral') return 0;
  // Authentic Binding of Isaac Shop Price: every collectible costs 15g!
  return 15;
}

export function makePassive(s: PassiveSpec): RelicItemDef {
  const primaryPool = s.pools[0] ?? 'standard';
  const rarity = primaryPool === 'old_god' ? 'Cursed' : qualityToRarity(s.quality);
  const hc = s.heartCost ?? (s.pools.includes('old_god') ? (s.quality >= 3 ? 2 : 1) : undefined);
  return {
    id: s.id,
    isaacId: s.isaacId,
    dlc: s.dlc ?? 'rebirth',
    quality: s.quality,
    itemType: 'passive',
    name: s.name,
    rarity,
    summary: formatEffectsQualitative(s.effects, { oldGodCost: primaryPool === 'old_god' }),
    synergyTag: s.synergyTag ?? `Q${s.quality} RELIC`,
    color: RARITY_COLORS[rarity],
    shopCost: defaultShopCost(s.quality, primaryPool),
    pool: primaryPool,
    pools: s.pools,
    specLabel: `${POOL_LABELS[primaryPool]} · Q${s.quality}`,
    transformTags: s.transformTags,
    heartCost: hc,
    icon: s.icon,
    effects: s.effects,
  };
}

export function makeActive(s: ActiveSpec): RelicItemDef {
  const primaryPool = s.pools[0] ?? 'standard';
  const rarity = primaryPool === 'old_god' ? 'Cursed' : qualityToRarity(s.quality);
  const hc = s.heartCost ?? (s.pools.includes('old_god') ? (s.quality >= 3 ? 2 : 1) : undefined);
  const chargeLabel = s.oneTimeUse
    ? 'SINGLE USE'
    : s.charge === -1
    ? `${s.chargeTime ?? 4}S RECHARGE`
    : s.charge === 0
    ? 'INSTANT'
    : `${s.charge} ROOMS`;
  return {
    id: s.id,
    isaacId: s.isaacId,
    dlc: s.dlc ?? 'rebirth',
    quality: s.quality,
    itemType: 'active',
    activeCharge: s.charge,
    activeChargeTime: s.chargeTime,
    oneTimeUse: s.oneTimeUse,
    activeEffectId: s.activeEffectId,
    activeUsage: s.activeUsage,
    name: s.name,
    rarity,
    summary: s.activeUsage,
    synergyTag: s.synergyTag ?? `ACTIVE · ${chargeLabel}`,
    color: RARITY_COLORS[rarity],
    shopCost: defaultShopCost(s.quality, primaryPool),
    pool: primaryPool,
    pools: s.pools,
    specLabel: `Active Relic (${chargeLabel}) · Q${s.quality}`,
    transformTags: s.transformTags,
    heartCost: hc,
    icon: { ...s.icon, badge: s.icon.badge ?? 'active' },
    effects: s.passiveEffects ?? {},
  };
}
