import type { ChallengeId, FactionId, ProfessionId, RaceId, RaidCurseId, ReagentId, RenownUpgradeId, RunDifficulty } from '../types/game';

export type WowIconId =
  | 'portal'
  | 'play_arrow'
  | 'swords'
  | 'target_dummy'
  | 'tavern_mug'
  | 'anvil'
  | 'banner'
  | 'scroll'
  | 'trophy'
  | 'shield_hero'
  | 'book'
  | 'hourglass'
  | 'gear'
  | 'whetstone'
  | 'haste_bolt'
  | 'crit_eye'
  | 'beast_paw'
  | 'arcane_shield'
  | 'heart_fort'
  | 'winged_boots'
  | 'healing_cross'
  | 'ankh'
  | 'coin_purse'
  | 'merchant_scales'
  | 'epic_gem'
  | 'treasure_chest'
  | 'goblin_bomb'
  | 'fate_dice'
  | 'dragon_head'
  | 'trinket_orb'
  | 'ore_chunk'
  | 'black_lotus'
  | 'arcane_dust'
  | 'armor_plate'
  | 'lionheart_helm'
  | 'battle_axe'
  | 'alchemy_flask'
  | 'elixir_vial'
  | 'titan_flask'
  | 'fiery_blade'
  | 'spell_wand'
  | 'crusader_sun'
  | 'iron_grenade'
  | 'sapper_belt'
  | 'arc_reactor'
  | 'argent_shield'
  | 'thorium_anvil'
  | 'zandalar_mask'
  | 'cenarion_moon'
  | 'skull_hardcore'
  | 'iron_chain'
  | 'whelp_wing'
  | 'speaker'
  | 'music_note'
  | 'quake_wave'
  | 'dps_bars'
  | 'minimap_grid'
  | 'keyboard'
  | 'warning_wipe'
  | 'dash_wind'
  | 'star_skill'
  | 'dungeon_gate'
  | 'key_secret'
  | 'race_human'
  | 'race_dwarf'
  | 'race_night_elf'
  | 'race_gnome'
  | 'race_orc'
  | 'race_undead'
  | 'race_tauren'
  | 'race_troll'
  | 'diff_normal'
  | 'diff_heroic'
  | 'diff_mythic'
  | 'diff_boss_rush'
  | 'curse_eye_off'
  | 'curse_broken_heart';

