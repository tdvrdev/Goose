// Fighter physics, states and attacks. DOM-free so it can be tested in node.
export const STAGE_LEFT = 40;
export const STAGE_RIGHT = 920;
const GRAVITY = 2200;

export const ATTACKS = {
  light: { startup: 0.06, active: 0.09, recovery: 0.13, dmg: 6, range: 78, yLow: 40, yHigh: 120, kb: 160, stun: 0.28 },
  heavy: { startup: 0.15, active: 0.1, recovery: 0.26, dmg: 12, range: 98, yLow: 20, yHigh: 110, kb: 320, stun: 0.42 },
  uppercut: { startup: 0.12, active: 0.1, recovery: 0.42, dmg: 13, range: 82, yLow: 20, yHigh: 170, kb: 140, stun: 0.6, launch: 880 },
  low: { startup: 0.08, active: 0.09, recovery: 0.18, dmg: 7, range: 90, yLow: 0, yHigh: 45, kb: 120, stun: 0.3, hits: 'low' },
  air: { startup: 0.05, active: 0.16, recovery: 0.1, dmg: 8, range: 70, yLow: -30, yHigh: 80, kb: 200, stun: 0.32 },
  dive: { startup: 0.06, active: 0.9, recovery: 0.18, dmg: 11, range: 72, yLow: -40, yHigh: 70, kb: 300, stun: 0.45 },
  rush: { startup: 0.1, active: 0.28, recovery: 0.3, dmg: 10, range: 70, yLow: 10, yHigh: 110, kb: 380, stun: 0.45, dash: 720 },
  stomp: { startup: 0.32, active: 0.12, recovery: 0.35, dmg: 10, range: 150, yLow: 0, yHigh: 40, kb: 220, stun: 0.4, effect: 'stun', around: true },
  pound: { startup: 0.22, active: 3, recovery: 0.45, dmg: 14, range: 100, yLow: -40, yHigh: 120, kb: 420, stun: 0.5 },
  bellybump: { startup: 0.14, active: 0.3, recovery: 0.35, dmg: 12, range: 80, yLow: 10, yHigh: 140, kb: 560, stun: 0.5, dash: 640 },
  defib: { startup: 0.16, active: 0.3, recovery: 0.35, dmg: 13, range: 75, yLow: 20, yHigh: 120, kb: 300, stun: 0.5, dash: 760, effect: 'stun' },
  // MK-style additions: a low sweep (back + heavy), an overhead (forward + heavy) and a throw (block + light).
  // hits: 'low' must be blocked crouching (down + block), 'overhead' must be blocked standing.
  sweep: { startup: 0.13, active: 0.1, recovery: 0.36, dmg: 9, range: 108, yLow: 0, yHigh: 36, kb: 120, stun: 0.6, hits: 'low', launch: 380 },
  overhead: { startup: 0.27, active: 0.1, recovery: 0.3, dmg: 13, range: 94, yLow: 10, yHigh: 160, kb: 260, stun: 0.55, hits: 'overhead' },
  throw: { startup: 0.06, active: 0.08, recovery: 0.42, dmg: 12, range: 62, yLow: 0, yHigh: 130, kb: 0, stun: 0.8, throw: true },
  super: { startup: 0.35, active: 0.3, recovery: 0.45, dmg: 25, range: 470, yLow: 0, yHigh: 170, kb: 720, stun: 1.0 },
  sillyality: { startup: 0.6, active: 0.6, recovery: 1.2, dmg: 999, range: 400, yLow: -50, yHigh: 300, kb: 1400, stun: 3 },
};

