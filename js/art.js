// Vector art for every character and projectile, drawn in code.
import { ATTACKS } from './fighter.js';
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



// ---------- Animation ----------
// poseOf() says where every body part *wants* to be for the fighter's current state.
// animatedPose() eases towards that target over time (framerate independent), so poses
// blend into each other instead of snapping. Attacks get anticipation, a fast strike and a
// slower follow-through. New moves only need a case in attackPose().
export const ease = {
  out: (x) => 1 - (1 - x) * (1 - x) * (1 - x),
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  bounce: (x) => {
    const n = 7.5625, d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  },
};

// strike: -0.35 while winding up, ~1 on impact, back to 0 during recovery.
function strikeCurve(a, d) {
  if (a.phase === 'startup') return -0.35 * ease.out(clamp01(a.t / Math.max(0.01, d.startup)));
  if (a.phase === 'active') return 1.12 - 0.12 * clamp01(a.t / Math.max(0.01, d.active));
  return 1 - ease.inOut(clamp01(a.t / Math.max(0.01, d.recovery)));
}
// lean: the body leans back while winding up and throws its weight into the hit.
function leanCurve(a, d, amount) {
  if (a.phase === 'startup') return -0.45 * amount * ease.out(clamp01(a.t / Math.max(0.01, d.startup)));
  if (a.phase === 'active') return amount;
  return amount * (1 - ease.inOut(clamp01(a.t / Math.max(0.01, d.recovery))));
}

const POSE_KEYS = ['reach', 'heavy', 'crouch', 'tilt', 'lean', 'block', 'ko', 'win', 'air', 'cast', 'super', 'dive', 'airPeck', 'stomp', 'armsUp', 'uppercut', 'spin', 'sweep'];

function attackPose(p, a) {
  const d = ATTACKS[a.type] || ATTACKS.light;
  const s = strikeCurve(a, d);
  const rec = a.phase === 'recovery' ? clamp01(a.t / Math.max(0.01, d.recovery)) : 0;
  if (a.cast) { p.cast = s; p.lean = leanCurve(a, d, 0.08); return; }
  switch (a.type) {
    case 'light': p.reach = s; p.lean = leanCurve(a, d, 0.07); break;
    case 'air': p.reach = s; p.airPeck = s; break;
    case 'low': p.reach = s; p.crouch = 1; break;
    case 'heavy': p.heavy = s; p.lean = leanCurve(a, d, 0.16); break;
    case 'sweep':
      p.crouch = a.phase === 'startup' ? ease.out(clamp01(a.t / d.startup)) : a.phase === 'active' ? 1 : 1 - ease.inOut(rec);
      p.sweep = s; p.lean = leanCurve(a, d, 0.12); break;
    case 'overhead':
      if (a.phase === 'startup') { const k = ease.out(clamp01(a.t / d.startup)); p.armsUp = k; p.lean = -0.14 * k; p.crouch = -0.15 * k; }
      else { p.heavy = a.phase === 'active' ? 1.15 : 1 - ease.inOut(rec); p.lean = a.phase === 'active' ? 0.3 : 0.3 * (1 - ease.inOut(rec)); }
      break;
    case 'throw':
      if (a.phase === 'recovery') { p.armsUp = 1 - ease.inOut(rec); p.reach = 0.4 * (1 - rec); p.lean = -0.2 * (1 - rec); }
      else p.reach = a.phase === 'active' ? 1 : 0.3;
      break;
    case 'uppercut':
      if (a.phase === 'startup') { p.crouch = ease.out(clamp01(a.t / d.startup)); p.lean = 0.1; }
      else { p.uppercut = a.phase === 'active' ? 1 : 1 - ease.inOut(rec); p.armsUp = p.uppercut; p.lean = -0.12 * p.uppercut; }
      break;
    case 'dive': p.dive = a.phase === 'recovery' ? 0.4 * (1 - rec) : a.phase === 'active' ? 1 : 0.35; break;
    case 'rush': case 'bellybump': case 'defib':
      p.heavy = 0.8 * Math.max(0, s); p.reach = 0.6 * s; p.lean = leanCurve(a, d, 0.22); break;
    case 'stomp':
      if (a.phase === 'startup') { const k = ease.out(clamp01(a.t / d.startup)); p.stomp = k; p.armsUp = 0.6 * k; p.lean = -0.08 * k; }
      else if (a.phase === 'active') p.crouch = 1;
      else p.crouch = 1 - ease.inOut(rec);
      break;
    case 'pound':
      if (a.phase === 'startup') p.crouch = ease.out(clamp01(a.t / d.startup));
      else if (a.phase === 'active') p.armsUp = 1;
      else p.crouch = 1 - ease.inOut(rec);
      break;
    case 'super': case 'sillyality':
      p.super = a.phase === 'startup' ? 0.5 + 0.5 * ease.out(clamp01(a.t / d.startup)) : a.phase === 'active' ? 1 : 1 - ease.inOut(rec);
      break;
    default: p.reach = s;
  }
}

export function poseOf(f) {
  const p = {};
  for (const k of POSE_KEYS) p[k] = 0;
  if (f.attack) attackPose(p, f.attack);
  if (f.state === 'crouch') p.crouch = 1;
  if (f.state === 'block' || f.state === 'blockstun') { p.block = 1; if (f.crouchBlock) p.crouch = 1; }
  if (f.state === 'hitstun') p.tilt = -0.24;
  if (f.launched && !f.onGround) p.spin = -0.5 - clamp01((880 - f.vy) / 1760) * 0.9; // tumbling back after an uppercut
  if (f.state === 'ko') p.ko = ease.bounce(clamp01(f.t * 2.4));
  if (f.state === 'victory') p.win = 1;
  if (!f.onGround) p.air = 1;
  return p;
}

// Channels that belong to attacks move fast towards a bigger value (the strike) and relax slower.
const FAST = new Set(['reach', 'heavy', 'cast', 'airPeck', 'uppercut', 'armsUp', 'stomp', 'super', 'dive', 'lean', 'sweep']);
const DIRECT = new Set(['ko', 'spin']);

export function animatedPose(f) {
  const target = poseOf(f);
  let rs = f.rs;
  if (!rs || rs.owner !== f) {
    rs = f.rs = { owner: f, pose: { ...target }, anim: f.anim || 0, phase: 0, walkW: f.state === 'walk' ? 1 : 0, land: 0, wasAir: !f.onGround, recoil: 0, lastFlash: f.flash || 0 };
  }
  const dt = Math.max(0, Math.min(0.1, (f.anim || 0) - rs.anim));
  rs.anim = f.anim || 0;
  if (dt > 0) {
    for (const k of POSE_KEYS) {
      const cur = rs.pose[k] || 0, tg = target[k] || 0;
      if (DIRECT.has(k)) { rs.pose[k] = tg; continue; }
      const rate = FAST.has(k) ? (Math.abs(tg) > Math.abs(cur) ? 60 : 15) : k === 'air' ? 22 : k === 'tilt' ? 18 : 13;
      rs.pose[k] = cur + (tg - cur) * (1 - Math.exp(-rate * dt));
    }
    const moving = f.state === 'walk' && f.onGround ? 1 : 0;
    rs.walkW += (moving - rs.walkW) * (1 - Math.exp(-12 * dt));
    if (f.onGround) rs.phase += (f.vx || 0) * (f.facing || 1) * dt * 0.05;
    if (rs.wasAir && f.onGround && f.state !== 'ko') rs.land = 1;
    rs.wasAir = !f.onGround;
    rs.land = Math.max(0, rs.land - dt * 5.5);
    if ((f.flash || 0) > rs.lastFlash + 0.01) rs.recoil = 1;
    rs.lastFlash = f.flash || 0;
    rs.recoil = Math.max(0, rs.recoil - dt * 5);
  }
  const p = { ...rs.pose };
  p.walkW = rs.walkW; p.phase = rs.phase; p.land = rs.land; p.recoil = rs.recoil;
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
  ctx.translate(0, -lift * Math.min(1, p.ko));
  ctx.rotate(-Math.PI / 2 * p.ko);
}