const ICON_PATHS: Record<WowIconId, string> = {
  portal: `
    <path d="M5 21V9a7 7 0 0 1 14 0v12" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
    <ellipse cx="12" cy="13" rx="4.5" ry="6.5" fill="currentColor" opacity="0.85"/>
    <ellipse cx="12" cy="13" rx="2.2" ry="3.8" fill="#fff8dc"/>
    <rect x="3" y="19.5" width="18" height="2.5" rx="0.6" fill="#64748b"/>
  `,
  play_arrow: `
    <polygon points="7,4 20,12 7,20" fill="currentColor" stroke="#fff7d6" stroke-width="1.4" stroke-linejoin="round"/>
  `,
  swords: `
    <path d="M5 19l11-11 2-4-4 2L3 17l2 2z" fill="currentColor" stroke="#fff7d6" stroke-width="1"/>
    <path d="M19 19L8 8 6 4l4 2 11 11-2 2z" fill="#cbd5e1" opacity="0.9"/>
    <path d="M4 15l4 4M16 19l4-4" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>
  `,
  target_dummy: `
    <circle cx="12" cy="6.5" r="3" fill="#fde047" stroke="#78350f" stroke-width="1.3"/>
    <path d="M6 12h12M12 9.5V21M8 21h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="12" cy="13.5" r="3.4" fill="#dc2626" stroke="#fef08a" stroke-width="1.2"/>
    <circle cx="12" cy="13.5" r="1.2" fill="#fef08a"/>
  `,
  tavern_mug: `
    <rect x="5" y="8" width="10" height="12" rx="1.5" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <path d="M15 10h2.8a2.2 2.2 0 0 1 0 4.4H15" fill="none" stroke="#facc15" stroke-width="2"/>
    <path d="M5 8c0-2 1.8-3 3.2-2.2C9.2 4.3 11.5 4.3 12.6 5.8 14 5.2 15.5 6.2 15.2 8Z" fill="#fffbeb"/>
  `,
  anvil: `
    <path d="M3 9h14l4 2.5-4 2.5H9l-3-2V9z" fill="currentColor" stroke="#e2e8f0" stroke-width="1.2"/>
    <path d="M8 14h6l2 5H6l2-5z" fill="#64748b"/>
    <rect x="4" y="19" width="14" height="2.2" fill="#94a3b8"/>
    <path d="M10 4l2 3 3-1" fill="none" stroke="#facc15" stroke-width="1.8" stroke-linecap="round"/>
  `,
  banner: `
    <path d="M6 3v18" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>
    <path d="M6 4h12v11l-6-3-6 3V4z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <circle cx="12" cy="8.5" r="2" fill="#fef08a"/>
  `,
  scroll: `
    <rect x="6" y="4" width="12" height="16" rx="1.5" fill="#f5e6c4" stroke="currentColor" stroke-width="1.6"/>
    <path d="M4.5 6h15M4.5 18h15" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>
    <path d="M9 9.5h6M9 12.5h6M9 15h4" stroke="#78350f" stroke-width="1.5" stroke-linecap="round"/>
  `,
  trophy: `
    <path d="M7 4h10v6a5 5 0 0 1-10 0V4z" fill="currentColor" stroke="#fff7d6" stroke-width="1.3"/>
    <path d="M7 6H4.5a2 2 0 0 0 0 4H7M17 6h2.5a2 2 0 0 1 0 4H17" fill="none" stroke="#facc15" stroke-width="1.6"/>
    <path d="M12 15v4M8 20h8" stroke="#facc15" stroke-width="2.2" stroke-linecap="round"/>
  `,
  shield_hero: `
    <path d="M12 3l7.5 3v6.2c0 4.6-3.1 7.6-7.5 9.3-4.4-1.7-7.5-4.7-7.5-9.3V6L12 3z" fill="currentColor" stroke="#fef08a" stroke-width="1.4"/>
    <path d="M12 6.5v11.5M7.8 11h8.4" stroke="#0f172a" stroke-width="1.8" opacity="0.65"/>
  `,
  book: `
    <path d="M3.5 5.5C6.5 4.5 9.5 5 12 6.5c2.5-1.5 5.5-2 8.5-1v13c-3-.8-6-.3-8.5 1.2-2.5-1.5-5.5-2-8.5-1.2v-13z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <path d="M12 6.5v13.2" stroke="#0f172a" stroke-width="1.6"/>
    <path d="M6.5 9.5h3.2M6.5 12.5h3.2M14.3 9.5h3.2M14.3 12.5h3.2" stroke="#fff7d6" stroke-width="1.3" stroke-linecap="round"/>
  `,
  hourglass: `
    <path d="M6 3h12M6 21h12" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>
    <path d="M7.5 4h9c0 4-3 6-4.5 8 1.5 2 4.5 4 4.5 8h-9c0-4 3-6 4.5-8-1.5-2-4.5-4-4.5-8z" fill="currentColor" opacity="0.88" stroke="#e2e8f0" stroke-width="1.2"/>
    <polygon points="9.5,18.5 14.5,18.5 12,15.5" fill="#fef08a"/>
  `,
  gear: `
    <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2.4"/>
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="12" cy="12" r="1.6" fill="#fef08a"/>
  `,
  whetstone: `
    <path d="M4 17l11-11 4 4-11 11H4v-4z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <path d="M13 4l2.5 2.5M18 9l2 2" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M6.5 16.5l8-8" stroke="#fff7d6" stroke-width="1.4"/>
  `,
  haste_bolt: `
    <polygon points="13.5,2.5 5.5,13 11.5,13 10.5,21.5 18.5,10.5 12.5,10.5" fill="currentColor" stroke="#fffbeb" stroke-width="1.2" stroke-linejoin="round"/>
  `,
  crit_eye: `
    <path d="M2.5 12c2.5-4.5 6-6.5 9.5-6.5s7 2 9.5 6.5c-2.5 4.5-6 6.5-9.5 6.5S5 16.5 2.5 12z" fill="#1e293b" stroke="currentColor" stroke-width="1.7"/>
    <circle cx="12" cy="12" r="3.6" fill="currentColor"/>
    <circle cx="12" cy="12" r="1.4" fill="#fffbeb"/>
  `,
  beast_paw: `
    <ellipse cx="12" cy="15.5" rx="4.5" ry="3.8" fill="currentColor" stroke="#fef08a" stroke-width="1.1"/>
    <circle cx="6.5" cy="10" r="2" fill="currentColor"/>
    <circle cx="10.2" cy="7.5" r="2.1" fill="currentColor"/>
    <circle cx="14.2" cy="7.5" r="2.1" fill="currentColor"/>
    <circle cx="17.8" cy="10" r="2" fill="currentColor"/>
  `,
  arcane_shield: `
    <path d="M12 3l7.5 3.2V12c0 4.8-3.3 7.8-7.5 9.4C7.8 19.8 4.5 16.8 4.5 12V6.2L12 3z" fill="currentColor" opacity="0.88" stroke="#e0f2fe" stroke-width="1.5"/>
    <polygon points="12,7 15,12 12,17 9,12" fill="#e0f2fe"/>
  `,
  heart_fort: `
    <path d="M12 20.5S4 15.4 4 9.6A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.8c0 5.8-8 10.9-8 10.9z" fill="currentColor" stroke="#fecaca" stroke-width="1.3"/>
    <path d="M12 9.5v5M9.5 12h5" stroke="#fff7d6" stroke-width="1.8" stroke-linecap="round"/>
  `,
  winged_boots: `
    <path d="M7 5h5v7l5.5 2.5c1.2.5 1.5 1.7 1.5 3v1.5H6V5z" fill="currentColor" stroke="#e2e8f0" stroke-width="1.3"/>
    <path d="M3 8.5l4-1M2.5 11.5l4.5-.5M4 14.5l3-.5" stroke="#fef08a" stroke-width="1.7" stroke-linecap="round"/>
  `,
  healing_cross: `
    <path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5V4z" fill="currentColor" stroke="#fef9c3" stroke-width="1.3"/>
  `,
  ankh: `
    <ellipse cx="12" cy="7.5" rx="3.4" ry="4" fill="none" stroke="currentColor" stroke-width="2.4"/>
    <path d="M12 11.5V21M7.5 14.5h9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="12" cy="7.5" r="1.3" fill="#fef08a"/>
  `,
  coin_purse: `
    <circle cx="12" cy="14.5" r="6.5" fill="currentColor" stroke="#fef08a" stroke-width="1.4"/>
    <path d="M8.5 8l1.5-3.5h4L15.5 8" fill="#b45309" stroke="#fef08a" stroke-width="1.2"/>
    <path d="M9 8.5h6" stroke="#78350f" stroke-width="2"/>
    <text x="12" y="17.2" text-anchor="middle" font-size="8" font-weight="900" fill="#451a03" font-family="monospace">G</text>
  `,
  merchant_scales: `
    <path d="M12 4v16M7 20h10M5 8h14" stroke="#facc15" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M5 8l-2.5 5h5L5 8zM19 8l-2.5 5h5L19 8z" fill="currentColor" stroke="#fef08a" stroke-width="1.1"/>
  `,
  epic_gem: `
    <polygon points="12,3 19.5,9.5 12,21 4.5,9.5" fill="currentColor" stroke="#f5d0fe" stroke-width="1.4"/>
    <polygon points="12,3 15.5,9.5 12,13.5 8.5,9.5" fill="#ffffff" opacity="0.45"/>
  `,
  treasure_chest: `
    <rect x="3.5" y="9" width="17" height="10.5" rx="1.5" fill="#92400e" stroke="currentColor" stroke-width="1.6"/>
    <path d="M3.5 9c0-2.5 2-4 4.5-4h8c2.5 0 4.5 1.5 4.5 4H3.5z" fill="#b45309" stroke="currentColor" stroke-width="1.5"/>
    <rect x="10.3" y="11" width="3.4" height="4" rx="0.5" fill="#fef08a"/>
  `,
  goblin_bomb: `
    <circle cx="11" cy="14" r="6.5" fill="#334155" stroke="currentColor" stroke-width="1.7"/>
    <path d="M14.5 8.5l2.5-2.5" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>
    <circle cx="18.2" cy="4.8" r="2.2" fill="#f97316"/>
    <circle cx="18.2" cy="4.8" r="1" fill="#fef08a"/>
    <circle cx="9" cy="12" r="1.7" fill="#94a3b8" opacity="0.6"/>
  `,
  fate_dice: `
    <polygon points="12,2.8 20,7.4 20,16.6 12,21.2 4,16.6 4,7.4" fill="currentColor" stroke="#f3e8ff" stroke-width="1.4"/>
    <polygon points="12,5.5 17.2,14.5 6.8,14.5" fill="none" stroke="#fef08a" stroke-width="1.2"/>
    <circle cx="12" cy="11.8" r="1.4" fill="#fffbeb"/>
  `,
  dragon_head: `
    <path d="M5 17c1-5 3.5-9 8-11l3 2.5 3.5-1-1.5 4 2.5 2.5-4.5 1.5-1.5 3.5H5z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <circle cx="13.8" cy="10.2" r="1.3" fill="#fef08a"/>
    <path d="M8 6l2-3M11.5 5.5l1.5-3" stroke="#facc15" stroke-width="1.5" stroke-linecap="round"/>
  `,
  trinket_orb: `
    <circle cx="12" cy="12" r="7.5" fill="#1e293b" stroke="#facc15" stroke-width="2"/>
    <circle cx="12" cy="12" r="4.6" fill="currentColor"/>
    <circle cx="10.3" cy="10.3" r="1.5" fill="#ffffff" opacity="0.8"/>
  `,
  ore_chunk: `
    <polygon points="6,19 4,11 10,5 18,7 20,15 14,20" fill="#334155" stroke="currentColor" stroke-width="1.6"/>
    <polygon points="9,8 14,9 12,14 7,13" fill="currentColor" opacity="0.9"/>
    <polygon points="14,13 17,12 16,16 13,16" fill="#e0f2fe"/>
  `,
  black_lotus: `
    <path d="M12 4c2.5 3.5 3 6.5 0 9.5-3-3-2.5-6 0-9.5z" fill="#c084fc" stroke="#f5d0fe" stroke-width="1.1"/>
    <path d="M12 13.5c-4-1.5-6.5-3.5-7.5-7 3.8.5 6 2.5 7.5 7z" fill="currentColor" stroke="#bbf7d0" stroke-width="1.1"/>
    <path d="M12 13.5c4-1.5 6.5-3.5 7.5-7-3.8.5-6 2.5-7.5 7z" fill="currentColor" stroke="#bbf7d0" stroke-width="1.1"/>
    <path d="M5 17.5c4.5-1.5 9.5-1.5 14 0-3 2.5-11 2.5-14 0z" fill="#16a34a"/>
  `,
  arcane_dust: `
    <path d="M9.5 4h5v3l4 8.5a3 3 0 0 1-2.7 4.3H8.2a3 3 0 0 1-2.7-4.3L9.5 7V4z" fill="currentColor" opacity="0.88" stroke="#f5d0fe" stroke-width="1.4"/>
    <path d="M8.5 4h7" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>
    <circle cx="11" cy="14" r="1.2" fill="#fffbeb"/>
    <circle cx="14" cy="16" r="1" fill="#fffbeb"/>
  `,
  armor_plate: `
    <path d="M6 5l4 1.5h4L18 5l2.5 4-2.5 2v8H6v-8L3.5 9 6 5z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <path d="M12 7v11M8 12h8" stroke="#1e293b" stroke-width="1.6"/>
  `,
  lionheart_helm: `
    <path d="M5.5 12a6.5 6.5 0 0 1 13 0v7.5h-4v-4.5h-5v4.5h-4V12z" fill="currentColor" stroke="#fef08a" stroke-width="1.4"/>
    <path d="M9 4l3-1.5L15 4M8.5 11h7" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>
  `,
  battle_axe: `
    <path d="M12 3v18" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M12 6c-3-1.5-6.5-.5-7.5 3.5 1 4 4.5 5 7.5 3.5M12 6c3-1.5 6.5-.5 7.5 3.5-1 4-4.5 5-7.5 3.5" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
  `,
  alchemy_flask: `
    <path d="M9.5 3.5h5v4.5l4.2 7.6A2.8 2.8 0 0 1 16.2 20H7.8a2.8 2.8 0 0 1-2.5-4.4L9.5 8V3.5z" fill="#1e293b" stroke="#e2e8f0" stroke-width="1.4"/>
    <path d="M6.8 14.5h10.4l1.2 2.2a1.8 1.8 0 0 1-1.6 2.6H7.2a1.8 1.8 0 0 1-1.6-2.6l1.2-2.2z" fill="currentColor"/>
    <circle cx="11" cy="11.5" r="1.2" fill="currentColor"/>
  `,
  elixir_vial: `
    <rect x="9.5" y="3" width="5" height="3" fill="#d97706"/>
    <circle cx="12" cy="14" r="6" fill="currentColor" stroke="#dcfce7" stroke-width="1.4"/>
    <circle cx="10.2" cy="12" r="1.5" fill="#ffffff" opacity="0.7"/>
  `,
  titan_flask: `
    <path d="M9 3h6v3.5l5 7.5-3 6.5H7l-3-6.5 5-7.5V3z" fill="currentColor" stroke="#fef08a" stroke-width="1.5"/>
    <polygon points="12,9.5 14.5,14 12,18 9.5,14" fill="#fffbeb"/>
  `,
  fiery_blade: `
    <path d="M5 19L16 8l3-5-5 3L3 17l2 2z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <path d="M13 5c2-1 4 0 5 2-1.5.5-2.5 1.5-2.5 3-1.5-1-2.5-2.5-2.5-5z" fill="#facc15"/>
  `,
  spell_wand: `
    <path d="M4 20l11-11" stroke="#c084fc" stroke-width="2.4" stroke-linecap="round"/>
    <polygon points="17,3 18.4,6.2 21.8,6.6 19.2,8.8 20,12 17,10.3 14,12 14.8,8.8 12.2,6.6 15.6,6.2" fill="currentColor" stroke="#fef08a" stroke-width="0.9"/>
  `,
  crusader_sun: `
    <circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="#fffbeb" stroke-width="1.3"/>
    <path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5M5.2 5.2l2.5 2.5M16.3 16.3l2.5 2.5M18.8 5.2l-2.5 2.5M7.7 16.3l-2.5 2.5" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
  `,
  iron_grenade: `
    <circle cx="12" cy="13.5" r="6.5" fill="#1e293b" stroke="currentColor" stroke-width="1.8"/>
    <path d="M9 6.5h6M12 4v3M7 13.5h10M12 8.5v10" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="12" cy="13.5" r="2.2" fill="#e0f2fe"/>
  `,
  sapper_belt: `
    <rect x="3" y="9" width="18" height="6.5" rx="1.5" fill="#78350f" stroke="#facc15" stroke-width="1.4"/>
    <circle cx="7.5" cy="12.2" r="2.2" fill="currentColor"/>
    <rect x="10.5" y="10" width="3" height="4.5" fill="#facc15"/>
    <circle cx="16.5" cy="12.2" r="2.2" fill="currentColor"/>
  `,
  arc_reactor: `
    <circle cx="12" cy="12" r="7.5" fill="#0f172a" stroke="currentColor" stroke-width="2"/>
    <polygon points="12,6.5 17,15.5 7,15.5" fill="none" stroke="#fef08a" stroke-width="1.6"/>
    <circle cx="12" cy="12.5" r="2.3" fill="currentColor"/>
  `,
  argent_shield: `
    <path d="M12 3l7.5 3v6.5c0 4.5-3.2 7.5-7.5 9-4.3-1.5-7.5-4.5-7.5-9V6L12 3z" fill="#0c4a6e" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="12" cy="11.5" r="3" fill="#fef08a"/>
    <path d="M12 6.5v2M12 14.5v2M7 11.5h2M15 11.5h2" stroke="#fef08a" stroke-width="1.6" stroke-linecap="round"/>
  `,
  thorium_anvil: `
    <path d="M3.5 10h13l4 2-4 2.5H8.5l-2.5-2V10z" fill="#334155" stroke="currentColor" stroke-width="1.6"/>
    <path d="M8.5 14.5h5.5l2 5H6.5l2-5z" fill="#475569"/>
    <path d="M10 4.5c1.5 1.5 2 3 0 4.5 2.5 0 4-1.5 3.5-4" fill="currentColor"/>
  `,
  zandalar_mask: `
    <path d="M6.5 5h11l1.5 7-3 7.5h-8L5 12l1.5-7z" fill="#14532d" stroke="currentColor" stroke-width="1.6"/>
    <circle cx="9.5" cy="11" r="1.4" fill="#facc15"/>
    <circle cx="14.5" cy="11" r="1.4" fill="#facc15"/>
    <path d="M7 16l-2.5 3.5M17 16l2.5 3.5" stroke="#fef9c3" stroke-width="2" stroke-linecap="round"/>
  `,
  cenarion_moon: `
    <path d="M15.5 4.5A7.5 7.5 0 1 0 19.5 16a6 6 0 1 1-4-11.5z" fill="currentColor" stroke="#bbf7d0" stroke-width="1.2"/>
    <circle cx="15" cy="9" r="1.5" fill="#fef08a"/>
  `,
  skull_hardcore: `
    <path d="M6 11a6 6 0 1 1 12 0c0 2.5-1.2 4-2 5v3H8v-3c-.8-1-2-2.5-2-5z" fill="#f1f5f9" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="9.5" cy="11.5" r="1.6" fill="#0f172a"/>
    <circle cx="14.5" cy="11.5" r="1.6" fill="#0f172a"/>
    <path d="M10.5 16.5v2.5M13.5 16.5v2.5" stroke="#0f172a" stroke-width="1.3"/>
  `,
  iron_chain: `
    <rect x="4" y="9" width="8" height="6" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/>
    <rect x="12" y="9" width="8" height="6" rx="3" fill="none" stroke="#e2e8f0" stroke-width="2.2"/>
  `,
  whelp_wing: `
    <path d="M4 17C5 9 10 5 19.5 4.5c-1.5 4-2.5 6.5-5.5 8 1.5 1 2 2.5 1 4.5-3-1-5.5-.5-7.5 1.5L4 17z" fill="currentColor" stroke="#fef08a" stroke-width="1.2"/>
  `,
  speaker: `
    <polygon points="4,9 8.5,9 14,4.5 14,19.5 8.5,15 4,15" fill="currentColor"/>
    <path d="M17 8.5a4.5 4.5 0 0 1 0 7M19.5 6a8 8 0 0 1 0 12" fill="none" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>
  `,
  music_note: `
    <path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="7" cy="17.5" r="2.6" fill="currentColor"/>
    <circle cx="17" cy="15.5" r="2.6" fill="currentColor"/>
  `,
  quake_wave: `
    <path d="M2.5 13h3.5l2.5-6 3.5 11 3-8 2.5 3h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  dps_bars: `
    <rect x="4" y="13" width="3.5" height="7" fill="#38bdf8"/>
    <rect x="10.2" y="8" width="3.5" height="12" fill="currentColor"/>
    <rect x="16.5" y="4" width="3.5" height="16" fill="#facc15"/>
  `,
  minimap_grid: `
    <rect x="4" y="4" width="6.5" height="6.5" fill="#334155" stroke="currentColor" stroke-width="1.3"/>
    <rect x="13.5" y="4" width="6.5" height="6.5" fill="currentColor"/>
    <rect x="4" y="13.5" width="6.5" height="6.5" fill="#334155" stroke="currentColor" stroke-width="1.3"/>
    <rect x="13.5" y="13.5" width="6.5" height="6.5" fill="#dc2626"/>
  `,
  keyboard: `
    <rect x="2.5" y="6" width="19" height="12" rx="2" fill="#1e293b" stroke="currentColor" stroke-width="1.6"/>
    <path d="M6 10h2M10 10h2M14 10h2M18 10h0.5M7 14h10" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>
  `,
  warning_wipe: `
    <polygon points="12,3.5 21,19.5 3,19.5" fill="rgba(185,28,28,0.45)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 9.5v4.5" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
    <circle cx="12" cy="16.8" r="1.1" fill="#fef08a"/>
  `,
  dash_wind: `
    <path d="M3 9h11a2.5 2.5 0 1 0-2.2-3.6M3 13h15a2.5 2.5 0 1 1-2.2 3.6M5 17h7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>
  `,
  star_skill: `
    <polygon points="12,2.5 14.9,8.7 21.5,9.5 16.6,14 17.9,20.5 12,17.2 6.1,20.5 7.4,14 2.5,9.5 9.1,8.7" fill="currentColor" stroke="#fffbeb" stroke-width="1.2" stroke-linejoin="round"/>
  `,
  dungeon_gate: `
    <path d="M4 20V8a8 8 0 0 1 16 0v12H4z" fill="#1e293b" stroke="currentColor" stroke-width="1.7"/>
    <path d="M9 20V10M12 20V8M15 20V10M6 14h12" stroke="#64748b" stroke-width="1.4"/>
  `,
  key_secret: `
    <circle cx="8" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/>
    <path d="M12 12h8.5M17.5 12v3M20 12v2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>
  `,
  // === 8 CLASSIC WOW RACE CRESTS ===
  race_human: `
    <path d="M12 3l7 2.8v6c0 4.5-3 7.5-7 9.2-4-1.7-7-4.7-7-9.2v-6L12 3z" fill="#1e3a8a" stroke="currentColor" stroke-width="1.6"/>
    <path d="M8 14.5l1-5 3 2.5 3-2.5 1 5H8z" fill="#facc15"/>
    <circle cx="12" cy="7.5" r="1.2" fill="#fef08a"/>
  `,
  race_dwarf: `
    <rect x="6" y="4.5" width="12" height="5.5" rx="1.2" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <path d="M12 10v10.5M9.5 20.5h5" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M8.5 7.2h7" stroke="#451a03" stroke-width="1.4"/>
  `,
  race_night_elf: `
    <path d="M16 4a7.5 7.5 0 1 0 3.5 13 6 6 0 1 1-3.5-13z" fill="currentColor" stroke="#ede9fe" stroke-width="1.2"/>
    <path d="M14.5 9.5c2-1 4-.5 5 1-2 .8-3.5 1.2-5-1z" fill="#4ade80"/>
  `,
  race_gnome: `
    <circle cx="8" cy="13" r="3.6" fill="#0f172a" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="16" cy="13" r="3.6" fill="#0f172a" stroke="currentColor" stroke-width="1.8"/>
    <path d="M11.6 13h.8M3.5 12.5h1M19.5 12.5h1" stroke="#facc15" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="8" cy="13" r="1.5" fill="#7dd3fc"/>
    <circle cx="16" cy="13" r="1.5" fill="#7dd3fc"/>
  `,
  race_orc: `
    <path d="M12 3v18" stroke="#92400e" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M12 6c-3.2-1.5-6.5 0-7.5 4 1.5 3.5 4.5 4.5 7.5 3M12 6c3.2-1.5 6.5 0 7.5 4-1.5 3.5-4.5 4.5-7.5 3" fill="currentColor" stroke="#dcfce7" stroke-width="1.2"/>
    <path d="M8 16.5l-2 3M16 16.5l2 3" stroke="#fef9c3" stroke-width="1.8" stroke-linecap="round"/>
  `,
  race_undead: `
    <path d="M6.5 10.5a5.5 5.5 0 1 1 11 0c0 2.4-1.2 3.8-2 4.8v3.2h-7v-3.2c-.8-1-2-2.4-2-4.8z" fill="#e2e8f0" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="9.8" cy="11" r="1.4" fill="#7e22ce"/>
    <circle cx="14.2" cy="11" r="1.4" fill="#7e22ce"/>
    <path d="M10.5 16v2.5M13.5 16v2.5" stroke="#1e1b4b" stroke-width="1.3"/>
  `,
  race_tauren: `
    <path d="M4.5 6.5c0 4 2.5 6.5 5.5 7M19.5 6.5c0 4-2.5 6.5-5.5 7" fill="none" stroke="#fef3c7" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M8 11.5h8l-1.5 8h-5l-1.5-8z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <circle cx="12" cy="17.5" r="1.5" fill="none" stroke="#facc15" stroke-width="1.4"/>
  `,
  race_troll: `
    <path d="M7 5.5h10l1.5 6.5-3 7h-7l-3-7L7 5.5z" fill="#0f766e" stroke="currentColor" stroke-width="1.5"/>
    <path d="M7.5 14.5L4.5 19.5M16.5 14.5l3 5" stroke="#fef9c3" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="10" cy="10.5" r="1.2" fill="#facc15"/>
    <circle cx="14" cy="10.5" r="1.2" fill="#facc15"/>
  `,
  // === DIFFICULTY MODE EMBLEMS ===
  diff_normal: `
    <path d="M12 3.5l7 2.8v5.8c0 4.3-3 7.2-7 8.9-4-1.7-7-4.6-7-8.9V6.3l7-2.8z" fill="currentColor" opacity="0.88" stroke="#fff7d6" stroke-width="1.4"/>
    <path d="M12 7.5v9" stroke="#1e293b" stroke-width="1.8"/>
  `,
  diff_heroic: `
    <path d="M6.5 11.5a5.5 5.5 0 1 1 11 0c0 2.3-1.1 3.7-2 4.7V19h-7v-2.8c-.9-1-2-2.4-2-4.7z" fill="currentColor" stroke="#fef08a" stroke-width="1.4"/>
    <path d="M7 6.5l2.5-3L12 5.5l2.5-2 2.5 3" fill="none" stroke="#facc15" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="10" cy="11.5" r="1.3" fill="#0f172a"/>
    <circle cx="14" cy="11.5" r="1.3" fill="#0f172a"/>
  `,
  diff_mythic: `
    <polygon points="12,2.5 19,8.5 16.5,20.5 7.5,20.5 5,8.5" fill="#2e1065" stroke="currentColor" stroke-width="1.8"/>
    <polygon points="12,6.5 15.5,11.5 12,17.5 8.5,11.5" fill="currentColor"/>
    <circle cx="12" cy="11.5" r="1.6" fill="#fef08a"/>
  `,
  diff_boss_rush: `
    <path d="M5 18.5c0-4 2.5-6 4-8 0 2 1 3 2 3.5 0-3.5 2-6.5 5-9.5-1 4 2.5 6 3 10.5.3 3.2-2.2 5.5-7 5.5s-7-1-7-2z" fill="currentColor" stroke="#fef08a" stroke-width="1.3"/>
    <circle cx="12" cy="15.5" r="2.2" fill="#fef08a"/>
  `,
  curse_eye_off: `
    <path d="M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6c-2.5 4-5.5 6-9 6s-6.5-2-9-6z" fill="none" stroke="currentColor" stroke-width="1.7"/>
    <circle cx="12" cy="12" r="2.6" fill="currentColor"/>
    <path d="M4 20L20 4" stroke="#fca5a5" stroke-width="2.2" stroke-linecap="round"/>
  `,
  curse_broken_heart: `
    <path d="M12 20.5S4 15.4 4 9.6A4.5 4.5 0 0 1 12 6.8a4.5 4.5 0 0 1 8 2.8c0 5.8-8 10.9-8 10.9z" fill="currentColor" stroke="#fecaca" stroke-width="1.3"/>
    <path d="M12 7l-1.8 4 2.8 1.5-2 4.5" fill="none" stroke="#090b10" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  `,
};

/** Renders a framed Classic WoW spell/item icon tile (38px default, or sm/lg). */
export function wowIcon(
  id: WowIconId,
  color = '#f0b849',
  size: 'xs' | 'sm' | 'md' | 'lg' = 'md'
): string {
  const path = ICON_PATHS[id] ?? ICON_PATHS.star_skill;
  return `
    <span class="wow-icon-frame wow-icon-${size}" style="--icon-col:${color}; color:${color};" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="100%" height="100%" focusable="false">${path}</svg>
    </span>
  `;
}

/** Renders a frameless crisp inline icon for compact HUD pills and tab buttons. */
export function inlineIcon(id: WowIconId, color = 'currentColor', px = 14): string {
  const path = ICON_PATHS[id] ?? ICON_PATHS.star_skill;
  return `<svg class="inline-wow-svg" viewBox="0 0 24 24" width="${px}" height="${px}" style="color:${color}; flex-shrink:0;" aria-hidden="true" focusable="false">${path}</svg>`;
}

export const RENOWN_UPGRADE_ICONS: Record<RenownUpgradeId, WowIconId> = {
  whetstone_edge: 'whetstone',
  swift_reflexes: 'haste_bolt',
  keen_instinct: 'crit_eye',
  arcane_cadence: 'hourglass',
  beast_tamer: 'beast_paw',
  titan_vitality: 'arcane_shield',
  ironforge_fortitude: 'heart_fort',
  swift_strider: 'winged_boots',
  second_wind: 'healing_cross',
  soulstone_pact: 'ankh',
  goblin_bribe: 'coin_purse',
  cartel_discount: 'merchant_scales',
  relic_appraisal: 'epic_gem',
  gold_finder: 'treasure_chest',
  sapper_satchel: 'goblin_bomb',
  fateweaver_dice: 'fate_dice',
  world_buff_guard: 'dragon_head',
  starter_trinket: 'trinket_orb',
};

export const CRAFT_ICONS: Record<string, WowIconId> = {
  bs_sharpening_stone: 'whetstone',
  bs_thorium_plating: 'armor_plate',
  bs_lionheart_helm: 'lionheart_helm',
  bs_arcanite_reaper: 'battle_axe',
  alch_mixology: 'alchemy_flask',
  alch_herbalist_satchel: 'black_lotus',
  alch_starter_elixirs: 'elixir_vial',
  alch_flask_titans: 'titan_flask',
  ench_arcane_extraction: 'arcane_dust',
  ench_starter_elements: 'fiery_blade',
  ench_starter_power: 'spell_wand',
  ench_starter_master: 'crusader_sun',
  eng_iron_grenades: 'iron_grenade',
  eng_target_dummy: 'target_dummy',
  eng_sapper_belt: 'sapper_belt',
  eng_arc_reactor: 'arc_reactor',
};

export const PROFESSION_ICONS: Record<ProfessionId, WowIconId> = {
  blacksmithing: 'anvil',
  alchemy: 'alchemy_flask',
  enchanting: 'spell_wand',
  engineering: 'gear',
};

export const REAGENT_ICONS: Record<ReagentId, WowIconId> = {
  thoriumOre: 'ore_chunk',
  blackLotus: 'black_lotus',
  arcaneDust: 'arcane_dust',
};

export const FACTION_ICONS: Record<FactionId, WowIconId> = {
  argent_dawn: 'argent_shield',
  thorium_brotherhood: 'thorium_anvil',
  zandalar_tribe: 'zandalar_mask',
  cenarion_circle: 'cenarion_moon',
};

export const CHALLENGE_ICONS: Record<ChallengeId, WowIconId> = {
  chal_hardcore: 'skull_hardcore',
  chal_demo: 'goblin_bomb',
  chal_menagerie: 'beast_paw',
  chal_ironman: 'iron_chain',
  chal_brood: 'whelp_wing',
  chal_chrono: 'hourglass',
};

export const RACE_ICONS: Record<RaceId, WowIconId> = {
  human: 'race_human',
  dwarf: 'race_dwarf',
  night_elf: 'race_night_elf',
  gnome: 'race_gnome',
  orc: 'race_orc',
  undead: 'race_undead',
  tauren: 'race_tauren',
  troll: 'race_troll',
};

export const DIFFICULTY_ICONS: Record<RunDifficulty, WowIconId> = {
  normal: 'diff_normal',
  heroic: 'diff_heroic',
  mythic: 'diff_mythic',
  boss_rush: 'diff_boss_rush',
};

export const CURSE_ICONS: Record<RaidCurseId, WowIconId> = {
  curse_double_boss: 'skull_hardcore',
  curse_no_map: 'curse_eye_off',
  curse_elite_swarms: 'swords',
  curse_inflation: 'coin_purse',
  curse_fragile: 'curse_broken_heart',
};
