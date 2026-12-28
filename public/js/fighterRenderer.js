// Articulated 2D Fighting Game Character Renderer
// Renders all 9 custom "Calangada no Galpão" fighters with distinct silhouettes,
// outfits, props, facial expressions, and full state-based combat animations.
// Automatically defers to custom PNG sprites if placed in assets/fighters/<id>/.

import { STATES } from '/engine/constants.js';

const FIGHTER_VISUALS = {
  pedro: {
    skin: '#e0b898',
    hair: '#2b1d14',
    hairStyle: 'fluffy',
    shirt: '#6b4028',
    jacket: '#3d2417',
    pants: '#222836',
    shoes: '#1a1a1f',
    accent: '#5fa8ff',
    accessory: 'glasses_book',
    build: 1.0
  },
  renato: {
    skin: '#e5be9e',
    hair: '#1e1b18',
    hairStyle: 'slick',
    shirt: '#3086c7',
    jacket: '#1b4d75',
    pants: '#1e252e',
    shoes: '#52b8ff',
    accent: '#39b54a',
    accessory: 'shark_slippers',
    build: 0.98
  },
  drago: {
    skin: '#d9ae8c',
    hair: '#24142e',
    hairStyle: 'spiky',
    shirt: '#7a2eb8',
    jacket: '#421669',
    pants: '#1a1524',
    shoes: '#f0b429',
    accent: '#f0b429',
    accessory: 'big_ears_headband',
    build: 0.98
  },
  airto: {
    skin: '#d1a07c',
    hair: '#1a1412',
    hairStyle: 'buzz',
    shirt: '#ff8a25',
    jacket: '#b8500b',
    pants: '#281e36',
    shoes: '#3a2216',
    accent: '#6f4cff',
    accessory: 'heavy_belt',
    build: 1.18
  },
  leozin: {
    skin: '#e6c2a5',
    hair: '#3a2618',
    hairStyle: 'messy',
    shirt: '#1d3c4d',
    jacket: '#61d9ff',
    pants: '#191924',
    shoes: '#c04f8b',
    accent: '#c04f8b',
    accessory: 'speed_shades',
    build: 0.90
  },
  vitao: {
    skin: '#d6a885',
    hair: '#1a222b',
    hairStyle: 'wavy',
    shirt: '#168dd8',
    jacket: '#0d4e7a',
    pants: '#1d2733',
    shoes: '#b87333',
    accent: '#7ee9ff',
    accessory: 'water_scarf',
    build: 1.02
  },
  scoca: {
    skin: '#cfa380',
    hair: '#2a331d',
    hairStyle: 'mohawk',
    shirt: '#74a83b',
    jacket: '#41631d',
    pants: '#262129',
    shoes: '#1a1c17',
    accent: '#e07ac4',
    accessory: 'toxic_bandana',
    build: 1.10
  },
  ju: {
    skin: '#e3ba9a',
    hair: '#2b1326',
    hairStyle: 'ponytail',
    shirt: '#ff3ad8',
    jacket: '#8c1775',
    pants: '#24182b',
    shoes: '#f6d743',
    accent: '#f6d743',
    accessory: 'neon_visor',
    build: 0.92
  },
  sauro: {
    skin: '#d6a47c',
    hair: '#3b2b10',
    hairStyle: 'wild',
    shirt: '#e9ad22',
    jacket: '#7a520b',
    pants: '#1b222c',
    shoes: '#53cfff',
    accent: '#53cfff',
    accessory: 'golden_horns',
    build: 1.06
  }
};

function getVisual(fighter) {
  return FIGHTER_VISUALS[fighter.id] || {
    skin: '#d9b59a',
    hair: '#221a16',
    hairStyle: 'spiky',
    shirt: fighter.color || '#e63946',
    jacket: '#1e1b24',
    pants: '#1a1a24',
    shoes: '#111116',
    accent: fighter.accentColor || '#ffb703',
    accessory: 'none',
    build: 1.0
  };
}

