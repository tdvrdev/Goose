// Vector art for every character and projectile, drawn in code.
export const GROUND = 470;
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


export function poseOf(f) {
  const p = { reach: 0, heavy: 0, crouch: 0, tilt: 0, walk: 0, block: 0, ko: 0, win: 0, air: 0, cast: 0, super: 0, dive: 0, airPeck: 0 };
  const a = f.attack;
  if (a) {
    const phase = a.phase === 'startup' ? 0.35 : a.phase === 'active' ? 1 : 0.5;
    if (a.cast) p.cast = phase;
    else if (a.type === 'light') p.reach = phase;
    else if (a.type === 'air') { p.reach = phase; p.airPeck = phase; }
    else if (a.type === 'low') { p.reach = phase; p.crouch = 1; }
    else if (a.type === 'heavy') p.heavy = phase;
    else if (a.type === 'dive') p.dive = a.phase === 'recovery' ? 0.4 : phase;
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

// Falls over as one piece: rotate around the feet and rest on the ground.
function koTransform(ctx, p, lift) {
  if (!p.ko) return;
  ctx.translate(0, -lift * p.ko);
  ctx.rotate(-Math.PI / 2 * p.ko);
}

// ---------- Goose (player, and Toerna) ----------
function drawGoose(ctx, f, p, t, look) {
  const bowColor = look.bow || '#e8203f';
  const body = look.body || '#ffffff';
  const shade = look.shade || '#e4dcef';
  const bob = p.walk ? Math.abs(p.walk) * 3 : Math.sin(t * 3) * 1.5;
  const squash = p.crouch ? 0.72 : 1;

  ctx.save();
  koTransform(ctx, p, 42);
  ctx.translate(0, -bob);
  ctx.rotate(p.tilt + p.dive * 0.55 + p.airPeck * 0.2);

  // feet and legs
  const step = p.walk * 10;
  const tuck = p.air ? 8 : 0;
  const legY = -30 * squash;
  for (const [hx, dx] of [[-8, -step], [10, step]]) {
    const fx = hx + dx, fy = -tuck;
    line(ctx, hx, legY, fx, fy, 6, INK); line(ctx, hx, legY, fx, fy, 4, '#f39c32');
    ctx.beginPath(); ctx.moveTo(fx - 4, fy); ctx.lineTo(fx + 16, fy + 1); ctx.lineTo(fx + 12, fy - 5); ctx.lineTo(fx + 6, fy - 1); ctx.lineTo(fx + 2, fy - 5); ctx.closePath();
    ctx.fillStyle = '#f39c32'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  }

  // tail feathers
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-36, -64 * squash + i * 6); ctx.lineTo(-64 + i * 4, -86 * squash + i * 10); ctx.lineTo(-42, -50 * squash + i * 4); ctx.closePath();
    ctx.fillStyle = i === 1 ? shade : body; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // body with soft shading
  const g = ctx.createRadialGradient(-6, -74 * squash, 6, 0, -58 * squash, 52);
  g.addColorStop(0, body); g.addColorStop(0.7, body); g.addColorStop(1, shade);
  ellipse(ctx, 0, -58 * squash, 45, 30 * squash + 2, g);
  // feather scallops on the belly
  ctx.strokeStyle = 'rgba(150,130,170,0.45)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-18 + i * 12, -42 * squash, 6, 0.2, Math.PI - 0.2); ctx.stroke(); }
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-12 + i * 12, -50 * squash, 6, 0.2, Math.PI - 0.2); ctx.stroke(); }
  ellipse(ctx, 18, -52 * squash, 16, 9, 'rgba(255,170,200,0.28)', 0, null);

  // neck + head
  const reach = p.reach * 38 + p.heavy * 10 + p.cast * 14 + p.dive * 20;
  const headX = 30 + reach;
  const headY = (p.crouch ? -88 : -122) + p.reach * 22 + p.airPeck * 18 + p.dive * 38 + (p.win ? -6 : 0);
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.moveTo(24, -66 * squash); ctx.quadraticCurveTo(28 + reach * 0.2, -95 * squash, headX, headY); ctx.stroke();
  ctx.strokeStyle = body; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(24, -66 * squash); ctx.quadraticCurveTo(28 + reach * 0.2, -95 * squash, headX, headY); ctx.stroke();
  ctx.strokeStyle = shade; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(19, -70 * squash); ctx.quadraticCurveTo(22 + reach * 0.2, -95 * squash, headX - 6, headY + 6); ctx.stroke();

  // wing with feather tips
  ctx.save();
  ctx.translate(-4, -62 * squash);
  let wingRot = 0.15;
  if (p.heavy) wingRot = -1.6 * p.heavy;
  if (p.block) wingRot = -1.1;
  if (p.win) wingRot = -2.2 + Math.sin(t * 12) * 0.3;
  if (p.super) wingRot = -2.4;
  if (p.air && !p.dive) wingRot = -0.9 + Math.sin(t * 18) * 0.5;
  if (p.dive) wingRot = 0.5;
  ctx.rotate(wingRot);
  ctx.beginPath();
  ctx.moveTo(-10, -12);
  ctx.quadraticCurveTo(30, -22, 48, -2);
  for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(44 - i * 12, 14, 36 - i * 12, 8);
  ctx.quadraticCurveTo(-14, 16, -10, -12);
  ctx.closePath();
  ctx.fillStyle = look.wing || '#f3eef6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  line(ctx, 2, 0, 34, 2, 2, '#cfc6d6'); line(ctx, 6, 6, 28, 8, 2, '#cfc6d6');
  ctx.restore();

  // head
  const hg = ctx.createRadialGradient(headX - 6, headY - 8, 3, headX, headY, 22);
  hg.addColorStop(0, body); hg.addColorStop(1, shade);
  ellipse(ctx, headX, headY, 19, 18, hg);
  // beak with nostril and lower half
  const open = p.cast ? 8 : p.reach ? 4 : 0;
  ctx.beginPath(); ctx.moveTo(headX + 13, headY - 5); ctx.quadraticCurveTo(headX + 30, headY - 6, headX + 37, headY + 1 - open * 0.3); ctx.lineTo(headX + 13, headY + 3); ctx.closePath();
  ctx.fillStyle = '#ff9f1c'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(headX + 13, headY + 3); ctx.lineTo(headX + 31, headY + 3 + open); ctx.lineTo(headX + 13, headY + 8); ctx.closePath();
  ctx.fillStyle = '#e67e00'; ctx.fill(); ctx.stroke();
  ellipse(ctx, headX + 22, headY - 3, 1.5, 1, INK, 0, null);
  // eye
  if (p.ko || f.flash > 0) {
    line(ctx, headX + 1, headY - 9, headX + 9, headY - 1, 2.5, INK);
    line(ctx, headX + 9, headY - 9, headX + 1, headY - 1, 2.5, INK);
  } else if (look.spiral) {
    ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 18; i++) { const a = i * 0.7 + t * 6; const r = i * 0.45; ctx.lineTo(headX + 5 + Math.cos(a) * r, headY - 5 + Math.sin(a) * r); }
    ctx.stroke();
  } else {
    const blink = (t % 3.7) < 0.12;
    if (blink) line(ctx, headX + 1, headY - 5, headX + 9, headY - 5, 2.5, INK);
    else {
      ellipse(ctx, headX + 5, headY - 5, 4.8, 6, INK, 0, null);
      ellipse(ctx, headX + 6.6, headY - 7.4, 1.8, 1.8, '#fff', 0, null);
      ellipse(ctx, headX + 3.6, headY - 2.6, 0.9, 0.9, '#fff', 0, null);
    }
    if (look.lashes) { line(ctx, headX + 7, headY - 11, headX + 9, headY - 14, 1.8, INK); line(ctx, headX + 9.5, headY - 9.5, headX + 12.5, headY - 12, 1.8, INK); }
  }
  // cheek
  ellipse(ctx, headX + 2, headY + 7, 5, 3, look.spiral ? 'rgba(160,160,160,0.5)' : 'rgba(255,120,160,0.6)', 0, null);
  // bow
  drawBow(ctx, headX - 8, headY - 18, 0.85, bowColor);
  if (!look.spiral) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(headX - 18, headY - 22, 3, 1.6, -0.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// ---------- Humanoid base for the bosses ----------
function humanoid(ctx, f, p, t, o) {
  const H = o.h;
  const squash = p.crouch ? 0.75 : 1;
  const bob = p.walk ? Math.abs(p.walk) * 3 : Math.sin(t * 2.5) * 1.5;
  const step = p.walk * 14;
  const hipY = -H * 0.45 * squash;
  ctx.save();
  koTransform(ctx, p, 34);
  ctx.rotate(p.dive * 0.5);
  // legs
  if (!o.noLegs) {
    const tuck = p.air ? 18 : 0;
    for (const [hx, fx] of [[-10, -12 - step], [10, 12 + step]]) {
      line(ctx, hx, hipY, fx, -tuck, 14, INK); line(ctx, hx, hipY, fx, -tuck, 10, o.legs);
      line(ctx, hx + 2, hipY + 6, fx + 2, -tuck - 6, 2, 'rgba(0,0,0,0.15)');
    }
    for (const fx of [-6 - step, 18 + step]) {
      ctx.beginPath(); ctx.moveTo(fx - 12, -2 - tuck); ctx.quadraticCurveTo(fx - 12, -12 - tuck, fx, -10 - tuck); ctx.quadraticCurveTo(fx + 14, -8 - tuck, fx + 13, -2 - tuck); ctx.closePath();
      ctx.fillStyle = o.shoes || INK; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  ctx.translate(0, -bob);
  ctx.rotate(p.tilt);
  const shoulderY = -H * 0.78 * squash;
  const armLen = H * 0.32;
  const reach = Math.max(p.reach, p.heavy, p.cast, p.super, p.dive);
  // back arm
  let a1 = lerp(1.3, 0.05, reach);
  if (p.block) a1 = -0.6;
  if (p.win) a1 = -1.2;
  if (o.zombie && !p.block) a1 = Math.min(a1, 0.15);
  const backArm = [Math.cos(a1) * armLen * 0.9, shoulderY + Math.sin(a1) * armLen * 0.9];
  line(ctx, -4, shoulderY, backArm[0] - 4, backArm[1], 13, INK); line(ctx, -4, shoulderY, backArm[0] - 4, backArm[1], 9, o.sleeveDark || o.sleeve);
  if (o.backHand) o.backHand(ctx, backArm[0] - 4, backArm[1], a1, t, p);
  else mitten(ctx, backArm[0] - 4, backArm[1], a1, o.skin);
  // neck
  line(ctx, 2, shoulderY - 4, 3 + p.reach * 6, shoulderY - H * 0.06, 12, INK); line(ctx, 2, shoulderY - 4, 3 + p.reach * 6, shoulderY - H * 0.06, 8, o.skin);
  // torso
  o.torso(ctx, H, squash, t, p);
  // shading over the torso's back half
  ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(-14, -H * 0.62 * squash, 12, H * 0.18 * squash, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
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
  line(ctx, 6, shoulderY, hand[0], hand[1], 13, INK); line(ctx, 6, shoulderY, hand[0], hand[1], 9, o.sleeve);
  if (o.cuff) line(ctx, lerp(6, hand[0], 0.82), lerp(shoulderY, hand[1], 0.82), lerp(6, hand[0], 0.9), lerp(shoulderY, hand[1], 0.9), 11, o.cuff);
  if (o.hand) o.hand(ctx, hand[0], hand[1], a2, t, p);
  else mitten(ctx, hand[0], hand[1], a2, o.skin);
  ctx.restore();
}

function mitten(ctx, x, y, a, skin) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ellipse(ctx, 3, 0, 8, 7, skin, 0, INK, 2);
  ellipse(ctx, 3, -6, 3, 4, skin, 0.5, INK, 1.5);
  ctx.restore();
}

function eyes(ctx, x, y, f, color = INK, glasses = false) {
  if (f.flash > 0 || f.state === 'ko') {
    for (const dx of [0, 12]) { line(ctx, x + dx - 3, y - 3, x + dx + 3, y + 3, 2, INK); line(ctx, x + dx + 3, y - 3, x + dx - 3, y + 3, 2, INK); }
    return;
  }
  ellipse(ctx, x, y, 2.8, 3.4, color, 0, null); ellipse(ctx, x + 12, y, 2.8, 3.4, color, 0, null);
  ellipse(ctx, x + 0.8, y - 1.2, 0.9, 0.9, '#fff', 0, null); ellipse(ctx, x + 12.8, y - 1.2, 0.9, 0.9, '#fff', 0, null);
  if (glasses) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.moveTo(x + 19, y); ctx.arc(x + 12, y, 7, 0, Math.PI * 2); ctx.moveTo(x + 7, y); ctx.lineTo(x + 5, y); ctx.stroke(); ctx.fillStyle = 'rgba(190,230,255,0.25)'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.arc(x + 12, y, 6, 0, Math.PI * 2); ctx.fill(); }
}

const LOOKS = {
  doomscroll: {
    h: 140, legs: '#4c5560', sleeve: '#6f8f75', sleeveDark: '#5c7962', skin: '#a8c49a', zombie: true, shoes: '#3a3a3a',
    torso(ctx, H, s, t) {
      const top = -H * 0.84 * s, h = H * 0.42 * s;
      rrect(ctx, -25, top, 50, h, 12, '#7d9480');
      // hoodie pocket, torn hem, stitches
      rrect(ctx, -14, top + h * 0.55, 28, h * 0.28, 5, '#6b8270', INK, 2);
      ctx.fillStyle = '#7d9480'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-25, top + h - 2); for (let i = 0; i <= 5; i++) ctx.lineTo(-25 + i * 10, top + h + (i % 2 ? 7 : 0)); ctx.lineTo(25, top + h - 2); ctx.fill(); ctx.stroke();
      line(ctx, -20, top + 12, -8, top + 20, 2, '#3e4f42');
      for (let i = 0; i < 4; i++) line(ctx, -19 + i * 3.5, top + 11 + i * 2.5, -17 + i * 3.5, top + 17 + i * 2.5, 1.5, '#3e4f42');
      // charger cable
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, top + 4); ctx.bezierCurveTo(30, top + 30, 10, top + h, 24, top + h + 30 + Math.sin(t * 2) * 4); ctx.stroke();
    },
    head(ctx, x, y, t, p, f) {
      rrect(ctx, x - 23, y - 48, 46, 78, 10, '#1d1d24');
      const g = ctx.createLinearGradient(0, y - 40, 0, y + 22); g.addColorStop(0, '#ff4fa3'); g.addColorStop(1, '#4f7bff');
      rrect(ctx, x - 18, y - 42, 36, 66, 5, g, null);
      rrect(ctx, x - 6, y - 46, 12, 3, 1.5, '#333', null);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 5, y - 18); ctx.lineTo(x + 8, y - 9); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill();
      // like counter and comments
      ctx.fillStyle = '#fff'; ctx.font = 'bold 8px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('♥ 99+', x - 15, y - 30);
      rrect(ctx, x - 14, y + 4, 20, 4, 2, 'rgba(255,255,255,0.6)', null); rrect(ctx, x - 14, y + 10, 14, 4, 2, 'rgba(255,255,255,0.4)', null);
      const prog = (t * 0.4) % 1; rrect(ctx, x - 14, y + 17, 28, 3, 1, 'rgba(255,255,255,0.4)', null); rrect(ctx, x - 14, y + 17, 28 * prog, 3, 1, '#fff', null);
      // cracked screen
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 18, y - 38); ctx.lineTo(x + 8, y - 30); ctx.lineTo(x + 12, y - 22); ctx.moveTo(x + 8, y - 30); ctx.lineTo(x - 2, y - 34); ctx.stroke();
      // floating notifications
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.7 + i * 0.5) % 1;
        ctx.globalAlpha = 1 - k;
        rrect(ctx, x + 18 + i * 10, y - 60 - k * 40, 22, 14, 6, i ? '#ff3b5c' : '#fff', INK, 1.5);
        ctx.fillStyle = i ? '#fff' : '#ff3b5c'; ctx.font = 'bold 9px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(i ? '+1' : '♥', x + 29 + i * 10, y - 50 - k * 40);
        ctx.globalAlpha = 1;
      }
    },
  },
  crispy: {
    h: 145, legs: '#b9bcc4', sleeve: '#c9ccd4', sleeveDark: '#a7aab2', skin: '#d4cec4', shoes: '#6b6b6b', cuff: '#8d9099',
    torso(ctx, H, s) {
      const top = -H * 0.86 * s, bot = -H * 0.38 * s;
      ctx.save(); ctx.beginPath(); ctx.moveTo(-34, top); ctx.lineTo(34, top); ctx.lineTo(26, bot); ctx.lineTo(-26, bot); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip();
      ctx.fillStyle = '#d7263d'; for (let i = -40; i < 40; i += 16) ctx.fillRect(i, top, 8, bot - top);
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(-40, top, 30, bot - top);
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(-34, top); ctx.lineTo(34, top); ctx.lineTo(26, bot); ctx.lineTo(-26, bot); ctx.closePath(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      rrect(ctx, -36, top - 6, 72, 10, 4, '#f4f1ea');
      // belt and shoulder plates
      rrect(ctx, -28, bot - 12, 56, 9, 3, '#6b4a2b', INK, 2); rrect(ctx, -6, bot - 14, 12, 13, 2, '#ffd166', INK, 2);
      ellipse(ctx, -32, top + 2, 14, 9, '#b9bcc4', -0.3, INK, 2); ellipse(ctx, 32, top + 2, 14, 9, '#b9bcc4', 0.3, INK, 2);
      // crumbs
      ctx.fillStyle = '#d99a4e'; for (let i = 0; i < 6; i++) ctx.fillRect(-20 + i * 8, top + 22 + (i % 3) * 14, 3, 3);
    },
    head(ctx, x, y) {
      rrect(ctx, x - 20, y - 26, 40, 42, 14, '#b9bcc4');
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x - 15, y - 22, 6, 30);
      rrect(ctx, x - 6, y - 12, 26, 9, 3, '#2a1f2d', null);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(x + 2, y - 10, 4, 4); ctx.fillRect(x + 12, y - 10, 4, 4);
      for (let i = 0; i < 3; i++) ellipse(ctx, x + 4 + i * 6, y + 6, 1.4, 1.4, '#555', 0, null);
      ctx.fillStyle = '#d7263d'; ctx.beginPath(); ctx.moveTo(x - 4, y - 26); ctx.quadraticCurveTo(x - 30, y - 50, x - 34, y - 22); ctx.quadraticCurveTo(x - 20, y - 34, x - 4, y - 26); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ff6b7d'; ctx.beginPath(); ctx.moveTo(x - 8, y - 28); ctx.quadraticCurveTo(x - 26, y - 44, x - 30, y - 28); ctx.quadraticCurveTo(x - 20, y - 36, x - 8, y - 28); ctx.fill();
    },
    hand(ctx, x, y, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(a - 0.4);
      line(ctx, 0, 0, 34, 0, 7, INK); line(ctx, 0, 0, 34, 0, 4, '#f4e1c1');
      ellipse(ctx, 44, 0, 16, 11, '#c97b2b');
      ctx.fillStyle = '#e0a050'; for (let i = 0; i < 5; i++) ctx.fillRect(36 + i * 4, -6 + (i % 2) * 6, 3, 3);
      ellipse(ctx, 0, 0, 7, 7, '#8d9099', 0, INK, 2);
      ctx.restore();
    },
    backHand(ctx, x, y) { rrect(ctx, x - 16, y - 20, 22, 30, 6, '#d7263d', INK, 2); ctx.fillStyle = '#fff'; ctx.fillRect(x - 12, y - 14, 4, 18); ctx.fillRect(x - 4, y - 14, 4, 18); },
  },
  professor: {
    h: 150, legs: '#3d3a4b', sleeve: '#8b6b4a', sleeveDark: '#755a3d', skin: '#f1c9a5', shoes: '#3b2a1e',
    torso(ctx, H, s) {
      const top = -H * 0.84 * s, h = H * 0.44 * s;
      rrect(ctx, -25, top, 50, h, 10, '#8b6b4a');
      // tweed weave
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
      for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(-24, top + 6 + i * 6); ctx.lineTo(24, top + 6 + i * 6); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-9, top); ctx.lineTo(0, top + h * 0.45); ctx.lineTo(9, top); ctx.fillStyle = '#fff'; ctx.fill();
      // bow tie
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, top + 6); ctx.lineTo(-9, top + 1); ctx.lineTo(-9, top + 11); ctx.closePath(); ctx.moveTo(0, top + 6); ctx.lineTo(9, top + 1); ctx.lineTo(9, top + 11); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      // lapels, buttons, pocket with pens
      line(ctx, -9, top, -3, top + h * 0.6, 2, '#5a4430'); line(ctx, 9, top, 3, top + h * 0.6, 2, '#5a4430');
      ellipse(ctx, 0, top + h * 0.7, 2, 2, '#3b2a1e', 0, null); ellipse(ctx, 0, top + h * 0.85, 2, 2, '#3b2a1e', 0, null);
      rrect(ctx, 10, top + 18, 11, 9, 2, '#755a3d', INK, 1.5); line(ctx, 13, top + 18, 13, top + 11, 2, '#2e86de'); line(ctx, 17, top + 18, 17, top + 12, 2, '#c0392b');
    },
    head(ctx, x, y, t, p, f) {
      ellipse(ctx, x, y, 20, 23, '#f1c9a5');
      ellipse(ctx, x - 18, y - 2, 7, 10, '#eee', 0, INK, 2); ellipse(ctx, x + 19, y - 2, 6, 9, '#eee', 0, INK, 2);
      eyes(ctx, x - 5, y - 2, f, INK, true);
      // bushy brows and mustache
      line(ctx, x - 11, y - 12, x - 1, y - 11, 3, '#ddd'); line(ctx, x + 2, y - 11, x + 13, y - 12, 3, '#ddd');
      ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.ellipse(x - 1, y + 10, 8, 3.5, 0.1, 0, Math.PI * 2); ctx.ellipse(x + 9, y + 10, 8, 3.5, -0.1, 0, Math.PI * 2); ctx.fill();
      line(ctx, x, y + 15, x + 8, y + 15, 2, INK);
      ellipse(ctx, x + 4, y + 2, 3, 2.5, '#e8b090', 0, null);
      ctx.fillStyle = '#1b1b24'; ctx.beginPath(); ctx.moveTo(x - 28, y - 22); ctx.lineTo(x, y - 34); ctx.lineTo(x + 28, y - 22); ctx.lineTo(x, y - 12); ctx.closePath(); ctx.fill();
      rrect(ctx, x - 13, y - 24, 26, 10, 2, '#1b1b24', null);
      line(ctx, x, y - 23, x + 22, y - 12 + Math.sin(t * 4) * 2, 2, '#ffd166');
      ellipse(ctx, x + 22, y - 10 + Math.sin(t * 4) * 2, 2.5, 3.5, '#ffd166', 0, null);
    },
    hand(ctx, x, y, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); line(ctx, 0, 0, 54, 0, 5, INK); line(ctx, 0, 0, 54, 0, 3, '#7a5530'); ellipse(ctx, 55, 0, 3, 3, '#c0392b', 0, null); ctx.restore(); mitten(ctx, x, y, a, '#f1c9a5'); },
    backHand(ctx, x, y) { rrect(ctx, x - 14, y - 18, 26, 32, 3, '#2e5f8a', INK, 2); line(ctx, x - 10, y - 18, x - 10, y + 14, 2, '#fff'); ctx.fillStyle = '#ffd166'; ctx.font = 'bold 7px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ECON', x + 1, y); },
  },
  dreamless: {
    h: 155, legs: '#2f7fa8', sleeve: '#3a9fd1', sleeveDark: '#2f88b5', skin: '#e8b896', shoes: '#f4f4f4',
    torso(ctx, H, s, t) {
      const top = -H * 0.84 * s, h = H * 0.44 * s;
      rrect(ctx, -25, top, 50, h, 10, '#3a9fd1');
      ctx.beginPath(); ctx.moveTo(-10, top); ctx.lineTo(0, top + 14); ctx.lineTo(10, top); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      // stethoscope
      ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, top + 10, 15, 0.2, Math.PI - 0.2); ctx.stroke();
      line(ctx, 10, top + 21, 14, top + 38, 3, '#333'); ellipse(ctx, 14, top + 42, 5, 5, '#bbb', 0, INK, 2);
      // name badge and pager
      rrect(ctx, -21, top + 16, 17, 10, 2, '#fff', INK, 1.5);
      ctx.fillStyle = '#2f7fa8'; ctx.font = 'bold 5px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Dr. McD', -12.5, top + 23);
      rrect(ctx, 14, top + h - 16, 10, 12, 2, '#222', INK, 1.5); ctx.fillStyle = (t % 1) < 0.5 ? '#4cff8a' : '#1b5e33'; ctx.fillRect(16, top + h - 14, 6, 3);
      line(ctx, -22, top + h - 4, 22, top + h - 4, 3, '#2f7fa8');
    },
    head(ctx, x, y, t, p, f) {
      ellipse(ctx, x, y, 19, 22, '#e8b896');
      ctx.fillStyle = '#3b2416'; ctx.beginPath(); ctx.moveTo(x - 20, y - 6); ctx.quadraticCurveTo(x - 18, y - 34, x + 6, y - 30); ctx.quadraticCurveTo(x + 34, y - 30 + Math.sin(t * 2) * 3, x + 22, y - 10); ctx.quadraticCurveTo(x + 8, y - 20, x - 20, y - 6); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#6b4430'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 10, y - 22); ctx.quadraticCurveTo(x + 8, y - 30, x + 22, y - 16); ctx.stroke();
      eyes(ctx, x - 3, y - 2, f);
      line(ctx, x - 7, y - 9, x + 1, y - 11, 2.5, '#3b2416'); line(ctx, x + 6, y - 11, x + 14, y - 10, 2.5, '#3b2416');
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 4, y + 8, 5, 0.3, Math.PI - 0.3); ctx.stroke();
      rrect(ctx, x - 12, y + 13, 26, 10, 4, '#bfe3f2', INK, 1.5);
      line(ctx, x - 12, y + 16, x - 19, y + 4, 1.2, '#9cc');
    },
  },
  nathan: {
    h: 175, legs: '#000', sleeve: '#2b1d3d', sleeveDark: '#21162f', skin: '#3d2a55', noLegs: true,
    torso(ctx, H, s, t) {
      const top = -H * 0.86 * s;
      ctx.beginPath(); ctx.moveTo(-28, top);
      ctx.quadraticCurveTo(-48, -H * 0.4, -44, -6);
      for (let i = 0; i <= 8; i++) ctx.lineTo(-44 + i * 11, -6 - (i % 2 ? 0 : 14) - Math.sin(t * 6 + i) * 6);
      ctx.quadraticCurveTo(48, -H * 0.4, 28, top); ctx.closePath();
      const g = ctx.createLinearGradient(0, top, 0, 0); g.addColorStop(0, '#2b1d3d'); g.addColorStop(1, 'rgba(20,10,30,0.2)');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2; ctx.stroke();
      // cloak folds and clasp chain
      ctx.strokeStyle = 'rgba(155,107,255,0.35)'; ctx.lineWidth = 2;
      for (const fx of [-18, -4, 12]) { ctx.beginPath(); ctx.moveTo(fx, top + 10); ctx.quadraticCurveTo(fx + 6, -H * 0.4, fx - 4, -20); ctx.stroke(); }
      ctx.strokeStyle = '#c9b8ff'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i < 7; i++) ctx.arc(-18 + i * 6, top + 8 + Math.sin(i) * 2, 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save(); ctx.scale(FACING, 1);
      ctx.shadowColor = '#c77dff'; ctx.shadowBlur = 10;
      ctx.font = 'bold 34px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#9b6bff';
      ctx.fillText('N', 0, -H * 0.55 * s); ctx.restore();
      ctx.fillStyle = 'rgba(200,180,255,0.25)';
      for (let i = 0; i < 14; i++) ctx.fillRect(-30 + ((i * 37 + t * 300) % 60), top + ((i * 53 + t * 210) % (H * 0.8)), 6, 2);
      // nothingness particles drifting up
      for (let i = 0; i < 8; i++) {
        const k = (t * 0.5 + i / 8) % 1;
        ctx.fillStyle = `rgba(155,107,255,${0.6 * (1 - k)})`;
        ctx.fillRect(-40 + i * 11 + Math.sin(t * 2 + i) * 6, -10 - k * H * 0.9, 3, 3);
      }
    },
    head(ctx, x, y, t, p, f) {
      ctx.beginPath(); ctx.moveTo(x - 26, y + 18); ctx.quadraticCurveTo(x - 30, y - 36, x, y - 42); ctx.quadraticCurveTo(x + 30, y - 36, x + 26, y + 18); ctx.closePath();
      const hg = ctx.createLinearGradient(x, y - 42, x, y + 18); hg.addColorStop(0, '#3a2754'); hg.addColorStop(1, '#140b20');
      ctx.fillStyle = hg; ctx.fill(); ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2; ctx.stroke();
      ellipse(ctx, x, y - 2, 17, 20, '#05020a', 0, null);
      const glow = f.flash > 0 ? '#fff' : '#c77dff';
      ctx.shadowColor = '#c77dff'; ctx.shadowBlur = 12;
      ellipse(ctx, x - 6, y - 4, 4.5, 2.5, glow, -0.25, null); ellipse(ctx, x + 8, y - 4, 4.5, 2.5, glow, 0.25, null);
      ctx.shadowBlur = 0;
      if (p.cast || p.super) { ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 1, y + 8, 6, 0, Math.PI); ctx.stroke(); }
    },
    hand(ctx, x, y, a, t) {
      ctx.shadowColor = '#9b6bff'; ctx.shadowBlur = 14; ellipse(ctx, x, y, 8, 8, '#3d2a55', 0, '#9b6bff', 2); ctx.shadowBlur = 0;
      for (let i = 0; i < 3; i++) { const an = t * 5 + i * 2.1; ellipse(ctx, x + Math.cos(an) * 14, y + Math.sin(an) * 14, 2, 2, '#c77dff', 0, null); }
    },
  },
};

