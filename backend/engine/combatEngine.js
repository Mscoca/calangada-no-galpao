// Core 2D Fighting Game Engine (Mortal Kombat style)
// Supports all 7 base ability types + 8 extended mechanics:
// assist_summon, timed_stat_modifier, dual_timed_stat_modifier, escape_teleport,
// special_lock, arena_field, ability_reflect, and summon visuals.

import { ARENA, STATES, HIT_ZONE, MELEE_MOVES } from './constants.js';
import { ABILITIES } from './abilities.js';
import { SPRITE_SCALE, CROUCH_SQUASH, SPRITE_METRICS } from './spriteMetrics.js';

// Botoes de ataque: disparam ao apertar (nao ao segurar) e ficam guardados por um instante,
// para que um toque durante hitstop, stun ou recuperacao nao seja perdido.
const ACTION_BUTTONS = ['fatality', 'special1', 'special2', 'special3', 'punch', 'kick'];
const ABILITY_SLOT = { special1: 0, special2: 1, special3: 2, fatality: 3 };
const INPUT_BUFFER_TIME = 0.16;
const WAKEUP_INVULN_TIME = 0.3;
const ABILITY_BANNER_TIME = 1.1;

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export class FighterState {
  constructor(slot, config = {}) {
    this.slot = slot; // 0 = P1, 1 = P2
    this.id = config.id || (slot === 0 ? 'pedro' : 'renato');
    this.name = config.name || (slot === 0 ? 'PEDRO' : 'RENATO');
    this.title = config.title || 'Lutador do Galpão';
    this.color = config.color || (slot === 0 ? '#e63946' : '#00b4d8');
    this.accentColor = config.accentColor || (slot === 0 ? '#ffb703' : '#90e0ef');
    this.sprites = config.sprites || {};
    this.abilities = config.abilities || (
      slot === 0
        ? ['pedro_cabeludos', 'pedro_reclamacao', 'pedro_livro', 'pedro_fatality']
        : ['renato_pantufa_tubarao', 'renato_dinheiro', 'renato_fuga_romantica', 'renato_fatality']
    );

    this.width = config.width || 96;
    this.height = config.height || 205;
    this.speed = config.speed || 360;
    this.jumpForce = config.jumpForce || -920;

    this.roundsWon = 0;
    this.resetForRound(slot === 0 ? 320 : ARENA.WIDTH - 320, slot === 0 ? 1 : -1);
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = ARENA.GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = right, -1 = left

    this.maxHealth = 100;
    this.health = 100;
    this.maxMeter = 100;
    this.meter = 35; // Start with enough meter to test specials right away

    this.state = STATES.IDLE;
    this.stateTimer = 0;
    this.animTime = 0;

    this.currentMove = null;
    this.moveElapsed = 0;
    this.moveHasHit = false;
    this.pendingSkyStrikeX = null;

    this.hitstunTimer = 0;
    this.freezeTimer = 0;
    this.specialLockTimer = 0; // Silenced (Drago's Monólogo Eterno)
    this.reflectShield = null; // Mirror shield (Sauro's Espelho do Gênio)
    this.modifiers = new Map(); // Non-stackable timed buffs/debuffs by key

    this.comboCount = 0;
    this.comboTimer = 0;
    this.cooldowns = {};
    this.flashTimer = 0;
    this.isCrouching = false;
    this.invulnTimer = 0;

    this.prevInput = {};
    this.bufferedAction = null;
    this.bufferedDown = false;
    this.bufferTimer = 0;
  }

  // Registra apertos novos. Com allowBuffer=false so memoriza o que ja esta pressionado.
  captureInput(input, allowBuffer = true) {
    if (allowBuffer) {
      const pressed = ACTION_BUTTONS.find(b => input[b] && !this.prevInput[b]);
      if (pressed) {
        this.bufferedAction = pressed;
        this.bufferedDown = Boolean(input.down);
        this.bufferTimer = INPUT_BUFFER_TIME;
      }
    }
    this.prevInput = { ...input };
  }

  clearBuffer() {
    this.bufferedAction = null;
    this.bufferTimer = 0;
  }

  get isGrounded() {
    return this.y >= ARENA.GROUND_Y - 0.5;
  }

  applyModifier(key, mod) {
    // Non-stackable by key: refreshing replaces timer & stats
    this.modifiers.set(key, { ...mod, timer: mod.duration });
  }

  getDamageMultiplier() {
    let mult = 1;
    for (const m of this.modifiers.values()) {
      if (m.damageMultiplier) mult *= m.damageMultiplier;
    }
    return mult;
  }

  getDamageTakenMultiplier() {
    let mult = 1;
    for (const m of this.modifiers.values()) {
      if (m.damageTakenMultiplier) mult *= m.damageTakenMultiplier;
    }
    return mult;
  }

  getChipTakenMultiplier() {
    let mult = 1;
    for (const m of this.modifiers.values()) {
      if (m.chipTakenMultiplier) mult *= m.chipTakenMultiplier;
    }
    return mult;
  }

  getMoveSpeedMultiplier(arenaField) {
    let mult = 1;
    for (const m of this.modifiers.values()) {
      if (m.moveSpeedMultiplier) mult *= m.moveSpeedMultiplier;
    }
    if (arenaField && arenaField.timer > 0) {
      mult *= arenaField.ownerSlot === this.slot
        ? (arenaField.ownerMoveSpeedMultiplier || 1)
        : (arenaField.opponentMoveSpeedMultiplier || 1);
    }
    return mult;
  }

  // Caixa do corpo em pixels (tronco + cabeca), medida no sprite: { back, front, height }
  getBodyBox() {
    const m = SPRITE_METRICS[this.id];
    const drawH = this.height * SPRITE_SCALE;
    if (!m?.idle) {
      const h = drawH * 0.98;
      return { back: this.width / 2, front: this.width / 2, height: this.isCrouching ? h * CROUCH_SQUASH : h };
    }
    const pose = this.isCrouching && m.crouch ? m.crouch : m.idle;
    const squash = this.isCrouching && !m.crouch ? CROUCH_SQUASH : 1;
    return { back: -pose.back * drawH, front: pose.front * drawH, height: pose.top * drawH * squash };
  }

  getHurtbox() {
    const { back, front, height } = this.getBodyBox();
    return {
      x: this.facing === 1 ? this.x - back : this.x - front,
      y: this.y - height,
      width: back + front,
      height
    };
  }

  // Socos e chutes altos terminam onde o punho/pe do sprite termina.
  _getMoveBox(move) {
    const hb = move.hitbox;
    const pose = SPRITE_METRICS[this.id]?.[move.reachPose];
    if (!pose) return hb;
    const drawH = this.height * SPRITE_SCALE;
    const reach = pose.reach * drawH + 8;
    return {
      offsetX: hb.offsetX,
      offsetY: move.followTip ? -pose.tipY * drawH - hb.height * 0.4 : hb.offsetY,
      width: Math.max(30, reach - hb.offsetX),
      height: hb.height
    };
  }

  getActiveHitbox() {
    if (!this.currentMove || !this.currentMove.hitbox) return null;
    const m = this.currentMove;
    if (this.moveElapsed < m.startup || this.moveElapsed > m.startup + (m.active || 0)) {
      return null;
    }
    const hb = this._getMoveBox(m);
    return {
      x: this.facing === 1 ? this.x + hb.offsetX : this.x - hb.offsetX - hb.width,
      y: this.y + hb.offsetY,
      width: hb.width,
      height: hb.height
    };
  }
}

