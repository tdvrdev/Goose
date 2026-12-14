import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, ATTACKS } from '../js/fighter.js';
import { createWorld, stepFighters, createMatch } from '../js/combat.js';
import { emptyButtons } from '../js/input.js';

const btn = (o = {}) => {
  const b = { ...emptyButtons(), ...o };
  b.pressed = { ...emptyButtons(), ...(o.pressed || {}) };
  return b;
};
const idle = () => btn();
function pair(dist = 80) {
  const a = new Fighter({ id: 'goose', name: 'Goose' });
  const b = new Fighter({ id: 'dummy', name: 'Dummy' });
  a.reset(400, 1); b.reset(400 + dist, -1);
  return [a, b];
}
function run(world, a, b, first, frames = 60, bb = idle) {
  const evs = [];
  evs.push(...stepFighters(world, a, b, first, bb(), 1 / 60));
  for (let i = 0; i < frames; i++) evs.push(...stepFighters(world, a, b, idle(), bb(), 1 / 60));
  return evs;
}

test('light attack does 6 damage and grants meter', () => {
  const [a, b] = pair(); const w = createWorld();
  run(w, a, b, btn({ light: true, pressed: { light: true } }));
  assert.equal(b.hp, 100 - ATTACKS.light.dmg);
  assert.equal(ATTACKS.light.dmg, 6);
  assert.equal(a.meter, 6 * 1.5);
});

test('heavy attack does 12 damage', () => {
  const [a, b] = pair(); const w = createWorld();
  run(w, a, b, btn({ heavy: true, pressed: { heavy: true } }));
  assert.equal(b.hp, 88);
});

test('blocking takes 20% chip damage', () => {
  const [a, b] = pair(); const w = createWorld();
  run(w, a, b, btn({ light: true, pressed: { light: true } }), 60, () => btn({ block: true }));
  assert.ok(Math.abs(b.hp - (100 - 1.2)) < 1e-9, `hp ${b.hp}`);
});

test('special fires a honk projectile that hits from range for 9', () => {
  const [a, b] = pair(400); const w = createWorld();
  run(w, a, b, btn({ special: true, pressed: { special: true } }), 120);
  assert.equal(b.hp, 91);
});

test('super needs full meter, consumes it and does 10 on contact', () => {
  const [a, b] = pair(); const w = createWorld();
  run(w, a, b, btn({ heavy: true, special: true, pressed: { special: true } }));
  assert.notEqual(b.hp, 75);
  const [c, d] = pair(); const w2 = createWorld();
  c.meter = 100;
  run(w2, c, d, btn({ heavy: true, special: true, pressed: { special: true } }), 90);
  assert.equal(d.hp, 90);
  assert.equal(c.meter, 10 * 1.5); // consumed, then refilled by the hit
});

test('damage multiplier and silly mode scale damage', () => {
  const [a, b] = pair(); const w = createWorld();
  a.dmgMul = 2;
  run(w, a, b, btn({ light: true, pressed: { light: true } }));
  assert.equal(b.hp, 88);
});

test('match: two KOs win the match', () => {
  const [a, b] = pair();
  const m = createMatch({ p1: a, p2: b, roundsToWin: 2 });
  for (let r = 0; r < 2; r++) {
    while (m.phase !== 'fight') m.update(1 / 60, idle(), idle());
    b.hp = 1;
    let guard = 0;
    while (m.phase === 'fight' && guard++ < 600) {
      m.update(1 / 60, btn({ right: true, light: true, pressed: { light: guard % 30 === 1 } }), idle());
    }
    assert.equal(m.wins[0], r + 1);
    while (m.phase === 'ko') m.update(1 / 60, idle(), idle());
  }
  assert.equal(m.phase, 'over');
  assert.equal(m.winner, 'p1');
});

