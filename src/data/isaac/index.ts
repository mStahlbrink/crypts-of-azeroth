import type { RelicItemDef } from '../../types/game';
import { REBIRTH_ACTIVES } from './rebirthActives';
import { REBIRTH_PASSIVES_A } from './rebirthPassivesA';
import { REBIRTH_PASSIVES_B } from './rebirthPassivesB';

/**
 * Unified 1-to-1 Binding of Isaac Collectible Catalog (WoW-Flavored).
 * Milestone 1: Complete Binding of Isaac: Rebirth Roster (all 341 collectibles: #1–#346).
 * Future Milestones will append AFTERBIRTH_ITEMS, AFTERBIRTH_PLUS_ITEMS, and REPENTANCE_ITEMS here!
 */
export const REBIRTH_ITEMS: RelicItemDef[] = [
  ...REBIRTH_PASSIVES_A,
  ...REBIRTH_PASSIVES_B,
  ...REBIRTH_ACTIVES,
].sort((a, b) => (a.isaacId ?? 9999) - (b.isaacId ?? 9999));

export const ALL_ISAAC_ITEMS: RelicItemDef[] = [...REBIRTH_ITEMS];

export const PASSIVE_ISAAC_ITEMS: RelicItemDef[] = ALL_ISAAC_ITEMS.filter(
  (r) => r.itemType !== 'active'
);

export const ACTIVE_ISAAC_ITEMS: RelicItemDef[] = ALL_ISAAC_ITEMS.filter(
  (r) => r.itemType === 'active'
);
