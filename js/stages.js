// Stage backgrounds, 960x540, ground line at y=470.
import { GROUND, drawBow } from './art.js';
const W = 960, H = 540;
const INK = '#2a1f2d';

function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function floor(ctx, color, line) {
  ctx.fillStyle = color; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
}
function stars(ctx, t, n = 60, seed = 7) {
  for (let i = 0; i < n; i++) {
    const x = (i * 97 * seed) % W, y = (i * 53 * seed) % 260;
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i));
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}
function text(ctx, s, x, y, size, color, align = 'center', font = 'Fredoka') {
  ctx.font = `bold ${size}px ${font}, system-ui, sans-serif`; ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(s, x, y);
}

function groningen(ctx, t) {
  sky(ctx, ['#0b1340', '#2a2370', '#6b3f8c']);
  stars(ctx, t);
  // moon
  ctx.fillStyle = '#fff6d5'; ctx.beginPath(); ctx.arc(820, 80, 34, 0, Math.PI * 2); ctx.fill();
  // tower (Groningen's famous church tower, simplified)
  ctx.fillStyle = '#1b1640';
  const tx = 180;
  ctx.fillRect(tx - 30, 170, 60, 260); ctx.fillRect(tx - 24, 120, 48, 60); ctx.fillRect(tx - 18, 80, 36, 50);
  ctx.beginPath(); ctx.moveTo(tx - 14, 82); ctx.lineTo(tx, 30); ctx.lineTo(tx + 14, 82); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(tx, 150, 10, 0, Math.PI * 2); ctx.fill();
  // canal houses with stepped gables
  const cols = ['#3b2f6e', '#4a3a7a', '#2f2a5e', '#55407f', '#3f3470'];
  for (let i = 0; i < 9; i++) {
    const x = 260 + i * 78, w = 72, h = 150 + ((i * 37) % 60), top = 430 - h;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x, top + 30);
    for (let s = 0; s < 3; s++) { ctx.lineTo(x + 8 + s * 8, top + 30 - s * 10); ctx.lineTo(x + 8 + s * 8, top + 20 - s * 10); }
    ctx.lineTo(x + w - 32, top - 6); ctx.lineTo(x + w - 32, top - 10 + 0);
    for (let s = 2; s >= 0; s--) { ctx.lineTo(x + w - 8 - s * 8, top + 20 - s * 10); ctx.lineTo(x + w - 8 - s * 8, top + 30 - s * 10); }
    ctx.lineTo(x + w, top + 30); ctx.lineTo(x + w, 430); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) if ((i + r + c) % 3) ctx.fillRect(x + 14 + c * 28, top + 50 + r * 34, 14, 20);
  }
  // canal
  ctx.fillStyle = '#16204d'; ctx.fillRect(0, 430, W, 40);
  ctx.strokeStyle = 'rgba(255,217,138,0.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const x = (i * 71 + t * 20) % W; ctx.beginPath(); ctx.moveTo(x, 445 + (i % 3) * 7); ctx.lineTo(x + 24, 445 + (i % 3) * 7); ctx.stroke(); }
  // bikes on the quay
  for (const bx of [640, 700, 890]) {
    ctx.strokeStyle = '#0d0b26'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, 418, 11, 0, Math.PI * 2); ctx.arc(bx + 34, 418, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, 418); ctx.lineTo(bx + 14, 400); ctx.lineTo(bx + 34, 418); ctx.moveTo(bx + 14, 400); ctx.lineTo(bx + 30, 400); ctx.stroke();
  }
  // street lamps
  for (const lx of [90, 560]) {
    ctx.fillStyle = '#0d0b26'; ctx.fillRect(lx - 3, 330, 6, 100);
    const g = ctx.createRadialGradient(lx, 330, 2, lx, 330, 60); g.addColorStop(0, 'rgba(255,217,138,0.8)'); g.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, 330, 60, 0, Math.PI * 2); ctx.fill();
  }
  // cobblestones
  floor(ctx, '#3a3352', '#1e1a33');
  ctx.fillStyle = '#463e63';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 30; c++) ctx.fillRect(c * 34 + (r % 2) * 17, GROUND + 8 + r * 17, 28, 12);
}

