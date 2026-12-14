// Super cinematics and SILLYALITY finishers.
//
// SUPERS: when a full-meter ultimate connects, the fight pauses and a short, per-character
// cinematic plays: a few "beats", each spawning its own effect (falling phones, hot oil,
// red-pen slashes, lightning...) and dealing a slice of the damage. main.js runs the timeline
// (stepSuperSeq) and turns beats into damage, sound and particles; this file owns the data
// and the drawings. Adding an ultimate for a new enemy = one entry in SUPER_SEQS.
//
// SILLYALITIES: the finishers after FINISH THEM!. Each has an input string, a timeline of
// events and a drawing. The "blood" is ketchup. Probably.
import { GROUND, LOOKS, drawFighter, drawPamelaFace } from './art.js';
import { outlined, rr } from './render.js';

const INK = '#2a1f2d';
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (k) => 1 - Math.pow(1 - clamp01(k), 3);
const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------------------------------------
// Supers
// Beat fields: at (s), fx (effect to spawn), dmg (a hit), word (pop-up text), sfx, shake, final.
// The contact hit of the super itself does ATTACKS.super.dmg; the beats add the rest.
const hits = (start, gap, n, dmg, word, sfx = 'hit') => Array.from({ length: n }, (_, i) => ({ at: start + i * gap, dmg, word: i === n - 1 ? word : null, sfx }));
export const SUPER_SEQS = {
  goose: { dur: 2.3, beats: [
    { at: 0, fx: { kind: 'slashes', color: '#ffffff', n: 3 } }, ...hits(0.08, 0.13, 3, 2, 'SLAP SLAP SLAP!'),
    { at: 0.6, fx: { kind: 'feathers' } }, ...hits(0.75, 0.18, 2, 2, 'PECK!'),
    { at: 1.25, fx: { kind: 'beam', rgb: '255,92,138', text: 'H O N K', glyphs: ['♥', '!'] }, sfx: 'bighonk' },
    { at: 1.45, dmg: 6, final: true, word: 'MEGA HONK!', sfx: 'heavyhit', shake: 1 },
  ] },
  doomscroll: { dur: 2.4, beats: [
    { at: 0, fx: { kind: 'rain', icon: 'phone', from: 'top', n: 4 }, sfx: 'whoosh' }, ...hits(0.32, 0.12, 4, 1.5, 'SCROLL!'),
    { at: 0.85, fx: { kind: 'notifs', texts: ['+99', '♥ 1.2M', 'NEW DRAMA', '3% 🔋'] } }, ...hits(1.0, 0.12, 3, 2, 'NOTIFIED!'),
    { at: 1.4, fx: { kind: 'vortex', color: '#ff4fa3' }, sfx: 'jasper' },
    { at: 1.8, dmg: 4, final: true, word: 'BRAINROT!', sfx: 'heavyhit', shake: 0.8 },
  ] },
  barry: { dur: 2.5, beats: [
    { at: 0, fx: { kind: 'bucket' }, sfx: 'whoosh' }, { at: 0.35, dmg: 4, word: 'CLANG!', sfx: 'heavyhit', shake: 0.5 },
    { at: 0.7, fx: { kind: 'rain', icon: 'drumstick', from: 'side', n: 4 } }, ...hits(0.9, 0.11, 4, 1.5, 'CRUNCH!'),
    { at: 1.45, fx: { kind: 'splash', color: '#ffb627' }, dmg: 2, word: 'SIZZLE!', sfx: 'crash' },
    { at: 1.85, fx: { kind: 'quake', color: '#ff8c42' }, dmg: 4, final: true, word: 'EXTRA CRISPY!', sfx: 'heavyhit', shake: 1 },
  ] },
  professor: { dur: 2.5, beats: [
    { at: 0, fx: { kind: 'rain', icon: 'sheet', from: 'swirl', n: 5 }, sfx: 'quiz' }, ...hits(0.3, 0.12, 3, 2, 'GRADED!'),
    { at: 0.8, fx: { kind: 'slashes', color: '#e8203f', n: 3, ink: true } }, ...hits(0.88, 0.14, 3, 2, '✗ ✗ ✗'),
    { at: 1.4, fx: { kind: 'stamp', text: 'F', color: '#e8203f' }, sfx: 'whoosh' },
    { at: 1.75, dmg: 4, final: true, word: 'ONVOLDOENDE!', sfx: 'heavyhit', shake: 1 },
  ] },
  dreamless: { dur: 2.5, beats: [
    { at: 0, fx: { kind: 'rain', icon: 'syringe', from: 'side', n: 3 }, sfx: 'whoosh' }, ...hits(0.25, 0.14, 3, 2, 'SHOTS!'),
    { at: 0.8, fx: { kind: 'bolt', color: '#7bd3ff', n: 3 }, sfx: 'zap' }, ...hits(0.82, 0.25, 3, 2, 'CLEAR!', 'zap'),
    { at: 1.6, fx: { kind: 'flatline', color: '#7bd389' } },
    { at: 1.95, dmg: 4, final: true, word: 'FLATLINED!', sfx: 'heavyhit', shake: 0.8 },
  ] },
  toerna: { dur: 2.4, beats: [
    { at: 0, fx: { kind: 'notifs', texts: ['...', '...', 'meh', '...'], grey: true } }, ...hits(0.15, 0.13, 4, 1.5, '...'),
    { at: 0.85, fx: { kind: 'fog', color: '170,170,180' }, sfx: 'nathan' }, ...hits(1.0, 0.2, 2, 2, 'meh.'),
    { at: 1.45, fx: { kind: 'implode', color: '#b0b0b8', glyph: '∅' } },
    { at: 1.9, dmg: 4, final: true, word: 'NOTHING.', sfx: 'heavyhit', shake: 0.7 },
  ] },
  nathan: { dur: 2.6, beats: [
    { at: 0, fx: { kind: 'pillars', color: '#9b6bff', n: 3 }, sfx: 'whoosh' }, ...hits(0.25, 0.18, 3, 2, 'VOID!'),
    { at: 0.85, fx: { kind: 'slashes', color: '#c77dff', n: 5 } }, ...hits(0.9, 0.08, 5, 1.2, 'BEHIND YOU.'),
    { at: 1.5, fx: { kind: 'implode', color: '#9b6bff', glyph: '∅' }, sfx: 'nathan' },
    { at: 2.0, dmg: 4, final: true, word: 'NOTHING!', sfx: 'heavyhit', shake: 1 },
  ] },
};
export function superDamage(id) { return (SUPER_SEQS[id] || SUPER_SEQS.goose).beats.reduce((s, b) => s + (b.dmg || 0), 0); }