// ---------- Goose (player, and Toerna) ----------
// Drawn in two passes (ink silhouette, then fills) so body, neck and head read as one soft shape.
function drawGoose(ctx, f, p, t, look) {
  const bowColor = look.bow || '#e8203f';
  const body = look.body || '#ffffff';
  const shade = look.shade || '#ebe3f3';
  const ww = p.walkW || 0;
  const bob = Math.abs(Math.sin(p.phase || 0)) * 3.5 * ww + Math.sin(t * 3) * 1.2 * (1 - ww);
  const sq = 1 - 0.2 * p.crouch;

  ctx.save();
  koTransform(ctx, p, 40);
  spinTransform(ctx, p, 60);
  ctx.translate(-p.recoil * 7, -bob);
  ctx.rotate(p.tilt - p.recoil * 0.1 + p.lean * 0.8 + p.dive * 0.5 + p.airPeck * 0.15);

  // legs: short and chunky, with a real step cycle (feet lift while they swing forward)
  const tuck = p.air * 10;
  for (const [hx, i] of [[-10, 0], [8, 1]]) {
    const ph = (p.phase || 0) + (i ? 0 : Math.PI);
    const fx = hx + Math.sin(ph) * 10 * ww + (i ? 22 * Math.max(0, p.sweep) : 0), fy = -tuck - Math.max(0, Math.cos(ph)) * 6 * ww;
    line(ctx, hx, -26 * sq, fx, fy - 2, 11, INK); line(ctx, hx, -26 * sq, fx, fy - 2, 6, '#ffa53a');
    ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.quadraticCurveTo(fx + 6, fy - 8, fx + 15, fy - 1); ctx.quadraticCurveTo(fx + 6, fy + 2, fx - 5, fy); ctx.closePath();
    ctx.fillStyle = '#ffa53a'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  }

  // shared geometry
  const by = -54 * sq;
  const reach = p.reach * 30 + p.heavy * 8 + p.cast * 12 + p.dive * 16;
  const hx = 24 + reach;
  const hy = -112 + p.crouch * 22 - (p.uppercut || 0) * 10 + p.reach * 18 + p.airPeck * 14 + p.dive * 30 - p.win * 6;
  const neckMid = [16 + reach * 0.25, (by + hy) / 2 - 4];
  const shapes = (extra) => {
    // body: a plump egg with a perky tail
    ctx.beginPath();
    ctx.moveTo(-50, by - 16);
    ctx.quadraticCurveTo(-30, by - 34, 6, by - 30);
    ctx.quadraticCurveTo(42, by - 26, 42, by + 2);
    ctx.quadraticCurveTo(40, by + 30, 2, by + 30);
    ctx.quadraticCurveTo(-36, by + 30, -44, by + 6);
    ctx.quadraticCurveTo(-48, by - 4, -62, by - 20 - Math.sin(t * 5) * 1.5);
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

  // wing: every pose blends in by its weight, so the wing never snaps between poses
  ctx.save();
  ctx.translate(-8, by - 6);
  let wr = 0.1 + Math.sin(t * 3) * 0.04;
  wr += -1.6 * p.heavy;
  wr = lerp(wr, -0.8 + Math.sin(t * 18) * 0.5, p.air * (1 - Math.min(1, p.dive * 2)));
  wr = lerp(wr, -1.0, p.block);
  wr = lerp(wr, -2.1 + Math.sin(t * 12) * 0.3, p.win);
  wr = lerp(wr, -2.3, Math.min(1, p.super));
  wr = lerp(wr, -2.5, Math.min(1, p.uppercut || 0));
  wr = lerp(wr, 0.45, Math.min(1, p.dive));
  wr = lerp(wr, -2.4, Math.min(1, p.armsUp));
  wr = lerp(wr, 1.0, Math.min(1, Math.max(0, p.sweep)));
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
  const open = Math.max(0, p.cast * 7, p.reach * 4);
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.moveTo(hx + 16, hy - 6); ctx.quadraticCurveTo(hx + 34, hy - 6, hx + 36, hy + 2 - open * 0.3); ctx.quadraticCurveTo(hx + 28, hy + 7, hx + 16, hy + 6); ctx.closePath();
  ctx.fillStyle = '#ffa53a'; ctx.fill(); ctx.stroke();
  if (open > 0.6) { ctx.beginPath(); ctx.moveTo(hx + 17, hy + 5); ctx.quadraticCurveTo(hx + 28, hy + 6 + open, hx + 30, hy + 6 + open); ctx.lineTo(hx + 17, hy + 10); ctx.closePath(); ctx.fillStyle = '#f28c1e'; ctx.fill(); ctx.stroke(); }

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
    // determined squint while attacking
    const squint = Math.max(0, p.heavy, p.reach, p.cast, p.uppercut || 0) > 0.5 ? 0.7 : 1;
    ellipse(ctx, ex, ey, 5.5, 7 * squint, INK, 0, null);
    ellipse(ctx, ex + 1.8, ey - 2.8 * squint, 2.2, 2.4 * squint, '#fff', 0, null);
    ellipse(ctx, ex - 1.6, ey + 2.6 * squint, 1.1, 1.1, '#fff', 0, null);
    if (look.lashes) {
      line(ctx, ex - 3, ey - 6.5 * squint, ex - 6, ey - 10 * squint, 2, INK);
      line(ctx, ex + 0.5, ey - 7.5 * squint, ex - 0.5, ey - 11.5 * squint, 2, INK);
    }
  }
  // blush
  ellipse(ctx, hx + 4, hy + 9, 6, 3.5, look.spiral ? 'rgba(160,160,160,0.45)' : 'rgba(255,110,150,0.55)', 0, null);
  // bow, worn like a big ribbon on the side of the head (it bounces a little)
  drawBow(ctx, hx - 10, hy - 19, 1.0, bowColor, -0.4 + Math.sin(t * 4) * 0.04 - p.recoil * 0.25);
  ctx.restore();
}

// ---------- Humanoid rig for the opponents ----------
// Proper limbs instead of sticks: tapered, outlined segments with elbows and knees (2-bone IK
// for the legs), a walk cycle with lifting feet, shaped torsos and clothes. Every opponent is a
// LOOKS entry, so a new character is mostly a new set of colours, a torso and a head.
const darkCache = new Map();
export function darken(hex, k = 0.8) {
  const key = hex + k;
  if (darkCache.has(key)) return darkCache.get(key);
  let out = hex;
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (m) {
    const n = parseInt(m[1], 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0');
    out = '#' + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
  }
  darkCache.set(key, out);
  return out;
}

function segPath(ctx, x1, y1, r1, x2, y2, r2) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.arc(x1, y1, r1, a + Math.PI / 2, a + Math.PI * 1.5);
  ctx.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2);
  ctx.closePath();
}
// A chain of joints [x, y, radius] drawn as one outlined, tapered limb. fills: one colour per segment.
function limb(ctx, pts, fills, shadeAmt = 0.16) {
  const fillOf = (i) => (Array.isArray(fills) ? fills[Math.min(i, fills.length - 1)] : fills);
  ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1, r1] = pts[i], [x2, y2, r2] = pts[i + 1];
    segPath(ctx, x1, y1, r1, x2, y2, r2);
    ctx.fillStyle = fillOf(i); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  }
  // second pass hides the inner seams, so the joints read as one bendy limb
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1, r1] = pts[i], [x2, y2, r2] = pts[i + 1];
    segPath(ctx, x1, y1, Math.max(0.5, r1 - 1.6), x2, y2, Math.max(0.5, r2 - 1.6));
    ctx.fillStyle = fillOf(i); ctx.fill();
  }
  // soft shading along the underside
  if (shadeAmt) {
    ctx.strokeStyle = `rgba(20,10,30,${shadeAmt})`; ctx.lineCap = 'butt';
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, r1] = pts[i], [x2, y2, r2] = pts[i + 1];
      const len = Math.hypot(x2 - x1, y2 - y1) || 1, r = Math.min(r1, r2);
      const nx = -(y2 - y1) / len * r * 0.45, ny = (x2 - x1) / len * r * 0.45;
      ctx.lineWidth = r * 0.7;
      ctx.beginPath(); ctx.moveTo(x1 + nx, y1 + ny); ctx.lineTo(x2 + nx, y2 + ny); ctx.stroke();
    }
    ctx.lineCap = 'round';
  }
}

// Two-bone IK: where does the middle joint go so a limb of lengths a + b reaches (x2, y2)?
function ik(x1, y1, x2, y2, a, b, bend = 1) {
  const dx = x2 - x1, dy = y2 - y1;
  const d = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx);
  const ang = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const th = base - bend * ang;
  const kx = x1 + Math.cos(th) * a, ky = y1 + Math.sin(th) * a;
  const ex = x2 - kx, ey = y2 - ky, el = Math.hypot(ex, ey) || 1;
  return [kx, ky, kx + ex / el * b, ky + ey / el * b];
}

