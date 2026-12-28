import { ARENA, STATES, MELEE_MOVES } from '/engine/constants.js';
import { SPRITE_SCALE, CROUCH_SQUASH, SPRITE_METRICS } from '/engine/spriteMetrics.js';
import { ABILITIES } from '/engine/abilities.js';
import { CombatEngine } from '/engine/combatEngine.js';
import { VfxRenderer } from './vfxRenderer.js';
import { SoundEngine } from './soundEngine.js';
import { drawArticulatedFighter, renderFighterPortrait } from './fighterRenderer.js';
import { GamepadManager } from './gamepadManager.js';

const $ = id => document.getElementById(id);
const screens = {
  title: $('screen-title'),
  select: $('screen-select'),
  vs: $('screen-vs'),
  pause: $('screen-pause'),
  victory: $('screen-victory'),
  online: $('screen-online'),
  moves: $('screen-moves')
};

const canvas = document.getElementById('arena');
const ctx = canvas.getContext('2d');
const vfx = new VfxRenderer();
const sfx = new SoundEngine();

// Background artwork + ambient dust particles
const arenaBgImg = new Image();
arenaBgImg.src = '/assets/arena/galpao_bg.jpg';
let arenas = [
  { id: 'galpao', name: 'O Galpão', subtitle: 'Arena Clássica', url: '/assets/arena/galpao_bg.jpg' }
];
let selectedArenaIdx = 0;

function setActiveArena(idx) {
  if (!arenas.length) return;
  selectedArenaIdx = (idx + arenas.length) % arenas.length;
  const arena = arenas[selectedArenaIdx];
  arenaBgImg.src = arena.url;
  const thumb = $('arena-preview-thumb');
  const nameEl = $('arena-preview-name');
  if (thumb) thumb.src = arena.url;
  if (nameEl) nameEl.textContent = `${arena.name} (${selectedArenaIdx + 1}/${arenas.length})`;
}

const dustMotes = Array.from({ length: 34 }, () => ({
  x: Math.random() * ARENA.WIDTH,
  y: 80 + Math.random() * (ARENA.GROUND_Y - 100),
  vx: (Math.random() - 0.5) * 18,
  vy: -6 - Math.random() * 14,
  r: 1.2 + Math.random() * 2.2,
  alpha: 0.18 + Math.random() * 0.35
}));

// Global state
const keys = new Set();
const tapped = new Set(); // teclas apertadas desde o ultimo passo do motor (toques rapidos nao se perdem)
const fighterImages = new Map();
let roster = [];
let engine = null;

// Screen / mode management: 'title' | 'select' | 'vs' | 'fight'
let currentScreen = 'title';
let gameMode = 'quick'; // 'quick' | 'tower' | 'local' | 'online'
let paused = false;
let victoryShown = false;
let selectedP1 = 0;
let selectedP2 = 1;
let cpuRandom = true;   // 1P vs CPU: sorteia um oponente diferente a cada luta
let lastCpuId = null;
let launchToken = 0;

// Arcade Tower state (5 fights)
let towerQueue = [];
let towerIndex = 0;

// Online WebSocket state
let ws = null;
let onlineSlot = -1;
let onlineSnapshot = null;
let onlinePrev = null;
let onlineArrival = 0;

// Smooth MK-style trailing damage bars
let trailHealth = [100, 100];

// Cached mini HUD portraits
const hudPortraitCache = new Map();

// PC Joystick / Gamepad Manager
let gpMenuFocusIdx = 0;
let singlePadTargetSlot = 0; // When 1 joystick is connected in 2P Local: 0 = P1, 1 = P2

function syncGamepadSlotButton(padsList) {
  const btn = $('btn-gp-slot-toggle');
  if (!btn) return;
  const count = Array.isArray(padsList) ? padsList.length : (gamepad?.connectedPads?.length || 0);
  const show = gameMode === 'local' && count === 1;
  btn.classList.toggle('hidden', !show);
  btn.textContent = singlePadTargetSlot === 0 ? '🎮 Controle: P1' : '🎮 Controle: P2';
}

const gamepad = new GamepadManager(pads => {
  const titleEl = $('gamepad-status-title');
  const hudEl = $('gamepad-status-hud');
  if (!titleEl || !hudEl) return;
  if (pads.length === 0) {
    titleEl.textContent = '🎮 Teclado + Joystick (aperte um botão no controle)';
    titleEl.classList.remove('connected');
    hudEl.classList.add('hidden');
  } else if (pads.length === 1) {
    const shortName = (pads[0].id || 'Controle').split('(')[0].trim().slice(0, 26);
    titleEl.textContent = `🎮 ${shortName} + Teclado Ativo!`;
    titleEl.classList.add('connected');
    hudEl.textContent = singlePadTargetSlot === 1 && gameMode === 'local' ? '🎮 P2' : '🎮 P1';
    hudEl.classList.add('connected');
    hudEl.classList.remove('hidden');
  } else {
    titleEl.textContent = `🎮 Controles P1 & P2 Conectados (${pads.length}) + Teclado!`;
    titleEl.classList.add('connected');
    hudEl.textContent = '🎮 P1 + P2';
    hudEl.classList.add('connected');
    hudEl.classList.remove('hidden');
  }
  syncGamepadSlotButton(pads);
});

function getVisibleModalButtons() {
  if (!screens.moves.classList.contains('hidden')) return [$('btn-moves-close')];
  if (!screens.online.classList.contains('hidden')) return [$('btn-online-join'), $('btn-online-cancel')];
  if (!screens.victory.classList.contains('hidden')) {
    return Array.from(screens.victory.querySelectorAll('button:not(.hidden)'));
  }
  if (!screens.pause.classList.contains('hidden')) {
    return Array.from(screens.pause.querySelectorAll('button:not(.hidden)'));
  }
  if (currentScreen === 'title') {
    return Array.from(screens.title.querySelectorAll('.menu-stack button:not(.hidden)'));
  }
  return [];
}

function updateGamepadMenuFocus(delta = 0) {
  const btns = getVisibleModalButtons();
  document.querySelectorAll('.gp-focus').forEach(el => el.classList.remove('gp-focus'));
  if (btns.length === 0) return;
  gpMenuFocusIdx = (gpMenuFocusIdx + delta + btns.length) % btns.length;
  btns[gpMenuFocusIdx].classList.add('gp-focus');
}

function resetMenuFocus() {
  gpMenuFocusIdx = 0;
  updateGamepadMenuFocus(0);
}

function handleGamepadMenuEvents(events) {
  for (const ev of events) {
    // 1. In-fight Start button toggles pause
    if (currentScreen === 'fight' && !victoryShown && screens.moves.classList.contains('hidden')) {
      if (ev.type === 'start') {
        togglePause();
        if (paused) resetMenuFocus();
        continue;
      }
      if (!paused) continue;
    }

    // 2. Character Select 3x3 grid navigation (supports P1 & P2 controllers + Arena switch!)
    if (currentScreen === 'select' && screens.moves.classList.contains('hidden')) {
      if (ev.type === 'prev_arena') {
        sfx.play('ui_move');
        setActiveArena(selectedArenaIdx - 1);
        continue;
      }
      if (ev.type === 'next_arena') {
        sfx.play('ui_move');
        setActiveArena(selectedArenaIdx + 1);
        continue;
      }
      if (ev.type === 'select' && gameMode !== 'tower') {
        cycleOpponent(1);
        continue;
      }
      if (ev.type === 'random') {
        $('btn-select-random').click();
        continue;
      }

      const isP2 = gameMode !== 'tower' && (
        ev.slot === 1 ||
        (gameMode === 'local' && gamepad.connectedPads.length === 1 && singlePadTargetSlot === 1)
      );
      const cur = isP2 ? selectedP2 : selectedP1;
      const cols = 3;
      const total = roster.length;
      let next = cur;
      if (ev.type === 'left') next = (cur - 1 + total) % total;
      else if (ev.type === 'right') next = (cur + 1) % total;
      else if (ev.type === 'up') next = (cur - cols + total) % total;
      else if (ev.type === 'down') next = (cur + cols) % total;

      if (next !== cur) {
        if (isP2) pickOpponent(next);
        else {
          selectedP1 = next;
          sfx.play('ui_move');
          refreshSelectionUI();
        }
        continue;
      }
      if (ev.type === 'confirm' || ev.type === 'start') {
        gamepad.suppressCombatFor(0.35);
        startSelectedMatch();
        continue;
      }
      if (ev.type === 'back') {
        sfx.play('ui_move');
        currentScreen = 'title';
        showOnlyScreen('title');
        resetMenuFocus();
        continue;
      }
    }

    // 3. Title / Pause / Victory / Moves / Online modal navigation
    const btns = getVisibleModalButtons();
    if (btns.length === 0) continue;

    if (ev.type === 'up' || ev.type === 'left') {
      sfx.play('ui_move');
      updateGamepadMenuFocus(-1);
    } else if (ev.type === 'down' || ev.type === 'right') {
      sfx.play('ui_move');
      updateGamepadMenuFocus(1);
    } else if (ev.type === 'confirm' || ev.type === 'start') {
      gamepad.suppressCombatFor(0.30);
      const active = btns[gpMenuFocusIdx % btns.length];
      if (active) active.click();
    } else if (ev.type === 'back') {
      if (!screens.moves.classList.contains('hidden')) $('btn-moves-close').click();
      else if (!screens.online.classList.contains('hidden')) $('btn-online-cancel').click();
      else if (paused) { gamepad.suppressCombatFor(0.25); togglePause(); }
    }
  }
}

