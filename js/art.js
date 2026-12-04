// Vector art for every character and projectile, drawn in code.
export const GROUND = 470;
let FACING = 1;
const INK = '#2a1f2d';

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }

function line(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function ellipse(ctx, x, y, rx, ry, fill, rot = 0, stroke = INK, lw = 3) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function rrect(ctx, x, y, w, h, r, fill, stroke = INK, lw = 3) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
export function drawBow(ctx, x, y, s, color = '#e8203f', rot = -0.25) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = color; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(d * 10, -16, d * 26, -14, d * 24, 0);
    ctx.bezierCurveTo(d * 26, 14, d * 10, 16, 0, 0);
    ctx.fill(); ctx.stroke();
  }
  ellipse(ctx, 0, 0, 6, 7, color, 0, INK, 2.5);
  ctx.restore();
}

// Animation pose derived from fighter state, shared by all characters.
export function poseOf(f) {
  const p = { reach: 0, heavy: 0, crouch: 0, tilt: 0, walk: 0, block: 0, ko: 0, win: 0, air: 0, cast: 0, super: 0 };
  const a = f.attack;
  if (a) {
    const phase = a.phase === 'startup' ? 0.35 : a.phase === 'active' ? 1 : 0.5;
    if (a.cast) p.cast = phase;
    else if (a.type === 'light' || a.type === 'air') p.reach = phase;
    else if (a.type === 'low') { p.reach = phase; p.crouch = 1; }
    else if (a.type === 'heavy') p.heavy = phase;
    else if (a.type === 'rush') { p.heavy = 0.8; p.reach = 0.6; }
    else if (a.type === 'super' || a.type === 'sillyality') { p.super = a.phase === 'startup' ? 0.5 : 1; }
  }
  if (f.state === 'crouch') p.crouch = 1;
  if (f.state === 'walk') p.walk = Math.sin(f.anim * 14);
  if (f.state === 'block' || f.state === 'blockstun') p.block = 1;
  if (f.state === 'hitstun') p.tilt = -0.35;
  if (f.state === 'ko') p.ko = clamp01(f.t * 3);
  if (f.state === 'victory') p.win = 1;
  if (!f.onGround) p.air = 1;
  return p;
}