// A shaped torso: shoulders, a waist and hips with soft curves instead of a box.
function torsoShape(ctx, top, bottom, sw, ww, hw, fill, shade = 0.2) {
  const mid = (top + bottom) / 2;
  ctx.beginPath();
  ctx.moveTo(-sw + 8, top);
  ctx.quadraticCurveTo(0, top - 5, sw - 8, top);
  ctx.quadraticCurveTo(sw + 2, top + 1, sw, top + 12);
  ctx.quadraticCurveTo(ww, mid, hw, bottom - 5);
  ctx.quadraticCurveTo(hw, bottom, hw - 6, bottom);
  ctx.quadraticCurveTo(0, bottom + 3, -hw + 6, bottom);
  ctx.quadraticCurveTo(-hw, bottom, -hw, bottom - 5);
  ctx.quadraticCurveTo(-ww, mid, -sw, top + 12);
  ctx.quadraticCurveTo(-sw - 2, top + 1, -sw + 8, top);
  ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
  if (shade) {
    const g = ctx.createLinearGradient(-sw, 0, sw, 0);
    g.addColorStop(0, `rgba(20,10,30,${shade})`); g.addColorStop(0.45, 'rgba(20,10,30,0)'); g.addColorStop(0.8, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
}

function shoe(ctx, fx, fy, sw, color) {
  ctx.beginPath();
  ctx.moveTo(fx - sw, fy - 1);
  ctx.quadraticCurveTo(fx - sw - 1, fy - 13, fx - 2, fy - 13);
  ctx.quadraticCurveTo(fx + 6, fy - 13, fx + 9, fy - 8);
  ctx.quadraticCurveTo(fx + sw + 10, fy - 6, fx + sw + 9, fy - 1);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
  line(ctx, fx - sw + 1, fy - 2, fx + sw + 8, fy - 2, 2.5, 'rgba(255,255,255,0.35)');
}

function drawLegs(ctx, p, o, H, hipY) {
  const hip = o.hip || 10, lw = o.legW || 11;
  const ankleH = 9;
  const L = (H * 0.45 - ankleH) * 0.53;
  const stride = o.stride || 15;
  const ww = p.walkW || 0;
  const legs = [];
  for (const i of [0, 1]) { // 0 = back leg, 1 = front leg
    const side = i ? 1 : -1;
    const ph = (p.phase || 0) + (i ? 0 : Math.PI);
    let fx = side * hip * 0.75 + Math.sin(ph) * stride * ww;
    let fy = -Math.max(0, Math.cos(ph)) * 9 * ww;
    if (o.zombie && !i) { fx -= 5 * ww; fy *= 0.3; } // one dragging foot
    fx = lerp(fx, side * hip * 0.4 + (i ? 10 : -2), p.air);
    fy -= 22 * p.air + (i ? 38 * p.stomp : 0);
    if (i && p.sweep > 0) { fx += 50 * p.sweep; fy = Math.min(fy, 0); }
    const hx = side * hip * 0.8;
    const [kx, ky, ax, ay] = ik(hx, hipY, fx, fy - ankleH, L, L, 1);
    legs.push({ i, hx, kx, ky, ax, ay });
  }
  const r = lw / 2;
  for (const l of legs) {
    const col = l.i ? o.legs : (o.legsDark || darken(o.legs, 0.82));
    limb(ctx, [[l.hx, hipY, r * 1.3], [l.kx, l.ky, r * (o.baggy ? 1.2 : 1.02)], [l.ax, l.ay, r * (o.baggy ? 1.05 : 0.88)]], col);
    if (o.legCuff) { segPath(ctx, l.ax, l.ay - 1, r * 0.95, l.ax, l.ay + 3, r * 0.95); ctx.fillStyle = o.legCuff; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
    if (o.legStripe) { ctx.save(); ctx.globalAlpha = 0.85; line(ctx, l.hx + r * 0.35, hipY + 4, l.kx + r * 0.35, l.ky, 2, o.legStripe); line(ctx, l.kx + r * 0.35, l.ky, l.ax + r * 0.3, l.ay - 4, 2, o.legStripe); ctx.restore(); }
    shoe(ctx, l.ax, l.ay + ankleH, Math.max(9, lw * 0.75), l.i ? (o.shoes || INK) : darken(o.shoes || '#2a1f2d', 0.85));
  }
}

function hand(ctx, x, y, a, skin, fist, size = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(size, size);
  if (fist) {
    ellipse(ctx, 4, 0, 8.5, 7.5, skin, 0, INK, 2.2);
    ctx.strokeStyle = 'rgba(20,10,30,0.35)'; ctx.lineWidth = 1.3;
    for (const yy of [-3, 1]) { ctx.beginPath(); ctx.moveTo(8, yy); ctx.lineTo(11.5, yy + 0.5); ctx.stroke(); }
    ellipse(ctx, 2, -5.5, 4, 2.8, skin, -0.3, INK, 1.6);
  } else {
    ellipse(ctx, 4, 0, 8, 6.5, skin, 0, INK, 2.2);
    ellipse(ctx, 3, -6, 2.8, 4, skin, 0.6, INK, 1.6);
    ctx.strokeStyle = 'rgba(20,10,30,0.3)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(9, -2); ctx.lineTo(12, -2); ctx.moveTo(9, 2); ctx.lineTo(12, 2.5); ctx.stroke();
  }
  ctx.restore();
}

function humanoid(ctx, f, p, t, o) {
  const H = o.h;
  const squash = 1 - 0.25 * p.crouch;
  const ww = p.walkW || 0;
  const bob = Math.abs(Math.cos(p.phase || 0)) * 3 * ww + Math.sin(t * 2.5) * 1.5 * (1 - ww);
  const hipY = -H * 0.45 * squash + 2.5 * ww - bob * 0.6;
  ctx.save();
  koTransform(ctx, p, 34);
  spinTransform(ctx, p, H * 0.5);
  ctx.rotate(p.dive * 0.5);
  if (o.behind) o.behind(ctx, H, squash, t, p, hipY);
  if (!o.noLegs) drawLegs(ctx, p, o, H, hipY);
  ctx.translate(-p.recoil * 8, -bob);
  // lean from the hips, so the upper body stays attached to the legs
  ctx.translate(0, hipY); ctx.rotate(p.tilt - p.recoil * 0.12 + p.lean + (o.hunch || 0) * (1 - p.win)); ctx.translate(0, -hipY);
  const shoulderY = -H * 0.78 * squash;
  const armLen = H * 0.32;
  const reach = Math.max(p.reach, p.heavy, p.cast, p.super, p.dive, -0.4);
  const sx1 = -(o.shoulder || 16), sx2 = o.shoulder || 16; // shoulders at the torso's edges
  const aw = o.armW || 11;
  const sway = Math.sin(t * 2.5) * 0.05 + Math.sin(p.phase || 0) * 0.25 * ww;
  // Arm angles (radians, 0 = forward, PI/2 = straight down). Every pose is blended by its weight.
  function arm(front) {
    let up, fore;
    if (front) { up = lerp(1.72 + sway, 0.02, reach); fore = lerp(1.2 + sway, 0, reach); }
    else { up = lerp(1.82 - sway, 0.15, reach); fore = lerp(1.35 - sway, 0.1, reach); }
    if (o.zombie) { const z = 1 - Math.min(1, Math.max(0, reach) * 1.5); up = lerp(up, (front ? 0.08 : 0.0) + sway * 0.4, z); fore = lerp(fore, (front ? 0.22 : 0.15) + sway * 0.4, z); }
    if (o.guard) { up = lerp(up, front ? 1.05 : 1.15, (1 - Math.max(0, reach)) * o.guard); fore = lerp(fore, front ? -0.5 : -0.35, (1 - Math.max(0, reach)) * o.guard); }
    up = lerp(up, front ? 0.75 : 0.95, p.block); fore = lerp(fore, front ? -1.15 : -0.95, p.block);
    up = lerp(up, front ? -0.55 : -0.2, p.win); fore = lerp(fore, (front ? -1.45 : -0.9) + Math.sin(t * 10) * 0.2, p.win);
    const au = Math.min(1, p.armsUp);
    up = lerp(up, front ? -1.5 : -1.7, au); fore = lerp(fore, front ? -1.45 : -1.65, au);
    return [up, fore];
  }
  function drawArm(front) {
    const sx = front ? sx2 : sx1;
    const [up, fore] = arm(front);
    const l1 = armLen * 0.52, l2 = armLen * 0.5 * (front ? 1 + Math.max(0, reach) * 0.3 : 1);
    const ex = sx + Math.cos(up) * l1, ey = shoulderY + Math.sin(up) * l1;
    const hx = ex + Math.cos(fore) * l2, hy = ey + Math.sin(fore) * l2;
    const upper = front ? o.sleeve : (o.sleeveDark || darken(o.sleeve, 0.85));
    const lower = o.forearm ? (front ? o.forearm : darken(o.forearm, 0.88)) : upper;
    const r = aw / 2;
    const wristR = r * (o.bell ? 1.5 : 0.82);
    limb(ctx, [[sx, shoulderY, r * 1.12], [ex, ey, r * 0.95], [hx, hy, wristR]], [upper, lower]);
    if (o.sleeveTop) { // short t-shirt sleeve over the upper arm
      const mx = lerp(sx, ex, 0.55), my = lerp(shoulderY, ey, 0.55);
      segPath(ctx, sx, shoulderY, r * 1.4, mx, my, r * 1.3); ctx.fillStyle = front ? o.sleeveTop : darken(o.sleeveTop, 0.85); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    }
    if (o.patch) ellipse(ctx, ex, ey, r * 0.85, r * 0.65, o.patch, up, INK, 1.5);
    if (o.cuff) { const cx = lerp(ex, hx, 0.86), cy = lerp(ey, hy, 0.86); segPath(ctx, lerp(ex, hx, 0.78), lerp(ey, hy, 0.78), wristR * 1.02, cx, cy, wristR * 1.02); ctx.fillStyle = o.cuff; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
    const fist = Math.max(p.block, reach, p.armsUp, p.win) > 0.4;
    if (front && o.hand) o.hand(ctx, hx, hy, fore, t, p);
    else if (!front && o.backHand) o.backHand(ctx, hx, hy, fore, t, p);
    else hand(ctx, hx, hy, fore, front ? o.skin : darken(o.skin, 0.9), fist, o.handSize || 1);
  }
  drawArm(false);
  // neck
  if (!o.noNeck) {
    const nx = 3 + p.reach * 6;
    limb(ctx, [[2, shoulderY + 2, 6], [nx, shoulderY - H * 0.07, 5.5]], o.skin, 0.1);
  }
  o.torso(ctx, H, squash, t, p);
  // front arm, drawn before the head so it never covers the face
  drawArm(true);
  // head last, with a little follow-through on hits and swings
  const headY = shoulderY - H * 0.12 + p.reach * 6;
  const hxp = 4 + p.reach * 8;
  ctx.save();
  ctx.translate(hxp, headY + 14); ctx.rotate(-p.recoil * 0.25 + p.lean * 0.4 + Math.sin(t * 2.5 + 1) * 0.02); ctx.translate(-hxp, -headY - 14);
  o.head(ctx, hxp, headY, t, p, f);
  ctx.restore();
  ctx.restore();
}

function eyes(ctx, x, y, f, color = INK, glasses = false) {
  if (f.flash > 0 || f.state === 'ko') {
    for (const dx of [0, 12]) { line(ctx, x + dx - 3, y - 3, x + dx + 3, y + 3, 2, INK); line(ctx, x + dx + 3, y - 3, x + dx - 3, y + 3, 2, INK); }
    return;
  }
  const blink = ((f.anim || 0) % 4.1) < 0.1;
  if (blink) { line(ctx, x - 3, y, x + 3, y, 2, color); line(ctx, x + 9, y, x + 15, y, 2, color); }
  else {
    ellipse(ctx, x, y, 2.8, 3.4, color, 0, null); ellipse(ctx, x + 12, y, 2.8, 3.4, color, 0, null);
    ellipse(ctx, x + 0.8, y - 1.2, 0.9, 0.9, '#fff', 0, null); ellipse(ctx, x + 12.8, y - 1.2, 0.9, 0.9, '#fff', 0, null);
  }
  if (glasses) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.moveTo(x + 19, y); ctx.arc(x + 12, y, 7, 0, Math.PI * 2); ctx.moveTo(x + 7, y); ctx.lineTo(x + 5, y); ctx.stroke(); ctx.fillStyle = 'rgba(190,230,255,0.25)'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.arc(x + 12, y, 6, 0, Math.PI * 2); ctx.fill(); }
}

export const LOOKS = {
  doomscroll: {
    // Her iPhone 15 after 10,000 hours of brainrot: hunched in a hoodie, wearing HER pink sweatpants.
    h: 140, accent: '#ff4fa3', legs: '#e59ab8', legStripe: '#fff', legCuff: '#d27fa1', baggy: true, sleeve: '#6f8f75', forearm: '#a8c49a', skin: '#a8c49a', zombie: true, shoes: '#f2f2f2',
    hunch: 0.14, hip: 12, legW: 14, armW: 11, shoulder: 22, stride: 12,
    torso(ctx, H, s, t) {
      const top = -H * 0.84 * s, bot = -H * 0.4 * s;
      // hood bunched up behind the "neck"
      ellipse(ctx, -10, top + 3, 19, 11, '#5f7a65', -0.25, INK, 3);
      torsoShape(ctx, top, bot, 27, 24, 26, '#7d9480');
      // torn hem
      ctx.fillStyle = '#7d9480'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-26, bot - 3); for (let i = 0; i <= 5; i++) ctx.lineTo(-26 + i * 10.4, bot + (i % 2 ? 6 : -1)); ctx.lineTo(26, bot - 3); ctx.fill(); ctx.stroke();
      // kangaroo pocket and drawstrings
      rrect(ctx, -15, bot - 25, 30, 16, 6, '#6b8270', INK, 2);
      line(ctx, -5, top + 3, -7, top + 22 + Math.sin(t * 3) * 2, 1.8, '#eeeeee'); line(ctx, 6, top + 3, 7, top + 19 + Math.sin(t * 3 + 1) * 2, 1.8, '#eeeeee');
      // rip with stitches
      line(ctx, -20, top + 16, -9, top + 24, 2, '#3e4f42');
      for (let i = 0; i < 4; i++) line(ctx, -19 + i * 3.5, top + 15 + i * 2.5, -17 + i * 3.5, top + 21 + i * 2.5, 1.5, '#3e4f42');
      // charger cable dangling from the back
      ctx.strokeStyle = '#eee'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, top + 6); ctx.bezierCurveTo(30, top + 30, 10, bot, 24, bot + 26 + Math.sin(t * 2) * 4); ctx.stroke();
      rrect(ctx, 21, bot + 24 + Math.sin(t * 2) * 4, 6, 8, 1.5, '#ddd', INK, 1.2);
    },
    head(ctx, x, y, t, p, f) {
      // the phone itself, with a soft screen glow
      ctx.save(); ctx.globalAlpha = 0.25 + Math.sin(t * 3) * 0.05;
      const glow = ctx.createRadialGradient(x, y - 10, 10, x, y - 10, 60); glow.addColorStop(0, '#ff7fc1'); glow.addColorStop(1, 'rgba(255,127,193,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 10, 60, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      rrect(ctx, x - 23, y - 48, 46, 78, 11, '#1d1d24');
      line(ctx, x + 23, y - 30, x + 23, y - 18, 3, '#3a3a44');
      const g = ctx.createLinearGradient(0, y - 40, 0, y + 22); g.addColorStop(0, '#ff4fa3'); g.addColorStop(1, '#4f7bff');
      rrect(ctx, x - 18, y - 42, 36, 66, 6, g, null);
      rrect(ctx, x - 7, y - 40, 14, 4, 2, '#111', null); // dynamic island
      // the "face": a play button that becomes angry eyes while attacking
      if (f.flash > 0 || f.state === 'ko') {
        for (const dx of [-7, 7]) { line(ctx, x + dx - 4, y - 16, x + dx + 4, y - 8, 2.5, '#fff'); line(ctx, x + dx + 4, y - 16, x + dx - 4, y - 8, 2.5, '#fff'); }
      } else if (Math.max(p.reach, p.heavy, p.cast) > 0.4) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(x - 12, y - 18); ctx.lineTo(x - 2, y - 13); ctx.lineTo(x - 12, y - 9); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 12, y - 18); ctx.lineTo(x + 2, y - 13); ctx.lineTo(x + 12, y - 9); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 5, y - 18); ctx.lineTo(x + 8, y - 9); ctx.lineTo(x - 5, y); ctx.closePath(); ctx.fill();
      }
      // like counter and comments
      ctx.fillStyle = '#fff'; ctx.font = 'bold 8px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.save(); ctx.translate(x - 15, y - 28); ctx.scale(FACING, 1); ctx.fillText('♥ 99+', FACING > 0 ? 0 : -22, 0); ctx.restore();
      rrect(ctx, x - 14, y + 4, 20, 4, 2, 'rgba(255,255,255,0.6)', null); rrect(ctx, x - 14, y + 10, 14, 4, 2, 'rgba(255,255,255,0.4)', null);
      const prog = (t * 0.4) % 1; rrect(ctx, x - 14, y + 17, 28, 3, 1, 'rgba(255,255,255,0.4)', null); rrect(ctx, x - 14, y + 17, 28 * prog, 3, 1, '#fff', null);
      // screen shine and the crack
      ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 18, y - 30); ctx.lineTo(x - 4, y - 42); ctx.lineTo(x + 4, y - 42); ctx.lineTo(x - 18, y - 18); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 18, y - 38); ctx.lineTo(x + 8, y - 30); ctx.lineTo(x + 12, y - 22); ctx.moveTo(x + 8, y - 30); ctx.lineTo(x - 2, y - 34); ctx.moveTo(x + 8, y - 30); ctx.lineTo(x + 16, y - 26); ctx.stroke();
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
    hand(ctx, x, y, a, t, p) { zombieHand(ctx, x, y, a, '#a8c49a', p); },
    backHand(ctx, x, y, a, t, p) { zombieHand(ctx, x, y, a, '#94b087', p); },
  },
  barry: {
    // Big Barry: the one and only employee of the Bucket Palace. Black tee, visor, headset, zero raises.
    h: 168, accent: '#ffd166', legs: '#3b3f4a', sleeve: '#f0c8a0', sleeveTop: '#1c1c22', skin: '#f0c8a0', shoes: '#222',
    shoulder: 38, hip: 22, legW: 20, armW: 17, stride: 11, handSize: 1.25, guard: 0.35,
    torso(ctx, H, s, t, p) {
      const top = -H * 0.84 * s, cy = -H * 0.5 * s;
      const jiggle = Math.sin(t * 9) * ((p.walkW || 0) > 0.3 || p.stomp ? 3 : 1) + p.recoil * 4;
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
      // collar
      ctx.strokeStyle = '#3a3a46'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(2, top - 2, 14, 0.4, Math.PI - 0.4); ctx.stroke();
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
      ctx.fillStyle = '#c9a227'; ctx.fillRect(-2, cy + 51, 7, 6);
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
      const angry = Math.max(p.heavy, p.stomp, p.armsUp, p.reach) > 0.3;
      line(ctx, x - 7, y - 11 + (angry ? 2 : 0), x + 1, y - 9 - (angry ? -1 : 0), 2.5, '#6b4a2b'); line(ctx, x + 6, y - 9, x + 14, y - 11 + (angry ? 3 : 0), 2.5, '#6b4a2b');
      // mouth: flat and fed up, open when attacking
      if (angry) { ellipse(ctx, x + 6, y + 10, 5, 4, '#7a2030', 0, INK, 2); }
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
      ellipse(ctx, 1, 0, 10, 9, '#f0c8a0', 0, INK, 2);
      ellipse(ctx, -1, -6, 4.5, 3, '#f0c8a0', -0.3, INK, 1.5);
      ctx.restore();
    },
  },
  professor: {
    // Professor Supply & Demand: tall, thin, tweed with elbow patches, mortarboard and a pointer.
    h: 150, accent: '#ffd166', legs: '#3d3a4b', sleeve: '#8b6b4a', patch: '#5a4430', skin: '#f1c9a5', shoes: '#3b2a1e',
    hunch: 0.05, shoulder: 21, hip: 11, legW: 11, armW: 11, stride: 17, guard: 0.15,
    torso(ctx, H, s) {
      const top = -H * 0.84 * s, bot = -H * 0.38 * s;
      // jacket tails that hang over the hips
      ctx.beginPath(); ctx.moveTo(-24, bot - 16); ctx.lineTo(-25, bot + 14); ctx.quadraticCurveTo(-12, bot + 18, -2, bot + 8); ctx.lineTo(2, bot + 8); ctx.quadraticCurveTo(12, bot + 18, 25, bot + 14); ctx.lineTo(24, bot - 16); ctx.closePath();
      ctx.fillStyle = '#7a5d40'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      torsoShape(ctx, top, bot, 26, 21, 24, '#8b6b4a');
      // tweed weave
      ctx.save(); ctx.globalAlpha = 0.12; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-20, top + 8 + i * 6); ctx.lineTo(20, top + 8 + i * 6); ctx.stroke(); }
      ctx.restore();
      // shirt, bow tie, lapels
      ctx.beginPath(); ctx.moveTo(-10, top - 1); ctx.lineTo(0, top + (bot - top) * 0.5); ctx.lineTo(10, top - 1); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, top - 1); ctx.lineTo(-4, top + 26); ctx.lineTo(-15, top + 10); ctx.closePath(); ctx.fillStyle = '#6f553a'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, top - 1); ctx.lineTo(4, top + 26); ctx.lineTo(15, top + 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(0, top + 6); ctx.lineTo(-9, top + 1); ctx.lineTo(-9, top + 11); ctx.closePath(); ctx.moveTo(0, top + 6); ctx.lineTo(9, top + 1); ctx.lineTo(9, top + 11); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
      ellipse(ctx, 0, top + 6, 2.5, 2.5, '#a02e22', 0, INK, 1);
      // buttons, pocket with pens
      ellipse(ctx, 0, top + (bot - top) * 0.66, 2, 2, '#3b2a1e', 0, null); ellipse(ctx, 0, top + (bot - top) * 0.82, 2, 2, '#3b2a1e', 0, null);
      line(ctx, 13, top + 22, 13, top + 14, 2.5, '#2e86de'); line(ctx, 17, top + 22, 17, top + 15, 2.5, '#c0392b');
      rrect(ctx, 9, top + 21, 13, 9, 2, '#755a3d', INK, 1.5);
    },
    head(ctx, x, y, t, p, f) {
      ellipse(ctx, x, y, 20, 23, '#f1c9a5');
      ctx.save(); ctx.globalAlpha = 0.15; ellipse(ctx, x - 8, y + 4, 9, 14, '#8a5a40', 0, null); ctx.restore();
      ellipse(ctx, x - 18, y - 2, 7, 10, '#eee', 0, INK, 2); ellipse(ctx, x + 19, y - 2, 6, 9, '#eee', 0, INK, 2);
      eyes(ctx, x - 5, y - 2, f, INK, true);
      // bushy brows and mustache (brows go furious when he attacks)
      const mad = Math.max(p.reach, p.heavy, p.cast) > 0.4 ? 3 : 0;
      line(ctx, x - 11, y - 12, x - 1, y - 11 + mad, 3, '#ddd'); line(ctx, x + 2, y - 11 + mad, x + 13, y - 12, 3, '#ddd');
      ctx.fillStyle = '#e8e8e8'; ctx.strokeStyle = 'rgba(42,31,45,0.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x - 1, y + 10, 8, 3.5, 0.1, 0, Math.PI * 2); ctx.ellipse(x + 9, y + 10, 8, 3.5, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (mad) ellipse(ctx, x + 4, y + 16, 4, 3, '#7a2030', 0, INK, 1.5); else line(ctx, x, y + 15, x + 8, y + 15, 2, INK);
      ellipse(ctx, x + 4, y + 2, 3, 2.5, '#e8b090', 0, null);
      // mortarboard
      ctx.fillStyle = '#1b1b24'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 28, y - 22); ctx.lineTo(x, y - 34); ctx.lineTo(x + 28, y - 22); ctx.lineTo(x, y - 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      rrect(ctx, x - 13, y - 24, 26, 10, 2, '#1b1b24', null);
      const sw = Math.sin(t * 4) * 2 + p.recoil * 6;
      line(ctx, x, y - 23, x + 22, y - 12 + sw, 2, '#ffd166');
      ellipse(ctx, x + 22, y - 10 + sw, 2.5, 3.5, '#ffd166', 0, null);
    },
    hand(ctx, x, y, a, t, p) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); line(ctx, 0, 0, 54, 0, 5, INK); line(ctx, 0, 0, 54, 0, 3, '#7a5530'); ellipse(ctx, 55, 0, 3, 3, '#c0392b', 0, null); ctx.restore(); hand(ctx, x, y, a, '#f1c9a5', true); },
    backHand(ctx, x, y) { rrect(ctx, x - 14, y - 18, 26, 32, 3, '#2e5f8a', INK, 2); line(ctx, x - 10, y - 18, x - 10, y + 14, 2, '#fff'); ctx.fillStyle = '#ffd166'; ctx.font = 'bold 7px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ECON', x + 1, y); },
  },
  dreamless: {
    // Dr. McDreamless: scrubs under a long white coat that flutters, perfect hair, endless drama.
    h: 155, accent: '#7bd3ff', legs: '#2f7fa8', sleeve: '#f4f7fb', cuff: '#3a9fd1', skin: '#e8b896', shoes: '#f4f4f4',
    shoulder: 21, hip: 11, legW: 12, armW: 12, stride: 17, guard: 0.3,
    torso(ctx, H, s, t, p) {
      const top = -H * 0.84 * s, bot = -H * 0.4 * s;
      torsoShape(ctx, top, bot, 24, 21, 22, '#3a9fd1');
      ctx.beginPath(); ctx.moveTo(-10, top); ctx.lineTo(0, top + 14); ctx.lineTo(10, top); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      // stethoscope
      ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, top + 10, 14, 0.2, Math.PI - 0.2); ctx.stroke();
      line(ctx, 9, top + 21, 12, top + 38, 3, '#333'); ellipse(ctx, 12, top + 42, 5, 5, '#bbb', 0, INK, 2);
      // the long white coat: two flowing panels that open over the scrubs
      const flow = Math.sin(t * 3) * 3 + (p.walkW || 0) * Math.sin((p.phase || 0) * 2) * 4 - (p.lean || 0) * 30 + (p.air || 0) * 8;
      const hem = -H * 0.12;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sgn * 9, top - 2);
        ctx.quadraticCurveTo(sgn * 28, top - 2, sgn * 28, top + 14);
        ctx.quadraticCurveTo(sgn * 29, (top + hem) / 2, sgn * 30 - flow, hem + Math.sin(t * 4 + sgn) * 2);
        ctx.quadraticCurveTo(sgn * 22 - flow, hem + 6, sgn * 12 - flow * 0.7, hem + 2);
        ctx.quadraticCurveTo(sgn * 13, (top + hem) / 2 + 10, sgn * 14, top + 26);
        ctx.lineTo(sgn * 6, top + 6);
        ctx.closePath();
        ctx.fillStyle = sgn < 0 ? '#e3e9f0' : '#f7fafc'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      }
      // coat pocket with a pen and the name badge
      rrect(ctx, 15, bot - 4, 11, 12, 2, '#eef2f6', INK, 1.5); line(ctx, 18, bot - 4, 18, bot - 11, 2, '#2e86de');
      rrect(ctx, -26, top + 18, 17, 10, 2, '#fff', INK, 1.5);
      ctx.fillStyle = '#2f7fa8'; ctx.font = 'bold 5px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Dr. McD', -17.5, top + 25);
      // blinking pager
      rrect(ctx, -25, bot - 8, 10, 12, 2, '#222', INK, 1.5); ctx.fillStyle = (t % 1) < 0.5 ? '#4cff8a' : '#1b5e33'; ctx.fillRect(-23, bot - 6, 6, 3);
    },
    head(ctx, x, y, t, p, f) {
      ellipse(ctx, x, y, 19, 22, '#e8b896');
      ctx.save(); ctx.globalAlpha = 0.14; ellipse(ctx, x - 8, y + 4, 8, 14, '#8a5a40', 0, null); ctx.restore();
      // the perfect TV-doctor hair, bouncing with every move
      const hb = Math.sin(t * 2) * 3 + p.recoil * 6 + (p.air || 0) * 4;
      ctx.fillStyle = '#3b2416'; ctx.beginPath(); ctx.moveTo(x - 20, y - 4); ctx.quadraticCurveTo(x - 22, y - 36, x + 6, y - 31); ctx.quadraticCurveTo(x + 36, y - 31 + hb, x + 23, y - 10); ctx.quadraticCurveTo(x + 8, y - 21, x - 20, y - 4); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#6b4430'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 10, y - 22); ctx.quadraticCurveTo(x + 8, y - 30, x + 22, y - 16); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 6, y - 28); ctx.quadraticCurveTo(x + 4, y - 32, x + 12, y - 28); ctx.stroke();
      eyes(ctx, x - 3, y - 2, f);
      line(ctx, x - 7, y - 9, x + 1, y - 11, 2.5, '#3b2416'); line(ctx, x + 6, y - 11, x + 14, y - 10, 2.5, '#3b2416');
      // dreamy smirk, gasp when hit
      if (f.flash > 0) ellipse(ctx, x + 4, y + 9, 3.5, 4, '#7a2030', 0, INK, 1.5);
      else { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 4, y + 8, 5, 0.3, Math.PI - 0.6); ctx.stroke(); }
      rrect(ctx, x - 12, y + 13, 26, 10, 4, '#bfe3f2', INK, 1.5);
      line(ctx, x - 12, y + 16, x - 19, y + 4, 1.2, '#9cc');
    },
  },
  nathan: {
    // Evil Nathan: one flowing cloak, wide sleeves, glowing void hands.
    h: 175, accent: '#c77dff', legs: '#000', sleeve: '#2b1d3d', sleeveDark: '#21162f', skin: '#3d2a55', noLegs: true, noNeck: true, armW: 13, bell: true, cuff: '#7a52c7', shoulder: 22,
    torso(ctx, H, s, t, p) {
      const top = -H * 0.84 * s;
      const sway = (p.walkW || 0) * Math.sin((p.phase || 0) * 2) * 6 - (p.lean || 0) * 25;
      // one flowing cloak: rounded shoulders, widening to a soft wavy hem
      const cloak = () => {
        ctx.beginPath();
        ctx.moveTo(-14, top - 8);
        ctx.bezierCurveTo(-36, top - 8, -44, top + 8, -44, top + 34);
        ctx.bezierCurveTo(-48, -H * 0.35, -54 - sway, -H * 0.15, -50 - sway, -10);
        for (let i = 0; i < 5; i++) {
          const x0 = -50 + i * 20, w = Math.sin(t * 3 + i * 1.3) * 4;
          ctx.quadraticCurveTo(x0 + 10 - sway * (1 - i / 5), -24 + w, x0 + 20 - sway * (1 - (i + 1) / 5), -8 + (i % 2) * 4);
        }
        ctx.bezierCurveTo(54, -H * 0.15, 48, -H * 0.35, 44, top + 34);
        ctx.bezierCurveTo(44, top + 8, 36, top - 8, 14, top - 8);
        ctx.closePath();
      };
      cloak();
      const g = ctx.createLinearGradient(0, top, 0, 0);
      g.addColorStop(0, '#2e2042'); g.addColorStop(0.7, '#1c1229'); g.addColorStop(1, '#120a1c');
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2.5; ctx.stroke();
      // soft folds
      ctx.save(); cloak(); ctx.clip();
      ctx.strokeStyle = 'rgba(155,107,255,0.22)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const fx of [-26, -8, 10, 28]) { ctx.beginPath(); ctx.moveTo(fx * 0.5, top + 26); ctx.quadraticCurveTo(fx * 1.1 - sway * 0.3, -H * 0.4, fx * 1.25 - sway * 0.6, -16); ctx.stroke(); }
      // the hem dissolves into nothing
      const fade = ctx.createLinearGradient(0, -50, 0, 0); fade.addColorStop(0, 'rgba(10,4,18,0)'); fade.addColorStop(1, 'rgba(155,107,255,0.35)');
      ctx.fillStyle = fade; ctx.fillRect(-70, -50, 140, 50);
      ctx.restore();
      // clasp
      ellipse(ctx, 0, top + 8, 6, 6, '#c9b8ff', 0, '#5a3d85', 2);
      ellipse(ctx, 0, top + 8, 2.5, 2.5, '#9b6bff', 0, null);
      // glowing emblem (a soft halo instead of an expensive canvas blur)
      ctx.save(); ctx.scale(FACING, 1);
      ctx.font = 'bold 30px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.globalAlpha = 0.35 + Math.sin(t * 3) * 0.1; ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeText('N', 0, -H * 0.5 * s);
      ctx.globalAlpha = 1; ctx.fillStyle = '#b48cff'; ctx.fillText('N', 0, -H * 0.5 * s); ctx.restore();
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
      ctx.strokeStyle = 'rgba(155,107,255,0.35)'; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = '#9b6bff'; ctx.lineWidth = 2.5; ctx.stroke();
      // the face is a soft void
      const vg = ctx.createRadialGradient(x + 2, y - 2, 2, x + 2, y - 2, 22);
      vg.addColorStop(0, '#000'); vg.addColorStop(0.75, '#06020c'); vg.addColorStop(1, 'rgba(6,2,12,0)');
      ctx.fillStyle = vg; ctx.beginPath(); ctx.ellipse(x + 2, y - 2, 19, 22, 0, 0, Math.PI * 2); ctx.fill();
      const glow = f.flash > 0 ? '#fff' : '#d4b3ff';
      const blink = (t % 4.3) < 0.1 ? 0.3 : 1;
      const narrow = Math.max(p.reach, p.heavy, p.cast, p.super) > 0.4 ? 0.6 : 1;
      ctx.save(); ctx.globalAlpha = 0.35; ellipse(ctx, x - 5, y - 4, 8, 5 * blink * narrow, '#c77dff', -0.25, null); ellipse(ctx, x + 9, y - 4, 8, 5 * blink * narrow, '#c77dff', 0.25, null); ctx.restore();
      ellipse(ctx, x - 5, y - 4, 4.5, 2.3 * blink * narrow, glow, -0.25, null); ellipse(ctx, x + 9, y - 4, 4.5, 2.3 * blink * narrow, glow, 0.25, null);
      if (p.cast > 0.3 || p.super > 0.3) { ctx.strokeStyle = '#c77dff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 2, y + 8, 6, 0, Math.PI); ctx.stroke(); }
    },
    hand(ctx, x, y, a, t) {
      ctx.save(); ctx.globalAlpha = 0.35; ellipse(ctx, x, y, 16, 16, '#9b6bff', 0, null); ctx.restore();
      const hg = ctx.createRadialGradient(x, y, 1, x, y, 10); hg.addColorStop(0, '#e2ccff'); hg.addColorStop(1, '#5a3d85');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) { const an = t * 5 + i * 2.1; ellipse(ctx, x + Math.cos(an) * 14, y + Math.sin(an) * 14, 2, 2, '#c77dff', 0, null); }
    },
    backHand(ctx, x, y) { ctx.globalAlpha = 0.8; ellipse(ctx, x, y, 7, 7, '#5a3d85', 0, null); ctx.globalAlpha = 1; },
  },
};

