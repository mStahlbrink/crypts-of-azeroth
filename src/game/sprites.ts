import { TRANSMOG_MAP } from '../data/transmogs';
import type { ClassId, EnemySpriteKind, TransmogId } from '../types/game';
import { getEnemySpriteCanvas } from './enemySprites';

/**
 * Hand-crafted pixel-art top-down sprite & canvas icon renderer.
 * Supports all 10 champions, companions, sheep (polymorph), Goblin Vendor,
 * all 9 dungeon floor bosses (including Kel'Thuzad!), and crisp pixel icons
 * replacing all canvas emojis.
 */

type SpriteGrid = string[];
type Palette = Record<string, string>;

const HERO_BASE_GRID: SpriteGrid = [
  '.....OOOOOO.....',
  '....OHHHHHHO....',
  '...OHHBBBBHHO...',
  '...OHBFFBFBHO...',
  '...OHFFFFFFHO...',
  '....OFFFFFEO....',
  '..OOOPPPPPPOOO..',
  '.OPPPAAAAAAAPPO.',
  '.OPPAAACCAAAPPO.',
  '..OOAAACAAAOOW..',
  '...OAAAAAAOOWW..',
  '...OAAOOAAOOW...',
  '...OBBOOBBO.....',
  '...OBBOOBBO.....',
  '...OOOO.OOO.....',
  '................',
];

const HERO_PALETTES: Record<ClassId, Palette> = {
  warrior: { O: '#141118', H: '#5c3c24', B: '#3a2415', F: '#e2b48d', E: '#221818', P: '#9aa3b2', A: '#6c7382', C: '#b83232', W: '#e5ebf5' },
  mage: { O: '#111322', H: '#1f4ea8', B: '#122758', F: '#0d1020', E: '#5ff5ff', P: '#d9aa43', A: '#265ec7', C: '#63e6ff', W: '#7ef3ff' },
  hunter: { O: '#121814', H: '#2c5b36', B: '#1a3821', F: '#d9ac86', E: '#221e1a', P: '#7e8084', A: '#4d3a28', C: '#49d876', W: '#8a5d32' },
  rogue: { O: '#111015', H: '#5c1f29', B: '#261419', F: '#26232b', E: '#f7d94c', P: '#3e3038', A: '#2b2530', C: '#63f55b', W: '#7cf76a' },
  priest: { O: '#191620', H: '#f0eadb', B: '#c8b896', F: '#f0c9a8', E: '#ffdf6b', P: '#e6b84c', A: '#ebe4d3', C: '#ffe478', W: '#ffde66' },
  warlock: { O: '#100c18', H: '#44225e', B: '#241036', F: '#140f1c', E: '#59ff54', P: '#b8a98a', A: '#351c4c', C: '#58ff54', W: '#a65cff' },
  paladin: { O: '#14141d', H: '#e6b84c', B: '#9e7521', F: '#e6ba94', E: '#2e241c', P: '#f4c85b', A: '#2c5ba8', C: '#ffe580', W: '#ffd659' },
  shaman: { O: '#121622', H: '#5f6775', B: '#383e49', F: '#d8a57e', E: '#5cd6ff', P: '#8c6945', A: '#244b8f', C: '#49c8ff', W: '#ff8a3d' },
  druid: { O: '#121a14', H: '#5e4328', B: '#3e5c2c', F: '#deb48e', E: '#ffcb47', P: '#7a5733', A: '#2c6b3a', C: '#ffae3d', W: '#ffd366' },
  kage: { O: '#09070d', H: '#1e192b', B: '#120e1b', F: '#262334', E: '#f43f5e', P: '#3b354f', A: '#171421', C: '#e11d48', W: '#fb7185' },
};

const WOLF_PET_GRID: SpriteGrid = [
  '................',
  '................',
  '....OO....OO....',
  '...OGGO..OGGO...',
  '...OGGGGGGGGO...',
  '..OGGEGGEGGGGO..',
  '..OGGGGGGGGGGO..',
  '...OGGGWWGGGO...',
  '..OOGGGGGGGGOO..',
  '.OGGDDDDDDDDGGO.',
  '.OG.ODDDDDDO.GO.',
  '....OG.OO.GO....',
  '....OO....OO....',
  '................',
  '................',
  '................',
];

