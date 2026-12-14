import test from 'node:test';
import assert from 'node:assert/strict';
import { SUPER_SEQS, superDamage, createSuperSeq, stepSuperSeq, SILLYALITIES, matchSillyality, finishLetters, SILLY_EVENTS, spawnGore, stepGore } from '../js/finishers.js';
import { OPPONENTS } from '../js/opponents.js';
import { ATTACKS } from '../js/fighter.js';

const fighter = (id, x) => ({ id, x, y: 0, h: 150, w: 80, facing: 1 });

test('every fighter has its own super cinematic with several different effects', () => {
  for (const id of ['goose', ...OPPONENTS.map((o) => o.id)]) {
    const s = SUPER_SEQS[id];
    assert.ok(s, `no super for ${id}`);
    const kinds = new Set(s.beats.filter((b) => b.fx).map((b) => b.fx.kind + (b.fx.icon || '')));
    assert.ok(kinds.size >= 3, `${id} needs 3+ different effects`);
    assert.equal(s.beats.filter((b) => b.final).length, 1, `${id} needs exactly one final blow`);
    const total = ATTACKS.super.dmg + superDamage(id);
    assert.ok(total >= 24 && total <= 30, `${id} super does ${total}`);
    for (let i = 1; i < s.beats.length; i++) assert.ok(s.beats[i].at >= s.beats[i - 1].at, `${id} beats out of order`);
    assert.ok(s.beats[s.beats.length - 1].at < s.dur);
  }
});

test('the super timeline fires every beat exactly once, independent of the step size', () => {
  for (const dt of [1 / 120, 1 / 30, 0.25]) {
    const seq = createSuperSeq(fighter('barry', 600), fighter('goose', 400));
    let fired = 0;
    while (!seq.done) fired += stepSuperSeq(seq, dt).length;
    assert.equal(fired, SUPER_SEQS.barry.beats.length);
    assert.equal(seq.dir, -1);
  }
});

test('sillyality inputs are read relative to where the goose faces', () => {
  assert.deepEqual(finishLetters({ right: true }, 1), ['F']);
  assert.deepEqual(finishLetters({ right: true }, -1), ['B']);
  assert.equal(matchSillyality(['D', 'F', 'S']).id, 'gift');
  assert.equal(matchSillyality(['L', 'F', 'F', 'S']).id, 'pop');
  assert.equal(matchSillyality(['D', 'D', 'H']).id, 'stomp');
  assert.equal(matchSillyality(['B', 'D', 'A']).id, 'snack');
  assert.equal(matchSillyality(['D', 'S']), null);
  assert.equal(new Set(SILLYALITIES.map((s) => s.seq)).size, SILLYALITIES.length);
});

test('every non-gift sillyality has a gore moment and ends before its duration', () => {
  for (const s of SILLYALITIES.filter((x) => x.id !== 'gift')) {
    const evs = SILLY_EVENTS[s.id];
    assert.ok(evs.some((e) => e.pop), s.id);
    const done = evs.find((e) => e.done);
    assert.ok(done && done.at < s.dur, s.id);
  }
  const fin = {};
  spawnGore(fin, { id: 'barry', x: 500, h: 168 }, 'pop');
  for (let i = 0; i < 400; i++) stepGore(fin, 1 / 120);
  assert.ok(fin.drops.every((d) => d.landed));
  assert.ok(fin.splats.length > 4);
});
