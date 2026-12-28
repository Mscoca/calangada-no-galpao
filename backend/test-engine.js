import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CombatEngine } from './engine/combatEngine.js';
import { ABILITIES, ABILITY_LIST } from './engine/abilities.js';
import { MELEE_MOVES, STATES } from './engine/constants.js';
import { loadFighterRoster, listVfxAssets } from './engine/fighterRegistry.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, '..', 'assets');
const VFX_DIR = path.join(ASSETS_DIR, 'vfx');

const dt = 1 / 60;
const tick = (eng, n, inputs = [{}, {}]) => {
  for (let i = 0; i < n; i++) eng.step(dt, inputs);
};

// 1. Verify all 9 fighters & 36 abilities + VFX PNG references
const roster = loadFighterRoster(ASSETS_DIR);
const byId = Object.fromEntries(roster.map(f => [f.id, f]));
const vfxAssets = listVfxAssets(ASSETS_DIR);

assert.equal(roster.length, 9, `Expected 9 fighters, got ${roster.length}`);
assert.equal(ABILITY_LIST.length, 36, `Expected 36 abilities, got ${ABILITY_LIST.length}`);
assert.ok(vfxAssets.length >= 90, `Expected >= 90 VFX assets, got ${vfxAssets.length}`);

const referencedSprites = new Set();
for (const m of Object.values(MELEE_MOVES)) {
  if (m.vfx?.sprite) referencedSprites.add(m.vfx.sprite);
}
for (const ab of ABILITY_LIST) {
  if (ab.vfx?.core) referencedSprites.add(ab.vfx.core);
  if (ab.vfx?.impact) referencedSprites.add(ab.vfx.impact);
  if (ab.vfx?.burst) referencedSprites.add(ab.vfx.burst);
  for (const t of ab.vfx?.trail || []) referencedSprites.add(t);
}
for (const file of referencedSprites) {
  assert.ok(fs.existsSync(path.join(VFX_DIR, file)), `Missing VFX asset: ${file}`);
}
for (const f of roster) {
  assert.equal(f.abilities.length, 4, `${f.id} should have 4 abilities`);
  for (const abId of f.abilities) {
    assert.ok(ABILITIES[abId], `Fighter ${f.id} references unknown ability ${abId}`);
  }
}

// 2. Test Pedro: assist_summon (Dupla Cabeluda) + timed_stat_modifier (Reclamação Infinita) + Livro
{
  const eng = new CombatEngine(byId.pedro, byId.renato);
  tick(eng, 110);
  eng.fighters[0].meter = 100;
  eng.fighters[0].x = 500;
  eng.fighters[1].x = 640;
  tick(eng, 1, [{ special1: true }, {}]); // pedro_cabeludos
  tick(eng, 80);
  assert.ok(eng.fighters[1].health < 100, 'Pedro Dupla Cabeluda should deal damage');

  // Pedro Reclamação Infinita (damage reduction buff)
  eng.fighters[0].meter = 100;
  tick(eng, 1, [{ special2: true }, {}]);
  tick(eng, 30);
  assert.equal(eng.fighters[0].getDamageTakenMultiplier(), 0.75, 'Pedro buff should reduce damage taken to 0.75x');
  assert.equal(eng.fighters[0].getChipTakenMultiplier(), 0.65, 'Pedro buff should reduce chip taken to 0.65x');
}

// 3. Test Renato: escape_teleport (Fuga Romântica) escapes to farthest side
{
  const eng = new CombatEngine(byId.renato, byId.pedro);
  tick(eng, 110);
  eng.fighters[0].meter = 100;
  eng.fighters[0].x = 500;
  eng.fighters[1].x = 600;
  tick(eng, 1, [{ special3: true }, {}]); // renato_fuga_romantica
  tick(eng, 30);
  const distAfter = Math.abs(eng.fighters[0].x - eng.fighters[1].x);
  assert.ok(distAfter >= 350, `Renato escape teleport should move far away (got dist=${distAfter})`);
}

// 4. Test Drago: special_lock (Monólogo Eterno) silences opponent specials
{
  const eng = new CombatEngine(byId.drago, byId.pedro);
  tick(eng, 110);
  eng.fighters[0].meter = 100;
  eng.fighters[1].meter = 100;
  tick(eng, 1, [{ special3: true }, {}]); // drago_fala_sem_parar
  tick(eng, 45);
  assert.ok(eng.fighters[1].specialLockTimer > 0, 'Drago Monólogo Eterno should apply specialLockTimer');
  assert.equal(eng._canUseAbility(eng.fighters[1], 'pedro_livro'), false, 'Silenced fighter cannot cast specials');
}

