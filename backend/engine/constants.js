// Core constants & Mortal Kombat-style frame data
// Architecture inspired by mgechev/mk.js & chriscourses/fighting-game

export const ARENA = {
  WIDTH: 1280,
  HEIGHT: 720,
  GROUND_Y: 620,
  LEFT_WALL: 70,
  RIGHT_WALL: 1210,
  GRAVITY: 2400, // px/s^2
  ROUND_TIME: 99,
  ROUNDS_TO_WIN: 2,
  FINISH_HIM_DURATION: 5.5, // seconds
  TICK_RATE: 60
};

export const STATES = {
  IDLE: 'idle',
  WALK_FORWARD: 'walk_forward',
  WALK_BACKWARD: 'walk_backward',
  CROUCH: 'crouch',
  JUMP: 'jump',
  BLOCK: 'block',
  CROUCH_BLOCK: 'crouch_block',
  ATTACK: 'attack',
  SPECIAL: 'special',
  HIT_STUN: 'hit_stun',
  BLOCK_STUN: 'block_stun',
  FROZEN: 'frozen',
  KNOCKDOWN: 'knockdown',
  DIZZY: 'dizzy', // "FINISH HIM!" state
  FATALITY_EXEC: 'fatality_exec',
  DEAD: 'dead',
  WIN: 'win'
};

// Height zones (from mk.js high/mid/low compatibility)
export const HIT_ZONE = {
  HIGH: 'high',       // Can be ducked under!
  MID: 'mid',         // Hits standing & crouching (must block)
  LOW: 'low',         // Must crouch-block
  OVERHEAD: 'overhead' // Must stand-block
};

// Base Mortal Kombat melee moveset (shared by all fighters, customizable per fighter)
export const MELEE_MOVES = {
  high_punch: {
    id: 'high_punch',
    name: 'Soco Alto',
    zone: HIT_ZONE.HIGH,
    startup: 0.08,
    active: 0.10,
    recovery: 0.14,
    damage: 7,
    chipDamage: 1,
    hitstun: 0.24,
    blockstun: 0.14,
    knockbackX: 160,
    knockbackY: 0,
    meterGain: 6,
    reachPose: 'punch', // alcance e altura vem do sprite (spriteMetrics.js)
    followTip: true,
    hitbox: { offsetX: 25, offsetY: -210, width: 85, height: 46 },
    vfx: { sprite: 'spark_01.png', color: '#ffdd66', scale: 0.35 }
  },
  low_punch: {
    id: 'low_punch',
    name: 'Soco Baixo',
    zone: HIT_ZONE.MID,
    startup: 0.07,
    active: 0.10,
    recovery: 0.13,
    damage: 6,
    chipDamage: 1,
    hitstun: 0.22,
    blockstun: 0.12,
    knockbackX: 130,
    knockbackY: 0,
    meterGain: 5,
    hitbox: { offsetX: 50, offsetY: -105, width: 82, height: 42 },
    vfx: { sprite: 'spark_02.png', color: '#ffbb44', scale: 0.32 }
  },
  high_kick: {
    id: 'high_kick',
    name: 'Chute Alto',
    zone: HIT_ZONE.HIGH,
    startup: 0.12,
    active: 0.12,
    recovery: 0.20,
    damage: 12,
    chipDamage: 2,
    hitstun: 0.32,
    blockstun: 0.18,
    knockbackX: 280,
    knockbackY: -120,
    meterGain: 10,
    reachPose: 'kick',
    followTip: true,
    hitbox: { offsetX: 25, offsetY: -230, width: 105, height: 95 },
    vfx: { sprite: 'slash_01.png', color: '#ff7733', scale: 0.45 }
  },
  low_kick: {
    id: 'low_kick',
    name: 'Rasteira',
    zone: HIT_ZONE.LOW,
    startup: 0.11,
    active: 0.13,
    recovery: 0.22,
    damage: 10,
    chipDamage: 2,
    hitstun: 0.36,
    blockstun: 0.18,
    knockbackX: 180,
    knockbackY: -220,
    knockdown: true,
    meterGain: 9,
    hitbox: { offsetX: 20, offsetY: -48, width: 120, height: 46 },
    vfx: { sprite: 'dirt_02.png', color: '#d8b48a', scale: 0.42 }
  },
  uppercut: {
    id: 'uppercut',
    name: 'Gancho Brutal (Uppercut)',
    zone: HIT_ZONE.MID,
    startup: 0.11,
    active: 0.14,
    recovery: 0.30,
    damage: 18,
    chipDamage: 3,
    hitstun: 0.55,
    blockstun: 0.22,
    knockbackX: 240,
    knockbackY: -680,
    knockdown: true,
    screenShake: 12,
    bloodBurst: true,
    meterGain: 14,
    reachPose: 'punch',
    hitbox: { offsetX: 15, offsetY: -255, width: 92, height: 175 },
    vfx: { sprite: 'slash_03.png', color: '#ff2222', scale: 0.65 }
  },
  jump_kick: {
    id: 'jump_kick',
    name: 'Voadora',
    zone: HIT_ZONE.OVERHEAD,
    startup: 0.08,
    active: 0.22,
    recovery: 0.16,
    damage: 13,
    chipDamage: 2,
    hitstun: 0.34,
    blockstun: 0.20,
    knockbackX: 300,
    knockbackY: -150,
    meterGain: 11,
    hitbox: { offsetX: 25, offsetY: -215, width: 130, height: 165 },
    vfx: { sprite: 'spark_03.png', color: '#ffee55', scale: 0.5 }
  }
};
