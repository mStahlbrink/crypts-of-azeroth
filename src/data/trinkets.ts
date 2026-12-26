import type { ActiveTrinketDef, RelicItemDef } from '../types/game';
import { ACTIVE_RELIC_ITEMS } from './items';

/**
 * Legacy trinket exports mapped cleanly onto the 74 Authentic Isaac Active Items!
 */
export function relicToActiveSlot(r: RelicItemDef): ActiveTrinketDef {
  return {
    id: r.id,
    name: r.name,
    description: r.activeUsage ?? r.summary,
    color: r.color,
    roomCharges: r.activeCharge ?? 3,
    shopCost: r.shopCost,
  };
}

export const ACTIVE_TRINKETS: ActiveTrinketDef[] = ACTIVE_RELIC_ITEMS.map(relicToActiveSlot);

export const TRINKET_MAP: Record<string, ActiveTrinketDef> = ACTIVE_TRINKETS.reduce(
  (acc, t) => {
    acc[t.id] = t;
    return acc;
  },
  {} as Record<string, ActiveTrinketDef>
);
