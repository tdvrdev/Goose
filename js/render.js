// HUD, banners, speech bubbles, particles and the dialogue box.
import { heart } from './stages.js';
import { drawBow } from './art.js';
const INK = '#2a1f2d';
export const W = 960, H = 540;

export function font(size, family = 'Fredoka') { return `bold ${size}px ${family}, system-ui, sans-serif`; }

export function outlined(ctx, s, x, y, size, fill = '#fff', stroke = INK, align = 'center', lw = 6, family) {
  ctx.font = font(size, family); ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(s, x, y);
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// Slanted health bar: dark track, delayed "chip" damage, glossy fill and a pulse when low.
function slantPath(ctx, x, y, w, h, flip, sk = 10) {
  ctx.beginPath();
  if (!flip) { ctx.moveTo(x + sk, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - sk, y + h); ctx.lineTo(x, y + h); }
  else { ctx.moveTo(x, y); ctx.lineTo(x + w - sk, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x + sk, y + h); }
  ctx.closePath();
}
function bar(ctx, x, y, w, h, frac, ghost, color, flip, t) {
  frac = Math.max(0, Math.min(1, frac)); ghost = Math.max(frac, Math.min(1, ghost));
  ctx.save();
  slantPath(ctx, x - 3, y - 3, w + 6, h + 6, flip, 12); ctx.fillStyle = INK; ctx.fill();
  slantPath(ctx, x, y, w, h, flip); ctx.fillStyle = '#3a2440'; ctx.fill();
  ctx.save(); slantPath(ctx, x, y, w, h, flip); ctx.clip();
  const seg = (f, fill) => { const fw = f * w; if (fw <= 0) return; ctx.fillStyle = fill; if (flip) ctx.fillRect(x + w - fw, y, fw, h); else ctx.fillRect(x, y, fw, h); };
  seg(ghost, '#fff4c2');
  const low = frac < 0.25 && frac > 0;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.12, color); g.addColorStop(1, darkenHex(color, 0.72));
  seg(frac, g);
  if (low) { ctx.globalAlpha = 0.35 + Math.sin(t * 10) * 0.25; seg(frac, '#ff2d55'); ctx.globalAlpha = 1; }
  // gloss and ticks every 10%
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(x, y + 2, w, h * 0.3);
  ctx.strokeStyle = 'rgba(42,31,45,0.25)'; ctx.lineWidth = 1;
  for (let i = 1; i < 10; i++) { const tx = x + (w * i) / 10; ctx.beginPath(); ctx.moveTo(tx + 3, y + h * 0.55); ctx.lineTo(tx, y + h); ctx.stroke(); }
  ctx.restore();
  slantPath(ctx, x, y, w, h, flip); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}

function darkenHex(hex, k) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16), c = (v) => Math.round(v * k);
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function portrait(ctx, x, y, r, img, ring, hurt) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = ring; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x, y - r * 0.4, 2, x, y, r); g.addColorStop(0, '#fff7fb'); g.addColorStop(1, '#ffd9e6');
  ctx.fillStyle = g; ctx.fill();
  if (img) { ctx.save(); ctx.clip(); ctx.drawImage(img, x - r, y - r, r * 2, r * 2); ctx.restore(); }
  if (hurt > 0) { ctx.globalAlpha = Math.min(0.6, hurt * 4); ctx.beginPath(); ctx.arc(x, y, r - 3, 0, Math.PI * 2); ctx.fillStyle = '#ff2d55'; ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore();
}

