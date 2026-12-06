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
  const p = { reach: 0, heavy: 0, crouch: 0, tilt: 0, walk: 0, block: 0, ko: 0, win: 0, air: 0, cast: 0, super: 0, dive: 0, airPeck: 0, stomp: 0, armsUp: 0 };
  const a = f.attack;
  if (a) {
    const phase = a.phase === 'startup' ? 0.35 : a.phase === 'active' ? 1 : 0.5;
    if (a.cast) p.cast = phase;
    else if (a.type === 'light') p.reach = phase;
    else if (a.type === 'air') { p.reach = phase; p.airPeck = phase; }
    else if (a.type === 'low') { p.reach = phase; p.crouch = 1; }
    else if (a.type === 'heavy') p.heavy = phase;
    else if (a.type === 'uppercut') { if (a.phase === 'startup') p.crouch = 1; else { p.uppercut = a.phase === 'active' ? 1 : 0.6; p.armsUp = p.uppercut; } }
    else if (a.type === 'dive') p.dive = a.phase === 'recovery' ? 0.4 : phase;
    else if (a.type === 'rush' || a.type === 'bellybump' || a.type === 'defib') { p.heavy = 0.8; p.reach = 0.6; }
    else if (a.type === 'stomp') { p.stomp = a.phase === 'startup' ? 1 : 0; p.armsUp = a.phase === 'startup' ? 0.6 : 0; p.crouch = a.phase === 'active' ? 1 : 0; }
    else if (a.type === 'pound') { if (a.phase === 'startup') p.crouch = 1; else if (a.phase === 'active') p.armsUp = 1; else p.crouch = 1; }
    else if (a.type === 'super' || a.type === 'sillyality') { p.super = a.phase === 'startup' ? 0.5 : 1; }
  }
  if (f.state === 'crouch') p.crouch = 1;
  if (f.state === 'walk') p.walk = Math.sin(f.anim * 14);
  if (f.state === 'block' || f.state === 'blockstun') p.block = 1;
  if (f.state === 'hitstun') p.tilt = -0.28;
  if (f.launched && !f.onGround) p.spin = -0.5 - clamp01((880 - f.vy) / 1760) * 0.9; // tumbling back after an uppercut
  if (f.state === 'ko') p.ko = clamp01(f.t * 3);
  if (f.state === 'victory') p.win = 1;
  if (!f.onGround) p.air = 1;
  return p;
}

// Tumbling in the air: rotate the whole figure around its middle.
function spinTransform(ctx, p, mid) {
  if (!p.spin) return;
  ctx.translate(0, -mid); ctx.rotate(p.spin); ctx.translate(0, mid);
}

// Falls over as one piece: rotate around the feet and rest on the ground.
function koTransform(ctx, p, lift) {
  if (!p.ko) return;
  ctx.translate(0, -lift * p.ko);
  ctx.rotate(-Math.PI / 2 * p.ko);
}

