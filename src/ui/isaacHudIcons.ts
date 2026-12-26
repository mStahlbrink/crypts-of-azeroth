/**
 * Authentic Binding of Isaac: Repentance Pixel-Art HUD SVG Kit.
 * All icons are crafted on crisp integer pixel grids with black 1px outlines
 * so Hearts, Pickups, Found HUD stats, Minimap room badges, and the Boss Bar Skull
 * render identically to Binding of Isaac's pixel HUD.
 */

export type IsaacHeartKind =
  | 'red_full'
  | 'red_half'
  | 'red_empty'
  | 'soul_full'
  | 'soul_half'
  | 'black_full'
  | 'black_half';

export type IsaacStatIconId =
  | 'speed'
  | 'tears'
  | 'damage'
  | 'range'
  | 'shot_speed'
  | 'luck'
  | 'devil'
  | 'angel';

export type IsaacPickupIconId = 'coin' | 'bomb' | 'key' | 'hard_mode' | 'boss_rush' | 'curse';

export type IsaacRoomBadgeId =
  | 'boss'
  | 'treasure'
  | 'shop'
  | 'secret'
  | 'super_secret'
  | 'cursed'
  | 'sacrifice'
  | 'challenge'
  | 'boss_challenge'
  | 'arcade'
  | 'library'
  | 'vault'
  | 'bedroom'
  | 'dice'
  | 'miniboss'
  | 'observatory'
  | 'event';