// opts: silly, infinite, touch, portraits: [img1, img2], combo: [{n, t}, {n, t}]
export function drawHUD(ctx, m, ghost, t, opts = {}) {
  const { p1, p2 } = m;
  const BW = 330, BY = 24, BH = 24;
  bar(ctx, 92, BY, BW, BH, p1.hp / p1.maxHp, ghost[0], opts.silly ? '#ff2d7a' : '#ff5c8a', false, t);
  bar(ctx, 960 - 92 - BW, BY, BW, BH, p2.hp / p2.maxHp, ghost[1], '#9b6bff', true, t);
  const pt = opts.portraits || [];
  portrait(ctx, 52, 44, 32, pt[0], opts.silly ? '#ff2d7a' : '#ff5c8a', p1.flash);
  portrait(ctx, 908, 44, 32, pt[1], '#9b6bff', p2.flash);
  outlined(ctx, opts.p1Name || 'Silly Goose', 100, 70, 18, '#fff', INK, 'left', 5);
  outlined(ctx, p2.name, 860, 70, 18, '#fff', INK, 'right', 5);
  // round hearts
  for (let i = 0; i < m.roundsToWin; i++) {
    pip(ctx, 404 - i * 22, 64, i < m.wins[0]);
    pip(ctx, 556 + i * 22, 64, i < m.wins[1]);
  }
  // timer badge (pulses in the last 10 seconds)
  const urgent = !opts.infinite && m.timer <= 10 && m.phase === 'fight';
  const ts = urgent ? 1 + Math.max(0, Math.sin(t * 8)) * 0.08 : 1;
  ctx.save(); ctx.translate(480, 40); ctx.scale(ts, ts);
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 30); } ctx.closePath();
  ctx.fillStyle = INK; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  outlined(ctx, opts.infinite ? '∞' : String(Math.ceil(m.timer)), 0, 12, 32, urgent ? '#ff5c8a' : '#ffd166', INK, 'center', 4);
  ctx.restore();
  // super meters
  meter(ctx, 30, 502, p1.meter, t, false, '#ff5c8a');
  meter(ctx, 730, 502, p2.meter, t, true, '#9b6bff');
  if (p1.meter >= 100) { ctx.globalAlpha = 0.75 + Math.sin(t * 6) * 0.25; outlined(ctx, opts.touch ? 'SUPER! hold SLAP + tap HONK' : 'SUPER READY! HEAVY + SPECIAL', 32, 494, 14, '#ffd166', INK, 'left', 4); ctx.globalAlpha = 1; }
  // combo counters
  const combo = opts.combo || [];
  combo.forEach((c, i) => {
    if (!c || c.n < 2 || c.t > 1.1) return;
    const pop = 1 + Math.max(0, 0.35 - c.t * 3), a = Math.min(1, (1.1 - c.t) * 4);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(i ? 900 : 60, 150); ctx.scale(pop, pop); ctx.rotate(i ? 0.08 : -0.08);
    outlined(ctx, String(c.n), 0, 0, 52, i ? '#c9b8ff' : '#ffd166', INK, i ? 'right' : 'left', 9);
    outlined(ctx, 'HITS!', 0, 26, 22, '#fff', INK, i ? 'right' : 'left', 6);
    ctx.restore();
  });
}

function pip(ctx, x, y, on) {
  ctx.save(); ctx.fillStyle = on ? '#ff5c8a' : 'rgba(255,255,255,0.35)'; heart(ctx, x, y, 9); ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}

