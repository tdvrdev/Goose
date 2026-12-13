import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, ATTACKS, BREAKER_COST, AMP_COST, PAMELA_MOVES } from '../js/fighter.js';
import { createWorld, stepFighters } from '../js/combat.js';
import { emptyButtons } from '../js/input.js';

const btn = (o = {}) => {
  const b = { ...emptyButtons(), ...o };
  b.pressed = { ...emptyButtons(), ...(o.pressed || {}) };
  return b;
};
const STEP = 1 / 120;
function pair(dist = 80) {
  const a = new Fighter({ id: 'goose', assist: 'pamela' }), b = new Fighter({ id: 'dummy' });
  a.reset(400, 1); b.reset(400 + dist, -1);
  return [a, b, createWorld()];
}
function run(w, a, b, first, frames, bb = () => btn()) {
  const evs = [...stepFighters(w, a, b, first, bb(), STEP)];
  for (let i = 0; i < frames; i++) evs.push(...stepFighters(w, a, b, btn(), bb(), STEP));
  return evs;
}

test('back + heavy is a sweep that only a crouching block stops', () => {
  let [a, b, w] = pair();
  run(w, a, b, btn({ left: true, heavy: true, pressed: { heavy: true } }), 1);
  assert.equal(a.attack.type, 'sweep');
  run(w, a, b, btn(), 80, () => btn({ block: true }));
  assert.ok(b.hp < 100 - ATTACKS.sweep.dmg * 0.5, 'standing block does not stop a sweep');
  [a, b, w] = pair();
  run(w, a, b, btn({ left: true, heavy: true, pressed: { heavy: true } }), 80, () => btn({ block: true, down: true }));
  assert.ok(b.hp > 100 - ATTACKS.sweep.dmg * 0.5, 'low block stops it');
});

test('forward + heavy is an overhead that beats a crouching block', () => {
  let [a, b, w] = pair();
  run(w, a, b, btn({ right: true, heavy: true, pressed: { heavy: true } }), 1);
  assert.equal(a.attack.type, 'overhead');
  run(w, a, b, btn(), 90, () => btn({ block: true, down: true }));
  assert.equal(b.hp, 100 - ATTACKS.overhead.dmg);
  [a, b, w] = pair();
  run(w, a, b, btn({ right: true, heavy: true, pressed: { heavy: true } }), 90, () => btn({ block: true }));
  assert.ok(b.hp > 95, 'a standing block stops it');
});

test('block + light throws a blocking opponent to the other side', () => {
  const [a, b, w] = pair(60);
  const evs = run(w, a, b, btn({ block: true, light: true, pressed: { light: true } }), 150, () => btn({ block: true }));
  assert.ok(evs.some((e) => e.type === 'throw'));
  assert.equal(b.hp, 100 - ATTACKS.throw.dmg);
  assert.ok(b.x < a.x, 'ended up behind the thrower');
});

test('breaker spends half a meter and escapes a combo', () => {
  const [a, b, w] = pair();
  b.meter = 60;
  run(w, a, b, btn({ light: true, pressed: { light: true } }), 14);
  assert.equal(b.state, 'hitstun');
  const before = b.meter;
  const evs = stepFighters(w, a, b, btn(), btn({ left: true, block: true, pressed: { block: true } }), STEP);
  assert.ok(evs.some((e) => e.type === 'breaker'));
  assert.equal(b.meter, before - BREAKER_COST);
  assert.notEqual(b.state, 'hitstun');
  assert.equal(a.state, 'hitstun', 'the attacker gets shoved away');
});

test('block + special throws an amplified honk for a quarter meter', () => {
  const [a, b, w] = pair(400);
  a.meter = 40;
  stepFighters(w, a, b, btn({ block: true, special: true, pressed: { special: true } }), btn(), STEP);
  assert.equal(w.projectiles.length, 1);
  assert.ok(w.projectiles[0].amp);
  assert.equal(a.meter, 40 - AMP_COST);
});

test('the held direction picks Pamela\'s move', () => {
  const cases = [[{}, 'pounce'], [{ up: true }, 'drop'], [{ down: true }, 'hairball'], [{ left: true }, 'nap']];
  for (const [dir, move] of cases) {
    const [a, b, w] = pair(300);
    stepFighters(w, a, b, btn({ ...dir, assist: true, pressed: { assist: true } }), btn(), STEP);
    assert.equal(w.assists[0].move, move);
    assert.equal(a.assistCd, PAMELA_MOVES[move].cd);
  }
});

test('Pamela drops on the opponent from above', () => {
  const [a, b, w] = pair(300);
  const evs = run(w, a, b, btn({ up: true, assist: true, pressed: { assist: true } }), 150);
  assert.ok(evs.some((e) => e.type === 'hit' && e.kind === 'assist_drop'));
});

test('Pamela\'s hairball slows the opponent down', () => {
  const [a, b, w] = pair(220);
  const evs = run(w, a, b, btn({ down: true, assist: true, pressed: { assist: true } }), 200);
  assert.ok(evs.some((e) => e.type === 'hit' && e.kind === 'hairball'));
  assert.ok(evs.some((e) => e.type === 'slow'));
});

test('a napping Pamela stops enemy projectiles', () => {
  const [a, b, w] = pair(400);
  stepFighters(w, a, b, btn({ left: true, assist: true, pressed: { assist: true } }), btn(), STEP);
  run(w, a, b, btn(), 40);
  const evs = run(w, a, b, btn(), 120, () => btn({ special: true, pressed: { special: true } }));
  assert.ok(evs.some((e) => e.type === 'napblock'));
  assert.equal(a.hp, 100);
});
