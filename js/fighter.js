// Fighter physics, states and attacks. DOM-free so it can be tested in node.
export const STAGE_LEFT = 40;
export const STAGE_RIGHT = 920;
const GRAVITY = 2200;

export const ATTACKS = {
  light: { startup: 0.06, active: 0.09, recovery: 0.13, dmg: 6, range: 78, yLow: 40, yHigh: 120, kb: 160, stun: 0.28 },
  heavy: { startup: 0.15, active: 0.1, recovery: 0.26, dmg: 12, range: 98, yLow: 20, yHigh: 110, kb: 320, stun: 0.42 },
  low: { startup: 0.08, active: 0.09, recovery: 0.18, dmg: 7, range: 90, yLow: 0, yHigh: 45, kb: 120, stun: 0.3 },
  air: { startup: 0.05, active: 0.16, recovery: 0.1, dmg: 8, range: 70, yLow: -30, yHigh: 80, kb: 200, stun: 0.32 },
  dive: { startup: 0.06, active: 0.9, recovery: 0.18, dmg: 11, range: 72, yLow: -40, yHigh: 70, kb: 300, stun: 0.45 },
  rush: { startup: 0.1, active: 0.28, recovery: 0.3, dmg: 10, range: 70, yLow: 10, yHigh: 110, kb: 380, stun: 0.45, dash: 720 },
  super: { startup: 0.35, active: 0.22, recovery: 0.4, dmg: 25, range: 150, yLow: 0, yHigh: 160, kb: 600, stun: 0.9 },
  sillyality: { startup: 0.6, active: 0.6, recovery: 1.2, dmg: 999, range: 400, yLow: -50, yHigh: 300, kb: 1400, stun: 3 },
};

export const PROJECTILE = { speed: 620, dmg: 9, w: 46, h: 34, cooldown: 1.1 };
export const SIGNATURES = {
  jasper: { speed: 290, dmg: 10, w: 90, h: 120, life: 4, cooldown: 7, effect: 'dizzy', name: "JASPER'S MUSIC TASTE" },
};
export const ASSIST_COOLDOWN = 9;
const RUSH_COOLDOWN = 1.4;

export class Fighter {
  constructor(cfg = {}) {
    this.cfg = cfg;
    this.id = cfg.id || 'fighter';
    this.name = cfg.name || 'Fighter';
    this.maxHp = cfg.maxHp || 100;
    this.speed = cfg.speed || 270;
    this.jumpVel = cfg.jumpVel || 820;
    this.w = cfg.w || 80;
    this.h = cfg.h || 130;
    this.dmgMul = cfg.dmgMul || 1;
    this.defMul = cfg.defMul || 1;
    this.projectileKind = cfg.projectile || 'honk';
    this.reset(200, 1);
  }

  reset(x, facing) {
    this.x = x;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.meter = this.meter || 0;
    this.state = 'idle';
    this.attack = null;
    this.stun = 0;
    this.projCd = 0;
    this.rushCd = 0;
    this.assistCd = this.assistCd || 0;
    this.sigCd = 2;
    this.dizzy = 0;
    this.t = 0; // time in current state, for animation
    this.anim = 0; // global anim clock
    this.locked = false; // scripted freeze (climax, intros)
    this.flash = 0;
  }

  get onGround() { return this.y <= 0; }
  get alive() { return this.hp > 0; }

  setState(s) { if (this.state !== s) { this.state = s; this.t = 0; } }

  hurtbox() {
    const crouch = this.state === 'crouch' || (this.attack && this.attack.type === 'low');
    const h = crouch ? this.h * 0.6 : this.h;
    return { x: this.x - this.w / 2, y: this.y, w: this.w, h };
  }

  hitbox() {
    const a = this.attack;
    if (!a || a.phase !== 'active') return null;
    const d = ATTACKS[a.type];
    const x0 = this.facing > 0 ? this.x + this.w * 0.2 : this.x - this.w * 0.2 - d.range;
    return { x: x0, y: this.y + d.yLow, w: d.range, h: d.yHigh - d.yLow };
  }

  startAttack(type) {
    this.attack = { type, t: 0, phase: 'startup', hasHit: false };
    this.setState('attack');
    if (type === 'rush') this.rushCd = RUSH_COOLDOWN;
  }