const SHEEP_GRID: SpriteGrid = [
  '................',
  '................',
  '....OOOOOOOO....',
  '..OOWWWWWWWWOO..',
  '.OWWWWWWWWWWWWO.',
  '.OWWOOOOOWWWWWO.',
  'OOWOFFFFOOWWWWO.',
  'OWWOFEEFOOWWWWO.',
  '.OWWOOOOOWWWWWO.',
  '..OOWWWWWWWWOO..',
  '....OOB..BOO....',
  '....OOB..BOO....',
  '....OO....OO....',
  '................',
  '................',
  '................',
];

const TOTEM_GRID: SpriteGrid = [
  '......OOOO......',
  '.....OCCCCO.....',
  '....OCWWWWCO....',
  '.....OCCCCO.....',
  '....OOBBBBOO....',
  '....OBBTTBBO....',
  '....OBBBBBBO....',
  '....OBBTTBBO....',
  '...OOBBBBBBOO...',
  '...OBBCCCCBBO...',
  '...OBBBBBBBBO...',
  '....OBBBBBBO....',
  '...OOBBBBBBOO...',
  '...OOOOOOOOOO...',
  '................',
  '................',
];

const GOBLIN_VENDOR_GRID: SpriteGrid = [
  '....OOOOOOOO....',
  '...OYYYYYYYYO...',
  '..OOGGGGGGGGOO..',
  '.OGGGGEGGGEGGGO.',
  '..OOGGGGGGGGOO..',
  '....OGGWWGGO....',
  '...OOBBBBBBOO...',
  '..OBBYYYYYYBBO..',
  '..OBBYYGGYYBBO..',
  '...OOBBBBBBOO...',
  '....OBBBBBBO....',
  '....OBBOOBBO....',
  '....OOO..OOO....',
  '................',
  '................',
  '................',
];

const IMP_GRID: SpriteGrid = [
  '..OO........OO..',
  '..ORO......ORO..',
  '...OROOOOOORO...',
  '...ORRRRRRRRO...',
  '..ORRYORRYORRO..',
  '..ORRRRRRRRRRO..',
  '...ORROOOORRO...',
  '....ORRRRRRO....',
  '..OORRRGGGRROO..',
  '.ORR.RRRRRR.RRO.',
  '.OO..ORRRRO..OO.',
  '.....OR..RO.....',
  '....ORR..RRO....',
  '....OO....OO....',
  '................',
  '................',
];

// ==================== CRISP PIXEL CANVAS ICONS (NO EMOJIS!) ====================

export type PixelIconKind =
  | 'heart'
  | 'soul_heart'
  | 'gold'
  | 'bomb'
  | 'relic_orb'
  | 'trinket_box'
  | 'skull_crest'
  | 'crown_crest'
  | 'coin_crest'
  | 'cursed_crest'
  | 'old_god_eye'
  | 'lightwell'
  | 'fire_icon'
  | 'meteor_icon'
  | 'poison_icon'
  | 'potion'
  | 'enchant_anvil'
  | 'world_buff'
  | 'ore_node'
  | 'herb_node'
  | 'crystal_node'
  | 'chest_locked'
  | 'arcane_tome'
  | 'darkmoon_wheel'
  | 'frost_crystal'
  | 'reforge_altar'
  | 'event_crest';

