// PC Joystick / Gamepad Manager (HTML5 Gamepad API)
// Supports Xbox (XInput), PlayStation (DS4/DualSense), Switch Pro, and Generic USB/DirectInput controllers.
// Supports 1P and 2P controllers simultaneously, smooth menu navigation, POV hat D-pad, and rumble feedback.

const DEADZONE_X = 0.35;
const DEADZONE_Y_UP = 0.62;    // Stricter threshold for stick-up jump to avoid accidental jumps while walking
const DEADZONE_Y_DOWN = 0.52;
const MENU_DEADZONE = 0.48;

export class GamepadManager {
  constructor(onStatusChange = () => {}) {
    this.onStatusChange = onStatusChange;
    this.connectedPads = [];       // Array of { index, id, mapping }
    this.prevButtons = new Map();  // padIndex -> boolean[]
    this.prevAxes = new Map();     // padIndex -> { left, right, up, down }
    this.navCooldowns = new Map(); // padIndex -> seconds remaining
    this.combatSuppressTimer = 0;  // Prevents A/Cross menu confirm from firing a kick on frame 1

    window.addEventListener('gamepadconnected', () => this.refreshConnected());
    window.addEventListener('gamepaddisconnected', () => this.refreshConnected());
    this.refreshConnected();
  }

  // Filter out disconnected or phantom/virtual HID devices with too few buttons,
  // and prioritize 'standard' mapped controllers so virtual devices don't steal P1.
  _getActiveGamepads() {
    if (!navigator.getGamepads) return [];
    const raw = Array.from(navigator.getGamepads()).filter(
      gp => gp && gp.connected && gp.buttons && gp.buttons.length >= 6
    );
    raw.sort((a, b) => {
      const aStd = a.mapping === 'standard' ? 0 : 1;
      const bStd = b.mapping === 'standard' ? 0 : 1;
      if (aStd !== bStd) return aStd - bStd;
      return a.index - b.index;
    });
    return raw;
  }

  refreshConnected() {
    const pads = this._getActiveGamepads();
    this.connectedPads = pads.map(gp => ({
      index: gp.index,
      id: gp.id,
      mapping: gp.mapping || 'non-standard'
    }));
    this.onStatusChange(this.connectedPads);
  }

  suppressCombatFor(seconds = 0.22) {
    this.combatSuppressTimer = Math.max(this.combatSuppressTimer, seconds);
  }

  _isPressed(gp, idx) {
    const btn = gp.buttons?.[idx];
    if (!btn) return false;
    return Boolean(btn.pressed) || (typeof btn.value === 'number' && btn.value > 0.45);
  }

  // Decode DirectInput POV Hat Switch (axes[9] on many Windows USB controllers)
  _getPovHatDir(gp) {
    const out = { left: false, right: false, up: false, down: false };
    if (!gp.axes || gp.axes.length < 10) return out;
    const hat = gp.axes[9];
    // Neutral is typically > 1.2 (e.g. 3.2857) or NaN
    if (typeof hat !== 'number' || Number.isNaN(hat) || hat < -1.05 || hat > 1.05) {
      return out;
    }
    // 8-way POV mapping: -1=N, -0.714=NE, -0.429=E, -0.143=SE, 0.143=S, 0.429=SW, 0.714=W, 1.0=NW
    if (hat <= -0.60 || hat >= 0.85) out.up = true;
    if (hat >= -0.05 && hat <= 0.55) out.down = true;
    if (hat >= -0.85 && hat <= -0.05) out.right = true;
    if (hat >= 0.30 && hat <= 1.05) out.left = true;
    return out;
  }

  _getDir(gp, forMenu = false) {
    const ax = gp.axes?.[0] ?? 0;
    const ay = gp.axes?.[1] ?? 0;
    const pov = gp.mapping !== 'standard' ? this._getPovHatDir(gp) : { left: false, right: false, up: false, down: false };

    const dzX = forMenu ? MENU_DEADZONE : DEADZONE_X;
    const dzUp = forMenu ? MENU_DEADZONE : DEADZONE_Y_UP;
    const dzDown = forMenu ? MENU_DEADZONE : DEADZONE_Y_DOWN;

    return {
      left: ax < -dzX || this._isPressed(gp, 14) || pov.left,
      right: ax > dzX || this._isPressed(gp, 15) || pov.right,
      up: ay < -dzUp || this._isPressed(gp, 12) || pov.up,
      down: ay > dzDown || this._isPressed(gp, 13) || pov.down
    };
  }

