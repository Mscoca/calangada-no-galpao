import fs from 'node:fs';
import path from 'node:path';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const KNOWN_STATES = ['portrait', 'idle', 'walk', 'crouch', 'jump', 'block', 'attack', 'punch', 'kick', 'special', 'hit', 'win', 'dead'];

export function loadFighterRoster(assetsDir) {
  const fightersDir = path.join(assetsDir, 'fighters');
  const rosterPath = path.join(fightersDir, 'roster.json');

  let rosterData = { fighters: [] };
  if (fs.existsSync(rosterPath)) {
    rosterData = JSON.parse(fs.readFileSync(rosterPath, 'utf-8'));
  }

  // Auto-discover image files in assets/fighters/<fighter.id>/
  const fighters = rosterData.fighters.map(fighter => {
    const dir = path.join(fightersDir, fighter.id);
    const discovered = { ...(fighter.sprites || {}) };

    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      const files = fs.readdirSync(dir).filter(f => IMAGE_EXTS.has(path.extname(f).toLowerCase()));
      for (const file of files) {
        const base = path.basename(file, path.extname(file)).toLowerCase();
        const url = `/assets/fighters/${fighter.id}/${file}`;
        if (KNOWN_STATES.includes(base)) {
          discovered[base] = url;
        } else if (!discovered.idle) {
          // If the user drops any single image (e.g. "player1.png" or "foto.png"), use it as base sprite!
          discovered.idle = url;
        }
      }
      // Fallback portrait to idle if none specified
      if (!discovered.portrait && discovered.idle) {
        discovered.portrait = discovered.idle;
      }
    }

    return {
      ...fighter,
      sprites: discovered,
      hasCustomVisuals: Boolean(discovered.idle)
    };
  });

  return fighters;
}

export function listVfxAssets(assetsDir) {
  const vfxDir = path.join(assetsDir, 'vfx');
  if (!fs.existsSync(vfxDir)) return [];
  return fs
    .readdirSync(vfxDir)
    .filter(f => f.toLowerCase().endsWith('.png'))
    .sort()
    .map(file => ({
      name: file,
      url: `/assets/vfx/${file}`
    }));
}

export function listArenas(assetsDir) {
  const arenasPath = path.join(assetsDir, 'arena', 'arenas.json');
  if (fs.existsSync(arenasPath)) {
    const data = JSON.parse(fs.readFileSync(arenasPath, 'utf-8'));
    if (Array.isArray(data.arenas) && data.arenas.length > 0) {
      return data.arenas;
    }
  }
  return [
    {
      id: 'galpao',
      name: 'O Galpão',
      subtitle: 'Arena Clássica',
      url: '/assets/arena/galpao_bg.jpg'
    }
  ];
}