function triggerSfxAndRumble(name) {
  sfx.play(name);
  if (name === 'hit' || name === 'block') gamepad.rumble('all', 0.25, 0.35, 90);
  else if (name === 'heavy_hit' || name === 'quake' || name === 'lightning') gamepad.rumble('all', 0.75, 0.6, 180);
  else if (name === 'fatality' || name === 'announcer_fatality') gamepad.rumble('all', 1.0, 0.9, 420);
}

function showOnlyScreen(name) {
  for (const [k, el] of Object.entries(screens)) {
    if (k === 'moves' || k === 'pause' || k === 'victory') continue;
    el.classList.toggle('hidden', k !== name);
  }
  $('hud-toolbar').classList.toggle('hidden', name !== 'fight');
}

function getInputs() {
  const rawGp0 = gamepad.getCombatInput(0);
  const rawGp1 = gamepad.getCombatInput(1);
  const emptyGp = {
    left: false, right: false, up: false, down: false,
    punch: false, kick: false, block: false,
    special1: false, special2: false, special3: false, fatality: false
  };

  // Route joysticks cleanly:
  // - If 2+ joysticks: pad 0 -> P1, pad 1 -> P2
  // - If 1 joystick in 2P Local and user toggled it to P2: pad 0 -> P2 (so Keyboard P1 vs Joystick P2 works!)
  // - Otherwise: pad 0 -> P1
  const singlePadToP2 = gameMode === 'local' && gamepad.connectedPads.length === 1 && singlePadTargetSlot === 1;
  const gp1 = singlePadToP2 ? emptyGp : rawGp0;
  const gp2 = singlePadToP2 ? rawGp0 : rawGp1;

  // In 1P modes (quick, tower, online), allow BOTH WASD and Arrow keys (+ J/K/L/U/I/O/P) to control P1
  const isSinglePlayer = gameMode !== 'local';

  const down = code => keys.has(code) || tapped.has(code);
  const p1 = {
    left: down('KeyA') || (isSinglePlayer && down('ArrowLeft')) || gp1.left,
    right: down('KeyD') || (isSinglePlayer && down('ArrowRight')) || gp1.right,
    up: down('KeyW') || (isSinglePlayer && down('ArrowUp')) || gp1.up,
    down: down('KeyS') || (isSinglePlayer && down('ArrowDown')) || gp1.down,
    punch: down('KeyF') || (isSinglePlayer && down('KeyJ')) || gp1.punch,
    kick: down('KeyG') || (isSinglePlayer && down('KeyK')) || gp1.kick,
    block: down('KeyH') || (isSinglePlayer && down('KeyL')) || gp1.block,
    special1: down('Digit1') || (isSinglePlayer && down('KeyU')) || gp1.special1,
    special2: down('Digit2') || (isSinglePlayer && down('KeyI')) || gp1.special2,
    special3: down('Digit3') || (isSinglePlayer && down('KeyO')) || gp1.special3,
    fatality: down('Digit4') || (isSinglePlayer && down('KeyP')) || gp1.fatality
  };
  const p2 = {
    left: down('ArrowLeft') || gp2.left,
    right: down('ArrowRight') || gp2.right,
    up: down('ArrowUp') || gp2.up,
    down: down('ArrowDown') || gp2.down,
    punch: down('KeyJ') || gp2.punch,
    kick: down('KeyK') || gp2.kick,
    block: down('KeyL') || gp2.block,
    special1: down('KeyU') || gp2.special1,
    special2: down('KeyI') || gp2.special2,
    special3: down('KeyO') || gp2.special3,
    fatality: down('KeyP') || gp2.fatality
  };
  return [p1, p2];
}