const ICON_GRIDS: Record<PixelIconKind, SpriteGrid> = {
  heart: [
    '..OOO..OOO..',
    '.OAAAO.AAAO.',
    'OAWAAAAABAAO',
    'OAWAAAAAAABO',
    'OAAAAAAAAABO',
    '.OAAAAAAABO.',
    '..OAAAAABO..',
    '...OAAABO...',
    '....OABO....',
    '.....OO.....',
  ],
  soul_heart: [
    '..OOO..OOO..',
    '.OAAAO.AAAO.',
    'OAWAAAAABAAO',
    'OAWAAAAAAABO',
    'OAAAAAAAAABO',
    '.OAAAAAAABO.',
    '..OAAAAABO..',
    '...OAAABO...',
    '....OABO....',
    '.....OO.....',
  ],
  gold: [
    '...OOOOOO...',
    '..OYYYYYYO..',
    '.OYYWWWWYYO.',
    'OYYWWYYWWYYO',
    'OYYWYYYYWYYO',
    'OYYWYYYYWYYO',
    'OYYWWYYWWYYO',
    '.OYYDDDDYYO.',
    '..ODDDDDDO..',
    '...OOOOOO...',
  ],
  bomb: [
    '.......OOYY.',
    '......OYYWW.',
    '.....O..YY..',
    '...OOOOOO...',
    '..OAAAAAAO..',
    '.OAAWWAAAAO.',
    '.OAAWAAAAAO.',
    '.OAAAAAAAOO.',
    '..OAAAAAAO..',
    '...OOOOOO...',
  ],
  relic_orb: [
    '....OOOO....',
    '...OAWWAO...',
    '..OAAWWAAO..',
    '.OAAAWWAAAO.',
    '.OAAAAAAAAO.',
    '.OAAABBBAAO.',
    '..OABBBBAO..',
    '...OOBBOO...',
    '..OYYYYYYO..',
    '..OOOOOOOO..',
  ],
  trinket_box: [
    '....OOOO....',
    '...OY..YO...',
    '..OOYYYYOO..',
    '.OYYAAAAYYO.',
    'OYAAWWWWAAYO',
    'OYAAWAAWAAYO',
    'OYAAAAAAAAYO',
    '.OYYAAAAYYO.',
    '..OOYYYYOO..',
    '....OOOO....',
  ],
  skull_crest: [
    '...OOOOOO...',
    '..OSSSSSSO..',
    '.OSSSSSSSSO.',
    '.OSOOSSOOSSO',
    '.OSOOSSOOSSO',
    '.OSSSSSSSSO.',
    '..OSSOSSSO..',
    '..OSOSOSOO..',
    '...OOOOOO...',
    '............',
  ],
  crown_crest: [
    '............',
    '.O...OO...O.',
    'OYO.OYYO.OYO',
    'OYYOYYYYOYYO',
    'OYYYYYYYYYYO',
    'OYRYYWYYRYYO',
    'OYYYYYYYYYYO',
    'OODDDDDDDDOO',
    '.OOOOOOOOOO.',
    '............',
  ],
  coin_crest: [
    '...OOOOOO...',
    '..OGGGGGGO..',
    '.OGGYYYYGGO.',
    'OGGYWWWWYGGO',
    'OGGYWGGWYGGO',
    'OGGYWGGWYGGO',
    'OGGYWWWWYGGO',
    '.OGGYYYYGGO.',
    '..OGGGGGGO..',
    '...OOOOOO...',
  ],
  cursed_crest: [
    '.....OO.....',
    '....OPPO....',
    '..OOPPPPOO..',
    '.OPPRRRRPPPO',
    'OPPRWWWWPRPO',
    '.OPPRRRRPPPO',
    '..OOPPPPOO..',
    '....OPPO....',
    '.....OO.....',
    '............',
  ],
  old_god_eye: [
    '...OOOOOO...',
    '.OOPPPPPPOO.',
    'OPPPYYYYPPPO',
    'OPPYYRRYYPPO',
    'OPPYRRRRPPPO',
    'OPPYRWWYPPPO',
    'OPPYYRRYYPPO',
    'OPPPYYYYPPPO',
    '.OOPPPPPPOO.',
    '...OOOOOO...',
  ],
  lightwell: [
    '....OYYO....',
    '...OYWWYO...',
    '..OYWWWWYO..',
    '...OYWWYO...',
    '.OOYYYYYYOO.',
    'OYYYYYYYYYYO',
    '.OCCCCCCCCO.',
    '..OCCWWCCO..',
    '..OCCCCCCOO.',
    '..OOOOOOOO..',
  ],
  fire_icon: [
    '.....OO.....',
    '....OYYO....',
    '...OYYFFO...',
    '..OYYFFFFO..',
    '.OYYFFWWFFO.',
    '.OYFFWWWWFO.',
    '.OFFFWWWWFO.',
    '..OFFYYYYO..',
    '...OOOOOO...',
    '............',
  ],
  meteor_icon: [
    '......OOOO..',
    '....OOFFYYO.',
    '..OOFFFFWYO.',
    '.OFFFFFFWYO.',
    'OFFFFWWFFO..',
    'OFFFWWFFO...',
    '.OFFFFFO....',
    '..OOOOO.....',
    '............',
    '............',
  ],
  poison_icon: [
    '.....OO.....',
    '....OGGO....',
    '...OGGGGO...',
    '..OGGWGGGO..',
    '.OGGGWGGGGO.',
    '.OGGGGGGGGO.',
    '.OGGGGGGGGO.',
    '..OGGGGGGO..',
    '...OOOOOO...',
    '............',
  ],
  potion: [
    '....OOOO....',
    '....OYYO....',
    '....OAAO....',
    '...OAAAAO...',
    '..OAWAAAAO..',
    '.OAWAAAAAAO.',
    '.OAAAAAAAAO.',
    '.OAAABBBAAO.',
    '..OABBBBAO..',
    '...OOOOOO...',
  ],
  enchant_anvil: [
    '....OYYO....',
    '...OYWWYO...',
    '.OOOOOOOOOO.',
    'OAAAAAAAAAOO',
    '.OOAAAAAAOO.',
    '...OAAAAO...',
    '..OAAAAAAO..',
    '.OAAAAAAAAO.',
    '.OOOOOOOOOO.',
    '............',
  ],
  world_buff: [
    '....OYYO....',
    '...OYWWYO...',
    '..OYYWWYYO..',
    '.OYYWWWWYYO.',
    '..OYYWWYYO..',
    '...OYWWYO...',
    '..OOYYYYOO..',
    '.OYYYYYYYYO.',
    '..OOOOOOOO..',
    '............',
  ],
  ore_node: [
    '....OOOO....',
    '..OOAAAAOO..',
    '.OAAWAAAAAO.',
    'OAAWWAAWAAAO',
    'OAAAAAWWAAAO',
    'OAAABBBAAAAO',
    '.OABBBBBBAO.',
    '.OOOOOOOOOO.',
    '............',
    '............',
  ],
  herb_node: [
    '..OO....OO..',
    '.OGGO..OGGO.',
    '.OGWGOOGWGO.',
    '..OOGGGGOO..',
    '...OGGGGO...',
    '..OGGYYGGO..',
    '..OOGGGGOO..',
    '....OGGO....',
    '...OOOOOO...',
    '............',
  ],
  crystal_node: [
    '.....OO.....',
    '....OAWO....',
    '...OAWWAO...',
    '..OAAWWAAO..',
    '.OAAAWWAAAO.',
    '.OAAAAAAAAO.',
    '..OAAABBAO..',
    '...OABBAO...',
    '....OOOO....',
    '............',
  ],
  chest_locked: [
    '..OOOOOOOO..',
    '.OYYYYYYYYO.',
    'OYBBBBBBBBYO',
    'OYBBBBBBBBYO',
    'OYYYYWWYYYYO',
    'OYBBBWWBBBYO',
    'OYBBBBBBBBYO',
    'OYYYYYYYYYYO',
    '.OOOOOOOOOO.',
    '............',
  ],
  arcane_tome: [
    '..OOOOOOOO..',
    '.OAAAAAAAAO.',
    'OAAWWAAWWAAO',
    'OAAWAAAAWAAO',
    'OAAWWAAWWAAO',
    'OAAAAAAAAAAO',
    'OYYYYYYYYYYO',
    '.OAAAAAAAAO.',
    '..OOOOOOOO..',
    '............',
  ],
  darkmoon_wheel: [
    '...OOOOOO...',
    '..OPPPPPPO..',
    '.OPPYWWYPPO.',
    'OPPYWWWWYPPO',
    'OPPWPPPPWPPO',
    'OPPYWWWWYPPO',
    '.OPPYWWYPPO.',
    '..OPPPPPPO..',
    '...OOOOOO...',
    '............',
  ],
  frost_crystal: [
    '.....OO.....',
    '....OCCO....',
    '..OOCWWCOO..',
    '.OCCWWWWCCO.',
    'OCCWWCCWWCCO',
    '.OCCWWWWCCO.',
    '..OOCWWCOO..',
    '....OCCO....',
    '.....OO.....',
    '............',
  ],
  reforge_altar: [
    '....OOOO....',
    '..OOPPPPOO..',
    '.OPPWWWWPPO.',
    'OPPWYYYYWPPO',
    '.OPPYYYYPPO.',
    '..OOBBBBOO..',
    '.OBBBBBBBBO.',
    '.OOOOOOOOOO.',
    '............',
    '............',
  ],
  event_crest: [
    '.....OO.....',
    '....OYYO....',
    '...OYWWYO...',
    '.OOYYWWYYOO.',
    'OYYYWWWWYYYO',
    '.OOYYWWYYOO.',
    '...OYWWYO...',
    '....OYYO....',
    '.....OO.....',
    '............',
  ],
};

