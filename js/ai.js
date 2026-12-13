// Simple, readable fighting AI. Picks an intent every `reaction` seconds.
import { emptyButtons } from './input.js';
import { SPECIALS, ATTACKS, BREAKER_COST } from './fighter.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createAI(profile, difficulty = 'normal', rng = Math.random) {
  const silly = difficulty === 'silly';
  const p = {
    aggression: profile.aggression * (silly ? 0.55 : 1),
    blockChance: profile.blockChance * (silly ? 0.3 : 1),
    reaction: profile.reaction * (silly ? 1.8 : 1),
    range: profile.range || 85,
    projectileRate: (profile.projectileRate || 0) * (silly ? 0.6 : 1),
    rushRate: (profile.rushRate || 0) * (silly ? 0.6 : 1),
    jumpRate: profile.jumpRate || 0,
    specials: (profile.specials || []).map((s) => ({ id: s.id, rate: s.rate * (silly ? 0.55 : 1) })),
  };
  let timer = 0;
  let intent = 'approach';
  let hold = 0;
  let blockDecidedFor = null;
  let specialId = null;
  let breakerFor = null;

  function decide(self, foe, dt, world) {
    const b = emptyButtons();
    const pressed = emptyButtons();
    b.pressed = pressed;
    if (!self || !foe || self.locked) return b;

    const dist = Math.abs(foe.x - self.x);
    const toward = foe.x >= self.x ? 'right' : 'left';
    const away = toward === 'right' ? 'left' : 'right';

    // React to threats: an attack close by, or a projectile coming in.
    const threat = (foe.attack && foe.attack.phase !== 'recovery' && dist < 190)
      || (world && world.projectiles.some((pr) => pr.owner !== self && Math.abs(pr.x - self.x) < 220 && Math.sign(self.x - pr.x) === Math.sign(pr.vx)));
    if (threat) {
      const key = foe.attack || 'proj';
      if (blockDecidedFor !== key) {
        blockDecidedFor = key;
        if (rng() < p.blockChance) { intent = 'block'; hold = 0.35; }
        else if (p.jumpRate && rng() < p.jumpRate) { intent = 'jump'; hold = 0.1; }
      }
    } else blockDecidedFor = null;

    // Breaker: sometimes bursts out of a combo when it has the meter for it.
    if (self.state === 'hitstun' && self.meter >= BREAKER_COST && breakerFor !== self.hp) {
      breakerFor = self.hp;
      if (rng() < (silly ? 0.06 : 0.22)) { pressed.block = b.block = true; b[toward] = true; return b; }
    }

    timer -= dt;
    hold -= dt;
    if (timer <= 0 && hold <= 0) {
      timer = p.reaction * (0.6 + rng() * 0.8);
      const r = rng();
      const ready = p.specials.filter((s) => {
        const sp = SPECIALS[s.id];
        return sp && !((self.spCd || {})[s.id] > 0) && dist >= sp.range[0] && dist <= sp.range[1];
      });
      const pick = ready.find((s) => rng() < s.rate);
      if (!foe.onGround && dist < 110 && self.onGround && rng() < p.aggression * 0.7) intent = 'uppercut'; // anti-air
      else if (self.meter >= 100 && dist < 420 && r < 0.6) intent = 'super';
      else if (pick && self.onGround) { intent = 'special'; specialId = pick.id; }
      else if (dist > p.range + 30) {
        if (rng() < p.projectileRate) intent = 'projectile';
        else if (dist < 330 && rng() < p.rushRate) intent = 'rush';
        else if (rng() < p.jumpRate * 0.3) intent = 'jumpin';
        else intent = r < 0.85 ? 'approach' : 'wait';
      } else if (r < p.aggression) intent = 'attack';
      else if (r < p.aggression + (1 - p.aggression) * 0.5) intent = 'retreat';
      else intent = 'wait';
    }

    switch (intent) {
      case 'block': {
        b.block = true;
        // block low against lows, high against everything else
        const fa = foe.attack && ATTACKS[foe.attack.type];
        if (fa && fa.hits === 'low') b.down = true;
        if (hold <= 0) intent = 'wait';
        break;
      }
      case 'jump': b.up = true; intent = 'wait'; break;
      case 'approach': b[toward] = true; break;
      case 'retreat': b[away] = true; break;
      case 'jumpin': b.up = true; b[toward] = true; intent = 'airattack'; break;
      case 'airattack': {
        const dx = Math.abs(foe.x - self.x);
        if (!self.onGround && dx < 90) { pressed.light = b.light = true; intent = 'wait'; }
        else if (!self.onGround && dx < 200 && self.vy < 200) { pressed.heavy = b.heavy = true; intent = 'wait'; }
        break;
      }
      case 'projectile': pressed.special = b.special = true; intent = 'wait'; break;
      case 'special': b.useSpecial = specialId; intent = 'wait'; break;
      case 'rush': b[toward] = true; pressed.special = b.special = true; intent = 'wait'; break;
      case 'uppercut': b.down = true; pressed.heavy = b.heavy = true; intent = 'wait'; break;
      case 'super': b.heavy = true; pressed.special = b.special = true; intent = 'wait'; break;
      case 'attack': {
        if (dist > p.range) { b[toward] = true; break; }
        const r = rng();
        if (foe.state === 'block' && dist < 80 && r < 0.45) { b.block = true; pressed.light = b.light = true; } // throw a turtle
        else if (r < 0.42) pressed.light = b.light = true;
        else if (r < 0.6) pressed.heavy = b.heavy = true;
        else if (r < 0.68) { b.down = true; pressed.heavy = b.heavy = true; }
        else if (r < 0.78) { b.down = true; pressed.light = b.light = true; }
        else if (r < 0.87) { b[away] = true; pressed.heavy = b.heavy = true; } // sweep
        else if (r < 0.95) { b[toward] = true; pressed.heavy = b.heavy = true; } // overhead
        else { b.block = true; pressed.light = b.light = true; } // throw
        intent = rng() < p.aggression * 0.6 ? 'attack' : 'wait';
        timer = Math.max(timer, 0.18);
        break;
      }
      default: break;
    }
    return b;
  }

  return { decide };
}