// ---------- Goose (player, and Toerna) ----------
function drawGoose(ctx, f, p, t, look) {
  const bowColor = look.bow || '#e8203f';
  const body = look.body || '#ffffff';
  const bob = p.walk ? Math.abs(p.walk) * 3 : Math.sin(t * 3) * 1.5;
  const squash = p.crouch ? 0.72 : 1;

  // legs
  if (!p.ko) {
    const step = p.walk * 10;
    const legY = -30 * squash;
    line(ctx, -8, legY, -8 - step, p.air ? -10 : 0, 5, '#f39c32');
    line(ctx, 10, legY, 10 + step, p.air ? -10 : 0, 5, '#f39c32');
    ctx.fillStyle = '#f39c32';
    for (const [lx, sx] of [[-8 - step, -1], [10 + step, 1]]) {
      ctx.beginPath(); ctx.ellipse(lx + 6, p.air ? -8 : -2, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.save();
  ctx.translate(0, -bob);
  if (p.ko) { ctx.translate(0, -18); ctx.rotate(-Math.PI / 2 * p.ko); ctx.translate(0, 30); }
  ctx.rotate(p.tilt);

  // tail
  ctx.beginPath(); ctx.moveTo(-40, -62 * squash); ctx.lineTo(-62, -82 * squash); ctx.lineTo(-44, -48 * squash); ctx.closePath();
  ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  // body
  ellipse(ctx, 0, -58 * squash, 44, 30 * squash + 2, body);
  // belly blush
  ellipse(ctx, 14, -50 * squash, 18, 10, 'rgba(255,170,200,0.35)', 0, null);

  // neck + head
  const reach = p.reach * 38 + p.heavy * 10 + p.cast * 14;
  const headX = 30 + reach;
  const headY = (p.crouch ? -88 : -122) + p.reach * 22 + (p.win ? -6 : 0);
  ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(24, -66 * squash); ctx.quadraticCurveTo(28 + reach * 0.2, -95 * squash, headX, headY); ctx.stroke();
  ctx.strokeStyle = body; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(24, -66 * squash); ctx.quadraticCurveTo(28 + reach * 0.2, -95 * squash, headX, headY); ctx.stroke();

  // wing
  ctx.save();
  ctx.translate(-4, -62 * squash);
  let wingRot = 0.15;
  if (p.heavy) wingRot = -1.6 * p.heavy;
  if (p.block) wingRot = -1.1;
  if (p.win) wingRot = -2.2 + Math.sin(t * 12) * 0.3;
  if (p.super) wingRot = -2.4;
  ctx.rotate(wingRot);
  ctx.beginPath(); ctx.ellipse(18, 0, 30, 15, 0, 0, Math.PI * 2);
  ctx.fillStyle = look.wing || '#f3eef6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  line(ctx, 4, 2, 30, 6, 2, '#cfc6d6');
  ctx.restore();

  // head
  ellipse(ctx, headX, headY, 19, 18, body);
  // beak
  ctx.beginPath();
  const open = p.cast ? 8 : p.reach ? 4 : 0;
  ctx.moveTo(headX + 14, headY - 4); ctx.lineTo(headX + 36, headY + 1 - open * 0.3); ctx.lineTo(headX + 14, headY + 4);
  ctx.closePath(); ctx.fillStyle = '#ff9f1c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  if (open) {
    ctx.beginPath(); ctx.moveTo(headX + 14, headY + 4); ctx.lineTo(headX + 32, headY + 4 + open); ctx.lineTo(headX + 14, headY + 8);
    ctx.closePath(); ctx.fillStyle = '#ff9f1c'; ctx.fill(); ctx.stroke();
  }
  // eye
  if (p.ko || f.flash > 0) {
    line(ctx, headX + 1, headY - 9, headX + 9, headY - 1, 2.5, INK);
    line(ctx, headX + 9, headY - 9, headX + 1, headY - 1, 2.5, INK);
  } else if (look.spiral) {
    ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 18; i++) { const a = i * 0.7 + t * 6; const r = i * 0.45; ctx.lineTo(headX + 5 + Math.cos(a) * r, headY - 5 + Math.sin(a) * r); }
    ctx.stroke();
  } else {
    ellipse(ctx, headX + 5, headY - 5, 4.5, 5.5, INK, 0, null);
    ellipse(ctx, headX + 6.5, headY - 7, 1.6, 1.6, '#fff', 0, null);
  }
  // cheek
  ellipse(ctx, headX + 2, headY + 7, 5, 3, look.spiral ? 'rgba(160,160,160,0.5)' : 'rgba(255,120,160,0.6)', 0, null);
  // bow
  drawBow(ctx, headX - 8, headY - 18, 0.85, bowColor);
  ctx.restore();
}

// ---------- Humanoid base for the bosses ----------
function humanoid(ctx, f, p, t, o) {
  const H = o.h;
  const squash = p.crouch ? 0.75 : 1;
  const bob = p.walk ? Math.abs(p.walk) * 3 : Math.sin(t * 2.5) * 1.5;
  const step = p.walk * 14;
  const hipY = -H * 0.45 * squash;
  // legs
  if (!o.noLegs) {
    line(ctx, -10, hipY, -12 - step, 0, 13, INK); line(ctx, -10, hipY, -12 - step, 0, 9, o.legs);
    line(ctx, 10, hipY, 12 + step, 0, 13, INK); line(ctx, 10, hipY, 12 + step, 0, 9, o.legs);
    ellipse(ctx, -6 - step, -3, 12, 5, o.shoes || INK, 0, INK, 2);
    ellipse(ctx, 18 + step, -3, 12, 5, o.shoes || INK, 0, INK, 2);
  }
  ctx.save();
  ctx.translate(0, -bob);
  if (p.ko) { ctx.rotate(-Math.PI / 2 * p.ko); ctx.translate(H * 0.25 * p.ko, 0); }
  ctx.rotate(p.tilt);
  // back arm
  const shoulderY = -H * 0.78 * squash;
  const armLen = H * 0.32;
  const reach = Math.max(p.reach, p.heavy, p.cast, p.super);
  let a1 = lerp(1.3, 0.05, reach);
  if (p.block) a1 = -0.6;
  if (p.win) a1 = -1.2;
  if (o.zombie && !p.block) a1 = Math.min(a1, 0.15);
  const backArm = [Math.cos(a1) * armLen * 0.9, shoulderY + Math.sin(a1) * armLen * 0.9];
  line(ctx, -4, shoulderY, backArm[0] - 4, backArm[1], 12, INK); line(ctx, -4, shoulderY, backArm[0] - 4, backArm[1], 8, o.sleeve);
  ellipse(ctx, backArm[0] - 4, backArm[1], 6, 6, o.skin, 0, INK, 2);
  // torso
  o.torso(ctx, H, squash, t, p);
  // head
  const headY = shoulderY - H * 0.12 + p.reach * 6;
  o.head(ctx, 4 + p.reach * 8, headY, t, p, f);
  // front arm
  let a2 = lerp(1.2, -0.05, reach);
  if (p.block) a2 = -0.9;
  if (p.win) a2 = -1.6;
  if (o.zombie && !p.block) a2 = Math.min(a2, 0.0);
  const len2 = armLen * (1 + reach * 0.35);
  const hand = [6 + Math.cos(a2) * len2, shoulderY + Math.sin(a2) * len2];
  line(ctx, 6, shoulderY, hand[0], hand[1], 12, INK); line(ctx, 6, shoulderY, hand[0], hand[1], 8, o.sleeve);
  if (o.hand) o.hand(ctx, hand[0], hand[1], a2, t, p);
  else ellipse(ctx, hand[0], hand[1], 7, 7, o.skin, 0, INK, 2);
  ctx.restore();
}

function eyes(ctx, x, y, f, color = INK, glasses = false) {
  if (f.flash > 0 || f.state === 'ko') {
    for (const dx of [0, 12]) { line(ctx, x + dx - 3, y - 3, x + dx + 3, y + 3, 2, INK); line(ctx, x + dx + 3, y - 3, x + dx - 3, y + 3, 2, INK); }
    return;
  }
  ellipse(ctx, x, y, 2.6, 3.2, color, 0, null); ellipse(ctx, x + 12, y, 2.6, 3.2, color, 0, null);
  if (glasses) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.moveTo(x + 19, y); ctx.arc(x + 12, y, 7, 0, Math.PI * 2); ctx.moveTo(x + 7, y); ctx.lineTo(x + 5, y); ctx.stroke(); }
}