function zombieHand(ctx, x, y, a, skin, p) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  // three long fingers that wiggle, with little dark nails
  for (let i = 0; i < 3; i++) {
    const fa = (i - 1) * 0.35 + Math.sin((p.phase || 0) * 2 + i) * 0.12;
    const ex = 6 + Math.cos(fa) * 13, ey = Math.sin(fa) * 13;
    line(ctx, 4, 0, ex, ey, 6.5, INK); line(ctx, 4, 0, ex, ey, 3.5, skin);
    ellipse(ctx, ex, ey, 1.6, 1.6, '#3e4f42', 0, null);
  }
  ellipse(ctx, 2, 0, 7.5, 6.5, skin, 0, INK, 2.2);
  ctx.restore();
}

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

// A crescent "smear" that shows the path of a strike for a few frames.
const SWOOSH = {
  light: { cx: 0.3, cy: 0.72, r: 0.36, a0: -0.75, a1: 0.45, w: 0.55 },
  air: { cx: 0.3, cy: 0.55, r: 0.36, a0: -0.5, a1: 0.7, w: 0.55 },
  low: { cx: 0.1, cy: 0.2, r: 0.42, a0: -0.25, a1: 0.45, w: 0.5 },
  heavy: { cx: 0.22, cy: 0.62, r: 0.55, a0: -1.5, a1: 0.55, w: 1 },
  uppercut: { cx: 0.08, cy: 0.55, r: 0.44, a0: 1.0, a1: -1.55, w: 1 },
  teleportStrike: { cx: 0.22, cy: 0.62, r: 0.55, a0: -1.5, a1: 0.55, w: 1 },
  sweep: { cx: 0.05, cy: 0.22, r: 0.55, a0: 0.15, a1: 0.75, w: 1 },
  overhead: { cx: 0.18, cy: 0.5, r: 0.58, a0: -2.0, a1: 0.75, w: 1 },
};
function drawSwoosh(ctx, f, color) {
  const a = f.attack;
  if (!a || a.cast || a.phase === 'startup') return;
  const s = SWOOSH[a.type];
  if (!s) return;
  const d = ATTACKS[a.type];
  const k = a.phase === 'active' ? 1 : 1 - clamp01(a.t / (d.recovery * 0.45));
  if (k <= 0) return;
  const H = f.h;
  const cx = s.cx * H, cy = -s.cy * H, r = s.r * H;
  const span = a.phase === 'active' ? clamp01(a.t / Math.max(0.03, d.active * 0.6)) : 1;
  const a0 = s.a0, a1 = lerp(s.a0, s.a1, Math.max(0.25, span));
  const ccw = a1 < a0;
  ctx.save();
  ctx.globalAlpha = 0.85 * k;
  ctx.beginPath();
  ctx.arc(cx, cy, r, a0, a1, ccw);
  ctx.arc(cx - r * 0.12, cy, r * 0.8, a1, a0, !ccw);
  ctx.closePath();
  const g = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, color); g.addColorStop(1, '#ffffff');
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
}

