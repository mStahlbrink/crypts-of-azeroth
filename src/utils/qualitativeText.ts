import type {
  ConsumableId,
  FamiliarKind,
  ItemEffects,
  OrbitalKind,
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

const FAMILIAR_DESCRIPTIONS: Record<FamiliarKind, string> = {
  shooter_bolt: 'Companion follower that fires bolts alongside your attacks.',
  shooter_heavy: 'Companion follower that fires heavy, high-damage shots when you attack.',
  shooter_homing: 'Companion follower that fires purple homing shots at nearby foes.',
  shooter_laser: 'Companion follower that fires instant piercing red lasers when you shoot.',
  shooter_spectral: 'Companion follower that fires spectral bolts that pass through rocks & walls.',
  shooter_twin: 'Companion follower that fires twin split bolts whenever you attack.',
  shooter_rainbow: 'Companion follower that fires random status-effect shots (chill, burn, fear, homing).',
  shooter_brim: 'Companion follower that unleashes piercing Fel Brimstone beams when you attack.',
  shooter_demon: 'Autonomous companion that automatically shoots at nearby enemies on its own.',
  shooter_mirror: 'Mirror companion that copies your exact attack modifiers & weapon overrides.',
  shooter_rotten: 'Companion follower that spawns homing attack scarabs whenever you shoot.',
  chaser_haunt: 'Spectral companion that floats ahead and hunts down nearby enemies.',
  chaser_leech: 'Hungry companion that charges into foes and heals you on kills.',
  chaser_gemini: 'Tethered companion that lunges at enemies close to you.',
  chaser_peeper: 'Bouncing eyeball companion that ricochets around the room damaging foes.',
  chaser_spider: 'Spiderling companion that skitters across the room and poisons enemies.',
  stomp_leg: 'Periodically stomps down on enemies in the room, crushing foes and rocks.',
  creep_trail: 'Companion follower that leaves damaging toxic creep behind it in combat.',
  decoy_bag: 'Bouncing companion that distracts enemies and blocks incoming danger.',
  blocker_dry: 'Companion that blocks enemy shots and can trigger a room-wide blast when struck.',
  bum_coin: 'Picks up loose coins on the floor and rewards you with hearts or bombs.',
  bum_dark: 'Picks up spare Red Hearts and converts them into protective Soul Shields.',
  bum_key: 'Gathers spare pickups and rewards you with bonus supplies.',
  drop_heart: 'Companion follower that drops a Red Heart every 2 cleared rooms.',
  drop_soul: 'Companion follower that drops a protective Soul Heart every 4 cleared rooms.',
  drop_sack: 'Companion follower that drops a random coin, bomb, or heart every 3 cleared rooms.',
  drop_bomb: 'Companion follower that drops a fresh Sapper Bomb every 2 cleared rooms.',
  drop_battery: 'Companion follower that helps recharge your [E] Active Item faster.',
  drop_rune: 'Companion follower that grants bonus consumables and arcane supplies.',
  turret_smart_fly: 'Guard companion that stays close until you take damage, then relentlessly chases enemies.',
};

const ORBITAL_DESCRIPTIONS: Record<OrbitalKind, string> = {
  cube_meat: 'Orbiting guardian that blocks enemy shots and damages enemies on contact.',
  bandages: 'Orbiting protective wrap that intercepts enemy shots and hurts nearby foes.',
  guardian_angel: 'Holy orbital that blocks incoming enemy shots and speeds up your other orbitals.',
  distant_fly: 'Wide-orbiting attack fly that slices through enemies at medium range.',
  forever_fly: 'Outer-ring attack fly that orbits far out, shredding enemies as you kite.',
  halo_flies: 'Protective ring of orbiting flies that intercept enemy shots around you.',
  sac_dagger: 'Fast, razor-sharp orbiting dagger that deals heavy contact damage to enemies.',
  big_fan: 'Large, slow orbiting shield that reliably blocks enemy projectiles.',
  best_bud: 'Protective orbital that wakes up when you are hurt and shreds nearby foes.',
  guillotine: 'Orbiting spectral blade that deals heavy contact damage and boosts your Power.',
  psy_wisp: 'Autonomous arcane wisp that intercepts enemy shots and reflects them back as homing bolts.',
  peeper_eye: 'Orbiting watcher eye that deals steady contact damage around you.',
};

const BOMB_MOD_DESCRIPTIONS: Record<NonNullable<ItemEffects['bombMod']>, string> = {
  homing: 'Your bombs actively chase down nearby enemies before detonating.',
  poison: 'Your bombs leave lingering toxic poison clouds on detonation.',
  burn: 'Your bombs ignite the ground in searing flames and burn enemies.',
  mega: 'Your bombs become massive blast-radius mega-explosives.',
  butt: 'Your bombs release a toxic shockwave that damages and knocks back the whole room.',
  remote: 'Your bombs detonate with improved timing and blast power.',
  sad: 'Your bombs burst into a radial volley of your own weapon shots on detonation.',
  scatter: 'Your bombs split into mini cluster-bombs after exploding.',
};

const BATTERY_MOD_DESCRIPTIONS: Record<NonNullable<ItemEffects['batteryMod']>, string> = {
  '9volt': 'Restores 1 charge bar immediately after using your [E] Active Item.',
  car_battery: 'Your [E] Active Item charges twice as fast on room clears.',
  charged_baby: 'Bonus charge synergy for keeping your [E] Active Item ready.',
  aaa: 'Reduces the rooms needed to recharge your [E] Active Item.',
  habit: 'Taking damage recharges your [E] Active Item.',
  sharp_plug: 'Allows recharging your [E] Active Item even in tight boss fights.',
};

const REVIVE_DESCRIPTIONS: Record<NonNullable<ItemEffects['reviveKind']>, string> = {
  '1up': 'Extra Life: revives you at full Red Hearts if you suffer a fatal blow.',
  ankh: 'Extra Life: revives you with protective Soul Shields on fatal damage.',
  guppy_collar: 'Grants a chance to survive fatal damage and revive automatically.',
  lazarus: 'Extra Life: revives you stronger with bonus Power on fatal damage.',
  judas_shadow: 'Extra Life: revives you as a dark shadow with huge Power & Dark Shields.',
};

const ON_HIT_DESCRIPTIONS: Record<NonNullable<ItemEffects['onHitBurst']>, string> = {
  blood_tears: 'Taking damage sprays a radial burst of crimson shots around you.',
  spiders: 'Taking damage spawns homing attack spiders to avenge you.',
  flies: 'Taking damage releases homing attack scarabs.',
  coins: 'Taking damage drops extra gold coins onto the floor.',
  hearts: 'Taking damage has a chance to drop a protective Soul Heart.',
  necro: 'Taking damage blasts every enemy in the room with dark necrotic damage.',
  shield: 'Dropping to low health triggers a temporary Divine Invulnerability Shield.',
  rage: 'Taking damage surges your attack Power for the rest of the room.',
  fart: 'Taking damage blasts a toxic poison cloud around you.',
  beams: 'Taking damage calls down holy beams onto nearby enemies.',
};

const COMPASS_DESCRIPTIONS: Record<NonNullable<ItemEffects['compassReveal']>, string> = {
  layout: 'Reveals the entire floor layout on your minimap.',
  icons: 'Reveals the locations of special rooms (Shop, Vault, Boss) on your minimap.',
  secrets: 'Reveals hidden Secret Rooms on your minimap.',
  all: 'Reveals the full floor map, all special room icons, and Secret Rooms.',
};

/**
 * Pure "+STAT" / "-STAT" pill tokens ONLY (green for buffs, red for drawbacks).
 * Zero raw numbers or percentages, zero vague mechanic filler tags.
 */
export function buildStatOnlyTokens(
  eff: ItemEffects | undefined,
  opts?: { oldGodCost?: boolean }
): StatToken[] {
  if (!eff) return [];
  const tokens: StatToken[] = [];

  const powerDelta =
    (eff.damageFlat ?? 0) + ((eff.damageMult ?? 1) - 1) + ((eff.damageScaleMult ?? 1) - 1);
  if (eff.polyphemus) {
    tokens.push({ label: '+POWER', kind: 'pos' });
    tokens.push({ label: '+SHOT SIZE', kind: 'pos' });
    tokens.push({ label: '-CAST SPEED', kind: 'neg' });
  } else if (eff.soyMilk) {
    tokens.push({ label: '+CAST SPEED', kind: 'pos' });
    tokens.push({ label: '-POWER', kind: 'neg' });
  } else {
    if (powerDelta > 0.001) tokens.push({ label: '+POWER', kind: 'pos' });
    else if (powerDelta < -0.001) tokens.push({ label: '-POWER', kind: 'neg' });
  }

  if (eff.fireDelayMult !== undefined || eff.fireDelayFlat !== undefined) {
    const faster = (eff.fireDelayMult ?? 1) < 0.999 || (eff.fireDelayFlat ?? 0) < -0.001;
    const slower = (eff.fireDelayMult ?? 1) > 1.001 || (eff.fireDelayFlat ?? 0) > 0.001;
    if (faster && !tokens.some((t) => t.label === '+CAST SPEED')) {
      tokens.push({ label: '+CAST SPEED', kind: 'pos' });
    } else if (slower && !tokens.some((t) => t.label === '-CAST SPEED')) {
      tokens.push({ label: '-CAST SPEED', kind: 'neg' });
    }
  }

  if ((eff.critChance && eff.critChance > 0) || (eff.luckFlat && eff.luckFlat > 0)) {
    tokens.push({ label: '+CRIT', kind: 'pos' });
  }
  if (eff.luckFlat && eff.luckFlat > 0) tokens.push({ label: '+LUCK', kind: 'pos' });
  else if (eff.luckFlat && eff.luckFlat < 0) tokens.push({ label: '-LUCK', kind: 'neg' });

  if (eff.shotSpeedMult && eff.shotSpeedMult > 1.02) tokens.push({ label: '+SHOT SPEED', kind: 'pos' });
  else if (eff.shotSpeedMult && eff.shotSpeedMult < 0.98) tokens.push({ label: '-SHOT SPEED', kind: 'neg' });

  if (eff.moveSpeedFlat && eff.moveSpeedFlat > 0) tokens.push({ label: '+MOVE SPEED', kind: 'pos' });
  else if (eff.moveSpeedFlat && eff.moveSpeedFlat < 0) tokens.push({ label: '-MOVE SPEED', kind: 'neg' });

  if (eff.rangeFlat && eff.rangeFlat > 0) tokens.push({ label: '+RANGE', kind: 'pos' });
  else if (eff.rangeFlat && eff.rangeFlat < 0) tokens.push({ label: '-RANGE', kind: 'neg' });

  if (eff.maxHearts && eff.maxHearts > 0) tokens.push({ label: '+MAX HEALTH', kind: 'pos' });
  else if (eff.maxHearts && eff.maxHearts < 0) tokens.push({ label: '-MAX HEALTH', kind: 'neg' });

  if (eff.healHearts && eff.healHearts > 0) tokens.push({ label: '+HEAL', kind: 'pos' });
  if (eff.soulHearts && eff.soulHearts > 0) tokens.push({ label: '+SHIELD', kind: 'pos' });
  if (eff.blackHearts && eff.blackHearts > 0) tokens.push({ label: '+DARK SHIELD', kind: 'pos' });
  if (eff.bonusGold && eff.bonusGold > 0) tokens.push({ label: '+GOLD', kind: 'pos' });

  if (eff.cooldownMult !== undefined) {
    if (eff.cooldownMult < 0.999) tokens.push({ label: '-COOLDOWN', kind: 'pos' });
    else if (eff.cooldownMult > 1.001) tokens.push({ label: '+COOLDOWN', kind: 'neg' });
  }

  if (eff.projectileScale && eff.projectileScale > 0 && !tokens.some((t) => t.label === '+SHOT SIZE')) {
    tokens.push({ label: '+SHOT SIZE', kind: 'pos' });
  }
  if (eff.petDamageBonus && eff.petDamageBonus > 0) tokens.push({ label: '+PET POWER', kind: 'pos' });
  if (eff.resourceGainBonus && eff.resourceGainBonus > 0) tokens.push({ label: '+RESOURCE GAIN', kind: 'pos' });
  if (eff.bonusBombs && eff.bonusBombs > 0) tokens.push({ label: '+BOMBS', kind: 'pos' });
  if (eff.bonusRerolls && eff.bonusRerolls > 0) tokens.push({ label: '+REROLL', kind: 'pos' });

  if (eff.glassCannon) {
    if (!tokens.some((t) => t.label === '+POWER')) tokens.push({ label: '+POWER', kind: 'pos' });
    if (!tokens.some((t) => t.label === '-MAX HEALTH')) tokens.push({ label: '-MAX HEALTH', kind: 'neg' });
  }
  if (eff.nineLives && !tokens.some((t) => t.label === '-MAX HEALTH')) {
    tokens.push({ label: '-MAX HEALTH', kind: 'neg' });
  }
  if (opts?.oldGodCost && !tokens.some((t) => t.label === '-MAX HEALTH')) {
    tokens.push({ label: '-MAX HEALTH', kind: 'neg' });
  }

  return tokens;
}

/**
 * Plain-English bullet explanations of what an item's special mechanics, companions,
 * orbitals, weapon overrides, or active usage ACTUALLY do — easy to read at a glance!
 */
export function buildPlainMechanicDetails(
  eff: ItemEffects | undefined,
  relic?: RelicItemDef
): string[] {
  const lines: string[] = [];

  if (relic?.itemType === 'active' && relic.activeUsage) {
    lines.push(relic.activeUsage);
  }
  if (!eff) return lines;

  // Companions & Orbitals first (so players immediately know what a pet item does!)
  if (eff.familiarId && FAMILIAR_DESCRIPTIONS[eff.familiarId]) {
    lines.push(FAMILIAR_DESCRIPTIONS[eff.familiarId]);
  }
  if (eff.orbitalId && ORBITAL_DESCRIPTIONS[eff.orbitalId]) {
    lines.push(ORBITAL_DESCRIPTIONS[eff.orbitalId]);
  }

  // Structural Weapon Overrides
  if (eff.felBeam) lines.push('Replaces shots with a piercing Fel Brimstone beam across the room.');
  if (eff.techLaser) lines.push('Fires instant piercing arcane laser beams across the room.');
  if (eff.momKnife) lines.push('Launches a massive piercing cleaver that boomerangs back to you.');
  if (eff.drFetus) lines.push('Fires live explosive bombs instead of regular shots.');
  if (eff.epicFetus) lines.push('Calls down high-damage explosive airstrikes onto your target.');
  if (eff.ludovico) lines.push('Turns your attack into a single giant orb you steer freely around the room.');
  if (eff.monstroLung) lines.push('Blasts a chaotic shotgun spray of projectiles all at once.');
  if (eff.ipecac) lines.push('Fires explosive poison globs that detonate on impact.');
  if (eff.chocolateMilk) lines.push('Shots grow much stronger when fired with deliberate rhythm.');
  if (eff.cursedEye) lines.push('Fires rapid multi-shot bursts with each attack.');
  if (eff.deathsTouch) lines.push('Turns attacks into huge piercing death scythes.');
  if (eff.arcaneRing) lines.push('Attacks expand into a piercing arcane ring around your hero.');
  if (eff.lobbedCluster) lines.push('Shots burst into exploding mini-shards on impact.');
  if (eff.radiantHalo) lines.push('Every shot carries a glowing holy aura that burns nearby enemies.');
  if (eff.polyphemus) lines.push('Fires giant piercing boulders; excess overkill damage carries through enemies.');
  if (eff.soyMilk) lines.push('Fires an extreme machine-gun stream of fast low-damage shots.');
  if (eff.quadShot) lines.push('Fires 4 parallel shots with every attack.');
  else if (eff.tripleShot) lines.push('Fires 3 spread shots with every attack.');
  else if (eff.twentyTwenty) lines.push('Fires 2 parallel shots with every attack (no fire-rate penalty).');
  if (eff.conjoinedVolley) lines.push('Fires 3 shots in a wide spread on every attack.');
  if (eff.extraShots && eff.extraShots > 0) {
    lines.push(eff.extraShots > 1 ? 'Adds multiple extra projectiles to every attack.' : 'Fires an extra twin projectile with every attack.');
  }
  if (eff.spreadShots && eff.spreadShots > 0) lines.push('Adds angled flanking spread shots to every attack.');

  // Shot Physics & Conditional Power Scaling
  if (eff.spectralShots) lines.push('Shots pass straight through rocks, pillars, and obstacles.');
  if (eff.pierce) lines.push('Shots pierce straight through enemies to hit foes behind them.');
  if (eff.homing) lines.push('Shots curve automatically to seek out nearby enemies.');
  if (eff.bounce) lines.push('Shots ricochet off dungeon walls and obstacles.');
  if (eff.continuum) lines.push('Shots wrap around the room walls and pass through obstacles.');
  if (eff.boomerangShots) lines.push('Shots arc outward and curve back toward you.');
  if (eff.orbitalShots) lines.push('Shots swirl in an expanding spiral orbit around your hero.');
  if (eff.antiGravity) lines.push('Shots briefly hover in mid-air before darting forward.');
  if (eff.tractorBeam) lines.push('Locks all spread shots into a focused straight laser-beam line.');
  if (eff.flatStone) lines.push('Shots skip across the floor, pulsing splash waves on each bounce.');
  if (eff.chainLightning) lines.push('Hits arc chain lightning to nearby enemies.');
  if (eff.splitOnHit) lines.push('Shots shatter into extra shards on impact.');
  if (eff.explosiveShots) lines.push('Shots detonate on impact for splash damage.');
  if (eff.doubleCastChance && eff.doubleCastChance > 0) lines.push('Chance to echo-fire a bonus duplicate shot on every attack.');
  if (eff.threeDollarBill) lines.push('Grants a random bonus tear effect (homing, bounce, burn, chill) every room.');
  if (eff.proptosis) lines.push('Deals massive bonus damage at close range; fades over distance.');
  if (eff.lumpOfCoal) lines.push('Shots grow larger and hit harder the farther they travel.');
  if (eff.deadEye) lines.push('Consecutive hits ramp up your damage until you miss.');
  if (eff.epiphora) lines.push('Firing continuously ramps up your attack speed.');
  if (eff.crownOfLight) lines.push('Doubles your attack Power while you are at full Red Hearts.');
  if (eff.burn) lines.push('Ignites enemies with burning damage over time.');
  if (eff.chill) lines.push('Chills enemies, slowing their movement & attacks.');
  if (eff.freezeOnCrit) lines.push('Critical hits freeze enemies solid in place.');
  if (eff.fearShots) lines.push('Chance to fear enemies, forcing them to flee from you.');
  if (eff.charmShots) lines.push('Chance to charm enemies so they briefly fight for you.');
  if (eff.knockbackUp) lines.push('Heavy knockback pushes enemies far back on hit.');

  // Defensive, Utility & Rule-Breaker Mechanics
  if (eff.flight) lines.push('Grants Flight: glide freely over pits, rocks, and floor spikes.');
  if (eff.roomShield) lines.push('Absorbs the first hit you take in every room (Holy Mantle).');
  if (eff.wafer) lines.push('Reduces all incoming damage to at most half a heart.');
  if (eff.trinityShield) lines.push('Front-facing golden shield blocks enemy bullets in front of you.');
  if (eff.infamyBlock) lines.push('Chance to completely negate incoming hits.');
  if (eff.bulletDeflectWisp) lines.push('An autonomous arcane wisp deflects enemy shots back at foes.');
  if (eff.mirrorFamiliar) lines.push('Summons a shadow companion that mirrors your shots.');
  if (eff.hostHat) lines.push('Grants complete immunity to all explosions & blast damage.');
  if (eff.pyromaniac) lines.push('All explosions heal your Red Hearts instead of hurting you.');
  if (eff.gnawedLeaf) lines.push('Standing completely still turns you into an invincible statue.');
  if (eff.stopWatch) lines.push('Permanently slows down all enemies and enemy projectiles.');
  if (eff.brokenWatch) lines.push('Randomly speeds up or slows down time in each room.');
  if (eff.stompCrush) lines.push('Walk into rocks, crates, and tinted rocks to smash them instantly.');
  if (eff.rockBottom) lines.push('Locks every stat at its highest peak so temporary buffs never expire.');
  if (eff.sacredOrb) lines.push('Filters out low-quality loot so better items appear far more often.');
  if (eff.chaosPool) lines.push('Scrambles all item pools so any item can spawn anywhere.');
  if (eff.goatHead) lines.push('Guarantees an Old God or Cathedral Altar opens after every boss.');
  if (eff.steamSale) lines.push('Cuts all Goblin Shop prices in half.');
  if (eff.humbleBundle) lines.push('Doubles coin, heart, and bomb drops across the dungeon.');
  if (eff.bogoBombs) lines.push('Every bomb pickup grants two bombs instead of one.');
  if (eff.moreOptions) lines.push('Relic Vaults offer 2 pedestal choices instead of 1.');
  if (eff.compassReveal && COMPASS_DESCRIPTIONS[eff.compassReveal]) {
    lines.push(COMPASS_DESCRIPTIONS[eff.compassReveal]);
  }
  if (eff.bombMod && BOMB_MOD_DESCRIPTIONS[eff.bombMod]) {
    lines.push(BOMB_MOD_DESCRIPTIONS[eff.bombMod]);
  } else {
    if (eff.sadBombs) lines.push('Your bombs burst into a radial ring of your own shots on detonation.');
    if (eff.scatterBombs) lines.push('Your bombs split into mini cluster-bombs after exploding.');
  }
  if (eff.batteryMod && BATTERY_MOD_DESCRIPTIONS[eff.batteryMod]) {
    lines.push(BATTERY_MOD_DESCRIPTIONS[eff.batteryMod]);
  }
  if (eff.nineLives) lines.push('Sets Max Health to 1 Heart, but grants 9 Extra Lives.');
  else if (eff.reviveKind && REVIVE_DESCRIPTIONS[eff.reviveKind]) {
    lines.push(REVIVE_DESCRIPTIONS[eff.reviveKind]);
  } else if (eff.cheatDeath) {
    lines.push('Revives you automatically on fatal damage.');
  }
  if (eff.onHitBurst && ON_HIT_DESCRIPTIONS[eff.onHitBurst]) {
    lines.push(ON_HIT_DESCRIPTIONS[eff.onHitBurst]);
  }
  if (eff.scarabSwarm) lines.push('Spawns homing attack scarabs when hitting enemies.');
  if (eff.hiveMind) lines.push('Doubles the size and damage of your attack swarms & companions.');
  if (eff.bffs) lines.push('Empowers all companion familiars with extra size and damage.');
  if (eff.plagueTrail) lines.push('Leaves damaging toxic floor creep behind you during combat.');
  if (eff.poisonCloud) lines.push('Slain enemies burst into toxic poison clouds.');
  if (eff.vampiricNova) lines.push('Slain enemies unleash a damaging crimson blood nova.');
  if (eff.lifesteal) lines.push('Chance to restore health when slaying enemies.');
  if (eff.orbitingBlades) lines.push('Twin spectral blades orbit you, slicing nearby enemies.');
  if (eff.orbitalWisp) lines.push('A holy orbiting wisp blocks enemy shots and damages foes.');
  if (eff.thornsNova) lines.push('Taking damage triggers a retaliatory nova around you.');
  if (eff.dashShockwave) lines.push('Dashing releases an impact shockwave that damages nearby foes.');
  if (eff.executeBonus) lines.push('Deals heavy bonus damage to low-HP bosses and elites.');
  if (eff.berserkLowHp) lines.push('Grants massive bonus Power when you are at low health.');
  if (eff.backstabCrit) lines.push('Deals bonus flank damage when hitting enemies from behind.');
  if (eff.coinPower) lines.push('The more gold you carry, the higher your attack Power scales.');
  if (eff.shopCashback) lines.push('Refunds part of the gold spent in shops.');
  if (eff.soulMagnet) lines.push('Every 10 kills restores half a protective Soul Shield.');
  if (eff.midasTouch) lines.push('Touching enemies freezes them into solid gold that drops coins.');
  if (eff.holyWater) lines.push('Taking damage spills consecrated holy water that scorches enemies.');
  if (eff.contactDamage) lines.push('Hurts enemies that touch you on contact.');
  if (eff.blackCandle) lines.push('Protects you from floor curses and boosts Altar odds.');
  if (eff.libraBalance) lines.push('Automatically balances your Power, Speed, Range, and Cast Speed.');
  if (eff.missingNo) lines.push('Rerolls all your passive items into a fresh build every floor.');
  if (eff.championBelt) lines.push('Spawns tougher elite enemies for extra bonus drops.');
  if (eff.contractBelow) lines.push('Doubles room-clear loot drops (with a chance for empty clears).');
  if (eff.phdLuck) lines.push('Upgrades random potions and elixirs into positive outcomes.');
  if (eff.isaacHeart) lines.push('Your body resists hazards while your spirit core takes hits.');
  if (eff.taurusRamp) lines.push('Speed ramps up during combat until you surge into invincible rampage.');

  return lines;
}

/**
 * Legacy combined token helper (used in talent cards, spec cards, and compact summaries).
 */
export function buildEffectsTokens(
  eff: ItemEffects | undefined,
  opts?: { oldGodCost?: boolean }
): StatToken[] {
  if (!eff) return [];
  const tokens = buildStatOnlyTokens(eff, opts);
  if (eff.nineLives) tokens.push({ label: 'Nine Lives Revives', kind: 'mech' });
  if (eff.felBeam) tokens.push({ label: 'Fel Beam', kind: 'mech' });
  if (eff.arcaneRing) tokens.push({ label: 'Arcane Ring', kind: 'mech' });
  if (eff.lobbedCluster) tokens.push({ label: 'Cluster Lob', kind: 'mech' });
  if (eff.radiantHalo) tokens.push({ label: 'Radiant Halo', kind: 'mech' });
  if (eff.boomerangShots) tokens.push({ label: 'Boomerang', kind: 'mech' });
  if (eff.orbitalShots) tokens.push({ label: 'Orbiting Shots', kind: 'mech' });
  if (eff.spectralShots) tokens.push({ label: 'Spectral', kind: 'mech' });
  if (eff.tractorBeam) tokens.push({ label: 'Tractor Focus', kind: 'mech' });
  if (eff.proptosis) tokens.push({ label: 'Point-Blank Power', kind: 'mech' });
  if (eff.lumpOfCoal) tokens.push({ label: 'Long-Range Power', kind: 'mech' });
  if (eff.deadEye) tokens.push({ label: 'Hit-Streak Power', kind: 'mech' });
  if (eff.epiphora) tokens.push({ label: 'Fire-Rate Ramp', kind: 'mech' });
  if (eff.crownOfLight) tokens.push({ label: 'Full-HP Power', kind: 'mech' });
  if (eff.flight) tokens.push({ label: 'Flight', kind: 'mech' });
  if (eff.roomShield) tokens.push({ label: 'Room Shield', kind: 'mech' });
  if (eff.bulletDeflectWisp) tokens.push({ label: 'Deflect Wisp', kind: 'mech' });
  if (eff.rockBottom) tokens.push({ label: 'Lock Peak Stats', kind: 'mech' });
  if (eff.sacredOrb) tokens.push({ label: 'Higher Loot Quality', kind: 'mech' });
  if (eff.chaosPool) tokens.push({ label: 'Chaos Pools', kind: 'mech' });
  if (eff.pyromaniac) tokens.push({ label: 'Blast Heal', kind: 'mech' });
  if (eff.mirrorFamiliar) tokens.push({ label: 'Mirror Familiar', kind: 'mech' });
  if (eff.sadBombs) tokens.push({ label: 'Volley Bombs', kind: 'mech' });
  if (eff.scatterBombs) tokens.push({ label: 'Cluster Bombs', kind: 'mech' });
  if (eff.scarabSwarm) tokens.push({ label: 'Scarab Swarm', kind: 'mech' });
  if (eff.shopCashback) tokens.push({ label: 'Shop Cashback', kind: 'mech' });
  if (eff.plagueTrail) tokens.push({ label: 'Plague Trail', kind: 'mech' });
  if (eff.stompCrush) tokens.push({ label: 'Crush Obstacles', kind: 'mech' });
  if (eff.conjoinedVolley) tokens.push({ label: 'Triple Volley', kind: 'mech' });
  if (eff.momKnife) tokens.push({ label: 'Throwing Cleaver', kind: 'mech' });
  if (eff.techLaser) tokens.push({ label: 'Arcane Laser', kind: 'mech' });
  if (eff.drFetus) tokens.push({ label: 'Bomb Launcher', kind: 'mech' });
  if (eff.epicFetus) tokens.push({ label: 'Orbital Strike', kind: 'mech' });
  if (eff.ludovico) tokens.push({ label: 'Controlled Orb', kind: 'mech' });
  if (eff.monstroLung) tokens.push({ label: 'Shotgun Volley', kind: 'mech' });
  if (eff.chocolateMilk) tokens.push({ label: 'Charge Shots', kind: 'mech' });
  if (eff.ipecac) tokens.push({ label: 'Explosive Venom', kind: 'mech' });
  if (eff.antiGravity) tokens.push({ label: 'Hover Shots', kind: 'mech' });
  if (eff.cursedEye) tokens.push({ label: 'Burst Charge', kind: 'mech' });
  if (eff.deathsTouch) tokens.push({ label: 'Piercing Scythes', kind: 'mech' });
  if (eff.tripleShot) tokens.push({ label: 'Triple Shot', kind: 'mech' });
  if (eff.quadShot) tokens.push({ label: 'Quad Shot', kind: 'mech' });
  if (eff.twentyTwenty) tokens.push({ label: 'Double Shot', kind: 'mech' });
  if (eff.threeDollarBill) tokens.push({ label: 'Chaos Shots', kind: 'mech' });
  if (eff.wafer) tokens.push({ label: 'Half-Damage Guard', kind: 'mech' });
  if (eff.stopWatch) tokens.push({ label: 'Time Slow', kind: 'mech' });
  if (eff.brokenWatch) tokens.push({ label: 'Erratic Time', kind: 'mech' });
  if (eff.gnawedLeaf) tokens.push({ label: 'Stone Immunity', kind: 'mech' });
  if (eff.midasTouch) tokens.push({ label: 'Golden Touch', kind: 'mech' });
  if (eff.goatHead) tokens.push({ label: 'Guaranteed Pact', kind: 'mech' });
  if (eff.steamSale) tokens.push({ label: 'Half-Price Shop', kind: 'mech' });
  if (eff.humbleBundle) tokens.push({ label: 'Double Pickups', kind: 'mech' });
  if (eff.bogoBombs) tokens.push({ label: 'Double Bombs', kind: 'mech' });
  if (eff.moreOptions) tokens.push({ label: 'Extra Pedestal', kind: 'mech' });
  if (eff.compassReveal) tokens.push({ label: 'Map Reveal', kind: 'mech' });
  if (eff.fearShots) tokens.push({ label: 'Fear Shots', kind: 'mech' });
  if (eff.charmShots) tokens.push({ label: 'Charm Shots', kind: 'mech' });
  if (eff.knockbackUp) tokens.push({ label: 'Heavy Knockback', kind: 'mech' });
  if (eff.holyWater) tokens.push({ label: 'Consecrated Pool', kind: 'mech' });
  if (eff.onHitBurst) tokens.push({ label: 'Retaliation Proc', kind: 'mech' });
  if (eff.bombMod) tokens.push({ label: 'Modified Bombs', kind: 'mech' });
  if (eff.reviveKind) tokens.push({ label: 'Extra Life', kind: 'mech' });
  if (eff.familiarId) tokens.push({ label: 'Companion Familiar', kind: 'mech' });
  if (eff.orbitalId) tokens.push({ label: 'Protective Orbital', kind: 'mech' });
  if (eff.batteryMod) tokens.push({ label: 'Active Charge Synergy', kind: 'mech' });
  if (eff.contactDamage) tokens.push({ label: 'Contact Damage', kind: 'mech' });
  if (eff.blackCandle) tokens.push({ label: 'Curse Immunity', kind: 'mech' });
  if (eff.hiveMind) tokens.push({ label: 'Giant Swarms', kind: 'mech' });
  if (eff.bffs) tokens.push({ label: 'Empowered Familiars', kind: 'mech' });
  if (eff.libraBalance) tokens.push({ label: 'Balanced Stats', kind: 'mech' });
  if (eff.missingNo) tokens.push({ label: 'Floor Reroll', kind: 'mech' });
  if (eff.championBelt) tokens.push({ label: 'Champion Loot', kind: 'mech' });
  if (eff.contractBelow) tokens.push({ label: 'Double Room Drops', kind: 'mech' });
  if (eff.phdLuck) tokens.push({ label: 'Elixir Mastery', kind: 'mech' });
  if (eff.trinityShield) tokens.push({ label: 'Front Bullet Shield', kind: 'mech' });
  if (eff.infamyBlock) tokens.push({ label: 'Hit Deflect Chance', kind: 'mech' });
  if (eff.isaacHeart) tokens.push({ label: 'Protected Body', kind: 'mech' });
  if (eff.taurusRamp) tokens.push({ label: 'Rampage Charge', kind: 'mech' });
  if (eff.continuum) tokens.push({ label: 'Screen-Wrap Shots', kind: 'mech' });
  if (eff.flatStone) tokens.push({ label: 'Bouncing Waves', kind: 'mech' });
  if (eff.hostHat) tokens.push({ label: 'Blast Immunity', kind: 'mech' });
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
  if (relic.itemType === 'active' && relic.activeUsage) {
    const passives = buildStatOnlyTokens(relic.effects);
    const passiveStr = passives.length > 0 ? ` · ${passives.map((t) => t.label).join(' · ')}` : '';
    return `${relic.activeUsage}${passiveStr}`;
  }
  const stats = buildStatOnlyTokens(relic.effects, { oldGodCost: relic.pool === 'old_god' });
  const details = buildPlainMechanicDetails(relic.effects, relic);
  const parts = [...stats.map((t) => t.label), ...details];
  return parts.length > 0 ? parts.join(' · ') : 'Passive Relic Bonus';
}

export function renderStatTokensHtml(tokens: StatToken[]): string {
  if (tokens.length === 0) return '';
  return `<span class="stat-tok-list">${tokens
    .map((t) => `<span class="stat-tok stat-${t.kind}">${escapeHtml(t.label)}</span>`)
    .join('')}</span>`;
}

export function renderFriendlyBodyHtml(
  statTokens: StatToken[] | undefined,
  plainDetails: string[] | undefined,
  fallbackRaw?: string
): string {
  const hasStructured = (statTokens && statTokens.length > 0) || (plainDetails && plainDetails.length > 0);
  if (!hasStructured) {
    return fallbackRaw ? renderQualitativeHtml(fallbackRaw) : '';
  }
  const parts: string[] = [];
  if (statTokens && statTokens.length > 0) {
    parts.push(`<div class="tip-stat-row">${renderStatTokensHtml(statTokens)}</div>`);
  }
  if (plainDetails && plainDetails.length > 0) {
    parts.push(
      `<ul class="tip-plain-list">${plainDetails
        .map((line) => `<li>${escapeHtml(line)}</li>`)
        .join('')}</ul>`
    );
  }
  return parts.join('');
}

export function renderEffectsHtml(
  eff: ItemEffects | undefined,
  opts?: { oldGodCost?: boolean }
): string {
  const toks = buildEffectsTokens(eff, opts);
  return toks.length > 0 ? renderStatTokensHtml(toks) : '<span class="stat-tok stat-mech">Passive Bonus</span>';
}

/**
 * Renders any qualitative description string with automatic green (+STAT / -COOLDOWN)
 * and red (-STAT / +COOLDOWN) color-coded pills!
 */
export function renderQualitativeHtml(raw: string): string {
  if (!raw) return '';
  const segments = raw.split(/\s*·\s*/).filter(Boolean);
  if (segments.length === 0) return escapeHtml(raw);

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
    const highlighted = escapeHtml(trimmed).replace(
      /([+-](?:MAX HEALTH|CAST SPEED|MOVE SPEED|SHOT SPEED|SHOT SIZE|PET POWER|RESOURCE GAIN|DARK SHIELD|COOLDOWN|POWER|CRIT|LUCK|RANGE|SHIELD|HEAL|HEALTH|BOMBS|REROLL|GOLD))\b/gi,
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