export const PROJECTILE = { speed: 620, dmg: 9, w: 46, h: 34, cooldown: 1.1 };
// Personal special moves of the opponents. range = distance at which the AI likes to use it.
export const SPECIALS = {
  jasper: { kind: 'wave', name: "JASPER'S MUSIC TASTE", proj: 'jasper', speed: 290, dmg: 10, w: 90, h: 120, life: 4, effect: 'dizzy', cd: 8, range: [200, 900] },
  patryk: { kind: 'wave', name: 'PATRYK!', proj: 'patryk', speed: 540, dmg: 8, w: 110, h: 150, life: 2.5, effect: 'stun', cd: 9, range: [120, 700] },
  stomp: { kind: 'melee', attack: 'stomp', name: 'BELLY STOMP', cd: 5, range: [0, 150] },
  groundpound: { kind: 'groundpound', name: 'GROUND POUND', cd: 6, range: [120, 450] },
  bellybump: { kind: 'melee', attack: 'bellybump', name: 'BELLY BUMP', cd: 4, range: [90, 320] },
  popquiz: { kind: 'wave', name: 'OVERHORING!', proj: 'quiz', speed: 360, dmg: 6, w: 70, h: 70, life: 3, effect: 'stun', cd: 7, range: [150, 900] },
  marketcrash: { kind: 'skyfall', name: 'MARKET CRASH', proj: 'crash', dmg: 11, w: 50, h: 70, fall: 900, delay: 0.7, count: 3, spread: 90, stagger: 0.18, effect: null, cd: 8, range: [0, 900] },
  monologue: { kind: 'wave', name: 'DRAMATIC MONOLOGUE', proj: 'monologue', speed: 190, dmg: 5, w: 150, h: 150, life: 4, effect: 'stun', cd: 9, range: [100, 700] },
  defib: { kind: 'melee', attack: 'defib', name: 'CLEAR!', cd: 6, range: [80, 330] },
  greywave: { kind: 'wave', name: "I CAN'T DO NATHAN", proj: 'greywave', speed: 300, dmg: 9, w: 80, h: 110, life: 3.5, effect: 'slow', cd: 8, range: [150, 900] },
  voidpillar: { kind: 'skyfall', name: 'VOID PILLAR', proj: 'pillar', rise: true, dmg: 13, w: 70, h: 300, delay: 0.7, count: 3, spread: 130, stagger: 0.25, effect: 'stun', cd: 6, range: [0, 900] },
  teleport: { kind: 'teleport', name: 'NOTHING IS BEHIND YOU', cd: 5, range: [220, 900] },
};
export const ASSIST_COOLDOWN = 9;
// Pamela's moves, picked with the direction held while calling her.
export const PAMELA_MOVES = {
  pounce: { cd: 9, name: 'POUNCE' },
  drop: { cd: 10, name: 'CAT FROM ABOVE' },
  hairball: { cd: 8, name: 'HAIRBALL' },
  nap: { cd: 11, name: 'NAP TIME' },
};
export const BREAKER_COST = 50;
export const AMP_COST = 25;
const RUSH_COOLDOWN = 1.4;
// Attack presses are remembered this long, so a button pressed a moment too early
// (during recovery, a hit stun or a landing) still comes out as soon as the fighter is free.
export const INPUT_BUFFER = 0.13;
const BUFFERED = ['light', 'heavy', 'special'];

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
    this.assistMax = this.assistMax || ASSIST_COOLDOWN;
    this.crouchBlock = false;
    this.spCd = {};
    this.dizzy = 0;
    this.stunned = 0;
    this.stunImmune = 0;
    this.launched = false;
    this.slow = 0;
    this.t = 0; // time in current state, for animation
    this.anim = 0; // global anim clock
    this.locked = false; // scripted freeze (climax, intros)
    this.flash = 0;
    this.buf = {};
  }

  get onGround() { return this.y <= 0; }
  get alive() { return this.hp > 0; }

  setState(s) { if (this.state !== s) { this.state = s; this.t = 0; } }

  hurtbox() {
    const crouch = this.state === 'crouch' || ((this.state === 'block' || this.state === 'blockstun') && this.crouchBlock) || (this.attack && (this.attack.type === 'low' || this.attack.type === 'sweep'));
    const h = crouch ? this.h * 0.6 : this.h;
    return { x: this.x - this.w / 2, y: this.y, w: this.w, h };
  }

  hitbox() {
    const a = this.attack;
    if (!a || a.phase !== 'active') return null;
    const d = ATTACKS[a.type];
    if (a.type === 'pound' && this.vy > 0) return null;
    if (d.around) return { x: this.x - d.range, y: this.y + d.yLow, w: d.range * 2, h: d.yHigh - d.yLow };
    const x0 = this.facing > 0 ? this.x + this.w * 0.2 : this.x - this.w * 0.2 - d.range;
    return { x: x0, y: this.y + d.yLow, w: d.range, h: d.yHigh - d.yLow };
  }

  startAttack(type) {
    this.buf = {};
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
    for (const k in this.spCd) this.spCd[k] = Math.max(0, this.spCd[k] - dt);
    this.stunned = Math.max(0, this.stunned - dt);
    this.stunImmune = Math.max(0, this.stunImmune - dt);
    this.slow = Math.max(0, this.slow - dt);
    const raw = b.pressed || {};
    for (const k of BUFFERED) this.buf[k] = raw[k] ? INPUT_BUFFER : Math.max(0, (this.buf[k] || 0) - dt);
    if (this.dizzy > 0) {
      this.dizzy = Math.max(0, this.dizzy - dt);
      b = { ...b, left: b.right, right: b.left };
    }

    if (this.state === 'ko' || this.state === 'victory') {
      this.applyPhysics(dt, true);
      return;
    }
    if (this.locked) { this.vx = 0; this.applyPhysics(dt, true); return; }

    // Pamela can be called at any time, even while getting hit. The held direction picks her move:
    // nothing = pounce, up = drop from the sky, down = hairball, away from the foe = nap (blocks projectiles).
    if ((b.pressed || {}).assist && this.cfg.assist && world) {
      const dir = foe ? (foe.x >= this.x ? 1 : -1) : this.facing;
      const away = dir > 0 ? b.left : b.right;
      const move = b.up ? 'drop' : b.down ? 'hairball' : away ? 'nap' : 'pounce';
      if (this.assistCd <= 0) {
        this.assistCd = this.assistMax = PAMELA_MOVES[move].cd;
        const a = { kind: this.cfg.assist, move, owner: this, target: foe, x: this.x - dir * 70, y: 0, dir, phase: 'run', t: 0 };
        if (move === 'drop') { a.phase = 'warn'; a.x = foe ? foe.x : this.x + dir * 200; }
        if (move === 'hairball') a.stopAt = this.x + dir * 45;
        if (move === 'nap') a.stopAt = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x + dir * 80));
        world.assists.push(a);
        world.events.push({ type: 'assist', who: this, move });
      }
    }

    // Breaker: toward + block while being comboed spends half a meter to shove the attacker away.
    if (this.state === 'hitstun' && raw.block && foe && world && this.meter >= BREAKER_COST && this.hp > 0) {
      const toward = foe.x >= this.x ? b.right : b.left;
      if (toward) {
        this.meter -= BREAKER_COST;
        this.stun = 0; this.launched = false; this.stunImmune = Math.max(this.stunImmune, 1); this.dizzy = 0; this.stunned = 0;
        this.setState(this.onGround ? 'idle' : 'jump');
        foe.attack = null;
        foe.takeHit(0, 620, 0.45, this.x, true);
        world.events.push({ type: 'breaker', who: this, x: (this.x + foe.x) / 2, y: this.y + this.h * 0.55 });
        return;
      }
    }

    if (this.state === 'hitstun' || this.state === 'blockstun') {
      this.stun -= dt;
      this.applyPhysics(dt, true);
      if (this.stun <= 0 && this.onGround) this.setState('idle');
      return;
    }

    if (this.attack) {
      this.updateAttack(dt, world);
      this.applyPhysics(dt, !(this.attack && ATTACKS[this.attack.type].dash));
      if (this.pendingQuake && world) {
        this.pendingQuake = false;
        for (const d of [-1, 1]) {
          world.projectiles.push({ owner: this, kind: 'shock', effect: 'stun', heavy: true, ground: true, x: this.x + d * 50, y: 18, vx: d * 520, w: 60, h: 36, dmg: 9, life: 1.4, t: 0 });
        }
        world.events.push({ type: 'quake', who: this });
      }
      return;
    }

    // Face the opponent when free.
    if (foe) this.facing = foe.x >= this.x ? 1 : -1;
    const P = { ...raw, light: this.buf.light > 0, heavy: this.buf.heavy > 0, special: this.buf.special > 0 };
    const forward = this.facing > 0 ? b.right : b.left;
    if (b.useSpecial && this.useSpecial(b.useSpecial, foe, world)) return;

    if (P.special) {
      if (this.meter >= 100 && b.heavy) { this.meter = 0; this.startAttack('super'); return; }
      if (forward && this.rushCd <= 0 && this.onGround) { this.startAttack('rush'); return; }
      if (this.projCd <= 0 && world) {
        this.projCd = PROJECTILE.cooldown;
        // Amplified: hold block while throwing to spend a quarter meter on a bigger, faster, stunning one.
        const amp = !!b.block && this.meter >= AMP_COST;
        if (amp) this.meter -= AMP_COST;
        world.projectiles.push({
          owner: this, kind: this.projectileKind, amp, heavy: amp, effect: amp ? 'stun' : undefined,
          x: this.x + this.facing * (this.w * 0.6), y: this.y + this.h * 0.55,
          vx: this.facing * PROJECTILE.speed * (amp ? 1.25 : 1), w: PROJECTILE.w * (amp ? 1.5 : 1), h: PROJECTILE.h * (amp ? 1.5 : 1),
          dmg: amp ? 14 : PROJECTILE.dmg, life: 2.5, t: 0,
        });
        world.events.push({ type: 'projectile', who: this, amp });
        this.startAttack('light');
        this.attack.hasHit = true; // the throw itself does no melee damage
        this.attack.cast = true;
        return;
      }
    }
    if (!this.onGround && (P.light || P.heavy)) { this.startAttack(P.heavy ? 'dive' : 'air'); return; }
    if (P.light && b.block && this.onGround) { this.startAttack('throw'); return; }
    if (P.heavy) {
      const back = this.facing > 0 ? b.left : b.right;
      this.startAttack(b.down ? 'uppercut' : back ? 'sweep' : forward ? 'overhead' : 'heavy');
      return;
    }
    if (P.light) { this.startAttack(b.down ? 'low' : 'light'); return; }

    if (!this.onGround) { this.applyPhysics(dt, false); return; }

    if (b.block) { this.vx = 0; this.crouchBlock = !!b.down; this.setState('block'); this.applyPhysics(dt, false); return; }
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
    this.vx = dir * this.speed * (backward ? 0.75 : 1) * (this.slow > 0 ? 0.5 : 1);
    this.setState(dir ? 'walk' : 'idle');
    this.applyPhysics(dt, false);
  }

  useSpecial(id, foe, world) {
    const sp = SPECIALS[id];
    if (!sp || !world || !(this.cfg.specials || []).includes(id)) return false;
    if ((this.spCd[id] || 0) > 0 || this.attack || !this.onGround) return false;
    this.spCd[id] = sp.cd;
    if (foe) this.facing = foe.x >= this.x ? 1 : -1;
    world.events.push({ type: 'special', id, name: sp.name, who: this });
    const cast = () => { this.startAttack('light'); this.attack.hasHit = true; this.attack.cast = true; };
    switch (sp.kind) {
      case 'wave':
        world.projectiles.push({
          owner: this, kind: sp.proj, effect: sp.effect, heavy: true,
          x: this.x + this.facing * (this.w * 0.7), y: this.y + this.h * 0.5,
          vx: this.facing * sp.speed, w: sp.w, h: sp.h, dmg: sp.dmg, life: sp.life, t: 0,
        });
        cast();
        break;
      case 'melee': this.startAttack(sp.attack); break;
      case 'groundpound': this.startAttack('pound'); this.attack.targetX = foe ? foe.x : this.x; break;
      case 'skyfall': {
        const tx = foe ? foe.x : this.x;
        for (let i = 0; i < sp.count; i++) {
          const x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, tx + (i - (sp.count - 1) / 2) * sp.spread));
          const delay = sp.delay + i * sp.stagger;
          world.projectiles.push({
            owner: this, kind: sp.proj, effect: sp.effect, heavy: true, hazard: true,
            x, y: sp.rise ? sp.h / 2 : 600, vx: 0, vy: sp.rise ? 0 : -sp.fall,
            w: sp.w, h: sp.h, dmg: sp.dmg, life: delay + (sp.rise ? 0.5 : 1.2), delay, t: 0,
          });
        }
        cast();
        break;
      }
      case 'teleport': {
        if (foe) {
          const side = -(foe.facing || 1);
          this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, foe.x + side * 90));
          this.facing = foe.x >= this.x ? 1 : -1;
        }
        world.events.push({ type: 'teleport', who: this });
        this.startAttack('heavy');
        break;
      }
      default: break;
    }
    return true;
  }

  updateAttack(dt) {
    const a = this.attack;
    const d = ATTACKS[a.type];
    a.t += dt;
    if (d.dash && a.phase !== 'recovery') this.vx = this.facing * d.dash;
    if (a.type === 'pound') {
      if (a.phase === 'startup') this.vx = 0;
      if (a.phase === 'active') {
        if (!a.launched) { a.launched = true; this.vy = 1050; this.vx = Math.max(-520, Math.min(520, ((a.targetX ?? this.x) - this.x) * 1.1)); }
        else if (this.vy < 0) this.vy = Math.min(this.vy, -1100);
        if (a.t + dt >= d.active) a.t = 0;
      }
    }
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
        if (this.launched) { this.launched = false; this.vx *= 0.3; if (this.state === 'hitstun') this.stun = Math.max(this.stun, 0.35); }
        if (this.attack && this.attack.type === 'air') { this.attack = null; this.setState('idle'); }
        if (this.attack && this.attack.type === 'dive') { this.attack.phase = 'recovery'; this.attack.t = 0; this.vx = 0; this.landed = 0.2; }
        if (this.attack && this.attack.type === 'pound' && this.attack.launched && this.attack.phase === 'active') { this.attack.phase = 'recovery'; this.attack.t = 0; this.vx = 0; this.pendingQuake = true; }
      }
    }
    if (friction && this.onGround) this.vx *= Math.pow(0.0008, dt);
    this.x += this.vx * dt;
    const half = this.w / 2;
    this.x = Math.max(STAGE_LEFT + half * 0 , Math.min(STAGE_RIGHT, this.x));
  }

  // Returns 'hit' | 'block'
  // height: 'low' (block crouching), 'overhead' (block standing) or undefined (any block)
  takeHit(dmg, kb, stun, fromX, unblockable = false, height) {
    const dir = fromX <= this.x ? 1 : -1;
    const blocking = this.state === 'block' || this.state === 'blockstun';
    const facingAttacker = (fromX - this.x) * this.facing >= 0;
    const rightHeight = height === 'low' ? this.crouchBlock : height === 'overhead' ? !this.crouchBlock : true;
    if (blocking && facingAttacker && dmg < 500 && !unblockable && rightHeight) {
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