function meter(ctx, x, y, v, t, flip, color) {
  const w = 200, h = 14;
  const full = v >= 100;
  ctx.save();
  if (full) { ctx.globalAlpha = 0.45 + Math.sin(t * 8) * 0.25; rr(ctx, x - 4, y - 4, w + 8, h + 8, 11); ctx.fillStyle = '#ffd166'; ctx.fill(); ctx.globalAlpha = 1; }
  rr(ctx, x, y, w, h, 7); ctx.fillStyle = 'rgba(20,10,30,0.75)'; ctx.fill();
  const fw = Math.min(1, v / 100) * (w - 4);
  if (fw > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    if (full) { g.addColorStop(0, `hsl(${(t * 300) % 360},90%,65%)`); g.addColorStop(1, `hsl(${(t * 300 + 120) % 360},90%,65%)`); }
    else { g.addColorStop(0, '#ffd166'); g.addColorStop(1, '#ff9f1c'); }
    rr(ctx, flip ? x + w - 2 - fw : x + 2, y + 2, fw, h - 4, 5); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(flip ? x + w - 2 - fw + 4 : x + 6, y + 3, Math.max(0, fw - 8), 2);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
  for (const k of [0.25, 0.5, 0.75]) { ctx.beginPath(); ctx.moveTo(x + w * k, y + 3); ctx.lineTo(x + w * k, y + h - 3); ctx.stroke(); }
  rr(ctx, x, y, w, h, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// A vertical list of pill buttons with a highlight that glides to the selected item.
// anim is the smoothed selection index (eased by the scene).
export function menu(ctx, items, sel, anim, x, y, w, h, gap, t, size = 22) {
  ctx.save();
  items.forEach((it, i) => {
    const yy = y + i * gap;
    rr(ctx, x, yy + 4, w, h, h / 2); ctx.fillStyle = 'rgba(42,31,45,0.25)'; ctx.fill();
    rr(ctx, x, yy, w, h, h / 2); ctx.fillStyle = 'rgba(255,247,251,0.92)'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  });
  // gliding highlight
  const hy = y + anim * gap;
  const grow = 1 + Math.sin(t * 5) * 0.012;
  ctx.save(); ctx.translate(x + w / 2, hy + h / 2); ctx.scale(grow, grow);
  rr(ctx, -w / 2 - 6, -h / 2 - 3, w + 12, h + 6, (h + 6) / 2);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#ff86a8'); g.addColorStop(1, '#ff4f7e');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; rr(ctx, -w / 2 + 8, -h / 2, w - 16, h * 0.32, h * 0.16); ctx.fill();
  ctx.restore();
  drawBow(ctx, x - 22 + Math.sin(t * 6) * 3, hy + h / 2, 0.75, '#e8203f', -0.2);
  items.forEach((it, i) => {
    const yy = y + i * gap;
    const on = i === sel;
    outlined(ctx, it.label, x + w / 2, yy + h / 2 + size * 0.36, size, on ? '#fff' : INK, on ? INK : 'rgba(0,0,0,0)', 'center', on ? 5 : 0);
  });
  ctx.restore();
}

export function banner(ctx, text, t, color = '#ff5c8a', size = 84, y = 270, life = 1.4) {
  const s = Math.min(1, t * 6);
  const out = Math.max(0, Math.min(1, (t - (life - 0.25)) / 0.25));
  const scale = 1 + (1 - s) * 1.5 + out * 0.15;
  ctx.save(); ctx.translate(480, y);
  // a dark ribbon behind the words keeps them readable on every stage
  ctx.save(); ctx.rotate(-0.035); ctx.globalAlpha = 0.6 * s * (1 - out);
  const bh = size * 1.05 * (0.4 + 0.6 * s);
  const g = ctx.createLinearGradient(-520, 0, 520, 0); g.addColorStop(0, 'rgba(26,15,31,0)'); g.addColorStop(0.2, 'rgba(26,15,31,0.9)'); g.addColorStop(0.8, 'rgba(26,15,31,0.9)'); g.addColorStop(1, 'rgba(26,15,31,0)');
  ctx.fillStyle = g; ctx.fillRect(-520, -bh / 2, 1040, bh);
  ctx.fillStyle = color; ctx.globalAlpha *= 0.9; ctx.fillRect(-520, -bh / 2 - 3, 1040, 3); ctx.fillRect(-520, bh / 2, 1040, 3);
  ctx.restore();
  ctx.scale(scale, scale); ctx.globalAlpha = s * (1 - out);
  outlined(ctx, text, 0, size * 0.35, size, color, INK, 'center', 12);
  ctx.restore();
}

export function bubble(ctx, x, y, text, color = '#fff', maxW = 260) {
  ctx.font = font(17);
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const test = cur ? cur + ' ' + w : w; if (ctx.measureText(test).width > maxW - 24 && cur) { lines.push(cur); cur = w; } else cur = test; }
  if (cur) lines.push(cur);
  const bw = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28);
  const bh = lines.length * 22 + 18;
  let bx = Math.max(10, Math.min(950 - bw, x - bw / 2));
  const by = y - bh - 16;
  ctx.save();
  rr(ctx, bx, by, bw, bh, 14); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8, by + bh - 1); ctx.lineTo(x, y - 4); ctx.lineTo(x + 10, by + bh - 1); ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 8, by + bh); ctx.lineTo(x, y - 4); ctx.lineTo(x + 10, by + bh); ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  lines.forEach((l, i) => ctx.fillText(l, bx + 14, by + 28 + i * 22));
  ctx.restore();
}