// opts: scale, aura, freed, ghost (draw as a translucent afterimage, no shadow/effects)
export function drawFighter(ctx, f, t, opts = {}) {
  const p = animatedPose(f);
  ctx.save();
  ctx.translate(f.x, GROUND - f.y);
  if (!opts.ghost) {
    ctx.save(); ctx.globalAlpha *= 0.25 * Math.max(0.35, 1 - f.y / 400); ellipse(ctx, 0, f.y, (46 - Math.min(20, f.y / 8)) * (f.w || 80) / 80, 9, '#000', 0, null); ctx.restore();
  }
  if (opts.aura) {
    ctx.save();
    const r = 95 + Math.sin(t * 10) * 6;
    const g = ctx.createRadialGradient(0, -70, 10, 0, -70, r);
    g.addColorStop(0, 'rgba(255,92,138,0.55)'); g.addColorStop(1, 'rgba(255,92,138,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -70, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (!opts.ghost && p.dive > 0.5 && f.attack && f.attack.phase === 'active') {
    ctx.save(); ctx.globalAlpha = 0.4; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-f.facing * (20 + i * 8), -100 - i * 14); ctx.lineTo(-f.facing * (60 + i * 8), -150 - i * 14); ctx.stroke(); }
    ctx.restore();
  }
  FACING = f.facing;
  ctx.save();
  const sc = opts.scale || 1;
  // squash and stretch: stretch while flying up, squash on landing
  let sy = 1, sx = 1;
  if (!p.ko && !p.spin) {
    const air = f.onGround ? 0 : Math.max(-0.08, Math.min(0.12, (f.vy || 0) / 4500));
    sy = 1 + air - p.land * 0.14;
    sx = 1 - air * 0.6 + p.land * 0.1;
  }
  ctx.scale(f.facing * sc * sx, sc * sy);
  const isGoose = f.id === 'goose' || f.id === 'toerna';
  if (isGoose) {
    const look = f.id === 'toerna'
      ? (opts.freed ? { bow: '#4aa3ff', body: '#fff' } : { bow: '#8d8d8d', body: '#e9e9ee', shade: '#c9c9d2', wing: '#dcdce4', spiral: true })
      : { bow: opts.aura ? '#ff2d7a' : '#e8203f', lashes: true };
    drawGoose(ctx, f, p, t, look);
  } else {
    humanoid(ctx, f, p, t, LOOKS[f.id] || LOOKS.professor);
  }
  if (!opts.ghost) drawSwoosh(ctx, f, isGoose ? (f.id === 'goose' ? 'rgba(255,92,138,0.75)' : 'rgba(170,170,180,0.7)') : hexA((LOOKS[f.id] || LOOKS.professor).accent || '#ffffff', 0.75));
  ctx.restore();
  if (!opts.ghost && (f.dizzy > 0 || f.stunned > 0 || (f.state === 'ko' && f.t > 0.4))) dizzyStars(ctx, f.state === 'ko' ? -f.facing * f.h * 0.6 : 0, f.state === 'ko' ? -40 : -f.h - 16, t);
  ctx.restore();
}