export class CombatEngine {
  constructor(p1Config = {}, p2Config = {}, options = {}) {
    this.fighters = [
      new FighterState(0, p1Config),
      new FighterState(1, p2Config)
    ];
    this.cpuEnabled = Boolean(options.cpuEnabled);
    this.aiDecisionTimer = 0;
    this.aiCurrentInput = {};

    this.round = 1;
    this.roundTimer = ARENA.ROUND_TIME;
    this.phase = 'intro'; // intro | fight | finish_him | round_over | match_over
    this.phaseTimer = 1.6;
    this.bannerText = 'ROUND 1';
    this.bannerTimer = 0; // > 0: banner temporario (nome da ultimate)
    this.winnerSlot = null;
    this.fatalityTriggered = false;

    this.projectiles = [];
    this.scheduledActions = []; // Timed summons & visual pulses
    this.arenaField = null;     // Active arena effect (e.g. flooded_floor)
    this.vfxEvents = [];
    this.sfxEvents = [];

    this.hitstopTimer = 0;
    this.screenShake = 0;
    this.darkenScreen = 0;
    this.nextProjectileId = 1;
    this.nextVfxId = 1;
  }

  consumeEvents() {
    const vfx = this.vfxEvents;
    const sfx = this.sfxEvents;
    this.vfxEvents = [];
    this.sfxEvents = [];
    return { vfx, sfx };
  }

  emitVfx(event) {
    this.vfxEvents.push({ id: this.nextVfxId++, ...event });
  }

  emitSfx(name) {
    this.sfxEvents.push(name);
  }

  startNextRound() {
    this.round += 1;
    this.roundTimer = ARENA.ROUND_TIME;
    this.phase = 'intro';
    this.phaseTimer = 1.6;
    this.bannerText = `ROUND ${this.round}`;
    this.fatalityTriggered = false;
    this.bannerTimer = 0;
    this.hitstopTimer = 0;
    this.darkenScreen = 0;
    this.projectiles = [];
    this.scheduledActions = [];
    this.arenaField = null;
    this.fighters[0].resetForRound(320, 1);
    this.fighters[1].resetForRound(ARENA.WIDTH - 320, -1);
    this.emitSfx('announcer_round');
  }

  resetMatch() {
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.round = 0;
    this.winnerSlot = null;
    this.startNextRound();
  }

  step(dt, inputs = [{}, {}]) {
    const clampedDt = Math.min(dt, 0.05);

    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - clampedDt * 55);
    if (this.darkenScreen > 0 && !this.fatalityTriggered) {
      this.darkenScreen = Math.max(0, this.darkenScreen - clampedDt * 1.2);
    }

