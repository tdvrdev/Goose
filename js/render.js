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

function bar(ctx, x, y, w, h, frac, ghost, color, flip) {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(20,10,30,0.75)'; ctx.fill();
  const gw = Math.max(0, Math.min(1, ghost)) * (w - 6), fw = Math.max(0, Math.min(1, frac)) * (w - 6);
  ctx.fillStyle = '#ffd166';
  if (gw > 0) { rr(ctx, flip ? x + w - 3 - gw : x + 3, y + 3, gw, h - 6, (h - 6) / 2); ctx.fill(); }
  ctx.fillStyle = color;
  if (fw > 0) { rr(ctx, flip ? x + w - 3 - fw : x + 3, y + 3, fw, h - 6, (h - 6) / 2); ctx.fill(); }
  rr(ctx, x, y, w, h, h / 2); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
}

export function drawHUD(ctx, m, ghost, t, opts = {}) {
  const { p1, p2 } = m;
  bar(ctx, 30, 22, 370, 26, p1.hp / p1.maxHp, ghost[0], opts.silly ? '#ff2d7a' : '#ff5c8a', false);
  bar(ctx, 560, 22, 370, 26, p2.hp / p2.maxHp, ghost[1], '#9b6bff', true);
  outlined(ctx, opts.p1Name || 'Silly Goose', 34, 72, 20, '#fff', INK, 'left', 5);
  outlined(ctx, p2.name, 926, 72, 20, '#fff', INK, 'right', 5);
  // round pips
  for (let i = 0; i < m.roundsToWin; i++) {
    pip(ctx, 380 - i * 22, 66, i < m.wins[0]);
    pip(ctx, 580 + i * 22, 66, i < m.wins[1]);
  }
  // timer
  rr(ctx, 440, 14, 80, 50, 14); ctx.fillStyle = 'rgba(20,10,30,0.8)'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
  outlined(ctx, opts.infinite ? '∞' : String(Math.ceil(m.timer)), 480, 52, 32, '#ffd166', INK, 'center', 4);
  // meters
  meter(ctx, 30, 500, p1.meter, t, false);
  meter(ctx, 730, 500, p2.meter, t, true);
  if (p1.meter >= 100) outlined(ctx, opts.touch ? 'SUPER! hold SLAP + tap HONK' : 'SUPER READY! HEAVY + SPECIAL', 32, 492, 14, '#ffd166', INK, 'left', 4);
}

function pip(ctx, x, y, on) {
  ctx.save(); ctx.fillStyle = on ? '#ff5c8a' : 'rgba(255,255,255,0.35)'; heart(ctx, x, y, 9); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}

function meter(ctx, x, y, v, t, flip) {
  const w = 200, h = 16;
  rr(ctx, x, y, w, h, 8); ctx.fillStyle = 'rgba(20,10,30,0.7)'; ctx.fill();
  const fw = (v / 100) * (w - 4);
  if (fw > 0) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#ffd166'); g.addColorStop(1, v >= 100 ? `hsl(${(t * 300) % 360},90%,65%)` : '#ff9f1c');
    rr(ctx, flip ? x + w - 2 - fw : x + 2, y + 2, fw, h - 4, 6); ctx.fillStyle = g; ctx.fill();
  }
  rr(ctx, x, y, w, h, 8); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
}

export function banner(ctx, text, t, color = '#ff5c8a', size = 84, y = 270) {
  const s = Math.min(1, t * 6);
  const scale = 1 + (1 - s) * 1.5;
  ctx.save(); ctx.translate(480, y); ctx.scale(scale, scale); ctx.globalAlpha = s;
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
export function spawnHit(parts, x, y, heavy, blocked, kind) {
  const n = blocked ? 5 : heavy ? 16 : 10;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 120 + Math.random() * (heavy ? 380 : 240);
    parts.push({ type: blocked ? 'spark' : Math.random() < 0.4 ? 'heart' : 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0.5 + Math.random() * 0.3, t: 0, size: 6 + Math.random() * 6, color: blocked ? '#bfe3f2' : ['#ff5c8a', '#ffd166', '#fff', '#ff9f1c'][i % 4] });
  }
  if (!blocked && kind !== 'super') {
    const word = kind === 'projectile' ? 'HONK!' : kind === 'assist' ? 'SCRATCH!' : kind === 'jasper' ? '♪ OUCH ♪' : kind === 'dive' ? 'DIVE BOMB!' : WORDS[Math.floor(Math.random() * WORDS.length)];
    parts.push({ type: 'word', text: word, x: x + (Math.random() - 0.5) * 40, y: y - 30, vx: 0, vy: -60, life: 0.7, t: 0, size: heavy ? 40 : 30, color: '#ffd166' });
  }
}
export function spawnConfetti(parts, n = 80) {
  for (let i = 0; i < n; i++) {
    parts.push({ type: Math.random() < 0.3 ? 'heart' : 'rect', x: Math.random() * 960, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 80, vy: 80 + Math.random() * 120, life: 4, t: 0, size: 6 + Math.random() * 6, color: ['#ff5c8a', '#ffd166', '#4aa3ff', '#7bd389', '#fff', '#e8203f'][i % 6], rot: Math.random() * 6 });
  }
}
export function updateParts(parts, dt) {
  for (const p of parts) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.type === 'star' || p.type === 'heart' || p.type === 'spark') { p.vy += 500 * dt; p.vx *= 0.97; }
    if (p.type === 'rect') p.rot += dt * 6;
  }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t >= parts[i].life) parts.splice(i, 1);
}
export function drawParts(ctx, parts) {
  for (const p of parts) {
    const a = 1 - p.t / p.life;
    ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = p.color;
    if (p.type === 'word') { const s = 1 + Math.min(1, p.t * 10) * 0.2; ctx.translate(p.x, p.y); ctx.scale(s, s); outlined(ctx, p.text, 0, 0, p.size, p.color, INK, 'center', 7); }
    else if (p.type === 'heart') heart(ctx, p.x, p.y, p.size);
    else if (p.type === 'rect') { ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
