// VFX Renderer using real Kenney Particle Pack PNGs (/assets/vfx/*.png)
// Supports additive blending, dynamic color tinting, projectile trails, sky strikes & blood bursts.

export class VfxRenderer {
  constructor() {
    this.cache = new Map();
    this.abilityCache = new Map();
    this.tintCache = new Map();
    this.particles = [];
    this.trailTimer = 0;
  }

  // Carrega e colore antes da luta tudo que os golpes usam (evita engasgo no primeiro especial)
  preload(abilities, meleeMoves) {
    const jobs = [];
    const image = (cache, key, src) => {
      if (!cache.has(key)) {
        const img = new Image();
        img.src = src;
        cache.set(key, img);
      }
      return cache.get(key).decode().catch(() => {});
    };
    const tinted = (file, color) => {
      if (!file) return;
      jobs.push(image(this.cache, file, `/assets/vfx/${file}`).then(() => this.getTintedSprite(file, color)));
    };
    for (const m of meleeMoves) tinted(m.vfx.sprite, m.vfx.color);
    for (const [file, color] of [
      ['star_08.png', '#66ccff'], ['flare_01.png', '#53cfff'], ['smoke_01.png', '#cccccc'],
      ['smoke_06.png', '#cc0011'], ['smoke_06.png', '#880008']
    ]) tinted(file, color);
    for (const ab of abilities) {
      const v = ab.vfx;
      tinted(v.core, v.color);
      tinted(v.impact, v.color);
      tinted(v.impact, '#ffffff');
      tinted(v.burst, v.color);
      tinted(v.burst, v.glowColor);
      for (const t of v.trail) {
        tinted(t, v.color);
        tinted(t, v.glowColor);
      }
      if (ab.type === 'fatality') {
        for (const f of [v.core, v.burst, v.impact, 'fire_02.png', 'flame_05.png']) {
          tinted(f, '#ff2200');
          tinted(f, '#ffaa00');
        }
      } else {
        jobs.push(image(this.abilityCache, ab.id, `/assets/abilities/${ab.id}.png`));
      }
    }
    return Promise.all(jobs);
  }

  getAbilityImage(abilityId) {
    if (!abilityId || abilityId.endsWith('_fatality')) return null;
    if (!this.abilityCache.has(abilityId)) {
      const img = new Image();
      img.src = `/assets/abilities/${abilityId}.png`;
      this.abilityCache.set(abilityId, img);
    }
    const img = this.abilityCache.get(abilityId);
    return img.complete && img.naturalWidth > 0 ? img : null;
  }

  getImage(filename) {
    if (!filename) return null;
    if (!this.cache.has(filename)) {
      const img = new Image();
      img.src = `/assets/vfx/${filename}`;
      this.cache.set(filename, img);
    }
    const img = this.cache.get(filename);
    return img.complete && img.naturalWidth > 0 ? img : null;
  }

  getTintedSprite(filename, color) {
    const img = this.getImage(filename);
    if (!img) return null;
    const key = `${filename}|${color}`;
    if (this.tintCache.has(key)) return this.tintCache.get(key);

    const off = document.createElement('canvas');
    off.width = 256; // tamanho em que as particulas sao desenhadas
    off.height = 256;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0, 256, 256);
    octx.globalCompositeOperation = 'source-in';
    octx.fillStyle = color;
    octx.fillRect(0, 0, off.width, off.height);
    // Blend original luminance back for crisp highlights
    octx.globalCompositeOperation = 'multiply';
    octx.drawImage(img, 0, 0, 256, 256);

