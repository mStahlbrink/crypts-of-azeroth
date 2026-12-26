import { sfx } from '../audio/sfx';
import type { RelicItemDef } from '../types/game';
import { gameRng } from '../utils/rng';

/**
 * Clean 1-to-1 Binding of Isaac Active Item Execution Engine!
 * Milestone 1 implements ALL 74 Rebirth Active Items faithfully.
 */
export interface IsaacActiveContext {
  px: number;
  py: number;
  facingX: number;
  facingY: number;
  hp: number;
  maxHp: number;
  soulHp: number;
  gold: number;
  bombs: number;
  floorIndex: number;
  jarHearts: number;
  prayerHalf: boolean;
  setHp: (v: number) => void;
  setMaxHp: (v: number) => void;
  addSoulHearts: (halfHearts: number, isDark?: boolean) => void;
  addGold: (delta: number) => void;
  addBombs: (delta: number) => void;
  setJarHearts: (v: number) => void;
  setPrayerHalf: (v: boolean) => void;
  banner: (text: string) => void;
  toast: (text: string, color: string) => void;
  particles: (x: number, y: number, color: string, count?: number, speed?: number) => void;
  spawnBeam: (angle: number, dmgMult: number, color: string) => void;
  spawnRingShots: (count: number, dmgMult: number) => void;
  spawnSwarm: (count: number, spider?: boolean) => void;
  spawnBomb: (x: number, y: number, opts?: { mega?: boolean; poison?: boolean; vx?: number; vy?: number }) => void;
  detonateAt: (x: number, y: number, radius: number, dmgMult: number, canHurtPlayer: boolean) => void;
  spawnArtillery: (count: number, color: string) => void;
  spawnPuddle: (x: number, y: number, radius: number, color: string, duration?: number) => void;
  spawnCandleFlame: (angle: number, blue: boolean) => void;
  spawnBoomerang: (angle: number) => void;
  spawnTurret: (duration: number, label: string, color: string) => void;
  spawnDecoy: (duration: number, explosive: boolean) => void;
  detonateAllActiveBombs: () => void;
  damageAllEnemies: (
    dmgMult: number,
    color: string,
    opts?: { stun?: number; fear?: number; slow?: number; poison?: boolean; bossOnlyKill?: boolean; knockback?: boolean; polymorph?: boolean; clearEnemyShots?: boolean }
  ) => number;
  rerollPedestals: () => boolean;
  rerollPickups: () => void;
  rerollBuild: () => void;
  teleportRoom: (mode: 'random' | 'special') => void;
  openTrapdoor: () => void;
  regenerateFloor: () => void;
  revealFloorMap: (mode: 'all' | 'secrets') => void;
  openAllDoorsAndSecrets: () => void;
  smashNearbyObstacles: () => void;
  grantRoomBuff: (
    buff: 'belial' | 'bible' | 'shadows' | 'unicorn' | 'unicorn_stump' | 'gamekid' | 'nail' | 'telepathy' | 'razor' | 'breath' | 'pony' | 'white_pony'
  ) => void;
  leapForward: (invulnSec: number, dist: number) => void;
  spawnRandomFamiliarForFloor: () => void;
  spawnPickupLoot: (kind: 'random' | 'potion' | 'pill' | 'heart' | 'soul_heart' | 'bomb' | 'gold' | 'relic') => void;
  triggerConsumableFree: () => boolean;
  hurtSelfForCost: (halfHearts: number) => boolean;
}