function hexA(hex, a) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

// ---------- Pamela the cat ----------
// White with brown patches. Poses: run/leave, pounce, warn/fall/land (drop from the sky), cough (hairball), nap.
export const PAMELA = { fur: '#ffffff', shade: '#e9e3ea', patch: '#9a6a45', patchDark: '#7a4f32', belly: '#ffffff', collar: '#ff5c8a', eyes: '#7bd389', nose: '#ff8fab' };

function catHead(ctx, hx, hy, t, mood) {
  // ears (left ear brown)
  for (const [ex, col] of [[-9, PAMELA.patch], [7, PAMELA.fur]]) {
    ctx.beginPath(); ctx.moveTo(hx + ex - 6, hy - 9); ctx.lineTo(hx + ex, hy - 25); ctx.lineTo(hx + ex + 7, hy - 8); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + ex - 2, hy - 11); ctx.lineTo(hx + ex, hy - 19); ctx.lineTo(hx + ex + 3, hy - 11); ctx.closePath(); ctx.fillStyle = '#ffb3c7'; ctx.fill();
  }
  ctx.beginPath(); ctx.ellipse(hx, hy, 17, 14.5, 0, 0, Math.PI * 2); ctx.fillStyle = PAMELA.fur; ctx.fill();
  // brown patch over the left eye and ear
  ctx.save(); ctx.clip();
  ctx.beginPath(); ctx.ellipse(hx - 8, hy - 7, 11, 10, 0.4, 0, Math.PI * 2); ctx.fillStyle = PAMELA.patch; ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(hx, hy, 17, 14.5, 0, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  // face
  if (mood === 'sleep') {
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (const ex of [-4, 9]) { ctx.beginPath(); ctx.arc(hx + ex, hy - 2, 3.2, 0.2, Math.PI - 0.2); ctx.stroke(); }
  } else if (mood === 'fierce') {
    line(ctx, hx - 7, hy - 5, hx - 1, hy - 2, 2.5, INK); line(ctx, hx + 6, hy - 2, hx + 12, hy - 5, 2.5, INK);
  } else if (mood === 'wide') {
    for (const ex of [-4, 9]) { ellipse(ctx, hx + ex, hy - 2, 4.2, 4.6, PAMELA.eyes, 0, INK, 1.5); ellipse(ctx, hx + ex, hy - 2, 1.4, 1.4, INK, 0, null); }
  } else {
    const blink = (t % 3.3) < 0.12;
    for (const ex of [-4, 9]) {
      if (blink) line(ctx, hx + ex - 3, hy - 2, hx + ex + 3, hy - 2, 2, INK);
      else { ellipse(ctx, hx + ex, hy - 2, 3.4, 4.3, PAMELA.eyes, 0, INK, 1.5); ellipse(ctx, hx + ex, hy - 2, 1.1, 3.2, INK, 0, null); ellipse(ctx, hx + ex + 1, hy - 4, 0.9, 0.9, '#fff', 0, null); }
    }
  }
  ctx.fillStyle = PAMELA.nose; ctx.beginPath(); ctx.moveTo(hx + 1.5, hy + 3); ctx.lineTo(hx + 6.5, hy + 3); ctx.lineTo(hx + 4, hy + 6); ctx.closePath(); ctx.fill();
  if (mood === 'cough') ellipse(ctx, hx + 4, hy + 9, 3.5, 4, '#7a2030', 0, INK, 1.5);
  else { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx + 2, hy + 6, 2, 0.2, Math.PI - 0.2); ctx.arc(hx + 6, hy + 6, 2, 0.2, Math.PI - 0.2); ctx.stroke(); }
  for (const s2 of [-1, 1]) line(ctx, hx + 13, hy + 4 + s2 * 2, hx + 25, hy + 2 + s2 * 5, 1.2, INK);
  ellipse(ctx, hx - 15, hy + 7, 4, 2.4, 'rgba(255,110,150,0.4)', 0, null);
}

