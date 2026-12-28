// Gera a versao estatica (sem servidor Node) e o zip para o itch.io.
// Uso: npm run build:itch  ->  dist/calangada-no-galpao-itch.zip
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadFighterRoster, listArenas } from '../backend/engine/fighterRegistry.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, 'itch');
const ZIP = path.join(DIST, 'calangada-no-galpao-itch.zip');

fs.rmSync(OUT, { recursive: true, force: true });
fs.rmSync(ZIP, { force: true });
fs.mkdirSync(path.join(OUT, 'engine'), { recursive: true });

fs.cpSync(path.join(ROOT, 'public'), OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'CREDITS.md'), path.join(OUT, 'CREDITS.md'));
for (const f of ['constants.js', 'abilities.js', 'combatEngine.js', 'spriteMetrics.js']) {
  fs.copyFileSync(path.join(ROOT, 'backend', 'engine', f), path.join(OUT, 'engine', f));
}

// As respostas da API viram arquivos JSON
const assets = path.join(ROOT, 'assets');
const relative = data => JSON.stringify(data).replaceAll('"/assets/', '"assets/');
fs.mkdirSync(path.join(OUT, 'api'));
fs.writeFileSync(path.join(OUT, 'api', 'roster.json'), relative({ fighters: loadFighterRoster(assets) }));
fs.writeFileSync(path.join(OUT, 'api', 'arenas.json'), relative({ arenas: listArenas(assets) }));

// O itch.io serve o jogo numa subpasta: todos os caminhos precisam ser relativos
function patch(file, subs) {
  const p = path.join(OUT, file);
  let s = fs.readFileSync(p, 'utf-8');
  for (const [from, to] of subs) {
    if (!s.includes(from)) throw new Error(`${file}: trecho nao encontrado: ${from}`);
    s = s.replaceAll(from, to);
  }
  if (/['"`](\/(assets|engine|api|js|css)\/)/.test(s)) throw new Error(`${file}: sobrou caminho absoluto`);
  fs.writeFileSync(p, s);
}
patch('index.html', [
  ['"/css/', '"css/'], ['"/assets/', '"assets/'], ['"/js/', '"js/'],
  // Online precisa do servidor Node, que o itch.io nao roda
  ['id="btn-start-online" class="arcade-btn"', 'id="btn-start-online" class="arcade-btn hidden"']
]);
patch('js/game.js', [
  ["'/engine/", "'../engine/"], ["'/assets/", "'assets/"], ['"/assets/', '"assets/'],
  ["'/api/roster'", "'api/roster.json'"], ["'/api/arenas'", "'api/arenas.json'"],
  ["startsWith('/')", "startsWith('assets/')"]
]);
patch('js/fighterRenderer.js', [["'/engine/", "'../engine/"]]);
patch('js/vfxRenderer.js', [['`/assets/', '`assets/']]);

// tar do Windows/macOS (bsdtar) grava zip com "/" nos caminhos; Compress-Archive usa "\" e quebra no itch.io
if (process.platform === 'linux') {
  execFileSync('zip', ['-qr', ZIP, '.'], { cwd: OUT });
} else {
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  execFileSync(tar, ['-a', '-cf', ZIP, ...fs.readdirSync(OUT)], { cwd: OUT });
}
console.log(`${ZIP} (${(fs.statSync(ZIP).size / 1048576).toFixed(1)} MB)`);
