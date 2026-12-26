/**
 * 40 Bespoke Crisp 16x16 Pixel-Art SVG Icons for every Base Class [SPACE] Skill (10)
 * and every Spec-Evolved [SPACE] Skill (30) in Crypts of Azeroth!
 */

function pxSvg(body: string, size = 24): string {
  return `<svg class="skill-px-svg" width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

export function renderSkillIconSvg(iconId: string, accent = '#facc15', size = 24): string {
  switch (iconId) {
    /* ==================== WARRIOR ==================== */
    case 'skill_whirlwind':
      return pxSvg(`
        <path d="M2 5h10v2H4v1H2z" fill="${accent}"/>
        <path d="M4 9h10v2H6v-1H4z" fill="#e2e8f0"/>
        <rect x="6" y="3" width="4" height="2" fill="#f8fafc"/>
        <rect x="6" y="11" width="4" height="2" fill="${accent}"/>
        <rect x="7" y="6" width="2" height="4" fill="#fbbf24"/>
      `, size);
    case 'skill_arms_execute':
      return pxSvg(`
        <rect x="11" y="1" width="3" height="3" fill="#fef08a"/>
        <rect x="9" y="3" width="3" height="3" fill="#f8fafc"/>
        <rect x="7" y="5" width="3" height="3" fill="#e2e8f0"/>
        <rect x="5" y="7" width="3" height="3" fill="${accent}"/>
        <rect x="2" y="10" width="4" height="2" fill="#dc2626"/>
        <rect x="3" y="12" width="2" height="3" fill="#78350f"/>
        <rect x="2" y="2" width="5" height="2" fill="#ef4444"/>
        <rect x="10" y="11" width="4" height="2" fill="#ef4444"/>
      `, size);
    case 'skill_fury_reckless':
      return pxSvg(`
        <rect x="2" y="2" width="3" height="4" fill="#ef4444"/>
        <rect x="11" y="2" width="3" height="4" fill="#ef4444"/>
        <rect x="4" y="4" width="3" height="4" fill="#f8fafc"/>
        <rect x="9" y="4" width="3" height="4" fill="#f8fafc"/>
        <rect x="6" y="6" width="4" height="4" fill="#fef08a"/>
        <rect x="3" y="10" width="3" height="4" fill="#b91c1c"/>
        <rect x="10" y="10" width="3" height="4" fill="#b91c1c"/>
      `, size);
    case 'skill_prot_shockwave':
      return pxSvg(`
        <path d="M4 2h8v5l-4 5-4-5z" fill="#1d4ed8"/>
        <path d="M5 3h6v3l-3 4-3-4z" fill="#60a5fa"/>
        <rect x="7" y="4" width="2" height="4" fill="#fef08a"/>
        <rect x="1" y="12" width="14" height="2" fill="#93c5fd"/>
        <rect x="3" y="14" width="10" height="1" fill="#e0f2fe"/>
      `, size);

    /* ==================== MAGE ==================== */
    case 'skill_frost_nova':
      return pxSvg(`
        <rect x="7" y="1" width="2" height="14" fill="#67e8f9"/>
        <rect x="1" y="7" width="14" height="2" fill="#67e8f9"/>
        <rect x="3" y="3" width="2" height="2" fill="#e0f2fe"/>
        <rect x="11" y="3" width="2" height="2" fill="#e0f2fe"/>
        <rect x="3" y="11" width="2" height="2" fill="#e0f2fe"/>
        <rect x="11" y="11" width="2" height="2" fill="#e0f2fe"/>
        <rect x="6" y="6" width="4" height="4" fill="#ffffff"/>
      `, size);
    case 'skill_mage_blizzard':
      return pxSvg(`
        <rect x="2" y="2" width="12" height="3" fill="#38bdf8"/>
        <rect x="4" y="1" width="8" height="2" fill="#bae6fd"/>
        <rect x="3" y="7" width="2" height="4" fill="#e0f2fe"/>
        <rect x="7" y="9" width="2" height="5" fill="#67e8f9"/>
        <rect x="11" y="6" width="2" height="4" fill="#e0f2fe"/>
        <rect x="5" y="12" width="2" height="2" fill="#ffffff"/>
        <rect x="10" y="11" width="2" height="3" fill="#38bdf8"/>
      `, size);
    case 'skill_mage_pyro':
      return pxSvg(`
        <rect x="6" y="1" width="4" height="3" fill="#ef4444"/>
        <rect x="4" y="3" width="8" height="5" fill="#f97316"/>
        <rect x="3" y="6" width="10" height="6" fill="#ea580c"/>
        <rect x="5" y="7" width="6" height="5" fill="#facc15"/>
        <rect x="6" y="9" width="4" height="3" fill="#fef9c3"/>
        <rect x="5" y="12" width="6" height="2" fill="#dc2626"/>
      `, size);
    case 'skill_mage_arcane':
      return pxSvg(`
        <rect x="4" y="2" width="8" height="2" fill="#a855f7"/>
        <rect x="2" y="4" width="12" height="8" fill="#7e22ce"/>
        <rect x="4" y="4" width="8" height="8" fill="#c084fc"/>
        <rect x="6" y="6" width="4" height="4" fill="#f5d0fe"/>
        <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
        <rect x="4" y="12" width="8" height="2" fill="#a855f7"/>
      `, size);

    /* ==================== HUNTER ==================== */
    case 'skill_hunter_multishot':
      return pxSvg(`
        <rect x="2" y="3" width="10" height="2" fill="#84cc16"/>
        <rect x="10" y="2" width="3" height="4" fill="#fef08a"/>
        <rect x="1" y="7" width="12" height="2" fill="#4ade80"/>
        <rect x="12" y="6" width="3" height="4" fill="#ffffff"/>
        <rect x="2" y="11" width="10" height="2" fill="#84cc16"/>
        <rect x="10" y="10" width="3" height="4" fill="#fef08a"/>
      `, size);
    case 'skill_hunter_bm':
      return pxSvg(`
        <rect x="2" y="2" width="3" height="4" fill="#65a30d"/>
        <rect x="11" y="2" width="3" height="4" fill="#65a30d"/>
        <rect x="3" y="4" width="10" height="8" fill="#84cc16"/>
        <rect x="5" y="6" width="2" height="2" fill="#ef4444"/>
        <rect x="9" y="6" width="2" height="2" fill="#ef4444"/>
        <rect x="6" y="9" width="4" height="3" fill="#fef08a"/>
        <rect x="5" y="12" width="2" height="2" fill="#ffffff"/>
        <rect x="9" y="12" width="2" height="2" fill="#ffffff"/>
      `, size);
    case 'skill_hunter_mm':
      return pxSvg(`
        <rect x="4" y="2" width="8" height="2" fill="#4ade80"/>
        <rect x="4" y="12" width="8" height="2" fill="#4ade80"/>
        <rect x="2" y="4" width="2" height="8" fill="#4ade80"/>
        <rect x="12" y="4" width="2" height="8" fill="#4ade80"/>
        <rect x="7" y="1" width="2" height="14" fill="#bbf7d0"/>
        <rect x="1" y="7" width="14" height="2" fill="#bbf7d0"/>
        <rect x="6" y="6" width="4" height="4" fill="#ef4444"/>
      `, size);
    case 'skill_hunter_surv':
      return pxSvg(`
        <rect x="2" y="9" width="12" height="4" fill="#78350f"/>
        <rect x="3" y="7" width="2" height="3" fill="#cbd5e1"/>
        <rect x="7" y="7" width="2" height="3" fill="#cbd5e1"/>
        <rect x="11" y="7" width="2" height="3" fill="#cbd5e1"/>
        <rect x="6" y="3" width="4" height="4" fill="#f97316"/>
        <rect x="7" y="4" width="2" height="2" fill="#fef08a"/>
      `, size);

    /* ==================== ROGUE ==================== */
    case 'skill_rogue_fan':
      return pxSvg(`
        <rect x="7" y="1" width="2" height="6" fill="#fef08a"/>
        <rect x="2" y="4" width="5" height="2" fill="#cbd5e1"/>
        <rect x="9" y="4" width="5" height="2" fill="#cbd5e1"/>
        <rect x="3" y="9" width="4" height="2" fill="#84cc16"/>
        <rect x="9" y="9" width="4" height="2" fill="#84cc16"/>
        <rect x="6" y="7" width="4" height="4" fill="#facc15"/>
        <rect x="7" y="11" width="2" height="4" fill="#78350f"/>
      `, size);
    case 'skill_rogue_assass':
      return pxSvg(`
        <rect x="6" y="1" width="4" height="3" fill="#cbd5e1"/>
        <rect x="4" y="4" width="8" height="2" fill="#365314"/>
        <rect x="3" y="6" width="10" height="7" fill="#65a30d"/>
        <rect x="5" y="7" width="6" height="5" fill="#a3e635"/>
        <rect x="6" y="8" width="2" height="2" fill="#ecfccb"/>
        <rect x="4" y="13" width="8" height="2" fill="#365314"/>
      `, size);
    case 'skill_rogue_sub':
      return pxSvg(`
        <rect x="4" y="3" width="8" height="9" fill="#475569"/>
        <rect x="2" y="5" width="12" height="6" fill="#64748b"/>
        <rect x="5" y="6" width="2" height="2" fill="#facc15"/>
        <rect x="9" y="6" width="2" height="2" fill="#facc15"/>
        <rect x="6" y="2" width="4" height="2" fill="#94a3b8"/>
        <rect x="4" y="11" width="8" height="2" fill="#334155"/>
      `, size);
    case 'skill_rogue_combat':
      return pxSvg(`
        <rect x="2" y="2" width="3" height="3" fill="#fb923c"/>
        <rect x="11" y="2" width="3" height="3" fill="#fb923c"/>
        <rect x="4" y="4" width="8" height="2" fill="#fef08a"/>
        <rect x="6" y="6" width="4" height="4" fill="#f97316"/>
        <rect x="4" y="10" width="8" height="2" fill="#fef08a"/>
        <rect x="2" y="11" width="3" height="3" fill="#cbd5e1"/>
        <rect x="11" y="11" width="3" height="3" fill="#cbd5e1"/>
      `, size);

    /* ==================== PRIEST ==================== */
    case 'skill_priest_nova':
      return pxSvg(`
        <rect x="7" y="1" width="2" height="14" fill="#fef08a"/>
        <rect x="1" y="7" width="14" height="2" fill="#fef08a"/>
        <rect x="4" y="4" width="8" height="8" fill="#fde047"/>
        <rect x="6" y="6" width="4" height="4" fill="#ffffff"/>
      `, size);
    case 'skill_priest_holy':
      return pxSvg(`
        <rect x="5" y="1" width="6" height="2" fill="#ffffff"/>
        <rect x="6" y="3" width="4" height="5" fill="#fef08a"/>
        <rect x="3" y="8" width="10" height="3" fill="#facc15"/>
        <rect x="5" y="11" width="6" height="3" fill="#ca8a04"/>
        <rect x="3" y="14" width="10" height="1" fill="#fde047"/>
      `, size);
    case 'skill_priest_shadow':
      return pxSvg(`
        <rect x="3" y="3" width="10" height="10" fill="#581c87"/>
        <rect x="5" y="2" width="6" height="12" fill="#7e22ce"/>
        <rect x="2" y="5" width="12" height="6" fill="#9333ea"/>
        <rect x="5" y="6" width="6" height="4" fill="#e879f9"/>
        <rect x="7" y="6" width="2" height="4" fill="#090a0f"/>
      `, size);
    case 'skill_priest_disc':
      return pxSvg(`
        <rect x="4" y="2" width="8" height="2" fill="#93c5fd"/>
        <rect x="2" y="4" width="12" height="8" fill="#1d4ed8"/>
        <rect x="4" y="4" width="8" height="8" fill="#60a5fa"/>
        <rect x="6" y="5" width="4" height="6" fill="#fef08a"/>
        <rect x="5" y="7" width="6" height="2" fill="#ffffff"/>
        <rect x="4" y="12" width="8" height="2" fill="#93c5fd"/>
      `, size);

    /* ==================== WARLOCK ==================== */
    case 'skill_warlock_nova':
      return pxSvg(`
        <rect x="5" y="2" width="6" height="2" fill="#4ade80"/>
        <rect x="3" y="4" width="10" height="8" fill="#6b21a8"/>
        <rect x="5" y="5" width="6" height="6" fill="#22c55e"/>
        <rect x="6" y="6" width="4" height="4" fill="#bbf7d0"/>
        <rect x="5" y="12" width="6" height="2" fill="#4ade80"/>
      `, size);
    case 'skill_warlock_aff':
      return pxSvg(`
        <rect x="4" y="2" width="8" height="10" fill="#7e22ce"/>
        <rect x="6" y="4" width="4" height="6" fill="#c084fc"/>
        <rect x="5" y="5" width="2" height="2" fill="#4ade80"/>
        <rect x="9" y="5" width="2" height="2" fill="#4ade80"/>
        <rect x="2" y="11" width="12" height="2" fill="#a855f7"/>
        <rect x="6" y="13" width="4" height="2" fill="#4ade80"/>
      `, size);
    case 'skill_warlock_destro':
      return pxSvg(`
        <rect x="2" y="2" width="4" height="4" fill="#4ade80"/>
        <rect x="10" y="1" width="4" height="4" fill="#22c55e"/>
        <rect x="6" y="6" width="5" height="5" fill="#16a34a"/>
        <rect x="7" y="7" width="3" height="3" fill="#dcfce7"/>
        <rect x="2" y="10" width="4" height="4" fill="#4ade80"/>
        <rect x="11" y="10" width="3" height="4" fill="#86efac"/>
      `, size);
    case 'skill_warlock_demo':
      return pxSvg(`
        <rect x="2" y="1" width="3" height="4" fill="#f472b6"/>
        <rect x="11" y="1" width="3" height="4" fill="#f472b6"/>
        <rect x="4" y="4" width="8" height="8" fill="#9d174d"/>
        <rect x="5" y="6" width="2" height="2" fill="#fef08a"/>
        <rect x="9" y="6" width="2" height="2" fill="#fef08a"/>
        <rect x="6" y="10" width="4" height="2" fill="#ec4899"/>
        <rect x="5" y="12" width="6" height="2" fill="#4c1d95"/>
      `, size);

    /* ==================== PALADIN ==================== */
    case 'skill_paladin_consec':
      return pxSvg(`
        <rect x="6" y="2" width="4" height="8" fill="#fef08a"/>
        <rect x="4" y="4" width="8" height="2" fill="#facc15"/>
        <rect x="2" y="11" width="12" height="3" fill="#eab308"/>
        <rect x="4" y="10" width="8" height="2" fill="#fef9c3"/>
      `, size);
    case 'skill_paladin_ret':
      return pxSvg(`
        <rect x="1" y="3" width="4" height="7" fill="#facc15"/>
        <rect x="11" y="3" width="4" height="7" fill="#facc15"/>
        <rect x="3" y="5" width="3" height="6" fill="#fef08a"/>
        <rect x="10" y="5" width="3" height="6" fill="#fef08a"/>
        <rect x="7" y="2" width="2" height="12" fill="#ffffff"/>
        <rect x="5" y="6" width="6" height="2" fill="#f472b6"/>
      `, size);
    case 'skill_paladin_prot':
      return pxSvg(`
        <path d="M3 2h10v6l-5 6-5-6z" fill="#2563eb"/>
        <path d="M5 4h6v3l-3 4-3-4z" fill="#facc15"/>
        <rect x="7" y="5" width="2" height="4" fill="#ffffff"/>
        <rect x="1" y="5" width="2" height="2" fill="#93c5fd"/>
        <rect x="13" y="5" width="2" height="2" fill="#93c5fd"/>
      `, size);
    case 'skill_paladin_holy':
      return pxSvg(`
        <rect x="5" y="1" width="6" height="14" fill="#fef08a"/>
        <rect x="7" y="1" width="2" height="14" fill="#ffffff"/>
        <rect x="2" y="6" width="12" height="3" fill="#facc15"/>
        <rect x="4" y="12" width="8" height="2" fill="#4ade80"/>
      `, size);

    /* ==================== SHAMAN ==================== */
    case 'skill_shaman_totem':
      return pxSvg(`
        <rect x="5" y="2" width="6" height="3" fill="#38bdf8"/>
        <rect x="6" y="5" width="4" height="8" fill="#78350f"/>
        <rect x="5" y="7" width="6" height="2" fill="#67e8f9"/>
        <rect x="4" y="12" width="8" height="2" fill="#451a03"/>
        <rect x="2" y="3" width="2" height="3" fill="#bae6fd"/>
        <rect x="12" y="3" width="2" height="3" fill="#bae6fd"/>
      `, size);
    case 'skill_shaman_ele':
      return pxSvg(`
        <rect x="8" y="1" width="4" height="3" fill="#bae6fd"/>
        <rect x="6" y="4" width="4" height="3" fill="#38bdf8"/>
        <rect x="4" y="7" width="8" height="2" fill="#ffffff"/>
        <rect x="7" y="9" width="4" height="3" fill="#38bdf8"/>
        <rect x="5" y="12" width="4" height="3" fill="#0ea5e9"/>
      `, size);
    case 'skill_shaman_enh':
      return pxSvg(`
        <rect x="2" y="3" width="5" height="6" fill="#fb923c"/>
        <rect x="9" y="3" width="5" height="6" fill="#38bdf8"/>
        <rect x="3" y="5" width="2" height="2" fill="#fef08a"/>
        <rect x="11" y="5" width="2" height="2" fill="#ffffff"/>
        <rect x="4" y="10" width="8" height="3" fill="#f97316"/>
        <rect x="6" y="11" width="4" height="2" fill="#fef08a"/>
      `, size);
    case 'skill_shaman_resto':
      return pxSvg(`
        <rect x="6" y="2" width="4" height="3" fill="#5eead4"/>
        <rect x="5" y="5" width="6" height="6" fill="#0d9488"/>
        <rect x="7" y="6" width="2" height="4" fill="#ccfbf1"/>
        <rect x="2" y="11" width="12" height="3" fill="#2dd4bf"/>
        <rect x="4" y="12" width="8" height="1" fill="#ffffff"/>
      `, size);

    /* ==================== DRUID ==================== */
    case 'skill_druid_starfall':
      return pxSvg(`
        <rect x="7" y="1" width="2" height="8" fill="#fef08a"/>
        <rect x="4" y="4" width="8" height="2" fill="#facc15"/>
        <rect x="2" y="9" width="4" height="4" fill="#93c5fd"/>
        <rect x="10" y="9" width="4" height="4" fill="#fb923c"/>
        <rect x="7" y="11" width="2" height="3" fill="#ffffff"/>
      `, size);
    case 'skill_druid_bal':
      return pxSvg(`
        <rect x="4" y="1" width="8" height="3" fill="#fb923c"/>
        <rect x="5" y="4" width="6" height="11" fill="#f59e0b"/>
        <rect x="7" y="3" width="2" height="12" fill="#fef9c3"/>
        <rect x="2" y="6" width="2" height="2" fill="#93c5fd"/>
        <rect x="12" y="9" width="2" height="2" fill="#93c5fd"/>
      `, size);
    case 'skill_druid_feral':
      return pxSvg(`
        <rect x="2" y="2" width="2" height="6" fill="#ef4444"/>
        <rect x="4" y="6" width="2" height="6" fill="#f97316"/>
        <rect x="7" y="1" width="2" height="7" fill="#fef08a"/>
        <rect x="9" y="6" width="2" height="7" fill="#ef4444"/>
        <rect x="12" y="2" width="2" height="6" fill="#fb923c"/>
      `, size);
    case 'skill_druid_resto':
      return pxSvg(`
        <rect x="3" y="3" width="4" height="4" fill="#4ade80"/>
        <rect x="9" y="3" width="4" height="4" fill="#22c55e"/>
        <rect x="6" y="2" width="4" height="5" fill="#86efac"/>
        <rect x="7" y="7" width="2" height="7" fill="#15803d"/>
        <rect x="3" y="11" width="10" height="2" fill="#4ade80"/>
        <rect x="5" y="13" width="6" height="2" fill="#166534"/>
      `, size);

    /* ==================== KAGE ==================== */
    case 'skill_kage_clone':
      return pxSvg(`
        <rect x="3" y="3" width="4" height="4" fill="#9f1239"/>
        <rect x="9" y="3" width="4" height="4" fill="#e11d48"/>
        <rect x="4" y="5" width="2" height="1" fill="#fef08a"/>
        <rect x="10" y="5" width="2" height="1" fill="#ffffff"/>
        <rect x="2" y="8" width="5" height="6" fill="#4c0519"/>
        <rect x="9" y="8" width="5" height="6" fill="#be123c"/>
      `, size);
    case 'skill_kage_ronin':
      return pxSvg(`
        <rect x="2" y="2" width="3" height="3" fill="#fda4af"/>
        <rect x="5" y="5" width="3" height="3" fill="#ffffff"/>
        <rect x="8" y="8" width="3" height="3" fill="#e11d48"/>
        <rect x="11" y="11" width="3" height="3" fill="#be123c"/>
        <rect x="11" y="2" width="3" height="3" fill="#e11d48"/>
        <rect x="2" y="11" width="3" height="3" fill="#e11d48"/>
      `, size);
    case 'skill_kage_void':
      return pxSvg(`
        <rect x="2" y="3" width="4" height="8" fill="#7e22ce"/>
        <rect x="10" y="3" width="4" height="8" fill="#7e22ce"/>
        <rect x="6" y="2" width="4" height="12" fill="#c084fc"/>
        <rect x="7" y="5" width="2" height="2" fill="#ffffff"/>
        <rect x="3" y="5" width="2" height="2" fill="#e879f9"/>
        <rect x="11" y="5" width="2" height="2" fill="#e879f9"/>
      `, size);
    case 'skill_kage_blood':
      return pxSvg(`
        <rect x="6" y="1" width="4" height="4" fill="#f43f5e"/>
        <rect x="1" y="6" width="4" height="4" fill="#e11d48"/>
        <rect x="11" y="6" width="4" height="4" fill="#e11d48"/>
        <rect x="6" y="11" width="4" height="4" fill="#f43f5e"/>
        <rect x="5" y="5" width="6" height="6" fill="#fda4af"/>
        <rect x="7" y="7" width="2" height="2" fill="#ffffff"/>
      `, size);

    default:
      return pxSvg(`
        <rect x="7" y="2" width="2" height="12" fill="${accent}"/>
        <rect x="2" y="7" width="12" height="2" fill="${accent}"/>
        <rect x="5" y="5" width="6" height="6" fill="#fef08a"/>
      `, size);
  }
}