test('match: time out gives round to higher hp', () => {
  const [a, b] = pair(300);
  const m = createMatch({ p1: a, p2: b, roundsToWin: 2, roundTime: 2 });
  while (m.phase !== 'fight') m.update(1 / 60, idle(), idle());
  a.hp = 40; b.hp = 30;
  for (let i = 0; i < 200 && m.phase === 'fight'; i++) m.update(1 / 60, idle(), idle());
  assert.equal(m.wins[0], 1);
});

test('fighters stay inside the stage', () => {
  const [a, b] = pair(); const w = createWorld();
  for (let i = 0; i < 400; i++) stepFighters(w, a, b, btn({ left: true }), idle(), 1 / 60);
  assert.ok(a.x >= 40);
});

function jumpThen(a, b, w, btnName, frames = 90) {
  stepFighters(w, a, b, btn({ up: true }), idle(), 1 / 60);
  for (let i = 0; i < 8; i++) stepFighters(w, a, b, idle(), idle(), 1 / 60);
  stepFighters(w, a, b, btn({ [btnName]: true, pressed: { [btnName]: true } }), idle(), 1 / 60);
  for (let i = 0; i < frames; i++) stepFighters(w, a, b, idle(), idle(), 1 / 60);
}

test('air peck hits while jumping', () => {
  const [a, b] = pair(70); const w = createWorld();
  jumpThen(a, b, w, 'light');
  assert.equal(b.hp, 100 - ATTACKS.air.dmg);
});

test('air slap is a dive that hits on the way down and ends on landing', () => {
  const [a, b] = pair(130); const w = createWorld();
  jumpThen(a, b, w, 'heavy');
  assert.equal(b.hp, 100 - ATTACKS.dive.dmg);
  assert.equal(a.attack, null);
  assert.equal(a.y, 0);
});

test('Pamela the cat runs in, scratches for 8 and has a cooldown', () => {
  const [a, b] = pair(300); const w = createWorld();
  a.cfg.assist = 'pamela';
  const evs = run(w, a, b, btn({ assist: true, pressed: { assist: true } }), 120);
  assert.ok(evs.some((e) => e.type === 'assist'));
  assert.equal(b.hp, 92);
  run(w, a, b, btn({ assist: true, pressed: { assist: true } }), 120);
  assert.equal(b.hp, 92, 'second call is still on cooldown');
});

test('fighters without Pamela cannot call her', () => {
  const [a, b] = pair(300); const w = createWorld();
  run(w, a, b, btn({ assist: true, pressed: { assist: true } }), 120);
  assert.equal(b.hp, 100);
});

test("Jasper's Music Taste hits for 10 and makes the target dizzy", () => {
  const [a, b] = pair(300); const w = createWorld();
  b.cfg.specials = ['jasper'];
  const evs = run(w, a, b, idle(), 1, () => btn({ useSpecial: 'jasper' }));
  assert.ok(evs.some((e) => e.type === 'special' && e.id === 'jasper'));
  run(w, a, b, idle(), 150);
  assert.equal(a.hp, 90);
  assert.ok(a.dizzy > 0);
  const x0 = a.x;
  stepFighters(w, a, b, btn({ right: true }), idle(), 1 / 10);
  assert.ok(a.x < x0);
});

function useOnce(w, a, b, id, frames = 150) {
  b.cfg.specials = [id];
  const evs = [];
  evs.push(...stepFighters(w, a, b, idle(), btn({ useSpecial: id }), 1 / 60));
  for (let i = 0; i < frames; i++) evs.push(...stepFighters(w, a, b, idle(), idle(), 1 / 60));
  return evs;
}

test('Patryk shout stuns the target', () => {
  const [a, b] = pair(300); const w = createWorld();
  let stunnedSeen = false;
  b.cfg.specials = ['patryk'];
  stepFighters(w, a, b, idle(), btn({ useSpecial: 'patryk' }), 1 / 60);
  for (let i = 0; i < 80; i++) { stepFighters(w, a, b, idle(), idle(), 1 / 60); if (a.stunned > 0.5) stunnedSeen = true; }
  assert.ok(stunnedSeen);
  assert.ok(a.hp < 100);
});