    this.tintCache.set(key, off);
    return off;
  }

  spawnEvent(ev) {
    if (ev.type === 'sky_strike') {
      // Vertical lightning column from top of screen to floor
      for (let y = 40; y <= ev.y; y += 95) {
        this.particles.push({
          x: ev.x + (Math.random() - 0.5) * 18,
          y,
          vx: 0,
          vy: 0,
          sprite: ev.sprite,
          color: ev.color || '#66ccff',
          scale: (ev.scale || 0.8) * (0.85 + Math.random() * 0.3),
          rotation: (Math.random() - 0.5) * 0.25,
          life: 0,
          maxLife: ev.duration || 0.42,
          additive: true
        });
      }
      this.particles.push({
        x: ev.x,
        y: ev.y - 20,
        vx: 0,
        vy: 0,
        sprite: ev.impact || 'scorch_02.png',
        color: '#ffffff',
        scale: 0.9,
        rotation: 0,
        life: 0,
        maxLife: 0.5,
        additive: true
      });
      if (ev.abilityId) {
        this.particles.push({
          x: ev.x,
          y: ev.y - 170,
          vx: 0,
          vy: 120,
          abilityId: ev.abilityId,
          facing: ev.facing || 1,
          scale: 0.65,
          life: 0,
          maxLife: 0.55,
          additive: false
        });
      }
      return;
    }

    if (ev.type === 'blood_burst') {
      const dir = ev.facing || 1;
      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: ev.x,
          y: ev.y,
          vx: dir * (120 + Math.random() * 280) + (Math.random() - 0.5) * 120,
          vy: -140 - Math.random() * 260,
          gravity: 980,
          sprite: ev.sprite || 'smoke_06.png',
          color: i % 2 === 0 ? '#cc0011' : '#880008',
          scale: 0.16 + Math.random() * 0.22,
          rotation: Math.random() * Math.PI * 2,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          additive: false
        });
      }
      return;
    }

    if (ev.type === 'fatality_explosion') {
      const sprites = [ev.sprite, ev.burst, ev.impact, 'fire_02.png', 'flame_05.png'];
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18;
        const speed = 120 + Math.random() * 340;
        this.particles.push({
          x: ev.x,
          y: ev.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          sprite: sprites[i % sprites.length],
          color: i % 2 === 0 ? '#ff2200' : '#ffaa00',
          scale: 0.55 + Math.random() * 0.75,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 4,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.45,
          additive: true
        });
      }
      return;
    }

    // Standard single burst / slash / aura / dust
    this.particles.push({
      x: ev.x,
      y: ev.y,
      vx: (ev.facing || 0) * 60,
      vy: ev.type === 'ground_burst' ? -80 : 0,
      sprite: ev.sprite || 'spark_01.png',
      color: ev.color || '#ffaa22',
      scale: ev.scale || 0.5,
      facing: ev.facing || 1,
      rotation: ev.type === 'slash_wave' ? 0 : (Math.random() - 0.5) * 0.6,
      spin: ev.type === 'cast_aura' ? 3 : 0,
      life: 0,
      maxLife: ev.duration || 0.32,
      additive: ev.type !== 'dust'
    });

    // Spawn custom hand-drawn ability artwork when available!
    if (ev.abilityId && !ev.abilityId.endsWith('_fatality')) {
      this.particles.push({
        x: ev.x,
        // Buffs aparecem acima da cabeca, sem cobrir o lutador
        y: ev.type === 'ground_burst' ? ev.y - 55 : ev.type === 'cast_aura' ? ev.y - 185 : ev.y,
        vx: (ev.facing || 0) * (ev.type === 'slash_wave' || ev.type === 'ground_burst' ? 140 : 25),
        vy: ev.type === 'cast_aura' ? -35 : 0,
        abilityId: ev.abilityId,
        facing: ev.facing || 1,
        scale: ev.type === 'cast_aura' ? 0.42 : 0.72,
        life: 0,
        maxLife: Math.max(0.45, (ev.duration || 0.35) + 0.14),
        additive: false
      });
    }
  }

  spawnProjectileTrail(proj) {
    const trailList = proj.vfx?.trail || ['flame_01.png'];
    const sprite = trailList[Math.floor(Math.random() * trailList.length)];
    this.particles.push({
      x: proj.x - proj.facing * 18 + (Math.random() - 0.5) * 14,
      y: proj.y + (Math.random() - 0.5) * 16,
      vx: -proj.facing * 60,
      vy: (Math.random() - 0.5) * 40,
      sprite,
      color: proj.vfx?.glowColor || '#ffaa22',
      scale: (proj.vfx?.scale || 0.5) * 0.55,
      rotation: Math.random() * Math.PI * 2,
      life: 0,
      maxLife: 0.22,
      additive: true
    });
  }

  // Rastro em ritmo fixo, independente da taxa de quadros do monitor
  updateTrails(projectiles, dt) {
    this.trailTimer += dt;
    if (this.trailTimer < 1 / 40) return;
    this.trailTimer = 0;
    for (const proj of projectiles) this.spawnProjectileTrail(proj);
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.spin) p.rotation += p.spin * dt;
    }
  }

  drawProjectiles(ctx, projectiles) {
    for (const proj of projectiles) {
      const abilityImg = this.getAbilityImage(proj.abilityId);
      const sprite = this.getTintedSprite(proj.vfx?.core || 'fire_01.png', proj.vfx?.color || '#ff5511');
      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.scale(proj.facing, 1);

      if (abilityImg) {
        // Subtle glow behind the custom ability sprite
        if (sprite) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.55;
          const glowSize = 180 * (proj.vfx?.scale || 0.58);
          ctx.rotate(proj.life * 6);
          ctx.drawImage(sprite, -glowSize / 2, -glowSize / 2, glowSize, glowSize);
          ctx.restore();
        }
        const maxDim = Math.max(proj.width, proj.height, 84) * 1.45;
        const aspect = abilityImg.naturalWidth / abilityImg.naturalHeight;
        const drawW = aspect >= 1 ? maxDim : maxDim * aspect;
        const drawH = aspect >= 1 ? maxDim / aspect : maxDim;
        ctx.rotate(Math.sin(proj.life * 14) * 0.12);
        ctx.drawImage(abilityImg, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        if (sprite) {
          const size = 256 * (proj.vfx?.scale || 0.55);
          ctx.rotate(proj.life * 8);
          ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        }
      }
      ctx.restore();
    }
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const t = p.life / p.maxLife;
      const alpha = p.abilityId
        ? Math.min(1, (1 - t) * 1.6)
        : Math.max(0, 1 - t);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = alpha;
      if (p.additive) ctx.globalCompositeOperation = 'lighter';
      if (p.facing === -1) ctx.scale(-1, 1);
      ctx.rotate(p.rotation || 0);

      if (p.abilityId) {
        const abImg = this.getAbilityImage(p.abilityId);
        if (abImg) {
          const popScale = p.scale * (0.82 + Math.sin(Math.min(1, t * 2.5) * Math.PI * 0.5) * 0.28);
          const maxDim = 210 * popScale;
          const aspect = abImg.naturalWidth / abImg.naturalHeight;
          const drawW = aspect >= 1 ? maxDim : maxDim * aspect;
          const drawH = aspect >= 1 ? maxDim / aspect : maxDim;
          ctx.drawImage(abImg, -drawW / 2, -drawH / 2, drawW, drawH);
        }
        ctx.restore();
        continue;
      }

      const scale = p.scale * (0.75 + t * 0.55);
      const sprite = this.getTintedSprite(p.sprite, p.color);
      if (sprite) {
        const size = 256 * scale;
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
      }
      ctx.restore();
    }
  }
}
