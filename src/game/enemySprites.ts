import type { EnemySpriteKind } from '../types/game';

/**
 * 27 completely distinct hand-crafted 16x16 pixel-art enemy silhouettes (3 unique per Classic WoW floor)
 * plus Voodoo Totem, Sand Mound, summoned minions, and all 9 iconic Dungeon Bosses.
 */

type Grid = string[];
type Palette = Record<string, string>;

const GRIDS: Record<string, Grid> = {
  // === FLOOR I: SHADOWFANG KEEP ===
  sfk_worgen: [
    '...OO......OO...',
    '..OFOO....OOFO..',
    '..OFFOOOOOOFFO..',
    '..OFFEYFFYEFFO..',
    '...OFFFFFFFFO...',
    '...OFWFFFFWFO...',
    '.OOOFDDDDDDFFOO.',
    'OFFFFDDDDDDFFFFO',
    'OFF.OFFFFFFO.FFO',
    'OOW..OFFFFO..WOO',
    '.....OFOOFO.....',
    '....OFF..FFO....',
    '....OF....FO....',
    '...OOW....WOO...',
    '................',
    '................',
  ],
  sfk_ghost: [
    '.....OOOOOO.....',
    '....OCCCCCC0....',
    '...OCCCCCCCCO...',
    '..OCCWWWWWWCCO..',
    '..OCWOOWWOOWCO..',
    '..OCWWWWWWWWCO..',
    '..OCCWWOOOWCCO..',
    '.OCCCCCCCCCCCCO.',
    '.OCC.CCCCCC.CCO.',
    '.OO..OCCCCO..OO.',
    '....OCCCCCC0....',
    '...OCCCCCCCCO...',
    '...OCC.CC.CCO...',
    '...OC..CC..CO...',
    '....O..OO..O....',
    '................',
  ],
  sfk_bat: [
    '................',
    'OO............OO',
    'OROO..O..O..OORO',
    'ORROOOROOORORROO',
    'ORRRROYYYYORRRRO',
    '.ORRRROOOORRRRO.',
    '.OORRRORRORRROO.',
    '..OORRRRRRRROO..',
    '...OOROWWOROO...',
    '....OORRRROO....',
    '.....OORROO.....',
    '......OOOO......',
    '................',
    '................',
    '................',
    '................',
  ],

  // === FLOOR II: THE DEADMINES ===
  dm_pirate: [
    '..OOOOOOOOOOOO..',
    '.ODDDDDDDDDDDDO.',
    '...OORRRRRROO...',
    '...ORFFFFFFRO...',
    '...OFEFFFFEFO...',
    '...ORRRRRRRRO...',
    '..OOCCCCCCCCOO..',
    '.OCCCOOOOOOCCCCO',
    '.OC..OCCCCOGGGGO',
    '.....OCCCCOGGGGO',
    '.....OCCCCO..OO.',
    '....OBBOOBBO....',
    '....OBBOOBBO....',
    '....OOO..OOO....',
    '................',
    '................',
  ],
  dm_goblin: [
    '....OOOOOOOO....',
    '...ORRRYYRRRO...',
    '...ORRRRRRRRO...',
    '...ORRRYYRRRO...',
    '..OOOGGGGGGOOO..',
    '.OGGGEGGGGGEGGO.',
    '..OOOGGGGGGOOO..',
    '....OGGWWGGO....',
    '...OOBBBBBBOO...',
    '..OBB.BBBB.BBO..',
    '.....OBBBBO.....',
    '....OBB..BBO....',
    '....OO....OO....',
    '................',
    '................',
    '................',
  ],
  dm_shredder: [
    '....OOOOOOOO....',
    '...OBBYYYYBBO...',
    '..OBBBWWWWBBBO..',
    '.OOBBBBBBBBBBOO.',
    'OSSOOBBYYBBOOOSS',
    'OSSSOOBBBBBOOSS.',
    'OSSOOBBYYBBOOOSS',
    '.OOBBBBBBBBBBOO.',
    '..OBBBDDDDDBBO..',
    '..OBBDOOOODBBO..',
    '..OBBO....OBBO..',
    '.OOBBO....OBBOO.',
    '.OOOOO....OOOOO.',
    '................',
    '................',
    '................',
  ],

  // === FLOOR III: SCARLET MONASTERY ===
  sm_crusader: [
    '.....OOOOOO.....',
    '....OYYYYYYO....',
    '...OYSSSSSSYO...',
    '...OSOOSSOOSSO..',
    '...OSSSSSSSSO...',
    '.OOOOORRRROOOOO.',
    'OYYYYORRRROYYYYO',
    'OYWWYOWWWWOOYYYO',
    'OYWWYOWRRWOOYYYO',
    'OYYYYOWWWWOOYYYO',
    '.OOOOORRRROOOOO.',
    '....ORROORRO....',
    '....OSSOSSO.....',
    '....OOO.OOO.....',
    '................',
    '................',
  ],
  sm_hound: [
    '................',
    '................',
    '....OO....OO....',
    '...OBBO..OBBO...',
    '..OBBBBBBBBBBO..',
    '.OBBYBBOOBBYBBO.',
    '.OBBBBBBBBBBBBO.',
    '..OORRRRRRRROO..',
    '.OBBBBBBBBBBBBBO',
    'OBB.BBBBBBBB.BBO',
    'OB..OBBOOBBO..BO',
    '....OBO..OBO....',
    '...OOW....WOO...',
    '................',
    '................',
    '................',
  ],
  sm_inquisitor: [
    '......OOOO......',
    '.....ORRRRO.....',
    '....ORYYYRRO....',
    '....ORRRRRRO....',
    '...ORFFFFFFRO...',
    '...OFEFFFFEFO...',
    '....OFFFFFFO....',
    '..OOORRRRRROOO..',
    '.ORRRYYYYYYRRRO.',
    '.ORR.RRRRRR.RRO.',
    '....ORRRRRRO.OYO',
    '....ORRRRRRO.OYO',
    '...ORRRWWWRRO.O.',
    '...OORR..RROO...',
    '....OO....OO....',
    '................',
  ],

  // === FLOOR IV: ZUL'FARRAK ===
  zf_troll: [
    '......OOOO......',
    '.....ORRRRO.....',
    '....ORRRRRRO....',
    '...OOBBBBBBOO...',
    '..OBBBEBBBEBBO..',
    '..OBBWBBBBWBBO..',
    '...OOBBBBBBOO...',
    '.OOOTTTTTTTTOOO.',
    'OYYOTTTTTTTTOYYO',
    'OYY.OBBBBBBO.YYO',
    '....OOBBBBOO....',
    '....OBB..BBO....',
    '...OBBO..OBBO...',
    '...OOO....OOO...',
    '................',
    '................',
  ],
  zf_scarab: [
    '................',
    '...OO......OO...',
    '..OYYO....OYYO..',
    '...OYYOOOOYYO...',
    '..OOTTTTTTTTOO..',
    '.OTTYYTTTTYYTTO.',
    'OOTTTTTTTTTTTTOO',
    'OT.TTYYYYYYTT.TO',
    'OT.TTTTTTTTTT.TO',
    'OOTTTYYTTYYTTTOO',
    '.OTTTTTTTTTTTTO.',
    '.OO.OOTTTTOO.OO.',
    '.....OOOOOO.....',
    '................',
    '................',
    '................',
  ],
  zf_witchdoc: [
    '..OO..OOOO..OO..',
    '.OGGOOGGGGOOGGO.',
    '..OOGGYYYYGGOO..',
    '...OYBBBBBBYO...',
    '...OBYOBBOYBO...',
    '...OBBWWWWBBO...',
    '...OOBBBBBBOO...',
    '..OOTTTTTTTTOO..',
    '.OTTGGTTTTGGTTO.',
    '..OO.TTTTTT.OOG.',
    '.....TTTTTT..OG.',
    '....OTTOOTTO..O.',
    '....OOO..OOO....',
    '................',
    '................',
    '................',
  ],

  // === FLOOR V: SUNKEN TEMPLE ===
  st_whelp: [
    '.OO..........OO.',
    'OGGO..OOOO..OGGO',
    'OGGO.OEEEEO.OGGO',
    '.OGGOEYEEYEOGGO.',
    '..OOEEEEEEEEOO..',
    '...OEEEEEEEEO...',
    '..OEEYYYYYYEEO..',
    '.OEEYYYYYYYYEEO.',
    '..OOEEEEEEEEOO..',
    '....OEEOOEEO....',
    '.....OO..OO.....',
    '......OEEO......',
    '.......OO.......',
    '................',
    '................',
    '................',
  ],
  st_serpent: [
    '.....OOOOOO.....',
    '...OOGGGGGGOO...',
    '..OGGYGGGGYGGO..',
    '..OGGGGGGGGGGO..',
    '..OGGWRGGWRGGO..',
    '...OOGGGGGGOO...',
    '.....OGGGGO.....',
    '....OGGYYGGO....',
    '...OGGYYYYGGO...',
    '..OGGGGGGGGGGO..',
    '.OGGYYYYYYYYGGO.',
    '.OGGGGGGGGGGGGO.',
    '..OOGGGGGGGGOO..',
    '....OOOOOOOO....',
    '................',
    '................',
  ],
  st_ooze: [
    '................',
    '.....OOOOOO.....',
    '...OOGGGGGGOO...',
    '..OGGGWWWWGGGO..',
    '.OGGGWGGGGGGGGO.',
    '.OGGGGGSSGGGGGO.',
    'OGGGGGSSSSGGGGGO',
    'OGGGGGGGGGGGGGGO',
    'OGGWWGGGGGGWWGGO',
    'OGGGGGGGGGGGGGGO',
    '.OGGGGGGGGGGGGO.',
    '.OOGGGGGGGGGGOO.',
    '..OOOOOOOOOOOO..',
    '................',
    '................',
    '................',
  ],

  // === FLOOR VI: SCHOLOMANCE ===
  sc_necro: [
    '..OO..OOOO..OO..',
    '..OPOOPPPPOOPO..',
    '...OPPPPPPPPO...',
    '...OPDDDDDDPO...',
    '...OPDGDDGDPO...',
    '...OPDDDDDDPO...',
    '....OPPPPPPO....',
    '..OOPPPGGPPPOO..',
    '.OPPPPGGGGPPPPO.',
    '.OPP.PPPPPP.PPO.',
    '....OPPPPPPO.OGO',
    '....OPPPPPPO.OGO',
    '...OPPPDDPPPO.O.',
    '...OOPP..PPOO...',
    '....OO....OO....',
    '................',
  ],
  sc_golem: [
    '....OOOOOOOO....',
    '...OSSSSSSSSO...',
    '..OSSGSSSSGSSO..',
    '..OSSSSSSSSSSO..',
    '.OOSSGGGGGGSSOO.',
    'OSSSSGGGGGGSSSSO',
    'OSSSGGSSSSGGSSSO',
    'OSSSSGGGGGGSSSSO',
    '.OOSSSSSSSSSSOO.',
    '..OSSSSOOSSSSO..',
    '..OSSSO..OSSSO..',
    '.OOSSSO..OSSSOO.',
    '.OOOOO....OOOOO.',
    '................',
    '................',
    '................',
  ],
  sc_skull: [
    '....OO....OO....',
    '...OPO.OO.OPO...',
    '..OPPPOOOOPPPO..',
    '..OPOSSSSSSOPO..',
    '.OPOSSSSSSSSOPO.',
    '.OPOSCCSSCCSOPO.',
    '.OPOSCCSSCCSOPO.',
    '..OOSSSSSSSSOO..',
    '...OSSOSSSOOO...',
    '...OOSOSOSOO....',
    '....OOOOOOO.....',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],

  // === FLOOR VII: STRATHOLME ===
  str_abom: [
    '....OOOOOOOO....',
    '...OGGGGGGGGO...',
    '..OGGYGGGGYGGO..',
    '..OGGGGGGGGGGO..',
    '.OOGGGRRRRGGGOO.',
    'OGGGGRRRRRRGGGGO',
    'OGGGGRGGRGRGGGGO',
    'OGGGGGGGGGGGGGGO',
    '.OOGGGGGGGGGGOO.',
    '..OGGGRRRRGGGO..',
    '..OGGGOOOGGGGO..',
    '..OGGO....OGGO..',
    '..OOOO....OOOO..',
    '................',
    '................',
    '................',
  ],
  str_gargoyle: [
    '.OO...OOOO...OO.',
    'OSSO.OSSSSO.OSSO',
    'OSSSOSFSSFSOSSSO',
    'OSSSOSSSSSSOSSSO',
    '.OSSSOSSSSOSSSO.',
    '..OOSSSSSSSSOO..',
    '...OSSSSSSSSO...',
    '..OSSSDDDDDSOO..',
    '..O.OSSSSSSO.O..',
    '....OSSOSSSO....',
    '...OSSO..OSSO...',
    '...OOO....OOO...',
    '................',
    '................',
    '................',
    '................',
  ],
  str_dk: [
    '..OO..OOOO..OO..',
    '..OBOOBBBBOOBO..',
    '...OBBBBBBBBO...',
    '...OBCCBBCCBO...',
    '...OBBBBBBBBO...',
    '.OOOPPPPPPPPOOO.',
    'OPPPBBBBBBBBPPPO',
    'OPPBBBCCCCBBBPP.',
    '..OOBBBBBBBBOOC.',
    '...OBBBBBBBBOCC.',
    '...OBBBOOBBBO.C.',
    '...OBBO..OBBO...',
    '...OOO....OOO...',
    '................',
    '................',
    '................',
  ],

  // === FLOOR VIII: MOLTEN CORE ===
  mc_hound: [
    '.OOOO......OOOO.',
    'ORRYRO....ORYRRO',
    'ORRRRO....ORRRRO',
    '.OORROOOOOORROO.',
    '..ORRRRRRRRRRRO.',
    '.ORRYYRRRRYYRRO.',
    'ORRRRRRRRRRRRRRO',
    'ORRRYYYYYYYYRRRO',
    'ORRRRRRRRRRRRRRO',
    '.ORROORRRROORRO.',
    '.ORO..ORRO..ORO.',
    '.OO....OO....OO.',
    '................',
    '................',
    '................',
    '................',
  ],
  mc_flamewaker: [
    '....OO.OO.OO....',
    '....OYYYYYYO....',
    '...OORRRRRROO...',
    '...ORYRRYRROO...',
    '...OORRRRRROO...',
    '..OOYYYYYYYYOO..',
    '.OYYRRRRRRRRYYO.',
    '.OY.ORRRRRRO.YO.',
    '....ORRRRRRO....',
    '...ORRRYYRRRO...',
    '..ORRRRYYRRRRO..',
    '.ORRRRRRRRRRRRO.',
    '..OORRRRRRRROO..',
    '....OOOOOOOO....',
    '................',
    '................',
  ],
  mc_giant: [
    '...OOOOOOOOOO...',
    '..OKKKKKKKKKKO..',
    '.OKKFFKKKKFFKKO.',
    '.OKKKKYYYYKKKKO.',
    'OOKKKKKKKKKKKKOO',
    'OKKFFKKKKKKFFKKO',
    'OKKKFFYYYYFFKKKO',
    'OKKKKFFFFFFKKKKO',
    '.OOKKKKKKKKKKOO.',
    '..OKKKOOKKKKO...',
    '..OKKKO.OKKKO...',
    '.OOKKKO.OKKKOO..',
    '.OOOOO...OOOOO..',
    '................',
    '................',
    '................',
  ],

  // === FLOOR IX: NAXXRAMAS ===
  nx_fiend: [
    '.....OOOOOO.....',
    '....OPPPPPPO....',
    '...OPCCPPCCPO...',
    'OO..OPPPPPPO..OO',
    '.OPOOPPPPPPOOPO.',
    '..OOPPCCCCPPOO..',
    'OO.OPPPPPPPPO.OO',
    '.OOOPPPCCPPPOOO.',
    '..OOPPPPPPPPOO..',
    'OO.OP.OOOO.PO.OO',
    '.OO...O..O...OO.',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  nx_wyrm: [
    'OO............OO',
    'OCCO..OOOO..OCCO',
    'OSCCO.OSSO.OCCSO',
    '.OSCCOSCCSOCCSO.',
    '..OOSCCCCCCSOO..',
    '...OSSSSSSSSO...',
    '..OSSCCCCCCSSO..',
    '.OSSCCCCCCCCSSO.',
    '..OOSSSSSSSSOO..',
    '....OSSOSSSO....',
    '.....OCCCCO.....',
    '......OSSO......',
    '.......OO.......',
    '................',
    '................',
    '................',
  ],
  nx_lich: [
    '...OO.OOOO.OO...',
    '...OCCCCCCCCO...',
    '...OCSSSSSSCO...',
    '...OSCCSSCCSO...',
    '....OSSSSSSO....',
    '..OOCCCCCCCCOO..',
    '.OCCPPPPPPPPCCO.',
    '.OCPPCCCCCCPPCO.',
    '..OOCPPPPPPCOO..',
    '...OPPPPPPPPO...',
    '...OPPCCCCPPO...',
    '....OP.PP.PO....',
    '.....O.OO.O.....',
    '................',
    '................',
    '................',
  ],

  // === SUMMONED / SPECIAL ===
  skeleton: [
    '.....OOOOOO.....',
    '....OSSSSSSO....',
    '...OSSSSSSSSO...',
    '...OSEESSESSO...',
    '...OSSOSSSOO....',
    '....OSSSSSO.....',
    '...O.OOSOO.O....',
    '..OSSOOOOOSSO...',
    '..OS.OSSSO.SO...',
    '.....OOSOO..OO..',
    '....OSSSSSO.OBO.',
    '....O.OSO.O.OBO.',
    '....O.O.O.O..O..',
    '...OO.O.O.OO....',
    '...OO.....OO....',
    '................',
  ],
  imp: [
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
  ],
  voodoo_totem: [
    '.....OOOOOO.....',
    '....OGGGGGGO....',
    '...OGGWWWWGGO...',
    '....OGGGGGGO....',
    '....OOBBBBOO....',
    '....OBBYYBBO....',
    '....OBBBBBBO....',
    '....OBBGGBBO....',
    '...OOBBBBBBOO...',
    '...OBBBBBBBBO...',
    '...OOOOOOOOOO...',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  sand_mound: [
    '................',
    '................',
    '................',
    '................',
    '.....OOOOOO.....',
    '...OOTTTTTTOO...',
    '..OTTYYYYYYTTO..',
    '.OTTTTTTTTTTTTO.',
    'OOTTTYYYYYYTTTOO',
    'OTTTTTTTTTTTTTTO',
    'OOOOOOOOOOOOOOOO',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  treasure_goblin: [
    '....OO....OO....',
    '...OYYOOOOYYO...',
    '.OOOGGGGGGGGOOO.',
    'OGG.GGWGGWGG.GGO',
    '.OO.OGGGGGGO.OO.',
    '...OOYYYYYYOO...',
    '..OYYYYWWYYYYO..',
    '.OYYYWWWWWWYYYO.',
    '.OYYYYYYYYYYYYO.',
    '..OOYYYYYYYYOO..',
    '...OOBBBBBBOO...',
    '....OBB..BBO....',
    '....OO....OO....',
    '................',
    '................',
    '................',
  ],
  gn_sentry: [
    '.....OOOOOO.....',
    '....OSSSSSSO....',
    '...OSSCCCCSSO...',
    '..OSSCWWWWCSSO..',
    '..OSSCCCCCCSSO..',
    '...OSSSSSSSSO...',
    '....OOBBBBOO....',
    '...OBBYYYYBBO...',
    '..OOBBBBBBBBOO..',
    '..OBO..OO..OBO..',
    '..OO...OO...OO..',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
  mar_lasher: [
    '...OO.OOOO.OO...',
    '..OGGOGGGGOGGO..',
    '.OGPPGGGGGGPPGO.',
    '.OGPPPGGGGPPPGO.',
    '..OOGGYYYYGGOO..',
    '...OGGGGGGGGO...',
    '....OOGGGGOO....',
    '...OGGGPPGGGO...',
    '..OGG.OGGO.GGO..',
    '..OO..OGGO..OO..',
    '.....OGGGGO.....',
    '....OO....OO....',
    '................',
    '................',
    '................',
    '................',
  ],

  // === BOSS GRIDS ===
  boss_humanoid: [
    '..OO..OOOO..OO..',
    '.OGGOOSSSSOOGGO.',
    '..OGGSSSSSSGGO..',
    '...OSSG..GSSO...',
    '...OSSSSSSSSO...',
    '..O.OSSOSSOO.O..',
    '.OOOPPPPPPPPOOO.',
    'OPPPAAAAAAAAAPPO',
    'OPPAAAGGGAAPPPPO',
    'OPPAAAAGGAAAPPPO',
    '.OOAAAAAAAAAOO..',
    '..OAAAOOOOAAAO..',
    '..OAAO....OAAO..',
    '..OGGO....OGGO..',
    '..OOOO....OOOO..',
    '................',
  ],
  boss_ragnaros: [
    '.O..OO.OO.OO..O.',
    'OFOOFFOOOOFFOOFO',
    '.OFOFFFFFFFFOFO.',
    '..OFFYFFFFYFFO..',
    '..OFFFFFFFFFFO..',
    '.OOKKKKKKKKKKOO.',
    'OKKKKFFFFFFKKKKO',
    'OKKKFFYYYYFFKKKO',
    'OKKKFFFFFFFFKKKO',
    '.OOKKKFFFFKKKOO.',
    '..OOFFFFFFFFOO..',
    '...OFOFFFFOFO...',
    '..OFOOFFFFOOFO..',
    '.OFO..OFFO..OFO.',
    '.OO....OO....OO.',
    '................',
  ],
  boss_kelthuzad: [
    '.OO.OO.OO.OO.OO.',
    '.OCCCCCCCCCCCCO.',
    '..OCCCWWWWCCCO..',
    '...OCSSSSSSCO...',
    '...OSCCSSCCSO...',
    '....OSSSSSSO....',
    '.OOOPPPPPPPPOOO.',
    'OPPPAAACCAAAPPPO',
    'OPPAAACWWCAAAPPO',
    '.OOAAAACCAAAAOO.',
    '..OAAAAAAAAAAO..',
    '..OACCAAAACCAO..',
    '...OAAAAAAAAO...',
    '....OOC..COO....',
    '.....OO..OO.....',
    '................',
  ],
  boss_cthun: [
    '..OO..OOOO..OO..',
    '.OPPPYYYYYYPPPO.',
    'OPPYPPPPPPPPYPPO',
    'OPYPYYYYYYYYPYPO',
    'OPYPYYRRRRYYPYPO',
    'OPYPYRRGGRRYPYPO',
    'OPYPYRRWWGRYPYPO',
    'OPYPYRRGGRRYPYPO',
    'OPYPYYRRRRYYPYPO',
    'OPYPYYYYYYYYPYPO',
    'OPPYPPPPPPPPYPPO',
    '.OPPPYYYYYYPPPO.',
    '..OO.OPPPPO.OO..',
    '.OPO..OOOO..OPO.',
    '.OO..........OO.',
    '................',
  ],
};

const cache = new Map<string, HTMLCanvasElement>();

function bake(key: string, grid: Grid, palette: Palette): HTMLCanvasElement {
  const hit = cache.get(key);
  if (hit) return hit;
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
  cache.set(key, canvas);
  return canvas;
}

export function getEnemySpriteCanvas(kind: EnemySpriteKind): HTMLCanvasElement {
  switch (kind) {
    // Floor I
    case 'sfk_worgen':
      return bake(kind, GRIDS.sfk_worgen, { O: '#121117', F: '#78716c', D: '#44403c', E: '#1c1917', Y: '#facc15', W: '#e7e5e4' });
    case 'sfk_ghost':
      return bake(kind, GRIDS.sfk_ghost, { O: '#0c1c26', C: '#38bdf8', W: '#e0f2fe', '0': '#0c1c26' });
    case 'sfk_bat':
      return bake(kind, GRIDS.sfk_bat, { O: '#14080e', R: '#991b1b', Y: '#fde047', W: '#f8fafc' });
    // Floor II
    case 'dm_pirate':
      return bake(kind, GRIDS.dm_pirate, { O: '#141010', D: '#292524', R: '#dc2626', F: '#e2b48d', E: '#1c1917', C: '#78350f', B: '#44403c', G: '#94a3b8' });
    case 'dm_goblin':
      return bake(kind, GRIDS.dm_goblin, { O: '#111912', G: '#65a30d', W: '#fef9c3', E: '#1c1917', B: '#78350f', R: '#dc2626', Y: '#facc15' });
    case 'dm_shredder':
      return bake(kind, GRIDS.dm_shredder, { O: '#161310', B: '#b45309', D: '#78350f', Y: '#facc15', W: '#fef08a', S: '#cbd5e1' });
    // Floor III
    case 'sm_crusader':
      return bake(kind, GRIDS.sm_crusader, { O: '#1a0a0c', Y: '#facc15', S: '#cbd5e1', R: '#dc2626', W: '#f8fafc' });
    case 'sm_hound':
      return bake(kind, GRIDS.sm_hound, { O: '#1a0e0c', B: '#92400e', Y: '#facc15', R: '#dc2626', W: '#f8fafc' });
    case 'sm_inquisitor':
      return bake(kind, GRIDS.sm_inquisitor, { O: '#1c090c', R: '#dc2626', Y: '#facc15', F: '#f0c6a4', E: '#fef08a', W: '#f8fafc' });
    // Floor IV
    case 'zf_troll':
      return bake(kind, GRIDS.zf_troll, { O: '#101818', R: '#dc2626', B: '#38bdf8', E: '#fde047', W: '#f8fafc', T: '#b45309', Y: '#facc15' });
    case 'zf_scarab':
      return bake(kind, GRIDS.zf_scarab, { O: '#141108', T: '#14b8a6', Y: '#facc15' });
    case 'zf_witchdoc':
      return bake(kind, GRIDS.zf_witchdoc, { O: '#101712', G: '#22c55e', Y: '#facc15', B: '#0ea5e9', W: '#f8fafc', T: '#92400e' });
    // Floor V
    case 'st_whelp':
      return bake(kind, GRIDS.st_whelp, { O: '#061a12', G: '#15803d', E: '#10b981', Y: '#fef08a' });
    case 'st_serpent':
      return bake(kind, GRIDS.st_serpent, { O: '#091a10', G: '#16a34a', Y: '#facc15', W: '#f8fafc', R: '#ef4444' });
    case 'st_ooze':
      return bake(kind, GRIDS.st_ooze, { O: '#0a1f0e', G: '#4ade80', W: '#dcfce7', S: '#e2e8f0' });
    // Floor VI
    case 'sc_necro':
      return bake(kind, GRIDS.sc_necro, { O: '#12081c', P: '#6b21a8', D: '#1e102e', G: '#4ade80' });
    case 'sc_golem':
      return bake(kind, GRIDS.sc_golem, { O: '#12131c', S: '#d6d3c8', G: '#4ade80' });
    case 'sc_skull':
      return bake(kind, GRIDS.sc_skull, { O: '#12081c', P: '#a855f7', S: '#e2e8f0', C: '#38bdf8' });
    // Floor VII
    case 'str_abom':
      return bake(kind, GRIDS.str_abom, { O: '#0e1711', G: '#65a30d', R: '#991b1b', Y: '#bef264' });
    case 'str_gargoyle':
      return bake(kind, GRIDS.str_gargoyle, { O: '#11141c', S: '#64748b', D: '#334155', F: '#fb923c' });
    case 'str_dk':
      return bake(kind, GRIDS.str_dk, { O: '#090d16', B: '#1e293b', P: '#475569', C: '#38bdf8' });
    // Floor VIII
    case 'mc_hound':
      return bake(kind, GRIDS.mc_hound, { O: '#1c0806', R: '#dc2626', Y: '#facc15' });
    case 'mc_flamewaker':
      return bake(kind, GRIDS.mc_flamewaker, { O: '#1c0905', R: '#ea580c', Y: '#facc15' });
    case 'mc_giant':
      return bake(kind, GRIDS.mc_giant, { O: '#140907', K: '#3f3f46', F: '#f97316', Y: '#fef08a' });
    // Floor IX
    case 'nx_fiend':
      return bake(kind, GRIDS.nx_fiend, { O: '#0a0c18', P: '#4338ca', C: '#22d3ee' });
    case 'nx_wyrm':
      return bake(kind, GRIDS.nx_wyrm, { O: '#08131f', S: '#e2e8f0', C: '#22d3ee' });
    case 'nx_lich':
      return bake(kind, GRIDS.nx_lich, { O: '#08121f', C: '#22d3ee', S: '#e2e8f0', P: '#1d4ed8' });
    // Summoned / Special
    case 'skeleton':
      return bake(kind, GRIDS.skeleton, { O: '#14151c', S: '#d8d4c8', E: '#5ff5ff', B: '#8e99ad' });
    case 'imp':
      return bake(kind, GRIDS.imp, { O: '#1a0c12', R: '#c93c3c', Y: '#ffe047', G: '#63ff5c' });
    case 'voodoo_totem':
      return bake(kind, GRIDS.voodoo_totem, { O: '#121810', G: '#22c55e', W: '#dcfce7', B: '#78350f', Y: '#facc15' });
    case 'sand_mound':
      return bake(kind, GRIDS.sand_mound, { O: '#261b0c', T: '#b45309', Y: '#fbbf24' });
    case 'treasure_goblin':
      return bake(kind, GRIDS.treasure_goblin, { O: '#141208', G: '#65a30d', Y: '#facc15', W: '#fef9c3', B: '#78350f' });
    // Alt-Path Floor III: Gnomeregan
    case 'gn_leper':
      return bake(kind, GRIDS.dm_goblin, { O: '#0e1a0c', G: '#a3e635', W: '#fef9c3', E: '#14532d', B: '#475569', R: '#84cc16', Y: '#22d3ee' });
    case 'gn_mech':
      return bake(kind, GRIDS.dm_shredder, { O: '#121820', B: '#64748b', D: '#334155', Y: '#a3e635', W: '#e0f2fe', S: '#cbd5e1' });
    case 'gn_sentry':
      return bake(kind, GRIDS.gn_sentry, { O: '#0c1620', S: '#94a3b8', C: '#22d3ee', W: '#ffffff', B: '#b45309', Y: '#facc15' });
    // Alt-Path Floor V: Maraudon
    case 'mar_dryad':
      return bake(kind, GRIDS.zf_witchdoc, { O: '#16091e', G: '#c084fc', Y: '#f472b6', B: '#4ade80', W: '#f5d0fe', T: '#581c87' });
    case 'mar_rock':
      return bake(kind, GRIDS.mc_giant, { O: '#17131a', K: '#78716c', F: '#c084fc', Y: '#f5d0fe' });
    case 'mar_lasher':
      return bake(kind, GRIDS.mar_lasher, { O: '#0a1a0e', G: '#22c55e', P: '#e879f9', Y: '#facc15' });
    // Alt-Path Floor VII: Blackrock Depths
    case 'brd_pyro':
      return bake(kind, GRIDS.mc_flamewaker, { O: '#180a08', R: '#991b1b', Y: '#facc15' });
    case 'brd_golem':
      return bake(kind, GRIDS.sc_golem, { O: '#120d0c', S: '#475569', G: '#f97316' });
    case 'brd_hound':
      return bake(kind, GRIDS.mc_hound, { O: '#1a0a06', R: '#b45309', Y: '#fef08a' });
    // Bosses (9 Main + 3 Alt-Path)
    case 'boss_thermaplugg':
      return bake(kind, GRIDS.dm_shredder, { O: '#0d1712', B: '#94a3b8', D: '#b45309', Y: '#a3e635', W: '#22d3ee', S: '#e2e8f0' });
    case 'boss_theradras':
      return bake(kind, GRIDS.mc_giant, { O: '#160a1c', K: '#a8a29e', F: '#e879f9', Y: '#4ade80' });
    case 'boss_thaurissan':
      return bake(kind, GRIDS.boss_humanoid, { O: '#170a08', S: '#475569', G: '#facc15', P: '#991b1b', A: '#1e293b' });
    case 'boss_arugal':
      return bake(kind, GRIDS.boss_humanoid, { O: '#0f0c14', S: '#e2dccb', G: '#4cf5e4', P: '#5b6478', A: '#2d3345' });
    case 'boss_vancleef':
      return bake(kind, GRIDS.boss_humanoid, { O: '#140c0c', S: '#dc2626', G: '#fbbf24', P: '#78350f', A: '#292524' });
    case 'boss_whitemane':
      return bake(kind, GRIDS.boss_humanoid, { O: '#1a0b0e', S: '#fef2f2', G: '#facc15', P: '#dc2626', A: '#991b1b' });
    case 'boss_ukorz':
      return bake(kind, GRIDS.boss_humanoid, { O: '#14120c', S: '#38bdf8', G: '#fbbf24', P: '#b45309', A: '#78350f' });
    case 'boss_eranikus':
      return bake(kind, GRIDS.st_whelp, { O: '#061a14', G: '#047857', E: '#10b981', Y: '#fef08a' });
    case 'boss_gandling':
      return bake(kind, GRIDS.boss_humanoid, { O: '#100818', S: '#c084fc', G: '#4ade80', P: '#581c87', A: '#1e1b4b' });
    case 'boss_rivendare':
      return bake(kind, GRIDS.boss_humanoid, { O: '#090d16', S: '#bae6fd', G: '#38bdf8', P: '#334155', A: '#0f172a' });
    case 'boss_ragnaros':
      return bake(kind, GRIDS.boss_ragnaros, { O: '#1a0704', F: '#ff5a1f', Y: '#fef08a', K: '#292524' });
    case 'boss_kelthuzad':
      return bake(kind, GRIDS.boss_kelthuzad, { O: '#08121f', C: '#22d3ee', W: '#e0f2fe', S: '#e2e8f0', P: '#3b82f6', A: '#1e293b' });
    case 'boss_onyxia':
      return bake(kind, GRIDS.nx_wyrm, { O: '#14080a', S: '#332e3d', C: '#f97316' });
    case 'boss_cthun':
      return bake(kind, GRIDS.boss_cthun, { O: '#120518', P: '#7e22ce', Y: '#facc15', R: '#dc2626', G: '#4ade80', W: '#ffffff' });
    // Silver-Dragon Classic Rare Spawns
    case 'rare_hogger':
      return bake(kind, GRIDS.sfk_worgen, { O: '#1a1208', F: '#b45309', D: '#78350f', E: '#1c1917', Y: '#fef08a', W: '#e2e8f0' });
    case 'rare_stitches':
      return bake(kind, GRIDS.str_abom, { O: '#0e1711', G: '#4ade80', R: '#dc2626', Y: '#fef08a' });
    case 'rare_gamon':
      return bake(kind, GRIDS.boss_humanoid, { O: '#1a0c0a', S: '#92400e', G: '#ef4444', P: '#78350f', A: '#451a03' });
    case 'rare_morladim':
      return bake(kind, GRIDS.str_dk, { O: '#090d16', B: '#334155', P: '#94a3b8', C: '#e0f2fe' });
    case 'rare_timelost':
      return bake(kind, GRIDS.st_whelp, { O: '#1c1406', G: '#ca8a04', E: '#facc15', Y: '#fef9c3' });
    case 'rare_leeroy':
      return bake(kind, GRIDS.sm_crusader, { O: '#1a1206', Y: '#facc15', S: '#f8fafc', R: '#38bdf8', W: '#fef08a' });
  }
}