function bucket(ctx, t) {
  // striped wall
  ctx.fillStyle = '#fff4ec'; ctx.fillRect(0, 0, W, GROUND);
  ctx.fillStyle = '#e63946'; for (let x = 0; x < W; x += 60) ctx.fillRect(x, 0, 30, 250);
  // menu board
  ctx.fillStyle = '#2a1f2d'; ctx.fillRect(250, 90, 460, 150);
  text(ctx, 'BUCKET PALACE', 480, 138, 40, '#ffd166');
  text(ctx, '10 PC BUCKET ..... 1 GOOSE HUG', 480, 175, 18, '#fff');
  text(ctx, 'EXTRA CRISPY ..... YES PLEASE', 480, 200, 18, '#fff');
  text(ctx, 'NATHAN MENU ..... (nothing)', 480, 225, 18, '#9b9b9b');
  // giant bucket sign
  for (const [bx, s] of [[120, 1], [840, 1]]) {
    ctx.save(); ctx.translate(bx, 150 + Math.sin(t * 2 + bx) * 4); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(-50, -50); ctx.lineTo(50, -50); ctx.lineTo(38, 60); ctx.lineTo(-38, 60); ctx.closePath();
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#e63946'; for (let i = -60; i < 60; i += 22) ctx.fillRect(i, -50, 11, 120); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#c97b2b'; ctx.beginPath(); ctx.ellipse(-30 + i * 20, -56, 14, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
  // counter
  ctx.fillStyle = '#b5323c'; ctx.fillRect(0, 300, W, 130); ctx.fillStyle = '#d9d0c7'; ctx.fillRect(0, 290, W, 16);
  ctx.fillStyle = '#7a1f28'; for (let x = 20; x < W; x += 120) ctx.fillRect(x, 320, 80, 90);
  // tiled floor
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 430, W, H - 430);
  ctx.fillStyle = '#2a1f2d';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 32; c++) if ((r + c) % 2) ctx.fillRect(c * 30, 430 + r * 20, 30, 20);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
}

function uni(ctx, t) {
  sky(ctx, ['#f3e3c3', '#e9d2a6']);
  // chalkboard
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(180, 40, 600, 250);
  ctx.fillStyle = '#244236'; ctx.fillRect(194, 54, 572, 222);
  ctx.strokeStyle = '#f5f5f5'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(240, 80); ctx.lineTo(240, 250); ctx.lineTo(500, 250); ctx.stroke();
  ctx.strokeStyle = '#ff9aa2'; ctx.beginPath(); ctx.moveTo(260, 100); ctx.lineTo(480, 235); ctx.stroke();
  ctx.strokeStyle = '#9ad1ff'; ctx.beginPath(); ctx.moveTo(260, 235); ctx.lineTo(480, 100); ctx.stroke();
  text(ctx, 'D', 488, 240, 18, '#ff9aa2'); text(ctx, 'S', 488, 104, 18, '#9ad1ff');
  text(ctx, 'ECON 101', 640, 100, 30, '#f5f5f5', 'center', 'Caveat');
  text(ctx, 'Love = Supply of hugs', 640, 150, 22, '#f5f5f5', 'center', 'Caveat');
  text(ctx, 'x Demand for snacks', 640, 180, 22, '#f5f5f5', 'center', 'Caveat');
  text(ctx, 'EXAM TODAY!!', 640, 230, 26, '#ffd166', 'center', 'Caveat');
  // windows
  for (const wx of [40, 840]) { ctx.fillStyle = '#bfe3f2'; ctx.fillRect(wx, 60, 90, 180); ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 8; ctx.strokeRect(wx, 60, 90, 180); ctx.beginPath(); ctx.moveTo(wx + 45, 60); ctx.lineTo(wx + 45, 240); ctx.stroke(); }
  // desks
  ctx.fillStyle = '#a7774a';
  for (let i = 0; i < 6; i++) { ctx.fillRect(40 + i * 160, 340, 120, 16); ctx.fillRect(50 + i * 160, 356, 8, 74); ctx.fillRect(150 + i * 160, 356, 8, 74); }
  floor(ctx, '#b5835a', '#6b4a2b');
  ctx.strokeStyle = '#9c6f49'; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 70) { ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 40, H); ctx.stroke(); }
}