    // Le os botoes antes do hitstop, senao toques durante o impacto se perdem
    const canAct = this.phase === 'fight' || this.phase === 'finish_him';
    this.fighters[0].captureInput(inputs[0] || {}, canAct);
    if (!this.cpuEnabled) this.fighters[1].captureInput(inputs[1] || {}, canAct);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= clampedDt;
      return;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= clampedDt;
      if (this.bannerTimer <= 0 && canAct) {
        this.bannerText = this.phase === 'finish_him' ? 'FINISH HIM!' : '';
      }
    }

    // Update arena field timer (e.g. Vitão's Galpão Submerso)
    if (this.arenaField) {
      this.arenaField.timer -= clampedDt;
      if (this.arenaField.timer <= 0) {
        this.arenaField = null;
      }
    }

    if (this.phase === 'intro') {
      this.phaseTimer -= clampedDt;
      if (this.phaseTimer <= 0.45 && this.bannerText !== 'FIGHT!') {
        this.bannerText = 'FIGHT!';
        this.emitSfx('announcer_fight');
      }
      if (this.phaseTimer <= 0) {
        this.phase = 'fight';
        this.bannerText = '';
      }
      this._updateFighterPhysicsOnly(clampedDt);
      return;
    }

    if (this.phase === 'round_over') {
      this.phaseTimer -= clampedDt;
      this._updateFighterPhysicsOnly(clampedDt);
      this._updateScheduledActions(clampedDt);
      if (this.phaseTimer <= 0) {
        if (this.fighters[0].roundsWon >= ARENA.ROUNDS_TO_WIN) {
          this.phase = 'match_over';
          this.winnerSlot = 0;
          this.bannerText = `${this.fighters[0].name} WINS!`;
        } else if (this.fighters[1].roundsWon >= ARENA.ROUNDS_TO_WIN) {
          this.phase = 'match_over';
          this.winnerSlot = 1;
          this.bannerText = `${this.fighters[1].name} WINS!`;
        } else {
          this.startNextRound();
        }
      }
      return;
    }

    if (this.phase === 'match_over') {
      this._updateFighterPhysicsOnly(clampedDt);
      return;
    }

    if (this.phase === 'fight') {
      this.roundTimer -= clampedDt;
      if (this.roundTimer <= 0) {
        this.roundTimer = 0;
        this._resolveTimeOut();
        return;
      }
    } else if (this.phase === 'finish_him') {
      // O tempo para enquanto a fatality esta sendo executada
      const executing = this.fighters.some(f => f.state === STATES.FATALITY_EXEC);
      if (!executing) this.phaseTimer -= clampedDt;
      if (this.phaseTimer <= 0) {
        const loser = this.fighters.find(f => f.state === STATES.DIZZY);
        if (loser) {
          loser.state = STATES.DEAD;
          const winner = this.fighters[1 - loser.slot];
          this._finishRound(winner.slot, false);
        }
        return;
      }
    }

    const p1Input = inputs[0] || {};
    const p2Input = this.cpuEnabled ? this._computeCpuInput(clampedDt) : (inputs[1] || {});
    if (this.cpuEnabled) this.fighters[1].captureInput(p2Input);
    const resolvedInputs = [p1Input, p2Input];

    for (let i = 0; i < 2; i++) {
      const f = this.fighters[i];
      const opp = this.fighters[1 - i];
      this._updateFighter(f, opp, resolvedInputs[i], clampedDt);
    }

    this._resolveBodyPush();
    this._updateScheduledActions(clampedDt);
    this._updateProjectiles(clampedDt);
    this._checkMeleeCollisions();
  }

  _updateScheduledActions(dt) {
    const due = [];
    this.scheduledActions = this.scheduledActions.filter(act => {
      act.delay -= dt;
      if (act.delay > 0) return true;
      due.push(act);
      return false;
    });
    for (const act of due) {
      // Acoes que causam dano so valem enquanto a luta esta rolando
      if (act.visual || this.phase === 'fight' || this.phase === 'finish_him') act.run();
    }
  }

  // Remove tudo que ainda poderia causar dano (mantem efeitos puramente visuais)
  _clearHazards() {
    this.projectiles = [];
    this.scheduledActions = this.scheduledActions.filter(act => act.visual);
  }

  _updateFighterPhysicsOnly(dt) {
    for (const f of this.fighters) {
      f.animTime += dt;
      if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
      if (!f.isGrounded || f.vy < 0) {
        f.vy += ARENA.GRAVITY * dt;
        f.y += f.vy * dt;
        if (f.y >= ARENA.GROUND_Y) {
          f.y = ARENA.GROUND_Y;
          f.vy = 0;
          f.vx *= 0.3;
        }
      }
      f.x = Math.max(ARENA.LEFT_WALL, Math.min(ARENA.RIGHT_WALL, f.x + f.vx * dt));
      if (f.isGrounded) f.vx *= 0.82;
    }
  }

  _updateFighter(f, opp, input, dt) {
    f.animTime += dt;
    if (f.flashTimer > 0) f.flashTimer = Math.max(0, f.flashTimer - dt);
    if (f.invulnTimer > 0) f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    if (f.bufferTimer > 0) {
      f.bufferTimer -= dt;
      if (f.bufferTimer <= 0) f.clearBuffer();
    }
    if (f.specialLockTimer > 0) f.specialLockTimer = Math.max(0, f.specialLockTimer - dt);

    // Update reflect shield timer
    if (f.reflectShield) {
      f.reflectShield.timer -= dt;
      if (f.reflectShield.timer <= 0) f.reflectShield = null;
    }

    // Update timed stat modifiers
    for (const [key, mod] of f.modifiers.entries()) {
      mod.timer -= dt;
      if (mod.timer <= 0) f.modifiers.delete(key);
    }

    if (this.phase === 'fight') {
      f.meter = Math.min(f.maxMeter, f.meter + dt * 2.8);
    }

    for (const key of Object.keys(f.cooldowns)) {
      f.cooldowns[key] = Math.max(0, f.cooldowns[key] - dt);
    }

    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.comboCount = 0;
    }

    if (f.state === STATES.DIZZY || f.state === STATES.DEAD || f.state === STATES.WIN) {
      f.vx *= 0.85;
      this._applyPhysics(f, dt);
      return;
    }

    if (f.state === STATES.FROZEN) {
      f.freezeTimer -= dt;
      f.vx = 0;
      if (f.freezeTimer <= 0) {
        f.state = STATES.IDLE;
        this.emitVfx({ type: 'shatter', x: f.x, y: f.y - 100, sprite: 'star_08.png', color: '#88eeff', scale: 0.7 });
      }
      this._applyPhysics(f, dt);
      return;
    }

    if (f.state === STATES.HIT_STUN || f.state === STATES.BLOCK_STUN || f.state === STATES.KNOCKDOWN) {
      f.hitstunTimer -= dt;
      if (f.hitstunTimer > 0 || !f.isGrounded) {
        this._applyPhysics(f, dt);
        return;
      }
      // Recuperou: segue adiante e ja aceita comando neste mesmo quadro
      if (f.state === STATES.KNOCKDOWN) f.invulnTimer = WAKEUP_INVULN_TIME;
      f.state = STATES.IDLE;
      f.vx = 0;
    }

    if (f.state === STATES.ATTACK || f.state === STATES.SPECIAL || f.state === STATES.FATALITY_EXEC) {
      f.moveElapsed += dt;
      const m = f.currentMove;

      if (f.state === STATES.SPECIAL || f.state === STATES.FATALITY_EXEC) {
        if (!f.moveHasHit && f.moveElapsed >= m.startup) {
          this._executeAbilityPayload(f, opp, m);
          f.moveHasHit = true;
        }
      }

      const totalDuration = m.startup + (m.active || 0) + m.recovery;
      if (f.moveElapsed < totalDuration || this.phase === 'round_over') {
        // Golpe que conectou pode ser cancelado em especial (combo)
        const slot = ABILITY_SLOT[f.bufferedAction];
        if (
          f.state === STATES.ATTACK && f.moveHasHit && slot !== undefined &&
          this._canUseAbility(f, f.abilities[slot])
        ) {
          f.clearBuffer();
          this._startAbility(f, opp, f.abilities[slot]);
        }
        this._applyPhysics(f, dt);
        return;
      }
      f.state = f.isGrounded ? STATES.IDLE : STATES.JUMP;
      f.currentMove = null;
      f.moveElapsed = 0;
      f.moveHasHit = false;
    }

    if (f.isGrounded) {
      f.facing = opp.x >= f.x ? 1 : -1;
    }

    const crouch = Boolean(input.down) && f.isGrounded;
    const block = Boolean(input.block) && f.isGrounded;
    f.isCrouching = crouch;

    // 1. Especiais e fatality
    const action = f.bufferedAction;
    const slot = ABILITY_SLOT[action];
    if (slot !== undefined && this._canUseAbility(f, f.abilities[slot])) {
      f.clearBuffer();
      this._startAbility(f, opp, f.abilities[slot]);
      this._applyPhysics(f, dt);
      return;
    }

    // 2. Socos e chutes
    if (action === 'punch' || action === 'kick') {
      const low = crouch || f.bufferedDown;
      let moveKey;
      if (!f.isGrounded) moveKey = 'jump_kick';
      else if (action === 'punch') moveKey = low ? 'uppercut' : 'high_punch';
      else moveKey = low ? 'low_kick' : 'high_kick';
      f.clearBuffer();
      f.isCrouching = moveKey === 'low_kick';
      this._startMelee(f, MELEE_MOVES[moveKey]);
      this._applyPhysics(f, dt);
      return;
    }

    // 3. Blocking
    if (block) {
      f.vx = 0;
      f.state = crouch ? STATES.CROUCH_BLOCK : STATES.BLOCK;
      this._applyPhysics(f, dt);
      return;
    }

    // 4. Movement & Jump (respecting speed buffs/debuffs + flooded floor!)
    const effectiveSpeed = f.speed * f.getMoveSpeedMultiplier(this.arenaField);
    if (f.isGrounded) {
      if (input.up) {
        f.vy = f.jumpForce;
        f.vx = input.right ? effectiveSpeed * 0.85 : input.left ? -effectiveSpeed * 0.85 : 0;
        f.state = STATES.JUMP;
        f.isCrouching = false;
        this.emitVfx({ type: 'dust', x: f.x, y: ARENA.GROUND_Y - 10, sprite: 'smoke_01.png', color: '#cccccc', scale: 0.35 });
      } else if (crouch) {
        f.vx = 0;
        f.state = STATES.CROUCH;
      } else if (input.left) {
        f.vx = -effectiveSpeed;
        f.state = f.facing === -1 ? STATES.WALK_FORWARD : STATES.WALK_BACKWARD;
      } else if (input.right) {
        f.vx = effectiveSpeed;
        f.state = f.facing === 1 ? STATES.WALK_FORWARD : STATES.WALK_BACKWARD;
      } else {
        f.vx = 0;
        f.state = STATES.IDLE;
      }
    } else if (input.left !== input.right && (input.left || input.right)) {
      // Leve controle no ar
      const max = effectiveSpeed * 0.85;
      f.vx = Math.max(-max, Math.min(max, f.vx + (input.right ? 1 : -1) * 1100 * dt));
    }

    this._applyPhysics(f, dt);
  }

  _applyPhysics(f, dt) {
    if (!f.isGrounded || f.vy < 0) {
      f.vy += ARENA.GRAVITY * dt;
      f.y += f.vy * dt;
      if (f.y >= ARENA.GROUND_Y) {
        f.y = ARENA.GROUND_Y;
        f.vy = 0;
        const landedAirKick = f.state === STATES.ATTACK && f.currentMove?.id === 'jump_kick';
        if (f.state === STATES.JUMP || landedAirKick) {
          f.state = STATES.IDLE;
          f.vx = 0;
          f.currentMove = null;
          f.moveHasHit = false;
        }
      }
    }
    f.x += f.vx * dt;
    f.x = Math.max(ARENA.LEFT_WALL, Math.min(ARENA.RIGHT_WALL, f.x));
    if (f.isGrounded && (f.state === STATES.ATTACK || f.state === STATES.SPECIAL || f.state === STATES.HIT_STUN || f.state === STATES.BLOCK_STUN || f.state === STATES.KNOCKDOWN)) {
      f.vx *= Math.pow(0.05, dt);
    }
  }

  _resolveBodyPush() {
    const [a, b] = this.fighters;
    if (a.state === STATES.DEAD || b.state === STATES.DEAD) return;
    const dir = b.x === a.x ? a.facing : Math.sign(b.x - a.x);
    // Usa o lado do corpo que esta de frente para o outro lutador
    const side = (f, toward) => {
      const box = f.getBodyBox();
      return f.facing === toward ? box.front : box.back;
    };
    const minDist = (side(a, dir) + side(b, -dir)) * 0.92;
    const overlap = minDist - Math.abs(b.x - a.x);
    if (overlap <= 0 || Math.abs(a.y - b.y) >= 120) return;

    const clamp = x => Math.max(ARENA.LEFT_WALL, Math.min(ARENA.RIGHT_WALL, x));
    a.x = clamp(a.x - dir * overlap * 0.5);
    b.x = clamp(b.x + dir * overlap * 0.5);
    // Encostado na parede: quem tem espaco absorve o resto
    const rest = minDist - Math.abs(b.x - a.x);
    if (rest > 0.01) {
      if (a.x === ARENA.LEFT_WALL || a.x === ARENA.RIGHT_WALL) b.x = clamp(b.x + dir * rest);
      else a.x = clamp(a.x - dir * rest);
    }
  }

  _startMelee(f, move) {
    f.state = STATES.ATTACK;
    f.invulnTimer = 0;
    f.currentMove = move;
    f.moveElapsed = 0;
    f.moveHasHit = false;
    if (f.isGrounded) f.vx = f.facing * 90;
    this.emitSfx('whoosh');
  }

  _canUseAbility(f, abilityId) {
    const ab = ABILITIES[abilityId];
    if (!ab) return false;
    if (f.specialLockTimer > 0 && ab.type !== 'fatality') return false;
    if (ab.type === 'fatality' && this.phase === 'finish_him') return true;
    if ((f.cooldowns[abilityId] || 0) > 0) return false;
    return f.meter >= ab.meterCost;
  }

  _startAbility(f, opp, abilityId) {
    const ab = ABILITIES[abilityId];
    const isFatalityFinish = ab.type === 'fatality' && this.phase === 'finish_him';
    if (!isFatalityFinish) {
      f.meter = Math.max(0, f.meter - ab.meterCost);
    }
    f.cooldowns[abilityId] = ab.cooldown;
    f.state = ab.type === 'fatality' ? STATES.FATALITY_EXEC : STATES.SPECIAL;
    f.currentMove = ab;
    f.moveElapsed = 0;
    f.moveHasHit = false;
    f.vx = 0;
    f.isCrouching = false;
    f.invulnTimer = 0;
    f.pendingSkyStrikeX = opp.x;

    if (ab.type === 'fatality') {
      this.darkenScreen = 0.78;
      this.bannerText = isFatalityFinish ? 'FATALITY!' : ab.name.toUpperCase();
      this.bannerTimer = isFatalityFinish ? 0 : ABILITY_BANNER_TIME;
    }

    this.emitVfx({
      type: 'cast_aura',
      x: f.x,
      y: f.y - 110,
      sprite: ab.vfx.core,
      color: ab.vfx.color,
      scale: ab.vfx.scale * 0.9,
      duration: 0.35
    });
    this.emitSfx(ab.sfx || 'special');
  }

  _applySelfMechanicIfAny(f, ab) {
    const mech = ab.requiresNewMechanic;
    if (!mech) return false;

    // Mirror reflect shield (Sauro's Espelho do Gênio)
    if (mech.mechanic === 'ability_reflect') {
      f.reflectShield = {
        timer: mech.duration || 0.65,
        multiplier: mech.reflectedDamageMultiplier || 0.8,
        allowedTypes: mech.allowedTypes || ['projectile', 'pull_projectile', 'sky_strike'],
        consumeOnReflect: mech.consumeOnReflect !== false
      };
      this.emitVfx({
        type: 'cast_aura',
        abilityId: ab.id,
        x: f.x + f.facing * 40,
        y: f.y - 110,
        facing: f.facing,
        sprite: ab.vfx.core,
        color: ab.vfx.color,
        scale: ab.vfx.scale,
        duration: mech.duration || 0.65
      });
      return true;
    }

    // Self buffs (Pedro's Reclamação Infinita, Airto's Banquete, Leozin's Pó Turbo, Ju's Balança)
    if (mech.mechanic === 'timed_stat_modifier' || mech.mechanic === 'dual_timed_stat_modifier') {
      const hasSelfBuff =
        mech.selfDamageMultiplier ||
        mech.selfDamageTakenMultiplier ||
        mech.selfChipTakenMultiplier ||
        mech.selfMoveSpeedMultiplier;
      if (hasSelfBuff) {
        f.applyModifier(ab.id, {
          duration: mech.duration || 4.0,
          damageMultiplier: mech.selfDamageMultiplier || 1,
          damageTakenMultiplier: mech.selfDamageTakenMultiplier || 1,
          chipTakenMultiplier: mech.selfChipTakenMultiplier || 1,
          moveSpeedMultiplier: mech.selfMoveSpeedMultiplier || 1,
          color: ab.vfx.color
        });
        this.emitVfx({
          type: 'cast_aura',
          abilityId: ab.id,
          x: f.x,
          y: f.y - 110,
          facing: f.facing,
          sprite: ab.vfx.burst || ab.vfx.core,
          color: ab.vfx.color,
          scale: ab.vfx.scale,
          duration: 0.45
        });
      }
      // Pure self-buff abilities (damage === 0) finish here
      if (ab.damage === 0) return true;
    }

    return false;
  }

  _executeAbilityPayload(f, opp, ab) {
    const mech = ab.requiresNewMechanic;

    // Handle pure self-buffs / reflect shield first
    const consumedAsPureSelf = this._applySelfMechanicIfAny(f, ab);
    if (consumedAsPureSelf) return;

    // Assist Summon (Pedro's Dupla Cabeluda: 2 independent hits, 9 dmg each, cap 18)
    if (mech && mech.mechanic === 'assist_summon') {
      const count = mech.summons || 2;
      const interval = mech.interval || 0.22;
      const perHitMove = { ...ab, damage: mech.damagePerSummon || Math.round(ab.damage / count) };
      for (let s = 0; s < count; s++) {
        this.scheduledActions.push({
          delay: s * interval,
          run: () => {
            const hb = ab.hitbox;
            const box = {
              x: f.facing === 1 ? f.x + hb.offsetX + s * 35 : f.x - hb.offsetX - hb.width - s * 35,
              y: f.y + hb.offsetY,
              width: hb.width,
              height: hb.height
            };
            this.emitVfx({
              type: 'slash_wave',
              abilityId: ab.id,
              x: box.x + box.width / 2,
              y: box.y + box.height / 2,
              facing: f.facing,
              sprite: ab.vfx.core,
              color: ab.vfx.color,
              scale: ab.vfx.scale,
              duration: 0.35
            });
            if (this._boxHits(ab, box, opp)) {
              this._applyHit(f, opp, perHitMove, opp.x, opp.y - 110);
            }
          }
        });
      }
      return;
    }

    if (ab.type === 'projectile' || ab.type === 'pull_projectile') {
      const p = ab.projectile;
      this.projectiles.push({
        id: this.nextProjectileId++,
        ownerSlot: f.slot,
        ability: ab,
        damageMultiplier: 1,
        x: f.x + f.facing * 65,
        y: f.y + p.offsetY,
        vx: f.facing * p.speed,
        width: p.width,
        height: p.height,
        traveled: 0,
        maxRange: p.maxRange,
        facing: f.facing,
        life: 0
      });
      return;
    }

    if (ab.type === 'sky_strike') {
      const targetX = f.pendingSkyStrikeX ?? opp.x;
      this._triggerSkyStrike(f, opp, ab, targetX, 1, true);
      return;
    }

    if (ab.type === 'teleport_strike') {
      this.emitVfx({
        type: 'burst',
        abilityId: ab.id,
        x: f.x,
        y: f.y - 100,
        facing: f.facing,
        sprite: ab.vfx.core,
        color: ab.vfx.color,
        scale: 0.8,
        duration: 0.4
      });

      if (mech && mech.mechanic === 'escape_teleport') {
        // Renato's Fuga Romântica: strike if nearby, then escape to the FARTHEST side!
        if (Math.abs(opp.x - f.x) < 190) {
          this._applyHit(f, opp, ab, opp.x, opp.y - 110);
        }
        const leftExit = ARENA.LEFT_WALL + 80;
        const rightExit = ARENA.RIGHT_WALL - 80;
        const distLeft = Math.abs(opp.x - leftExit);
        const distRight = Math.abs(opp.x - rightExit);
        const minExit = mech.minimumExitDistance || 360;
        let destX = distLeft >= distRight ? leftExit : rightExit;
        if (Math.abs(destX - opp.x) < minExit) {
          destX = opp.x < ARENA.WIDTH / 2 ? rightExit : leftExit;
        }
        f.x = Math.max(ARENA.LEFT_WALL, Math.min(ARENA.RIGHT_WALL, destX));
        f.facing = opp.x >= f.x ? 1 : -1;
      } else {
        // Standard offensive teleport behind opponent
        const behindX = opp.x - opp.facing * 95;
        f.x = Math.max(ARENA.LEFT_WALL, Math.min(ARENA.RIGHT_WALL, behindX));
        f.facing = opp.x >= f.x ? 1 : -1;
        if (Math.abs(opp.x - f.x) < 165) {
          this._applyHit(f, opp, ab, opp.x, opp.y - 110);
        }
      }

      this.emitVfx({
        type: 'burst',
        x: f.x,
        y: f.y - 100,
        sprite: ab.vfx.burst,
        color: ab.vfx.glowColor,
        scale: 0.85,
        duration: 0.4
      });
      return;
    }

    if (ab.type === 'wave_slash') {
      const hb = ab.hitbox;
      const box = {
        x: f.facing === 1 ? f.x + hb.offsetX : f.x - hb.offsetX - hb.width,
        y: f.y + hb.offsetY,
        width: hb.width,
        height: hb.height
      };
      this.emitVfx({
        type: 'slash_wave',
        abilityId: ab.id,
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        facing: f.facing,
        sprite: ab.vfx.core,
        color: ab.vfx.color,
        scale: ab.vfx.scale,
        duration: 0.32
      });
      if (this._boxHits(ab, box, opp)) {
        this._applyHit(f, opp, ab, opp.x, opp.y - 110);
      }
      return;
    }

    if (ab.type === 'ground_wave') {
      this.screenShake = Math.max(this.screenShake, ab.screenShake || 10);
      const summonCount = mech?.mechanic === 'ground_wave_summon_visual' ? (mech.summons || 2) : 1;
      const visualInterval = mech?.visualInterval || 0.18;

      for (let s = 0; s < summonCount; s++) {
        this.scheduledActions.push({
          visual: true,
          delay: s * visualInterval,
          run: () => {
            for (let i = 1; i <= 4; i++) {
              this.emitVfx({
                type: 'ground_burst',
                abilityId: i === 2 ? ab.id : null,
                x: f.x + f.facing * (i * 105),
                y: ARENA.GROUND_Y - 25,
                facing: f.facing,
                sprite: ab.vfx.trail[i % ab.vfx.trail.length],
                color: ab.vfx.color,
                scale: 0.68,
                duration: 0.45
              });
            }
          }
        });
      }

      // Arena field effect (Vitão's Galpão Submerso)
      if (mech && mech.mechanic === 'arena_field') {
        this.arenaField = {
          fieldId: mech.fieldId || 'flooded_floor',
          ownerSlot: f.slot,
          timer: mech.duration || 5.0,
          ownerMoveSpeedMultiplier: mech.ownerMoveSpeedMultiplier || 1.2,
          opponentMoveSpeedMultiplier: mech.opponentMoveSpeedMultiplier || 0.92,
          color: ab.vfx.color
        };
      }

      const dist = (opp.x - f.x) * f.facing;
      if (dist >= -40 && dist <= (ab.range || 440) && opp.isGrounded) {
        this._applyHit(f, opp, ab, opp.x, ARENA.GROUND_Y - 40);
      }
      return;
    }

    if (ab.type === 'fatality') {
      this.screenShake = ab.screenShake || 22;
      this.emitVfx({
        type: 'fatality_explosion',
        x: opp.x,
        y: opp.y - 100,
        sprite: ab.vfx.core,
        burst: ab.vfx.burst,
        impact: ab.vfx.impact,
        color: ab.vfx.color,
        scale: ab.vfx.scale,
        duration: 1.0
      });
      this._applyHit(f, opp, ab, opp.x, opp.y - 110);
    }
  }

  _triggerSkyStrike(attacker, defender, ab, targetX, damageScale = 1, allowReflect = true) {
    const strikeBox = {
      x: targetX - (ab.strikeWidth || 130) / 2,
      y: 0,
      width: ab.strikeWidth || 130,
      height: ARENA.GROUND_Y
    };

    // Check Sauro's Espelho do Gênio reflect on sky_strike!
    if (
      allowReflect &&
      defender.reflectShield &&
      defender.reflectShield.allowedTypes.includes('sky_strike') &&
      rectsOverlap(strikeBox, defender.getHurtbox())
    ) {
      const mult = defender.reflectShield.multiplier || 0.8;
      if (defender.reflectShield.consumeOnReflect) defender.reflectShield = null;
      this.emitVfx({ type: 'cast_aura', x: defender.x, y: defender.y - 120, sprite: 'flare_01.png', color: '#53cfff', scale: 0.95, duration: 0.35 });
      this.emitSfx('block');
      // Reflect sky strike back onto original attacker!
      this._triggerSkyStrike(defender, attacker, ab, attacker.x, mult, false);
      return;
    }

    const pulses = ab.requiresNewMechanic?.visualPulses || 1;
    const pulseInterval = ab.requiresNewMechanic?.visualPulseInterval || 0.20;
    for (let p = 0; p < pulses; p++) {
      this.scheduledActions.push({
        visual: true,
        delay: p * pulseInterval,
        run: () => {
          this.emitVfx({
            type: 'sky_strike',
            abilityId: ab.id,
            x: targetX,
            y: ARENA.GROUND_Y,
            facing: attacker.facing,
            sprite: ab.vfx.core,
            trail: ab.vfx.trail,
            impact: ab.vfx.impact,
            color: ab.vfx.color,
            scale: ab.vfx.scale,
            duration: 0.42
          });
        }
      });
    }

    this.screenShake = Math.max(this.screenShake, ab.screenShake || 8);
    if (rectsOverlap(strikeBox, defender.getHurtbox())) {
      const scaledMove = damageScale === 1 ? ab : { ...ab, damage: Math.max(1, Math.round(ab.damage * damageScale)) };
      this._applyHit(attacker, defender, scaledMove, targetX, defender.y - 110);
    }
  }

  _updateProjectiles(dt) {
    for (const proj of [...this.projectiles]) {
      if (!this.projectiles.includes(proj)) continue; // removido por um acerto neste quadro
      const remove = () => { this.projectiles = this.projectiles.filter(p => p !== proj); };
      const stepX = proj.vx * dt;
      proj.x += stepX;
      proj.traveled += Math.abs(stepX);
      proj.life += dt;

      const owner = this.fighters[proj.ownerSlot];
      const opp = this.fighters[1 - proj.ownerSlot];
      const box = {
        x: proj.x - proj.width / 2,
        y: proj.y - proj.height / 2,
        width: proj.width,
        height: proj.height
      };

      if (this._boxHits(proj.ability, box, opp)) {
        // Check Sauro's Espelho do Gênio reflect!
        if (
          opp.reflectShield &&
          opp.reflectShield.allowedTypes.includes(proj.ability.type)
        ) {
          proj.ownerSlot = opp.slot;
          proj.facing = -proj.facing;
          proj.vx = -proj.vx;
          proj.traveled = 0;
          proj.damageMultiplier *= (opp.reflectShield.multiplier || 0.8);
          if (opp.reflectShield.consumeOnReflect) opp.reflectShield = null;
          this.emitVfx({ type: 'cast_aura', x: proj.x, y: proj.y, sprite: 'flare_01.png', color: '#53cfff', scale: 0.9, duration: 0.3 });
          this.emitSfx('block');
          continue;
        }

        const blocked = this._isAttackBlocked(proj.ability, opp);
        const moveToApply = proj.damageMultiplier === 1
          ? proj.ability
          : { ...proj.ability, damage: Math.max(1, Math.round(proj.ability.damage * proj.damageMultiplier)) };
        this._applyHit(owner, opp, moveToApply, proj.x, proj.y);

        if (!blocked && proj.ability.type === 'pull_projectile' && opp.state !== STATES.DEAD) {
          const side = opp.x >= owner.x ? 1 : -1;
          opp.x = Math.max(ARENA.LEFT_WALL, Math.min(ARENA.RIGHT_WALL, owner.x + side * 115));
          opp.vx = 0;
        }
        remove();
        continue;
      }

      if (proj.traveled >= proj.maxRange || proj.x < 0 || proj.x > ARENA.WIDTH) {
        remove();
      }
    }
  }

  // Pode ser atingido? (caido no chao, levantando ou nocauteado = nao)
  _canBeHit(defender) {
    if (defender.state === STATES.DEAD || defender.invulnTimer > 0) return false;
    return !(defender.state === STATES.KNOCKDOWN && defender.isGrounded);
  }

  // Ataques HIGH passam por cima de quem esta agachado
  _boxHits(move, box, defender) {
    if (!this._canBeHit(defender)) return false;
    if (move.zone === HIT_ZONE.HIGH && defender.isCrouching) return false;
    return rectsOverlap(box, defender.getHurtbox());
  }

  _checkMeleeCollisions() {
    // Primeiro detecta, depois aplica: golpes simultaneos acertam os dois lados
    const hits = [];
    for (let i = 0; i < 2; i++) {
      const attacker = this.fighters[i];
      const defender = this.fighters[1 - i];
      if (attacker.state !== STATES.ATTACK || attacker.moveHasHit) continue;

      const hitbox = attacker.getActiveHitbox();
      if (!hitbox || !this._boxHits(attacker.currentMove, hitbox, defender)) continue;

      // Faisca no ponto de contato real (meio da area de sobreposicao)
      const hurt = defender.getHurtbox();
      const mid = (aPos, aLen, bPos, bLen) => (Math.max(aPos, bPos) + Math.min(aPos + aLen, bPos + bLen)) / 2;
      hits.push({
        attacker,
        defender,
        move: attacker.currentMove,
        x: mid(hitbox.x, hitbox.width, hurt.x, hurt.width),
        y: mid(hitbox.y, hitbox.height, hurt.y, hurt.height)
      });
    }
    for (const h of hits) {
      h.attacker.moveHasHit = true;
      this._applyHit(h.attacker, h.defender, h.move, h.x, h.y);
    }
  }

  _isAttackBlocked(move, defender) {
    if (defender.state === STATES.DIZZY || defender.state === STATES.FROZEN) return false;
    if (move.type === 'fatality' && this.phase === 'finish_him') return false;
    const stunnedBlock = defender.state === STATES.BLOCK_STUN;
    if (defender.state === STATES.BLOCK || (stunnedBlock && !defender.isCrouching)) {
      return move.zone !== HIT_ZONE.LOW;
    }
    if (defender.state === STATES.CROUCH_BLOCK || (stunnedBlock && defender.isCrouching)) {
      return move.zone !== HIT_ZONE.OVERHEAD;
    }
    return false;
  }

  _applyHit(attacker, defender, move, hitX, hitY) {
    // Fora da luta, ou com o alvo intocavel, nenhum golpe conta
    if (this.phase !== 'fight' && this.phase !== 'finish_him') return;
    if (this.phase === 'finish_him' && defender.state !== STATES.DIZZY) return;
    if (move.type !== 'fatality' && !this._canBeHit(defender)) return;

    // Empurra sempre para longe do atacante, mesmo se ele trocou de lado
    const pushDir = Math.sign(defender.x - attacker.x) || attacker.facing;
    const blocked = this._isAttackBlocked(move, defender);

    if (blocked) {
      const rawChip = (move.chipDamage ?? 1) * defender.getChipTakenMultiplier();
      const chip = Math.max(0, Math.round(rawChip));
      defender.health = Math.max(1, defender.health - chip);
      defender.state = STATES.BLOCK_STUN;
      defender.hitstunTimer = move.blockstun || 0.16;
      defender.vx = pushDir * ((move.knockbackX || 120) * 0.45);
      attacker.meter = Math.min(attacker.maxMeter, attacker.meter + 4);
      defender.meter = Math.min(defender.maxMeter, defender.meter + 5);
      this.hitstopTimer = 0.04;
      this.emitVfx({ type: 'block_spark', x: hitX, y: hitY, sprite: 'star_08.png', color: '#66ccff', scale: 0.4, duration: 0.18 });
      this.emitSfx('block');
      return;
    }

    // Apply combo scaling + attacker damage buff + defender damage reduction
    attacker.comboCount += 1;
    attacker.comboTimer = 2.0;
    const comboScale = Math.max(0.45, 1 - (attacker.comboCount - 1) * 0.12);
    const dmg = Math.max(
      1,
      Math.round((move.damage || 10) * comboScale * attacker.getDamageMultiplier() * defender.getDamageTakenMultiplier())
    );

    defender.health = Math.max(0, defender.health - dmg);
    defender.flashTimer = 0.14;
    defender.isCrouching = false;
    defender.currentMove = null;
    attacker.meter = Math.min(attacker.maxMeter, attacker.meter + (move.meterGain || 8));
    defender.meter = Math.min(defender.maxMeter, defender.meter + 7);

    // Apply on-hit debuffs (special_lock, slow, damage debuff)
    const mech = move.requiresNewMechanic;
    if (mech) {
      if (mech.mechanic === 'special_lock') {
        defender.specialLockTimer = Math.max(defender.specialLockTimer, mech.duration || 1.5);
      } else if (
        (mech.mechanic === 'timed_stat_modifier' || mech.mechanic === 'dual_timed_stat_modifier') &&
        (mech.targetMoveSpeedMultiplier || mech.targetDamageMultiplier)
      ) {
        defender.applyModifier(move.id, {
          duration: mech.duration || 3.0,
          moveSpeedMultiplier: mech.targetMoveSpeedMultiplier || 1,
          damageMultiplier: mech.targetDamageMultiplier || 1,
          color: move.vfx?.color || '#6fa8dc'
        });
      }
    }

    this.emitVfx({
      type: 'hit_spark',
      x: hitX,
      y: hitY,
      sprite: move.vfx?.impact || move.vfx?.sprite || 'spark_01.png',
      color: move.vfx?.color || '#ffaa22',
      scale: move.vfx?.scale || 0.5,
      duration: 0.28
    });

    if (move.bloodBurst) {
      this.emitVfx({
        type: 'blood_burst',
        x: hitX,
        y: hitY,
        facing: attacker.facing,
        sprite: 'smoke_06.png',
        color: '#cc0011',
        scale: 0.55,
        duration: 0.45
      });
    }

    this.hitstopTimer = dmg >= 16 ? 0.08 : 0.045;
    this.screenShake = Math.max(this.screenShake, move.screenShake || (dmg >= 14 ? 7 : 3));
    this.emitSfx(dmg >= 16 ? 'heavy_hit' : 'hit');

    if (this.phase === 'finish_him' && defender.state === STATES.DIZZY) {
      const isFatality = move.type === 'fatality';
      defender.state = STATES.DEAD;
      defender.vx = pushDir * 420;
      defender.vy = -480;
      this.fatalityTriggered = isFatality;
      this._finishRound(attacker.slot, isFatality);
      return;
    }

    if (defender.health <= 0) {
      const isMatchPoint = attacker.roundsWon + 1 >= ARENA.ROUNDS_TO_WIN;
      if (isMatchPoint && this.phase === 'fight') {
        defender.health = 1;
        defender.state = STATES.DIZZY;
        defender.vx = 0;
        defender.vy = 0;
        this.phase = 'finish_him';
        this.phaseTimer = ARENA.FINISH_HIM_DURATION;
        this.bannerText = 'FINISH HIM!';
        this.bannerTimer = 0;
        this._clearHazards();
        attacker.clearBuffer(); // evita finalizar sem querer
        this.darkenScreen = 0.42;
        this.emitSfx('announcer_finish');
        return;
      } else {
        defender.state = STATES.DEAD;
        defender.vx = pushDir * 320;
        defender.vy = -420;
        this._finishRound(attacker.slot, false);
        return;
      }
    }

    if (move.freezeDuration) {
      defender.state = STATES.FROZEN;
      defender.freezeTimer = move.freezeDuration;
      defender.vx = 0;
      return;
    }

    defender.state = move.knockdown ? STATES.KNOCKDOWN : STATES.HIT_STUN;
    defender.hitstunTimer = move.hitstun || 0.30;
    defender.vx = pushDir * (move.knockbackX || 180);
    if (move.knockbackY) {
      defender.vy = move.knockbackY;
    }
  }

  _resolveTimeOut() {
    const [p1, p2] = this.fighters;
    if (p1.health === p2.health) {
      // Empate: ninguem pontua e o round e repetido
      this._clearHazards();
      for (const f of this.fighters) {
        f.state = STATES.IDLE;
        f.vx = 0;
      }
      this.phase = 'round_over';
      this.phaseTimer = 2.2;
      this.bannerTimer = 0;
      this.bannerText = 'EMPATE!';
      return;
    }
    this._finishRound(p1.health > p2.health ? 0 : 1, false);
  }

  _finishRound(winnerSlot, wasFatality) {
    const winner = this.fighters[winnerSlot];
    const loser = this.fighters[1 - winnerSlot];
    winner.roundsWon += 1;
    winner.state = STATES.WIN;
    if (loser.state !== STATES.DEAD) loser.state = STATES.DEAD;
    this._clearHazards();
    for (const f of this.fighters) {
      f.modifiers.clear();
      f.reflectShield = null;
      f.specialLockTimer = 0;
    }
    this.bannerTimer = 0;
    this.phase = 'round_over';
    this.phaseTimer = wasFatality ? 3.2 : 2.2;
    this.bannerText = wasFatality
      ? `FATALITY! ${winner.name} WINS`
      : `${winner.name} WINS ROUND ${this.round}`;
    this.emitSfx(wasFatality ? 'announcer_fatality' : 'announcer_win');
  }

  _computeCpuInput(dt) {
    this.aiDecisionTimer -= dt;
    if (this.aiDecisionTimer > 0) return this.aiCurrentInput;

    const cpu = this.fighters[1];
    cpu.prevInput = {}; // cada decisao conta como um novo aperto
    const player = this.fighters[0];
    const dist = Math.abs(player.x - cpu.x);
    const dirToPlayer = player.x < cpu.x ? 'left' : 'right';
    const input = {};

    this.aiDecisionTimer = 0.16 + Math.random() * 0.22;

    if (this.phase === 'finish_him' && player.state === STATES.DIZZY) {
      if (dist < 180) input.fatality = true;
      else input[dirToPlayer] = true;
      this.aiCurrentInput = input;
      return input;
    }

    if (player.state === STATES.ATTACK && dist < 170 && Math.random() < 0.5) {
      input.block = true;
      this.aiCurrentInput = input;
      return input;
    }

    if (dist > 340) {
      if (cpu.meter >= 30 && Math.random() < 0.40) {
        const usable = ['special1', 'special2', 'special3']
          .filter(b => this._canUseAbility(cpu, cpu.abilities[ABILITY_SLOT[b]]));
        const pick = usable[Math.floor(Math.random() * usable.length)];
        input[pick || dirToPlayer] = true;
      } else {
        input[dirToPlayer] = true;
      }
    } else if (dist > 140) {
      const r = Math.random();
      if (r < 0.42) input[dirToPlayer] = true;
      else if (r < 0.65 && cpu.meter >= 30) input.special3 = true;
      else if (r < 0.80) { input.up = true; input[dirToPlayer] = true; }
      else if (dist < 175) input.kick = true;
      else input[dirToPlayer] = true;
    } else {
      const r = Math.random();
      if (r < 0.28) input.punch = true;
      else if (r < 0.50) input.kick = true;
      else if (r < 0.68) { input.down = true; input.punch = true; }
      else if (r < 0.82) { input.down = true; input.kick = true; }
      else if (cpu.meter >= 100) input.fatality = true;
      else input.block = true;
    }

    this.aiCurrentInput = input;
    return input;
  }

  getSnapshot() {
    return {
      round: this.round,
      roundTimer: Math.ceil(this.roundTimer),
      phase: this.phase,
      bannerText: this.bannerText,
      winnerSlot: this.winnerSlot,
      screenShake: this.screenShake,
      darkenScreen: this.darkenScreen,
      arenaField: this.arenaField ? { ...this.arenaField } : null,
      fighters: this.fighters.map(f => ({
        slot: f.slot,
        id: f.id,
        name: f.name,
        title: f.title,
        color: f.color,
        accentColor: f.accentColor,
        x: Number(f.x.toFixed(2)),
        y: Number(f.y.toFixed(2)),
        vx: Math.round(f.vx),
        vy: Math.round(f.vy),
        facing: f.facing,
        width: f.width,
        height: f.height,
        health: f.health,
        maxHealth: f.maxHealth,
        meter: Math.round(f.meter),
        maxMeter: f.maxMeter,
        roundsWon: f.roundsWon,
        state: f.state,
        isCrouching: f.isCrouching,
        comboCount: f.comboCount,
        flashTimer: f.flashTimer,
        freezeTimer: f.freezeTimer,
        specialLockTimer: Number(f.specialLockTimer.toFixed(2)),
        hasReflectShield: Boolean(f.reflectShield),
        activeModifiers: Array.from(f.modifiers.entries()).map(([id, m]) => ({
          id,
          timer: Number(m.timer.toFixed(2)),
          color: m.color
        })),
        currentMoveId: f.currentMove?.id || null,
        abilities: f.abilities,
        sprites: f.sprites
      })),
      projectiles: this.projectiles.map(p => ({
        id: p.id,
        ownerSlot: p.ownerSlot,
        x: Number(p.x.toFixed(2)),
        y: Number(p.y.toFixed(2)),
        width: p.width,
        height: p.height,
        facing: p.facing,
        life: p.life,
        abilityId: p.ability.id,
        vfx: p.ability.vfx
      }))
    };
  }
}
