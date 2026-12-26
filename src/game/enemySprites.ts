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

  // === 14 BESPOKE 24x24 BOSS PIXEL-ART SILHOUETTES (ZERO REUSED SPRITES!) ===

  // Floor I: Archmage Arugal — Hooded silver-bearded archmage with wolf mantle, glowing runes & staff
  boss_arugal: [
    '.........OOOOOO.........',
    '.......OOBBBBBBOO.......',
    '......OBBBPPPPBBBO......',
    '.....OBBPPOOOOPPBO......',
    '.....OBPOCCOOCCOPBO.....',
    '.....OBPOOOOOOOOPBO.....',
    '..OO..OBOOWWWWWOOBO..OO.',
    '.OCCO..OOWWWWWWWOO..OCCO',
    '..OO.OOOGGWWWWGGGOOO.OO.',
    '....OGGGGWWWWWWGGGGGO...',
    '...OGGGOOBBBBBBOOGGGO.OY',
    '...OGG.OBBCCCCBBO.GGOOYO',
    '....OO.OBBCCCCBBO..OOYOO',
    '.......OBBBCCBBBO....YO.',
    '......OBBBBBBBBBBO...YO.',
    '......OBBPPBBPPBBO...YO.',
    '......OBBPPBBPPBBO...YO.',
    '.....OBBBBBBBBBBBBO..YO.',
    '.....OBB.BBBBBB.BBO..YO.',
    '.....OO..OBBBBO..OO..OO.',
    '.........OB..BO.........',
    '........OOB..BOO........',
    '........OO....OO........',
    '........................',
  ],

  // Floor II: Edwin VanCleef — Red Defias bandana mask, pirate pauldrons & twin crossed cutlasses
  boss_vancleef: [
    '........................',
    '......OOOOOOOOOOOO......',
    '.....ODDDDDDDDDDDDO.....',
    '....ODDDYYYYYYYYDDDO....',
    '....OORRRRRRRRRRRROO....',
    '.....ORRRFFFFFFRRRO.....',
    '.....ORFEFFFFFFEFRO.....',
    '.....ORRRRRRRRRRRRO.....',
    '....OOORRRWWWWWRRROO....',
    '..OOS.OODDDDDDDDOO.SOO..',
    '.OSSSOODDRRRRRRDDOOSSSO.',
    'OSSSO.ODDRYYYYRDDO.OSSSO',
    'OSSO..OODDDDDDDDOO..OSSO',
    '.OO..O.ODDDDDDDDO.O..OO.',
    '....OS.ODDDYYDDDO.SO....',
    '...OSS..ODDDDDDO..SSO...',
    '..OSS...ODDOODDO...SSO..',
    '..OO....ODDOODDO....OO..',
    '........ODDOODDO........',
    '.......OBBBOOBBBO.......',
    '.......OBBO..OBBO.......',
    '.......OOO....OOO.......',
    '........................',
    '........................',
  ],

  // Floor III: High Inquisitor Whitemane — Iconic crimson Scarlet Chapeau hat, white hair & golden cathedral staff
  boss_whitemane: [
    '..........OOOO..........',
    '.........ORRRRO.........',
    '........ORRRRRRO........',
    '.......ORRRYYRRRO.......',
    '......ORRRYYYYRRRO......',
    '.....ORRRRRYYRRRRRO.....',
    '...OOORRRRRRRRRRRROOO...',
    '..OYYYYYYYYYYYYYYYYYYO..',
    '....OOWWFFFFFFWWOO......',
    '....OWWFFEFFFEFFWWO..OYO',
    '....OWWWFFFFFFWWWWO.OYYO',
    '....OWW.OORRRROO.WW.OYO.',
    '...OOW.ORRRYYRRRO.W..YO.',
    '...OO.ORRRYYYYRRRO...YO.',
    '.....ORRRWWYYWWRRRO..YO.',
    '.....ORRRWWWWWWWRRO..YO.',
    '.....OR.ORRRRRRO.RO..YO.',
    '....ORR.ORRRRRRO.RRO.YO.',
    '....OO..ORRRRRRO..OO.YO.',
    '.......ORRRYYRRRO....YO.',
    '......ORRRYYYYRRRO...OO.',
    '......OORR....RROO......',
    '.......OO......OO.......',
    '........................',
  ],

  // Floor IV: Chief Ukorz Sandscalp — Tall red mohawk troll warlord, bone shoulder tusks & twin golden Sul'thraze scimitars
  boss_ukorz: [
    '..........OOOO..........',
    '.........ORRRRO.........',
    '........ORRRRRRO........',
    '........ORRRRRRO........',
    '.......OOBBBBBBOO.......',
    '......OBBBYBBYBBBO......',
    '......OBBWWBBWWBBO......',
    '.....OOBBBBBBBBBBOO.....',
    '.OWWO.OOTTTTTTTTOO.OWWO.',
    'OWWWWOOTTTYYYYTTTOOWWWWO',
    'OYYWW.OTTTYYYYTTTO.WWYYO',
    'OYYO..OTTTTTTTTTTO..OYYO',
    'OYYO..OOBBBBBBBBOO..OYYO',
    '.OYY...OBBTTTTBBO...YYO.',
    '..OYY..OBBTTTTBBO..YYO..',
    '...OO..OBBB..BBBO..OO...',
    '.......OBBO..OBBO.......',
    '......OBBBO..OBBBO......',
    '......OTTO....OTTO......',
    '.....OBBBO....OBBBO.....',
    '.....OOOO......OOOO.....',
    '........................',
    '........................',
    '........................',
  ],

  // Floor V: Shade of Eranikus — Massive spread-winged emerald dragon with horned snout & glowing breath maw
  boss_eranikus: [
    '.OO..................OO.',
    'OGGO......OOOO......OGGO',
    'OGGGO....OEEEEO....OGGGO',
    'OGGGGO..OEYEEYEO..OGGGGO',
    '.OGGGGOOOEEEEEEOOOGGGGO.',
    '.OGGGEEOOEEEEEEOOEEGGGO.',
    '..OGGEEEEOYYYYOEEEEGGO..',
    '..OGGEEEEEYYYYEEEEEGGO..',
    '...OGGEEEEEEEEEEEEGGO...',
    '...OOOGEEEEEEEEEEGOOO...',
    '.....OOEEEEEEEEEEOO.....',
    '......OEEYYYYYYEEO......',
    '.....OEEYYYYYYYYEEO.....',
    '.....OEEYYYYYYYYEEO.....',
    '......OOEEEEEEEEOO......',
    '.......OEEOOOOEEO.......',
    '......OEEO....OEEO......',
    '......OOO.OEEO.OOO......',
    '..........OEEO..........',
    '.........OEEEO..........',
    '........OEEOO...........',
    '........OOO.............',
    '........................',
    '........................',
  ],

  // Floor VI: Darkmaster Gandling — Gaunt skeletal necromancer headmaster, horned purple hood & skull staff
  boss_gandling: [
    '.....OO..OOOOOO..OO.....',
    '....OPOOPPPPPPPPOOPO....',
    '....OPPPPPYYYYPPPPPO....',
    '.....OPPPDDDDDDPPPO.....',
    '.....OPPDGDDDDGDPPO.....',
    '.....OPPDDDDDDDDPPO.....',
    '......OPPDDGGDDPPO......',
    '....OOOPPPPPPPPPPOOO....',
    '...OPPPPPGGGGGGPPPPPO...',
    '..OPPP.PPGGGGGGPP.PPPO..',
    '..OPP..OPPPGGPPPO..PPO.O',
    '..OO...OPPPPPPPPO..OOOGG',
    '.......OPPPPPPPPO....OGG',
    '......OPPPPGGPPPPO....OO',
    '......OPPPGGGGPPPO....PO',
    '......OPPPPPPPPPPO....PO',
    '.....OPPPPDDDDPPPPO...PO',
    '.....OPPPDDDDDDPPPO...PO',
    '.....OPPP.PPPP.PPPO...PO',
    '......OO..OPPO..OO....OO',
    '..........OPPO..........',
    '.........OO..OO.........',
    '........................',
    '........................',
  ],

  // Floor VII: Baron Rivendare — Mounted Death Knight on Skeletal Deathcharger Steed with glowing Runeblade!
  boss_rivendare: [
    '.......OO.OOOO.OO.......',
    '.......OBBBBBBBBO.......',
    '........OBCCBBCO.....OC.',
    '........OBBBBBBO....OCC.',
    '......OOOPPPPPPOOO.OCC..',
    '.....OPPPBBBBBBPPPOCC...',
    '.....OPPBBCCCCBBPPCO....',
    '......OOOBBBBBBOOO......',
    '...OOOOOOOBBBBOOOOO.....',
    '..OSSSSSSOBBBBOSSSSOO...',
    '.OSSCCSSSOOOOOOSSSSSSO..',
    '.OSSSSSSBBBBBBBBSSSSSSO.',
    '..OOSSBBBBCCCCBBBBSSSOO.',
    '....OBBBBBCCCCBBBBBBBO..',
    '....OBBBBBBBBBBBBBBBBO..',
    '....OBBSSOOBBBOOSSBBBO..',
    '....OSSO...OO...OSSOO...',
    '...OSSO..........OSSO...',
    '...OSSO..........OSSO...',
    '..OCCO............OCCO..',
    '..OOO..............OOO..',
    '........................',
    '........................',
    '........................',
  ],

  // Floor VIII: Ragnaros the Firelord — Horned magma titan rising from lava vortex wielding Sulfuras!
  boss_ragnaros: [
    '.OO...OO..OOOO..OO...OO.',
    'OYYO.OFOOFFFFFFOOFO.OYYO',
    '.OYYOFOFFFFFFFFFFOFOYYO.',
    '..OOOFFFYFFFFFFYFFFOOO..',
    '.....OFFFFFFFFFFFFO.....',
    '...OOOKKKKKKKKKKKKOOO...',
    '..OKKKKKFFFFFFFFKKKKKO..',
    '.OKKKKFFFFYYYYFFFFKKKKO.',
    '.OKKKFFFYYYYYYYYFFFKKKO.',
    'OKKKKFFFFFFFFFFFFFFKKKOY',
    'OKKK..OKKKFFFFKKKO..KOYY',
    '.OOO..OOKKFFFFKKOO..OYYY',
    '.......OOFFFFFFOO....OYY',
    '......OFOFFFFFFOFO....OO',
    '.....OFOOFFFFFFOOFO.....',
    '....OFOOFFFFFFFFOOFO....',
    '...OFOOFFFYYYYFFFOOFO...',
    '..OFOOFFFFFFFFFFFFOOFO..',
    '.OFOOFFFYYYYYYYYFFFOOFO.',
    '.OFOFFFFFFFFFFFFFFFFOFO.',
    '..OOFFFFFFFFFFFFFFFFOO..',
    '....OOOOOOOOOOOOOOOO....',
    '........................',
    '........................',
  ],

  // Floor IX: Kel'Thuzad — Horned crown Archlich with spiked frost shoulders & floating chained ice orbs
  boss_kelthuzad: [
    '..OO..OO..OOOO..OO..OO..',
    '..OCCOCCCCCCCCCCCCOCCO..',
    '...OCCCCWWWWWWWWCCCCO...',
    '....OCCSSSSSSSSSSCCO....',
    '.....OSSCCSSSSCCSSO.....',
    '......OSSSSSSSSSSO......',
    '..OOOOOCCCCCCCCCCOOOOO..',
    '.OCCCPPPPPPPPPPPPPPCCCO.',
    'OCCPPPAAACCCCCAAAPPPCCCO',
    'OC.OPPPAAAWWWAAAPPPO.CO.',
    'O..O.OOAAACCCAAAOO.O..O.',
    '.OC...OAAAAAAAAAOO...CO.',
    'OCCO..OAAACCCAAAO...OCCO',
    '.OO...OAAAAAAAAAO....OO.',
    '......OACCAAAACAO.......',
    '......OAAAAAAAAAO.......',
    '.....OAAACCCCCAAAO......',
    '.....OAA.AAAAA.AAO......',
    '.....OO..OAAAO..OO......',
    '.........OC.CO..........',
    '........OO...OO.........',
    '........................',
    '........................',
    '........................',
  ],

  // Alt Floor III-B: Mekgineer Thermaplugg — Giant brass Spider-Mech with glass gnome dome & twin saw claws
  boss_thermaplugg: [
    '........OOOOOOOO........',
    '......OOCWWWWWWCOO......',
    '.....OCWWGGGGGGWWCO.....',
    '.....OCWGGEGGEGGWCO.....',
    '.....OCWWGGGGGGWWCO.....',
    '....OOBBBBBBBBBBBBOO....',
    '..OOBBBBBYYYYYYBBBBBOO..',
    '.OBBBBDDDDYYYYDDDDBBBBO.',
    'OSSSOOBBBDDDDDDBBBOOSSSO',
    'OSSSSOOBBBBBBBBBBOOSSSSO',
    'OSSSOOBBBYYYYYYBBBOOSSSO',
    '.OO..OOBBBBBBBBBBOO..OO.',
    '....OBBBOOOOOOOOBBBO....',
    '...OBBBO..OYYO..OBBBO...',
    '..OBBO...OBBBBO...OBBO..',
    '.OBBO...OBBOOBBO...OBBO.',
    'OBBO....OBO..OBO....OBBO',
    'OBO.....OO....OO.....OBO',
    'OO....................OO',
    '........................',
    '........................',
    '........................',
    '........................',
    '........................',
  ],

  // Alt Floor V-B: Princess Theradras — Hulking crystal-crowned Earth Mother giantess with boulder fists
  boss_theradras: [
    '......OO..OOOO..OO......',
    '.....OFFOOFFFFOOFFO.....',
    '....OOKKKKKKKKKKKKOO....',
    '...OKKKKFFKKKKFFKKKKO...',
    '...OKKKKGGKKKKGGKKKKO...',
    '...OKKKKKKKKKKKKKKKKO...',
    '..OOKKKKYYYYYYYYKKKKOO..',
    '.OKKKKKKKKFFFFKKKKKKKKO.',
    'OKKKFFKKKKKKKKKKKKFFKKKO',
    'OKKFFKKOKKKKKKKKOKKFFKKO',
    'OKKKKKKOOKKKKKKOOKKKKKKO',
    'OKKKKKKOOKKFFKKOOKKKKKKO',
    '.OOOOOO.OKKFFKKO.OOOOOO.',
    '........OKKKKKKO........',
    '.......OKKKFFKKKO.......',
    '......OKKKKKKKKKKO......',
    '......OKKKOOKKKKO.......',
    '.....OKKKO..OKKKO.......',
    '.....OKKKO..OKKKO.......',
    '....OOKKKO..OKKKOO......',
    '....OOOOO....OOOOO......',
    '........................',
    '........................',
    '........................',
  ],

  // Alt Floor VII-B: Emperor Thaurissan — Crowned Dark Iron Dwarf King with flaming beard & Ironfoe warhammer
  boss_thaurissan: [
    '......OO..OOOO..OO......',
    '.....OYYYYYYYYYYYYO.....',
    '.....OYYRRYYYYRRYYO.....',
    '.....OOKKKKKKKKKKOO.....',
    '.....OKKYYKKKKYYKKO.....',
    '.....OKKKKKKKKKKKKO.....',
    '....OOFFFFFFFFFFFFOO....',
    '...OFFFYYYYYYYYYYFFFO...',
    '..OOOKKKFFFFFFFFKKKOOO..',
    '.OKKKRRRKKFFFFKKRRRKKKO.',
    'OKKKRRRRKKKFFKKKRRRRKKKO',
    'OKK.ORRRKKKKKKKKRRRO.KKO',
    'OO..ORRRKKYYYYKKRRRO.OYY',
    '....ORRRKKKKKKKKRRROOYYY',
    '....OORRRRRRRRRRRROOOYYY',
    '......OKKKKKKKKKKO...OYY',
    '......OKKKOOKKKKO.....OO',
    '.....OKKKO..OKKKO.......',
    '.....OYYO....OYYO.......',
    '.....OOOO....OOOO.......',
    '........................',
    '........................',
    '........................',
    '........................',
  ],

  // Endgame Raid IX-B: Onyxia, Broodmother — Colossal horned obsidian Black Dragon with crimson wings & furnace chest
  boss_onyxia: [
    'OO....................OO',
    'OKKO....OO....OO....OKKO',
    'OKRKO..OSSO..OSSO..OKRKO',
    'OKRRKO.OKKKOOKKKO.OKRRKO',
    'OKRRKKOOKCKKKKCKOOKKRRKO',
    '.OKRRKKOOKKKKKKKOOKKRRKO',
    '.OKRRRKKOKKCCCCKOKKRRRKO',
    '..OKRRKKKOCFFFFCOKKKRKO.',
    '..OOKKKKKOCFFFFCOKKKKOO.',
    '...OOKKKKKCCCCCCKKKKOO..',
    '.....OOKKKKKKKKKKKOO....',
    '......OKKKCFFFFCKKO.....',
    '.....OKKKCCFFFFCCKKO....',
    '......OKKKKCCCCKKKO.....',
    '.......OKKKOOOOKKO......',
    '......OKKO..OO..OKKO....',
    '......OOO..OKKO..OOO....',
    '...........OKKO.........',
    '..........OKKKO.........',
    '.........OKKCO..........',
    '........OCCO............',
    '........OOO.............',
    '........................',
    '........................',
  ],

  // Endgame Raid IX-C: C'Thun — Colossal Old God Eye ringed with writhing purple-gold tentacles & glowing green pupil
  boss_cthun: [
    '....OO....OOOO....OO....',
    '...OPO..OYYYYYYO..OPO...',
    '..OPPPOPPPPPPPPPPOPPPO..',
    '.OPPYPPPPYYYYYYPPPPYPPO.',
    '.OPYPPYYYYYYYYYYYYPPYPO.',
    'OPPYPYYYRRRRRRRRYYPYPPPO',
    'OPYPYYRRRRRRRRRRRRYYPYPO',
    'OPYPYRRRGGGGGGGGRRRYPYPO',
    'OPYPYRRGGGWWWWGGGRRYPYPO',
    'OPYPYRRGGWWGGWWGGRRYPYPO',
    'OPYPYRRGGGWWWWGGGRRYPYPO',
    'OPYPYRRRGGGGGGGGRRRYPYPO',
    'OPYPYYRRRRRRRRRRRRYYPYPO',
    'OPPYPYYYRRRRRRRRYYPYPPPO',
    '.OPYPPYYYYYYYYYYYYPPYPO.',
    '.OPPYPPPPYYYYYYPPPPYPPO.',
    '..OPPPOPPPPPPPPPPOPPPO..',
    '...OPO..OYYYYYYO..OPO...',
    '..OPO..OPO.OO.OPO..OPO..',
    '.OPO..OPO..OO..OPO..OPO.',
    '.OO...OO........OO...OO.',
    '........................',
    '........................',
    '........................',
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
    // 14 Bespoke 24x24 Boss Pixel-Art Sprites!
    case 'boss_arugal':
      return bake(kind, GRIDS.boss_arugal, { O: '#0d0c14', B: '#312e81', P: '#4f46e5', C: '#5eead4', W: '#e2e8f0', G: '#64748b', Y: '#facc15' });
    case 'boss_vancleef':
      return bake(kind, GRIDS.boss_vancleef, { O: '#120b0b', D: '#292524', R: '#dc2626', F: '#e2b48d', E: '#1c1917', W: '#f8fafc', Y: '#fbbf24', S: '#cbd5e1', B: '#44403c' });
    case 'boss_whitemane':
      return bake(kind, GRIDS.boss_whitemane, { O: '#1a080c', R: '#dc2626', Y: '#facc15', W: '#f8fafc', F: '#f3d0b5', E: '#fde047' });
    case 'boss_ukorz':
      return bake(kind, GRIDS.boss_ukorz, { O: '#12120c', R: '#dc2626', B: '#38bdf8', Y: '#facc15', W: '#f8fafc', T: '#b45309' });
    case 'boss_eranikus':
      return bake(kind, GRIDS.boss_eranikus, { O: '#051a12', G: '#047857', E: '#10b981', Y: '#fef08a' });
    case 'boss_gandling':
      return bake(kind, GRIDS.boss_gandling, { O: '#0f0618', P: '#6b21a8', D: '#1e102e', Y: '#facc15', G: '#4ade80' });
    case 'boss_rivendare':
      return bake(kind, GRIDS.boss_rivendare, { O: '#090d16', B: '#1e293b', P: '#475569', C: '#38bdf8', S: '#cbd5e1' });
    case 'boss_ragnaros':
      return bake(kind, GRIDS.boss_ragnaros, { O: '#1a0704', F: '#ff5a1f', Y: '#fef08a', K: '#292524' });
    case 'boss_kelthuzad':
      return bake(kind, GRIDS.boss_kelthuzad, { O: '#08121f', C: '#22d3ee', W: '#e0f2fe', S: '#e2e8f0', P: '#2563eb', A: '#1e293b' });
    case 'boss_thermaplugg':
      return bake(kind, GRIDS.boss_thermaplugg, { O: '#0d1614', C: '#38bdf8', W: '#e0f2fe', G: '#84cc16', E: '#14532d', B: '#94a3b8', D: '#b45309', Y: '#facc15', S: '#e2e8f0' });
    case 'boss_theradras':
      return bake(kind, GRIDS.boss_theradras, { O: '#160a1c', K: '#78716c', F: '#e879f9', G: '#4ade80', Y: '#f5d0fe' });
    case 'boss_thaurissan':
      return bake(kind, GRIDS.boss_thaurissan, { O: '#170a08', K: '#334155', Y: '#facc15', F: '#f97316', R: '#991b1b' });
    case 'boss_onyxia':
      return bake(kind, GRIDS.boss_onyxia, { O: '#12080a', K: '#262130', R: '#991b1b', S: '#cbd5e1', C: '#f97316', F: '#fef08a' });
    case 'boss_cthun':
      return bake(kind, GRIDS.boss_cthun, { O: '#120518', P: '#7e22ce', Y: '#facc15', R: '#dc2626', G: '#4ade80', W: '#ffffff' });
    // Silver-Dragon Classic Rare Spawns
    case 'rare_hogger':
      return bake(kind, GRIDS.sfk_worgen, { O: '#1a1208', F: '#b45309', D: '#78350f', E: '#1c1917', Y: '#fef08a', W: '#e2e8f0' });
    case 'rare_stitches':
      return bake(kind, GRIDS.str_abom, { O: '#0e1711', G: '#4ade80', R: '#dc2626', Y: '#fef08a' });
    case 'rare_gamon':
      return bake(kind, GRIDS.boss_ukorz, { O: '#1a0c0a', R: '#ef4444', B: '#92400e', Y: '#facc15', W: '#f8fafc', T: '#451a03' });
    case 'rare_morladim':
      return bake(kind, GRIDS.str_dk, { O: '#090d16', B: '#334155', P: '#94a3b8', C: '#e0f2fe' });
    case 'rare_timelost':
      return bake(kind, GRIDS.st_whelp, { O: '#1c1406', G: '#ca8a04', E: '#facc15', Y: '#fef9c3' });
    case 'rare_leeroy':
      return bake(kind, GRIDS.sm_crusader, { O: '#1a1206', Y: '#facc15', S: '#f8fafc', R: '#38bdf8', W: '#fef08a' });
  }
}
