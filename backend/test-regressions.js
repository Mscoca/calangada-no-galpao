// Testes de regressao: cada caso reproduz um bug que ja existiu no jogo.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CombatEngine } from './engine/combatEngine.js';
import { ABILITIES } from './engine/abilities.js';
import { MELEE_MOVES, STATES } from './engine/constants.js';
import { loadFighterRoster } from './engine/fighterRegistry.js';

const roster = loadFighterRoster(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'assets'));
const byId = Object.fromEntries(roster.map(f => [f.id, f]));
const dt = 1 / 60;
const tick = (e, n, i = [{}, {}]) => { for (let k = 0; k < n; k++) e.step(dt, i); };
const fight = (a = 'pedro', b = 'renato', gap = 100) => {
  const e = new CombatEngine(byId[a], byId[b]);
  tick(e, 110);
  assert.equal(e.phase, 'fight');
  e.fighters[0].x = 500;
  e.fighters[1].x = 500 + gap;
  return e;
};

let failed = 0;
const test = (name, fn) => {
  try { fn(); console.log(`ok   ${name}`); }
  catch (err) { failed++; console.log(`FAIL ${name}\n     ${err.message.split('\n')[0]}`); }
};

test('flash de dano nao fica preso depois do nocaute', () => {
  const e = fight();
  e.fighters[1].health = 1;
  tick(e, 1, [{ punch: true }, {}]);
  tick(e, 60);
  assert.equal(e.phase, 'round_over');
  assert.equal(e.fighters[1].flashTimer, 0);
});

test('projeteis somem quando o round acaba', () => {
  const e = fight('drago', 'renato', 600);
  tick(e, 1, [{ special1: true }, {}]);
  tick(e, 14);
  assert.equal(e.projectiles.length, 1);
  e._finishRound(0, false);
  assert.equal(e.projectiles.length, 0);
});

test('nome da fatality no meio da luta sai da tela', () => {
  const e = fight('pedro', 'renato', 300);
  e.fighters[0].meter = 100;
  tick(e, 1, [{ fatality: true }, {}]);
  tick(e, 240);
  assert.equal(e.phase, 'fight');
  assert.equal(e.bannerText, '');
});

test('segundo golpe durante o block stun continua defendido', () => {
  const e = fight('pedro', 'renato', 120);
  const [a, d] = e.fighters;
  tick(e, 2, [{}, { block: true }]);
  e._applyHit(a, d, MELEE_MOVES.high_punch, d.x, d.y - 100);
  const hp = d.health;
  e._applyHit(a, d, MELEE_MOVES.high_kick, d.x, d.y - 100);
  assert.equal(d.state, STATES.BLOCK_STUN);
  assert.ok(hp - d.health <= 2, `perdeu ${hp - d.health}`);
});

test('um nocaute vale apenas um round', () => {
  const e = fight();
  const [a, d] = e.fighters;
  d.health = 1;
  e._applyHit(a, d, MELEE_MOVES.high_punch, d.x, d.y);
  e._applyHit(a, d, MELEE_MOVES.high_punch, d.x, d.y);
  assert.equal(a.roundsWon, 1);
});

test('perdedor tonto no FINISH HIM nao vence com projetil atrasado', () => {
  const e = fight('pedro', 'renato', 100);
  const [a, d] = e.fighters;
  a.roundsWon = 1; a.health = 1; d.health = 1;
  tick(e, 1, [{ punch: true }, {}]);
  e.projectiles.push({ id: 99, ownerSlot: 1, ability: ABILITIES.renato_pantufa_tubarao, damageMultiplier: 1, x: 1000, y: 580, vx: -720, width: 82, height: 42, traveled: 0, maxRange: 980, facing: -1, life: 0 });
  tick(e, 90);
  assert.equal(e.phase, 'finish_him');
  assert.equal(d.roundsWon, 0);
});

test('golpes simultaneos acertam os dois (P1 nao tem prioridade)', () => {
  const e = fight();
  tick(e, 1, [{ punch: true }, { punch: true }]);
  tick(e, 20);
  assert.ok(e.fighters[0].health < 100 && e.fighters[1].health < 100);
});

test('tempo esgotado com vida igual e empate', () => {
  const e = fight();
  e.roundTimer = 0.001;
  tick(e, 1);
  assert.deepEqual(e.fighters.map(f => f.roundsWon), [0, 0]);
  tick(e, 200);
  assert.equal(e.round, 2);
});

test('toque de botao durante o hitstop nao e perdido', () => {
  const e = fight('pedro', 'renato', 400);
  e.hitstopTimer = 0.05;
  tick(e, 1, [{ punch: true }, {}]);
  tick(e, 5);
  assert.equal(e.fighters[0].state, STATES.ATTACK);
});