export function createSuperSeq(attacker, target) {
  const def = SUPER_SEQS[attacker.id] || SUPER_SEQS.goose;
  return { id: attacker.id, attacker, target, t: 0, i: 0, dur: def.dur, beats: def.beats, fx: [], dir: attacker.x <= target.x ? 1 : -1 };
}
// Advances the timeline; returns the beats that fired this step.
export function stepSuperSeq(seq, dt) {
  seq.t += dt;
  for (const fx of seq.fx) fx.t += dt;
  const fired = [];
  while (seq.i < seq.beats.length && seq.beats[seq.i].at <= seq.t) {
    const b = seq.beats[seq.i++];
    if (b.fx) seq.fx.push({ ...b.fx, t: 0, x: seq.target.x, y: GROUND - seq.target.y - seq.target.h * 0.55, h: seq.target.h, dir: seq.dir, ax: seq.attacker.x, ay: GROUND - seq.attacker.y - seq.attacker.h * 0.6 });
    fired.push(b);
  }
  seq.done = seq.t >= seq.dur;
  return fired;
}

export function drawSuperSeq(c, seq, T) {
  for (const fx of seq.fx) {
    const fn = FX[fx.kind];
    if (fn) { c.save(); fn(c, fx, fx.t, T); c.restore(); }
  }
}