const LOOKS = {
  doomscroll: {
    h: 140, legs: '#56606b', sleeve: '#7d8f7a', skin: '#a8c49a', zombie: true,
    torso(ctx, H, s) { rrect(ctx, -24, -H * 0.82 * s, 48, H * 0.42 * s, 10, '#8a9a87'); line(ctx, -14, -H * 0.62 * s, 14, -H * 0.55 * s, 2, '#5c6b5a'); },
    head(ctx, x, y, t, p, f) {
      rrect(ctx, x - 22, y - 46, 44, 74, 9, '#1d1d24');
      const g = ctx.createLinearGradient(0, y - 40, 0, y + 22); g.addColorStop(0, '#ff4fa3'); g.addColorStop(1, '#4f7bff');
      rrect(ctx, x - 17, y - 40, 34, 62, 5, g, null);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 5, y - 18); ctx.lineTo(x + 8, y - 9); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill();
      const prog = (t * 0.4) % 1; rrect(ctx, x - 14, y + 14, 28, 3, 1, 'rgba(255,255,255,0.4)', null); rrect(ctx, x - 14, y + 14, 28 * prog, 3, 1, '#fff', null);
      if (f.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; line(ctx, x - 12, y - 30, x + 10, y + 10, 2, '#fff'); }
    },
  },
  crispy: {
    h: 145, legs: '#c9c3b8', sleeve: '#b8b2a6', skin: '#d4cec4', shoes: '#6b6b6b',
    torso(ctx, H, s) {
      const top = -H * 0.86 * s, bot = -H * 0.38 * s;
      ctx.save(); ctx.beginPath(); ctx.moveTo(-34, top); ctx.lineTo(34, top); ctx.lineTo(26, bot); ctx.lineTo(-26, bot); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
      ctx.fillStyle = '#d7263d'; for (let i = -40; i < 40; i += 16) ctx.fillRect(i, top, 8, bot - top);
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(-34, top); ctx.lineTo(34, top); ctx.lineTo(26, bot); ctx.lineTo(-26, bot); ctx.closePath(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      rrect(ctx, -36, top - 6, 72, 10, 4, '#f4f1ea');
    },
    head(ctx, x, y) {
      rrect(ctx, x - 20, y - 26, 40, 40, 14, '#b9bcc4');
      rrect(ctx, x - 6, y - 12, 26, 9, 3, '#2a1f2d', null);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 2, y - 10, 4, 4); ctx.fillRect(x + 12, y - 10, 4, 4);
      ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.moveTo(x - 4, y - 26); ctx.quadraticCurveTo(x - 30, y - 50, x - 34, y - 22); ctx.quadraticCurveTo(x - 20, y - 34, x - 4, y - 26); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    },
    hand(ctx, x, y, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a - 0.4);
      line(ctx, 0, 0, 34, 0, 6, '#8a5a2b');
      ellipse(ctx, 42, 0, 14, 10, '#c97b2b'); ellipse(ctx, 0, 0, 6, 6, '#b9bcc4', 0, INK, 2);
      ctx.restore();
    },
  },
  professor: {
    h: 150, legs: '#3d3a4b', sleeve: '#8b6b4a', skin: '#f1c9a5', shoes: '#3b2a1e',
    torso(ctx, H, s) {
      rrect(ctx, -24, -H * 0.84 * s, 48, H * 0.44 * s, 10, '#8b6b4a');
      ctx.beginPath(); ctx.moveTo(-8, -H * 0.84 * s); ctx.lineTo(0, -H * 0.66 * s); ctx.lineTo(8, -H * 0.84 * s); ctx.fillStyle = '#fff'; ctx.fill();
      line(ctx, 0, -H * 0.8 * s, 0, -H * 0.62 * s, 5, '#c0392b');
      ellipse(ctx, -12, -H * 0.6 * s, 6, 4, '#6f5238', 0, INK, 1.5);
    },
    head(ctx, x, y, t, p, f) {
      ellipse(ctx, x, y, 20, 23, '#f1c9a5');
      ctx.fillStyle = '#eee'; ellipse(ctx, x - 18, y - 2, 7, 10, '#eee', 0, INK, 2); ellipse(ctx, x + 19, y - 2, 6, 9, '#eee', 0, INK, 2);
      eyes(ctx, x - 5, y - 2, f, INK, true);
      line(ctx, x - 2, y + 12, x + 10, y + 12, 2, INK);
      // mortarboard
      ctx.fillStyle = '#1b1b24'; ctx.beginPath(); ctx.moveTo(x - 28, y - 22); ctx.lineTo(x, y - 34); ctx.lineTo(x + 28, y - 22); ctx.lineTo(x, y - 12); ctx.closePath(); ctx.fill();
      rrect(ctx, x - 13, y - 24, 26, 10, 2, '#1b1b24', null);
      line(ctx, x, y - 23, x + 22, y - 12 + Math.sin(t * 4) * 2, 2, '#ffd166');
    },
    hand(ctx, x, y, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); line(ctx, 0, 0, 50, 0, 4, '#5a3d22'); ctx.restore(); ellipse(ctx, x, y, 6, 6, '#f1c9a5', 0, INK, 2); },
  },
  dreamless: {
    h: 155, legs: '#2f7fa8', sleeve: '#3a9fd1', skin: '#e8b896', shoes: '#f4f4f4',
    torso(ctx, H, s) {
      rrect(ctx, -24, -H * 0.84 * s, 48, H * 0.44 * s, 10, '#3a9fd1');
      ctx.beginPath(); ctx.moveTo(-10, -H * 0.84 * s); ctx.lineTo(0, -H * 0.72 * s); ctx.lineTo(10, -H * 0.84 * s); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -H * 0.76 * s, 14, 0.2, Math.PI - 0.2); ctx.stroke();
      ellipse(ctx, 12, -H * 0.66 * s, 4, 4, '#999', 0, INK, 1.5);
    },
    head(ctx, x, y, t, p, f) {
      ellipse(ctx, x, y, 19, 22, '#e8b896');
      // dramatic hair
      ctx.fillStyle = '#3b2416'; ctx.beginPath(); ctx.moveTo(x - 20, y - 6); ctx.quadraticCurveTo(x - 18, y - 34, x + 6, y - 30); ctx.quadraticCurveTo(x + 34, y - 30 + Math.sin(t * 2) * 3, x + 22, y - 10); ctx.quadraticCurveTo(x + 8, y - 20, x - 20, y - 6); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      eyes(ctx, x - 3, y - 2, f);
      rrect(ctx, x - 12, y + 12, 26, 10, 4, '#bfe3f2', INK, 1.5);
    },
  },
  nathan: {
    h: 175, legs: '#000', sleeve: '#2b1d3d', skin: '#3d2a55', noLegs: true,
    torso(ctx, H, s, t) {
      const top = -H * 0.86 * s;
      ctx.beginPath(); ctx.moveTo(-28, top);
      ctx.quadraticCurveTo(-48, -H * 0.4, -44, -6);
      for (let i = 0; i <= 8; i++) ctx.lineTo(-44 + i * 11, -6 - (i % 2 ? 0 : 14) - Math.sin(t * 6 + i) * 6);
      ctx.quadraticCurveTo(48, -H * 0.4, 28, top); ctx.closePath();
      const g = ctx.createLinearGradient(0, top, 0, 0); g.addColorStop(0, '#2b1d3d'); g.addColorStop(1, 'rgba(20,10,30,0.2)');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.scale(FACING, 1);
      ctx.font = 'bold 34px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#9b6bff';
      ctx.fillText('N', 0, -H * 0.55 * s); ctx.restore();
      // static
      ctx.fillStyle = 'rgba(200,180,255,0.25)';
      for (let i = 0; i < 12; i++) ctx.fillRect(-30 + ((i * 37 + t * 300) % 60), top + ((i * 53 + t * 210) % (H * 0.8)), 6, 2);
    },
    head(ctx, x, y, t, p, f) {
      ctx.beginPath(); ctx.moveTo(x - 26, y + 18); ctx.quadraticCurveTo(x - 30, y - 36, x, y - 40); ctx.quadraticCurveTo(x + 30, y - 36, x + 26, y + 18); ctx.closePath();
      ctx.fillStyle = '#1a1026'; ctx.fill(); ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2; ctx.stroke();
      ellipse(ctx, x, y - 2, 17, 20, '#05020a', 0, null);
      const glow = f.flash > 0 ? '#fff' : '#c77dff';
      ctx.shadowColor = '#c77dff'; ctx.shadowBlur = 12;
      ellipse(ctx, x - 6, y - 4, 4, 2.5, glow, -0.2, null); ellipse(ctx, x + 8, y - 4, 4, 2.5, glow, 0.2, null);
      ctx.shadowBlur = 0;
      if (p.cast || p.super) { ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 1, y + 8, 6, 0, Math.PI); ctx.stroke(); }
    },
    hand(ctx, x, y, a, t) { ctx.shadowColor = '#9b6bff'; ctx.shadowBlur = 14; ellipse(ctx, x, y, 8, 8, '#3d2a55', 0, '#9b6bff', 2); ctx.shadowBlur = 0; },
  },
};