export function isaacHeartSvg(kind: IsaacHeartKind, mantle = false): string {
  // 15x13 classic Isaac chunky pixel heart silhouette
  const outline = `
    <path d="M2 1h4v1h1v1h1V2h1V1h4v1h1v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1H7v-1H6v-1H5V9H4V8H3V7H2V3h1V2h-1z" fill="#090a0f"/>
    <rect x="2" y="1" width="4" height="1" fill="#090a0f"/>
    <rect x="9" y="1" width="4" height="1" fill="#090a0f"/>
    <rect x="1" y="2" width="1" height="5" fill="#090a0f"/>
    <rect x="13" y="2" width="1" height="5" fill="#090a0f"/>
    <rect x="2" y="7" width="1" height="1" fill="#090a0f"/>
    <rect x="12" y="7" width="1" height="1" fill="#090a0f"/>
    <rect x="3" y="8" width="1" height="1" fill="#090a0f"/>
    <rect x="11" y="8" width="1" height="1" fill="#090a0f"/>
    <rect x="4" y="9" width="1" height="1" fill="#090a0f"/>
    <rect x="10" y="9" width="1" height="1" fill="#090a0f"/>
    <rect x="5" y="10" width="1" height="1" fill="#090a0f"/>
    <rect x="9" y="10" width="1" height="1" fill="#090a0f"/>
    <rect x="6" y="11" width="3" height="1" fill="#090a0f"/>
    <rect x="6" y="2" width="1" height="1" fill="#090a0f"/>
    <rect x="8" y="2" width="1" height="1" fill="#090a0f"/>
    <rect x="7" y="3" width="1" height="1" fill="#090a0f"/>
  `;

  // Full interior mask (left half = x 2..7, right half = x 8..12)
  const leftFill = (main: string, dark: string, shine: string) => `
    <rect x="2" y="2" width="4" height="5" fill="${main}"/>
    <rect x="6" y="3" width="1" height="8" fill="${main}"/>
    <rect x="7" y="4" width="1" height="7" fill="${main}"/>
    <rect x="3" y="7" width="3" height="1" fill="${main}"/>
    <rect x="4" y="8" width="2" height="1" fill="${dark}"/>
    <rect x="5" y="9" width="2" height="1" fill="${dark}"/>
    <rect x="6" y="10" width="2" height="1" fill="${dark}"/>
    <rect x="2" y="6" width="1" height="1" fill="${dark}"/>
    <rect x="3" y="3" width="2" height="1" fill="${shine}"/>
    <rect x="3" y="4" width="1" height="1" fill="${shine}"/>
  `;

  const rightFill = (main: string, dark: string) => `
    <rect x="9" y="2" width="4" height="5" fill="${main}"/>
    <rect x="8" y="3" width="1" height="8" fill="${main}"/>
    <rect x="9" y="7" width="3" height="1" fill="${dark}"/>
    <rect x="9" y="8" width="2" height="1" fill="${dark}"/>
    <rect x="8" y="9" width="2" height="1" fill="${dark}"/>
    <rect x="8" y="10" width="1" height="1" fill="#090a0f" opacity="0.25"/>
    <rect x="12" y="4" width="1" height="3" fill="${dark}"/>
  `;

  const emptyRight = `
    <rect x="9" y="2" width="4" height="5" fill="#231c24"/>
    <rect x="8" y="3" width="1" height="8" fill="#1b151c"/>
    <rect x="9" y="7" width="3" height="1" fill="#1b151c"/>
    <rect x="9" y="8" width="2" height="1" fill="#1b151c"/>
    <rect x="8" y="9" width="2" height="1" fill="#1b151c"/>
  `;

  const emptyLeft = `
    <rect x="2" y="2" width="4" height="5" fill="#2a222b"/>
    <rect x="6" y="3" width="1" height="8" fill="#231c24"/>
    <rect x="7" y="4" width="1" height="7" fill="#231c24"/>
    <rect x="3" y="7" width="3" height="1" fill="#231c24"/>
    <rect x="4" y="8" width="2" height="1" fill="#1b151c"/>
    <rect x="5" y="9" width="2" height="1" fill="#1b151c"/>
    <rect x="6" y="10" width="2" height="1" fill="#1b151c"/>
  `;

  let body = '';
  switch (kind) {
    case 'red_full':
      body = leftFill('#e11d2e', '#9f1239', '#ffffff') + rightFill('#e11d2e', '#9f1239');
      break;
    case 'red_half':
      body = leftFill('#e11d2e', '#9f1239', '#ffffff') + emptyRight;
      break;
    case 'red_empty':
      body = emptyLeft + emptyRight;
      break;
    case 'soul_full':
      body = leftFill('#6b97d6', '#42649b', '#e0f2fe') + rightFill('#6b97d6', '#42649b');
      break;
    case 'soul_half':
      body = leftFill('#6b97d6', '#42649b', '#e0f2fe');
      break;
    case 'black_full':
      body = leftFill('#3b2d4a', '#1d1426', '#c084fc') + rightFill('#3b2d4a', '#1d1426');
      break;
    case 'black_half':
      body = leftFill('#3b2d4a', '#1d1426', '#c084fc');
      break;
  }

  const mantleRing = mantle
    ? `<rect x="0" y="0" width="15" height="13" fill="none" stroke="#93c5fd" stroke-width="1" stroke-dasharray="2 1" opacity="0.9"/>`
    : '';

  return `<svg class="isaac-heart-svg${mantle ? ' has-mantle' : ''}" viewBox="0 0 15 13" shape-rendering="crispEdges" aria-hidden="true">${outline}${body}${mantleRing}</svg>`;
}

