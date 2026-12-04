import test from 'node:test';
import assert from 'node:assert/strict';
import { mapGamepad, createInput, emptyButtons } from '../js/input.js';

const pad = (pressed = [], axes = [0, 0], mapping = 'standard') => ({
  mapping, axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: pressed.includes(i) })),
});

test('mapGamepad maps standard face buttons', () => {
  const b = mapGamepad(pad([2, 3, 1, 0, 5, 9]));
  assert.equal(b.light, true);
  assert.equal(b.heavy, true);
  assert.equal(b.special, true);
  assert.equal(b.up, true);
  assert.equal(b.block, true);
  assert.equal(b.start, true);
  assert.equal(b.assist, false);
  assert.equal(mapGamepad(pad([7])).assist, true);
  assert.equal(mapGamepad(pad([7])).block, false);
});

test('mapGamepad uses dpad and stick with deadzone', () => {
  assert.equal(mapGamepad(pad([14])).left, true);
  assert.equal(mapGamepad(pad([15])).right, true);
  assert.equal(mapGamepad(pad([], [0.7, 0])).right, true);
  assert.equal(mapGamepad(pad([], [0.3, 0])).right, false);
  assert.equal(mapGamepad(pad([], [0, 0.8])).down, true);
});

test('mapGamepad works for non-standard mapping (Joy-Con fallback)', () => {
  const b = mapGamepad(pad([2], [-0.9, 0], ''));
  assert.equal(b.light, true);
  assert.equal(b.left, true);
});

test('createInput merges sources and tracks pressed edges', () => {
  let pads = [pad([2])];
  const input = createInput({ getGamepads: () => pads, listen: false });
  input.setTouch('right', true);
  let s = input.poll();
  assert.equal(s.light, true);
  assert.equal(s.right, true);
  assert.equal(s.pressed.light, true);
  s = input.poll();
  assert.equal(s.light, true);
  assert.equal(s.pressed.light, false);
  pads = [null];
  s = input.poll();
  assert.equal(s.light, false);
  assert.deepEqual(Object.keys(emptyButtons()).sort(), ['assist','block','down','heavy','left','light','right','special','start','up']);
});

test('any() reports whether any button was pressed this frame', () => {
  const input = createInput({ getGamepads: () => [], listen: false });
  input.setKey('KeyJ', true);
  assert.equal(input.poll().any, true);
  assert.equal(input.poll().any, false);
});

test('a tap that goes down and up between polls still counts once', () => {
  const input = createInput({ getGamepads: () => [], listen: false });
  input.setTouch('light', true); input.setTouch('light', false);
  assert.equal(input.poll().pressed.light, true);
  assert.equal(input.poll().light, false);
  input.setKey('KeyJ', true); input.setKey('KeyJ', false);
  assert.equal(input.poll().pressed.light, true);
});