export function drawFighter(ctx, f, t, opts = {}) {
  const p = poseOf(f);
  ctx.save();
  ctx.translate(f.x, GROUND - f.y);
  // shadow
  ctx.save(); ctx.scale(1, 1); ctx.globalAlpha = 0.25; ellipse(ctx, 0, f.y, 46 - Math.min(20, f.y / 8), 9, '#000', 0, null); ctx.restore();
  if (opts.aura) {
    ctx.save();
    const r = 95 + Math.sin(t * 10) * 6;
    const g = ctx.createRadialGradient(0, -70, 10, 0, -70, r);
    g.addColorStop(0, 'rgba(255,92,138,0.55)'); g.addColorStop(1, 'rgba(255,92,138,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -70, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  FACING = f.facing;
  ctx.scale(f.facing * (opts.scale || 1), opts.scale || 1);
  if (f.id === 'goose' || f.id === 'toerna') {
    const look = f.id === 'toerna'
      ? (opts.freed ? { bow: '#4aa3ff', body: '#fff' } : { bow: '#8d8d8d', body: '#e9e9ee', wing: '#dcdce4', spiral: true })
      : { bow: opts.aura ? '#ff2d7a' : '#e8203f' };
    drawGoose(ctx, f, p, t, look);
  } else {
    humanoid(ctx, f, p, t, LOOKS[f.id] || LOOKS.professor);
  }
  ctx.restore();
}

export function drawProjectile(ctx, pr, t) {
  ctx.save();
  ctx.translate(pr.x, GROUND - pr.y);
  const dir = Math.sign(pr.vx) || 1;
  ctx.scale(dir, 1);
  switch (pr.kind) {
    case 'honk': {
      ctx.strokeStyle = '#ff5c8a'; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 1 - i * 0.28; ctx.beginPath(); ctx.arc(-i * 12, 0, 14 + i * 8, -0.9, 0.9); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.scale(dir, 1);
      ctx.font = 'bold 15px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ff2d7a'; ctx.lineWidth = 4;
      ctx.strokeText('HONK', 0, -22); ctx.fillText('HONK', 0, -22);
      break;
    }
    case 'video': {
      ctx.rotate(Math.sin(t * 10) * 0.2);
      rrect(ctx, -14, -22, 28, 44, 5, '#1d1d24');
      rrect(ctx, -11, -18, 22, 36, 3, '#ff4fa3', null);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(6, 0); ctx.lineTo(-4, 6); ctx.fill();
      break;
    }
    case 'drumstick': {
      ctx.rotate(t * 14);
      line(ctx, -16, 0, 4, 0, 6, '#f4e1c1');
      ellipse(ctx, 12, 0, 14, 10, '#c97b2b');
      break;
    }
    case 'graph': {
      ctx.rotate(Math.sin(t * 8) * 0.3);
      rrect(ctx, -18, -22, 36, 44, 2, '#fffef5', INK, 2);
      line(ctx, -12, 14, 12, -14, 3, '#c0392b'); line(ctx, -12, -14, 12, 14, 3, '#2e86de');
      ctx.scale(dir, 1); ctx.font = 'bold 14px Fredoka, system-ui, sans-serif'; ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center'; ctx.fillText('F', 10 * dir, -10);
      break;
    }
    case 'clipboard': {
      ctx.rotate(t * 10);
      rrect(ctx, -15, -20, 30, 40, 3, '#a0522d', INK, 2);
      rrect(ctx, -11, -14, 22, 30, 2, '#fff', null);
      rrect(ctx, -6, -23, 12, 6, 2, '#ccc', INK, 1.5);
      break;
    }
    case 'void': {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      g.addColorStop(0, '#000'); g.addColorStop(0.6, '#3d1a66'); g.addColorStop(1, 'rgba(155,107,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c77dff';
      for (let i = 0; i < 5; i++) { const a = t * 6 + i * 1.3; ctx.fillRect(Math.cos(a) * 18, Math.sin(a) * 18, 3, 3); }
      break;
    }
    default: ellipse(ctx, 0, 0, 12, 12, '#fff');
  }
  ctx.restore();
}

export function drawCheerToerna(ctx, x, t, cheering) {
  const fake = { x, y: 0, facing: 1, flash: 0, state: cheering ? 'victory' : 'idle', anim: t, t: 1, attack: null, onGround: true, id: 'toerna' };
  ctx.save(); ctx.translate(x, GROUND - 6); ctx.scale(0.6, 0.6);
  drawGoose(ctx, fake, poseOf(fake), t, { bow: '#4aa3ff' });
  ctx.restore();
}