export function isaacPickupSvg(kind: IsaacPickupIconId): string {
  switch (kind) {
    case 'coin':
      return `<svg class="isaac-pickup-svg" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="4" y="1" width="6" height="1" fill="#090a0f"/>
        <rect x="2" y="2" width="10" height="10" fill="#090a0f"/>
        <rect x="1" y="4" width="12" height="6" fill="#090a0f"/>
        <rect x="4" y="12" width="6" height="1" fill="#090a0f"/>
        <rect x="4" y="2" width="6" height="10" fill="#eab308"/>
        <rect x="2" y="4" width="10" height="6" fill="#eab308"/>
        <rect x="3" y="3" width="8" height="8" fill="#facc15"/>
        <rect x="4" y="3" width="2" height="2" fill="#fef9c3"/>
        <rect x="6" y="4" width="2" height="6" fill="#a16207"/>
        <rect x="9" y="8" width="2" height="2" fill="#ca8a04"/>
      </svg>`;
    case 'bomb':
      return `<svg class="isaac-pickup-svg" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="9" y="1" width="2" height="2" fill="#facc15"/>
        <rect x="11" y="2" width="1" height="1" fill="#ef4444"/>
        <rect x="8" y="2" width="1" height="2" fill="#a8a29e"/>
        <rect x="5" y="3" width="4" height="2" fill="#090a0f"/>
        <rect x="3" y="5" width="8" height="7" fill="#090a0f"/>
        <rect x="2" y="6" width="10" height="5" fill="#090a0f"/>
        <rect x="4" y="12" width="6" height="1" fill="#090a0f"/>
        <rect x="4" y="5" width="6" height="7" fill="#475569"/>
        <rect x="3" y="6" width="8" height="5" fill="#475569"/>
        <rect x="4" y="6" width="2" height="2" fill="#cbd5e1"/>
        <rect x="6" y="4" width="2" height="1" fill="#64748b"/>
      </svg>`;
    case 'key':
      return `<svg class="isaac-pickup-svg" viewBox="0 0 14 14" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="4" y="1" width="6" height="6" fill="#090a0f"/>
        <rect x="5" y="2" width="4" height="4" fill="#cbd5e1"/>
        <rect x="6" y="3" width="2" height="2" fill="#090a0f"/>
        <rect x="5" y="7" width="4" height="6" fill="#090a0f"/>
        <rect x="6" y="6" width="2" height="6" fill="#e2e8f0"/>
        <rect x="8" y="8" width="3" height="2" fill="#090a0f"/>
        <rect x="8" y="9" width="2" height="1" fill="#cbd5e1"/>
        <rect x="8" y="11" width="3" height="2" fill="#090a0f"/>
        <rect x="8" y="11" width="2" height="1" fill="#cbd5e1"/>
      </svg>`;
    case 'hard_mode':
      return `<svg class="isaac-badge-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <polygon points="6,1 7.6,4.2 11,4.6 8.4,7 9.1,10.8 6,9 2.9,10.8 3.6,7 1,4.6 4.4,4.2" fill="#dc2626" stroke="#090a0f" stroke-width="1"/>
      </svg>`;
    case 'boss_rush':
      return `<svg class="isaac-badge-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="2" width="8" height="6" fill="#f97316" stroke="#090a0f" stroke-width="1"/>
        <rect x="3" y="4" width="2" height="2" fill="#090a0f"/>
        <rect x="7" y="4" width="2" height="2" fill="#090a0f"/>
        <rect x="4" y="8" width="4" height="2" fill="#fed7aa"/>
      </svg>`;
    case 'curse':
      return `<svg class="isaac-badge-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="2" width="8" height="8" fill="#7c3aed" stroke="#090a0f" stroke-width="1"/>
        <rect x="4" y="4" width="1.5" height="2" fill="#fef08a"/>
        <rect x="6.5" y="4" width="1.5" height="2" fill="#fef08a"/>
        <rect x="4" y="7.5" width="4" height="1.2" fill="#090a0f"/>
      </svg>`;
  }
}