export function executeIsaacActive(item: RelicItemDef, ctx: IsaacActiveContext): boolean {
  const id = item.activeEffectId ?? item.id;
  const aim = Math.atan2(ctx.facingY, ctx.facingX);

  switch (id) {
    case 'act_bible': {
      sfx.skill();
      ctx.grantRoomBuff('bible');
      ctx.damageAllEnemies(5.5, '#fef08a', { bossOnlyKill: true });
      ctx.particles(ctx.px, ctx.py, '#fef08a', 26, 175);
      ctx.toast('FLIGHT OF THE LIGHT!', '#fef08a');
      return true;
    }
    case 'act_book_belial': {
      sfx.dealPact();
      ctx.grantRoomBuff('belial');
      ctx.particles(ctx.px, ctx.py, '#f43f5e', 24, 170);
      ctx.toast("SARGERAS' FURY! +POWER", '#f43f5e');
      return true;
    }
    case 'act_necronomicon': {
      sfx.dealPact();
      ctx.damageAllEnemies(4.2, '#a855f7');
      ctx.particles(ctx.px, ctx.py, '#a855f7', 34, 230);
      ctx.toast('NECRONOMICON WAVE!!', '#c084fc');
      return true;
    }
    case 'act_poop': {
      sfx.pickup();
      ctx.spawnPuddle(ctx.px, ctx.py, 48, 'rgba(132, 204, 22, 0.36)', 9);
      ctx.damageAllEnemies(0.4, '#84cc16', { knockback: true });
      ctx.toast('MIRE SLUDGE DROPPED!', '#84cc16');
      return true;
    }
    case 'act_mr_boom': {
      sfx.bombPlace();
      ctx.spawnBomb(ctx.px, ctx.py, { mega: true });
      ctx.toast('MEGA SAPPER KEG!', '#f97316');
      return true;
    }
    case 'act_tammys_head': {
      sfx.skill();
      ctx.spawnRingShots(10, 1.35);
      ctx.particles(ctx.px, ctx.py, '#f59e0b', 18, 150);
      ctx.toast('LYNX 10-WAY VOLLEY!!', '#f59e0b');
      return true;
    }
    case 'act_moms_bra': {
      sfx.skill();
      ctx.damageAllEnemies(0.25, '#38bdf8', { stun: 4.2 });
      ctx.particles(ctx.px, ctx.py, '#38bdf8', 24, 180);
      ctx.toast('FOES FROSTBOUND!', '#38bdf8');
      return true;
    }
    case 'act_kamikaze': {
      ctx.detonateAt(ctx.px, ctx.py, 138, 4.4, true);
      return true;
    }
    case 'act_moms_pad': {
      sfx.skill();
      ctx.damageAllEnemies(0.2, '#f472b6', { fear: 5.0 });
      ctx.toast('FOES TERRIFIED!', '#f472b6');
      return true;
    }
    case 'act_bobs_head': {
      sfx.bombPlace();
      ctx.spawnBomb(ctx.px + Math.cos(aim) * 20, ctx.py + Math.sin(aim) * 20, {
        poison: true,
        vx: Math.cos(aim) * 280,
        vy: Math.sin(aim) * 280,
      });
      ctx.toast('BLIGHTED SKULL THROWN!', '#84cc16');
      return true;
    }
    case 'act_teleport': {
      sfx.secretReveal();
      ctx.teleportRoom('random');
      ctx.toast('BLINK RECALL!', '#38bdf8');
      return true;
    }
    case 'act_yum_heart': {
      if (ctx.hp >= ctx.maxHp) {
        sfx.locked();
        ctx.toast('ALREADY FULL HEALTH!', '#94a3b8');
        return false;
      }
      sfx.pickup();
      ctx.setHp(Math.min(ctx.maxHp, ctx.hp + 2));
      ctx.particles(ctx.px, ctx.py, '#ef4444', 20, 140);
      ctx.toast('BLOODSTONE +1 HEART!', '#ef4444');
      return true;
    }
    case 'act_doctors_remote': {
      sfx.bombPlace();
      ctx.spawnArtillery(2, '#ef4444');
      ctx.toast('ORBITAL STRIKE INCOMING!', '#ef4444');
      return true;
    }
    case 'act_shoop': {
      sfx.skill();
      ctx.spawnBeam(aim, 2.8, '#38bdf8');
      ctx.toast('ARCANE EYE-BEAM!!', '#38bdf8');
      return true;
    }
    case 'act_lemon_mishap': {
      sfx.skill();
      ctx.spawnPuddle(ctx.px, ctx.py, 92, 'rgba(234, 179, 8, 0.36)', 8.5);
      ctx.toast('ACIDIC OOZE POOL!', '#facc15');
      return true;
    }
    case 'act_book_shadows': {
      sfx.skill();
      ctx.grantRoomBuff('shadows');
      ctx.particles(ctx.px, ctx.py, '#38bdf8', 26, 170);
      ctx.toast('SHADOWED AEGIS (INVULN)!', '#38bdf8');
      return true;
    }
    case 'act_anarchist': {
      sfx.bombPlace();
      for (let i = 0; i < 6; i++) {
        const bx = 180 + gameRng.next() * 600;
        const by = 140 + gameRng.next() * 260;
        ctx.spawnBomb(bx, by);
      }
      ctx.toast('SAPPER DEMOLITION BARRAGE!', '#f97316');
      return true;
    }
    case 'act_hourglass': {
      sfx.skill();
      ctx.damageAllEnemies(0, '#fde047', { slow: 6.5 });
      ctx.toast('TIME SLOWED!', '#fde047');
      return true;
    }
    case 'act_unicorn': {
      sfx.skill();
      ctx.grantRoomBuff('unicorn');
      ctx.particles(ctx.px, ctx.py, '#f472b6', 28, 190);
      ctx.toast('ARGENT RAMPAGE!!', '#f472b6');
      return true;
    }
    case 'act_book_revelations': {
      sfx.unlockFanfare();
      ctx.addSoulHearts(2, false);
      ctx.particles(ctx.px, ctx.py, '#38bdf8', 22, 160);
      ctx.toast('DAWN SHIELD +1!', '#38bdf8');
      return true;
    }
    case 'act_the_nail': {
      sfx.dealPact();
      ctx.addSoulHearts(1, true);
      ctx.grantRoomBuff('nail');
      ctx.particles(ctx.px, ctx.py, '#f43f5e', 24, 170);
      ctx.toast('DREADLORD SPIKE! +POWER', '#f43f5e');
      return true;
    }
    case 'act_shovel': {
      sfx.secretReveal();
      ctx.openTrapdoor();
      ctx.toast('TRAPDOOR EXCAVATED!', '#facc15');
      return true;
    }
    case 'act_deck_cards': {
      sfx.unlockFanfare();
      ctx.spawnPickupLoot('potion');
      ctx.toast('DARKMOON ELIXIR DRAWN!', '#c084fc');
      return true;
    }
    case 'act_monstro_tooth': {
      sfx.bombBlast();
      ctx.spawnArtillery(1, '#f59e0b');
      ctx.toast('SAND GIANT STOMP!!', '#f59e0b');
      return true;
    }
    case 'act_gamekid': {
      sfx.skill();
      ctx.grantRoomBuff('gamekid');
      ctx.damageAllEnemies(0, '#4ade80', { fear: 5.0 });
      ctx.toast('RAVENOUS GHOUL RAMPAGE!', '#4ade80');
      return true;
    }
    case 'act_book_sin': {
      sfx.pickup();
      ctx.spawnPickupLoot('random');
      ctx.toast("GREED'S BOUNTY!", '#facc15');
      return true;
    }
    case 'act_pill_bottle': {
      sfx.pickup();
      ctx.spawnPickupLoot('pill');
      ctx.toast('MYSTERY ELIXIR BREWED!', '#4ade80');
      return true;
    }
    case 'act_d6': {
      const ok = ctx.rerollPedestals();
      if (!ok) {
        sfx.locked();
        ctx.toast('NO RELIC PEDESTALS HERE!', '#94a3b8');
        return false;
      }
      sfx.secretReveal();
      ctx.toast('D6: PEDESTALS REROLLED!!', '#ef4444');
      return true;
    }
    case 'act_pinking_shears': {
      sfx.skill();
      ctx.grantRoomBuff('bible');
      ctx.spawnTurret(14, 'Runeblade Twin', '#f43f5e');
      ctx.toast('SEVERING TWIN UNLEASHED!', '#f43f5e');
      return true;
    }
    case 'act_the_bean': {
      sfx.enemyHit();
      ctx.damageAllEnemies(1.4, '#84cc16', { poison: true, knockback: true });
      ctx.spawnPuddle(ctx.px, ctx.py, 56, 'rgba(132, 204, 22, 0.34)', 4.5);
      ctx.toast('TOXIC BLAST!', '#84cc16');
      return true;
    }
    case 'act_monster_manual': {
      sfx.unlockFanfare();
      ctx.spawnRandomFamiliarForFloor();
      ctx.toast('BATTLE FAMILIAR SUMMONED!', '#4ade80');
      return true;
    }
    case 'act_dead_sea': {
      const pool = ['act_book_belial', 'act_necronomicon', 'act_tammys_head', 'act_moms_bra', 'act_lemon_mishap', 'act_book_sin', 'act_crack_sky', 'act_guppys_head'];
      const chosen = gameRng.pick(pool);
      return executeIsaacActive({ ...item, activeEffectId: chosen }, ctx);
    }
    case 'act_razor_blade': {
      if (!ctx.hurtSelfForCost(1)) return false;
      sfx.dealPact();
      ctx.grantRoomBuff('razor');
      ctx.toast('BLOOD RITUAL: +POWER!', '#ef4444');
      return true;
    }
    case 'act_forget_me_now': {
      sfx.legendaryBeam();
      ctx.regenerateFloor();
      ctx.banner('BRONZE TIME-RESET: FLOOR REGENERATED WITH FRESH LOOT!!');
      return true;
    }
    case 'act_pony': {
      sfx.skill();
      ctx.grantRoomBuff('pony');
      ctx.leapForward(1.2, 165);
      ctx.toast('DEATHCHARGER CHARGE!!', '#f59e0b');
      return true;
    }
    case 'act_white_pony': {
      sfx.skill();
      ctx.grantRoomBuff('white_pony');
      ctx.leapForward(1.2, 165);
      ctx.spawnArtillery(4, '#fef08a');
      ctx.toast('ARGENT CHARGER SMITE!!', '#fef08a');
      return true;
    }
    case 'act_guppys_paw': {
      if (ctx.maxHp <= 2) {
        sfx.locked();
        ctx.toast('NEED 2+ HEART CONTAINERS!', '#ef4444');
        return false;
      }
      sfx.dealPact();
      ctx.setMaxHp(ctx.maxHp - 2);
      ctx.setHp(Math.min(ctx.hp, ctx.maxHp - 2));
      ctx.addSoulHearts(6, false);
      ctx.particles(ctx.px, ctx.py, '#38bdf8', 28, 180);
      ctx.toast('-1 HEART → +3 SHIELDS!', '#38bdf8');
      return true;
    }
    case 'act_iv_bag': {
      if (!ctx.hurtSelfForCost(1)) return false;
      const gain = 2 + gameRng.int(0, 2);
      ctx.addGold(gain);
      sfx.pickup();
      ctx.toast(`BLOOD PRESS: +${gain}g!`, '#facc15');
      return true;
    }
    case 'act_best_friend': {
      sfx.bombPlace();
      ctx.spawnDecoy(4.0, true);
      ctx.toast('EXPLOSIVE DECOY DEPLOYED!', '#f59e0b');
      return true;
    }
    case 'act_remote_detonator': {
      ctx.detonateAllActiveBombs();
      return true;
    }
    case 'act_guppys_head': {
      sfx.skill();
      ctx.spawnSwarm(3, false);
      ctx.toast('SHADOWPANTHER SWARM (x3)!', '#c084fc');
      return true;
    }
    case 'act_prayer_card': {
      sfx.unlockFanfare();
      if (ctx.prayerHalf) {
        ctx.setPrayerHalf(false);
        ctx.setMaxHp(ctx.maxHp + 2);
        ctx.setHp(Math.min(ctx.maxHp + 2, ctx.hp + 2));
        ctx.particles(ctx.px, ctx.py, '#fef08a', 26, 170);
        ctx.toast('BENEDICTION: +1 MAX HEART!', '#fef08a');
      } else {
        ctx.setPrayerHalf(true);
        ctx.setHp(Math.min(ctx.maxHp, ctx.hp + 1));
        ctx.addSoulHearts(1, false);
        ctx.toast('PRAYER CHARGE (1/2)!', '#fef08a');
      }
      return true;
    }
    case 'act_notched_axe': {
      sfx.bombBlast();
      ctx.smashNearbyObstacles();
      ctx.toast('DARK IRON PICK SMASH!', '#38bdf8');
      return true;
    }
    case 'act_crystal_ball': {
      sfx.secretReveal();
      ctx.revealFloorMap('all');
      ctx.spawnPickupLoot(gameRng.next() < 0.65 ? 'soul_heart' : 'potion');
      ctx.toast('FLOOR REVEALED + GIFT!', '#c084fc');
      return true;
    }
    case 'act_crack_sky': {
      sfx.skill();
      ctx.spawnArtillery(5, '#fef08a');
      ctx.toast('SKYFURY LIGHT BEAMS!!', '#fef08a');
      return true;
    }
    case 'act_blue_candle': {
      sfx.shoot('frostbolt');
      ctx.spawnCandleFlame(aim, true);
      return true;
    }
    case 'act_red_candle': {
      sfx.shoot('shadowbolt');
      ctx.spawnCandleFlame(aim, false);
      return true;
    }
    case 'act_d20': {
      sfx.secretReveal();
      ctx.rerollPickups();
      ctx.toast('D20: ROOM LOOT REROLLED!', '#6366f1');
      return true;
    }
    case 'act_spider_butt': {
      sfx.skill();
      ctx.damageAllEnemies(2.4, '#a855f7', { slow: 4.5 });
      ctx.toast('NERUBIAN VENOM WAVE!', '#a855f7');
      return true;
    }
    case 'act_dads_key': {
      sfx.secretReveal();
      ctx.openAllDoorsAndSecrets();
      ctx.toast('ALL DOORS & SECRETS OPENED!', '#facc15');
      return true;
    }
    case 'act_portable_slot': {
      if (ctx.gold < 1) {
        sfx.locked();
        ctx.toast('NEED 1 GOLD!', '#ef4444');
        return false;
      }
      ctx.addGold(-1);
      const r = gameRng.next();
      if (r < 0.25) {
        ctx.addGold(3);
        sfx.pickup();
        ctx.toast('SLOT WIN: +3g!', '#facc15');
      } else if (r < 0.42) {
        ctx.spawnPickupLoot('random');
        sfx.pickup();
        ctx.toast('SLOT PRIZE!', '#4ade80');
      } else if (r < 0.48) {
        ctx.spawnPickupLoot('soul_heart');
        sfx.unlockFanfare();
        ctx.toast('SLOT JACKPOT: SHIELD!', '#38bdf8');
      } else {
        sfx.click();
        ctx.toast('NO WIN...', '#94a3b8');
      }
      return true;
    }
    case 'act_blood_rights': {
      if (!ctx.hurtSelfForCost(2)) return false;
      sfx.dealPact();
      ctx.damageAllEnemies(4.6, '#ef4444');
      ctx.toast('CRIMSON PACT NUKE!!', '#ef4444');
      return true;
    }
    case 'act_telepathy': {
      sfx.skill();
      ctx.grantRoomBuff('telepathy');
      ctx.toast('ARCANE HOMING (ROOM)!', '#c084fc');
      return true;
    }
    case 'act_how_to_jump': {
      sfx.skill();
      ctx.leapForward(0.55, 115);
      return true;
    }
    case 'act_d100': {
      sfx.legendaryBeam();
      ctx.rerollPedestals();
      ctx.rerollPickups();
      ctx.rerollBuild();
      ctx.banner('D100: REALITY & ENTIRE BUILD REROLLED!!');
      return true;
    }
    case 'act_d4': {
      sfx.secretReveal();
      ctx.rerollBuild();
      ctx.banner('D4: ALL PASSIVE RELICS REROLLED!!');
      return true;
    }
    case 'act_d10': {
      sfx.polymorph();
      ctx.damageAllEnemies(0.6, '#c084fc', { polymorph: true });
      ctx.toast('D10: FOES POLYMORPHED!', '#c084fc');
      return true;
    }
    case 'act_blank_card': {
      if (!ctx.triggerConsumableFree()) {
        sfx.locked();
        ctx.toast('NO POTION EQUIPPED TO COPY!', '#94a3b8');
        return false;
      }
      return true;
    }
    case 'act_book_secrets': {
      sfx.secretReveal();
      ctx.revealFloorMap('all');
      ctx.toast('KARAZHAN SECRETS REVEALED!', '#5eead4');
      return true;
    }
    case 'act_box_spiders': {
      sfx.skill();
      ctx.spawnSwarm(4, true);
      ctx.toast('NERUBIAN BROOD (x4)!', '#a855f7');
      return true;
    }
    case 'act_the_jar': {
      if (ctx.jarHearts > 0) {
        ctx.setJarHearts(ctx.jarHearts - 1);
        ctx.spawnPickupLoot('heart');
        sfx.pickup();
        ctx.toast('HEART RELEASED FROM JAR!', '#ef4444');
        return true;
      }
      ctx.toast('JAR EMPTY (COLLECT EXCESS HEARTS)', '#94a3b8');
      return false;
    }
    case 'act_flush': {
      sfx.skill();
      ctx.damageAllEnemies(3.6, '#0ea5e9', { slow: 4.5, clearEnemyShots: true });
      ctx.toast('TIDAL WASH FLUSH!!', '#38bdf8');
      return true;
    }
    case 'act_satanic_bible': {
      sfx.dealPact();
      ctx.addSoulHearts(2, true);
      ctx.particles(ctx.px, ctx.py, '#f43f5e', 24, 170);
      ctx.toast('BURNING LEGION +1 DARK SHIELD!', '#f43f5e');
      return true;
    }
    case 'act_krampus_head': {
      sfx.dealPact();
      for (const a of [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2]) {
        ctx.spawnBeam(a, 2.3, '#f43f5e');
      }
      ctx.toast('LORD KAZZAK 4-WAY FEL CROSS!!', '#f43f5e');
      return true;
    }
    case 'act_butter_bean': {
      sfx.parryClang();
      ctx.damageAllEnemies(0.5, '#fef08a', { knockback: true, clearEnemyShots: true });
      ctx.toast('GALE-FORCE REPEL!', '#fef08a');
      return true;
    }
    case 'act_magic_fingers': {
      if (ctx.gold < 1) {
        sfx.locked();
        ctx.toast('NEED 1 GOLD!', '#ef4444');
        return false;
      }
      ctx.addGold(-1);
      sfx.enemyHit();
      ctx.damageAllEnemies(1.85, '#facc15');
      ctx.toast('BRIBE STRIKE (-1g)!', '#facc15');
      return true;
    }
    case 'act_converter': {
      if (ctx.soulHp < 2) {
        sfx.locked();
        ctx.toast('NEED 1 FULL SHIELD HEART!', '#ef4444');
        return false;
      }
      sfx.unlockFanfare();
      ctx.addSoulHearts(-2, false);
      ctx.setMaxHp(ctx.maxHp + 2);
      ctx.setHp(Math.min(ctx.maxHp + 2, ctx.hp + 2));
      ctx.toast('TRANSMUTED +1 MAX HEART!', '#ef4444');
      return true;
    }
    case 'act_pandoras_box': {
      sfx.legendaryBeam();
      if (ctx.floorIndex === 0) {
        ctx.addSoulHearts(4, false);
        ctx.toast('RELIQUARY: +2 SHIELDS!', '#c084fc');
      } else if (ctx.floorIndex === 1) {
        ctx.addBombs(3);
        ctx.addGold(8);
        ctx.toast('RELIQUARY: +3 BOMBS & +8g!', '#facc15');
      } else if (ctx.floorIndex === 2) {
        ctx.spawnPickupLoot('relic');
        ctx.toast('RELIQUARY: BONUS BOSS RELIC!!', '#ff8c1a');
      } else if (ctx.floorIndex === 3) {
        ctx.spawnPickupLoot('relic');
        ctx.addSoulHearts(4, false);
        ctx.toast('RELIQUARY: RELIC + 2 SHIELDS!!', '#ff8c1a');
      } else {
        ctx.spawnPickupLoot('relic');
        ctx.spawnPickupLoot('relic');
        ctx.toast('RELIQUARY JACKPOT: 2 RELICS!!', '#ff8c1a');
      }
      return true;
    }
    case 'act_unicorn_stump': {
      sfx.skill();
      ctx.grantRoomBuff('unicorn_stump');
      ctx.toast('BRIEF SANCTUARY (INVULN)!', '#e0f2fe');
      return true;
    }
    case 'act_isaacs_tears': {
      sfx.skill();
      ctx.spawnRingShots(8, 1.0);
      return true;
    }
    case 'act_undefined': {
      sfx.secretReveal();
      ctx.teleportRoom('special');
      ctx.toast('NETHER PORTAL WARP!', '#ec4899');
      return true;
    }
    case 'act_scissors': {
      sfx.skill();
      ctx.spawnTurret(14, 'Shadow Turret', '#a855f7');
      ctx.toast('SHADOW TURRET DEPLOYED!', '#a855f7');
      return true;
    }
    case 'act_breath_life': {
      sfx.skill();
      ctx.grantRoomBuff('breath');
      ctx.spawnArtillery(1, '#e0f2fe');
      ctx.toast("SPIRIT HEALER'S WARD!", '#e0f2fe');
      return true;
    }
    case 'act_boomerang': {
      sfx.shoot('cleave_wave');
      ctx.spawnBoomerang(aim);
      return true;
    }
    default: {
      sfx.skill();
      ctx.spawnRingShots(6, 1.0);
      ctx.toast(`${item.name.toUpperCase()}!`, item.color);
      return true;
    }
  }
}