let FACING = 1;

function dizzyStars(ctx, x, y, t) {
  for (let i = 0; i < 3; i++) {
    const a = t * 5 + i * 2.1;
    const sx = x + Math.cos(a) * 24, sy = y + Math.sin(a) * 7;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 4);
    ctx.fillStyle = '#ffd166'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7; const an = k * Math.PI / 5; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}

export function drawFighter(ctx, f, t, opts = {}) {
  const p = poseOf(f);
  ctx.save();
  ctx.translate(f.x, GROUND - f.y);
  ctx.save(); ctx.globalAlpha = 0.25; ellipse(ctx, 0, f.y, 46 - Math.min(20, f.y / 8), 9, '#000', 0, null); ctx.restore();
  if (opts.aura) {
    ctx.save();
    const r = 95 + Math.sin(t * 10) * 6;
    const g = ctx.createRadialGradient(0, -70, 10, 0, -70, r);
    g.addColorStop(0, 'rgba(255,92,138,0.55)'); g.addColorStop(1, 'rgba(255,92,138,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -70, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (p.dive && f.attack && f.attack.phase === 'active') {
    ctx.save(); ctx.globalAlpha = 0.4; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-f.facing * (20 + i * 8), -100 - i * 14); ctx.lineTo(-f.facing * (60 + i * 8), -150 - i * 14); ctx.stroke(); }
    ctx.restore();
  }
  FACING = f.facing;
  ctx.save();
  ctx.scale(f.facing * (opts.scale || 1), opts.scale || 1);
  if (f.id === 'goose' || f.id === 'toerna') {
    const look = f.id === 'toerna'
      ? (opts.freed ? { bow: '#4aa3ff', body: '#fff' } : { bow: '#8d8d8d', body: '#e9e9ee', shade: '#c9c9d2', wing: '#dcdce4', spiral: true })
      : { bow: opts.aura ? '#ff2d7a' : '#e8203f', lashes: true };
    drawGoose(ctx, f, p, t, look);
  } else {
    humanoid(ctx, f, p, t, LOOKS[f.id] || LOOKS.professor);
  }
  ctx.restore();
  if (f.dizzy > 0 || (f.state === 'ko' && f.t > 0.4)) dizzyStars(ctx, f.state === 'ko' ? -f.facing * f.h * 0.6 : 0, f.state === 'ko' ? -40 : -f.h - 16, t);
  ctx.restore();
}