// Little props thrown around by the supers.
function icon(c, kind, s = 1) {
  c.save(); c.scale(s, s); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 2.5;
  if (kind === 'phone') {
    rr(c, -11, -19, 22, 38, 5); c.fillStyle = '#1d1d24'; c.fill(); c.stroke();
    const g = c.createLinearGradient(0, -15, 0, 15); g.addColorStop(0, '#ff4fa3'); g.addColorStop(1, '#4f7bff');
    rr(c, -8, -15, 16, 30, 3); c.fillStyle = g; c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-3, -5); c.lineTo(5, 0); c.lineTo(-3, 5); c.closePath(); c.fill();
  } else if (kind === 'drumstick') {
    c.beginPath(); c.ellipse(-4, 0, 15, 11, 0, 0, Math.PI * 2); c.fillStyle = '#c8782c'; c.fill(); c.stroke();
    c.fillStyle = '#e39b4a'; c.beginPath(); c.ellipse(-8, -4, 6, 3, -0.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff6e5'; c.fillRect(9, -2.5, 12, 5); c.strokeRect(9, -2.5, 12, 5);
    for (const dy of [-4, 4]) { c.beginPath(); c.arc(22, dy, 4, 0, Math.PI * 2); c.fill(); c.stroke(); }
  } else if (kind === 'sheet') {
    c.fillStyle = '#fffdf6'; c.fillRect(-13, -17, 26, 34); c.strokeRect(-13, -17, 26, 34);
    c.strokeStyle = '#b8c4d6'; c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-9, -8 + i * 6); c.lineTo(9, -8 + i * 6); c.stroke(); }
    c.fillStyle = '#e8203f'; c.font = 'bold 14px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('F', 6, -6);
  } else if (kind === 'syringe') {
    rr(c, -16, -6, 26, 12, 3); c.fillStyle = '#d6f1ff'; c.fill(); c.stroke();
    c.fillStyle = '#7bd389'; c.fillRect(-6, -3, 14, 6);
    c.fillStyle = '#9aa'; c.fillRect(-24, -2, 8, 4); c.strokeRect(-24, -2, 8, 4); c.fillRect(-27, -7, 3, 14);
    c.strokeStyle = '#888'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(10, 0); c.lineTo(24, 0); c.stroke();
  } else if (kind === 'feather') {
    c.beginPath(); c.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#c9c0cc'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-18, 0); c.lineTo(14, 0); c.stroke();
  } else if (kind === 'bone') {
    c.fillStyle = '#fffaf0';
    c.fillRect(-14, -4, 28, 8);
    for (const [bx, by] of [[-15, -4], [-15, 4], [15, -4], [15, 4]]) { c.beginPath(); c.arc(bx, by, 5.5, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.fillRect(-14, -4, 28, 8); c.beginPath(); c.moveTo(-14, -4); c.lineTo(14, -4); c.moveTo(-14, 4); c.lineTo(14, 4); c.stroke();
  }
  c.restore();
}

const FX = {
  // things raining (top), flying in (side) or circling (swirl) into the target
  rain(c, fx, t) {
    for (let i = 0; i < fx.n; i++) {
      const k = (t - i * 0.12) / 0.3;
      if (k < 0) continue;
      const tx = fx.x + (rnd(i, 3) - 0.5) * 50, ty = fx.y + (rnd(i, 4) - 0.5) * 60;
      let x, y, rot;
      if (k <= 1) {
        const e = k * k;
        if (fx.from === 'top') { x = tx + (rnd(i) - 0.5) * 120 * (1 - e); y = ty - 420 * (1 - e); rot = (1 - e) * 3; }
        else if (fx.from === 'swirl') { const a = i * 1.3 + k * 6; const r = 200 * (1 - e) + 10; x = tx + Math.cos(a) * r; y = ty + Math.sin(a) * r * 0.6; rot = a; }
        else { x = tx - fx.dir * 520 * (1 - e); y = ty - 40 * Math.sin(k * Math.PI); rot = fx.dir > 0 ? 0 : Math.PI; }
      } else {
        const a = k - 1; if (a > 1) continue;
        x = tx - fx.dir * 120 * a + (rnd(i, 7) - 0.5) * 200 * a; y = ty - 160 * a + 420 * a * a; rot = a * 10; c.globalAlpha = 1 - a;
      }
      c.save(); c.translate(x, y); c.rotate(rot); icon(c, fx.icon, 1.6); c.restore();
      c.globalAlpha = 1;
    }
  },
  // fast slash marks across the target (claws, red pen, void blades)
  slashes(c, fx, t) {
    c.lineCap = 'round';
    for (let i = 0; i < fx.n; i++) {
      const k = (t - i * (fx.n > 3 ? 0.08 : 0.13)) / 0.35;
      if (k < 0 || k > 1) continue;
      const a = -0.9 + rnd(i, 9) * 1.8 + (i % 2 ? Math.PI : 0), len = 110;
      const draw = Math.min(1, k * 5), fade = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6;
      const x0 = fx.x - Math.cos(a) * len, y0 = fx.y - Math.sin(a) * len;
      const x1 = x0 + Math.cos(a) * len * 2 * draw, y1 = y0 + Math.sin(a) * len * 2 * draw;
      c.globalAlpha = fade;
      c.strokeStyle = fx.ink ? '#7a0010' : INK; c.lineWidth = 16; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = fx.color; c.lineWidth = 10; c.stroke();
      if (!fx.ink) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
    }
  },
  feathers(c, fx, t) {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + t * 9, r = 70 - t * 20, k = clamp01(1 - (t - 0.6) / 0.4);
      c.globalAlpha = k;
      c.save(); c.translate(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r * 0.5 - t * 60 + (i % 3) * 20); c.rotate(a + 1.5); icon(c, 'feather', 1.2); c.restore();
    }
  },
  beam(c, fx, t) {
    const a = clamp01(1 - (t - 0.5) / 0.4), dir = fx.dir, x0 = fx.ax + dir * 40, y = fx.ay;
    const len = Math.abs(fx.x - x0) + 220, h = 80 + Math.sin(t * 40) * 10;
    c.globalAlpha = a;
    const g = c.createLinearGradient(x0, 0, x0 + dir * len, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, `rgba(${fx.rgb},0.9)`); g.addColorStop(1, `rgba(${fx.rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(x0, y - 20); c.lineTo(x0 + dir * len, y - h); c.lineTo(x0 + dir * len, y + h); c.lineTo(x0, y + 20); c.closePath(); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 8;
    for (let i = 0; i < 5; i++) { const r = 40 + ((t * 800 + i * 90) % 460); c.globalAlpha = a * (1 - r / 500); c.beginPath(); c.arc(x0, y, r, dir > 0 ? -0.35 : Math.PI - 0.35, dir > 0 ? 0.35 : Math.PI + 0.35); c.stroke(); }
    c.globalAlpha = a;
    outlined(c, fx.text, (x0 + fx.x) / 2, y + 14, 40, '#fff', `rgb(${fx.rgb})`, 'center', 10);
  },
  notifs(c, fx, t) {
    fx.texts.forEach((txt, i) => {
      const k = (t - i * 0.12) / 0.25;
      if (k < 0) return;
      const side = i % 2 ? 1 : -1, tx = fx.x + side * 20, ty = fx.y - 40 + i * 22;
      let x = tx + side * 380 * (1 - ease(k)), y = ty, s = 1;
      if (k > 1) { const a = (k - 1) * 0.6; if (a > 1) return; c.globalAlpha = 1 - a; y -= a * 60; s = 1 + a * 0.4; x = tx; }
      c.save(); c.translate(x, y); c.scale(s, s);
      c.font = 'bold 17px Fredoka, system-ui, sans-serif'; const w = c.measureText(txt).width + 26;
      rr(c, -w / 2, -16, w, 32, 14); c.fillStyle = fx.grey ? '#e8e8ee' : '#fff'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = INK; c.textAlign = 'center'; c.fillText(txt, 0, 6);
      if (!fx.grey) { c.beginPath(); c.arc(w / 2 - 4, -14, 7, 0, Math.PI * 2); c.fillStyle = '#ff3b30'; c.fill(); c.stroke(); }
      c.restore(); c.globalAlpha = 1;
    });
  },
  vortex(c, fx, t) {
    const a = clamp01(1 - (t - 0.5) / 0.35);
    c.globalAlpha = a;
    for (let i = 0; i < 8; i++) {
      const ang = i / 8 * Math.PI * 2 + t * 10, r = 150 * (1 - clamp01(t / 0.45)) + 20;
      c.save(); c.translate(fx.x + Math.cos(ang) * r, fx.y + Math.sin(ang) * r * 0.55); c.rotate(ang); icon(c, 'phone', 1.2); c.restore();
    }
    c.strokeStyle = fx.color; c.lineWidth = 5;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(fx.x, fx.y, 30 + i * 30 + Math.sin(t * 20 + i) * 6, t * 8 + i, t * 8 + i + 4); c.stroke(); }
  },
  // a giant family bucket slammed over their head
  bucket(c, fx, t) {
    const top = fx.y - fx.h * 0.5;
    const k = clamp01(t / 0.35), off = t > 1.0 ? (t - 1.0) * 600 : 0;
    if (t > 1.5) return;
    const y = top - 380 * (1 - k * k) - off * 0.5, rot = t > 1.0 ? (t - 1.0) * 6 * fx.dir : Math.sin(t * 30) * 0.05 * (t > 0.35 ? Math.max(0, 1 - (t - 0.35) * 3) : 0);
    c.translate(fx.x + (t > 1.0 ? off * fx.dir * 0.6 : 0), y); c.rotate(rot);
    c.beginPath(); c.moveTo(-58, -30); c.lineTo(58, -30); c.lineTo(46, 62); c.lineTo(-46, 62); c.closePath();
    c.fillStyle = '#d7263d'; c.fill(); c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
    c.save(); c.clip(); c.fillStyle = '#fff';
    for (let i = -3; i <= 3; i++) c.fillRect(i * 22 - 6, -30, 12, 100);
    c.restore();
    rr(c, -62, -40, 124, 16, 6); c.fillStyle = '#fff'; c.fill(); c.stroke();
    rr(c, -34, 6, 68, 26, 8); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#d7263d'; c.font = 'bold 15px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('BUCKET', 0, 25);
  },
  splash(c, fx, t) {
    if (t > 0.9) return;
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI / 2 + (rnd(i, 2) - 0.5) * 2.4, sp = 300 + rnd(i, 5) * 300;
      const x = fx.x + Math.cos(a) * sp * t, y = fx.y - 20 + Math.sin(a) * sp * t + 700 * t * t;
      c.globalAlpha = clamp01(1 - t / 0.9);
      c.beginPath(); c.arc(x, y, 5 + rnd(i, 8) * 7, 0, Math.PI * 2); c.fillStyle = i % 3 ? fx.color : '#fff1a8'; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
    }
    c.globalAlpha = clamp01(0.7 - t);
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(fx.x + (i - 1.5) * 26, fx.y - 60 - t * 90 - i * 8, 18 + t * 30, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill(); }
  },
  quake(c, fx, t) {
    if (t > 0.7) return;
    const a = 1 - t / 0.7;
    c.globalAlpha = a; c.strokeStyle = INK; c.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const dir = (i - 2.5) / 2.5; c.beginPath(); c.moveTo(fx.x, GROUND);
      let x = fx.x; for (let j = 1; j <= 4; j++) { x += dir * 30 + (rnd(i * 4 + j) - 0.5) * 20; c.lineTo(x, GROUND + (j % 2 ? -4 : 4)); }
      c.stroke();
    }
    c.strokeStyle = fx.color; c.lineWidth = 10 * a; c.beginPath(); c.ellipse(fx.x, GROUND - 6, 40 + t * 400, 10 + t * 50, 0, 0, Math.PI * 2); c.stroke();
  },
  stamp(c, fx, t) {
    if (t > 1.1) return;
    const k = clamp01(t / 0.35), s = 3 - 2 * k * k, y = fx.y - 30 - (1 - k) * 160;
    c.globalAlpha = t > 0.8 ? 1 - (t - 0.8) / 0.3 : clamp01(t * 6);
    c.translate(fx.x, y); c.scale(s, s); c.rotate(-0.12);
    rr(c, -46, -52, 92, 104, 12); c.strokeStyle = fx.color; c.lineWidth = 8; c.stroke();
    c.fillStyle = fx.color; c.font = 'bold 86px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(fx.text, 0, 30);
  },
  bolt(c, fx, t) {
    for (let i = 0; i < fx.n; i++) {
      const k = t - i * 0.25;
      if (k < 0 || k > 0.16) continue;
      const seed = i * 13 + Math.floor(t * 40);
      c.globalAlpha = 1 - k / 0.16;
      c.beginPath(); let x = fx.x + (rnd(seed) - 0.5) * 80, y = fx.y - 360; c.moveTo(x, y);
      for (let j = 1; j <= 8; j++) { x = fx.x + (rnd(seed, j) - 0.5) * 70 * (1 - j / 9); y = fx.y - 360 + j * 45; c.lineTo(x, y); }
      c.strokeStyle = INK; c.lineWidth = 12; c.stroke(); c.strokeStyle = fx.color; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); c.arc(fx.x, fx.y, 40, 0, Math.PI * 2); c.fillStyle = 'rgba(123,211,255,0.35)'; c.fill();
    }
  },
  flatline(c, fx, t) {
    if (t > 1.0) return;
    c.globalAlpha = t > 0.75 ? 1 - (t - 0.75) / 0.25 : 1;
    const y = fx.y - 120, x0 = fx.x - 360, w = 720, prog = clamp01(t / 0.35);
    c.fillStyle = 'rgba(8,20,14,0.75)'; c.fillRect(x0 - 10, y - 50, w + 20, 100);
    c.strokeStyle = fx.color; c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, y);
    for (let x = 0; x <= w * prog; x += 6) {
      const beat = x < w * 0.55 ? ((x % 140) > 60 && (x % 140) < 84 ? [0, -38, 30, -10][Math.floor(((x % 140) - 60) / 6)] : 0) : 0;
      c.lineTo(x0 + x, y + beat);
    }
    c.stroke();
    if (prog >= 1) outlined(c, 'beeeeeeep', fx.x + 230, y - 20, 20, '#7bd389', INK, 'center', 5);
  },
  fog(c, fx, t) {
    const r = 40 + t * 520, a = clamp01(1 - t / 0.9);
    const g = c.createRadialGradient(fx.x, fx.y, 10, fx.x, fx.y, r);
    g.addColorStop(0, `rgba(${fx.color},${0.7 * a})`); g.addColorStop(0.7, `rgba(${fx.color},${0.35 * a})`); g.addColorStop(1, `rgba(${fx.color},0)`);
    c.fillStyle = g; c.beginPath(); c.arc(fx.x, fx.y, r, 0, Math.PI * 2); c.fill();
  },
  implode(c, fx, t) {
    if (t > 0.95) return;
    const grow = t < 0.45 ? ease(t / 0.45) : 1 - ease((t - 0.45) / 0.15);
    const r = Math.max(0, 70 * grow);
    c.strokeStyle = fx.color; c.lineWidth = 3;
    for (let i = 0; i < 10; i++) { const a = i * 0.63 + t * 6, rr2 = 180 * (1 - clamp01(t / 0.5)) + r; c.beginPath(); c.moveTo(fx.x + Math.cos(a) * (rr2 + 60), fx.y + Math.sin(a) * (rr2 + 60)); c.lineTo(fx.x + Math.cos(a + 0.3) * rr2, fx.y + Math.sin(a + 0.3) * rr2); c.stroke(); }
    if (r > 1) {
      c.beginPath(); c.arc(fx.x, fx.y, r, 0, Math.PI * 2); c.fillStyle = '#0d0618'; c.fill(); c.lineWidth = 6; c.stroke();
      outlined(c, fx.glyph, fx.x, fx.y + r * 0.3, r * 0.9, fx.color, INK, 'center', 4);
    }
    if (t > 0.6) { const k = (t - 0.6) / 0.35; c.globalAlpha = 1 - k; c.lineWidth = 14 * (1 - k); c.beginPath(); c.arc(fx.x, fx.y, k * 300, 0, Math.PI * 2); c.strokeStyle = '#fff'; c.stroke(); }
  },
  pillars(c, fx, t) {
    for (let i = 0; i < fx.n; i++) {
      const k = (t - i * 0.18) / 0.5;
      if (k < 0 || k > 1) continue;
      const x = fx.x + (i - 1) * 48, h = 380 * Math.sin(Math.min(1, k * 2.5) * Math.PI / 2), w = 46 * (1 - Math.max(0, k - 0.6) / 0.4);
      const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
      g.addColorStop(0, 'rgba(155,107,255,0.2)'); g.addColorStop(0.5, 'rgba(230,210,255,0.95)'); g.addColorStop(1, 'rgba(155,107,255,0.2)');
      c.fillStyle = g; c.fillRect(x - w / 2, GROUND - h, w, h);
      c.strokeStyle = fx.color; c.lineWidth = 4; c.strokeRect(x - w / 2, GROUND - h, w, h);
    }
  },
};

// ---------------------------------------------------------------------------------------------
// Sillyalities
// seq letters: D down, U up, F toward, B away, L peck, H slap, S honk, A pamela.
export const SILLYALITIES = [
  { id: 'gift', name: 'GIFT WRAP', seq: 'DFS', keys: '↓ → HONK', touch: '▼ ▶ HONK', dur: 5.2 },
  { id: 'pop', name: 'BALLOON POP', seq: 'FFS', keys: '→ → HONK', touch: '▶ ▶ HONK', dur: 5.6 },
  { id: 'stomp', name: 'GOOSE STOMP', seq: 'DDH', keys: '↓ ↓ SLAP', touch: '▼ ▼ SLAP', dur: 5.6 },
  { id: 'snack', name: "PAMELA'S SNACK", seq: 'BDA', keys: '← ↓ PAMELA', touch: '◀ ▼ PAMELA', dur: 5.8 },
];
export function matchSillyality(seq) {
  const s = seq.join('');
  return SILLYALITIES.find((x) => s.endsWith(x.seq)) || null;
}
// Turns this step's presses into sequence letters (relative to where the goose faces).
export function finishLetters(pressed, facing) {
  const out = [];
  if (pressed.down) out.push('D');
  if (pressed.up) out.push('U');
  if (pressed[facing > 0 ? 'right' : 'left']) out.push('F');
  if (pressed[facing > 0 ? 'left' : 'right']) out.push('B');
  if (pressed.light) out.push('L');
  if (pressed.heavy) out.push('H');
  if (pressed.special) out.push('S');
  if (pressed.assist) out.push('A');
  return out;
}

export const SILLY_LINES = {
  gift: { doomscroll: 'Factory reset. Gift-wrapped.', barry: 'Order up: one gift-wrapped Barry.', professor: 'Graded, stamped and gift-wrapped.', dreamless: 'Discharged. With a bow on top.', _: 'Gift-wrapped.' },
  pop: { doomscroll: 'Storage full. Phone popped.', barry: 'Supersized. Then POPPED.', professor: 'Full of hot air. As always.', dreamless: 'Diagnosis: severe inflation.', _: 'POP.' },
  stomp: { doomscroll: 'The screen protector did NOT help.', barry: 'Flattened like a chicken fillet.', professor: 'Pressed flat. Like his slides.', dreamless: 'Flatlined. Literally flat.', _: 'Flat.' },
  snack: { doomscroll: 'Pamela ate the phone. Again.', barry: 'Pamela ordered the Barry Bucket.', professor: 'Pamela ate his homework. And him.', dreamless: 'Pamela: 1. Healthcare: 0.', _: 'Nom.' },
};
export function sillyLine(kind, oppId) { const l = SILLY_LINES[kind] || SILLY_LINES.gift; return l[oppId] || l._; }

// Timed events per sillyality; main.js turns them into sound, shake and flashes.
export const SILLY_EVENTS = {
  gift: [],
  pop: [
    { at: 0.45, honk: true, sfx: 'bighonk', shake: 0.5 },
    { at: 1.1, sfx: 'bighonk', shake: 0.3 },
    { at: 2.0, pop: true, sfx: 'crash', sfx2: 'heavyhit', shake: 1.2, flash: '#ffffff', word: 'POP!' },
    { at: 2.3, done: true },
  ],
  stomp: [
    { at: 0.2, sfx: 'nathan' },
    { at: 1.5, pop: true, sfx: 'heavyhit', sfx2: 'crash', shake: 1.4, flash: '#ffffff', word: 'SPLAT!' },
    { at: 2.1, done: true },
    { at: 3.3, sfx: 'whoosh' },
  ],
  snack: [
    { at: 0.25, sfx: 'meow' },
    { at: 1.6, pop: true, sfx: 'heavyhit', sfx2: 'meow', shake: 1, word: 'CHOMP!' },
    { at: 2.0, done: true },
    { at: 3.1, sfx: 'grunt', burp: true, word: '*burp*' },
  ],
};

// Cartoon gore: ketchup droplets, blobs on the floor and bits of costume.
export function spawnGore(fin, f, kind) {
  const look = LOOKS[f.id] || {};
  const cols = [look.legs || '#555', look.sleeve || '#888', look.skin || '#e8b896', look.accent || '#ff5c8a'];
  const cx = f.x, cy = GROUND - f.h * (kind === 'stomp' ? 0.05 : 0.55);
  fin.drops = []; fin.bits = []; fin.splats = fin.splats || [];
  for (let i = 0; i < 46; i++) {
    const a = kind === 'stomp' ? (i % 2 ? -0.25 : Math.PI + 0.25) - rnd(i) * 0.6 * (i % 2 ? 1 : -1) : -Math.PI / 2 + (rnd(i, 2) - 0.5) * Math.PI * 1.7;
    const sp = 200 + rnd(i, 3) * (kind === 'stomp' ? 700 : 520);
    fin.drops.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3 + rnd(i, 4) * 7, landed: false });
  }
  if (kind !== 'stomp') for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (rnd(i, 6) - 0.5) * 2.6, sp = 280 + rnd(i, 7) * 360;
    fin.bits.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 100, rot: 0, vr: (rnd(i, 8) - 0.5) * 18, w: 14 + rnd(i, 9) * 20, h: 9 + rnd(i, 10) * 10, color: cols[i % cols.length], bone: i === 4 });
  }
  const n = kind === 'stomp' ? 5 : 4;
  for (let i = 0; i < n; i++) fin.splats.push({ x: cx + (i - (n - 1) / 2) * (kind === 'stomp' ? 70 : 50) + (rnd(i, 11) - 0.5) * 30, w: 30 + rnd(i, 12) * 40, k: 0, delay: i * 0.05 });
}
export function stepGore(fin, dt) {
  for (const d of fin.drops || []) {
    if (d.landed) continue;
    d.vy += 1400 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.y >= GROUND - 2) { d.landed = true; d.y = GROUND - 2; if (fin.splats.length < 40) fin.splats.push({ x: d.x, w: d.r * 2.4, k: 0, delay: 0 }); }
  }
  for (const b of fin.bits || []) {
    if (b.y >= GROUND - b.h / 2) { b.y = GROUND - b.h / 2; b.vx *= Math.pow(0.02, dt); b.vr *= Math.pow(0.02, dt); if (Math.abs(b.vy) > 120) b.vy = -b.vy * 0.35; else b.vy = 0; }
    b.vy += 1300 * dt; b.x += b.vx * dt; b.y = Math.min(GROUND - b.h / 2, b.y + b.vy * dt); b.rot += b.vr * dt;
  }
  for (const s of fin.splats || []) { if (s.delay > 0) s.delay -= dt; else s.k = Math.min(1, s.k + dt * 6); }
}
const KETCHUP = '#c8102e', KETCHUP_DARK = '#7a0018';
export function drawGore(c, fin) {
  c.save();
  for (const s of fin.splats || []) {
    if (s.k <= 0) continue;
    const w = s.w * ease(s.k);
    c.fillStyle = KETCHUP_DARK; c.beginPath(); c.ellipse(s.x, GROUND + 2, w + 2, w * 0.22 + 2, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = KETCHUP; c.beginPath(); c.ellipse(s.x, GROUND + 1, w, w * 0.22, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(s.x - w * 0.3, GROUND - 1, w * 0.2, w * 0.05, 0, 0, Math.PI * 2); c.fill();
  }
  for (const b of fin.bits || []) {
    c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
    if (b.bone) icon(c, 'bone', 1);
    else {
      rr(c, -b.w / 2, -b.h / 2, b.w, b.h, Math.min(b.w, b.h) / 2); c.fillStyle = b.color; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = KETCHUP; c.beginPath(); c.ellipse(b.w / 2 - 2, 0, 3, b.h / 2 - 1, 0, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  for (const d of fin.drops || []) {
    if (d.landed) continue;
    c.fillStyle = KETCHUP; c.strokeStyle = KETCHUP_DARK; c.lineWidth = 1.5;
    const sp = Math.hypot(d.vx, d.vy), a = Math.atan2(d.vy, d.vx);
    c.save(); c.translate(d.x, d.y); c.rotate(a); c.beginPath(); c.ellipse(0, 0, d.r * (1 + Math.min(1.2, sp / 900)), d.r, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.restore();
  }
  c.restore();
}

// Draws the opponent's part of a sillyality (everything but the gift wrap, which main.js draws).
export function drawSillyality(c, fin, f, T) {
  const t = fin.t;
  drawGore(c, fin);
  if (fin.kind === 'pop') {
    if (t < 2.0) {
      const k = clamp01((t - 0.5) / 1.5), wob = Math.sin(t * 22) * 0.06 * k;
      const sx = 1 + k * 0.9 + wob, sy = 1 + k * 0.55 - wob;
      const cy = GROUND - f.h * 0.45;
      c.save(); c.translate(f.x + Math.sin(t * 40) * k * 3, cy - k * 30); c.scale(sx, sy); c.translate(-f.x, -cy);
      drawFighter(c, f, T); c.restore();
      if (k > 0.6) { c.globalAlpha = (k - 0.6) * 2.5; outlined(c, '!!', f.x + 60, GROUND - f.h * 1.3 - 30, 40, '#fff', INK, 'center', 7); c.globalAlpha = 1; }
    }
    return;
  }
  if (fin.kind === 'stomp') {
    // the shadow grows, a gigantic goose foot comes down
    const footY = t < 1.3 ? -520 : t < 1.5 ? -520 + 520 * ease((t - 1.3) / 0.2) : t < 2.3 ? 0 : -520 * ease((t - 2.3) / 0.5);
    if (t < 1.5) {
      drawFighter(c, f, T);
    } else {
      // pancake on the floor, later peeling off and blowing away
      const peel = clamp01((t - 3.3) / 1.4);
      c.save(); c.translate(f.x + peel * 420, GROUND - 3 - peel * 260 + Math.sin(peel * 12) * 20); c.rotate(peel * 5);
      c.scale(1.7 - peel * 0.4, 0.09 + peel * 0.5);
      c.translate(0, f.h * 0.5); c.translate(-f.x, -GROUND); drawFighter(c, Object.assign(Object.create(Object.getPrototypeOf(f)), f, { y: 0, state: 'ko' }), T); c.restore();
    }
    const shadowK = clamp01(t / 1.4);
    c.globalAlpha = 0.15 + shadowK * 0.35; c.fillStyle = '#000'; c.beginPath(); c.ellipse(f.x, GROUND + 2, 40 + shadowK * 110, 8 + shadowK * 14, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    if (t > 1.0 && t < 2.9) drawGiantFoot(c, f.x, GROUND + footY);
    return;
  }
  if (fin.kind === 'snack') {
    const rise = ease(clamp01((t - 0.2) / 0.9)), lunge = t > 1.35 && t < 1.6 ? ease((t - 1.35) / 0.25) : t >= 1.6 ? 1 - ease(clamp01((t - 1.6) / 0.5)) * 0.6 : 0;
    const open = t < 1.0 ? 0 : t < 1.4 ? ease((t - 1.0) / 0.4) : t < 1.6 ? 1 - ease((t - 1.4) / 0.2) : 0;
    const chew = t > 1.7 && t < 3.0 ? Math.abs(Math.sin(t * 14)) : 0;
    const gone = t > 3.6 ? ease((t - 3.6) / 0.8) : 0;
    const hx = f.x + 70 - lunge * 60, hy = GROUND + 40 - rise * 260 + gone * 460 + chew * 8;
    if (t < 1.6) drawFighter(c, f, T);
    if (rise > 0) drawGiantPamela(c, hx, hy, 5.2, open, chew, T);
    return;
  }
}

function drawGiantFoot(c, x, y) {
  // an orange webbed goose foot seen from the side, the size of a car
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  c.fillStyle = '#ff9f1c'; c.strokeStyle = INK; c.lineWidth = 6;
  c.fillRect(-26, -600, 52, 560); c.strokeRect(-26, -600, 52, 560);
  c.beginPath(); c.moveTo(-150, 0); c.quadraticCurveTo(-120, -50, -40, -60); c.lineTo(40, -60); c.quadraticCurveTo(120, -50, 150, 0);
  c.quadraticCurveTo(110, -14, 75, 0); c.quadraticCurveTo(38, -14, 0, 0); c.quadraticCurveTo(-38, -14, -75, 0); c.quadraticCurveTo(-110, -14, -150, 0); c.closePath();
  c.fill(); c.stroke();
  c.strokeStyle = '#d97706'; c.lineWidth = 3;
  for (const dx of [-75, 0, 75]) { c.beginPath(); c.moveTo(dx * 0.3, -55); c.lineTo(dx, -6); c.stroke(); }
  c.fillStyle = INK; for (const dx of [-150, 0, 150]) { c.beginPath(); c.moveTo(dx - 8, -2); c.lineTo(dx + (dx < 0 ? -14 : dx > 0 ? 14 : 0), 2); c.lineTo(dx + 8, -2); c.fill(); }
  c.restore();
}

function drawGiantPamela(c, x, y, s, open, chew, T) {
  c.save();
  drawPamelaFace(c, x, y, s, T);
  if (open > 0.02) {
    // a big open mouth with tiny fangs
    const mw = 15 * s * (0.6 + open * 0.4), mh = 17 * s * open, my = y + 7 * s;
    c.beginPath(); c.ellipse(x, my, mw, mh, 0, 0, Math.PI * 2); c.fillStyle = '#5a1020'; c.fill(); c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
    c.beginPath(); c.ellipse(x, my + mh * 0.55, mw * 0.6, mh * 0.35, 0, 0, Math.PI * 2); c.fillStyle = '#ff8fab'; c.fill();
    c.fillStyle = '#fff';
    for (const dx of [-0.55, 0.55]) { c.beginPath(); c.moveTo(x + dx * mw - 9, my - mh * 0.85); c.lineTo(x + dx * mw + 9, my - mh * 0.85); c.lineTo(x + dx * mw, my - mh * 0.85 + 26); c.closePath(); c.fill(); c.lineWidth = 2.5; c.stroke(); }
  } else if (chew > 0) {
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 30, y + 8 * s); c.quadraticCurveTo(x, y + 8 * s + 12 + chew * 10, x + 30, y + 8 * s); c.stroke();
    c.fillStyle = KETCHUP; c.beginPath(); c.ellipse(x + 26, y + 8 * s + 10, 6, 10 + chew * 4, 0.2, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

export function sillyByKind(kind) { return SILLYALITIES.find((s) => s.id === kind) || SILLYALITIES[0]; }