function drawLimb(ctx, x1, y1, x2, y2, width, color, outline = '#0c0810') {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 4;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function drawArticulatedFighter(ctx, f, time) {
  const v = getVisual(f);
  const h = f.height || 205;
  const w = (f.width || 96) * v.build;

  // Pose parameters
  const st = f.state;
  const moveId = f.currentMoveId || '';
  const breath = Math.sin(time * 5.2 + f.slot * 2);
  const walkCycle = Math.sin(time * 13);

  let hipY = -h * 0.44;
  let torsoLean = 0.06;
  let lFoot = { x: -w * 0.24, y: -6 };
  let rFoot = { x: w * 0.24, y: -6 };
  let lHand = { x: -w * 0.28, y: -h * 0.62 };
  let rHand = { x: w * 0.36, y: -h * 0.66 };
  let headOffsetY = 0;
  let expression = 'normal';

  if (st === STATES.IDLE) {
    hipY += breath * 3;
    lHand.y += breath * 4;
    rHand.y -= breath * 4;
  } else if (st === STATES.WALK_FORWARD || st === STATES.WALK_BACKWARD) {
    const dir = st === STATES.WALK_FORWARD ? 1 : -1;
    hipY -= Math.abs(walkCycle) * 6;
    torsoLean = 0.14 * dir;
    lFoot = { x: -w * 0.18 + walkCycle * 26, y: -6 - Math.max(0, walkCycle) * 16 };
    rFoot = { x: w * 0.18 - walkCycle * 26, y: -6 - Math.max(0, -walkCycle) * 16 };
    lHand = { x: -w * 0.22 - walkCycle * 16, y: -h * 0.60 };
    rHand = { x: w * 0.30 + walkCycle * 16, y: -h * 0.65 };
  } else if (st === STATES.CROUCH || st === STATES.CROUCH_BLOCK) {
    hipY = -h * 0.26;
    torsoLean = 0.22;
    lFoot = { x: -w * 0.28, y: -6 };
    rFoot = { x: w * 0.28, y: -6 };
    if (st === STATES.CROUCH_BLOCK) {
      lHand = { x: w * 0.26, y: -h * 0.44 };
      rHand = { x: w * 0.34, y: -h * 0.50 };
    } else {
      lHand = { x: -w * 0.18, y: -h * 0.42 };
      rHand = { x: w * 0.30, y: -h * 0.44 };
    }
  } else if (st === STATES.JUMP) {
    hipY = -h * 0.50;
    torsoLean = 0.12;
    lFoot = { x: -w * 0.22, y: -26 };
    rFoot = { x: w * 0.24, y: -42 };
    lHand = { x: -w * 0.32, y: -h * 0.72 };
    rHand = { x: w * 0.36, y: -h * 0.78 };
  } else if (st === STATES.BLOCK || st === STATES.BLOCK_STUN) {
    torsoLean = -0.08;
    lHand = { x: w * 0.26, y: -h * 0.72 };
    rHand = { x: w * 0.36, y: -h * 0.76 };
    expression = 'grit';
  } else if (st === STATES.ATTACK) {
    expression = 'angry';
    if (moveId === 'uppercut') {
      hipY = -h * 0.48;
      torsoLean = 0.18;
      rHand = { x: w * 0.45, y: -h * 1.06 };
      lHand = { x: -w * 0.26, y: -h * 0.56 };
      rFoot = { x: w * 0.30, y: -14 };
    } else if (moveId === 'high_kick' || moveId === 'jump_kick') {
      torsoLean = -0.22;
      rFoot = { x: w * 0.88, y: -h * 0.66 };
      lHand = { x: -w * 0.34, y: -h * 0.68 };
      rHand = { x: w * 0.12, y: -h * 0.56 };
    } else if (moveId === 'low_kick') {
      hipY = -h * 0.24;
      torsoLean = -0.32;
      rFoot = { x: w * 0.94, y: -14 };
      lHand = { x: -w * 0.36, y: -h * 0.32 };
      rHand = { x: w * 0.12, y: -h * 0.34 };
    } else {
      // High or low punch
      torsoLean = 0.24;
      const py = moveId === 'low_punch' ? -h * 0.54 : -h * 0.72;
      rHand = { x: w * 0.88, y: py };
      lHand = { x: -w * 0.24, y: -h * 0.62 };
    }
  } else if (st === STATES.SPECIAL || st === STATES.FATALITY_EXEC) {
    expression = 'angry';
    torsoLean = 0.22;
    lHand = { x: w * 0.64, y: -h * 0.68 };
    rHand = { x: w * 0.76, y: -h * 0.64 };
  } else if (st === STATES.HIT_STUN) {
    torsoLean = -0.30;
    headOffsetY = 6;
    lHand = { x: -w * 0.36, y: -h * 0.66 };
    rHand = { x: w * 0.10, y: -h * 0.72 };
    expression = 'hurt';
  } else if (st === STATES.DIZZY) {
    torsoLean = Math.sin(time * 8) * 0.24;
    lHand = { x: -w * 0.30, y: -h * 0.55 };
    rHand = { x: w * 0.26, y: -h * 0.52 };
    expression = 'dizzy';
  } else if (st === STATES.WIN) {
    hipY = -h * 0.46;
    lHand = { x: -w * 0.42, y: -h * 1.02 };
    rHand = { x: w * 0.42, y: -h * 1.04 };
    expression = 'win';
  }

  const shoulderY = hipY - h * 0.31;
  const shoulderX = Math.sin(torsoLean) * 32;
  const headX = shoulderX + Math.sin(torsoLean) * 14;
  const headY = shoulderY - h * 0.14 + headOffsetY;

  // Back leg
  const lKneeX = (lFoot.x - w * 0.10) * 0.55 + 6;
  const lKneeY = (hipY + lFoot.y) * 0.5;
  drawLimb(ctx, -w * 0.12, hipY, lKneeX, lKneeY, 17 * v.build, v.pants);
  drawLimb(ctx, lKneeX, lKneeY, lFoot.x, lFoot.y, 15 * v.build, v.pants);

  // Back arm
  const lElbowX = (shoulderX - w * 0.16 + lHand.x) * 0.5 - 6;
  const lElbowY = (shoulderY + lHand.y) * 0.5 + 8;
  drawLimb(ctx, shoulderX - w * 0.14, shoulderY + 4, lElbowX, lElbowY, 13 * v.build, v.jacket);
  drawLimb(ctx, lElbowX, lElbowY, lHand.x, lHand.y, 12 * v.build, v.skin);

  // Shoes (back)
  drawShoe(ctx, lFoot.x, lFoot.y, v, false);

  // Water scarf / cape for Vitão
  if (v.accessory === 'water_scarf') {
    const wave = Math.sin(time * 9 + f.slot) * 10;
    ctx.fillStyle = v.accent;
    ctx.strokeStyle = '#0c0810';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(shoulderX - 10, shoulderY);
    ctx.quadraticCurveTo(shoulderX - 42, shoulderY + 24 + wave, shoulderX - 58, shoulderY + 54 - wave);
    ctx.lineTo(shoulderX - 42, shoulderY + 62 - wave);
    ctx.quadraticCurveTo(shoulderX - 24, shoulderY + 30 + wave, shoulderX, shoulderY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Torso
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(torsoLean);

  // Main chest / jacket
  const torsoW = w * 0.54;
  const torsoH = h * 0.34;
  ctx.fillStyle = v.shirt;
  ctx.strokeStyle = '#0c0810';
  ctx.lineWidth = 3;
  roundRect(ctx, -torsoW / 2, -torsoH, torsoW, torsoH + 8, 12);
  ctx.fill();
  ctx.stroke();

  // Vest / jacket lapels
  ctx.fillStyle = v.jacket;
  ctx.fillRect(-torsoW / 2 + 2, -torsoH + 2, torsoW * 0.28, torsoH);
  ctx.fillRect(torsoW / 2 - torsoW * 0.28 - 2, -torsoH + 2, torsoW * 0.28, torsoH);

  // Belt / sash
  ctx.fillStyle = v.accent;
  ctx.fillRect(-torsoW / 2 - 2, -8, torsoW + 4, v.accessory === 'heavy_belt' ? 14 : 9);
  ctx.strokeRect(-torsoW / 2 - 2, -8, torsoW + 4, v.accessory === 'heavy_belt' ? 14 : 9);
  if (v.accessory === 'heavy_belt') {
    ctx.fillStyle = '#ffd94a';
    ctx.fillRect(-10, -10, 20, 18);
    ctx.strokeRect(-10, -10, 20, 18);
  }
  ctx.restore();

  // Front leg
  const rKneeX = (rFoot.x + w * 0.10) * 0.55 + 10;
  const rKneeY = (hipY + rFoot.y) * 0.5 - 4;
  drawLimb(ctx, w * 0.12, hipY, rKneeX, rKneeY, 18 * v.build, v.pants);
  drawLimb(ctx, rKneeX, rKneeY, rFoot.x, rFoot.y, 16 * v.build, v.pants);
  drawShoe(ctx, rFoot.x, rFoot.y, v, true);

  // Head
  const headR = 20 * (0.94 + v.build * 0.08);
  ctx.save();
  ctx.translate(headX, headY);

  // Drago's iconic big ears!
  if (v.accessory === 'big_ears_headband') {
    ctx.fillStyle = v.skin;
    ctx.strokeStyle = '#0c0810';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-headR - 6, 0, 10, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(headR + 5, 0, 9, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head base
  ctx.fillStyle = v.skin;
  ctx.strokeStyle = '#0c0810';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hair
  drawHair(ctx, headR, v);

  // Face / Eyes / Expression
  drawFace(ctx, headR, expression, v);

  // Head accessories
  if (v.accessory === 'glasses_book') {
    ctx.strokeStyle = '#18181f';
    ctx.fillStyle = 'rgba(95, 168, 255, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.fillRect(1, -6, 13, 8);
    ctx.strokeRect(1, -6, 13, 8);
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(1, -2);
    ctx.stroke();
  } else if (v.accessory === 'big_ears_headband') {
    ctx.fillStyle = v.accent;
    ctx.fillRect(-headR, -11, headR * 2, 6);
  } else if (v.accessory === 'speed_shades') {
    ctx.fillStyle = '#61d9ff';
    ctx.strokeStyle = '#0c0810';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -7);
    ctx.lineTo(headR + 3, -9);
    ctx.lineTo(headR, 1);
    ctx.lineTo(-2, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (v.accessory === 'toxic_bandana') {
    ctx.fillStyle = v.accent;
    ctx.fillRect(-headR + 1, 2, headR * 2 - 2, 12);
    ctx.strokeStyle = '#0c0810';
    ctx.strokeRect(-headR + 1, 2, headR * 2 - 2, 12);
  } else if (v.accessory === 'neon_visor') {
    ctx.fillStyle = '#f6d743';
    ctx.strokeStyle = '#0c0810';
    ctx.lineWidth = 2;
    ctx.fillRect(-1, -7, headR + 3, 7);
    ctx.strokeRect(-1, -7, headR + 3, 7);
  } else if (v.accessory === 'golden_horns') {
    ctx.fillStyle = '#ffd94a';
    ctx.strokeStyle = '#0c0810';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-10, -headR + 2);
    ctx.quadraticCurveTo(-24, -headR - 14, -12, -headR - 22);
    ctx.quadraticCurveTo(-12, -headR - 10, -2, -headR + 1);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -headR + 2);
    ctx.quadraticCurveTo(26, -headR - 14, 14, -headR - 22);
    ctx.quadraticCurveTo(14, -headR - 10, 2, -headR + 1);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Front arm
  const rElbowX = (shoulderX + w * 0.14 + rHand.x) * 0.5 - 4;
  const rElbowY = (shoulderY + rHand.y) * 0.5 + 10;
  drawLimb(ctx, shoulderX + w * 0.14, shoulderY + 4, rElbowX, rElbowY, 14 * v.build, v.jacket);
  drawLimb(ctx, rElbowX, rElbowY, rHand.x, rHand.y, 13 * v.build, v.skin);

  // Fighting gloves / fists
  drawGlove(ctx, lHand.x, lHand.y, v.accent, 9 * v.build);
  drawGlove(ctx, rHand.x, rHand.y, v.accent, (st === STATES.ATTACK ? 12 : 10) * v.build);

  // Special casting glow in hands
  if (st === STATES.SPECIAL || st === STATES.FATALITY_EXEC) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grd = ctx.createRadialGradient(rHand.x, rHand.y, 4, rHand.x, rHand.y, 38);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.4, v.accent);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(rHand.x, rHand.y, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Dizzy orbiting stars ("FINISH HIM!")
  if (st === STATES.DIZZY) {
    for (let i = 0; i < 3; i++) {
      const a = time * 6 + (i * Math.PI * 2) / 3;
      const sx = headX + Math.cos(a) * 28;
      const sy = headY - headR - 14 + Math.sin(a) * 8;
      ctx.fillStyle = '#ffdd44';
      ctx.beginPath();
      ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawShoe(ctx, x, y, v, isFront) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = v.shoes;
  ctx.strokeStyle = '#0c0810';
  ctx.lineWidth = 2.5;
  if (v.accessory === 'shark_slippers') {
    // Renato's iconic shark slipper!
    ctx.beginPath();
    ctx.ellipse(6, 0, 18, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Shark fin + white teeth
    ctx.beginPath();
    ctx.moveTo(-2, -8);
    ctx.lineTo(4, -18);
    ctx.lineTo(10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(14, -2, 8, 4);
  } else {
    roundRect(ctx, -10, -6, isFront ? 26 : 24, 12, 5);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlove(ctx, x, y, color, r) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#0c0810';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawHair(ctx, r, v) {
  ctx.fillStyle = v.hair;
  ctx.strokeStyle = '#0c0810';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (v.hairStyle === 'spiky' || v.hairStyle === 'wild') {
    ctx.moveTo(-r, -4);
    ctx.lineTo(-r - 4, -r - 4);
    ctx.lineTo(-r * 0.4, -r - 2);
    ctx.lineTo(0, -r - 12);
    ctx.lineTo(r * 0.4, -r - 3);
    ctx.lineTo(r + 4, -r - 6);
    ctx.lineTo(r, -4);
    ctx.arc(0, 0, r, 0, Math.PI, true);
  } else if (v.hairStyle === 'mohawk') {
    ctx.moveTo(-5, -r + 2);
    ctx.lineTo(-8, -r - 16);
    ctx.lineTo(6, -r - 14);
    ctx.lineTo(9, -r + 2);
  } else if (v.hairStyle === 'ponytail') {
    ctx.arc(0, -2, r + 1, Math.PI * 0.9, Math.PI * 2.05);
    ctx.moveTo(-r + 2, -6);
    ctx.quadraticCurveTo(-r - 18, -4, -r - 14, 18);
    ctx.quadraticCurveTo(-r - 4, 8, -r + 2, 2);
  } else if (v.hairStyle === 'fluffy') {
    ctx.arc(-8, -r + 4, 12, 0, Math.PI * 2);
    ctx.arc(4, -r + 2, 13, 0, Math.PI * 2);
    ctx.arc(13, -r + 7, 9, 0, Math.PI * 2);
  } else {
    ctx.arc(0, -3, r + 1, Math.PI * 0.95, Math.PI * 2.08);
  }
  ctx.fill();
  ctx.stroke();
}

function drawFace(ctx, r, expression, v) {
  ctx.fillStyle = '#0c0810';
  if (expression === 'dizzy') {
    ctx.strokeStyle = '#0c0810';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -6); ctx.lineTo(10, 0);
    ctx.moveTo(10, -6); ctx.lineTo(4, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(8, -3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Eyebrow
    ctx.strokeStyle = v.hair;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (expression === 'angry') {
      ctx.moveTo(3, -10);
      ctx.lineTo(14, -6);
    } else {
      ctx.moveTo(4, -8);
      ctx.lineTo(13, -8);
    }
    ctx.stroke();
  }

  // Mouth
  ctx.strokeStyle = '#0c0810';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (expression === 'angry' || expression === 'hurt') {
    ctx.fillStyle = '#5a1218';
    ctx.fillRect(5, 5, 8, 5);
    ctx.strokeRect(5, 5, 8, 5);
  } else if (expression === 'win') {
    ctx.arc(8, 5, 5, 0, Math.PI);
    ctx.stroke();
  } else {
    ctx.moveTo(5, 7);
    ctx.lineTo(12, 7);
    ctx.stroke();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// Render a mini portrait onto any canvas element (for Character Select & HUD!)
export function renderFighterPortrait(canvas, fighter) {
  const ctx = canvas.getContext('2d');
  const cw = canvas.width;
  const ch = canvas.height;
  ctx.clearRect(0, 0, cw, ch);

  const v = getVisual(fighter);
  const bg = ctx.createRadialGradient(cw * 0.5, ch * 0.35, 6, cw * 0.5, ch * 0.5, cw * 0.72);
  bg.addColorStop(0, fighter.color || '#6b4028');
  bg.addColorStop(1, '#120b16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);

  // Subtle diagonal speed lines
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 3;
  for (let i = -ch; i < cw + ch; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - 26, ch);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(cw * 0.5, ch * 1.48);
  const scale = cw / 118;
  ctx.scale(scale, scale);
  drawArticulatedFighter(ctx, {
    ...fighter,
    slot: 0,
    height: 205,
    width: 96,
    state: STATES.IDLE,
    facing: 1
  }, 0.4);
  ctx.restore();
}
