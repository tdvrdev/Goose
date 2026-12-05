// Hit detection, projectiles and the round/match flow.
import { ATTACKS } from './fighter.js';

export function createWorld() {
  return { projectiles: [], assists: [], events: [] };
}

export function overlap(a, b) {
  return a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function addMeter(f, v) { f.meter = Math.min(100, f.meter + v); }

function applyDamage(world, attacker, defender, baseDmg, kb, stun, fromX, kind, unblockable = false) {
  const dmg = baseDmg * attacker.dmgMul / defender.defMul;
  const res = defender.takeHit(dmg, kb, stun, fromX, unblockable);
  if (res === 'hit') { addMeter(attacker, baseDmg * 1.5); addMeter(defender, baseDmg * 0.8); }
  else addMeter(attacker, baseDmg * 0.5);
  world.events.push({ type: res, kind, attacker, defender, dmg, x: defender.x, y: defender.y + defender.h * 0.6 });
  return res;
}

export function applyEffect(world, f, effect) {
  if (!effect || !f.alive) return;
  if (effect === 'dizzy') f.dizzy = 2.2;
  if (effect === 'stun') {
    if (f.stunImmune > 0) return; // no stun-locking: a short grace period after every stun
    f.stun = Math.max(f.stun, 1.1); f.stunned = 1.1; f.stunImmune = 3.5; f.attack = null; if (f.state !== 'ko') f.setState('hitstun');
  }
  if (effect === 'slow') f.slow = 2.5;
  world.events.push({ type: effect, who: f });
}

export const ASSIST_DMG = 8;
export function updateAssists(world, dt) {
  for (const a of world.assists) {
    a.t += dt;
    if (a.phase === 'run') {
      a.x += a.dir * 760 * dt;
      const tg = a.target;
      if (tg && tg.alive && Math.abs(tg.x - a.x) < 70) {
        a.phase = 'pounce'; a.t = 0;
        applyDamage(world, a.owner, tg, ASSIST_DMG, 260, 0.5, a.x - a.dir * 20, 'assist', true);
      } else if (a.x < -100 || a.x > 1060) a.done = true;
    } else if (a.phase === 'pounce') {
      a.y = Math.sin(Math.min(1, a.t / 0.4) * Math.PI) * 90;
      if (a.t > 0.4) { a.phase = 'leave'; a.t = 0; a.y = 0; a.dir = -a.dir; }
    } else if (a.phase === 'leave') {
      a.x += a.dir * 820 * dt;
      if (a.x < -100 || a.x > 1060) a.done = true;
    }
  }
  world.assists = world.assists.filter((a) => !a.done);
}

export function resolveMelee(world, a, b) {
  const atk = a.attack;
  if (!atk || atk.hasHit || atk.phase !== 'active' || !b.alive) return;
  if (overlap(a.hitbox(), b.hurtbox())) {
    atk.hasHit = true;
    const d = ATTACKS[atk.type];
    const res = applyDamage(world, a, b, d.dmg, d.kb, d.stun, a.x, atk.type);
    if (res === 'hit') applyEffect(world, b, d.effect);
    if (res === 'hit' && d.launch && !b.launched && b.alive !== false) {
      b.launched = true; b.vy = d.launch; b.y = Math.max(b.y, 1);
      world.events.push({ type: 'launch', who: b, x: b.x, y: b.y + b.h * 0.6 });
    }
    if (atk.type === 'stomp') world.events.push({ type: 'quake', who: a });
  }
}

export function updateProjectiles(world, fighters, dt) {
  for (const p of world.projectiles) {
    p.t += dt;
    p.life -= dt;
    if (p.delay > 0) { p.delay -= dt; continue; }
    p.x += p.vx * dt;
    p.y += (p.vy || 0) * dt;
    if (p.x < -60 || p.x > 1020 || p.y < -80) p.life = 0;
    if (p.life <= 0) continue;
    for (const f of fighters) {
      if (f === p.owner || !f.alive) continue;
      const box = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };
      if (overlap(box, f.hurtbox())) {
        p.life = 0;
        const res = applyDamage(world, p.owner, f, p.dmg, 220, 0.35, p.x - (Math.sign(p.vx) || (f.x > p.x ? -1 : 1)) * 10, p.effect || p.hazard ? p.kind : 'projectile');
        if (res === 'hit') applyEffect(world, f, p.effect);
        break;
      }
    }
  }
  // Projectiles cancel each other.
  for (let i = 0; i < world.projectiles.length; i++) {
    for (let j = i + 1; j < world.projectiles.length; j++) {
      const p = world.projectiles[i], q = world.projectiles[j];
      if (p.hazard || q.hazard || p.ground || q.ground) continue;
      if (p.life > 0 && q.life > 0 && p.owner !== q.owner && Math.abs(p.x - q.x) < 40 && Math.abs(p.y - q.y) < 50) {
        if (!p.heavy) p.life = 0;
        if (!q.heavy) q.life = 0;
        world.events.push({ type: 'clash', x: (p.x + q.x) / 2, y: p.y });
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0);
}

function separate(a, b) {
  if (!a.onGround || !b.onGround) return;
  const min = (a.w + b.w) * 0.42;
  const d = b.x - a.x;
  if (Math.abs(d) < min) {
    const push = (min - Math.abs(d)) / 2;
    const s = d >= 0 ? 1 : -1;
    a.x -= s * push; b.x += s * push;
  }
}

// Advances both fighters one tick and returns the events that happened.
export function stepFighters(world, a, b, ba, bb, dt) {
  world.events = [];
  a.update(ba, dt, b, world);
  b.update(bb, dt, a, world);
  separate(a, b);
  resolveMelee(world, a, b);
  resolveMelee(world, b, a);
  updateProjectiles(world, [a, b], dt);
  updateAssists(world, dt);
  return world.events;
}

export function createMatch({ p1, p2, roundsToWin = 2, roundTime = 60, introTime = 1.6, koTime = 2.4, startX = [300, 660] }) {
  const world = createWorld();
  const m = {
    p1, p2, world, roundsToWin, roundTime,
    round: 1, wins: [0, 0], timer: roundTime,
    phase: 'intro', phaseT: 0, winner: null, roundWinner: null,
    paused: false, perfect: false,
    events: [],
  };

  function startRound() {
    const m1 = p1.meter, m2 = p2.meter;
    p1.reset(startX[0], 1); p2.reset(startX[1], -1);
    p1.meter = m1; p2.meter = m2;
    world.projectiles = [];
    m.timer = roundTime;
    m.phase = 'intro';
    m.phaseT = 0;
    m.roundWinner = null;
  }

  function endRound(w) {
    m.roundWinner = w;
    if (w === 'p1') m.wins[0]++;
    else if (w === 'p2') m.wins[1]++;
    m.perfect = (w === 'p1' && p1.hp === p1.maxHp) || (w === 'p2' && p2.hp === p2.maxHp);
    m.phase = 'ko';
    m.phaseT = 0;
    if (w === 'p1' && p2.state !== 'ko') p2.setState('ko');
    if (w === 'p2' && p1.state !== 'ko') p1.setState('ko');
    m.events.push({ type: 'round_end', winner: w });
  }

  m.startRound = startRound;
  m.endRound = endRound;

  m.update = (dt, b1, b2) => {
    m.events = [];
    if (m.paused) return m.events;
    m.phaseT += dt;
    if (m.phase === 'intro') {
      p1.locked = true; p2.locked = true;
      stepFighters(world, p1, p2, b1, b2, dt);
      if (m.phaseT >= introTime) {
        m.phase = 'fight'; m.phaseT = 0;
        p1.locked = false; p2.locked = false;
        m.events.push({ type: 'fight' });
      }
      return m.events;
    }
    if (m.phase === 'fight') {
      m.events.push(...stepFighters(world, p1, p2, b1, b2, dt));
      m.timer -= dt;
      if (!p2.alive) { if (!(m.interceptKO && m.interceptKO('p1'))) endRound('p1'); }
      else if (!p1.alive) endRound('p2');
      else if (m.timer <= 0) {
        m.timer = 0;
        const r1 = p1.hp / p1.maxHp, r2 = p2.hp / p2.maxHp;
        endRound(r1 >= r2 ? 'p1' : 'p2');
      }
      return m.events;
    }
    if (m.phase === 'ko') {
      const winnerF = m.roundWinner === 'p1' ? p1 : p2;
      if (m.phaseT > 0.8 && winnerF.state !== 'ko') { winnerF.attack = null; winnerF.setState('victory'); }
      m.events.push(...stepFighters(world, p1, p2, idleButtons(), idleButtons(), dt));
      if (m.phaseT >= koTime) {
        if (m.wins[0] >= roundsToWin) { m.phase = 'over'; m.winner = 'p1'; }
        else if (m.wins[1] >= roundsToWin) { m.phase = 'over'; m.winner = 'p2'; }
        else { m.round++; startRound(); }
      }
      return m.events;
    }
    return m.events;
  };

  startRound();
  return m;
}

function idleButtons() {
  return { left: false, right: false, up: false, down: false, light: false, heavy: false, special: false, block: false, start: false, pressed: {} };
}