function hospital(ctx, t, extra) {
  sky(ctx, ['#d7eef0', '#bfe0e4']);
  // windows with rain
  for (const wx of [60, 380, 700]) {
    ctx.fillStyle = '#5d7b93'; ctx.fillRect(wx, 60, 200, 150);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 18; i++) { const x = wx + ((i * 23 + t * 40) % 200), y = 60 + ((i * 41 + t * 260) % 150); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke(); }
    ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 8; ctx.strokeRect(wx, 60, 200, 150);
  }
  ctx.fillStyle = '#2f7fa8'; ctx.fillRect(330, 222, 300, 36);
  text(ctx, 'DRAMA HOSPITAL', 480, 250, 26, '#fff');
  // curtain + bed
  ctx.fillStyle = '#9fd3c7'; for (let i = 0; i < 6; i++) ctx.fillRect(40 + i * 22, 250, 18, 180);
  ctx.fillStyle = '#fff'; ctx.fillRect(700, 360, 200, 30); ctx.fillStyle = '#9aa'; ctx.fillRect(700, 390, 8, 40); ctx.fillRect(892, 390, 8, 40);
  // heart monitor
  ctx.fillStyle = '#123'; ctx.fillRect(560, 280, 110, 70);
  ctx.strokeStyle = '#4cff8a'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 100; i++) { const x = 565 + i, ph = (i + t * 60) % 40; const y = 315 - (ph > 18 && ph < 22 ? 22 : ph > 22 && ph < 25 ? -12 : 0); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  floor(ctx, '#e6eef0', '#9fb3b8');
  ctx.fillStyle = '#d3dde0'; for (let c = 0; c < 20; c++) ctx.fillRect(c * 60, GROUND + 10, 58, 2);
  // detective sidekick in the background
  if (extra && extra.detective) {
    const dx = 470, dy = 432;
    ctx.save(); ctx.translate(dx, dy); ctx.scale(0.6, 0.6);
    drawDetective(ctx, t);
    ctx.restore();
  }
}

function edge(ctx, t) {
  sky(ctx, ['#ff9ec4', '#b48ead', '#6b6b7b', '#2d2d3a']);
  // crumbling floating rocks
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 140, y = 150 + Math.sin(t + i) * 12 + (i % 3) * 50;
    ctx.fillStyle = i % 2 ? '#5a5466' : '#6c6478';
    ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x + 30, y - 6); ctx.lineTo(x + 18, y + 24); ctx.lineTo(x - 12, y + 30); ctx.closePath(); ctx.fill();
  }
  // a door to the void
  ctx.fillStyle = '#120a1c'; ctx.beginPath(); ctx.moveTo(800, 470); ctx.lineTo(800, 300); ctx.quadraticCurveTo(850, 240, 900, 300); ctx.lineTo(900, 470); ctx.fill();
  ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.globalAlpha = 0.5 + Math.sin(t * 3) * 0.3; text(ctx, 'N', 850, 380, 46, '#9b6bff'); ctx.globalAlpha = 1;
  floor(ctx, '#4a4458', '#2a2433');
  ctx.fillStyle = '#2a2433';
  for (let i = 0; i < 10; i++) { const x = i * 100 + 20; ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x + 14, GROUND + 22); ctx.lineTo(x + 4, GROUND + 40); ctx.stroke(); }
}

