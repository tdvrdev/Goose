import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, ATTACKS, INPUT_BUFFER } from '../js/fighter.js';
import { createWorld, stepFighters } from '../js/combat.js';
import { emptyButtons } from '../js/input.js';
import { poseOf, animatedPose } from '../js/art.js';

const btn = (o = {}) => {
  const b = { ...emptyButtons(), ...o };
  b.pressed = { ...emptyButtons(), ...(o.pressed || {}) };
  return b;
};
const STEP = 1 / 120;

test('an attack pressed just before recovery ends still comes out (input buffer)', () => {
  const a = new Fighter({ id: 'goose' }), b = new Fighter({ id: 'dummy' });
  a.reset(200, 1); b.reset(700, -1);
  const w = createWorld();
  stepFighters(w, a, b, btn({ heavy: true, pressed: { heavy: true } }), btn(), STEP);
  // run until the last few frames of the heavy's recovery
  while (!(a.attack && a.attack.phase === 'recovery' && a.attack.t > ATTACKS.heavy.recovery - 0.05)) stepFighters(w, a, b, btn(), btn(), STEP);
  stepFighters(w, a, b, btn({ light: true, pressed: { light: true } }), btn(), STEP);
  assert.equal(a.attack.type, 'heavy', 'still recovering when the button is pressed');
  let started = false;
  for (let i = 0; i < Math.ceil(INPUT_BUFFER / STEP); i++) {
    stepFighters(w, a, b, btn(), btn(), STEP);
    if (a.attack && a.attack.type === 'light') { started = true; break; }
  }
  assert.ok(started, 'buffered light attack started after recovery');
});

test('a buffered press expires instead of firing much later', () => {
  const a = new Fighter({ id: 'goose' }), b = new Fighter({ id: 'dummy' });
  a.reset(200, 1); b.reset(700, -1);
  const w = createWorld();
  stepFighters(w, a, b, btn({ heavy: true, pressed: { heavy: true } }), btn(), STEP);
  stepFighters(w, a, b, btn({ light: true, pressed: { light: true } }), btn(), STEP); // way too early
  for (let i = 0; i < 120; i++) stepFighters(w, a, b, btn(), btn(), STEP);
  assert.equal(a.attack, null);
});

test('attacks wind up first, then strike', () => {
  const f = new Fighter({ id: 'goose' });
  f.attack = { type: 'heavy', phase: 'startup', t: ATTACKS.heavy.startup * 0.9 };
  assert.ok(poseOf(f).heavy < 0, 'anticipation pulls back');
  f.attack = { type: 'heavy', phase: 'active', t: 0 };
  assert.ok(poseOf(f).heavy >= 1, 'strike reaches out');
  f.attack = { type: 'heavy', phase: 'recovery', t: ATTACKS.heavy.recovery };
  assert.ok(Math.abs(poseOf(f).heavy) < 0.01, 'recovers to neutral');
});

test('pose blending looks the same at 30 and 120 fps', () => {
  const make = () => { const f = new Fighter({ id: 'barry' }); f.reset(300, 1); animatedPose(f); return f; };
  const slow = make(), fast = make();
  for (const f of [slow, fast]) { f.state = 'block'; }
  const advance = (f, dt, total) => { for (let t = 0; t < total - 1e-9; t += dt) { f.anim += dt; animatedPose(f); } };
  advance(slow, 1 / 30, 0.2);
  advance(fast, 1 / 120, 0.2);
  const a = animatedPose(slow).block, b = animatedPose(fast).block;
  assert.ok(a > 0.8 && b > 0.8, 'blends most of the way in 0.2 s');
  assert.ok(Math.abs(a - b) < 0.02, `same result at different framerates (${a} vs ${b})`);
});