  update(b, dt, foe, world) {
    this.anim += dt;
    this.t += dt;
    this.projCd = Math.max(0, this.projCd - dt);
    this.rushCd = Math.max(0, this.rushCd - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.assistCd = Math.max(0, this.assistCd - dt);
    this.sigCd = Math.max(0, this.sigCd - dt);
    if (this.dizzy > 0) {
      this.dizzy = Math.max(0, this.dizzy - dt);
      b = { ...b, left: b.right, right: b.left };
    }

    if (this.state === 'ko' || this.state === 'victory') {
      this.applyPhysics(dt, true);
      return;
    }
    if (this.locked) { this.vx = 0; this.applyPhysics(dt, true); return; }

    // Pamela can be called at any time, even while getting hit.
    if ((b.pressed || {}).assist && this.cfg.assist && this.assistCd <= 0 && world) {
      this.assistCd = ASSIST_COOLDOWN;
      const dir = foe ? (foe.x >= this.x ? 1 : -1) : this.facing;
      world.assists.push({ kind: this.cfg.assist, owner: this, target: foe, x: this.x - dir * 70, y: 0, dir, phase: 'run', t: 0 });
      world.events.push({ type: 'assist', who: this });
    }

    if (this.state === 'hitstun' || this.state === 'blockstun') {
      this.stun -= dt;
      this.applyPhysics(dt, true);
      if (this.stun <= 0 && this.onGround) this.setState('idle');
      return;
    }

    if (this.attack) {
      this.updateAttack(dt);
      this.applyPhysics(dt, this.attack && this.attack.type !== 'rush');
      return;
    }

    // Face the opponent when free.
    if (foe) this.facing = foe.x >= this.x ? 1 : -1;
    const P = b.pressed || {};
    const forward = this.facing > 0 ? b.right : b.left;

    if (P.special) {
      if (this.meter >= 100 && b.heavy) { this.meter = 0; this.startAttack('super'); return; }
      const sig = SIGNATURES[this.cfg.signature];
      if (sig && b.down && this.sigCd <= 0 && world) {
        this.sigCd = sig.cooldown;
        world.projectiles.push({
          owner: this, kind: this.cfg.signature, effect: sig.effect, heavy: true,
          x: this.x + this.facing * (this.w * 0.7), y: this.y + this.h * 0.5,
          vx: this.facing * sig.speed, w: sig.w, h: sig.h, dmg: sig.dmg, life: sig.life, t: 0,
        });
        world.events.push({ type: 'signature', who: this, name: sig.name });
        this.startAttack('light');
        this.attack.hasHit = true;
        this.attack.cast = true;
        return;
      }
      if (forward && this.rushCd <= 0 && this.onGround) { this.startAttack('rush'); return; }
      if (this.projCd <= 0 && world) {
        this.projCd = PROJECTILE.cooldown;
        world.projectiles.push({
          owner: this, kind: this.projectileKind,
          x: this.x + this.facing * (this.w * 0.6), y: this.y + this.h * 0.55,
          vx: this.facing * PROJECTILE.speed, w: PROJECTILE.w, h: PROJECTILE.h,
          dmg: PROJECTILE.dmg, life: 2.5, t: 0,
        });
        world.events.push({ type: 'projectile', who: this });
        this.startAttack('light');
        this.attack.hasHit = true; // the throw itself does no melee damage
        this.attack.cast = true;
        return;
      }
    }
    if (!this.onGround && (P.light || P.heavy)) { this.startAttack(P.heavy ? 'dive' : 'air'); return; }
    if (P.heavy) { this.startAttack('heavy'); return; }
    if (P.light) { this.startAttack(b.down ? 'low' : 'light'); return; }

    if (!this.onGround) { this.applyPhysics(dt, false); return; }

    if (b.block) { this.vx = 0; this.setState('block'); this.applyPhysics(dt, false); return; }
    if (b.down) { this.vx = 0; this.setState('crouch'); this.applyPhysics(dt, false); return; }
    if (b.up) {
      this.vy = this.jumpVel;
      this.vx = (b.right ? 1 : b.left ? -1 : 0) * this.speed * 0.9;
      this.setState('jump');
      world && world.events.push({ type: 'jump', who: this });
      this.applyPhysics(dt, false);
      return;
    }
    const dir = (b.right ? 1 : 0) - (b.left ? 1 : 0);
    const backward = dir !== 0 && dir !== this.facing;
    this.vx = dir * this.speed * (backward ? 0.75 : 1);
    this.setState(dir ? 'walk' : 'idle');
    this.applyPhysics(dt, false);
  }

  updateAttack(dt) {
    const a = this.attack;
    const d = ATTACKS[a.type];
    a.t += dt;
    if (a.type === 'rush' && a.phase !== 'recovery') this.vx = this.facing * d.dash;
    if (a.type === 'dive') {
      if (a.phase === 'startup') { this.vy = Math.max(this.vy, 80); }
      else if (a.phase === 'active') { this.vy = -950; this.vx = this.facing * 380; }
      if (a.phase === 'active' && a.t + dt >= d.active && !this.onGround) a.t = 0; // keep diving until landing
    }
    if (a.phase === 'startup' && a.t >= d.startup) { a.phase = 'active'; a.t = 0; }
    else if (a.phase === 'active' && a.t >= d.active) { a.phase = 'recovery'; a.t = 0; if (a.type === 'rush') this.vx = 0; }
    else if (a.phase === 'recovery' && a.t >= d.recovery) {
      this.attack = null;
      this.setState(this.onGround ? 'idle' : 'jump');
    }
  }

  applyPhysics(dt, friction) {
    if (!this.onGround || this.vy > 0) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0; this.vy = 0;
        if (this.state === 'jump') this.setState('idle');
        if (this.attack && this.attack.type === 'air') { this.attack = null; this.setState('idle'); }
        if (this.attack && this.attack.type === 'dive') { this.attack.phase = 'recovery'; this.attack.t = 0; this.vx = 0; this.landed = 0.2; }
      }
    }
    if (friction && this.onGround) this.vx *= Math.pow(0.0008, dt);
    this.x += this.vx * dt;
    const half = this.w / 2;
    this.x = Math.max(STAGE_LEFT + half * 0 , Math.min(STAGE_RIGHT, this.x));
  }

  // Returns 'hit' | 'block'
  takeHit(dmg, kb, stun, fromX, unblockable = false) {
    const dir = fromX <= this.x ? 1 : -1;
    const blocking = this.state === 'block' || this.state === 'blockstun';
    const facingAttacker = (fromX - this.x) * this.facing >= 0;
    if (blocking && facingAttacker && dmg < 500 && !unblockable) {
      this.hp = Math.max(0, this.hp - dmg * 0.2);
      this.vx = dir * kb * 0.4;
      this.stun = 0.12;
      this.setState('blockstun');
      return 'block';
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.attack = null;
    this.vx = dir * kb;
    this.stun = stun;
    this.flash = 0.12;
    if (this.hp <= 0) { this.setState('ko'); this.vy = 420; this.y = Math.max(this.y, 1); }
    else this.setState('hitstun');
    return 'hit';
  }
}