export function dialogBox(ctx, speaker, text, shown, t, hint) {
  const x = 30, y = 40, w = 900, h = 140;
  ctx.save();
  rr(ctx, x, y, w, h, 20); ctx.fillStyle = 'rgba(255,247,251,0.96)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  if (speaker && speaker.name) {
    ctx.font = font(22); const nw = ctx.measureText(speaker.name).width + 36;
    rr(ctx, x + 24, y - 22, nw, 40, 14); ctx.fillStyle = speaker.color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    outlined(ctx, speaker.name, x + 24 + nw / 2, y + 6, 22, '#fff', INK, 'center', 5);
  }
  const s = text.slice(0, Math.floor(shown));
  ctx.font = speaker && speaker.name ? font(25) : `italic 600 25px Fredoka, system-ui, sans-serif`;
  ctx.fillStyle = INK; ctx.textAlign = 'left';
  const words = s.split(' '); let line = ''; let ly = y + 58;
  for (const wd of words) {
    const test = line ? line + ' ' + wd : wd;
    if (ctx.measureText(test).width > w - 70 && line) { ctx.fillText(line, x + 32, ly); line = wd; ly += 34; } else line = test;
  }
  ctx.fillText(line, x + 32, ly);
  if (shown >= text.length) {
    ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.5;
    drawBow(ctx, x + w - 40, y + h - 30, 0.7, '#e8203f', 0);
    ctx.globalAlpha = 1;
  }
  if (hint) { ctx.font = font(13); ctx.fillStyle = '#9a7a8a'; ctx.textAlign = 'right'; ctx.fillText(hint, x + w - 70, y + h - 14); }
  ctx.restore();
}

