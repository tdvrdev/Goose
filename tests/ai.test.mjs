import test from 'node:test';
import assert from 'node:assert/strict';
import { createAI, mulberry32 } from '../js/ai.js';
import { Fighter } from '../js/fighter.js';
import { OPPONENTS } from '../js/opponents.js';

const profile = { aggression: 1, blockChance: 0.6, reaction: 0.1, range: 80, projectileRate: 0, rushRate: 0, jumpRate: 0 };
function setup(dist) {
  const self = new Fighter({ id: 'ai' }); const foe = new Fighter({ id: 'p' });
  foe.reset(300, 1); self.reset(300 + dist, -1);
  return { self, foe };
}

test('AI walks toward a far opponent', () => {
  const { self, foe } = setup(400);
  const ai = createAI(profile, 'normal', mulberry32(1));
  let left = 0;
  for (let i = 0; i < 60; i++) if (ai.decide(self, foe, 1 / 60).left) left++;
  assert.ok(left > 30, `left ${left}`);
});

test('AI attacks when in range', () => {
  const { self, foe } = setup(70);
  const ai = createAI(profile, 'normal', mulberry32(2));
  let attacks = 0;
  for (let i = 0; i < 120; i++) {
    const b = ai.decide(self, foe, 1 / 60);
    if (b.pressed.light || b.pressed.heavy) attacks++;
  }
  assert.ok(attacks >= 3, `attacks ${attacks}`);
});

test('AI blocks more on normal than on silly', () => {
  function count(diff) {
    let blocks = 0;
    for (let s = 0; s < 40; s++) {
      const { self, foe } = setup(90);
      foe.startAttack('heavy');
      const ai = createAI(profile, diff, mulberry32(100 + s));
      for (let i = 0; i < 10; i++) if (ai.decide(self, foe, 1 / 60).block) { blocks++; break; }
    }
    return blocks;
  }
  assert.ok(count('normal') > count('silly'));
});

test('there are 6 opponents ending with Brainwashed Toerna then Evil Nathan', () => {
  assert.equal(OPPONENTS.length, 6);
  assert.equal(OPPONENTS[4].id, 'toerna');
  assert.equal(OPPONENTS[5].id, 'nathan');
  for (const o of OPPONENTS) {
    assert.ok(o.name && o.stage && o.ai && o.intro.length && (o.win.length || o.id === 'nathan'), o.id);
  }
  // Brainwashed Toerna only ever says the one line.
  const lines = [...OPPONENTS[4].intro, ...OPPONENTS[4].taunts].filter((l) => l.who === 'toerna').map((l) => l.text);
  assert.ok(lines.length > 0);
  for (const t of lines) assert.match(t, /^I can't do Nathan[.!]*$/i);
});