// ---------- Goose (player, and Toerna) ----------
// Drawn in two passes (ink silhouette, then fills) so body, neck and head read as one soft shape.
function drawGoose(ctx, f, p, t, look) {
  const bowColor = look.bow || '#e8203f';
  const body = look.body || '#ffffff';
  const shade = look.shade || '#ebe3f3';
  const bob = p.walk ? Math.abs(p.walk) * 3 : Math.sin(t * 3) * 1.2;
  const sq = p.crouch ? 0.8 : 1;

  ctx.save();
  koTransform(ctx, p, 40);
  spinTransform(ctx, p, 60);
  ctx.translate(0, -bob);
  ctx.rotate(p.tilt + p.dive * 0.5 + p.airPeck * 0.15);

  // legs: short and chunky
  const step = p.walk * 9;
  const tuck = p.air ? 10 : 0;
  for (const [hx, dx] of [[-10, -step], [8, step]]) {
    const fx = hx + dx, fy = -tuck;
    line(ctx, hx, -26 * sq, fx, fy - 2, 11, INK); line(ctx, hx, -26 * sq, fx, fy - 2, 6, '#ffa53a');
    ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.quadraticCurveTo(fx + 6, fy - 8, fx + 15, fy - 1); ctx.quadraticCurveTo(fx + 6, fy + 2, fx - 5, fy); ctx.closePath();
    ctx.fillStyle = '#ffa53a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  }

  // shared geometry
  const by = -54 * sq;
  const reach = p.reach * 30 + p.heavy * 8 + p.cast * 12 + p.dive * 16;
  const hx = 24 + reach;
  const hy = (p.crouch ? -90 : -112) - (p.uppercut || 0) * 10 + p.reach * 18 + p.airPeck * 14 + p.dive * 30 + (p.win ? -6 : 0);
  const neckMid = [16 + reach * 0.25, (by + hy) / 2 - 4];
  const shapes = (extra) => {
    // body: a plump egg with a perky tail
    ctx.beginPath();
    ctx.moveTo(-50, by - 16);
    ctx.quadraticCurveTo(-30, by - 34, 6, by - 30);
    ctx.quadraticCurveTo(42, by - 26, 42, by + 2);
    ctx.quadraticCurveTo(40, by + 30, 2, by + 30);
    ctx.quadraticCurveTo(-36, by + 30, -44, by + 6);
    ctx.quadraticCurveTo(-48, by - 4, -62, by - 20);
    ctx.quadraticCurveTo(-56, by - 18, -50, by - 16);
    ctx.closePath();
    extra('body');
    // neck
    ctx.beginPath(); ctx.moveTo(20, by - 14); ctx.quadraticCurveTo(neckMid[0], neckMid[1], hx - 2, hy + 6);
    extra('neck');
    // head
    ctx.beginPath(); ctx.ellipse(hx, hy, 22, 20, 0, 0, Math.PI * 2);
    extra('head');
  };
  // ink pass
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  shapes((k) => {
    ctx.strokeStyle = INK;
    if (k === 'neck') { ctx.lineWidth = 26; ctx.stroke(); }
    else { ctx.lineWidth = 6; ctx.fillStyle = INK; ctx.fill(); ctx.stroke(); }
  });
  // fill pass
  const bg = ctx.createLinearGradient(0, by - 34, 0, by + 30);
  bg.addColorStop(0, body); bg.addColorStop(0.55, body); bg.addColorStop(1, shade);
  shapes((k) => {
    if (k === 'neck') { ctx.strokeStyle = body; ctx.lineWidth = 20; ctx.stroke(); }
    else { ctx.fillStyle = k === 'body' ? bg : body; ctx.fill(); }
  });
  // soft shading under the head and a highlight on the back
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-34, by - 22); ctx.quadraticCurveTo(-14, by - 30, 6, by - 27); ctx.stroke();
  // tiny belly feathers
  ctx.strokeStyle = 'rgba(170,150,195,0.45)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-8 + i * 11, by + 16, 5, 0.3, Math.PI - 0.3); ctx.stroke(); }

  // wing
  ctx.save();
  ctx.translate(-8, by - 6);
  let wr = 0.1;
  if (p.heavy) wr = -1.5 * p.heavy;
  if (p.block) wr = -1.0;
  if (p.win) wr = -2.1 + Math.sin(t * 12) * 0.3;
  if (p.super) wr = -2.3;
  if (p.uppercut) wr = -2.5 * p.uppercut;
  if (p.air && !p.dive) wr = -0.8 + Math.sin(t * 18) * 0.5;
  if (p.dive) wr = 0.45;
  ctx.rotate(wr);
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.quadraticCurveTo(24, -20, 40, -2);
  ctx.quadraticCurveTo(36, 8, 28, 7);
  ctx.quadraticCurveTo(24, 15, 14, 12);
  ctx.quadraticCurveTo(6, 18, -2, 12);
  ctx.quadraticCurveTo(-14, 4, -6, -10);
  ctx.closePath();
  ctx.fillStyle = look.wing || '#f6f1fa'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(170,150,195,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(4, -2); ctx.quadraticCurveTo(18, -4, 30, 2); ctx.stroke();
  ctx.restore();

  // beak
  const open = p.cast ? 7 : p.reach ? 4 : 0;
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(hx + 16, hy - 6); ctx.quadraticCurveTo(hx + 34, hy - 6, hx + 36, hy + 2 - open * 0.3); ctx.quadraticCurveTo(hx + 28, hy + 7, hx + 16, hy + 6); ctx.closePath();
  ctx.fillStyle = '#ffa53a'; ctx.fill(); ctx.stroke();
  if (open) { ctx.beginPath(); ctx.moveTo(hx + 17, hy + 5); ctx.quadraticCurveTo(hx + 28, hy + 6 + open, hx + 30, hy + 6 + open); ctx.lineTo(hx + 17, hy + 10); ctx.closePath(); ctx.fillStyle = '#f28c1e'; ctx.fill(); ctx.stroke(); }

  // eye
  const ex = hx + 8, ey = hy - 3;
  if (p.ko || f.flash > 0) {
    line(ctx, ex - 4, ey - 4, ex + 4, ey + 4, 2.6, INK); line(ctx, ex + 4, ey - 4, ex - 4, ey + 4, 2.6, INK);
  } else if (look.spiral) {
    ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 20; i++) { const a = i * 0.7 + t * 6; const r = i * 0.4; ctx.lineTo(ex + Math.cos(a) * r, ey + Math.sin(a) * r); }
    ctx.stroke();
  } else if ((t % 3.7) < 0.12) {
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(ex, ey - 1, 5, 0.2, Math.PI - 0.2); ctx.stroke();
  } else {
    ellipse(ctx, ex, ey, 5.5, 7, INK, 0, null);
    ellipse(ctx, ex + 1.8, ey - 2.8, 2.2, 2.4, '#fff', 0, null);
    ellipse(ctx, ex - 1.6, ey + 2.6, 1.1, 1.1, '#fff', 0, null);
    if (look.lashes) {
      line(ctx, ex - 3, ey - 6.5, ex - 6, ey - 10, 2, INK);
      line(ctx, ex + 0.5, ey - 7.5, ex - 0.5, ey - 11.5, 2, INK);
    }
  }
  // blush
  ellipse(ctx, hx + 4, hy + 9, 6, 3.5, look.spiral ? 'rgba(160,160,160,0.45)' : 'rgba(255,110,150,0.55)', 0, null);
  // bow, worn like a big ribbon on the side of the head
  drawBow(ctx, hx - 10, hy - 19, 1.0, bowColor, -0.4);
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
  spinTransform(ctx, p, H * 0.5);
  ctx.rotate(p.dive * 0.5);
  // legs
  if (!o.noLegs) {
    const tuck = p.air ? 18 : 0;
    const hip = o.hip || 10, lw = o.legW || 10;
    const lift = [0, p.stomp * 38];
    [[-hip, -hip * 0.7 - step], [hip, hip * 0.7 + step]].forEach(([hx, fx], i) => {
      const fy = -tuck - lift[i];
      // leg ends at the ankle; the shoe sits right under it
      line(ctx, hx, hipY, fx, fy - 9, lw + 4, INK); line(ctx, hx, hipY, fx, fy - 9, lw, o.legs);
      line(ctx, hx + lw * 0.25, hipY + 6, fx + lw * 0.25, fy - 14, 2, 'rgba(0,0,0,0.15)');
      const sw = Math.max(9, lw * 0.75);
      ctx.beginPath();
      ctx.moveTo(fx - sw, fy - 1);
      ctx.quadraticCurveTo(fx - sw - 1, fy - 13, fx - 2, fy - 13);
      ctx.quadraticCurveTo(fx + 6, fy - 13, fx + 9, fy - 8);
      ctx.quadraticCurveTo(fx + sw + 10, fy - 6, fx + sw + 9, fy - 1);
      ctx.closePath();
      ctx.fillStyle = o.shoes || INK; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
      line(ctx, fx - sw + 1, fy - 2, fx + sw + 8, fy - 2, 2.5, 'rgba(255,255,255,0.35)');
    });
  }
  ctx.translate(0, -bob);
  // lean back from the hips, so the upper body stays attached to the legs
  ctx.translate(0, hipY); ctx.rotate(p.tilt); ctx.translate(0, -hipY);
  const shoulderY = -H * 0.78 * squash;
  const armLen = H * 0.32;
  const reach = Math.max(p.reach, p.heavy, p.cast, p.super, p.dive);
  const sx1 = -(o.shoulder || 16), sx2 = o.shoulder || 16; // shoulders at the torso's edges, so arms hang beside the body
  const aw = o.armW || 9;
  const sway = Math.sin(t * 2.5) * 0.05;
  // Two-part arms (upper arm + forearm) so they bend at the elbow like real arms.
  function arm(front) {
    let up, fore;
    if (front) { up = lerp(1.72 + sway, 0.02, reach); fore = lerp(1.2 + sway, 0, reach); }
    else { up = lerp(1.82 - sway, 0.15, reach); fore = lerp(1.35 - sway, 0.1, reach); }
    if (p.block) { up = front ? 0.75 : 0.95; fore = front ? -1.15 : -0.95; }
    if (p.win) { up = front ? -0.55 : -0.2; fore = front ? -1.45 : -0.9; }
    if (p.armsUp) { up = lerp(up, front ? -1.5 : -1.7, p.armsUp); fore = lerp(fore, front ? -1.45 : -1.65, p.armsUp); }
    if (o.zombie && !p.block && !p.armsUp) { up = (front ? 0.08 : 0.0) + sway; fore = (front ? 0.22 : 0.15) + sway; }
    return [up, fore];
  }
  function drawArm(front) {
    const sx = front ? sx2 : sx1;
    const [up, fore] = arm(front);
    const l1 = armLen * 0.52, l2 = armLen * 0.5 * (front ? 1 + reach * 0.3 : 1);
    const ex = sx + Math.cos(up) * l1, ey = shoulderY + Math.sin(up) * l1;
    const hx = ex + Math.cos(fore) * l2, hy = ey + Math.sin(fore) * l2;
    const upper = o.sleeveEnd ? (o.sleeveTop || o.sleeve) : (front ? o.sleeve : (o.sleeveDark || o.sleeve));
    const lower = front ? o.sleeve : (o.sleeveDark || o.sleeve);
    ctx.lineCap = 'round';
    line(ctx, sx, shoulderY, ex, ey, aw + 4, INK); line(ctx, ex, ey, hx, hy, aw + 4, INK);
    line(ctx, ex, ey, hx, hy, aw, lower);
    line(ctx, sx, shoulderY, ex, ey, o.sleeveEnd ? aw + 2 : aw, upper);
    if (front && o.cuff) line(ctx, lerp(ex, hx, 0.75), lerp(ey, hy, 0.75), lerp(ex, hx, 0.88), lerp(ey, hy, 0.88), aw + 2, o.cuff);
    if (front && o.hand) o.hand(ctx, hx, hy, fore, t, p);
    else if (!front && o.backHand) o.backHand(ctx, hx, hy, fore, t, p);
    else mitten(ctx, hx, hy, fore, o.skin);
  }
  drawArm(false);
  // neck
  if (!o.noNeck) { line(ctx, 2, shoulderY - 4, 3 + p.reach * 6, shoulderY - H * 0.06, 12, INK); line(ctx, 2, shoulderY - 4, 3 + p.reach * 6, shoulderY - H * 0.06, 8, o.skin); }
  // torso
  o.torso(ctx, H, squash, t, p);
  if (!o.noTorsoShade) {
    ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(-14, -H * 0.62 * squash, 12, H * 0.18 * squash, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // front arm, drawn before the head so it never covers the face
  drawArm(true);
  // head last
  const headY = shoulderY - H * 0.12 + p.reach * 6;
  o.head(ctx, 4 + p.reach * 8, headY, t, p, f);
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
  barry: {
    // Big Barry: the one and only employee of the Bucket Palace. Black tee, visor, headset, zero raises.
    h: 168, legs: '#3b3f4a', sleeve: '#f0c8a0', sleeveDark: '#ddb18a', sleeveTop: '#1c1c22', sleeveEnd: 0.4, skin: '#f0c8a0', shoes: '#222',
    shoulder: 36, hip: 22, legW: 16, armW: 14, noTorsoShade: true,
    torso(ctx, H, s, t, p) {
      const top = -H * 0.84 * s, cy = -H * 0.5 * s;
      const jiggle = Math.sin(t * 9) * (p.walk || p.stomp ? 3 : 1);
      // belly peeking out under the shirt
      ellipse(ctx, 6, cy + 40 + jiggle * 0.5, 44, 18, '#f0c8a0', 0, INK, 3);
      ellipse(ctx, 10, cy + 42, 3, 2, '#c99a76', 0, null);
      // black t-shirt over the big round belly
      ctx.beginPath();
      ctx.moveTo(-40, top + 4);
      ctx.quadraticCurveTo(0, top - 8, 40, top + 4);
      ctx.bezierCurveTo(70 + jiggle, cy - 30, 72 + jiggle, cy + 30, 42, cy + 38);
      ctx.quadraticCurveTo(0, cy + 48, -42, cy + 36);
      ctx.bezierCurveTo(-60, cy + 20, -58, cy - 30, -40, top + 4);
      ctx.closePath();
      const g = ctx.createLinearGradient(-50, 0, 70, 0); g.addColorStop(0, '#15151b'); g.addColorStop(0.6, '#2b2b35'); g.addColorStop(1, '#1c1c22');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      // belly highlight and wrinkles
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(14, cy, 40, -1.0, 0.2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5;
      for (const yy of [cy + 14, cy + 24]) { ctx.beginPath(); ctx.moveTo(-24, yy); ctx.quadraticCurveTo(10, yy + 5, 40, yy - 2); ctx.stroke(); }
      // bucket logo
      ctx.save(); ctx.translate(-30, top + 34);
      ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, -9); ctx.lineTo(6, 9); ctx.lineTo(-6, 9); ctx.closePath();
      ctx.fillStyle = '#fff'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#d7263d'; ctx.fillRect(-6, -10, 4, 20); ctx.fillRect(2, -10, 4, 20); ctx.restore();
      ellipse(ctx, -4, -11, 4, 3, '#d99a4e', 0, null); ellipse(ctx, 3, -12, 4, 3, '#c97b2b', 0, null);
      ctx.restore();
      // name tag
      rrect(ctx, -8, top + 24, 34, 15, 3, '#ffd166', INK, 2);
      ctx.fillStyle = INK; ctx.font = 'bold 8px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.save(); ctx.translate(9, top + 34); ctx.scale(FACING, 1); ctx.fillText('BARRY', 0, 0); ctx.restore();
      // grease stain
      ellipse(ctx, 26, cy + 18, 6, 4, 'rgba(255,200,120,0.25)', 0.4, null);
      // belt line of the trousers
      rrect(ctx, -30, cy + 50, 64, 8, 3, '#2d3038', INK, 2);
    },
    head(ctx, x, y, t, p, f) {
      // double chin
      ellipse(ctx, x + 2, y + 18, 20, 9, '#e6b98f', 0, INK, 2.5);
      // face
      ellipse(ctx, x, y, 25, 24, '#f0c8a0', 0, INK, 3);
      ellipse(ctx, x + 6, y + 9, 8, 4, 'rgba(255,120,120,0.4)', 0, null);
      ellipse(ctx, x - 14, y + 8, 6, 3.5, 'rgba(255,120,120,0.35)', 0, null);
      // stubble
      ctx.fillStyle = 'rgba(90,60,40,0.35)'; for (let i = 0; i < 9; i++) ctx.fillRect(x - 12 + i * 4, y + 13 + (i % 2) * 3, 1.6, 1.6);
      // tired eyes with bags
      eyes(ctx, x - 2, y - 4, f);
      ctx.strokeStyle = 'rgba(120,80,90,0.6)'; ctx.lineWidth = 1.5;
      for (const dx of [-2, 10]) { ctx.beginPath(); ctx.arc(x + dx, y + 1, 4, 0.3, Math.PI - 0.3); ctx.stroke(); }
      line(ctx, x - 7, y - 11, x + 1, y - 9, 2.5, '#6b4a2b'); line(ctx, x + 6, y - 9, x + 14, y - 11, 2.5, '#6b4a2b');
      // mouth: flat and fed up, open when attacking
      if (p.heavy || p.stomp || p.armsUp || p.reach) { ellipse(ctx, x + 6, y + 10, 5, 4, '#7a2030', 0, INK, 2); }
      else line(ctx, x + 1, y + 10, x + 11, y + 9, 2.5, INK);
      // red visor cap
      ctx.beginPath(); ctx.ellipse(x - 2, y - 14, 25, 12, 0, Math.PI, Math.PI * 2); ctx.fillStyle = '#d7263d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 10, y - 15); ctx.quadraticCurveTo(x + 34, y - 17, x + 38, y - 10); ctx.lineTo(x + 12, y - 10); ctx.closePath(); ctx.fillStyle = '#b01c30'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 6, y - 22, 9, 4);
      // headset with mic
      line(ctx, x - 20, y - 6, x - 22, y + 4, 4, '#333');
      ellipse(ctx, x - 22, y + 2, 5, 7, '#333', 0, INK, 1.5);
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 20, y + 6); ctx.quadraticCurveTo(x - 6, y + 22, x + 8, y + 16); ctx.stroke();
      ellipse(ctx, x + 9, y + 16, 3, 2.5, '#333', 0, null);
      // sweat drop
      const k = (t * 0.8) % 1;
      ctx.globalAlpha = 1 - k;
      ctx.beginPath(); const sx = x + 22, sy = y - 10 + k * 18; ctx.moveTo(sx, sy - 6); ctx.quadraticCurveTo(sx + 5, sy + 2, sx, sy + 4); ctx.quadraticCurveTo(sx - 5, sy + 2, sx, sy - 6);
      ctx.fillStyle = '#9fd8ff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.globalAlpha = 1;
    },
    hand(ctx, x, y, a) {
      // a drumstick in the front hand
      ctx.save(); ctx.translate(x, y); ctx.rotate(a - 0.5);
      line(ctx, 4, 0, 26, 0, 7, INK); line(ctx, 4, 0, 26, 0, 4, '#f4e1c1');
      ellipse(ctx, 34, 0, 12, 9, '#c97b2b', 0, INK, 2);
      ctx.fillStyle = '#e0a050'; for (let i = 0; i < 4; i++) ctx.fillRect(28 + i * 4, -5 + (i % 2) * 5, 3, 3);
      ellipse(ctx, 0, 0, 9, 8, '#f0c8a0', 0, INK, 2);
      ctx.restore();
    },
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
    h: 175, legs: '#000', sleeve: '#2b1d3d', sleeveDark: '#21162f', skin: '#3d2a55', noLegs: true, noNeck: true, noTorsoShade: true, armW: 12,
    torso(ctx, H, s, t) {
      const top = -H * 0.84 * s;
      // one flowing cloak: rounded shoulders, widening to a soft wavy hem
      const cloak = () => {
        ctx.beginPath();
        ctx.moveTo(-14, top - 8);
        ctx.bezierCurveTo(-36, top - 8, -44, top + 8, -44, top + 34);
        ctx.bezierCurveTo(-48, -H * 0.35, -54, -H * 0.15, -50, -10);
        for (let i = 0; i < 5; i++) {
          const x0 = -50 + i * 20, w = Math.sin(t * 3 + i * 1.3) * 4;
          ctx.quadraticCurveTo(x0 + 10, -24 + w, x0 + 20, -8 + (i % 2) * 4);
        }
        ctx.bezierCurveTo(54, -H * 0.15, 48, -H * 0.35, 44, top + 34);
        ctx.bezierCurveTo(44, top + 8, 36, top - 8, 14, top - 8);
        ctx.closePath();
      };
      cloak();
      const g = ctx.createLinearGradient(0, top, 0, 0);
      g.addColorStop(0, '#2e2042'); g.addColorStop(0.7, '#1c1229'); g.addColorStop(1, '#120a1c');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = '#9b6bff'; ctx.shadowBlur = 10; ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.shadowBlur = 0;
      // soft folds
      ctx.save(); cloak(); ctx.clip();
      ctx.strokeStyle = 'rgba(155,107,255,0.22)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const fx of [-26, -8, 10, 28]) { ctx.beginPath(); ctx.moveTo(fx * 0.5, top + 26); ctx.quadraticCurveTo(fx * 1.1, -H * 0.4, fx * 1.25, -16); ctx.stroke(); }
      // the hem dissolves into nothing
      const fade = ctx.createLinearGradient(0, -50, 0, 0); fade.addColorStop(0, 'rgba(10,4,18,0)'); fade.addColorStop(1, 'rgba(155,107,255,0.35)');
      ctx.fillStyle = fade; ctx.fillRect(-60, -50, 120, 50);
      ctx.restore();
      // clasp
      ellipse(ctx, 0, top + 8, 6, 6, '#c9b8ff', 0, '#5a3d85', 2);
      ellipse(ctx, 0, top + 8, 2.5, 2.5, '#9b6bff', 0, null);
      // glowing emblem
      ctx.save(); ctx.scale(FACING, 1);
      ctx.shadowColor = '#c77dff'; ctx.shadowBlur = 14;
      ctx.font = 'bold 30px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#b48cff';
      ctx.fillText('N', 0, -H * 0.5 * s); ctx.restore();
      // nothingness motes drifting up from the hem
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.45 + i / 9) % 1;
        ctx.globalAlpha = 0.7 * (1 - k);
        ellipse(ctx, -44 + i * 11 + Math.sin(t * 2 + i) * 6, -6 - k * H * 0.5, 2.2 - k, 2.2 - k, '#c77dff', 0, null);
      }
      ctx.globalAlpha = 1;
    },
    head(ctx, x, y, t, p, f) {
      // hood that drapes into the cloak (no hard bottom edge)
      const hood = () => {
        ctx.beginPath();
        ctx.moveTo(x - 30, y + 26);
        ctx.bezierCurveTo(x - 34, y - 10, x - 24, y - 44, x + 2, y - 44);
        ctx.bezierCurveTo(x + 26, y - 44, x + 34, y - 12, x + 30, y + 26);
        ctx.quadraticCurveTo(x, y + 34, x - 30, y + 26);
        ctx.closePath();
      };
      hood();
      const hg = ctx.createLinearGradient(x, y - 44, x, y + 30); hg.addColorStop(0, '#3a2754'); hg.addColorStop(1, '#22172f');
      ctx.fillStyle = hg; ctx.fill();
      ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(155,107,255,0.25)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 4, y - 40); ctx.quadraticCurveTo(x - 20, y - 20, x - 22, y + 20); ctx.stroke(); ctx.restore();
      // outline only on the top arc, so the hood melts into the shoulders
      ctx.beginPath(); ctx.moveTo(x - 30, y + 22); ctx.bezierCurveTo(x - 34, y - 10, x - 24, y - 44, x + 2, y - 44); ctx.bezierCurveTo(x + 26, y - 44, x + 34, y - 12, x + 30, y + 22);
      ctx.shadowColor = '#9b6bff'; ctx.shadowBlur = 10; ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.shadowBlur = 0;
      // the face is a soft void
      const vg = ctx.createRadialGradient(x + 2, y - 2, 2, x + 2, y - 2, 22);
      vg.addColorStop(0, '#000'); vg.addColorStop(0.75, '#06020c'); vg.addColorStop(1, 'rgba(6,2,12,0)');
      ctx.fillStyle = vg; ctx.beginPath(); ctx.ellipse(x + 2, y - 2, 19, 22, 0, 0, Math.PI * 2); ctx.fill();
      const glow = f.flash > 0 ? '#fff' : '#d4b3ff';
      const blink = (t % 4.3) < 0.1 ? 0.3 : 1;
      ctx.shadowColor = '#c77dff'; ctx.shadowBlur = 14;
      ellipse(ctx, x - 5, y - 4, 4.5, 2.3 * blink, glow, -0.25, null); ellipse(ctx, x + 9, y - 4, 4.5, 2.3 * blink, glow, 0.25, null);
      ctx.shadowBlur = 0;
      if (p.cast || p.super) { ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 2, y + 8, 6, 0, Math.PI); ctx.stroke(); }
    },
    hand(ctx, x, y, a, t) {
      ctx.shadowColor = '#9b6bff'; ctx.shadowBlur = 16;
      const hg = ctx.createRadialGradient(x, y, 1, x, y, 10); hg.addColorStop(0, '#e2ccff'); hg.addColorStop(1, '#5a3d85');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
      for (let i = 0; i < 3; i++) { const an = t * 5 + i * 2.1; ellipse(ctx, x + Math.cos(an) * 14, y + Math.sin(an) * 14, 2, 2, '#c77dff', 0, null); }
    },
    backHand(ctx, x, y) { ctx.globalAlpha = 0.8; ellipse(ctx, x, y, 7, 7, '#5a3d85', 0, null); ctx.globalAlpha = 1; },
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
  if (f.dizzy > 0 || f.stunned > 0 || (f.state === 'ko' && f.t > 0.4)) dizzyStars(ctx, f.state === 'ko' ? -f.facing * f.h * 0.6 : 0, f.state === 'ko' ? -40 : -f.h - 16, t);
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