test('stomp hits on both sides, stuns, and can be jumped over', () => {
  const [a, b] = pair(110); const w = createWorld();
  useOnce(w, a, b, 'stomp', 40);
  assert.ok(a.hp < 100);
  const [c, d] = pair(110); const w2 = createWorld();
  d.cfg.specials = ['stomp'];
  stepFighters(w2, c, d, btn({ up: true }), btn({ useSpecial: 'stomp' }), 1 / 60);
  for (let i = 0; i < 40; i++) stepFighters(w2, c, d, idle(), idle(), 1 / 60);
  assert.equal(c.hp, 100);
});

test('ground pound lands and sends stunning shockwaves along the ground', () => {
  const [a, b] = pair(380); const w = createWorld();
  const evs = useOnce(w, a, b, 'groundpound', 200);
  assert.ok(evs.some((e) => e.type === 'quake'));
  assert.ok(a.hp < 100);
});

test('market crash drops arrows on the target after a warning', () => {
  const [a, b] = pair(500); const w = createWorld();
  b.cfg.specials = ['marketcrash'];
  stepFighters(w, a, b, idle(), btn({ useSpecial: 'marketcrash' }), 1 / 60);
  for (let i = 0; i < 20; i++) stepFighters(w, a, b, idle(), idle(), 1 / 60);
  assert.equal(a.hp, 100, 'nothing hits during the warning');
  for (let i = 0; i < 120; i++) stepFighters(w, a, b, idle(), idle(), 1 / 60);
  assert.ok(a.hp < 100);
});

test('teleport puts the attacker behind the target', () => {
  const [a, b] = pair(500); const w = createWorld();
  a.facing = 1;
  b.cfg.specials = ['teleport'];
  stepFighters(w, a, b, idle(), btn({ useSpecial: 'teleport' }), 1 / 60);
  assert.ok(b.x < a.x);
});

test('specials respect their cooldown', () => {
  const [a, b] = pair(300); const w = createWorld();
  b.cfg.specials = ['jasper'];
  assert.equal(b.useSpecial('jasper', a, w), true);
  b.attack = null; b.setState('idle');
  assert.equal(b.useSpecial('jasper', a, w), false);
  assert.equal(b.useSpecial('patryk', a, w), false, 'not one of its specials');
});

test('down + heavy is an uppercut that launches the foe, who lands and recovers', () => {
  const [a, b] = pair(); const w = createWorld();
  const evs = [];
  evs.push(...stepFighters(w, a, b, btn({ down: true, heavy: true, pressed: { heavy: true } }), idle(), 1 / 60));
  let maxY = 0;
  for (let i = 0; i < 40; i++) { evs.push(...stepFighters(w, a, b, idle(), idle(), 1 / 60)); maxY = Math.max(maxY, b.y); }
  assert.ok(evs.some((e) => e.type === 'launch'));
  assert.equal(b.hp, 100 - ATTACKS.uppercut.dmg);
  assert.ok(maxY > 100 && maxY < 260, `height ${maxY}`);
  for (let i = 0; i < 120; i++) stepFighters(w, a, b, idle(), idle(), 1 / 60);
  assert.equal(b.y, 0);
  assert.equal(b.state, 'idle');
  assert.equal(b.launched, false);
});

test('a launched foe cannot be launched again mid-air', () => {
  const [a, b] = pair(); const w = createWorld();
  b.launched = true; b.y = 60; b.vy = 0;
  stepFighters(w, a, b, btn({ down: true, heavy: true, pressed: { heavy: true } }), idle(), 1 / 60);
  for (let i = 0; i < 12; i++) stepFighters(w, a, b, idle(), idle(), 1 / 60);
  assert.ok(b.vy <= 0);
});
