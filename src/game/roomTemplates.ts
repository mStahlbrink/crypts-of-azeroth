/**
 * Hand-crafted Binding-of-Isaac-style tactical room templates!
 * Floor walkable bounds: x in [108..852] (width 744), y in [98..442] (height 344).
 * Doorways sit centered at N(480, 98), S(480, 442), W(108, 270), E(852, 270).
 * Every template keeps clear lanes to all 4 doors so layouts are 100% navigable.
 */

export interface SolidBlock {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'pillar' | 'wall';
}

export interface ChasmPit {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SpikeTrap {
  x: number;
  y: number;
  w: number;
  h: number;
  phaseOffset: number; // staggered trap timing
}

export interface HazardPool {
  x: number;
  y: number;
  rx: number;
  ry: number;
  damagesPlayer?: boolean; // lava/acid hurts; mire/sand slows!
}

export interface DestructibleProp {
  id: number;
  x: number;
  y: number;
  radius: number;
  hp: number;
  kind:
    | 'crate'
    | 'keg'
    | 'frost_crystal'
    | 'fel_brazier'
    | 'tinted_rock'
    | 'scarlet_urn'
    | 'plague_crate'
    | 'magma_vent';
  hitFlash: number;
}

export interface RoomTemplate {
  id: string;
  label: string;
  minFloor: number;
  solids: SolidBlock[];
  pits: ChasmPit[];
  spikes: SpikeTrap[];
  pools: HazardPool[];
  props: { x: number; y: number; kind: 'crate' | 'keg' }[];
  spawns: [number, number][];
}

export const ROOM_TEMPLATES: RoomTemplate[] = [
  {
    id: 'keg_crossroads',
    label: 'Powder Crossroads',
    minFloor: 1,
    solids: [
      { x: 260, y: 162, w: 46, h: 46, kind: 'pillar' },
      { x: 654, y: 162, w: 46, h: 46, kind: 'pillar' },
      { x: 260, y: 332, w: 46, h: 46, kind: 'pillar' },
      { x: 654, y: 332, w: 46, h: 46, kind: 'pillar' },
    ],
    pits: [],
    spikes: [],
    pools: [],
    props: [
      { x: 480, y: 270, kind: 'keg' },
      { x: 355, y: 190, kind: 'crate' },
      { x: 605, y: 350, kind: 'crate' },
    ],
    spawns: [
      [210, 145],
      [750, 145],
      [210, 395],
      [750, 395],
      [480, 175],
      [480, 365],
    ],
  },
  {
    id: 'twin_chasms_bridge',
    label: 'Chasm Crossing',
    minFloor: 1,
    solids: [
      { x: 458, y: 248, w: 44, h: 44, kind: 'pillar' },
    ],
    pits: [
      { x: 225, y: 132, w: 155, h: 86 },
      { x: 580, y: 132, w: 155, h: 86 },
      { x: 225, y: 322, w: 155, h: 86 },
      { x: 580, y: 322, w: 155, h: 86 },
    ],
    spikes: [],
    pools: [],
    props: [
      { x: 396, y: 270, kind: 'keg' },
      { x: 564, y: 270, kind: 'keg' },
    ],
    spawns: [
      [165, 165],
      [795, 165],
      [165, 375],
      [795, 375],
      [480, 155],
      [480, 385],
    ],
  },
  {
    id: 'sniper_trenches',
    label: 'Fortified Trenches',
    minFloor: 1,
    solids: [
      { x: 295, y: 168, w: 36, h: 112, kind: 'wall' },
      { x: 629, y: 260, w: 36, h: 112, kind: 'wall' },
    ],
    pits: [],
    spikes: [
      { x: 454, y: 185, w: 52, h: 48, phaseOffset: 0 },
      { x: 454, y: 307, w: 52, h: 48, phaseOffset: 1.6 },
    ],
    pools: [],
    props: [
      { x: 230, y: 225, kind: 'crate' },
      { x: 730, y: 315, kind: 'crate' },
      { x: 480, y: 270, kind: 'keg' },
    ],
    spawns: [
      [215, 145],
      [745, 145],
      [215, 395],
      [745, 395],
      [385, 355],
      [575, 185],
    ],
  },
  {
    id: 'flooded_sanctum',
    label: 'Mire Basin',
    minFloor: 1,
    solids: [
      { x: 340, y: 248, w: 42, h: 42, kind: 'pillar' },
      { x: 578, y: 248, w: 42, h: 42, kind: 'pillar' },
    ],
    pits: [],
    spikes: [],
    pools: [
      { x: 480, y: 270, rx: 105, ry: 68 },
      { x: 235, y: 170, rx: 56, ry: 40 },
      { x: 725, y: 370, rx: 56, ry: 40 },
    ],
    props: [
      { x: 235, y: 370, kind: 'crate' },
      { x: 725, y: 170, kind: 'crate' },
      { x: 480, y: 165, kind: 'keg' },
    ],
    spawns: [
      [210, 140],
      [750, 140],
      [210, 395],
      [750, 395],
      [480, 270],
      [650, 200],
    ],
  },
  {
    id: 'spike_gauntlet',
    label: 'Trapped Hallway',
    minFloor: 2,
    solids: [
      { x: 250, y: 245, w: 110, h: 42, kind: 'wall' },
      { x: 600, y: 245, w: 110, h: 42, kind: 'wall' },
    ],
    pits: [],
    spikes: [
      { x: 392, y: 150, w: 50, h: 50, phaseOffset: 0 },
      { x: 518, y: 150, w: 50, h: 50, phaseOffset: 1.5 },
      { x: 392, y: 340, w: 50, h: 50, phaseOffset: 1.5 },
      { x: 518, y: 340, w: 50, h: 50, phaseOffset: 0 },
    ],
    pools: [],
    props: [
      { x: 480, y: 266, kind: 'keg' },
      { x: 215, y: 160, kind: 'crate' },
      { x: 745, y: 380, kind: 'crate' },
    ],
    spawns: [
      [220, 145],
      [740, 145],
      [220, 395],
      [740, 395],
      [480, 165],
      [480, 375],
    ],
  },
  {
    id: 'center_pit_ring',
    label: 'Abyssal Ring',
    minFloor: 2,
    solids: [
      { x: 205, y: 150, w: 42, h: 42, kind: 'pillar' },
      { x: 713, y: 348, w: 42, h: 42, kind: 'pillar' },
    ],
    pits: [
      { x: 375, y: 196, w: 210, h: 148 },
    ],
    spikes: [
      { x: 255, y: 246, w: 48, h: 48, phaseOffset: 0.4 },
      { x: 657, y: 246, w: 48, h: 48, phaseOffset: 2.0 },
    ],
    pools: [],
    props: [
      { x: 325, y: 155, kind: 'keg' },
      { x: 635, y: 385, kind: 'keg' },
    ],
    spawns: [
      [210, 385],
      [750, 155],
      [480, 145],
      [480, 395],
      [220, 210],
      [740, 330],
    ],
  },
  {
    id: 'cathedral_colonnade',
    label: 'Colonnade Nave',
    minFloor: 2,
    solids: [
      { x: 250, y: 155, w: 42, h: 42, kind: 'pillar' },
      { x: 365, y: 155, w: 42, h: 42, kind: 'pillar' },
      { x: 553, y: 155, w: 42, h: 42, kind: 'pillar' },
      { x: 668, y: 155, w: 42, h: 42, kind: 'pillar' },
      { x: 250, y: 343, w: 42, h: 42, kind: 'pillar' },
      { x: 365, y: 343, w: 42, h: 42, kind: 'pillar' },
      { x: 553, y: 343, w: 42, h: 42, kind: 'pillar' },
      { x: 668, y: 343, w: 42, h: 42, kind: 'pillar' },
    ],
    pits: [],
    spikes: [],
    pools: [
      { x: 480, y: 270, rx: 88, ry: 48 },
    ],
    props: [
      { x: 315, y: 270, kind: 'keg' },
      { x: 645, y: 270, kind: 'keg' },
    ],
    spawns: [
      [185, 150],
      [775, 150],
      [185, 390],
      [775, 390],
      [480, 165],
      [480, 375],
    ],
  },
  {
    id: 'zigzag_labyrinth',
    label: 'Zigzag Bastion',
    minFloor: 3,
    solids: [
      { x: 280, y: 138, w: 40, h: 130, kind: 'wall' },
      { x: 640, y: 272, w: 40, h: 130, kind: 'wall' },
      { x: 460, y: 205, w: 40, h: 130, kind: 'wall' },
    ],
    pits: [],
    spikes: [
      { x: 365, y: 320, w: 48, h: 48, phaseOffset: 0 },
      { x: 547, y: 172, w: 48, h: 48, phaseOffset: 1.5 },
    ],
    pools: [],
    props: [
      { x: 375, y: 185, kind: 'keg' },
      { x: 585, y: 355, kind: 'keg' },
    ],
    spawns: [
      [195, 165],
      [765, 165],
      [195, 375],
      [765, 375],
      [390, 270],
      [570, 270],
    ],
  },
  {
    id: 'venom_moat',
    label: 'Cursed Moat',
    minFloor: 4,
    solids: [
      { x: 458, y: 248, w: 44, h: 44, kind: 'pillar' },
    ],
    pits: [
      { x: 255, y: 165, w: 120, h: 72 },
      { x: 585, y: 303, w: 120, h: 72 },
    ],
    spikes: [
      { x: 585, y: 175, w: 50, h: 50, phaseOffset: 0.7 },
      { x: 325, y: 315, w: 50, h: 50, phaseOffset: 2.2 },
    ],
    pools: [
      { x: 325, y: 335, rx: 75, ry: 48, damagesPlayer: true },
      { x: 635, y: 205, rx: 75, ry: 48, damagesPlayer: true },
    ],
    props: [
      { x: 210, y: 355, kind: 'crate' },
      { x: 750, y: 185, kind: 'crate' },
      { x: 480, y: 165, kind: 'keg' },
    ],
    spawns: [
      [195, 150],
      [765, 150],
      [195, 390],
      [765, 390],
      [480, 150],
      [480, 390],
    ],
  },
  {
    id: 'infernal_crucible',
    label: 'Crucible Pit',
    minFloor: 5,
    solids: [
      { x: 260, y: 175, w: 44, h: 44, kind: 'pillar' },
      { x: 656, y: 175, w: 44, h: 44, kind: 'pillar' },
      { x: 260, y: 321, w: 44, h: 44, kind: 'pillar' },
      { x: 656, y: 321, w: 44, h: 44, kind: 'pillar' },
    ],
    pits: [
      { x: 425, y: 222, w: 110, h: 96 },
    ],
    spikes: [
      { x: 345, y: 245, w: 46, h: 50, phaseOffset: 0 },
      { x: 569, y: 245, w: 46, h: 50, phaseOffset: 1.5 },
      { x: 457, y: 148, w: 46, h: 46, phaseOffset: 0.75 },
      { x: 457, y: 346, w: 46, h: 46, phaseOffset: 2.25 },
    ],
    pools: [
      { x: 205, y: 270, rx: 52, ry: 55, damagesPlayer: true },
      { x: 755, y: 270, rx: 52, ry: 55, damagesPlayer: true },
    ],
    props: [
      { x: 350, y: 165, kind: 'keg' },
      { x: 610, y: 375, kind: 'keg' },
    ],
    spawns: [
      [195, 145],
      [765, 145],
      [195, 395],
      [765, 395],
      [350, 375],
      [610, 165],
    ],
  },
];

export function pickRoomTemplate(floorNumber: number, usedTemplateIds: Set<string>): RoomTemplate {
  const eligible = ROOM_TEMPLATES.filter((t) => t.minFloor <= floorNumber);
  const fresh = eligible.filter((t) => !usedTemplateIds.has(t.id));
  const pool = fresh.length > 0 ? fresh : eligible;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  usedTemplateIds.add(picked.id);
  return picked;
}