export function isaacStatIconSvg(stat: IsaacStatIconId): string {
  switch (stat) {
    case 'speed':
      // Winged boot (Isaac Speed stat)
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1" y="3" width="3" height="2" fill="#e2e8f0"/>
        <rect x="2" y="5" width="2" height="1" fill="#cbd5e1"/>
        <rect x="4" y="2" width="4" height="7" fill="#d6d3d1"/>
        <rect x="4" y="7" width="7" height="3" fill="#e7e5e4"/>
        <rect x="4" y="9" width="7" height="1" fill="#78716c"/>
      </svg>`;
    case 'tears':
      // Classic Isaac teardrop (Tears / Fire Rate)
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="5" y="1" width="2" height="2" fill="#bae6fd"/>
        <rect x="4" y="3" width="4" height="2" fill="#7dd3fc"/>
        <rect x="3" y="5" width="6" height="4" fill="#38bdf8"/>
        <rect x="4" y="9" width="4" height="2" fill="#0284c7"/>
        <rect x="4" y="5" width="1" height="2" fill="#ffffff"/>
      </svg>`;
    case 'damage':
      // Classic Isaac crossed dagger/sword (Damage)
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="8" y="1" width="3" height="3" fill="#f8fafc"/>
        <rect x="6" y="3" width="3" height="3" fill="#e2e8f0"/>
        <rect x="4" y="5" width="3" height="3" fill="#cbd5e1"/>
        <rect x="2" y="6" width="5" height="2" fill="#f59e0b"/>
        <rect x="2" y="8" width="2" height="3" fill="#b45309"/>
      </svg>`;
    case 'range':
      // Classic Isaac bow & arrow (Range)
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="5" width="8" height="2" fill="#e2e8f0"/>
        <rect x="8" y="3" width="2" height="2" fill="#f8fafc"/>
        <rect x="10" y="5" width="1" height="2" fill="#f8fafc"/>
        <rect x="8" y="7" width="2" height="2" fill="#f8fafc"/>
        <rect x="1" y="4" width="2" height="1" fill="#94a3b8"/>
        <rect x="1" y="7" width="2" height="1" fill="#94a3b8"/>
      </svg>`;
    case 'shot_speed':
      // Fast streaked teardrop (Shot Speed)
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1" y="3" width="3" height="1" fill="#cbd5e1"/>
        <rect x="0" y="5" width="4" height="2" fill="#e2e8f0"/>
        <rect x="1" y="8" width="3" height="1" fill="#cbd5e1"/>
        <rect x="5" y="3" width="5" height="6" fill="#93c5fd"/>
        <rect x="6" y="2" width="3" height="8" fill="#60a5fa"/>
        <rect x="10" y="4" width="1" height="4" fill="#bfdbfe"/>
        <rect x="6" y="4" width="1" height="1" fill="#ffffff"/>
      </svg>`;
    case 'luck':
      // Four-leaf clover (Luck)
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="4" y="1" width="4" height="3" fill="#4ade80"/>
        <rect x="1" y="4" width="4" height="4" fill="#22c55e"/>
        <rect x="7" y="4" width="4" height="4" fill="#22c55e"/>
        <rect x="4" y="7" width="4" height="3" fill="#16a34a"/>
        <rect x="5" y="4" width="2" height="3" fill="#86efac"/>
        <rect x="5" y="10" width="2" height="2" fill="#15803d"/>
      </svg>`;
    case 'devil':
      // Old God / Devil Room horned head
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="2" height="3" fill="#f43f5e"/>
        <rect x="9" y="1" width="2" height="3" fill="#f43f5e"/>
        <rect x="3" y="3" width="6" height="7" fill="#be123c"/>
        <rect x="4" y="5" width="1" height="2" fill="#fef08a"/>
        <rect x="7" y="5" width="1" height="2" fill="#fef08a"/>
        <rect x="4" y="10" width="4" height="1" fill="#9f1239"/>
      </svg>`;
    case 'angel':
      // Cathedral / Angel Room cross + halo
      return `<svg class="found-stat-svg" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="5" y="1" width="2" height="10" fill="#fef08a"/>
        <rect x="2" y="4" width="8" height="2" fill="#fef08a"/>
        <rect x="5" y="4" width="2" height="2" fill="#ffffff"/>
      </svg>`;
  }
}

export function isaacRoomBadgeSvg(kind: IsaacRoomBadgeId): string {
  switch (kind) {
    case 'boss':
      // Red Skull inside Boss Room cell
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="1" width="6" height="5" fill="#ef4444"/>
        <rect x="3" y="6" width="4" height="2" fill="#ef4444"/>
        <rect x="3" y="3" width="1.5" height="1.5" fill="#090a0f"/>
        <rect x="5.5" y="3" width="1.5" height="1.5" fill="#090a0f"/>
        <rect x="4" y="7" width="0.8" height="1.5" fill="#090a0f"/>
        <rect x="5.4" y="7" width="0.8" height="1.5" fill="#090a0f"/>
      </svg>`;
    case 'treasure':
      // Golden Crown inside Treasure Room cell
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1" y="3" width="2" height="4" fill="#facc15"/>
        <rect x="4" y="2" width="2" height="5" fill="#fef08a"/>
        <rect x="7" y="3" width="2" height="4" fill="#facc15"/>
        <rect x="1" y="6" width="8" height="2" fill="#eab308"/>
      </svg>`;
    case 'shop':
      // Gold Coin inside Shop cell
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="3" y="2" width="4" height="6" fill="#facc15"/>
        <rect x="2" y="3" width="6" height="4" fill="#facc15"/>
        <rect x="4" y="3" width="2" height="4" fill="#a16207"/>
      </svg>`;
    case 'secret':
      // Classic bright white ? mark inside Secret Room
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="3" y="1" width="4" height="1.5" fill="#f8fafc"/>
        <rect x="6" y="2" width="1.5" height="2" fill="#f8fafc"/>
        <rect x="4.5" y="4" width="2" height="2" fill="#f8fafc"/>
        <rect x="4.5" y="7" width="1.5" height="1.5" fill="#f8fafc"/>
      </svg>`;
    case 'super_secret':
      // Dark lavender/silver ? mark inside Super Secret Room
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="3" y="1" width="4" height="1.5" fill="#c084fc"/>
        <rect x="6" y="2" width="1.5" height="2" fill="#c084fc"/>
        <rect x="4.5" y="4" width="2" height="2" fill="#a855f7"/>
        <rect x="4.5" y="7" width="1.5" height="1.5" fill="#c084fc"/>
      </svg>`;
    case 'cursed':
      // Spiked crimson skull inside Curse Room
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="2" width="6" height="6" fill="#f43f5e"/>
        <rect x="3" y="3" width="1.5" height="1.5" fill="#090a0f"/>
        <rect x="5.5" y="3" width="1.5" height="1.5" fill="#090a0f"/>
        <rect x="3.5" y="6" width="3" height="1" fill="#090a0f"/>
      </svg>`;
    case 'sacrifice':
      // Crimson Blood-Spike Cross inside Sacrifice Room
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="4" y="1" width="2" height="8" fill="#dc2626"/>
        <rect x="1" y="4" width="8" height="2" fill="#dc2626"/>
        <rect x="4" y="4" width="2" height="2" fill="#fca5a5"/>
      </svg>`;
    case 'challenge':
      // Crossed Steel Swords inside Challenge Room
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="2" width="2" height="2" fill="#e2e8f0"/>
        <rect x="4" y="4" width="2" height="2" fill="#f8fafc"/>
        <rect x="6" y="6" width="2" height="2" fill="#e2e8f0"/>
        <rect x="6" y="2" width="2" height="2" fill="#e2e8f0"/>
        <rect x="2" y="6" width="2" height="2" fill="#e2e8f0"/>
      </svg>`;
    case 'boss_challenge':
      // Blood-Red Crossed Swords inside Boss Challenge Room
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1.5" y="1.5" width="2" height="2" fill="#ef4444"/>
        <rect x="6.5" y="1.5" width="2" height="2" fill="#ef4444"/>
        <rect x="3.5" y="3.5" width="3" height="3" fill="#f8fafc"/>
        <rect x="1.5" y="6.5" width="2" height="2" fill="#ef4444"/>
        <rect x="6.5" y="6.5" width="2" height="2" fill="#ef4444"/>
      </svg>`;
    case 'arcade':
      // Slot Machine / Coin icon inside Arcade
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="2" y="1.5" width="6" height="7" fill="#f59e0b"/>
        <rect x="3" y="3" width="4" height="3" fill="#090a0f"/>
        <rect x="3.5" y="3.5" width="1" height="2" fill="#f8fafc"/>
        <rect x="5.5" y="3.5" width="1" height="2" fill="#f8fafc"/>
        <rect x="8" y="3" width="1" height="3" fill="#ef4444"/>
      </svg>`;
    case 'library':
      // Open Book inside Library
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1" y="2" width="8" height="6" fill="#92400e"/>
        <rect x="2" y="3" width="2.5" height="4" fill="#fef3c7"/>
        <rect x="5.5" y="3" width="2.5" height="4" fill="#fef3c7"/>
      </svg>`;
    case 'vault':
      // Silver Vault Chest inside Vault
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1.5" y="2.5" width="7" height="5.5" fill="#94a3b8"/>
        <rect x="1.5" y="4.5" width="7" height="1" fill="#090a0f"/>
        <rect x="4" y="4" width="2" height="2.5" fill="#facc15"/>
      </svg>`;
    case 'bedroom':
      // Cozy Bed icon inside Bedroom
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1" y="3" width="8" height="5" fill="#b45309"/>
        <rect x="2" y="3.5" width="2.5" height="2" fill="#f8fafc"/>
        <rect x="2" y="5.5" width="6" height="2" fill="#dc2626"/>
      </svg>`;
    case 'dice':
      // Die Face inside Dice Room
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1.5" y="1.5" width="7" height="7" fill="#f8fafc"/>
        <rect x="2.5" y="2.5" width="1.5" height="1.5" fill="#0284c7"/>
        <rect x="6" y="2.5" width="1.5" height="1.5" fill="#0284c7"/>
        <rect x="4.2" y="4.2" width="1.5" height="1.5" fill="#0284c7"/>
        <rect x="2.5" y="6" width="1.5" height="1.5" fill="#0284c7"/>
        <rect x="6" y="6" width="1.5" height="1.5" fill="#0284c7"/>
      </svg>`;
    case 'miniboss':
      // Pale Horned Sin Mini-Boss Skull
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="1.5" height="2" fill="#fb923c"/>
        <rect x="7.5" y="1" width="1.5" height="2" fill="#fb923c"/>
        <rect x="2" y="2.5" width="6" height="5.5" fill="#cbd5e1"/>
        <rect x="3" y="4" width="1.5" height="1.5" fill="#090a0f"/>
        <rect x="5.5" y="4" width="1.5" height="1.5" fill="#090a0f"/>
      </svg>`;
    case 'observatory':
      // Cyan Planetarium star
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="4" y="1" width="2" height="8" fill="#67e8f9"/>
        <rect x="1" y="4" width="8" height="2" fill="#67e8f9"/>
        <rect x="4" y="4" width="2" height="2" fill="#ffffff"/>
      </svg>`;
    case 'event':
      // Event diamond shrine
      return `<svg class="mm-badge-svg" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true">
        <rect x="4" y="1" width="2" height="2" fill="#7dd3fc"/>
        <rect x="2" y="3" width="6" height="4" fill="#38bdf8"/>
        <rect x="4" y="7" width="2" height="2" fill="#7dd3fc"/>
        <rect x="4" y="4" width="2" height="2" fill="#e0f2fe"/>
      </svg>`;
  }
}

export function isaacBossSkullSvg(): string {
  // Iconic Binding of Isaac crimson-and-bone Boss Health Bar left-cap Skull!
  return `<svg class="isaac-boss-skull-svg" viewBox="0 0 18 18" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="4" y="1" width="10" height="2" fill="#090a0f"/>
    <rect x="2" y="3" width="14" height="9" fill="#090a0f"/>
    <rect x="4" y="12" width="10" height="5" fill="#090a0f"/>
    <rect x="5" y="2" width="8" height="2" fill="#dc2626"/>
    <rect x="3" y="4" width="12" height="7" fill="#dc2626"/>
    <rect x="5" y="11" width="8" height="4" fill="#b91c1c"/>
    <rect x="5" y="3" width="3" height="2" fill="#f87171"/>
    <rect x="4" y="6" width="3" height="3" fill="#090a0f"/>
    <rect x="11" y="6" width="3" height="3" fill="#090a0f"/>
    <rect x="5" y="7" width="1" height="1" fill="#fef08a"/>
    <rect x="12" y="7" width="1" height="1" fill="#fef08a"/>
    <rect x="8" y="9" width="2" height="2" fill="#090a0f"/>
    <rect x="6" y="13" width="1" height="3" fill="#090a0f"/>
    <rect x="9" y="13" width="1" height="3" fill="#090a0f"/>
    <rect x="11" y="13" width="1" height="3" fill="#090a0f"/>
  </svg>`;
}
