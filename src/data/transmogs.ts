import type { SaveData, TransmogDef, TransmogId } from '../types/game';

export const TRANSMOGS: TransmogDef[] = [
  {
    id: 'default',
    name: 'Classic Adventurer',
    description: 'Signature Classic Warcraft class armor silhouette & colors.',
    unlockHint: 'Always unlocked',
    color: '#f4d684',
    isUnlocked: () => true,
  },
  {
    id: 'scarlet',
    name: 'Scarlet Crusade Regalia',
    description: 'Crimson tabard, blazing white steel & golden Scarlet Monastery trim.',
    unlockHint: 'Unlock: Defeat any 1 Dungeon Boss',
    color: '#ef4444',
    isUnlocked: (s: SaveData) => s.stats.bossesDefeated >= 1,
    palette: {
      O: '#1a080a', H: '#dc2626', B: '#7f1d1d', F: '#f0c9a8', E: '#fef08a',
      P: '#facc15', A: '#b91c1c', C: '#f8fafc', W: '#fef08a',
    },
  },
  {
    id: 'shadow_scourge',
    name: 'Scourge Deathplate',
    description: 'Obsidian Dreadplate forged in Stratholme with icy frost-blue runes.',
    unlockHint: 'Unlock: Defeat 5 Dungeon Bosses',
    color: '#38bdf8',
    isUnlocked: (s: SaveData) => s.stats.bossesDefeated >= 5,
    palette: {
      O: '#070b14', H: '#1e293b', B: '#0f172a', F: '#1e293b', E: '#38bdf8',
      P: '#475569', A: '#0f172a', C: '#38bdf8', W: '#bae6fd',
    },
  },
  {
    id: 'fel_forged',
    name: 'Molten Firelord Forged',
    description: 'Blackrock volcanic obsidian armor crackling with live Sulfuras magma.',
    unlockHint: 'Unlock: Earn 6 Achievements',
    color: '#f97316',
    isUnlocked: (s: SaveData) => s.completedAchievements.length >= 6,
    palette: {
      O: '#170703', H: '#292524', B: '#1c1917', F: '#451a03', E: '#fef08a',
      P: '#ea580c', A: '#292524', C: '#f97316', W: '#facc15',
    },
  },
  {
    id: 'tier2_gold',
    name: 'Grand Marshal Gold',
    description: 'Gleaming Stormwind royal gold & sapphire champion raid plate.',
    unlockHint: 'Unlock: Conquer Molten Core (Floor VIII)',
    color: '#facc15',
    isUnlocked: (s: SaveData) => s.stats.moltenCoreClears >= 1,
    palette: {
      O: '#14120c', H: '#facc15', B: '#b45309', F: '#e6ba94', E: '#38bdf8',
      P: '#fde047', A: '#1d4ed8', C: '#fef08a', W: '#ffffff',
    },
  },
  {
    id: 'bloodfang_eclipse',
    name: 'Bloodfang Eclipse',
    description: 'Midnight obsidian cowl and crimson shadow-forged raid armor.',
    unlockHint: 'Unlock: Hitless Boss Kill OR Complete any Challenge Run',
    color: '#e11d48',
    isUnlocked: (s: SaveData) => s.stats.flawlessBosses >= 1 || (s.completedChallenges?.length ?? 0) >= 1,
    palette: {
      O: '#09060d', H: '#271222', B: '#140912', F: '#1e101c', E: '#f43f5e',
      P: '#9f1239', A: '#1a0d18', C: '#e11d48', W: '#fda4af',
    },
  },
];

export const TRANSMOG_MAP: Record<TransmogId, TransmogDef> = Object.fromEntries(
  TRANSMOGS.map((t) => [t.id, t])
) as Record<TransmogId, TransmogDef>;