function loadFighterImage(url) {
  if (!url) return null;
  if (!fighterImages.has(url)) {
    const img = new Image();
    img.src = url;
    fighterImages.set(url, img);
  }
  const img = fighterImages.get(url);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function pickFighterSpriteUrl(f) {
  const s = f.sprites || {};
  if (f.state === STATES.ATTACK) {
    if (f.currentMoveId === 'low_kick') return s.crouch || s.idle || null; // rasteira sai agachada
    const isKick = f.currentMoveId === 'high_kick' || f.currentMoveId === 'low_kick' || f.currentMoveId === 'jump_kick';
    if (isKick && s.kick) return s.kick;
    if (!isKick && s.punch) return s.punch;
    if (s.attack) return s.attack;
    if (s.punch) return s.punch;
  }
  if (f.state === STATES.SPECIAL || f.state === STATES.FATALITY_EXEC) {
    if (s.special) return s.special;
    if (s.punch) return s.punch;
  }
  const blocking = f.state === STATES.BLOCK_STUN || f.state === STATES.CROUCH_BLOCK;
  if (blocking && f.isCrouching && s.crouch) return s.crouch;
  if ((f.state === STATES.BLOCK || f.state === STATES.BLOCK_STUN || f.state === STATES.CROUCH_BLOCK) && s.block) {
    return s.block;
  }
  if (f.state === STATES.CROUCH && s.crouch) return s.crouch;
  if (f.state === STATES.JUMP && s.jump) return s.jump;
  if ((f.state === STATES.HIT_STUN || f.state === STATES.KNOCKDOWN) && s.hit) return s.hit;
  if (f.state === STATES.DEAD && (s.dead || s.hit)) return s.dead || s.hit;
  if (f.state === STATES.WIN && s.win) return s.win;
  if ((f.state === STATES.WALK_FORWARD || f.state === STATES.WALK_BACKWARD) && s.walk) return s.walk;
  return s.idle || null;
}

function getHudPortrait(fighter) {
  const url = fighter.sprites?.portrait || fighter.sprites?.idle;
  const custom = loadFighterImage(url);
  if (custom) {
    // Reduz uma vez so: o retrato original e enorme para redesenhar a cada quadro
    if (!hudPortraitCache.has(url)) {
      const small = document.createElement('canvas');
      small.width = small.height = 108;
      small.getContext('2d').drawImage(custom, 0, 0, 108, 108);
      hudPortraitCache.set(url, small);
    }
    return hudPortraitCache.get(url);
  }
  if (!hudPortraitCache.has(fighter.id)) {
    const off = document.createElement('canvas');
    off.width = 96;
    off.height = 96;
    renderFighterPortrait(off, fighter);
    hudPortraitCache.set(fighter.id, off);
  }
  return hudPortraitCache.get(fighter.id);
}

function mountPortraitInto(container, fighter, size = 140) {
  container.innerHTML = '';
  const customUrl = fighter.sprites?.portrait || fighter.sprites?.idle;
  if (customUrl) {
    const img = document.createElement('img');
    img.src = customUrl;
    img.alt = fighter.name;
    container.appendChild(img);
  } else {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    renderFighterPortrait(c, fighter);
    container.appendChild(c);
  }
}

// ==================== CHARACTER SELECT UI ====================
function renderFighterCard(container, fighter, slot) {
  if (!fighter) return;
  const keysList = slot === 0 ? ['1', '2', '3', '4'] : ['U', 'I', 'O', 'P'];
  const speedPct = Math.min(100, Math.round(((fighter.speed - 310) / 100) * 100));
  const powerPct = Math.min(100, Math.round(((fighter.width - 84) / 22) * 100));

  container.innerHTML = `
    <div class="card-top">
      <div class="portrait-box"></div>
      <div class="card-meta">
        <div class="slot-label">${slot === 0 ? 'JOGADOR 1 (P1)' : (gameMode === 'local' ? 'JOGADOR 2 (P2)' : 'OPONENTE (CPU)')}</div>
        <div class="fighter-name" style="color: ${fighter.accentColor || '#fff'}">${fighter.name}</div>
        <div class="fighter-title">${fighter.title}</div>
      </div>
    </div>
    <div class="stat-row"><span>Velocidade</span><div class="stat-track"><div class="stat-fill" style="width:${speedPct}%"></div></div></div>
    <div class="stat-row"><span>Presença</span><div class="stat-track"><div class="stat-fill" style="width:${powerPct}%"></div></div></div>
    <div class="ability-list">
      ${fighter.abilities.map((abId, i) => {
        const ab = ABILITIES[abId];
        const isFat = ab?.type === 'fatality';
        const iconHtml = isFat ? '' : `<img class="ab-icon" src="/assets/abilities/${abId}.png" alt="" onerror="this.style.display='none'" />`;
        return `<div class="ability-pill ${isFat ? 'fatality' : ''}">
          <span class="ab-left">${iconHtml}<span><span class="ab-key">[${keysList[i]}]</span> ${ab?.name || abId}</span></span>
          <span class="ab-cost">${isFat ? 'FATALITY' : `${ab?.meterCost ?? 25} MP`}</span>
        </div>`;
      }).join('')}
    </div>
  `;
  mountPortraitInto(container.querySelector('.portrait-box'), fighter, 120);
}

function buildRosterGrid() {
  const grid = $('roster-grid');
  grid.innerHTML = '';
  roster.forEach((fighter, idx) => {
    const tile = document.createElement('div');
    tile.className = 'roster-tile';
    tile.dataset.index = idx;

    const thumb = document.createElement('div');
    thumb.style.flex = '1';
    thumb.style.minHeight = '0';
    thumb.style.display = 'flex';
    mountPortraitInto(thumb, fighter, 130);

    const nameBar = document.createElement('div');
    nameBar.className = 'tile-name';
    nameBar.textContent = fighter.name;

    tile.appendChild(thumb);
    tile.appendChild(nameBar);

    tile.addEventListener('click', () => {
      selectedP1 = idx;
      sfx.play('ui_move');
      refreshSelectionUI();
    });
    tile.addEventListener('contextmenu', e => {
      e.preventDefault();
      if (gameMode !== 'tower') pickOpponent(idx);
    });

    grid.appendChild(tile);
  });
  refreshSelectionUI();
}

// ---- Oponente (CPU ou P2) ----
const opponentIsRandom = () => gameMode === 'quick' && cpuRandom;

function pickOpponent(idx) {
  selectedP2 = (idx + roster.length) % roster.length;
  cpuRandom = false;
  sfx.play('ui_move');
  refreshSelectionUI();
}

function cycleOpponent(delta) {
  pickOpponent(selectedP2 + delta);
}

function setRandomOpponent() {
  if (gameMode === 'quick') {
    cpuRandom = true;
    sfx.play('ui_move');
    refreshSelectionUI();
  } else {
    pickOpponent(Math.floor(Math.random() * roster.length));
  }
}

// Sorteia alguem diferente do jogador e do ultimo oponente
function drawRandomOpponent() {
  const p1 = roster[selectedP1];
  const pool = roster.filter(f => f !== p1 && f.id !== lastCpuId);
  const options = pool.length ? pool : roster;
  return options[Math.floor(Math.random() * options.length)];
}

function renderOpponentCard() {
  const card = $('card-p2');
  if (opponentIsRandom()) {
    card.innerHTML = `
      <div class="card-top">
        <div class="portrait-box"><span class="random-mark">?</span></div>
        <div class="card-meta">
          <div class="slot-label">OPONENTE (CPU)</div>
          <div class="fighter-name">ALEATÓRIO</div>
          <div class="fighter-title">Um lutador diferente a cada luta</div>
        </div>
      </div>
    `;
  } else {
    renderFighterCard(card, roster[selectedP2], 1);
  }
  const row = document.createElement('div');
  row.className = 'opponent-controls';
  const add = (label, title, onClick, active = false) => {
    const b = document.createElement('button');
    b.className = `icon-btn${active ? ' active' : ''}`;
    b.textContent = label;
    b.title = title;
    b.addEventListener('click', onClick);
    row.appendChild(b);
  };
  add('◀', 'Oponente anterior', () => cycleOpponent(-1));
  add('Aleatório', 'Sortear oponente', setRandomOpponent, opponentIsRandom());
  add('▶', 'Próximo oponente', () => cycleOpponent(1));
  card.querySelector('.card-top').after(row);
}

function refreshSelectionUI() {
  const tiles = document.querySelectorAll('.roster-tile');
  tiles.forEach((tile, idx) => {
    tile.classList.remove('sel-p1', 'sel-p2', 'sel-both');
    tile.querySelectorAll('.tile-badge').forEach(b => b.remove());

    const isP1 = idx === selectedP1;
    const isP2 = gameMode !== 'tower' && !opponentIsRandom() && idx === selectedP2;
    if (isP1 && isP2) tile.classList.add('sel-both');
    else if (isP1) tile.classList.add('sel-p1');
    else if (isP2) tile.classList.add('sel-p2');

    if (isP1) {
      const b = document.createElement('span');
      b.className = 'tile-badge p1';
      b.textContent = 'P1';
      tile.appendChild(b);
    }
    if (isP2) {
      const b = document.createElement('span');
      b.className = 'tile-badge p2';
      b.textContent = gameMode === 'local' ? 'P2' : 'CPU';
      tile.appendChild(b);
    }
  });

  renderFighterCard($('card-p1'), roster[selectedP1], 0);
  if (gameMode === 'tower') {
    $('card-p2').innerHTML = `
      <div class="card-top">
        <div class="card-meta">
          <div class="slot-label">TORRE DO GALPÃO</div>
          <div class="fighter-name" style="color: #ffcc33">5 DESAFIANTES</div>
          <div class="fighter-title">Vença 5 lutas seguidas contra a CPU para conquistar o cinturão do Galpão!</div>
        </div>
      </div>
      <div class="ability-list" style="margin-top:8px">
        <div class="ability-pill"><span>Fase 1 — Abertura</span><span class="ab-cost">CPU</span></div>
        <div class="ability-pill"><span>Fase 2 — Quartas</span><span class="ab-cost">CPU</span></div>
        <div class="ability-pill"><span>Fase 3 — Semifinal</span><span class="ab-cost">CPU</span></div>
        <div class="ability-pill"><span>Fase 4 — Sub-Chefe</span><span class="ab-cost">CPU</span></div>
        <div class="ability-pill fatality"><span>Fase 5 — Chefe do Galpão</span><span class="ab-cost">FINAL</span></div>
      </div>
    `;
  } else {
    renderOpponentCard();
  }
}

// ==================== MATCH FLOW ====================
function openSelect(mode) {
  gameMode = mode;
  currentScreen = 'select';
  $('select-title').textContent =
    mode === 'tower' ? 'TORRE DO GALPÃO — ESCOLHA SEU LUTADOR'
    : mode === 'local' ? '2P LOCAL — ESCOLHAM OS LUTADORES'
    : '1P VS CPU — ESCOLHA OS LUTADORES';
  showOnlyScreen('select');
  syncGamepadSlotButton();
  refreshSelectionUI();
}

function launchVsAndFight(p1Fighter, p2Fighter, cpuOn) {
  sfx.play('ui_confirm');
  sfx.startMusic();
  paused = false;
  victoryShown = false;
  trailHealth = [100, 100];
  vfx.particles.length = 0;
  keys.clear();
  tapped.clear();
  accumulator = 0;
  prevPositions = null;
  poseAnim.length = 0;

  // Populate VS Splash
  mountPortraitInto($('vs-portrait-p1'), p1Fighter, 210);
  mountPortraitInto($('vs-portrait-p2'), p2Fighter, 210);
  $('vs-name-p1').textContent = p1Fighter.name;
  $('vs-name-p2').textContent = p2Fighter.name;
  $('vs-title-p1').textContent = p1Fighter.title;
  $('vs-title-p2').textContent = p2Fighter.title;

  currentScreen = 'vs';
  showOnlyScreen('vs');

  engine = new CombatEngine(p1Fighter, p2Fighter, { cpuEnabled: cpuOn });
  updateModePill();
  refreshMoveListModal(p1Fighter, p2Fighter);

  // Espera a tela de VS e o carregamento das imagens (no maximo 6s) para a luta comecar lisa
  const token = ++launchToken;
  const wait = ms => new Promise(res => setTimeout(res, ms));
  Promise.all([wait(1500), Promise.race([preloadFight(p1Fighter, p2Fighter), wait(6000)])]).then(() => {
    if (currentScreen !== 'vs' || token !== launchToken) return;
    currentScreen = 'fight';
    showOnlyScreen('fight');
    sfx.play('announcer_round');
  });
}

function preloadFight(...fighters) {
  const jobs = [vfx.preload(fighters.flatMap(f => f.abilities.map(id => ABILITIES[id])), Object.values(MELEE_MOVES))];
  for (const f of fighters) {
    for (const url of Object.values(f.sprites || {})) {
      if (typeof url !== 'string' || !url.startsWith('/')) continue;
      loadFighterImage(url);
      jobs.push(fighterImages.get(url).decode().then(() => getSilhouette(fighterImages.get(url), '#ffffff')).catch(() => {}));
    }
  }
  if (arenaBgImg.src) jobs.push(arenaBgImg.decode().catch(() => {}));
  return Promise.all(jobs);
}

function startSelectedMatch() {
  const p1 = roster[selectedP1] || roster[0];
  if (gameMode === 'tower') {
    const others = roster.filter((_, i) => i !== selectedP1);
    // Shuffle opponents and pick 5
    for (let i = others.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [others[i], others[j]] = [others[j], others[i]];
    }
    towerQueue = others.slice(0, 5);
    towerIndex = 0;
    launchVsAndFight(p1, towerQueue[0], true);
  } else {
    const p2 = opponentIsRandom() ? drawRandomOpponent() : roster[selectedP2] || roster[1];
    if (gameMode === 'quick') lastCpuId = p2.id;
    launchVsAndFight(p1, p2, gameMode === 'quick');
  }
}

function updateModePill() {
  const pill = $('mode-pill');
  if (gameMode === 'tower') {
    pill.textContent = `TORRE ${towerIndex + 1}/${towerQueue.length}`;
  } else if (gameMode === 'local') {
    pill.textContent = '2P LOCAL';
  } else if (gameMode === 'online') {
    pill.textContent = `ONLINE (P${onlineSlot + 1})`;
  } else {
    pill.textContent = '1P VS CPU';
  }
}

function openVictoryOverlay(snap) {
  victoryShown = true;
  const winner = snap.fighters[snap.winnerSlot ?? 0];
  const isP1Winner = snap.winnerSlot === 0;
  const nextBtn = $('btn-victory-next');

  if (gameMode === 'tower' && isP1Winner && towerIndex < towerQueue.length - 1) {
    $('victory-headline').textContent = `${winner.name} AVANÇA NA TORRE!`;
    $('victory-sub').textContent = `Vitória ${towerIndex + 1} de ${towerQueue.length} — Próximo desafiante: ${towerQueue[towerIndex + 1].name}`;
    nextBtn.classList.remove('hidden');
  } else if (gameMode === 'tower' && isP1Winner && towerIndex === towerQueue.length - 1) {
    $('victory-headline').textContent = `🏆 ${winner.name} É CAMPEÃO DO GALPÃO!`;
    $('victory-sub').textContent = 'Você derrotou todos os 5 desafiantes da Torre do Galpão!';
    nextBtn.classList.add('hidden');
  } else {
    $('victory-headline').textContent = `${winner.name} VENCEU A LUTA!`;
    $('victory-sub').textContent = snap.bannerText || 'Vitória decisiva no Galpão!';
    nextBtn.classList.toggle('hidden', gameMode !== 'quick');
  }

  screens.victory.classList.remove('hidden');
  resetMenuFocus();
}

function refreshMoveListModal(f1, f2) {
  const container = $('moves-current-fighters');
  if (!f1 || !f2) {
    container.innerHTML = '';
    return;
  }
  const renderCol = (f, keysList) => `
    <div class="controls-col">
      <h3>${f.name} — Golpes Especiais</h3>
      ${f.abilities.map((id, i) => {
        const ab = ABILITIES[id];
        return `<div><kbd>${keysList[i]}</kbd> <strong>${ab?.name || id}</strong> (${ab?.type === 'fatality' ? 'FATALITY' : `${ab?.meterCost ?? 25} MP`})</div>`;
      }).join('')}
    </div>
  `;
  container.innerHTML = renderCol(f1, ['1', '2', '3', '4']) + renderCol(f2, ['U', 'I', 'O', 'P']);
}

// ==================== ONLINE WEBSOCKET MODE ====================
function disconnectOnline() {
  if (ws) {
    try { ws.close(); } catch {}
    ws = null;
  }
  onlineSlot = -1;
  onlineSnapshot = null;
  onlinePrev = null;
}

function joinOnlineRoom(roomId) {
  disconnectOnline();
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const sock = new WebSocket(`${proto}//${location.host}/ws`);
  ws = sock;
  $('online-status').textContent = 'Conectando ao servidor do Galpão...';

  ws.addEventListener('open', () => {
    if (ws !== sock) return;
    sock.send(JSON.stringify({ type: 'join', roomId, fighterId: $('select-online-fighter').value }));
  });

  ws.addEventListener('message', ev => {
    if (ws !== sock) return;
    try {
      const msg = JSON.parse(ev.data);
      if (msg.type === 'error') {
        $('online-status').textContent = `Erro: ${msg.message}`;
      } else if (msg.type === 'joined') {
        onlineSlot = msg.slot;
        gameMode = 'online';
        currentScreen = 'fight';
        paused = false;
        victoryShown = false;
        screens.online.classList.add('hidden');
        showOnlyScreen('fight');
        updateModePill();
        trailHealth = [100, 100];
        vfx.particles.length = 0;
        poseAnim.length = 0;
        sfx.startMusic();
      } else if (msg.type === 'state') {
        onlinePrev = onlineSnapshot;
        onlineSnapshot = msg.snapshot;
        onlineArrival = performance.now();
        for (const e of msg.vfx || []) vfx.spawnEvent(e);
        for (const s of msg.sfx || []) triggerSfxAndRumble(s);
      }
    } catch {}
  });

  ws.addEventListener('close', () => {
    if (ws !== sock) return; // saida normal
    const wasFighting = gameMode === 'online' && currentScreen === 'fight';
    if (wasFighting) returnToTitle();
    else disconnectOnline();
    screens.online.classList.remove('hidden');
    $('online-status').textContent = 'Conexão com o servidor encerrada.';
  });
}

// ==================== RENDERING ====================
let vignetteCanvas = null;
function getVignette() {
  if (!vignetteCanvas) {
    vignetteCanvas = document.createElement('canvas');
    vignetteCanvas.width = ARENA.WIDTH / 2;
    vignetteCanvas.height = ARENA.HEIGHT / 2;
    const c = vignetteCanvas.getContext('2d');
    c.scale(0.5, 0.5);
    const vig = c.createRadialGradient(
      ARENA.WIDTH / 2, ARENA.HEIGHT * 0.48, 220,
      ARENA.WIDTH / 2, ARENA.HEIGHT * 0.5, 760
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5,2,10,0.48)');
    c.fillStyle = vig;
    c.fillRect(0, 0, ARENA.WIDTH, ARENA.HEIGHT);
  }
  return vignetteCanvas;
}

// Silhueta colorida do sprite: usada no flash de dano e no brilho de buffs
const silhouettes = new Map();
function getSilhouette(img, color) {
  const key = `${img.src}|${color}`;
  if (!silhouettes.has(key)) {
    const off = document.createElement('canvas');
    off.width = img.naturalWidth;
    off.height = img.naturalHeight;
    const c = off.getContext('2d');
    c.drawImage(img, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = color;
    c.fillRect(0, 0, off.width, off.height);
    silhouettes.set(key, off);
  }
  return silhouettes.get(key);
}

// Transformacao desejada para cada estado; o desenho desliza ate ela em vez de saltar
const poseAnim = [];
function targetPose(f, time) {
  const p = { sx: 1, sy: 1, ox: 0, oy: 0, rot: 0 };
  const squash = f.sprites?.crouch ? 1 : CROUCH_SQUASH;
  const airborne = f.y < ARENA.GROUND_Y - 1;
  switch (f.state) {
    case STATES.IDLE:
      p.sy = 1 + Math.sin(time * 5.2 + f.slot) * 0.014;
      break;
    case STATES.WALK_FORWARD:
    case STATES.WALK_BACKWARD:
      p.oy = -Math.abs(Math.sin(time * 11)) * 7;
      p.rot = Math.sin(time * 11) * 0.035 + (f.state === STATES.WALK_FORWARD ? 0.03 : -0.03);
      break;
    case STATES.CROUCH:
    case STATES.CROUCH_BLOCK:
      p.sy = squash;
      break;
    case STATES.BLOCK_STUN:
      p.ox = -6;
      if (f.isCrouching) p.sy = squash;
      break;
    case STATES.JUMP:
      p.rot = f.vy < 0 ? 0.05 : -0.04;
      break;
    case STATES.ATTACK:
      if (f.currentMoveId === 'low_kick') {
        p.sy = squash;
        p.ox = 26;
        p.rot = -0.12;
      } else if (f.currentMoveId === 'uppercut') {
        p.rot = -0.26;
        p.oy = -10;
      } else if (f.currentMoveId === 'jump_kick') {
        p.rot = 0.3;
      }
      break;
    case STATES.HIT_STUN:
      p.rot = -0.06;
      break;
    case STATES.DIZZY:
      p.rot = Math.sin(time * 5) * 0.1;
      break;
    case STATES.KNOCKDOWN:
    case STATES.DEAD:
      // Deitado, com o corpo centralizado na posicao real do lutador
      p.rot = airborne ? -0.9 : -1.45;
      p.ox = airborne ? 50 : 110;
      p.oy = airborne ? 0 : -30;
      break;
  }
  return p;
}

function animatePose(f, time, dt) {
  const target = targetPose(f, time);
  const cur = poseAnim[f.slot];
  if (!cur) return (poseAnim[f.slot] = target);
  const k = 1 - Math.exp(-dt * 24);
  for (const key of Object.keys(target)) cur[key] += (target[key] - cur[key]) * k;
  return cur;
}

function drawArenaBackground(time, dt) {
  if (arenaBgImg.complete && arenaBgImg.naturalWidth > 0) {
    // Sobra nas bordas para o tremor de tela nao mostrar faixas vazias
    ctx.drawImage(arenaBgImg, -14, -8, ARENA.WIDTH + 28, ARENA.HEIGHT + 16);
    // Subtle dark vignette so fighters pop crisply
    ctx.drawImage(getVignette(), -14, -8, ARENA.WIDTH + 28, ARENA.HEIGHT + 16);
  } else {
    // Fallback atmospheric warehouse
    const grad = ctx.createLinearGradient(0, 0, 0, ARENA.HEIGHT);
    grad.addColorStop(0, '#0d0914');
    grad.addColorStop(0.55, '#1f1122');
    grad.addColorStop(1, '#120a0d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ARENA.WIDTH, ARENA.HEIGHT);

    const floorGrad = ctx.createLinearGradient(0, ARENA.GROUND_Y, 0, ARENA.HEIGHT);
    floorGrad.addColorStop(0, '#2c1e24');
    floorGrad.addColorStop(1, '#120b0e');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, ARENA.GROUND_Y, ARENA.WIDTH, ARENA.HEIGHT - ARENA.GROUND_Y);
  }

  // Flickering warm overhead spotlight pulse
  const flicker = 0.10 + Math.sin(time * 3.1) * 0.025 + Math.sin(time * 17.3) * 0.01;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const spot = ctx.createRadialGradient(ARENA.WIDTH / 2, 130, 30, ARENA.WIDTH / 2, 360, 520);
  spot.addColorStop(0, `rgba(255, 145, 55, ${flicker})`);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, ARENA.WIDTH, ARENA.HEIGHT);

  // Floating ambient dust motes
  for (const m of dustMotes) {
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.y < 60) {
      m.y = ARENA.GROUND_Y - 10;
      m.x = Math.random() * ARENA.WIDTH;
    }
    if (m.x < 0) m.x = ARENA.WIDTH;
    if (m.x > ARENA.WIDTH) m.x = 0;
    ctx.fillStyle = `rgba(255, 210, 140, ${m.alpha})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle floor horizon glow line
  ctx.strokeStyle = 'rgba(255, 110, 45, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, ARENA.GROUND_Y + 2);
  ctx.lineTo(ARENA.WIDTH, ARENA.GROUND_Y + 2);
  ctx.stroke();
}

function drawFighter(f, time, dt) {
  ctx.save();
  ctx.translate(f.x, f.y);

  // Sombra fica no chao, mesmo durante o pulo
  const air = Math.max(0, ARENA.GROUND_Y - f.y);
  const shadowScale = Math.max(0.45, 1 - air / 380);
  ctx.fillStyle = 'rgba(0,0,0,0.52)';
  ctx.beginPath();
  ctx.ellipse(0, air + 4, 52 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  let spriteUrl = pickFighterSpriteUrl(f);
  let img = loadFighterImage(spriteUrl);
  if (!img && f.sprites?.idle) {
    spriteUrl = f.sprites.idle;
    img = loadFighterImage(spriteUrl);
  }

  ctx.save();
  ctx.scale(f.facing, 1); // a partir daqui, +x e sempre "para a frente"
  if (img) {
    const pose = animatePose(f, time, dt);
    ctx.translate(pose.ox, pose.oy);
    ctx.rotate(pose.rot);
    ctx.scale(pose.sx, pose.sy);

    const drawH = f.height * SPRITE_SCALE;
    const drawW = drawH * (img.naturalWidth / img.naturalHeight);
    // Alinha pelos pes, para o corpo nao pular quando a pose muda de largura
    const poseName = Object.keys(f.sprites).find(k => k !== 'portrait' && f.sprites[k] === spriteUrl);
    const anchor = SPRITE_METRICS[f.id]?.[poseName]?.anchor || 0;
    const x = -drawW / 2 - anchor * drawH;

    // Buffs, debuffs e reflexo: brilho no contorno do corpo
    const glows = (f.activeModifiers || []).slice(0, 2).map(m => m.color || '#ffd94a');
    if (f.hasReflectShield) glows.unshift('#53cfff');
    if (glows.length) {
      const color = glows[Math.floor(time * 1.5) % glows.length];
      const grow = 5;
      const glow = getSilhouette(img, color);
      ctx.globalAlpha = (f.hasReflectShield ? 0.75 : 0.45) + Math.sin(time * 7) * 0.15;
      for (const [dx, dy] of [[-grow, 0], [grow, 0], [0, -grow]]) {
        ctx.drawImage(glow, x + dx, -drawH + dy, drawW, drawH);
      }
      ctx.globalAlpha = 1;
    }

    ctx.drawImage(img, x, -drawH, drawW, drawH);

    const overlay = (color, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(getSilhouette(img, color), x, -drawH, drawW, drawH);
      ctx.globalAlpha = 1;
    };
    if (f.flashTimer > 0) overlay('#ffffff', 0.6 * Math.min(1, f.flashTimer / 0.14));
    if (f.state === STATES.FROZEN) overlay('#50dcff', 0.5);
  } else {
    // Sem PNG: desenho articulado
    if (f.state === STATES.DEAD || f.state === STATES.KNOCKDOWN) {
      ctx.translate(0, -18);
      ctx.rotate(-1.48);
    }
    drawArticulatedFighter(ctx, f, time);
  }
  ctx.restore();

  // Silenciado (Drago)
  if (f.specialLockTimer > 0) {
    ctx.fillStyle = '#d66cff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SILENCIADO', 0, -f.height * SPRITE_SCALE - 10);
  }

  if (DEBUG_HITBOX) drawDebugBoxes(f);
  ctx.restore();
}

// Abra o jogo com ?hitbox para ver as caixas de colisao
const DEBUG_HITBOX = new URLSearchParams(location.search).has('hitbox');
function drawDebugBoxes(f) {
  const real = engine?.fighters[f.slot];
  if (!real || gameMode === 'online') return;
  const stroke = (b, color) => {
    if (!b) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x - real.x, b.y - real.y, b.width, b.height);
  };
  stroke(real.getHurtbox(), '#33ff66');
  if (real.state === STATES.ATTACK && !real.moveHasHit) stroke(real.getActiveHitbox(), '#ff3344');
}

// ---- Interpolacao entre passos do motor (movimento liso em qualquer monitor) ----
const STEP = 1 / ARENA.TICK_RATE;
let accumulator = 0;
let prevPositions = null;

const collectPositions = src => ({
  fighters: src.fighters.map(f => ({ x: f.x, y: f.y })),
  projectiles: new Map(src.projectiles.map(p => [p.id, { x: p.x, y: p.y }]))
});

function interpolate(snap, prev, alpha) {
  if (!prev) return snap;
  const mix = (cur, old) => {
    // Teleporte, puxao e inicio de round nao devem deslizar pela tela
    if (!old || Math.abs(cur.x - old.x) > 80 || Math.abs(cur.y - old.y) > 80) return cur;
    return { ...cur, x: old.x + (cur.x - old.x) * alpha, y: old.y + (cur.y - old.y) * alpha };
  };
  return {
    ...snap,
    fighters: snap.fighters.map((f, i) => mix(f, prev.fighters[i])),
    projectiles: snap.projectiles.map(p => mix(p, prev.projectiles.get(p.id)))
  };
}

function drawHud(snap, dt, time) {
  const [p1, p2] = snap.fighters;

  // Smooth trailing damage bar decay
  for (let i = 0; i < 2; i++) {
    const target = snap.fighters[i].health;
    if (trailHealth[i] > target) {
      trailHealth[i] = Math.max(target, trailHealth[i] - dt * 38);
    } else {
      trailHealth[i] = target;
    }
  }

  const barW = 420;
  const barH = 26;
  const topY = 44;

  // Mini Fighter Portraits
  const p1Port = getHudPortrait(p1);
  const p2Port = getHudPortrait(p2);
  ctx.save();
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 2.5;
  ctx.drawImage(p1Port, 24, topY - 4, 54, 54);
  ctx.strokeRect(24, topY - 4, 54, 54);

  ctx.strokeStyle = '#00d4ff';
  ctx.drawImage(p2Port, ARENA.WIDTH - 78, topY - 4, 54, 54);
  ctx.strokeRect(ARENA.WIDTH - 78, topY - 4, 54, 54);
  ctx.restore();

  // P1 Health Bar (drains right-to-center)
  const p1X = 88;
  ctx.fillStyle = '#2b090e';
  ctx.fillRect(p1X, topY, barW, barH);
  const p1TrailW = (trailHealth[0] / p1.maxHealth) * barW;
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(p1X + (barW - p1TrailW), topY, p1TrailW, barH);
  const p1W = (p1.health / p1.maxHealth) * barW;
  const p1Grad = ctx.createLinearGradient(p1X, topY, p1X, topY + barH);
  p1Grad.addColorStop(0, '#ff4d5a');
  p1Grad.addColorStop(1, '#a80f1e');
  ctx.fillStyle = p1Grad;
  ctx.fillRect(p1X + (barW - p1W), topY, p1W, barH);
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(p1X, topY, barW, barH);

  // P2 Health Bar (drains left-to-center)
  const p2X = ARENA.WIDTH - 88 - barW;
  ctx.fillStyle = '#0a1c30';
  ctx.fillRect(p2X, topY, barW, barH);
  const p2TrailW = (trailHealth[1] / p2.maxHealth) * barW;
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(p2X, topY, p2TrailW, barH);
  const p2W = (p2.health / p2.maxHealth) * barW;
  const p2Grad = ctx.createLinearGradient(p2X, topY, p2X, topY + barH);
  p2Grad.addColorStop(0, '#28d7ff');
  p2Grad.addColorStop(1, '#006f9e');
  ctx.fillStyle = p2Grad;
  ctx.fillRect(p2X, topY, p2W, barH);
  ctx.strokeStyle = '#90e0ef';
  ctx.strokeRect(p2X, topY, barW, barH);

  // Names & Round Stars
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${p1.name}`, p1X + 4, topY + 46);
  ctx.fillStyle = '#ffcc33';
  ctx.fillText(`${'★'.repeat(p1.roundsWon)}${'☆'.repeat(Math.max(0, ARENA.ROUNDS_TO_WIN - p1.roundsWon))}`, p1X + 120, topY + 46);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.fillText(`${p2.name}`, p2X + barW - 4, topY + 46);
  ctx.fillStyle = '#ffcc33';
  ctx.fillText(`${'☆'.repeat(Math.max(0, ARENA.ROUNDS_TO_WIN - p2.roundsWon))}${'★'.repeat(p2.roundsWon)}`, p2X + barW - 120, topY + 46);

  // Center Timer Badge
  ctx.fillStyle = 'rgba(14, 8, 20, 0.88)';
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 2;
  ctx.fillRect(ARENA.WIDTH / 2 - 42, topY - 4, 84, 52);
  ctx.strokeRect(ARENA.WIDTH / 2 - 42, topY - 4, 84, 52);

  ctx.fillStyle = snap.roundTimer <= 15 ? '#ff3b48' : '#ffdd55';
  ctx.font = '900 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(snap.roundTimer).padStart(2, '0'), ARENA.WIDTH / 2, topY + 29);
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillStyle = '#cfc5db';
  ctx.fillText(`ROUND ${snap.round}`, ARENA.WIDTH / 2, topY + 44);

  // Super Meters + Ability Key Chips
  const drawMeter = (f, x, alignRight) => {
    const mw = 390;
    const mh = 14;
    const my = ARENA.HEIGHT - 30;
    const keyLabels = f.slot === 0 ? ['1', '2', '3', '4'] : ['U', 'I', 'O', 'P'];

    ctx.fillStyle = 'rgba(15, 10, 24, 0.9)';
    ctx.fillRect(x, my, mw, mh);
    const fill = (f.meter / f.maxMeter) * mw;
    const readyFat = f.meter >= 100 || snap.phase === 'finish_him';
    ctx.fillStyle = readyFat ? '#ff2244' : '#ffaa00';
    ctx.fillRect(alignRight ? x + (mw - fill) : x, my, fill, mh);
    ctx.strokeStyle = readyFat ? '#ffcc33' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, my, mw, mh);

    // Ability pills above meter
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.textAlign = alignRight ? 'right' : 'left';
    const textX = alignRight ? x + mw : x;
    const labels = f.abilities.slice(0, 3).map((id, i) => {
      const ab = ABILITIES[id];
      return `[${keyLabels[i]}] ${ab?.name || id}`;
    }).join('  •  ');
    ctx.fillStyle = '#f2eaf8';
    ctx.fillText(labels, textX, my - 8);

    // Fatality ready indicator
    if (readyFat) {
      const pulse = 0.65 + Math.sin(time * 10) * 0.35;
      ctx.fillStyle = `rgba(255, 50, 70, ${pulse})`;
      ctx.font = '900 12px system-ui, sans-serif';
      ctx.fillText(`⚡ [${keyLabels[3]}] FATALITY PRONTO!`, textX, my - 24);
    }
  };

  drawMeter(p1, 44, false);
  drawMeter(p2, ARENA.WIDTH - 44 - 390, true);

  // Combo counters
  if (p1.comboCount >= 2) {
    ctx.fillStyle = '#ffcc00';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.strokeText(`${p1.comboCount} HITS!`, 50, 145);
    ctx.fillText(`${p1.comboCount} HITS!`, 50, 145);
  }
  if (p2.comboCount >= 2) {
    ctx.fillStyle = '#66ddff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.font = '900 32px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.strokeText(`${p2.comboCount} HITS!`, ARENA.WIDTH - 50, 145);
    ctx.fillText(`${p2.comboCount} HITS!`, ARENA.WIDTH - 50, 145);
  }

  // Center Dramatic Banner
  if (snap.bannerText) {
    ctx.save();
    const isBlood = snap.bannerText.includes('FATALITY') || snap.bannerText.includes('FINISH');
    ctx.fillStyle = isBlood ? '#ff1e2d' : '#ffcc00';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 9;
    ctx.font = '900 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(snap.bannerText, ARENA.WIDTH / 2, ARENA.HEIGHT / 2 - 16);
    ctx.fillText(snap.bannerText, ARENA.WIDTH / 2, ARENA.HEIGHT / 2 - 16);

    if (snap.phase === 'finish_him') {
      ctx.font = '800 20px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 4;
      const hint = 'APERTE [4] (P1) OU [P] (P2) PARA EXECUTAR O FATALITY!';
      ctx.strokeText(hint, ARENA.WIDTH / 2, ARENA.HEIGHT / 2 + 34);
      ctx.fillText(hint, ARENA.WIDTH / 2, ARENA.HEIGHT / 2 + 34);
    }
    ctx.restore();
  }
}