function voidStage(ctx, t, extra) {
  sky(ctx, ['#05020a', '#150a26', '#2b1450']);
  // swirl
  ctx.save(); ctx.translate(480, 220);
  for (let i = 0; i < 60; i++) {
    const a = i * 0.35 + t * 0.6, r = i * 6;
    ctx.fillStyle = `rgba(155,107,255,${0.05 + (i % 5) * 0.03})`;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r * 0.5, 6 + i * 0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // floating stolen stuff (greyed until returned)
  const items = extra && extra.returned ? 1 : 0;
  const things = [
    (x, y) => { ctx.beginPath(); ctx.moveTo(x - 22, y - 20); ctx.lineTo(x + 22, y - 20); ctx.lineTo(x + 16, y + 22); ctx.lineTo(x - 16, y + 22); ctx.closePath(); ctx.fillStyle = items ? '#e63946' : '#555'; ctx.fill(); },
    (x, y) => drawBow(ctx, x, y, 1, items ? '#e8203f' : '#666', Math.sin(t) * 0.3),
    (x, y) => { ctx.fillStyle = items ? '#9aa0b5' : '#4a4a4a'; ctx.fillRect(x - 18, y - 22, 36, 12); ctx.fillRect(x - 18, y - 12, 15, 34); ctx.fillRect(x + 3, y - 12, 15, 34); },
  ];
  things.forEach((fn, i) => fn(140 + i * 340, 110 + Math.sin(t * 1.3 + i * 2) * 16));
  // grid floor
  ctx.fillStyle = '#0a0412'; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.strokeStyle = 'rgba(155,107,255,0.6)'; ctx.lineWidth = 1.5;
  for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(480 + i * 40, GROUND); ctx.lineTo(480 + i * 140, H); ctx.stroke(); }
  for (let r = 0; r < 4; r++) { const y = GROUND + 6 + r * r * 6 + ((t * 20) % 6); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GROUND); ctx.lineTo(W, GROUND); ctx.stroke();
}

function home(ctx, t) {
  // soft pink title / ending backdrop with bows and hearts
  sky(ctx, ['#ffe1ec', '#ffc2d6', '#ffb0c8']);
  for (let i = 0; i < 18; i++) {
    const x = (i * 131) % W, y = (i * 71 + t * 25) % (H + 40) - 20;
    if (i % 2) drawBow(ctx, x, y, 0.7, 'rgba(232,32,63,0.35)', Math.sin(t + i) * 0.4);
    else { ctx.fillStyle = 'rgba(255,92,138,0.3)'; heart(ctx, x, y, 10); }
  }
  floor(ctx, '#ff9bbb', '#e86b93');
}

export function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.4, x, y - s * 0.5);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s * 0.9);
  ctx.fill();
}