  // Returns combat inputs for controller slot (0 = 1st controller, 1 = 2nd controller)
  getCombatInput(slot) {
    const empty = {
      left: false, right: false, up: false, down: false,
      punch: false, kick: false, block: false,
      special1: false, special2: false, special3: false, fatality: false
    };
    if (this.combatSuppressTimer > 0) return empty;

    const pads = this._getActiveGamepads();
    const gp = pads[slot];
    if (!gp) return empty;

    const dir = this._getDir(gp, false);
    const isStandard = gp.mapping === 'standard';

    // Standard layout (Xbox / PlayStation / Switch Pro):
    // 0=A/Cross (Kick), 1=B/Circle (Block), 2=X/Square (Punch), 3=Y/Triangle (Spec 1)
    // 4=LB/L1 (Block), 5=RB/R1 (Spec 2), 6=LT/L2 (Spec 3), 7=RT/R2 (Fatality)
    // Fallback for generic DirectInput pads where buttons 0-3 may be rotated slightly
    const punch = this._isPressed(gp, 2);
    const kick = this._isPressed(gp, 0);
    const block = this._isPressed(gp, 1) || this._isPressed(gp, 4);
    const special1 = this._isPressed(gp, 3);
    const special2 = this._isPressed(gp, 5);
    const special3 = this._isPressed(gp, 6) || (!isStandard && (gp.axes?.[2] ?? 0) > 0.5);
    const fatality = this._isPressed(gp, 7) || (!isStandard && (gp.axes?.[5] ?? 0) > 0.5);

    return {
      left: dir.left,
      right: dir.right,
      up: dir.up,
      down: dir.down,
      punch,
      kick,
      block,
      special1,
      special2,
      special3,
      fatality
    };
  }

  // Poll edge-triggered UI & Pause events for menus and character select
  pollMenuEvents(dt) {
    if (this.combatSuppressTimer > 0) {
      this.combatSuppressTimer = Math.max(0, this.combatSuppressTimer - dt);
    }

    const pads = this._getActiveGamepads();

    // Keep badge synced even if browser connected pad before event listener
    if (
      pads.length !== this.connectedPads.length ||
      pads.some((p, i) => p.index !== this.connectedPads[i]?.index)
    ) {
      this.refreshConnected();
    }

    const events = [];
    pads.slice(0, 2).forEach((gp, slot) => {
      const curBtn = gp.buttons.map((_, i) => this._isPressed(gp, i));
      const curDir = this._getDir(gp, true);

      // Seed initial state on first poll so resting/stuck buttons don't fire phantom clicks
      if (!this.prevButtons.has(gp.index)) {
        this.prevButtons.set(gp.index, curBtn);
        this.prevAxes.set(gp.index, curDir);
        this.navCooldowns.set(gp.index, 0);
        return;
      }

      const prevBtn = this.prevButtons.get(gp.index);
      const prevDir = this.prevAxes.get(gp.index);
      const justPressed = idx => Boolean(curBtn[idx] && !prevBtn[idx]);

      let cd = Math.max(0, (this.navCooldowns.get(gp.index) || 0) - dt);
      const dirJustPressed =
        (curDir.left && !prevDir.left) ||
        (curDir.right && !prevDir.right) ||
        (curDir.up && !prevDir.up) ||
        (curDir.down && !prevDir.down);

      if (dirJustPressed || cd <= 0) {
        if (curDir.left && (!prevDir.left || cd <= 0)) {
          events.push({ slot, type: 'left' });
          cd = dirJustPressed ? 0.24 : 0.14;
        } else if (curDir.right && (!prevDir.right || cd <= 0)) {
          events.push({ slot, type: 'right' });
          cd = dirJustPressed ? 0.24 : 0.14;
        } else if (curDir.up && (!prevDir.up || cd <= 0)) {
          events.push({ slot, type: 'up' });
          cd = dirJustPressed ? 0.24 : 0.14;
        } else if (curDir.down && (!prevDir.down || cd <= 0)) {
          events.push({ slot, type: 'down' });
          cd = dirJustPressed ? 0.24 : 0.14;
        }
      }
      this.navCooldowns.set(gp.index, cd);

      if (justPressed(0)) events.push({ slot, type: 'confirm' });    // A / Cross
      if (justPressed(1)) events.push({ slot, type: 'back' });       // B / Circle
      if (justPressed(3)) events.push({ slot, type: 'random' });     // Y / Triangle
      if (justPressed(4)) events.push({ slot, type: 'prev_arena' }); // LB / L1
      if (justPressed(5)) events.push({ slot, type: 'next_arena' }); // RB / R1
      if (justPressed(9)) events.push({ slot, type: 'start' });      // Start / Options
      if (justPressed(8)) events.push({ slot, type: 'select' });     // Back / Share

      this.prevButtons.set(gp.index, curBtn);
      this.prevAxes.set(gp.index, curDir);
    });

    return events;
  }

  // Trigger controller vibration (rumble) on hits/specials/fatality
  rumble(slot, strong = 0.5, weak = 0.4, durationMs = 120) {
    const pads = this._getActiveGamepads();
    const targets = slot === 'all' ? pads.slice(0, 2) : [pads[slot]].filter(Boolean);
    for (const gp of targets) {
      try {
        if (gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
          gp.vibrationActuator.playEffect('dual-rumble', {
            startDelay: 0,
            duration: durationMs,
            weakMagnitude: weak,
            strongMagnitude: strong
          }).catch(() => {});
        }
      } catch {
        // Ignore controllers without rumble support
      }
    }
  }
}