const spriteCache = new Map<string, HTMLCanvasElement>();

function bakeSprite(key: string, grid: SpriteGrid, palette: Palette): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const h = grid.length;
  const w = grid[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || !palette[ch]) continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getHeroSprite(classId: ClassId, transmogId: TransmogId = 'default'): HTMLCanvasElement {
  const tmog = TRANSMOG_MAP[transmogId];
  if (tmog?.palette) {
    return bakeSprite(`hero_tmog_${transmogId}`, HERO_BASE_GRID, tmog.palette);
  }
  return bakeSprite(`hero_${classId}`, HERO_BASE_GRID, HERO_PALETTES[classId]);
}

export function getCompanionSprite(
  kind: 'wolf' | 'fel_imp' | 'totem' | 'kage_clone' | 'vendor' | 'sheep' | 'ally_npc' | 'target_dummy'
): HTMLCanvasElement {
  switch (kind) {
    case 'wolf':
      return bakeSprite('pet_wolf', WOLF_PET_GRID, { O: '#12151c', G: '#8d96a6', D: '#5b6373', W: '#e2e8f0', E: '#a3e635' });
    case 'fel_imp':
      return bakeSprite('pet_fel_imp', IMP_GRID, { O: '#130b1c', R: '#7e22ce', Y: '#4ade80', G: '#a855f7' });
    case 'totem':
      return bakeSprite('pet_totem', TOTEM_GRID, { O: '#121622', B: '#7c5533', T: '#d97706', C: '#38bdf8', W: '#e0f2fe' });
    case 'kage_clone':
      return bakeSprite('pet_kage_clone', HERO_BASE_GRID, { O: '#09070d', H: '#271429', B: '#160c1a', F: '#1b1124', E: '#fb7185', P: '#6b1230', A: '#221024', C: '#f43f5e', W: '#fda4af' });
    case 'vendor':
      return bakeSprite('npc_vendor', GOBLIN_VENDOR_GRID, { O: '#121814', G: '#65a30d', Y: '#facc15', W: '#fef9c3', B: '#78350f', E: '#1c1917' });
    case 'sheep':
      return bakeSprite('npc_sheep', SHEEP_GRID, { O: '#1e1b24', W: '#f8fafc', F: '#d6c5b3', E: '#111827', B: '#57534e' });
    case 'ally_npc':
      return bakeSprite('npc_ally', HERO_BASE_GRID, { O: '#141118', H: '#facc15', B: '#92400e', F: '#e2b48d', E: '#1e293b', P: '#38bdf8', A: '#1d4ed8', C: '#fef08a', W: '#f8fafc' });
    case 'target_dummy':
      return bakeSprite('pet_target_dummy', TOTEM_GRID, { O: '#1a120a', B: '#a16207', T: '#f59e0b', C: '#ef4444', W: '#fef08a' });
  }
}