// ---------- Extra detail layers, drawn over each base stage ----------
function snow(ctx, t, n = 70) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < n; i++) {
    const x = ((i * 137.5) % W + Math.sin(t + i) * 18 + t * 12) % W;
    const y = (i * 61 + t * (28 + (i % 5) * 9)) % (GROUND + 20);
    ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
}
function fairyLights(ctx, x1, x2, y, sag, t, n = 18) {
  ctx.strokeStyle = '#1a1433'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const k = i / 40; const x = x1 + (x2 - x1) * k; const yy = y + Math.sin(k * Math.PI) * sag; i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }
  ctx.stroke();
  const cols = ['#ff5c8a', '#ffd166', '#7bd389', '#4aa3ff', '#ffffff'];
  for (let i = 1; i < n; i++) {
    const k = i / n; const x = x1 + (x2 - x1) * k; const yy = y + Math.sin(k * Math.PI) * sag + 5;
    const on = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7);
    ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = on;
    ctx.beginPath(); ctx.arc(x, yy, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = on * 0.25; ctx.beginPath(); ctx.arc(x, yy, 9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function vignette(ctx, strength = 0.35) {
  const g = ctx.createRadialGradient(480, 300, 250, 480, 300, 620);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

const DETAILS = {
  groningen(ctx, t) {
    // doors and steps on the canal houses
    for (let i = 0; i < 9; i++) {
      const x = 260 + i * 78;
      ctx.fillStyle = ['#2a1f4f', '#5a2a3a', '#1f3a4f'][i % 3]; ctx.fillRect(x + 28, 398, 16, 32);
      ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x + 36, 398, 8, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#2a2448'; ctx.fillRect(x + 24, 428, 24, 4);
    }
    // moored boat with a little light
    ctx.save(); ctx.translate(430 + Math.sin(t * 0.8) * 3, 446 + Math.sin(t * 1.3) * 1.5);
    ctx.fillStyle = '#5a3a2a'; ctx.beginPath(); ctx.moveTo(-60, -8); ctx.lineTo(60, -8); ctx.lineTo(48, 8); ctx.lineTo(-48, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e0d0'; ctx.fillRect(-20, -22, 36, 14); ctx.fillStyle = '#ffd98a'; ctx.fillRect(-14, -18, 8, 7); ctx.fillRect(2, -18, 8, 7);
    ctx.restore();
    // bare trees wrapped in lights
    for (const tx of [40, 600]) {
      ctx.strokeStyle = '#120e26'; ctx.lineCap = 'round';
      ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(tx, 432); ctx.lineTo(tx, 330); ctx.stroke();
      ctx.lineWidth = 4;
      for (const [a, l] of [[-0.6, 50], [0.5, 46], [-0.2, 60], [0.9, 34], [-1.1, 36]]) { ctx.beginPath(); ctx.moveTo(tx, 360); ctx.lineTo(tx + Math.sin(a) * l, 360 - Math.cos(a) * l); ctx.stroke(); }
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#ffd166' : '#ff9ec4'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i); ctx.beginPath(); ctx.arc(tx + Math.sin(i * 2.3) * 34, 320 + (i * 13) % 50, 2.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    fairyLights(ctx, 240, 960, 236, 40, t);
    fairyLights(ctx, 0, 250, 300, 26, t + 1, 9);
    // reflections of the windows in the canal
    ctx.fillStyle = 'rgba(255,217,138,0.18)';
    for (let i = 0; i < 9; i++) ctx.fillRect(260 + i * 78 + 14 + Math.sin(t * 2 + i) * 2, 434, 14, 30);
    snow(ctx, t);
    vignette(ctx, 0.4);
  },
  bucket(ctx, t) {
    // pendant lamps
    for (const lx of [200, 480, 760]) {
      ctx.strokeStyle = '#2a1f2d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 44); ctx.stroke();
      ctx.fillStyle = '#2a1f2d'; ctx.beginPath(); ctx.moveTo(lx - 22, 64); ctx.lineTo(lx + 22, 64); ctx.lineTo(lx + 10, 44); ctx.lineTo(lx - 10, 44); ctx.closePath(); ctx.fill();
      const g = ctx.createRadialGradient(lx, 66, 2, lx, 66, 90); g.addColorStop(0, 'rgba(255,230,160,0.55)'); g.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, 66, 90, 0, Math.PI * 2); ctx.fill();
    }
    // neon sign
    ctx.save(); ctx.shadowColor = '#ff4fa3'; ctx.shadowBlur = 14 + Math.sin(t * 8) * 4;
    ctx.font = 'bold 24px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = (t % 4) > 3.85 ? '#7a2a4a' : '#ff8fc8';
    ctx.fillText('OPEN 24/7', 480, 272); ctx.restore();
    // trays, cups and fries on the counter
    for (const cx of [90, 330, 640, 880]) {
      ctx.fillStyle = '#c94b4b'; ctx.fillRect(cx - 34, 286, 68, 6);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(cx - 24, 286); ctx.lineTo(cx - 10, 286); ctx.lineTo(cx - 12, 258); ctx.lineTo(cx - 22, 258); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e63946'; ctx.fillRect(cx - 22, 268, 10, 6);
      ctx.strokeStyle = '#2a1f2d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 16, 258); ctx.lineTo(cx - 12, 246); ctx.stroke();
      ctx.fillStyle = '#ffd166'; for (let i = 0; i < 5; i++) ctx.fillRect(cx + 2 + i * 4, 256 - (i % 2) * 5, 3, 18);
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(cx, 286); ctx.lineTo(cx + 26, 286); ctx.lineTo(cx + 28, 266); ctx.lineTo(cx - 2, 266); ctx.closePath(); ctx.fill();
    }
    // cash register
    ctx.fillStyle = '#3a3a48'; ctx.fillRect(700, 250, 60, 40); ctx.fillStyle = '#4cff8a'; ctx.fillRect(710, 256, 40, 10);
    vignette(ctx, 0.2);
  },
  uni(ctx, t) {
    // bookshelves
    for (const bx of [20, 820]) {
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(bx, 250, 120, 80);
      const cols = ['#c0392b', '#2e86de', '#27ae60', '#f39c12', '#8e44ad', '#16a085'];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { ctx.fillStyle = cols[(i + r * 3) % cols.length]; ctx.fillRect(bx + 6 + i * 9, 256 + r * 38, 7, 30 - (i % 3) * 3); }
    }
    // students' heads behind the desks, one asleep
    for (let i = 0; i < 6; i++) {
      const hx = 100 + i * 160, hy = 326;
      ctx.fillStyle = ['#3b2416', '#1b1b1b', '#c98b3b', '#5a3a2a', '#e8c070', '#2a1f2d'][i];
      ctx.beginPath(); ctx.arc(hx, hy, 15, Math.PI, 0); ctx.fill();
      if (i === 3) { ctx.font = 'bold 16px Fredoka, system-ui, sans-serif'; ctx.fillStyle = '#5a4a5a'; ctx.textAlign = 'center'; ctx.fillText('z', hx + 18 + Math.sin(t * 2) * 3, hy - 18 - ((t * 10) % 12)); ctx.fillText('Z', hx + 28, hy - 34 - ((t * 10) % 12)); }
    }
    // laptops and coffee on desks
    for (let i = 0; i < 6; i++) {
      const dx = 60 + i * 160;
      ctx.fillStyle = '#9aa0b5'; ctx.fillRect(dx + 10, 328, 34, 12); ctx.fillStyle = '#cfe8ff'; ctx.fillRect(dx + 13, 330, 28, 8);
      ctx.fillStyle = '#fff'; ctx.fillRect(dx + 70, 330, 10, 10); ctx.fillStyle = '#6b4a2b'; ctx.fillRect(dx + 70, 330, 10, 3);
    }
    // paper planes
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.12 + i * 0.5) % 1;
      const x = -40 + k * 1040, y = 120 + i * 120 + Math.sin(k * 12) * 20;
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.cos(k * 12) * 0.2);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a1f2d'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-14, -8); ctx.lineTo(-8, 0); ctx.lineTo(-14, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    // wall clock
    vignette(ctx, 0.18);
  },
  hospital(ctx, t) {
    // ceiling light strips, one flickering
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i === 2 && (t % 2.3) < 0.15 ? '#9fb' : '#f4fffd'; ctx.fillRect(60 + i * 240, 0, 140, 8); }
    // OR door with a round window
    ctx.fillStyle = '#9fc8d0'; ctx.fillRect(232, 276, 90, 194); ctx.strokeStyle = '#6a8f99'; ctx.lineWidth = 4; ctx.strokeRect(232, 276, 90, 194);
    ctx.fillStyle = '#5d7b93'; ctx.beginPath(); ctx.arc(277, 316, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(253, 262, 48, 14); ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('OR 2', 277, 273);
    // IV stand and plant
    ctx.strokeStyle = '#8899a0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(690, 300); ctx.lineTo(690, 465); ctx.moveTo(672, 465); ctx.lineTo(708, 465); ctx.stroke();
    ctx.fillStyle = 'rgba(200,240,255,0.85)'; ctx.fillRect(680, 300, 20, 30); ctx.strokeStyle = '#6a8f99'; ctx.lineWidth = 2; ctx.strokeRect(680, 300, 20, 30);
    ctx.fillStyle = '#b5651d'; ctx.fillRect(918, 430, 28, 36);
    ctx.fillStyle = '#3c9a5f'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(932 + Math.sin(i * 1.3) * 14, 412 - i * 6, 7, 16, Math.sin(i * 1.3) * 0.6, 0, Math.PI * 2); ctx.fill(); }
    // pillow and blanket on the bed
    ctx.fillStyle = '#ffffff'; ctx.fillRect(710, 350, 50, 14); ctx.fillStyle = '#9fd3c7'; ctx.fillRect(760, 352, 140, 12);
    vignette(ctx, 0.15);
  },
  edge(ctx, t) {
    // clouds losing their colour
    for (let i = 0; i < 5; i++) {
      const x = ((i * 230 + t * 8) % 1100) - 80, y = 60 + (i % 2) * 40;
      ctx.fillStyle = i % 2 ? 'rgba(255,190,220,0.6)' : 'rgba(170,165,180,0.6)';
      ctx.beginPath(); ctx.ellipse(x, y, 70, 20, 0, 0, Math.PI * 2); ctx.ellipse(x + 40, y - 10, 40, 18, 0, 0, Math.PI * 2); ctx.fill();
    }
    // lightning every few seconds
    const ph = t % 5;
    if (ph < 0.12) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#e9dcff'; ctx.lineWidth = 3; ctx.beginPath(); let x = 620, y = 0; ctx.moveTo(x, y);
      for (let i = 0; i < 7; i++) { x += ((i * 37) % 50) - 25; y += 40; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // falling bits of ground
    for (let i = 0; i < 8; i++) {
      const k = (t * 0.35 + i / 8) % 1;
      ctx.fillStyle = '#4a4458'; ctx.save(); ctx.translate(60 + i * 115, GROUND + 10 + k * 80); ctx.rotate(k * 6); ctx.fillRect(-5, -5, 10, 8); ctx.restore();
    }
    // glowing cracks
    ctx.strokeStyle = 'rgba(155,107,255,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const x = 120 + i * 150; ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x + 12, GROUND + 14); ctx.lineTo(x + 2, GROUND + 30); ctx.stroke(); }
    vignette(ctx, 0.35);
  },
  void(ctx, t) {
    // distant twinkles
    for (let i = 0; i < 50; i++) { ctx.globalAlpha = 0.2 + 0.5 * Math.abs(Math.sin(t + i * 1.7)); ctx.fillStyle = '#c9b8ff'; ctx.fillRect((i * 173) % W, (i * 89) % 380, 2, 2); }
    ctx.globalAlpha = 1;
    // echoing whispers
    ctx.font = 'italic 600 18px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
    ['nothing', '...', 'nothing...', 'nothing at all'].forEach((w, i) => {
      const k = (t * 0.15 + i / 4) % 1;
      ctx.fillStyle = `rgba(155,107,255,${0.35 * Math.sin(k * Math.PI)})`;
      ctx.fillText(w, 150 + i * 220, 320 - k * 120);
    });
    // floor cracks glowing
    ctx.strokeStyle = `rgba(199,125,255,${0.5 + 0.3 * Math.sin(t * 3)})`; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const x = 100 + i * 190; ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.lineTo(x - 18, GROUND + 22); ctx.lineTo(x - 6, GROUND + 50); ctx.stroke(); }
    vignette(ctx, 0.5);
  },
};

const STAGES = { groningen, bucket, uni, hospital, edge, void: voidStage, home };

export function drawStage(ctx, id, t, extra) {
  (STAGES[id] || home)(ctx, t, extra);
  if (DETAILS[id]) DETAILS[id](ctx, t, extra);
}

// A background detective with big "cool cool cool" energy: suit, tie, badge, finger guns.
function drawDetective(ctx, t) {
  const INK = '#2a1f2d';
  const ln = (x1, y1, x2, y2, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const bob = Math.sin(t * 2.2) * 1.5;
  const lean = Math.sin(t * 0.9) * 0.04;
  // shadow
  ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, 0, 40, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // legs + shoes
  for (const [hx, fx] of [[-10, -12], [10, 12]]) {
    ln(hx, -78, fx, -10, 17, INK); ln(hx, -78, fx, -10, 13, '#2d3142');
  }
  for (const fx of [-12, 12]) {
    ctx.beginPath(); ctx.moveTo(fx - 9, -1); ctx.quadraticCurveTo(fx - 10, -13, fx - 1, -13); ctx.quadraticCurveTo(fx + 8, -12, fx + 19, -1); ctx.closePath();
    ctx.fillStyle = '#3b2416'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.save(); ctx.translate(0, -78); ctx.rotate(lean); ctx.translate(0, 78 - bob);
  // back arm with a coffee cup
  ln(-22, -142, -30, -110, 15, INK); ln(-22, -142, -30, -110, 11, '#2d3142');
  ln(-30, -110, -20, -96, 15, INK); ln(-30, -110, -20, -96, 11, '#2d3142');
  ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-26, -112); ctx.lineTo(-12, -112); ctx.lineTo(-14, -94); ctx.lineTo(-24, -94); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c97b2b'; ctx.fillRect(-25, -106, 12, 5);
  for (let i = 0; i < 2; i++) { const k = (t * 0.6 + i * 0.5) % 1; ctx.globalAlpha = 0.5 * (1 - k); ln(-20 + i * 4, -116 - k * 18, -18 + i * 4, -122 - k * 18, 2, '#fff'); }
  ctx.globalAlpha = 1;
  // shirt, tie, jacket
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-12, -150); ctx.lineTo(12, -150); ctx.lineTo(8, -84); ctx.lineTo(-8, -84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b02e3c'; ctx.beginPath(); ctx.moveTo(-3, -148); ctx.lineTo(3, -148); ctx.lineTo(5, -104); ctx.lineTo(0, -96); ctx.lineTo(-5, -104); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#353a50';
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sgn * 8, -152); ctx.lineTo(sgn * 26, -146); ctx.lineTo(sgn * 24, -80); ctx.lineTo(sgn * 6, -80); ctx.lineTo(sgn * 12, -112); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // belt + gold badge
  ctx.fillStyle = '#1e1e28'; ctx.fillRect(-20, -84, 40, 7);
  ctx.save(); ctx.translate(13, -84); ctx.fillStyle = '#ffd166'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 8, an = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  // front arm doing finger guns now and then
  const gun = (t % 5) > 3.6;
  const ux = 24, uy = -144;
  const ex = gun ? 40 : 30, ey = gun ? -124 : -112, hx = gun ? 58 : 26, hy = gun ? -128 : -88;
  ln(ux, uy, ex, ey, 15, INK); ln(ex, ey, hx, hy, 15, INK); ln(ux, uy, ex, ey, 11, '#353a50'); ln(ex, ey, hx, hy, 11, '#353a50');
  ln(hx - (gun ? 5 : 0), hy, hx, hy + (gun ? 0 : 3), 5, '#fff');
  ctx.fillStyle = '#7a4a2e'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx + (gun ? 3 : 0), hy + (gun ? 0 : 4), 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (gun) { ln(hx + 6, hy - 2, hx + 16, hy - 3, 3.5, '#7a4a2e'); ln(hx + 4, hy - 6, hx + 6, hy - 13, 3.5, '#7a4a2e'); }
  // neck + head
  ln(0, -150, 0, -160, 12, '#7a4a2e');
  ctx.fillStyle = '#7a4a2e'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(2, -178, 19, 21, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // ear
  ctx.beginPath(); ctx.ellipse(-16, -176, 4, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // short hair + beard shadow
  ctx.fillStyle = '#1b1410'; ctx.beginPath(); ctx.moveTo(-17, -184); ctx.quadraticCurveTo(-16, -202, 4, -201); ctx.quadraticCurveTo(22, -200, 21, -184); ctx.quadraticCurveTo(10, -194, -4, -192); ctx.quadraticCurveTo(-12, -190, -17, -184); ctx.fill();
  ctx.fillStyle = 'rgba(27,20,16,0.45)'; ctx.beginPath(); ctx.moveTo(-14, -172); ctx.quadraticCurveTo(-8, -156, 4, -157); ctx.quadraticCurveTo(16, -157, 20, -172); ctx.quadraticCurveTo(14, -164, 4, -164); ctx.quadraticCurveTo(-6, -164, -14, -172); ctx.fill();
  // eyes, brows, grin
  const blink = (t % 3.3) < 0.12;
  for (const ex2 of [-1, 11]) {
    if (blink) ln(ex2 - 2, -180, ex2 + 3, -180, 2, INK);
    else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex2, -180, 3.6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex2 + 1, -180, 2, 0, Math.PI * 2); ctx.fill(); }
    ln(ex2 - 4, -187 + (gun ? -2 : 0), ex2 + 4, -188 + (gun ? -3 : 0), 2.5, '#1b1410');
  }
  ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-3, -168); ctx.quadraticCurveTo(6, gun ? -158 : -162, 14, -169); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