// 5. Test Vitão: arena_field (Galpão Submerso) floods floor and changes speeds
{
  const eng = new CombatEngine(byId.vitao, byId.scoca);
  tick(eng, 110);
  eng.fighters[0].meter = 100;
  tick(eng, 1, [{ special3: true }, {}]); // vitao_inundacao
  tick(eng, 45);
  assert.equal(eng.arenaField?.fieldId, 'flooded_floor', 'Vitão should create flooded_floor arena field');
  assert.equal(eng.fighters[0].getMoveSpeedMultiplier(eng.arenaField), 1.20, 'Vitão should move 1.20x faster on flood');
  assert.equal(eng.fighters[1].getMoveSpeedMultiplier(eng.arenaField), 0.92, 'Opponent should move 0.92x slower on flood');
}

// 6. Test Sauro: ability_reflect (Espelho do Gênio) reflects projectile back to sender
{
  const eng = new CombatEngine(byId.pedro, byId.sauro);
  tick(eng, 110);
  eng.fighters[0].meter = 100;
  eng.fighters[1].meter = 100;
  eng.fighters[0].x = 400;
  eng.fighters[1].x = 700;
  const pedroHpBefore = eng.fighters[0].health;
  tick(eng, 1, [{ special3: true }, {}]); // Pedro throws Livro
  tick(eng, 18);
  tick(eng, 1, [{}, { special2: true }]); // Sauro activates Espelho do Gênio
  tick(eng, 95);
  assert.ok(eng.fighters[0].health < pedroHpBefore, 'Sauro reflect should bounce Pedro projectile back onto Pedro');
}

// 7. Test Ju: dual_timed_stat_modifier (Balança do Caos) buffs Ju and debuffs opponent
{
  const eng = new CombatEngine(byId.ju, byId.airto);
  tick(eng, 110);
  eng.fighters[0].meter = 100;
  tick(eng, 1, [{ special3: true }, {}]); // ju_equilibrio
  tick(eng, 45);
  assert.equal(eng.fighters[0].getDamageMultiplier(), 1.10, 'Ju should gain +10% damage');
  assert.equal(eng.fighters[1].getDamageMultiplier(), 0.90, 'Opponent should get -10% damage');
}

// 8. Test Scoca: pull_projectile (Lança Indecente) + slow debuff (Papo que Amolece) + Fatality
{
  const eng = new CombatEngine(byId.scoca, byId.leozin);
  tick(eng, 110);
  eng.fighters[0].meter = 100;
  eng.fighters[0].x = 320;
  eng.fighters[1].x = 850;
  tick(eng, 1, [{ special1: true }, {}]); // scoca_lanca_indecente
  tick(eng, 55);
  assert.ok(Math.abs(eng.fighters[1].x - eng.fighters[0].x) <= 160, 'Scoca pull should drag opponent close');

  eng.fighters[0].meter = 100;
  tick(eng, 1, [{ special3: true }, {}]); // scoca_papo_lento
  tick(eng, 70);
  assert.equal(eng.fighters[1].getMoveSpeedMultiplier(null), 0.80, 'Scoca Papo que Amolece should slow opponent to 0.80x');

  // FINISH HIM + FATALITY check
  eng.fighters[0].roundsWon = 1;
  eng.fighters[1].health = 5;
  eng.fighters[0].x = 500;
  eng.fighters[1].x = 590;
  tick(eng, 1, [{ punch: true }, {}]);
  tick(eng, 25);
  assert.equal(eng.phase, 'finish_him', 'Should trigger FINISH HIM!');
  tick(eng, 1, [{ fatality: true }, {}]);
  tick(eng, 50);
  assert.equal(eng.fatalityTriggered, true, 'Scoca Fatality should trigger');
  assert.equal(eng.phase, 'round_over', 'Round should end after Fatality');
}

console.log(`ALL TESTS PASSED! (9 fighters, 36 abilities, ${referencedSprites.size} VFX sprites verified, all 8 new mechanics + FATALITY OK)`);