function drawWarning(ctx, pr, t) {
  // Telegraph for things that come from the sky or out of the ground.
  const blink = 0.5 + Math.sin(t * 30) * 0.5;
  ctx.save(); ctx.translate(pr.x, GROUND);
  ctx.globalAlpha = 0.35 + blink * 0.4;
  ellipse(ctx, 0, -2, pr.w * 0.7, 9, pr.kind === 'pillar' ? '#9b6bff' : '#ff4d4d', 0, null);
  ctx.globalAlpha = 1;
  ctx.font = 'bold 28px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = pr.kind === 'pillar' ? '#c77dff' : '#ff4d4d';
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeText('!', 0, -18); ctx.fillText('!', 0, -18);
  ctx.restore();
}

export function drawProjectile(ctx, pr, t) {
  if (pr.delay > 0) { drawWarning(ctx, pr, t); return; }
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
    case 'patryk': {
      // A shouting kid's voice that knocks you out: huge wobbly letters plus a cartoon bunny.
      ctx.scale(dir, 1);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5 - i; ctx.globalAlpha = 0.8 - i * 0.2;
        ctx.beginPath(); ctx.arc(-dir * 30, 0, 40 + i * 18 + ((t * 80) % 18), dir > 0 ? -0.8 : Math.PI - 0.8, dir > 0 ? 0.8 : Math.PI + 0.8); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // bunny
      ctx.save(); ctx.translate(-dir * 4, 34 + Math.abs(Math.sin(t * 14)) * -8);
      ellipse(ctx, -8, -34, 6, 18, '#fff', -0.2, INK, 2); ellipse(ctx, 8, -34, 6, 18, '#fff', 0.2, INK, 2);
      ellipse(ctx, -8, -34, 2.5, 12, '#ffb3c7', -0.2, null); ellipse(ctx, 8, -34, 2.5, 12, '#ffb3c7', 0.2, null);
      ellipse(ctx, 0, -10, 18, 16, '#fff', 0, INK, 2);
      ellipse(ctx, -6, -13, 2.5, 3, INK, 0, null); ellipse(ctx, 6, -13, 2.5, 3, INK, 0, null);
      ellipse(ctx, 0, -6, 3, 2, '#ff8fab', 0, null);
      ctx.restore();
      const sh = Math.sin(t * 60) * 3;
      ctx.font = 'bold 34px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.fillStyle = '#ffd166';
      ctx.save(); ctx.translate(sh, -28 + Math.cos(t * 50) * 2); ctx.rotate(Math.sin(t * 20) * 0.08);
      ctx.strokeText('PATRYK!', 0, 0); ctx.fillText('PATRYK!', 0, 0); ctx.restore();
      break;
    }
    case 'shock': {
      ctx.fillStyle = '#c9b79c'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const hh = 14 + ((i * 7 + t * 90) % 20);
        ctx.beginPath(); ctx.moveTo(-26 + i * 14, 18); ctx.lineTo(-20 + i * 14, 18 - hh); ctx.lineTo(-14 + i * 14, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 0.5; ellipse(ctx, 0, 16, 34, 6, '#8a7a60', 0, null); ctx.globalAlpha = 1;
      break;
    }
    case 'quiz': {
      ctx.scale(dir, 1); ctx.rotate(Math.sin(t * 10) * 0.25);
      rrect(ctx, -26, -30, 52, 60, 3, '#fffef5', INK, 2.5);
      ctx.fillStyle = '#c0392b'; ctx.font = 'bold 12px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('OVERHORING', 0, -16);
      ctx.fillStyle = '#555'; ctx.font = '600 8px Fredoka, system-ui, sans-serif';
      ctx.fillText('1. Wat is BBP?', 0, -2); ctx.fillText('2. Waarom?', 0, 9); ctx.fillText('3. ???', 0, 20);
      break;
    }
    case 'crash': {
      // a falling red stock chart arrow
      ctx.save(); ctx.rotate(Math.PI / 2 * dir);
      ctx.fillStyle = '#ff4d4d'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(8, -8); ctx.lineTo(8, -20); ctx.lineTo(34, 0); ctx.lineTo(8, 20); ctx.lineTo(8, 8); ctx.lineTo(-34, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.scale(dir, 1); ctx.font = 'bold 13px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.strokeText('-99%', 0, -40); ctx.fillText('-99%', 0, -40);
      break;
    }
    case 'monologue': {
      ctx.scale(dir, 1);
      const wob = Math.sin(t * 5) * 3;
      rrect(ctx, -70, -40 + wob, 140, 58, 22, '#eaf6ff', INK, 3);
      ctx.beginPath(); ctx.moveTo(-dir * 50, 14 + wob); ctx.lineTo(-dir * 70, 34 + wob); ctx.lineTo(-dir * 30, 16 + wob); ctx.fillStyle = '#eaf6ff'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2a4a6a'; ctx.font = 'italic 600 11px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('"It\'s a beautiful day', 0, -18 + wob); ctx.fillText('to save lives... and', 0, -5 + wob); ctx.fillText('ruin yours..."', 0, 8 + wob);
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.6; ctx.fillText('z', 50 + i * 8, -40 - i * 10 + Math.sin(t * 4 + i) * 3); }
      ctx.globalAlpha = 1;
      break;
    }
    case 'greywave': {
      ctx.scale(dir, 1);
      ctx.strokeStyle = '#9a9aa5'; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.7 - i * 0.2; ctx.beginPath(); ctx.arc(-dir * i * 12, 0, 20 + i * 12, dir > 0 ? -1 : Math.PI - 1, dir > 0 ? 1 : Math.PI + 1); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.font = 'bold 13px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e9e9ee'; ctx.strokeStyle = '#555'; ctx.lineWidth = 4;
      ctx.strokeText('...', 0, -34); ctx.fillText('...', 0, -34);
      break;
    }
    case 'pillar': {
      const grow = Math.min(1, pr.t * 6);
      const h = pr.h * grow;
      ctx.translate(0, pr.y);
      const g = ctx.createLinearGradient(-pr.w / 2, 0, pr.w / 2, 0);
      g.addColorStop(0, 'rgba(61,26,102,0.2)'); g.addColorStop(0.5, '#1a0b2e'); g.addColorStop(1, 'rgba(61,26,102,0.2)');
      ctx.fillStyle = g; ctx.fillRect(-pr.w / 2, -h, pr.w, h);
      ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 3; ctx.strokeRect(-pr.w / 2, -h, pr.w, h);
      ctx.fillStyle = '#c77dff';
      for (let i = 0; i < 8; i++) ctx.fillRect(-pr.w / 2 + ((i * 17 + t * 40) % pr.w), -((i * 41 + t * 260) % Math.max(1, h)), 3, 3);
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