// ---------- Pamela the cat ----------
export const PAMELA = { fur: '#a3a3b0', dark: '#6e6e7c', belly: '#ffffff', collar: '#ff5c8a', eyes: '#7bd389' };
export function drawPamela(ctx, a, t) {
  ctx.save();
  ctx.translate(a.x, GROUND - a.y);
  ctx.scale(a.dir, 1);
  const run = a.phase !== 'pounce';
  const cyc = Math.sin(t * 30);
  ctx.rotate(a.phase === 'pounce' ? -0.35 : 0);
  // tail
  ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-26, -26); ctx.quadraticCurveTo(-50, -40 - cyc * 6, -44, -62); ctx.stroke();
  ctx.strokeStyle = PAMELA.fur; ctx.lineWidth = 6; ctx.stroke();
  ctx.strokeStyle = PAMELA.belly; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-46, -56); ctx.lineTo(-44, -62); ctx.stroke();
  // legs
  const legs = run ? [[-18, cyc * 10], [-8, -cyc * 10], [12, -cyc * 10], [22, cyc * 10]] : [[-18, -10], [-8, -6], [18, 14], [26, 18]];
  for (const [lx, sw] of legs) { line(ctx, lx, -18, lx + sw, -2, 7, INK); line(ctx, lx, -18, lx + sw, -2, 4.5, PAMELA.fur); ellipse(ctx, lx + sw + 2, -2, 4, 3, PAMELA.belly, 0, INK, 1.5); }
  // body
  ellipse(ctx, 0, -28, 32, 16, PAMELA.fur);
  ellipse(ctx, 4, -22, 18, 8, PAMELA.belly, 0, null);
  ctx.strokeStyle = PAMELA.dark; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 10, -43); ctx.lineTo(-10 + i * 10, -34); ctx.stroke(); }
  // head
  const hx = 32, hy = -44;
  ctx.fillStyle = PAMELA.fur; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
  for (const ex of [-9, 7]) { ctx.beginPath(); ctx.moveTo(hx + ex - 5, hy - 10); ctx.lineTo(hx + ex, hy - 24); ctx.lineTo(hx + ex + 6, hy - 9); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ellipse(ctx, hx, hy, 16, 14, PAMELA.fur);
  ctx.fillStyle = '#ffb3c7'; for (const ex of [-9, 7]) { ctx.beginPath(); ctx.moveTo(hx + ex - 2, hy - 12); ctx.lineTo(hx + ex, hy - 19); ctx.lineTo(hx + ex + 3, hy - 12); ctx.fill(); }
  ellipse(ctx, hx + 5, hy + 5, 8, 6, PAMELA.belly, 0, null);
  if (a.phase === 'pounce') { line(ctx, hx - 6, hy - 4, hx, hy - 1, 2.5, INK); line(ctx, hx + 6, hy - 4, hx + 12, hy - 1, 2.5, INK); }
  else { ellipse(ctx, hx - 3, hy - 2, 3, 4, PAMELA.eyes, 0, INK, 1.5); ellipse(ctx, hx + 9, hy - 2, 3, 4, PAMELA.eyes, 0, INK, 1.5); ellipse(ctx, hx - 3, hy - 2, 1, 3, INK, 0, null); ellipse(ctx, hx + 9, hy - 2, 1, 3, INK, 0, null); }
  ctx.fillStyle = '#ff7aa2'; ctx.beginPath(); ctx.moveTo(hx + 4, hy + 3); ctx.lineTo(hx + 8, hy + 3); ctx.lineTo(hx + 6, hy + 6); ctx.fill();
  for (const s of [-1, 1]) { line(ctx, hx + 12, hy + 5 + s * 2, hx + 24, hy + 3 + s * 5, 1.2, INK); }
  // collar with bell
  ctx.strokeStyle = PAMELA.collar; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(hx - 2, hy + 4, 13, 0.9, 2.3); ctx.stroke();
  ellipse(ctx, hx - 4, hy + 17, 3.5, 3.5, '#ffd166', 0, INK, 1.5);
  // claws when pouncing
  if (a.phase === 'pounce') {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(56 + i * 6, -80 + i * 4); ctx.lineTo(76 + i * 6, -30 + i * 4); ctx.stroke(); }
    ctx.strokeStyle = '#ff5c8a'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(56 + i * 6, -80 + i * 4); ctx.lineTo(76 + i * 6, -30 + i * 4); ctx.stroke(); }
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
    case 'jasper': {
      // An "Instagram notes" style bubble blasting questionable music.
      ctx.scale(dir, 1);
      const wob = Math.sin(t * 9) * 4;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = ['#ff3bd4', '#33e0ff', '#c6ff00'][i]; ctx.lineWidth = 4; ctx.globalAlpha = 0.7;
        ctx.beginPath(); ctx.arc(-dir * 10, 0, 30 + i * 14 + ((t * 60) % 14), dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.save(); ctx.rotate(Math.sin(t * 6) * 0.08);
      rr2(ctx, -56, -44 + wob, 112, 40, 18, '#fff');
      ctx.beginPath(); ctx.moveTo(-10, -4 + wob); ctx.lineTo(-2, 8 + wob); ctx.lineTo(4, -4 + wob); ctx.fillStyle = '#fff'; ctx.fill();
      ellipse(ctx, -40, -24 + wob, 10, 10, '#f9a825', 0, INK, 2);
      ctx.fillStyle = INK; ctx.font = 'bold 10px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('jasper', -26, -28 + wob);
      ctx.font = '600 9px Fredoka, system-ui, sans-serif'; ctx.fillStyle = '#7a5a7a';
      ctx.fillText('♪ song of the day ♪', -26, -15 + wob);
      ctx.restore();
      ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center';
      for (let i = 0; i < 6; i++) {
        const a = t * 4 + i * 1.05;
        ctx.fillStyle = ['#ff3bd4', '#33e0ff', '#c6ff00', '#ffd166', '#ff5c8a', '#9b6bff'][i];
        ctx.fillText(i % 2 ? '♪' : '♫', Math.cos(a) * 50, 24 + Math.sin(a) * 20);
      }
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
function rr2(ctx, x, y, w, h, r, fill) { rrect(ctx, x, y, w, h, r, fill, INK, 3); }

export function drawCheerToerna(ctx, x, t, cheering) {
  const fake = { x, y: 0, facing: 1, flash: 0, state: cheering ? 'victory' : 'idle', anim: t, t: 1, attack: null, onGround: true, id: 'toerna' };
  ctx.save(); ctx.translate(x, GROUND - 6); ctx.scale(0.6, 0.6);
  drawGoose(ctx, fake, poseOf(fake), t, { bow: '#4aa3ff' });
  ctx.restore();
}
