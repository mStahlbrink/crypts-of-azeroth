import type { RelicItemDef } from '../types/game';

/**
 * Iconic World of Warcraft Rarity Color Palette + 17 distinct 12x12 crisp
 * pixel-art item silhouettes (staves, swords, daggers, axes, hammers, bows,
 * helms, pauldrons, chestplates/robes, gloves, boots, shields, rings, books,
 * totems/idols, belts/cloaks, and gems/vials).
 */

export type ItemSilhouetteKind =
  | 'item_staff'
  | 'item_sword'
  | 'item_dagger'
  | 'item_axe'
  | 'item_hammer'
  | 'item_bow'
  | 'item_helm'
  | 'item_shoulders'
  | 'item_chest'
  | 'item_gloves'
  | 'item_boots'
  | 'item_shield'
  | 'item_ring'
  | 'item_book'
  | 'item_totem'
  | 'item_belt'
  | 'item_gem';

export const RARITY_COLORS: Record<RelicItemDef['rarity'], string> = {
  Common: '#f1f5f9',    // Classic WoW Common White
  Uncommon: '#22c55e',  // Classic WoW Uncommon Green
  Rare: '#3b9eff',      // Classic WoW Rare Blue
  Epic: '#c05eff',      // Classic WoW Epic Purple
  Legendary: '#ff8c1a', // Classic WoW Legendary Orange
  Cursed: '#f43f5e',    // Old God Cursed Crimson
};

export function getRarityColor(rarity: RelicItemDef['rarity']): string {
  return RARITY_COLORS[rarity] ?? '#3b9eff';
}

