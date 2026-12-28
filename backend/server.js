import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';
import { ARENA } from './engine/constants.js';
import { ABILITIES, ABILITY_LIST } from './engine/abilities.js';
import { CombatEngine } from './engine/combatEngine.js';
import { loadFighterRoster, listVfxAssets, listArenas } from './engine/fighterRegistry.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const app = express();
app.use(express.json());

// Static mounts: game client, isomorphic engine, VFX assets, and fighter images
app.use(express.static(PUBLIC_DIR));
app.use('/engine', express.static(path.join(__dirname, 'engine')));
app.use('/assets', express.static(ASSETS_DIR));

// REST API
app.get('/api/health', (_req, res) => {
  const roster = loadFighterRoster(ASSETS_DIR);
  const vfx = listVfxAssets(ASSETS_DIR);
  res.json({
    ok: true,
    game: 'Calangada no Galpão — 2D Fighting Engine',
    fightersLoaded: roster.length,
    abilitiesLoaded: ABILITY_LIST.length,
    vfxAssetsLoaded: vfx.length,
    activeRooms: rooms.size
  });
});

app.get('/api/roster', (_req, res) => {
  res.json({ fighters: loadFighterRoster(ASSETS_DIR) });
});

app.get('/api/abilities', (_req, res) => {
  res.json({ abilities: ABILITIES, list: ABILITY_LIST });
});

app.get('/api/vfx', (_req, res) => {
  res.json({ assets: listVfxAssets(ASSETS_DIR) });
});

app.get('/api/arenas', (_req, res) => {
  res.json({ arenas: listArenas(ASSETS_DIR) });
});

// Authoritative WebSocket Rooms for 2P Online / LAN play (inspired by mgechev/mk.js/server)
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const rooms = new Map();

const BUTTONS = ['punch', 'kick', 'special1', 'special2', 'special3', 'fatality'];

function createRoom(roomId) {
  const room = {
    id: roomId,
    engine: null,
    players: [null, null],
    fighterIds: [null, null],
    inputs: [{}, {}],
    pressed: [{}, {}], // toques recebidos desde o ultimo tick (nao podem se perder)
    interval: null
  };

  const STEP = 1 / ARENA.TICK_RATE;
  let last = performance.now();
  let acc = 0;
  // setInterval atrasa (principalmente no Windows): o passo fixo compensa o tempo real decorrido
  room.interval = setInterval(() => {
    const now = performance.now();
    acc = Math.min(acc + (now - last) / 1000, 0.1);
    last = now;
    if (!room.engine || acc < STEP) return;

    const ready = Boolean(room.players[0] && room.players[1]);
    while (acc >= STEP) {
      acc -= STEP;
      if (!ready) continue;
      room.engine.step(STEP, room.inputs.map((inp, i) => ({ ...inp, ...room.pressed[i] })));
      room.pressed = [{}, {}];
    }
    const events = room.engine.consumeEvents();
    const snapshot = room.engine.getSnapshot();
    if (!ready) snapshot.bannerText = 'AGUARDANDO OPONENTE';
    const payload = JSON.stringify({ type: 'state', snapshot, vfx: events.vfx, sfx: events.sfx });
    for (const ws of room.players) {
      if (ws && ws.readyState === 1) ws.send(payload);
    }
  }, 8);

  rooms.set(roomId, room);
  return room;
}

// Cada jogador entra com o lutador que escolheu; a luta (re)comeca quando alguem entra
function startRoomMatch(room) {
  const roster = loadFighterRoster(ASSETS_DIR);
  const pick = (id, fallback) => roster.find(f => f.id === id) || roster[fallback];
  room.engine = new CombatEngine(pick(room.fighterIds[0], 0), pick(room.fighterIds[1], 1), { cpuEnabled: false });
  room.inputs = [{}, {}];
  room.pressed = [{}, {}];
}

wss.on('connection', ws => {
  let joinedRoom = null;
  let slot = -1;

  ws.on('message', raw => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'join' && !joinedRoom) {
        const roomId = String(msg.roomId || 'galpao-1');
        const room = rooms.get(roomId) || createRoom(roomId);
        slot = room.players[0] === null ? 0 : room.players[1] === null ? 1 : -1;
        if (slot === -1) {
          ws.send(JSON.stringify({ type: 'error', message: 'Sala cheia' }));
          return;
        }
        room.players[slot] = ws;
        room.fighterIds[slot] = msg.fighterId || null;
        startRoomMatch(room);
        joinedRoom = room;
        ws.send(JSON.stringify({ type: 'joined', roomId, slot }));
      } else if (msg.type === 'input' && joinedRoom && slot !== -1) {
        const input = msg.input || {};
        for (const b of BUTTONS) {
          if (input[b] && !joinedRoom.inputs[slot][b]) joinedRoom.pressed[slot][b] = true;
        }
        joinedRoom.inputs[slot] = input;
      } else if (msg.type === 'rematch' && joinedRoom) {
        joinedRoom.engine?.resetMatch();
      }
    } catch {
      // Ignore malformed client frames
    }
  });

  ws.on('close', () => {
    if (joinedRoom && slot !== -1) {
      joinedRoom.players[slot] = null;
      joinedRoom.inputs[slot] = {};
      if (!joinedRoom.players[0] && !joinedRoom.players[1]) {
        clearInterval(joinedRoom.interval);
        rooms.delete(joinedRoom.id);
      }
    }
  });
});

const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => {
  const roster = loadFighterRoster(ASSETS_DIR);
  const vfx = listVfxAssets(ASSETS_DIR);
  console.log(`[FIGHTER BACKEND] http://localhost:${PORT}`);
  console.log(`[FIGHTER BACKEND] Lutadores: ${roster.length} | Habilidades: ${ABILITY_LIST.length} | Assets VFX: ${vfx.length}`);
});