test('segurar o soco nao repete o golpe sozinho', () => {
  const e = fight('pedro', 'renato', 500);
  tick(e, 60, [{ punch: true }, {}]);
  assert.equal(e.fighters[0].state, STATES.IDLE);
});

test('fatality funciona no FINISH HIM mesmo em cooldown e perto do fim do tempo', () => {
  const e = fight();
  const [a, d] = e.fighters;
  a.roundsWon = 1; d.health = 1;
  tick(e, 1, [{ punch: true }, {}]);
  tick(e, 40);
  assert.equal(e.phase, 'finish_him');
  a.cooldowns.pedro_fatality = 9;
  e.phaseTimer = 0.2;
  tick(e, 1, [{ fatality: true }, {}]);
  tick(e, 60);
  assert.equal(e.fatalityTriggered, true);
});

test('lutador caido no chao nao apanha', () => {
  const e = fight();
  const [a, d] = e.fighters;
  tick(e, 1, [{ down: true, kick: true }, {}]);
  for (let i = 0; i < 60 && !(d.state === STATES.KNOCKDOWN && d.vy === 0 && d.isGrounded); i++) tick(e, 1);
  assert.equal(d.state, STATES.KNOCKDOWN);
  const hp = d.health;
  e._applyHit(a, d, MELEE_MOVES.high_punch, d.x, d.y);
  assert.equal(d.health, hp);
});

test('ataque HIGH passa por cima de quem esta agachado', () => {
  const e = fight('vitao', 'pedro', 300);
  tick(e, 1, [{ special2: true }, { down: true }]);
  tick(e, 60, [{}, { down: true }]);
  assert.equal(e.fighters[1].health, 100);
});

test('puxao nao joga o oponente para fora da arena', () => {
  const e = fight('scoca', 'pedro', 100);
  e.fighters[0].x = 1150; e.fighters[1].x = 1200;
  tick(e, 1, [{ special1: true }, {}]);
  for (let i = 0; i < 40; i++) { tick(e, 1); assert.ok(e.fighters[1].x <= 1210); }
});

test('hurtbox acompanha o corpo desenhado', () => {
  for (const cfg of roster) {
    const e = new CombatEngine(cfg, byId.pedro);
    const f = e.fighters[0];
    const box = f.getHurtbox();
    assert.ok(Math.abs(box.height - cfg.height * 1.22 * 0.98) < 12, `${cfg.id} altura ${box.height}`);
    assert.ok(box.width > 60 && box.width < 115, `${cfg.id} largura ${box.width}`);
    f.isCrouching = true;
    assert.ok(f.getHurtbox().height < box.height * 0.85, `${cfg.id} agachado`);
  }
});

test('soco e chute acertam ate a ponta do sprite, e nao alem', () => {
  for (const cfg of roster) {
    for (const [btn, max] of [['punch', 140], ['kick', 165]]) {
      const hits = gap => {
        const e = fight(cfg.id, 'pedro', gap);
        const x = e.fighters[1].x;
        e.fighters[0].x = x - gap;
        tick(e, 1, [{ [btn]: true }, {}]);
        tick(e, 25);
        return e.fighters[1].health < 100;
      };
      assert.ok(hits(100), `${cfg.id} ${btn} deveria acertar de perto`);
      assert.ok(!hits(max + 75), `${cfg.id} ${btn} acertou o vazio`);
    }
  }
});

test('simulacao de CPU em todas as combinacoes nao quebra', () => {
  for (const a of roster) for (const b of roster) {
    const e = new CombatEngine(a, b, { cpuEnabled: true });
    const names = ['left', 'right', 'up', 'down', 'punch', 'kick', 'block', 'special1', 'special2', 'special3', 'fatality'];
    for (let i = 0; i < 60 * 240 && e.phase !== 'match_over'; i++) {
      const inp = {};
      if (i % 9 < 4) inp[names[Math.floor(i / 9 * 7) % names.length]] = true;
      e.step(dt, [inp, {}]);
      for (const f of e.fighters) {
        assert.ok(Number.isFinite(f.x) && f.x >= 70 && f.x <= 1210 && f.y <= 620, `${a.id}x${b.id} posicao`);
        assert.ok(f.roundsWon <= 2 && f.health >= 0 && f.health <= 100);
      }
      assert.ok(!e.fighters.every(f => f.roundsWon === 2));
      e.consumeEvents();
      e.getSnapshot();
    }
  }
});

console.log(failed ? `\n${failed} FALHARAM` : '\nTODOS PASSARAM');
process.exit(failed ? 1 : 0);