export function getIconSprite(kind: PixelIconKind, tint = '#f4d684'): HTMLCanvasElement {
  const key = `icon_${kind}_${tint}`;
  switch (kind) {
    case 'heart':
      return bakeSprite(key, ICON_GRIDS.heart, { O: '#1a0a0c', A: '#ef4444', B: '#991b1b', W: '#fecaca' });
    case 'soul_heart':
      return bakeSprite(key, ICON_GRIDS.soul_heart, { O: '#0a1226', A: '#60a5fa', B: '#1d4ed8', W: '#dbeafe' });
    case 'gold':
      return bakeSprite(key, ICON_GRIDS.gold, { O: '#1f1606', Y: '#facc15', D: '#b45309', W: '#fef9c3' });
    case 'bomb':
      return bakeSprite(key, ICON_GRIDS.bomb, { O: '#0b0e14', A: '#334155', W: '#e2e8f0', Y: '#f97316' });
    case 'relic_orb':
      return bakeSprite(key, ICON_GRIDS.relic_orb, { O: '#10131c', A: tint, B: '#1e293b', W: '#ffffff', Y: '#f4d684' });
    case 'trinket_box':
      return bakeSprite(key, ICON_GRIDS.trinket_box, { O: '#10131c', A: tint, Y: '#eab308', W: '#ffffff' });
    case 'skull_crest':
      return bakeSprite(key, ICON_GRIDS.skull_crest, { O: '#1a0808', S: '#f1f5f9' });
    case 'crown_crest':
      return bakeSprite(key, ICON_GRIDS.crown_crest, { O: '#1c1405', Y: '#facc15', D: '#b45309', R: '#ef4444', W: '#fef9c3' });
    case 'coin_crest':
      return bakeSprite(key, ICON_GRIDS.coin_crest, { O: '#081c0f', G: '#16a34a', Y: '#facc15', W: '#fef9c3' });
    case 'cursed_crest':
      return bakeSprite(key, ICON_GRIDS.cursed_crest, { O: '#12061c', P: '#9333ea', R: '#e11d48', W: '#fce7f3' });
    case 'old_god_eye':
      return bakeSprite(key, ICON_GRIDS.old_god_eye, { O: '#12051c', P: '#6b21a8', Y: '#facc15', R: '#dc2626', W: '#ffffff' });
    case 'lightwell':
      return bakeSprite(key, ICON_GRIDS.lightwell, { O: '#141520', Y: '#fde047', W: '#ffffff', C: '#93c5fd' });
    case 'fire_icon':
      return bakeSprite(key, ICON_GRIDS.fire_icon, { O: '#1c0905', F: '#f97316', Y: '#facc15', W: '#fef9c3' });
    case 'meteor_icon':
      return bakeSprite(key, ICON_GRIDS.meteor_icon, { O: '#1c0905', F: '#ea580c', Y: '#facc15', W: '#fef9c3' });
    case 'poison_icon':
      return bakeSprite(key, ICON_GRIDS.poison_icon, { O: '#061a0e', G: '#4ade80', W: '#dcfce7' });
    case 'potion':
      return bakeSprite(key, ICON_GRIDS.potion, { O: '#0f121a', A: tint, B: '#1e293b', Y: '#d97706', W: '#ffffff' });
    case 'enchant_anvil':
      return bakeSprite(key, ICON_GRIDS.enchant_anvil, { O: '#0f131c', A: '#64748b', Y: tint, W: '#ffffff' });
    case 'world_buff':
      return bakeSprite(key, ICON_GRIDS.world_buff, { O: '#1f1606', Y: tint, W: '#ffffff' });
    case 'ore_node':
      return bakeSprite(key, ICON_GRIDS.ore_node, { O: '#10141c', A: '#475569', B: '#1e293b', W: '#38bdf8' });
    case 'herb_node':
      return bakeSprite(key, ICON_GRIDS.herb_node, { O: '#091a0e', G: '#22c55e', W: '#c084fc', Y: '#facc15' });
    case 'crystal_node':
      return bakeSprite(key, ICON_GRIDS.crystal_node, { O: '#120820', A: '#a855f7', B: '#581c87', W: '#f5d0fe' });
    case 'chest_locked':
      return bakeSprite(key, ICON_GRIDS.chest_locked, { O: '#14100a', B: '#78350f', Y: '#facc15', W: '#e2e8f0' });
    case 'arcane_tome':
      return bakeSprite(key, ICON_GRIDS.arcane_tome, { O: '#0e1024', A: '#6366f1', Y: '#facc15', W: '#e0f2fe' });
    case 'darkmoon_wheel':
      return bakeSprite(key, ICON_GRIDS.darkmoon_wheel, { O: '#140822', P: '#9333ea', Y: '#facc15', W: '#ffffff' });
    case 'frost_crystal':
      return bakeSprite(key, ICON_GRIDS.frost_crystal, { O: '#061a26', C: '#38bdf8', W: '#e0f2fe' });
    case 'reforge_altar':
      return bakeSprite(key, ICON_GRIDS.reforge_altar, { O: '#120b1c', P: '#a855f7', Y: '#facc15', B: '#475569', W: '#ffffff' });
    case 'event_crest':
      return bakeSprite(key, ICON_GRIDS.event_crest, { O: '#1c1405', Y: '#facc15', W: '#ffffff' });
  }
}

export function getEnemySprite(kind: EnemySpriteKind): HTMLCanvasElement {
  return getEnemySpriteCanvas(kind);
}