export function getRelicSilhouette(relic: Pick<RelicItemDef, 'id' | 'name'>): ItemSilhouetteKind {
  const n = `${relic.name} ${relic.id}`.toLowerCase();

  // Staves, scepters, wands, rods, staves
  if (/(staff|stave|atiesh|benediction|lok'delar|scepter|wand|rod|charge|branch|justice)/.test(n)) {
    return 'item_staff';
  }
  // Daggers, shanks, dirks, kunai, fangs, fangs/shivs
  if (/(dagger|dirk|shanker|perdition|kunai|fang|scabbard|fan of knives|shuriken|cruel barb)/.test(n)) {
    return 'item_dagger';
  }
  // Axes, cleavers, halberds, reapers
  if (/(axe|cleaver|halberd|reaper|dark edge|sul'thraze|edge)/.test(n)) {
    return 'item_axe';
  }
  // Hammers, maces, pummelers, sulfuras, ironfoe, hand of edward
  if (/(hammer|sulfuras|ironfoe|pummeler|hand of edward|mace|brazier|censer|bell|whistle)/.test(n)) {
    return 'item_hammer';
  }
  // Swords, blades, warglaives, ashbringer, thunderfury, quel'serrar, scimitars, hilts
  if (/(sword|blade|warglaive|ashbringer|quel'serrar|thunderfury|scimitar|hilt|muramasa|tsuba|ashkandi|maladath)/.test(n)) {
    return 'item_sword';
  }
  // Bows, crossbows, quivers, arrows, sights
  if (/(bow|crossbow|ashjre|rhok|quiver|arrow|sight)/.test(n)) {
    return 'item_bow';
  }
  // Shields, bulwarks, bucklers, mirrors
  if (/(shield|bulwark|buckler|aegis|redoubt|mirror)/.test(n)) {
    return 'item_shield';
  }
  // Helms, crowns, hoods, cowls, covers, masks, circlets, halos, chapeaus, horns, skullcaps
  if (/(helm|crown|hood|cowl|cover|mask|circlet|halo|chapeau|horn|skullcap|wolfshead|cap)/.test(n)) {
    return 'item_helm';
  }
  // Shoulders, pauldrons, mantles, spaulders, epaulets
  if (/(pauldron|mantle|spaulder|epaulet|shoulder|wing|plume)/.test(n)) {
    return 'item_shoulders';
  }
  // Chestplates, robes, vestments, garb, shrouds, cloaks, hides, pelts, armor, scarf, veil
  if (/(breastplate|chest|robe|vestment|garb|shroud|cloak|hide|pelt|armor|scarf|veil|barkskin|tabard)/.test(n)) {
    return 'item_chest';
  }
  // Gloves, gauntlets, bracers, wristwraps
  if (/(glove|gauntlet|bracer|wristwrap|arm|hand of justice)/.test(n)) {
    return 'item_gloves';
  }
  // Boots, sabatons, greaves, tabi
  if (/(boot|sabaton|greave|tabi)/.test(n)) {
    return 'item_boots';
  }
  // Rings, bands, signets, seals, coils
  if (/(ring|band|signet|seal|coil)/.test(n)) {
    return 'item_ring';
  }
  // Tomes, grimoires, librams, scrolls
  if (/(tome|grimoire|libram|scroll|blessing|prayer)/.test(n)) {
    return 'item_book';
  }
  // Totems, idols, skulls, chalices, urns, lanterns, phylacteries, ankhs, satchels, pouches
  if (/(totem|idol|skull|chalice|urn|lantern|phylactery|ankh|satchel|pouch|tentacle|essence)/.test(n)) {
    return 'item_totem';
  }
  // Belts, girdles, chokers, collars, medallions, reins, crests, emblems, talismans, charms
  if (/(belt|girdle|choker|collar|medallion|reins|crest|emblem|talisman|charm|feather|lotus|blossom|seed)/.test(n)) {
    return 'item_belt';
  }
  // Gems, prisms, crystals, shards, tears, rubies, vials, flasks, lenses, eyes, runestones
  return 'item_gem';
}

type Grid = string[];
type Palette = Record<string, string>;

const ITEM_GRIDS: Record<ItemSilhouetteKind, Grid> = {
  // Diagonal Warcraft Wizard Staff with glowing orb top!
  item_staff: [
    '.......OOOO.',
    '......OAWWAO',
    '.....OAAWWYO',
    '.....OAAAYYO',
    '......OOYOO.',
    '.....OOBO...',
    '....OBBO....',
    '...OBBO.....',
    '..OBBO......',
    '.OBBO.......',
    '.OBO........',
    '.OO.........',
  ],
  // Diagonal Broadsword / Blade
  item_sword: [
    '.........OOO',
    '........OWWO',
    '.......OAWWO',
    '......OAAWOO',
    '.....OAAWO..',
    '....OAAWO...',
    '..OOAAWO....',
    '..OYYWO.....',
    '...OYYO.....',
    '..OBBOYO....',
    '.OYYO.OO....',
    '.OOO........',
  ],
  // Curved Rogue Dagger
  item_dagger: [
    '........OOO.',
    '.......OWWO.',
    '......OAWWO.',
    '.....OAAWO..',
    '....OAAWO...',
    '...OAAWO....',
    '..OYYOO.....',
    '...OYYO.....',
    '..OBBOO.....',
    '.OBBO.......',
    '.OOO........',
    '............',
  ],
  // Heavy Battleaxe / Cleaver
  item_axe: [
    '....OOOOO...',
    '...OAWWAAO..',
    '..OAAWWAAYO.',
    '..OAAWAAYYO.',
    '...OAAABBO..',
    '....OOBBO...',
    '....OBBO....',
    '...OBBO.....',
    '..OBBO......',
    '.OBBO.......',
    '.OOO........',
    '............',
  ],
  // War Hammer / Mace
  item_hammer: [
    '....OOOOOO..',
    '...OAAWWAAO.',
    '..OAAWWWWAAO',
    '..OAAYYYYAAO',
    '...OOBBBBOO.',
    '....OOBBO...',
    '....OBBO....',
    '...OBBO.....',
    '..OBBO......',
    '.OBBO.......',
    '.OOO........',
    '............',
  ],
  // Curved Hunter Bow & Arrow
  item_bow: [
    '....OOOO....',
    '..OOBBBBOO..',
    '.OBB...OBYO.',
    '.OB....O.WO.',
    'OB....O..WO.',
    'OB...O...WO.',
    'OB..O....WO.',
    '.OB.O...OWO.',
    '.OBB...OBYO.',
    '..OOBBBBOO..',
    '....OOOO....',
    '............',
  ],
  // Horned Classic Warcraft Helm / Crown
  item_helm: [
    '.OO......OO.',
    'OWO.OOOO.OWO',
    '.OAOAAAAOAO.',
    '..OAAWWAAO..',
    '..OAAAAAAO..',
    '..OAYOOYAO..',
    '..OAAOOAAO..',
    '..OAAWWAAO..',
    '..OAAAAAAO..',
    '...OAAAAO...',
    '....OOOO....',
    '............',
  ],
  // Chunky Warcraft Pauldrons / Mantle
  item_shoulders: [
    '............',
    '..OOO..OOO..',
    '.OAAAO.AAAO.',
    'OAWAAOOAAWAO',
    'OAAAAOOAAAAO',
    'OAYYYOOYYYAO',
    'OAAAAOOAAAAO',
    '.OAAAO.AAAO.',
    '..OOO..OOO..',
    '............',
    '............',
    '............',
  ],
  // Breastplate / Robes
  item_chest: [
    '..OOO..OOO..',
    '.OAAAO.AAAO.',
    'OAAWAAAAWAAO',
    'OAAAAYYAAAAO',
    '.OAAAWWAAAO.',
    '..OAAYYAAO..',
    '..OAAAAAAO..',
    '..OAAYYAAO..',
    '..OAAAAAAO..',
    '..OAAWWAAO..',
    '..OOOOOOOO..',
    '............',
  ],
  // Armored Gauntlets / Gloves
  item_gloves: [
    '............',
    '...O.O.O.O..',
    '..OAOAOAOAO.',
    '..OAAAAAAAO.',
    '.OAAAWWAAAO.',
    '.OAAAAAAAAO.',
    '..OAAYYAAO..',
    '..OAAAAAAO..',
    '..OYYYYYYO..',
    '...OOOOOO...',
    '............',
    '............',
  ],
  // Armored Sabatons / Boots
  item_boots: [
    '............',
    '....OOOOO...',
    '....OAAAO...',
    '....OAWYO...',
    '....OAAAO...',
    '...OAAAAO...',
    '..OAAAAAO...',
    '.OAAWAAAAO..',
    '.OAAAAAAAOO.',
    '.OYYYYYYYYO.',
    '..OOOOOOOO..',
    '............',
  ],
  // Warcraft Tower Shield / Buckler
  item_shield: [
    '..OOOOOOOO..',
    '.OYYYYYYYYO.',
    '.OYAAAAAAYO.',
    '.OYAAWWAAYO.',
    '.OYAWWWWAYO.',
    '.OYAAWWAAYO.',
    '..OYAAAAYO..',
    '..OYAAAAYO..',
    '...OYAAYO...',
    '....OYYO....',
    '.....OO.....',
    '............',
  ],
  // Jeweled Signet Ring
  item_ring: [
    '....OOOO....',
    '...OAWWAO...',
    '...OAAWAO...',
    '..OOYYYYOO..',
    '.OYYOOOOYYO.',
    '.OYO....OYO.',
    '.OYO....OYO.',
    '.OYO....OYO.',
    '.OYYOOOOYYO.',
    '..OYYYYYYO..',
    '...OOOOOO...',
    '............',
  ],
  // Spellbook / Grimoire / Libram
  item_book: [
    '..OOOOOOOO..',
    '.OAAAAAAAAO.',
    '.OAWWAAWWAAO',
    '.OAWAAAAWAAO',
    '.OAWWAAWWAAO',
    '.OAAAAAAAAO.',
    '.OYYYYYYYYO.',
    '.OAWWWWWWAO.',
    '.OAAAAAAAAO.',
    '..OOOOOOOO..',
    '............',
    '............',
  ],
  // Totem / Idol / Chalice / Skull
  item_totem: [
    '....OOOO....',
    '...OAWWAO...',
    '..OAAWWAAO..',
    '...OAAAAO...',
    '..OOYYYYOO..',
    '..OAAWWAAO..',
    '...OAAAAO...',
    '..OOBBBBOO..',
    '..OBBYYBBO..',
    '..OOOOOOOO..',
    '............',
    '............',
  ],
  // Belt / Medallion / Crest
  item_belt: [
    '............',
    '............',
    '............',
    '.OOOOOOOOOO.',
    'OBBBYYYYBBBO',
    'OBBYAWWAYBBO',
    'OBBYAAAAYBBO',
    'OBBBYYYYBBBO',
    '.OOOOOOOOOO.',
    '............',
    '............',
    '............',
  ],
  // Faceted Magical Gem / Crystal / Prism
  item_gem: [
    '.....OO.....',
    '....OWWO....',
    '...OAWWAO...',
    '..OAAWWAAO..',
    '.OAAAWWAAAO.',
    '.OAAAAAAAAO.',
    '..OAAYYAAO..',
    '...OAAAAO...',
    '....OAAO....',
    '.....OO.....',
    '............',
    '............',
  ],
};

const iconCache = new Map<string, HTMLCanvasElement>();

export function getRelicItemSprite(relic: Pick<RelicItemDef, 'id' | 'name' | 'rarity'>): HTMLCanvasElement {
  const silhouette = getRelicSilhouette(relic);
  const rarityCol = getRarityColor(relic.rarity);
  const key = `${silhouette}_${rarityCol}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const grid = ITEM_GRIDS[silhouette];
  const palette: Palette = {
    O: '#0b0d14',
    A: rarityCol,
    W: '#ffffff',
    Y:
      relic.rarity === 'Legendary'
        ? '#fef08a'
        : relic.rarity === 'Epic'
        ? '#f5d0fe'
        : relic.rarity === 'Uncommon'
        ? '#86efac'
        : relic.rarity === 'Common'
        ? '#cbd5e1'
        : '#facc15',
    B: '#7c5533',
  };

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

  iconCache.set(key, canvas);
  return canvas;
}
