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
    const dx = 250, dy = 430;
    ctx.save(); ctx.translate(dx, dy); ctx.scale(0.55, 0.55);
    ctx.fillStyle = '#2b2b3d'; ctx.fillRect(-18, -150, 36, 80); ctx.fillStyle = '#3a3a52'; ctx.fillRect(-14, -70, 12, 70); ctx.fillRect(2, -70, 12, 70);
    ctx.fillStyle = '#8d5a3b'; ctx.beginPath(); ctx.arc(0, -172, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-22, -196, 44, 10);
    ctx.fillStyle = '#ffd166'; ctx.fillRect(10, -130, 16, 10);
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

const STAGES = { groningen, bucket, uni, hospital, edge, void: voidStage, home };

export function drawStage(ctx, id, t, extra) {
  (STAGES[id] || home)(ctx, t, extra);
}