// ---------- Particles ----------
const WORDS = ['BONK!', 'PECK!', 'SLAP!', 'HONK!', 'POW!', 'WHAM!'];
const HIT_WORDS = { projectile: 'HONK!', honk: 'HONK!!', assist: 'SCRATCH!', assist_drop: 'MEOW!!', hairball: 'EWW!', jasper: '♪ OUCH ♪', dive: 'DIVE BOMB!', sweep: 'SWEEP!', overhead: 'SLAM!', throw: 'YEET!' };
export function spawnHit(parts, x, y, heavy, blocked, kind) {
  // a short, sharp impact flash + shockwave ring read better than particles alone
  parts.push({ type: 'burst', x, y, vx: 0, vy: 0, life: heavy ? 0.16 : 0.12, t: 0, size: blocked ? 34 : heavy ? 74 : 50, color: blocked ? '#bfe3f2' : '#fff6c9', rot: Math.random() * 3 });
  parts.push({ type: 'ring', x, y, vx: 0, vy: 0, life: heavy ? 0.32 : 0.24, t: 0, size: blocked ? 46 : heavy ? 96 : 64, color: blocked ? '#7fd0ff' : heavy ? '#ffd166' : '#ffffff' });
  const n = blocked ? 5 : heavy ? 14 : 8;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * (heavy ? 380 : 240);
    parts.push({ type: blocked ? 'spark' : Math.random() < 0.4 ? 'heart' : 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0.5 + Math.random() * 0.3, t: 0, size: 6 + Math.random() * 6, color: blocked ? '#bfe3f2' : ['#ff5c8a', '#ffd166', '#fff', '#ff9f1c'][i % 4] });
  }
  if (!blocked && kind !== 'super') {
    const word = HIT_WORDS[kind] || WORDS[Math.floor(Math.random() * WORDS.length)];
    parts.push({ type: 'word', text: word, x: x + (Math.random() - 0.5) * 40, y: y - 30, vx: 0, vy: -60, life: 0.7, t: 0, size: heavy ? 40 : 30, color: '#ffd166' });
  }
}
export function spawnConfetti(parts, n = 80) {
  for (let i = 0; i < n; i++) {
    parts.push({ type: Math.random() < 0.3 ? 'heart' : 'rect', x: Math.random() * 960, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 80, vy: 80 + Math.random() * 120, life: 4, t: 0, size: 6 + Math.random() * 6, color: ['#ff5c8a', '#ffd166', '#4aa3ff', '#7bd389', '#fff', '#e8203f'][i % 6], rot: Math.random() * 6 });
  }
}
export function spawnDust(parts, x, y, n = 6, dir = 0) {
  for (let i = 0; i < n; i++) {
    const s = i / Math.max(1, n - 1) - 0.5;
    parts.push({ type: 'dust', x: x + s * 50, y: y - 4, vx: (dir || Math.sign(s) || 1) * (40 + Math.random() * 90) * (dir ? 1 : Math.abs(s) * 2 + 0.3), vy: -20 - Math.random() * 40, life: 0.35 + Math.random() * 0.2, t: 0, size: 7 + Math.random() * 6, color: 'rgba(235,225,240,0.8)' });
  }
}
export function updateParts(parts, dt) {
  for (const p of parts) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.type === 'dust') { p.vx *= Math.pow(0.02, dt); p.vy *= Math.pow(0.05, dt); }
    if (p.type === 'star' || p.type === 'heart' || p.type === 'spark') { p.vy += 500 * dt; p.vx *= 0.97; }
    if (p.type === 'rect') p.rot += dt * 6;
  }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t >= parts[i].life) parts.splice(i, 1);
}
export function drawParts(ctx, parts) {
  for (const p of parts) {
    const a = 1 - p.t / p.life;
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = p.color;
    if (p.type === 'burst') {
      const k = p.t / p.life, r = p.size * (0.55 + k * 0.6);
      ctx.globalAlpha = 1 - k * k; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.beginPath(); for (let i = 0; i < 16; i++) { const rr2 = i % 2 ? r * 0.38 : r * (i % 4 ? 0.8 : 1); const an = i * Math.PI / 8; ctx.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2); } ctx.closePath();
      ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    }
    else if (p.type === 'ring') { const k = p.t / p.life; ctx.globalAlpha = 1 - k; ctx.strokeStyle = p.color; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.3 + ease3(k) * 0.7), 0, Math.PI * 2); ctx.stroke(); }
    else if (p.type === 'dust') { const k = p.t / p.life; ctx.globalAlpha = 0.7 * (1 - k); ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + k * 0.9), 0, Math.PI * 2); ctx.fill(); }
    else if (p.type === 'word') { const k = p.t / p.life, s = 1 + 0.55 * Math.max(0, 1 - p.t * 9) - Math.max(0, 0.08 - p.t) * 4; ctx.globalAlpha = k < 0.6 ? 1 : Math.max(0, (1 - k) / 0.4); ctx.translate(p.x, p.y); ctx.scale(s, s); outlined(ctx, p.text, 0, 0, p.size, p.color, INK, 'center', 7); }
    else if (p.type === 'heart') heart(ctx, p.x, p.y, p.size);
    else if (p.type === 'rect') { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

function ease3(x) { return 1 - (1 - x) * (1 - x) * (1 - x); }
