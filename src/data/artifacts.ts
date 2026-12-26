import type { ArtifactDef, ArtifactId } from '../types/game';

export const ARTIFACTS: ArtifactDef[] = [
  {
    id: 'thunderfury',
    name: 'Thunderfury, Blessed Blade of the Windseeker',
    shortName: 'Thunderfury',
    part1Name: 'Bindings of the Windseeker (Left)',
    part2Name: 'Bindings of the Windseeker (Right)',
    description: 'Forged Artifact: +1.4 DMG, Piercing Windseeker Tornado Blades & double Chain Lightning arcs!',
    color: '#38bdf8',
    effects: {
      damageFlat: 1.4,
      pierce: true,
      chainLightning: true,
      fireDelayMult: 0.9,
    },
  },
  {
    id: 'sulfuras',
    name: 'Sulfuras, Hand of Ragnaros',
    shortName: 'Sulfuras',
    part1Name: 'Sulfuron Hammer',
    part2Name: 'Eye of Sulfuras',
    description: 'Forged Artifact: +1.8 DMG, Burn DoT, massive fiery orbs & Magma Shockwave explosion every 3rd hit!',
    color: '#f97316',
    effects: {
      damageFlat: 1.8,
      burn: true,
      projectileScale: 0.3,
    },
  },
  {
    id: 'atiesh',
    name: 'Atiesh, Greatstaff of the Guardian',
    shortName: 'Atiesh',
    part1Name: 'Splinter of Atiesh (Upper)',
    part2Name: 'Base of Atiesh (Lower)',
    description: 'Forged Artifact: +1.2 DMG, Homing Arcane bolts, -15% Cooldowns & launches homing Karazhan Ravens!',
    color: '#c084fc',
    effects: {
      damageFlat: 1.2,
      homing: true,
      fireDelayMult: 0.86,
      cooldownMult: 0.85,
    },
  },
  {
    id: 'ashbringer',
    name: 'Corrupted Ashbringer',
    shortName: 'Corrupted Ashbringer',
    part1Name: 'Hilt of the Scarlet Highlord',
    part2Name: 'Dark Shard of Naxxramas',
    description: 'Forged Artifact: +1.7 DMG, +12% Crit, Lifesteal & huge crimson Soul-Reaping Cleave Waves!',
    color: '#f43f5e',
    effects: {
      damageFlat: 1.7,
      critChance: 0.12,
      lifesteal: true,
      pierce: true,
    },
  },
];

export const ARTIFACT_MAP: Record<ArtifactId, ArtifactDef> = Object.fromEntries(
  ARTIFACTS.map((a) => [a.id, a])
) as Record<ArtifactId, ArtifactDef>;
