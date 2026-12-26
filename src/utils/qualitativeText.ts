import type {
  ConsumableId,
  ItemEffects,
  RelicItemDef,
  TrinketId,
  WorldBuffId,
} from '../types/game';

export interface StatToken {
  label: string;
  kind: 'pos' | 'neg' | 'mech';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Converts structured ItemEffects into clean "+STAT" / "-STAT" tokens
 * plus special mechanic tags, with zero raw numbers or percentages.
 */
export function buildEffectsTokens(
  eff: ItemEffects | undefined,
  opts?: { oldGodCost?: boolean }
): StatToken[] {
  if (!eff) return [];
  const tokens: StatToken[] = [];

  // Positive / negative stat tokens first (always "+STAT" or "-STAT")
  const powerDelta = (eff.damageFlat ?? 0) + ((eff.damageMult ?? 1) - 1);
  if (powerDelta > 0.001) tokens.push({ label: '+POWER', kind: 'pos' });
  else if (powerDelta < -0.001) tokens.push({ label: '-POWER', kind: 'neg' });

  if (eff.fireDelayMult !== undefined) {
    if (eff.fireDelayMult < 0.999) tokens.push({ label: '+CAST SPEED', kind: 'pos' });
    else if (eff.fireDelayMult > 1.001) tokens.push({ label: '-CAST SPEED', kind: 'neg' });
  }

  if (eff.critChance && eff.critChance > 0) tokens.push({ label: '+CRIT', kind: 'pos' });

  if (eff.moveSpeedFlat && eff.moveSpeedFlat > 0) tokens.push({ label: '+MOVE SPEED', kind: 'pos' });
  else if (eff.moveSpeedFlat && eff.moveSpeedFlat < 0) tokens.push({ label: '-MOVE SPEED', kind: 'neg' });

  if (eff.rangeFlat && eff.rangeFlat > 0) tokens.push({ label: '+RANGE', kind: 'pos' });
  else if (eff.rangeFlat && eff.rangeFlat < 0) tokens.push({ label: '-RANGE', kind: 'neg' });

  if (eff.maxHearts && eff.maxHearts > 0) tokens.push({ label: '+MAX HEALTH', kind: 'pos' });
  else if (eff.maxHearts && eff.maxHearts < 0) tokens.push({ label: '-MAX HEALTH', kind: 'neg' });

  if (eff.healHearts && eff.healHearts > 0) tokens.push({ label: '+HEAL', kind: 'pos' });
  if (eff.soulHearts && eff.soulHearts > 0) tokens.push({ label: '+SHIELD', kind: 'pos' });

  if (eff.cooldownMult !== undefined) {
    if (eff.cooldownMult < 0.999) tokens.push({ label: '-COOLDOWN', kind: 'pos' });
    else if (eff.cooldownMult > 1.001) tokens.push({ label: '+COOLDOWN', kind: 'neg' });
  }

  if (eff.projectileScale && eff.projectileScale > 0) tokens.push({ label: '+SHOT SIZE', kind: 'pos' });
  if (eff.petDamageBonus && eff.petDamageBonus > 0) tokens.push({ label: '+PET POWER', kind: 'pos' });
  if (eff.resourceGainBonus && eff.resourceGainBonus > 0) tokens.push({ label: '+RESOURCE GAIN', kind: 'pos' });
  if (eff.bonusBombs && eff.bonusBombs > 0) tokens.push({ label: '+BOMBS', kind: 'pos' });
  if (eff.bonusRerolls && eff.bonusRerolls > 0) tokens.push({ label: '+REROLL', kind: 'pos' });

  // Drawbacks explicitly highlighted in RED
  if (eff.glassCannon) {
    if (!tokens.some((t) => t.label === '+POWER')) tokens.push({ label: '+POWER', kind: 'pos' });
    tokens.push({ label: '-MAX HEALTH', kind: 'neg' });
  }
  if (opts?.oldGodCost && !tokens.some((t) => t.label === '-MAX HEALTH')) {
    tokens.push({ label: '-MAX HEALTH', kind: 'neg' });
  }

  // Special non-numeric mechanics
  if (eff.extraShots && eff.extraShots > 0) tokens.push({ label: eff.extraShots > 1 ? 'Multi-Shot' : 'Twin Shot', kind: 'mech' });
  if (eff.spreadShots && eff.spreadShots > 0) tokens.push({ label: 'Spread Shot', kind: 'mech' });
  if (eff.pierce) tokens.push({ label: 'Piercing', kind: 'mech' });
  if (eff.homing) tokens.push({ label: 'Homing', kind: 'mech' });
  if (eff.bounce) tokens.push({ label: 'Ricochet', kind: 'mech' });
  if (eff.chainLightning) tokens.push({ label: 'Chain Lightning', kind: 'mech' });
  if (eff.splitOnHit) tokens.push({ label: 'Split Shards', kind: 'mech' });
  if (eff.explosiveShots) tokens.push({ label: 'Explosive Shots', kind: 'mech' });
  if (eff.doubleCastChance && eff.doubleCastChance > 0) tokens.push({ label: 'Echo Cast', kind: 'mech' });
  if (eff.burn) tokens.push({ label: 'Burn DoT', kind: 'mech' });
  if (eff.chill) tokens.push({ label: 'Frost Chill', kind: 'mech' });
  if (eff.freezeOnCrit) tokens.push({ label: 'Freeze on Crit', kind: 'mech' });
  if (eff.lifesteal) tokens.push({ label: 'Lifesteal', kind: 'mech' });
  if (eff.vampiricNova) tokens.push({ label: 'Blood Nova', kind: 'mech' });
  if (eff.poisonCloud) tokens.push({ label: 'Plague Cloud', kind: 'mech' });
  if (eff.orbitingBlades) tokens.push({ label: 'Orbiting Blades', kind: 'mech' });
  if (eff.orbitalWisp) tokens.push({ label: 'Holy Wisp', kind: 'mech' });
  if (eff.thornsNova) tokens.push({ label: 'Thorns Nova', kind: 'mech' });
  if (eff.dashShockwave) tokens.push({ label: 'Dash Shockwave', kind: 'mech' });
  if (eff.executeBonus) tokens.push({ label: 'Boss Execute', kind: 'mech' });
  if (eff.berserkLowHp) tokens.push({ label: 'Low-HP Berserk', kind: 'mech' });
  if (eff.backstabCrit) tokens.push({ label: 'Flank Crit', kind: 'mech' });
  if (eff.coinPower) tokens.push({ label: 'Gold Scales Power', kind: 'mech' });
  if (eff.soulMagnet) tokens.push({ label: 'Soul Magnet', kind: 'mech' });
  if (eff.cheatDeath) tokens.push({ label: 'Cheat-Death Revive', kind: 'mech' });

  return tokens;
}

export function formatEffectsQualitative(
  eff: ItemEffects | undefined,
  opts?: { prefix?: string; oldGodCost?: boolean }
): string {
  const tokens = buildEffectsTokens(eff, { oldGodCost: opts?.oldGodCost });
  const body = tokens.length > 0 ? tokens.map((t) => t.label).join(' · ') : 'Passive Relic Bonus';
  return opts?.prefix ? `${opts.prefix}${body}` : body;
}

export function formatRelicHoverText(relic: RelicItemDef): string {
  return formatEffectsQualitative(relic.effects, {
    prefix: relic.pool === 'old_god' ? 'Blood Pact · ' : undefined,
    oldGodCost: relic.pool === 'old_god',
  });
}

export function renderStatTokensHtml(tokens: StatToken[]): string {
  if (tokens.length === 0) return '<span class="stat-tok stat-mech">Passive Bonus</span>';
  return `<span class="stat-tok-list">${tokens
    .map((t) => `<span class="stat-tok stat-${t.kind}">${escapeHtml(t.label)}</span>`)
    .join('')}</span>`;
}

export function renderEffectsHtml(
  eff: ItemEffects | undefined,
  opts?: { oldGodCost?: boolean }
): string {
  return renderStatTokensHtml(buildEffectsTokens(eff, opts));
}

/**
 * Renders any qualitative description string with automatic green (+STAT / -COOLDOWN)
 * and red (-STAT / +COOLDOWN) color-coded pills!
 */
export function renderQualitativeHtml(raw: string): string {
  if (!raw) return '';
  const segments = raw.split(/\s*·\s*/).filter(Boolean);
  if (segments.length === 0) return escapeHtml(raw);

  // If the string looks like a list of "·"-delimited tokens/phrases, render clean pill tokens
  const htmlParts = segments.map((seg) => {
    const trimmed = seg.trim();
    const upper = trimmed.toUpperCase();
    if (/^\+[A-Z][A-Z /'-]*$/.test(upper)) {
      const isBad = upper === '+COOLDOWN';
      return `<span class="stat-tok ${isBad ? 'stat-neg' : 'stat-pos'}">${escapeHtml(upper)}</span>`;
    }
    if (/^-[A-Z][A-Z /'-]*$/.test(upper)) {
      const isGood = upper === '-COOLDOWN';
      return `<span class="stat-tok ${isGood ? 'stat-pos' : 'stat-neg'}">${escapeHtml(upper)}</span>`;
    }
    // Inline highlight any embedded +STAT / -STAT inside prose phrases
    const highlighted = escapeHtml(trimmed).replace(
      /([+-](?:MAX HEALTH|CAST SPEED|MOVE SPEED|SHOT SIZE|PET POWER|RESOURCE GAIN|COOLDOWN|POWER|CRIT|RANGE|SHIELD|HEAL|HEALTH|BOMBS|REROLL|GOLD))\b/gi,
      (match) => {
        const up = match.toUpperCase();
        const isPos = (up.startsWith('+') && up !== '+COOLDOWN') || up === '-COOLDOWN';
        return `<span class="stat-inline ${isPos ? 'stat-pos' : 'stat-neg'}">${up}</span>`;
      }
    );
    return `<span class="stat-tok stat-mech">${highlighted}</span>`;
  });

  return `<span class="stat-tok-list">${htmlParts.join('')}</span>`;
}

export const CONSUMABLE_QUALITATIVE: Record<ConsumableId, string> = {
  flask_titans: '+SHIELD · +POWER · Floor Buff',
  free_action: '+MOVE SPEED · +CAST SPEED · Slow Immunity',
  greater_prot: 'Elemental Barrier (Absorbs Hits)',
  swiftness_pot: '+MOVE SPEED · +CAST SPEED · Reset Cooldown',
  soulstone_revive: 'Cheat-Death Revive · +HEAL',
  mighty_rage: '+POWER · +CRIT · Berserk Surge',
  lip_invuln: 'Temporary Invulnerability · Clears Enemy Shots',
  sapper_charge: 'Fiery Blast · Cracks Secret Walls · Clears Shots',
  noggenfogger: 'Random Elixir · +MOVE SPEED / +CRIT / +SHIELD',
  mongoose_elixir: '+CRIT · +MOVE SPEED · Floor Buff',
};

export const WORLD_BUFF_QUALITATIVE: Record<WorldBuffId, string> = {
  dragonslayer: '+CRIT · +POWER · World Buff',
  songflower: '+CAST SPEED · +POWER · +MOVE SPEED · World Buff',
  warchief: '+CAST SPEED · -COOLDOWN · World Buff',
  zandalar: '+POWER · +CRIT · +MOVE SPEED · World Buff',
};

export const TRINKET_QUALITATIVE: Record<TrinketId, string> = {
  polymorph: 'Transforms nearby enemies into harmless sheep',
  tidal_charm: 'Freezing surge stuns & chills every enemy in room',
  hearthstone: 'Warps to Entrance · +HEAL',
  vanish_powder: 'Invulnerability · +MOVE SPEED',
  giant_growth: '+POWER · +SHOT SIZE',
  goblin_mortar: 'Calls explosive artillery shells onto enemies',
  shrink_ray: 'Shrinks non-boss foes, weakening & chilling them',
  peasant_bell: 'Summons loyal Barov Peasant fighters',
  skull_doom: '-HEALTH · +MOVE SPEED · +CAST SPEED · Fire Bursts',
  six_demon_bag: 'Fire, Frost, Chain Lightning & Whirlwind storm',
  arena_master: 'Clears all enemy shots · +SHIELD',
  linken_boomerang: 'Piercing golden boomerangs that stun & shred',
};
