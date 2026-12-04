import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSave, writeSave, defaultSave } from '../js/save.js';

test('save roundtrip with a storage', () => {
  const mem = {}; const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  writeSave({ ...defaultSave(), stage: 3 }, st);
  assert.equal(loadSave(st).stage, 3);
});
test('throwing storage falls back to defaults', () => {
  const st = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
  assert.deepEqual(loadSave(st), defaultSave());
  assert.equal(writeSave(defaultSave(), st), false);
});
test('no storage at all is fine', () => {
  assert.deepEqual(loadSave(null), defaultSave());
});