// ==================== AUDIO BUTTON SYNC ====================
function syncAudioLabels() {
  const mLabel = `Música: ${sfx.musicEnabled ? 'ON' : 'OFF'}`;
  const sLabel = `Som: ${sfx.muted ? 'OFF' : 'ON'}`;
  $('btn-hud-music').textContent = mLabel;
  $('btn-title-music').textContent = mLabel;
  $('btn-hud-mute').textContent = sLabel;
  $('btn-title-mute').textContent = sLabel;
}

function bindUI() {
  // Botao clicado nao fica focado: senao Enter/Espaco o acionaria de novo durante a luta
  document.addEventListener('click', e => e.target.closest?.('button')?.blur());

  $('select-online-fighter').innerHTML = roster.map(f => `<option value="${f.id}">${f.name}</option>`).join('');

  // Title menu buttons
  $('btn-start-quick').addEventListener('click', () => { sfx.play('ui_confirm'); openSelect('quick'); });
  $('btn-start-tower').addEventListener('click', () => { sfx.play('ui_confirm'); openSelect('tower'); });
  $('btn-start-local').addEventListener('click', () => { sfx.play('ui_confirm'); openSelect('local'); });
  $('btn-start-online').addEventListener('click', () => {
    sfx.play('ui_confirm');
    $('online-status').textContent = '';
    $('select-online-fighter').value = roster[selectedP1].id;
    screens.online.classList.remove('hidden');
    resetMenuFocus();
  });
  $('btn-open-moves').addEventListener('click', () => {
    sfx.play('ui_confirm');
    refreshMoveListModal(roster[selectedP1], roster[selectedP2]);
    screens.moves.classList.remove('hidden');
    resetMenuFocus();
  });

  // Character select buttons
  $('btn-select-back').addEventListener('click', () => {
    sfx.play('ui_move');
    currentScreen = 'title';
    showOnlyScreen('title');
    resetMenuFocus();
  });
  $('btn-gp-slot-toggle').addEventListener('click', () => {
    sfx.play('ui_move');
    singlePadTargetSlot = singlePadTargetSlot === 0 ? 1 : 0;
    syncGamepadSlotButton();
  });
  $('btn-select-random').addEventListener('click', () => {
    sfx.play('ui_move');
    selectedP1 = Math.floor(Math.random() * roster.length);
    if (!opponentIsRandom()) {
      selectedP2 = (selectedP1 + 1 + Math.floor(Math.random() * (roster.length - 1))) % roster.length;
    }
    setActiveArena(Math.floor(Math.random() * arenas.length));
    refreshSelectionUI();
  });
  $('btn-arena-prev').addEventListener('click', () => {
    sfx.play('ui_move');
    setActiveArena(selectedArenaIdx - 1);
  });
  $('btn-arena-next').addEventListener('click', () => {
    sfx.play('ui_move');
    setActiveArena(selectedArenaIdx + 1);
  });
  $('btn-fight-now').addEventListener('click', startSelectedMatch);

  // Audio toggles
  const toggleMusic = () => { sfx.setMusicEnabled(!sfx.musicEnabled); syncAudioLabels(); };
  const toggleMute = () => { sfx.setMuted(!sfx.muted); syncAudioLabels(); };
  $('btn-title-music').addEventListener('click', toggleMusic);
  $('btn-hud-music').addEventListener('click', toggleMusic);
  $('btn-title-mute').addEventListener('click', toggleMute);
  $('btn-hud-mute').addEventListener('click', toggleMute);

  // HUD toolbar
  $('btn-hud-moves').addEventListener('click', () => {
    if (victoryShown) return;
    paused = true;
    keys.clear();
    tapped.clear();
    screens.pause.classList.add('hidden');
    screens.moves.classList.remove('hidden');
    resetMenuFocus();
  });
  $('btn-hud-pause').addEventListener('click', togglePause);

  // Pause modal
  $('btn-pause-resume').addEventListener('click', togglePause);
  $('btn-pause-restart').addEventListener('click', () => {
    paused = false;
    victoryShown = false;
    screens.pause.classList.add('hidden');
    if (gameMode === 'online' && ws?.readyState === 1) {
      ws.send(JSON.stringify({ type: 'rematch' }));
    } else if (engine) {
      engine.resetMatch();
      trailHealth = [100, 100];
    }
  });
  $('btn-pause-moves').addEventListener('click', () => {
    screens.pause.classList.add('hidden');
    screens.moves.classList.remove('hidden');
    resetMenuFocus();
  });
  $('btn-pause-select').addEventListener('click', () => {
    paused = false;
    disconnectOnline();
    screens.pause.classList.add('hidden');
    openSelect(gameMode === 'online' ? 'quick' : gameMode);
  });
  $('btn-pause-menu').addEventListener('click', returnToTitle);

  // Victory modal
  $('btn-victory-next').addEventListener('click', () => {
    screens.victory.classList.add('hidden');
    if (gameMode === 'quick') {
      cpuRandom = true;
      startSelectedMatch();
      return;
    }
    towerIndex += 1;
    setActiveArena(selectedArenaIdx + 1);
    launchVsAndFight(roster[selectedP1], towerQueue[towerIndex], true);
  });
  $('btn-victory-rematch').addEventListener('click', () => {
    screens.victory.classList.add('hidden');
    victoryShown = false;
    trailHealth = [100, 100];
    if (gameMode === 'online' && ws?.readyState === 1) {
      ws.send(JSON.stringify({ type: 'rematch' }));
    } else if (engine) {
      engine.resetMatch();
    }
  });
  $('btn-victory-select').addEventListener('click', () => {
    screens.victory.classList.add('hidden');
    disconnectOnline();
    openSelect(gameMode === 'online' ? 'quick' : gameMode);
  });
  $('btn-victory-menu').addEventListener('click', returnToTitle);

  // Online modal
  $('btn-online-join').addEventListener('click', () => {
    const roomId = $('input-room-id').value.trim() || 'galpao-1';
    joinOnlineRoom(roomId);
  });
  $('btn-online-cancel').addEventListener('click', () => {
    disconnectOnline();
    screens.online.classList.add('hidden');
  });

  // Moves modal
  $('btn-moves-close').addEventListener('click', () => {
    screens.moves.classList.add('hidden');
    if (currentScreen === 'fight') paused = false;
  });

  // Keyboard listeners (supports BOTH combat + full menu/select navigation!)
  window.addEventListener('keydown', e => {
    // Don't hijack typing inside the online room input box
    const isTypingInput = ['INPUT', 'SELECT'].includes(document.activeElement?.tagName);
    if (isTypingInput) {
      if (e.code === 'Enter') $('btn-online-join').click();
      if (e.code === 'Escape') $('btn-online-cancel').click();
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat && ['Enter', 'Space', 'Escape'].includes(e.code)) return;

    if (e.code === 'Escape') {
      if (!screens.moves.classList.contains('hidden')) {
        screens.moves.classList.add('hidden');
        if (currentScreen === 'fight') paused = false;
        return;
      }
      if (!screens.online.classList.contains('hidden')) {
        $('btn-online-cancel').click();
        return;
      }
      if (currentScreen === 'select') {
        $('btn-select-back').click();
        return;
      }
      if (currentScreen === 'fight' && !victoryShown) {
        togglePause();
        if (paused) resetMenuFocus();
        return;
      }
    }

    // Keyboard navigation on Character Select
    if (currentScreen === 'select' && screens.moves.classList.contains('hidden')) {
      const cols = 3;
      const total = roster.length;
      if (e.code === 'KeyA') { selectedP1 = (selectedP1 - 1 + total) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
      if (e.code === 'KeyD') { selectedP1 = (selectedP1 + 1) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
      if (e.code === 'KeyW') { selectedP1 = (selectedP1 - cols + total) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
      if (e.code === 'KeyS') { selectedP1 = (selectedP1 + cols) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
      if (e.code === 'KeyQ') { sfx.play('ui_move'); setActiveArena(selectedArenaIdx - 1); return; }
      if (gameMode !== 'tower') {
        if (e.code === 'KeyT') { cycleOpponent(1); return; }
        if (e.code === 'KeyR') { setRandomOpponent(); return; }
      }
      if (e.code === 'KeyE') { sfx.play('ui_move'); setActiveArena(selectedArenaIdx + 1); return; }

      if (gameMode === 'local') {
        if (e.code === 'ArrowLeft') { selectedP2 = (selectedP2 - 1 + total) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
        if (e.code === 'ArrowRight') { selectedP2 = (selectedP2 + 1) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
        if (e.code === 'ArrowUp') { selectedP2 = (selectedP2 - cols + total) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
        if (e.code === 'ArrowDown') { selectedP2 = (selectedP2 + cols) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
      } else {
        if (e.code === 'ArrowLeft') { selectedP1 = (selectedP1 - 1 + total) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
        if (e.code === 'ArrowRight') { selectedP1 = (selectedP1 + 1) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
        if (e.code === 'ArrowUp') { selectedP1 = (selectedP1 - cols + total) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
        if (e.code === 'ArrowDown') { selectedP1 = (selectedP1 + cols) % total; sfx.play('ui_move'); refreshSelectionUI(); return; }
      }

      if (e.code === 'Enter' || e.code === 'Space') {
        startSelectedMatch();
        return;
      }
    }

    // Keyboard navigation on Title / Pause / Victory / Moves menus
    const menuActive =
      currentScreen === 'title' ||
      paused ||
      victoryShown ||
      !screens.moves.classList.contains('hidden');
    if (menuActive) {
      const btns = getVisibleModalButtons();
      if (btns.length > 0) {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          sfx.play('ui_move');
          updateGamepadMenuFocus(-1);
          return;
        }
        if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          sfx.play('ui_move');
          updateGamepadMenuFocus(1);
          return;
        }
        if (e.code === 'Enter' || e.code === 'Space') {
          const active = btns[gpMenuFocusIdx % btns.length];
          if (active) active.click();
          return;
        }
      }
    }

    keys.add(e.code);
    if (!e.repeat) tapped.add(e.code);
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); tapped.clear(); });
}

function togglePause() {
  if (currentScreen !== 'fight' || victoryShown || !screens.moves.classList.contains('hidden')) return;
  paused = !paused;
  keys.clear();
  tapped.clear();
  screens.pause.classList.toggle('hidden', !paused);
  if (paused) resetMenuFocus();
}

function returnToTitle() {
  paused = false;
  victoryShown = false;
  disconnectOnline();
  screens.pause.classList.add('hidden');
  screens.victory.classList.add('hidden');
  screens.online.classList.add('hidden');
  currentScreen = 'title';
  showOnlyScreen('title');
  resetMenuFocus();
}

// ==================== BOOT & MAIN LOOP ====================
async function boot() {
  const [rosterRes, arenasRes] = await Promise.all([
    fetch('/api/roster'),
    fetch('/api/arenas')
  ]);
  const data = await rosterRes.json();
  const arenasData = await arenasRes.json();
  roster = data.fighters || [];
  if (Array.isArray(arenasData.arenas) && arenasData.arenas.length > 0) {
    arenas = arenasData.arenas;
  }
  setActiveArena(0);
  selectedP1 = 0;
  selectedP2 = Math.min(1, roster.length - 1);

  // Preload fighter sprites so animations are instant from frame 1
  for (const f of roster) {
    for (const url of Object.values(f.sprites || {})) {
      if (typeof url === 'string' && url.startsWith('/')) loadFighterImage(url);
    }
  }

  // Default attract-mode background fight behind the Title Screen
  engine = new CombatEngine(roster[0], roster[1], { cpuEnabled: true });

  buildRosterGrid();
  bindUI();
  syncAudioLabels();
  showOnlyScreen('title');
  resetMenuFocus();

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(Math.max(0, (now - last) / 1000), 0.1);
    const t = now / 1000;
    last = now;

    // Poll PC joysticks for menu navigation & pause
    const gpEvents = gamepad.pollMenuEvents(dt);
    if (gpEvents.length > 0) handleGamepadMenuEvents(gpEvents);

    let snap = null;

    if (currentScreen === 'fight') {
      if (gameMode === 'online') {
        if (ws && ws.readyState === 1 && onlineSlot !== -1) {
          ws.send(JSON.stringify({ type: 'input', input: paused ? {} : getInputs()[0] }));
          tapped.clear();
        }
        snap = onlineSnapshot;
        if (snap && onlinePrev) {
          const alpha = Math.min(1, (now - onlineArrival) / (STEP * 1000));
          snap = interpolate(snap, collectPositions(onlinePrev), alpha);
        }
      } else if (engine) {
        if (!paused) {
          // Passo fixo de 60 Hz: a luta tem a mesma velocidade em 60, 120 ou 144 Hz
          accumulator += dt;
          if (accumulator >= STEP) {
            const inputs = getInputs();
            while (accumulator >= STEP) {
              prevPositions = collectPositions(engine);
              engine.step(STEP, inputs);
              accumulator -= STEP;
            }
            tapped.clear();
          }
          const { vfx: vfxEvs, sfx: sfxEvs } = engine.consumeEvents();
          for (const ev of vfxEvs) vfx.spawnEvent(ev);
          for (const name of sfxEvs) triggerSfxAndRumble(name);
        }
        snap = interpolate(engine.getSnapshot(), prevPositions, accumulator / STEP);
      }
      if (snap && snap.phase === 'match_over' && !victoryShown) {
        openVictoryOverlay(snap);
      } else if (snap && victoryShown && snap.phase !== 'match_over') {
        // O outro jogador pediu revanche online
        victoryShown = false;
        screens.victory.classList.add('hidden');
      }
    }

    if (!paused || gameMode === 'online') {
      if (snap) vfx.updateTrails(snap.projectiles, dt);
      vfx.update(dt);
    }

    ctx.save();
    if (snap && snap.screenShake > 0) {
      ctx.translate(
        (Math.random() - 0.5) * snap.screenShake,
        (Math.random() - 0.5) * snap.screenShake
      );
    }

    drawArenaBackground(t, dt);

    if (snap) {
      // Flooded floor effect (Vitão's Galpão Submerso)
      if (snap.arenaField && snap.arenaField.fieldId === 'flooded_floor') {
        ctx.fillStyle = 'rgba(22, 141, 216, 0.42)';
        ctx.fillRect(0, ARENA.GROUND_Y - 18, ARENA.WIDTH, ARENA.HEIGHT - ARENA.GROUND_Y + 18);
        ctx.strokeStyle = 'rgba(126, 233, 255, 0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let wx = 0; wx <= ARENA.WIDTH; wx += 40) {
          const wy = ARENA.GROUND_Y - 18 + Math.sin(wx * 0.03 + t * 7) * 4;
          if (wx === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
      }

      if (snap.darkenScreen > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${snap.darkenScreen})`;
        ctx.fillRect(0, 0, ARENA.WIDTH, ARENA.HEIGHT);
      }

      // Quem esta atacando aparece na frente
      const order = snap.fighters[0].state === STATES.ATTACK ? [1, 0] : [0, 1];
      for (const i of order) drawFighter(snap.fighters[i], t, paused ? 0 : dt);
      vfx.drawProjectiles(ctx, snap.projectiles);
      vfx.drawParticles(ctx);
      ctx.restore();

      drawHud(snap, dt, t);
    } else {
      ctx.restore();
    }

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
}

boot();