function catBody(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = PAMELA.fur; ctx.fill();
  ctx.save(); ctx.clip();
  // brown patches on the back and the rump
  ctx.fillStyle = PAMELA.patch;
  ctx.beginPath(); ctx.ellipse(-rx * 0.15, -ry * 0.75, rx * 0.42, ry * 0.6, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-rx * 0.85, -ry * 0.1, rx * 0.3, ry * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(rx * 0.45, -ry * 0.55, rx * 0.14, ry * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(120,100,140,0.12)'; ctx.fillRect(-rx, ry * 0.35, rx * 2, ry);
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.restore();
}

function catLeg(ctx, x1, y1, x2, y2) {
  line(ctx, x1, y1, x2, y2, 8, INK); line(ctx, x1, y1, x2, y2, 4.8, PAMELA.fur);
  ellipse(ctx, x2 + 2, y2, 4.4, 3.2, PAMELA.fur, 0, INK, 1.6);
}

function catTail(ctx, x0, y0, x1, y1, x2, y2) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 9.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
  ctx.strokeStyle = PAMELA.fur; ctx.lineWidth = 6; ctx.stroke();
  // brown tail tip
  ctx.strokeStyle = PAMELA.patch; ctx.lineWidth = 6; ctx.beginPath();
  ctx.moveTo(lerp(lerp(x0, x1, 0.8), lerp(x1, x2, 0.8), 0.8), lerp(lerp(y0, y1, 0.8), lerp(y1, y2, 0.8), 0.8)); ctx.lineTo(x2, y2); ctx.stroke();
}

function collar(ctx, hx, hy) {
  ctx.strokeStyle = INK; ctx.lineWidth = 6.5; ctx.beginPath(); ctx.arc(hx - 2, hy + 4, 13, 0.9, 2.3); ctx.stroke();
  ctx.strokeStyle = PAMELA.collar; ctx.lineWidth = 4; ctx.stroke();
  ellipse(ctx, hx - 4, hy + 17, 3.5, 3.5, '#ffd166', 0, INK, 1.5);
}

export function drawPamela(ctx, a, t) {
  if (a.phase === 'warn') {
    // a growing shadow and a warning where she is about to land
    const k = Math.min(1, a.t / 0.55);
    ctx.save(); ctx.translate(a.x, GROUND);
    ctx.globalAlpha = 0.25 + 0.3 * k; ellipse(ctx, 0, -2, 20 + 30 * k, 6 + 4 * k, '#000', 0, null);
    ctx.globalAlpha = 0.6 + Math.sin(t * 30) * 0.4;
    ctx.font = 'bold 26px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.strokeText('MEOW?!', 0, -26); ctx.fillStyle = '#ffd166'; ctx.fillText('MEOW?!', 0, -26);
    ctx.restore();
    return;
  }
  ctx.save();
  if (a.phase === 'fall' || a.phase === 'land') { ctx.save(); ctx.globalAlpha = 0.3; ellipse(ctx, a.x, GROUND - 2, 44, 8, '#000', 0, null); ctx.restore(); }
  ctx.translate(a.x, GROUND - a.y);
  ctx.scale(a.dir, 1);
  const cyc = Math.sin(t * 30);
  if (a.phase === 'cough') {
    // sitting up, hunched forward... *hack*
    const hack = a.t < 0.4 ? Math.sin(a.t * 40) * 3 : 0;
    catTail(ctx, -14, -6, -42, -2, -36, -26 + Math.sin(t * 4) * 4);
    catBody(ctx, -2, -28, 20, 25, -0.2);
    catLeg(ctx, 6, -16, 12, -2); catLeg(ctx, -2, -16, 2, -2);
    ctx.save(); ctx.translate(hack, 0); catHead(ctx, 12, -58 + Math.abs(hack), t, 'cough'); collar(ctx, 12, -58); ctx.restore();
    if (a.t < 0.45) { ctx.font = 'bold 16px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.save(); ctx.scale(a.dir, 1); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText('*hack*', a.dir * 24, -84); ctx.fillStyle = '#fff'; ctx.fillText('*hack*', a.dir * 24, -84); ctx.restore(); }
  } else if (a.phase === 'nap') {
    // a loaf that bullets bounce off
    const breathe = Math.sin(t * 3) * 1.5;
    ctx.save(); ctx.globalAlpha = 0.18 + Math.sin(t * 4) * 0.05; ellipse(ctx, 0, -26, 52, 40, '#ffd1e0', 0, null); ctx.restore();
    catTail(ctx, -28, -8, -10, 6, 22, -2);
    catBody(ctx, -4, -17 - breathe * 0.3, 34, 16 + breathe * 0.5, 0);
    catHead(ctx, 24, -24, t, 'sleep'); collar(ctx, 24, -24);
    ctx.save(); ctx.scale(a.dir, 1); ctx.font = 'bold 15px Fredoka, system-ui, sans-serif'; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.fillStyle = '#9b6bff'; ctx.fillText('z', a.dir * (30 + k * 20) + i * 4, -48 - k * 34); }
    ctx.restore();
  } else if (a.phase === 'fall' || a.phase === 'land') {
    const sq = a.phase === 'land' ? 1 - Math.sin(Math.min(1, a.t / 0.2) * Math.PI) * 0.25 : 1;
    ctx.scale(2 - sq, sq);
    catTail(ctx, -24, -30, -50, -60, -40, -78);
    catLeg(ctx, -18, -22, -34, -4); catLeg(ctx, -8, -22, -14, 0); catLeg(ctx, 12, -22, 22, 0); catLeg(ctx, 22, -22, 40, -6);
    catBody(ctx, 0, -28, 30, 16, a.phase === 'fall' ? -0.1 : 0);
    catHead(ctx, 30, -46, t, a.phase === 'fall' ? 'wide' : 'fierce'); collar(ctx, 30, -46);
  } else {
    const run = a.phase !== 'pounce';
    ctx.rotate(run ? 0 : -0.35);
    catTail(ctx, -26, -26, -50, -40 - cyc * 6, -44, -62);
    const legs = run ? [[-18, cyc * 10], [-8, -cyc * 10], [12, -cyc * 10], [22, cyc * 10]] : [[-18, -10], [-8, -6], [18, 14], [26, 18]];
    for (const [lx, sw] of legs) catLeg(ctx, lx, -18, lx + sw, -2);
    catBody(ctx, 0, -28, 32, 16, 0);
    catHead(ctx, 32, -44, t, run ? 'normal' : 'fierce'); collar(ctx, 32, -44);
    if (a.phase === 'pounce') {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(56 + i * 6, -80 + i * 4); ctx.lineTo(76 + i * 6, -30 + i * 4); ctx.stroke(); }
      ctx.strokeStyle = '#ff5c8a'; ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(56 + i * 6, -80 + i * 4); ctx.lineTo(76 + i * 6, -30 + i * 4); ctx.stroke(); }
    }
  }
  ctx.restore();
}

