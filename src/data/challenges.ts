import type { ChallengeDef, ChallengeId } from '../types/game';

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'chal_hardcore',
    name: 'Hardcore 1-Heart',
    subtitle: 'Glass Cannon Trial',
    description: 'Start with 1 Max Red Heart and zero Red Heart drops — but deal 2× Attack & Spell Power!',
    rewardRenown: 60,
    color: '#ef4444',
    badge: '1-HP',
  },
  {
    id: 'chal_demo',
    name: 'Goblin Demolitionist',
    subtitle: 'Sapper Madness',
    description: 'Primary attacks are disabled! Your Goblin Bombs regenerate every 1.7s with massive blast radius.',
    rewardRenown: 55,
    color: '#f97316',
    badge: 'BOMBS',
  },
  {
    id: 'chal_menagerie',
    name: 'Beastmaster Menagerie',
    subtitle: 'Summoner Army',
    description: 'Your shots deal 25% DMG, but you command a Timber Wolf, Fel Imp & permanent Storm Totem at +200% DMG!',
    rewardRenown: 55,
    color: '#84cc16',
    badge: 'PETS',
  },
  {
    id: 'chal_ironman',
    name: 'Ironman Self-Found',
    subtitle: 'Pure Skill Classic',
    description: 'All Tavern meta-upgrades are disabled and shops sell no healing — earn +100% Boss Renown!',
    rewardRenown: 70,
    color: '#94a3b8',
    badge: 'IRON',
  },
  {
    id: 'chal_brood',
    name: "Onyxia's Brood",
    subtitle: 'Whelp Ambush Gauntlet',
    description: 'Every combat room triggers extra Emerald Whelp spawns — you start with Triple Spread & Piercing!',
    rewardRenown: 60,
    color: '#10b981',
    badge: 'BROOD',
  },
  {
    id: 'chal_chrono',
    name: 'Chrono Hyperdrive',
    subtitle: 'Turbo Bullet-Hell',
    description: '+40% Move Speed and +32% Fire Rate for you — and +28% faster enemies & bosses everywhere!',
    rewardRenown: 50,
    color: '#38bdf8',
    badge: 'TURBO',
  },
];

export const CHALLENGE_MAP: Record<ChallengeId, ChallengeDef> = Object.fromEntries(
  CHALLENGES.map((c) => [c.id, c])
) as Record<ChallengeId, ChallengeDef>;