// Pamela's head on its own (HUD icon).
export function drawPamelaFace(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); catHead(ctx, 0, 0, t, 'normal'); ctx.restore();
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
  if (pr.amp) {
    // amplified: a golden pulse around a bigger projectile
    ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(t * 20) * 0.15;
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 60); g.addColorStop(0, 'rgba(255,209,102,0.9)'); g.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.scale(1.5, 1.5);
  }
  switch (pr.kind) {
    case 'hairball': {
      ctx.rotate(t * 9);
      ellipse(ctx, 0, 0, 15, 14, '#cbb8a6', 0, INK, 2.5);
      ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 7; i++) { const a = i * 0.9; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); ctx.quadraticCurveTo(Math.cos(a + 0.6) * 12, Math.sin(a + 0.6) * 12, Math.cos(a + 0.2) * 17, Math.sin(a + 0.2) * 17); ctx.stroke(); }
      ctx.rotate(-t * 9);
      ctx.strokeStyle = 'rgba(123,211,137,0.8)'; ctx.lineWidth = 2;
      for (const sx of [-8, 2, 12]) { ctx.beginPath(); ctx.moveTo(sx, -18); ctx.bezierCurveTo(sx - 5, -24, sx + 5, -28, sx, -34 - Math.sin(t * 8 + sx) * 2); ctx.stroke(); }
      break;
    }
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
  drawGoose(ctx, fake, animatedPose(fake), t, { bow: '#4aa3ff' });
  ctx.restore();
}
