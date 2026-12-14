import { createInput, emptyButtons } from './input.js';
import { Fighter, ATTACKS, PAMELA_MOVES } from './fighter.js';
import { createMatch, applyEffect } from './combat.js';
import { createAI } from './ai.js';
import { OPPONENTS, SPEAKERS } from './opponents.js';
import { drawFighter, drawProjectile, drawCheerToerna, drawBow, drawPamela, drawPamelaFace, GROUND, LOOKS } from './art.js';
import { drawStage, heart } from './stages.js';
import { drawHUD, banner, bubble, dialogBox, outlined, rr, font, menu, spawnHit, spawnConfetti, spawnDust, updateParts, drawParts, W, H } from './render.js';
import { INTRO, ENDING, CLIMAX, BEFORE_FINAL, STAGE_MUSIC } from './story.js';
import { MEMORIES } from './memories.js';
import * as audio from './audio.js';
import { createSuperSeq, stepSuperSeq, drawSuperSeq, SILLYALITIES, matchSillyality, finishLetters, SILLY_EVENTS, sillyByKind, sillyLine, spawnGore, stepGore, drawSillyality } from './finishers.js';
import { loadSave, writeSave, defaultSave } from './save.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput({ target: window });
let save = loadSave();
audio.setMuted(!!save.muted);
let scene = null;
let T = 0;
let shake = 0;
let flash = 0;
let flashColor = '#fff';
let tapQueued = false;
let fade = 0; // scene transition: fades in from dark after every scene change
let renderAlpha = 1; // how far we are between two simulation steps, for smooth drawing

// ---------- Layout ----------
let scale = 1;
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight;
  const s = Math.min(vw / W, vh / H);
  const cw = Math.floor(W * s), ch = Math.floor(H * s);
  canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
  scale = (cw * dpr) / W;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

function toLogical(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  const p = toLogical(e);
  if (scene && scene.tap) scene.tap(p.x, p.y);
  else tapQueued = true;
});

// ---------- Touch controls ----------
const isTouch = () => document.body.classList.contains('touch');
window.addEventListener('touchstart', () => document.body.classList.add('touch'), { passive: true, once: true });
if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
document.querySelectorAll('[data-btn]').forEach((el) => {
  const name = el.dataset.btn;
  const down = (e) => { e.preventDefault(); audio.unlock(); el.classList.add('on'); input.setTouch(name, true); if (el.setPointerCapture) try { el.setPointerCapture(e.pointerId); } catch { /* */ } };
  const up = (e) => { e.preventDefault(); el.classList.remove('on'); input.setTouch(name, false); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
});
window.addEventListener('gamepadconnected', () => { document.body.classList.add('pad'); toast('Controller connected!'); });
window.addEventListener('gamepaddisconnected', () => { document.body.classList.remove('pad'); });

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}

function setGrey(on) { canvas.classList.toggle('grey', on); }
function setFighting(on) { document.body.classList.toggle('fighting', on); }
function persist() { writeSave(save); }
function go(s) { if (scene && scene.exit) scene.exit(); scene = s; fade = scene ? 1 : 0; setFighting(false); setGrey(false); if (s.enter) s.enter(); }
const advancePressed = (b) => b.pressed.light || b.pressed.start || b.pressed.special || b.pressed.heavy;

// A puppet fighter for cutscenes and menus.
function puppet(id, x, facing) {
  const f = new Fighter({ id, name: id, ...(OPPONENTS.find((o) => o.id === id) || {}).stats });
  f.reset(x, facing);
  return f;
}

// ---------- Boot ----------
function BootScene() {
  const g = puppet('goose', 480, 1);
  return {
    update(dt, b) { g.anim += dt; if (b.any || tapQueued) { tapQueued = false; start(); } },
    tap() { start(); },
    draw(c) {
      drawStage(c, 'home', T);
      c.save(); c.translate(0, -40); drawFighter(c, g, T, { scale: 1.6 }); c.restore();
      outlined(c, 'A little game, made just for you', 480, 120, 34, '#fff', '#e8203f', 'center', 8);
      c.globalAlpha = 0.6 + Math.sin(T * 4) * 0.4;
      outlined(c, isTouch() ? 'Tap to start' : 'Press any button to start', 480, 520, 26, '#fff', '#2a1f2d', 'center', 6);
      c.globalAlpha = 1;
    },
  };
  function start() { audio.unlock(); audio.sfx('honk'); go(TitleScene()); }
}

// ---------- Title ----------
function TitleScene() {
  const g = puppet('goose', 250, 1);
  const n = puppet('nathan', 730, -1);
  let sel = 0, selA = 0, t0 = 0;
  function items() {
    const list = [];
    if (save.finished) list.push({ label: 'Play again', act: () => newGame() }, { label: 'Watch our memories', act: () => go(MemoriesScene()) });
    else if (save.stage > 0) list.push({ label: `Continue (Stage ${save.stage + 1})`, act: () => startStage(save.stage) }, { label: 'New game', act: () => newGame() });
    else list.push({ label: 'Start the story', act: () => newGame() });
    list.push({ label: `Difficulty: ${save.difficulty === 'silly' ? 'Silly (easy)' : 'Normal'}`, act: () => { save.difficulty = save.difficulty === 'silly' ? 'normal' : 'silly'; persist(); } });
    list.push({ label: 'How to play', act: () => go(HowToScene()) });
    list.push({ label: `Sound: ${save.muted ? 'off' : 'on'}`, act: () => { save.muted = !save.muted; audio.setMuted(save.muted); persist(); } });
    return list;
  }
  function newGame() { const d = save.difficulty, m = save.muted; save = { ...defaultSave(), difficulty: d, muted: m }; persist(); go(CutsceneScene({ ...INTRO, onDone: () => startStage(0) })); }
  const rect = (i) => ({ x: 330, y: 250 + i * 50, w: 300, h: 42 });
  return {
    enter() { audio.playMusic('title'); },
    update(dt, b) {
      g.anim += dt; n.anim += dt; t0 += dt;
      selA += (sel - selA) * (1 - Math.exp(-20 * dt));
      const list = items();
      if (b.pressed.down) { sel = (sel + 1) % list.length; audio.sfx('text'); }
      if (b.pressed.up) { sel = (sel + list.length - 1) % list.length; audio.sfx('text'); }
      if (b.pressed.light || b.pressed.start) { audio.sfx('select'); list[sel].act(); }
    },
    tap(x, y) {
      const list = items();
      list.forEach((it, i) => { const r = rect(i); if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) { sel = i; audio.sfx('select'); it.act(); } });
    },
    draw(c) {
      drawStage(c, 'home', T);
      c.save(); c.translate(0, 10); drawFighter(c, g, T, { scale: 1.3 }); c.restore();
      c.save(); c.globalAlpha = 0.85; drawFighter(c, n, T, { scale: 1.1 }); c.restore();
      const bounce = Math.sin(T * 2.2) * 4;
      // the logo drops in with a little overshoot
      const drop = Math.min(1, t0 * 2.2), pop = 1 + Math.sin(drop * Math.PI) * 0.12 * (1 - drop);
      c.save(); c.translate(480, 110 + bounce - (1 - drop * drop) * 160); c.scale(pop, pop);
      outlined(c, 'SILLY GOOSE', 4, 6, 86, 'rgba(42,31,45,0.35)', 'rgba(42,31,45,0.35)', 'center', 14);
      outlined(c, 'SILLY GOOSE', 0, 0, 86, '#ff5c8a', '#2a1f2d', 'center', 14);
      drawBow(c, 280, -58, 1.4, '#e8203f', 0.3 + Math.sin(T * 3) * 0.08);
      c.restore();
      c.globalAlpha = Math.min(1, Math.max(0, t0 * 2 - 0.4));
      outlined(c, 'and the Nathan Chronicles', 480, 160, 34, '#fff', '#9b6bff', 'center', 8);
      c.globalAlpha = Math.min(1, Math.max(0, t0 * 2.5 - 0.8));
      const list = items();
      menu(c, list, sel, Math.min(selA, list.length - 1), 330, 250, 300, 42, 50, T);
      c.globalAlpha = 1;
    },
  };
}

// ---------- How to play ----------
function HowToScene() {
  let page = 0;
  const back = () => go(TitleScene());
  return {
    update(dt, b) {
      if (b.pressed.right && page === 0) { page = 1; audio.sfx('text'); }
      else if (b.pressed.left && page === 1) { page = 0; audio.sfx('text'); }
      else if (b.pressed.light || b.pressed.start || b.pressed.special || b.pressed.heavy) { if (page === 0) { page = 1; audio.sfx('text'); } else back(); }
    },
    tap() { if (page === 0) page = 1; else back(); },
    draw(c) {
      drawStage(c, 'home', T);
      rr(c, 40, 30, 880, 480, 24); c.fillStyle = 'rgba(255,247,251,0.95)'; c.fill(); c.strokeStyle = '#2a1f2d'; c.lineWidth = 4; c.stroke();
      if (page === 0) {
        outlined(c, 'How to play', 480, 85, 42, '#ff5c8a', '#2a1f2d', 'center', 8);
        const cols = [
          ['Switch controller', ['Stick / D-pad: move', 'B: jump', 'Y: peck (light)', 'X: wing slap (heavy)', 'A: HONK (special)', 'L / R: block', 'ZL / ZR: call Pamela', '+: pause']],
          ['Keyboard', ['Arrows / WASD: move', 'Up / Space: jump', 'J: peck', 'K: wing slap', 'L: HONK', 'Shift: block', 'O: call Pamela', 'Enter: pause']],
          ['Touch', ['Left pad: move + jump', 'PECK: light', 'SLAP: heavy', 'HONK: special', 'BLOCK: block', 'PAMELA: cat attack', 'Tap: next line']],
        ];
        cols.forEach(([title, lines], i) => {
          const x = 70 + i * 285;
          outlined(c, title, x, 140, 24, '#9b6bff', 'rgba(0,0,0,0)', 'left', 0);
          c.font = font(19); c.fillStyle = '#2a1f2d'; c.textAlign = 'left';
          lines.forEach((l, j) => c.fillText(l, x, 172 + j * 27));
        });
        c.font = font(16); c.fillStyle = '#2a1f2d'; c.textAlign = 'center';
        c.fillText('Pair your Joy-Cons in Bluetooth settings to play with them.', 480, 430);
        c.globalAlpha = 0.6 + Math.sin(T * 4) * 0.4; c.fillText(isTouch() ? 'Tap for the move list' : 'Press PECK or → for the move list', 480, 480); c.globalAlpha = 1;
      } else {
        outlined(c, 'Move list', 480, 80, 40, '#ff5c8a', '#2a1f2d', 'center', 8);
        c.font = font(14); c.fillStyle = '#9a7a8a'; c.textAlign = 'center';
        c.fillText('→ = toward the enemy,  ← = away from the enemy', 480, 104);
        const goose = [
          ['Peck / Wing slap', 'PECK / SLAP'],
          ['Low peck', '↓ + PECK'],
          ['Uppercut', '↓ + SLAP'],
          ['Sweep (block it low)', '← + SLAP'],
          ['Honk Slam (block it high)', '→ + SLAP'],
          ['Goose Toss (unblockable)', 'BLOCK + PECK'],
          ['HONK / Goose Rush', 'HONK / → + HONK'],
          ['Amplified HONK (¼ meter)', 'BLOCK + HONK'],
          ['Breaker (½ meter)', '→ + BLOCK while hit'],
          ['SUPER (full meter)', 'SLAP + HONK'],
          ['Air peck / Dive bomb', 'PECK / SLAP in the air'],
          ['Low block', '↓ + BLOCK'],
        ];
        const pam = [['Pounce', 'PAMELA'], ['Cat from above', '↑ + PAMELA'], ['Hairball (slows)', '↓ + PAMELA'], ['Nap time (stops shots)', '← + PAMELA']];
        const row = (x, y, [name, input], w) => {
          c.font = font(16); c.textAlign = 'left'; c.fillStyle = '#2a1f2d'; c.fillText(name, x, y);
          c.textAlign = 'right'; c.fillStyle = '#ff2d7a'; c.fillText(input, x + w, y);
        };
        outlined(c, 'Silly Goose', 70, 136, 22, '#9b6bff', 'rgba(0,0,0,0)', 'left', 0);
        goose.forEach((m, i) => row(70, 162 + i * 26, m, 430));
        outlined(c, 'Pamela', 550, 136, 22, '#9b6bff', 'rgba(0,0,0,0)', 'left', 0);
        pam.forEach((m, i) => row(550, 162 + i * 26, m, 330));
        outlined(c, 'FINISH THEM!', 550, 300, 22, '#ff2d55', 'rgba(0,0,0,0)', 'left', 0);
        c.font = font(16); c.textAlign = 'left'; c.fillStyle = '#2a1f2d';
        c.fillText('On the final K.O., quickly enter:', 550, 324);
        SILLYALITIES.forEach((sl, i) => row(550, 350 + i * 24, [sl.name[0] + sl.name.slice(1).toLowerCase().replace(/'s/, "'s"), sl.keys], 330));
        c.font = font(13); c.textAlign = 'left'; c.fillStyle = '#9a7a8a';
        c.fillText('Every enemy has their own SUPER too. Watch out.', 550, 456);
        c.font = font(16); c.textAlign = 'center'; c.fillStyle = '#2a1f2d';
        c.globalAlpha = 0.6 + Math.sin(T * 4) * 0.4; c.fillText(isTouch() ? 'Tap to go back' : 'Press PECK to go back', 480, 490); c.globalAlpha = 1;
        drawPamelaFace(c, 650, 124, 0.8, T);
      }
    },
  };
}

// ---------- Debug: character gallery (?scene=gallery&pose=heavy&phase=active) ----------
function GalleryScene(pose = 'idle', phase = 'active') {
  const ids = ['goose', 'doomscroll', 'barry', 'professor', 'dreamless', 'toerna', 'nathan'];
  const fs = ids.map((id) => puppet(id, 0, 1));
  function apply(f) {
    f.attack = null; f.flash = 0; f.y = 0; f.vy = 0; f.vx = 0; f.launched = false;
    if (['light', 'heavy', 'uppercut', 'low', 'stomp', 'super', 'rush', 'cast', 'sweep', 'overhead', 'throw'].includes(pose)) {
      f.setState('attack'); f.attack = { type: pose === 'cast' ? 'light' : pose, phase, t: phase === 'recovery' ? 0.05 : 0.03, cast: pose === 'cast' };
    } else if (pose === 'walk') { f.setState('walk'); f.vx = 240; }
    else if (pose === 'hit') { f.setState('hitstun'); f.flash = 0.1; }
    else if (pose === 'jump') { f.setState('jump'); f.y = 50; f.vy = 300; }
    else f.setState(pose === 'win' ? 'victory' : pose);
  }
  return {
    update(dt) { for (const f of fs) { apply(f); f.anim += dt; f.t += dt; } },
    draw(c) {
      c.fillStyle = '#f3e9f7'; c.fillRect(0, 0, W, H);
      fs.forEach((f, i) => {
        const row = i < 4 ? 0 : 1, col = row ? i - 4 : i;
        f.x = row ? 200 + col * 280 : 130 + col * 235;
        c.save(); c.translate(0, (row ? 520 : 255) - GROUND);
        drawFighter(c, f, T, { freed: false });
        c.restore();
      });
      outlined(c, `pose: ${pose} (${phase})`, 480, 30, 22, '#fff', '#2a1f2d', 'center', 5);
    },
  };
}

// ---------- Cutscene ----------
function CutsceneScene(cfg) {
  const actors = {};
  for (const [id, a] of Object.entries(cfg.actors || {})) {
    actors[id] = { f: puppet(id, a.x, a.facing), visible: !a.hidden, freed: a.freed, alpha: 1, scale: 1, small: a.small, vx: 0 };
  }
  let i = 0, shown = 0, lastChar = 0, extra = { ...(cfg.extra || {}) };
  const parts = [];
  function act(what) {
    switch (what) {
      case 'grey': setGrey(true); audio.stopMusic(); break;
      case 'color': setGrey(false); audio.playMusic('groningen'); break;
      case 'nathan': actors.nathan = { f: puppet('nathan', 700, -1), visible: true, alpha: 0, scale: 1, vx: 0 }; flash = 0.5; flashColor = '#9b6bff'; audio.sfx('nathan'); shake = 0.4; break;
      case 'shake': shake = 0.6; audio.sfx('heavyhit'); break;
      case 'kidnap': if (actors.toerna) actors.toerna.vx = 500; audio.sfx('whoosh'); break;
      case 'nathanLeave': if (actors.nathan) actors.nathan.leaving = true; break;
      case 'nathanVanish': if (actors.nathan) actors.nathan.leaving = true; audio.sfx('ko'); break;
      case 'returned': setGrey(false); extra.returned = true; spawnConfetti(parts, 120); audio.sfx('powerup'); break;
      case 'toernaArrive': actors.toerna = { f: puppet('toerna', 1000, -1), visible: true, freed: true, alpha: 1, scale: 1, vx: -420, stopAt: 600 }; audio.sfx('honk'); break;
      default: break;
    }
  }
  function next() {
    i++; shown = 0; lastChar = 0;
    if (i >= cfg.lines.length) { cfg.onDone(); return; }
    if (cfg.lines[i].do) act(cfg.lines[i].do);
  }
  function advance() {
    const line = cfg.lines[i];
    if (shown < line.text.length) shown = line.text.length; else { audio.sfx('select'); next(); }
  }
  return {
    enter() { if (cfg.music) audio.playMusic(cfg.music); if (cfg.lines[0].do) act(cfg.lines[0].do); },
    update(dt, b) {
      const line = cfg.lines[i];
      if (!line) return;
      shown = Math.min(line.text.length, shown + dt * 42);
      if (Math.floor(shown / 3) > lastChar) { lastChar = Math.floor(shown / 3); audio.sfx('text'); }
      for (const a of Object.values(actors)) {
        a.f.anim += dt;
        // actors that move around walk instead of sliding
        a.f.vx = a.vx || 0; a.f.setState(a.vx ? 'walk' : 'idle');
        if (a.vx) { a.f.x += a.vx * dt; if (a.stopAt && ((a.vx < 0 && a.f.x <= a.stopAt) || (a.vx > 0 && a.f.x >= a.stopAt))) { a.f.x = a.stopAt; a.vx = 0; } if (a.f.x > 1100) a.visible = false; }
        if (a.leaving) { a.scale *= Math.pow(0.15, dt); a.alpha = Math.max(0, a.alpha - dt); if (a.alpha <= 0) a.visible = false; }
        else if (a.alpha < 1) a.alpha = Math.min(1, a.alpha + dt * 2);
      }
      // The speaker faces whoever they talk to and bounces a little.
      updateParts(parts, dt);
      if (b.pressed.start) { audio.sfx('select'); cfg.onDone(); return; }
      if (advancePressed(b)) advance();
    },
    tap() { advance(); },
    draw(c) {
      drawStage(c, cfg.stage, T, { ...extra, detective: cfg.stage === 'hospital' });
      const line = cfg.lines[i];
      for (const [id, a] of Object.entries(actors)) {
        if (!a.visible) continue;
        c.save(); c.globalAlpha = a.alpha;
        const talking = line && line.who === id;
        c.translate(a.f.x, GROUND); c.scale(a.scale * (a.small ? 0.8 : 1), a.scale * (a.small ? 0.8 : 1)); c.translate(-a.f.x, -GROUND - (talking ? Math.abs(Math.sin(T * 10)) * 4 : 0));
        drawFighter(c, a.f, T, { freed: a.freed });
        c.restore();
      }
      drawParts(c, parts);
      if (line) {
        const sp = SPEAKERS[line.who] || { name: line.who, color: '#888' };
        dialogBox(c, sp, line.text, shown, T, isTouch() ? 'tap to continue' : 'press PECK / Enter to skip');
      }
      if (cfg.title && i === 0) {
        outlined(c, cfg.title, 480, 240, 38, '#fff', '#2a1f2d', 'center', 8);
      }
    },
  };
}

// ---------- Stage flow ----------
function playerFor(difficulty) {
  const r = new Set(save.rewards);
  const p = new Fighter({ id: 'goose', name: 'Silly Goose', maxHp: 100 + (r.has('bucket') ? 20 : 0), speed: 285, dmgMul: r.has('drama') ? 1.1 : 1, defMul: (r.has('sweatpants') ? 1.15 : 1) * (difficulty === 'silly' ? 1.3 : 1), projectile: 'honk', assist: 'pamela' });
  p.meter = r.has('degree') ? 50 : 0;
  return p;
}

function startStage(index) {
  save.stage = index; persist();
  const opp = OPPONENTS[index];
  const lines = index === 5 ? [...BEFORE_FINAL, ...opp.intro] : opp.intro;
  const actors = { goose: { x: 300, facing: 1 }, [opp.id]: { x: 660, facing: -1 } };
  if (index === 5) actors.toerna = { x: 150, facing: 1, freed: true };
  go(CutsceneScene({ stage: opp.stage, music: STAGE_MUSIC[opp.stage], title: opp.title, actors, lines, onDone: () => go(FightScene(index)) }));
}

// ---------- Fight ----------
// Every fighter's own ultimate (full meter: HEAVY + SPECIAL).
const ULTIMATES = {
  goose: { name: 'SUPER HONK!', sub: 'silly goose mode: maximum', beam: 'H O N K', glyphs: ['♥', '!'], c1: '#ff5c8a', c2: '#ffd166', rgb: '255,92,138', hitWord: 'MEGA HONK!' },
  doomscroll: { name: 'INFINITE SCROLL', sub: '"just one more video..."', beam: '▶ AUTOPLAY ▶', glyphs: ['♥', '▶', '+1'], c1: '#ff4fa3', c2: '#4f7bff', rgb: '255,79,163', hitWord: 'BRAINROT!', effect: 'dizzy', line: 'Watch this. And this. And THIS.' },
  barry: { name: 'FAMILY BUCKET SLAM', sub: 'unpaid overtime: activated', beam: 'BUCKET!', glyphs: ['🍗', '🍟'], c1: '#d7263d', c2: '#ffd166', rgb: '215,38,61', hitWord: 'EXTRA CRISPY!', effect: 'stun', line: 'You want a bucket? HAVE A BUCKET.' },
  professor: { name: 'FINAL EXAM', sub: 'geen herkansing', beam: 'F  F  F', glyphs: ['F', '?', '📄'], c1: '#c9a227', c2: '#2e86de', rgb: '201,162,39', hitWord: 'ONVOLDOENDE!', effect: 'stun', line: 'Pennen neer! Tentamen begint NU!' },
  dreamless: { name: 'CODE BLUE', sub: 'everyone, clear the hallway', beam: 'CLEAR!', glyphs: ['⚡', '✚'], c1: '#5bc0eb', c2: '#ffffff', rgb: '91,192,235', hitWord: 'FLATLINED!', effect: 'stun', line: 'Seriously. I need you to CLEAR.' },
  toerna: { name: 'I CAN\'T DO NATHAN', sub: '...', beam: 'n o t h i n g', glyphs: ['...', '∅'], c1: '#8d8d8d', c2: '#d0d0d8', rgb: '170,170,180', hitWord: '...', effect: 'slow', line: 'I can\'t do Nathan.' },
  nathan: { name: 'THE VOID STARE', sub: 'look into the nothing', beam: 'N O T H I N G', glyphs: ['∅', '✦'], c1: '#3d1a66', c2: '#9b6bff', rgb: '155,107,255', hitWord: 'NOTHING!', effect: 'stun', line: 'Look at me. There is nothing behind my eyes. That is the point.' },
};

const SPECIAL_COLORS = {
  jasper: '#33e0ff', patryk: '#ffd166', stomp: '#ff8c42', groundpound: '#ff8c42', bellybump: '#e8203f',
  popquiz: '#c9a227', marketcrash: '#ff4d4d', monologue: '#5bc0eb', defib: '#7bd3ff', greywave: '#b0b0b0',
  voidpillar: '#9b6bff', teleport: '#9b6bff',
};
const SPECIAL_LINES = {
  jasper: ['Have you heard this one? It\'s from Jasper\'s notes!'],
  stomp: ['Minimum wage. MAXIMUM STOMP.', 'This is my cardio for the week.'],
  groundpound: ['Fresh out of the fryer!', 'Lunch break is OVER!'],
  bellybump: ['Make way, I have three orders waiting!', 'Coming through, hot oil!'],
  popquiz: ['Overhoring! In het Nederlands!', 'Vraag 1: wat is "gezellig"? Te laat!'],
  marketcrash: ['De markt CRASHT! Letterlijk!'],
  monologue: ['*takes a deep breath* Let me tell you about my feelings...'],
  defib: ['CLEAR!'],
  teleport: ['Behind you. Nothing personal.'],
};
function FightScene(index) {
  const opp = OPPONENTS[index];
  const isNathan = opp.id === 'nathan';
  const diff = save.difficulty;
  const p1 = playerFor(diff);
  const p2 = new Fighter({ ...opp.stats, id: opp.id, name: opp.name, projectile: opp.projectile, specials: opp.specials, dmgMul: (opp.stats.dmgMul || 1) * (diff === 'silly' ? 0.6 : 1) });
  const match = createMatch({ p1, p2, roundsToWin: isNathan ? 1 : 2, roundTime: isNathan ? 999 : 60 });
  const ai = createAI(opp.ai, diff);
  const parts = [];
  const bubbles = [];
  const ghost = [1, 1];
  let bannerText = null, bannerT = 0, bannerColor = '#ff5c8a', bannerSmall = false;
  let idleT = 0;
  let paused = false, pauseSel = 0, pauseA = 0;
  let endT = 0;
  // game feel: hit-stop freeze frames, a camera that follows the action, afterimages, combos
  let hitstop = 0, hitVictim = null, stash = {};
  const cam = { x: 480, y: 270, z: 1 };
  const trails = [[], []];
  const airborne = [false, false];
  const combo = [{ n: 0, t: 9 }, { n: 0, t: 9 }];
  const ghostHold = [0, 0], lastHp = [p1.hp, p2.hp];
  const portraits = [portraitImg('goose', 1), portraitImg(opp.id, -1)];
  const stats = { honks: 0, hits: 0, stuns: 0 };
  const seenSpecials = new Set();
  let idleSaid = false;
  let climax = null, climaxDone = false, sillyMode = false;
  let superFx = null, slowmo = 0, superSeq = null;
  let finisher = null;
  const extra = { detective: opp.stage === 'hospital' };

  function say(who, text, life = 2) {
    if (bubbles.some((b) => b.who === who)) return;
    bubbles.push({ who, text, t: 0, life });
  }
  function showBanner(text, color = '#ff5c8a', small = false) { bannerText = text; bannerT = 0; bannerColor = color; bannerSmall = small; }

  // FINISH THEM: on the deciding KO against a regular opponent, down, forward, HONK = SILLYALITY.
  let finish = null, finishUsed = false, wrapped = false, remains = null;
  const canFinish = !isNathan && opp.id !== 'toerna';
  function startFinish() {
    finishUsed = true;
    finish = { t: 0, seq: [], state: 'prompt' };
    match.paused = true;
    p2.hp = 0; p2.attack = null; p2.state = 'hitstun'; p2.stun = 9; p2.locked = true; p1.locked = true; p1.attack = null; p1.setState('idle');
    match.world.projectiles = []; match.world.assists = [];
    showBanner('FINISH THEM!', '#ff2d55');
    audio.sfx('nathan'); shake = 0.4;
  }
  function endFinish() {
    if (finish && finish.kind && finish.kind !== 'gift') remains = finish;
    finish = null; match.paused = false; p1.locked = false; p2.locked = false; p2.stun = 0; p1.attack = null;
  }
  function updateFinish(dt, b) {
    const f = finish; f.t += dt;
    p1.anim += dt; p2.anim += dt;
    if (f.state === 'prompt') {
      p2.stunned = 1;
      const P = b.pressed;
      const letters = finishLetters(P, p1.facing);
      if (letters.length) f.seq = [...f.seq, ...letters].slice(-4);
      const m = letters.length ? matchSillyality(f.seq) : null;
      if (m) {
        f.state = 'silly'; f.t = 0; f.kind = m.id; f.ei = 0; stats.silly = m.name;
        p1.attack = m.id === 'gift' || m.id === 'pop' ? { type: 'super', phase: 'startup', t: 0, fx: true } : null;
        if (m.id === 'snack') say('p1', 'Pamela... dinner time.', 1.6);
        if (m.id === 'stomp') say('p1', 'Look up.', 1.4);
        audio.sfx('powerup'); flash = 0.3; flashColor = '#ff5c8a';
      } else if (((P.light || P.heavy || P.special || P.assist) && f.t > 0.8) || f.t > 6) { // ignore button mashing from the killing blow
        spawnHit(parts, p2.x, GROUND - p2.h * 0.6, true, false, 'heavy'); audio.sfx('heavyhit'); shake = 0.4;
        endFinish();
      }
      return;
    }
    if (f.kind !== 'gift') {
      const evs = SILLY_EVENTS[f.kind] || [];
      while (f.ei < evs.length && evs[f.ei].at <= f.t) {
        const e = evs[f.ei++];
        if (e.sfx) audio.sfx(e.sfx);
        if (e.sfx2) audio.sfx(e.sfx2);
        if (e.shake) shake = Math.max(shake, e.shake);
        if (e.flash) { flash = 0.4; flashColor = e.flash; }
        if (e.honk) p1.attack = { type: 'super', phase: 'active', t: 0, fx: true };
        if (e.pop) { spawnGore(f, p2, f.kind); spawnHit(parts, p2.x, GROUND - p2.h * 0.5, true, false, 'super'); hitstop = 0.12; hitVictim = null; }
        if (e.word) parts.push({ type: 'word', text: e.word, x: f.kind === 'snack' ? p2.x + 40 : p2.x, y: GROUND - p2.h - 40, vx: 0, vy: -50, life: 1.2, t: 0, size: 58, color: e.word === '*burp*' ? '#ffb3c7' : '#ff2d55' });
        if (e.burp) f.bits.push({ x: p2.x + 40, y: GROUND - 150, vx: 260, vy: -420, rot: 0, vr: 12, w: 30, h: 10, color: '#fff', bone: true });
        if (e.done) {
          f.doneT = f.t; p1.attack = null; p1.setState('victory');
          spawnConfetti(parts, 50); audio.sfx('win'); showBanner('SILLYALITY!', '#ffd166');
        }
      }
      stepGore(f, dt);
      if (f.t > sillyByKind(f.kind).dur) endFinish();
      return;
    }
    // the sillyality itself
    if (f.t > 0.7 && !f.honked) { f.honked = true; p1.attack = { type: 'super', phase: 'active', t: 0, fx: true }; audio.sfx('bighonk'); shake = 0.8; }
    if (f.t > 1.6 && !wrapped) {
      wrapped = true; p1.attack = null; p1.setState('victory');
      spawnConfetti(parts, 90); spawnHit(parts, p2.x, GROUND - 60, true, false, 'super');
      audio.sfx('win'); flash = 0.4; flashColor = '#fff';
      showBanner('SILLYALITY!', '#ffd166');
      f.doneT = f.t;
    }
    if (f.t > sillyByKind('gift').dur) endFinish();
  }

  // Every fighter's ultimate turns into a short cinematic once it connects (see finishers.js).
  function startSuperSeq(attacker, target) {
    superSeq = createSuperSeq(attacker, target);
    superFx = null; match.paused = true; match.world.projectiles = [];
    target.attack = null; target.setState('hitstun'); target.stun = 9;
  }
  function updateSuperSeq(dt) {
    const s = superSeq, A = s.attacker, D = s.target, u = ULTIMATES[A.id] || ULTIMATES.goose;
    A.anim += dt; D.anim += dt;
    const side = D === p2 ? 0 : 1;
    for (const bt of stepSuperSeq(s, dt)) {
      if (bt.sfx) audio.sfx(bt.sfx);
      if (bt.shake) shake = Math.max(shake, bt.shake);
      if (!bt.dmg) continue;
      D.hp = Math.max(0, D.hp - bt.dmg * (A.dmgMul || 1));
      D.flash = 0.12;
      combo[side].n++; combo[side].t = 0;
      if (A === p1) stats.hits++;
      const hx = D.x + (Math.random() - 0.5) * 40, hy = GROUND - D.y - D.h * (0.35 + Math.random() * 0.4);
      spawnHit(parts, hx, hy, !!bt.final, false, 'super');
      if (!bt.sfx) audio.sfx(bt.final ? 'heavyhit' : 'hit');
      hitstop = bt.final ? 0.14 : 0.035; hitVictim = D;
      if (bt.word) parts.push({ type: 'word', text: bt.word, x: D.x, y: GROUND - D.y - D.h - 30, vx: 0, vy: -50, life: bt.final ? 1.4 : 0.8, t: 0, size: bt.final ? 54 : 34, color: bt.final ? u.c1 : '#ffd166' });
      if (bt.final) { flash = 0.35; flashColor = u.c2; if (A === p1) spawnConfetti(parts, 30); }
    }
    if (!s.done) return;
    superSeq = null; match.paused = false;
    A.attack = null; A.setState('idle');
    const dir = D.x >= A.x ? 1 : -1;
    D.stun = 0.9; D.vx = dir * 520;
    if (D.hp <= 0) { D.setState('ko'); D.vy = 420; D.y = Math.max(D.y, 1); }
    else {
      D.setState('hitstun'); D.vy = 380; D.y = Math.max(D.y, 1); D.launched = true;
      if (u.effect) applyEffect(match.world, D, u.effect);
    }
    slowmo = 0.35;
  }

  match.interceptKO = () => {
    if (!isNathan) {
      if (!canFinish || finishUsed || match.wins[0] < match.roundsToWin - 1) return false;
      startFinish();
      return true;
    }
    if (finisher) return true;
    finisher = { t: 0, done: false };
    match.paused = true;
    p2.hp = 0; p2.attack = null; p2.state = 'hitstun'; p2.locked = true; p1.locked = true; p1.attack = null; p1.setState('idle');
    match.world.projectiles = [];
    showBanner(CLIMAX.finishPrompt, '#ff2d7a');
    return true;
  };

  function startClimax() {
    climax = { t: 0, stage: 'enough', mash: 0, shown: 0 };
    climaxDone = true;
    match.paused = true;
    p1.locked = true; p2.locked = true; p1.attack = null; p2.attack = null;
    match.world.projectiles = [];
    audio.stopMusic();
    audio.sfx('nathan');
    shake = 0.5;
  }

  function updateClimax(dt, b) {
    const c = climax; c.t += dt;
    p1.anim += dt; p2.anim += dt;
    if (c.stage === 'enough') {
      p2.attack = { type: 'super', phase: 'startup', t: 0, fx: true };
      if (c.t > 1.8) { c.stage = 'title'; c.t = 0; setGrey(true); flash = 0.4; flashColor = '#000'; shake = 1; audio.sfx('heavyhit'); audio.sfx('ko'); p1.hp = Math.max(1, Math.round(p1.maxHp * 0.08)); ghost[0] = p1.hp / p1.maxHp; p1.setState('ko'); p2.attack = null; }
    } else if (c.stage === 'title') {
      if (c.t > 2.2) { c.stage = 'despair'; c.t = 0; }
    } else if (c.stage === 'despair') {
      c.shown = Math.min(CLIMAX.despair.length, c.shown + dt * 14);
      if (c.t > 3.2) { c.stage = 'cheer'; c.t = 0; audio.sfx('honk'); }
    } else if (c.stage === 'cheer') {
      if (c.t > 2.6) { c.stage = 'mash'; c.t = 0; }
    } else if (c.stage === 'mash') {
      c.mash = Math.max(0, c.mash - dt * 0.12);
      const pressedAny = b.any || c.tapped;
      c.tapped = false;
      if (pressedAny) { c.mash += diff === 'silly' ? 0.16 : 0.1; audio.sfx('mash'); shake = Math.max(shake, 0.08); }
      if (c.mash >= 1) {
        c.stage = 'rise'; c.t = 0; setGrey(false); flash = 0.8; flashColor = '#fff';
        audio.sfx('powerup'); audio.playMusic('silly');
        sillyMode = true;
        p1.hp = p1.maxHp; ghost[0] = 1; p1.setState('victory'); p1.meter = 100;
        p1.dmgMul *= 1.6; p1.speed *= 1.25; p1.defMul *= 2;
        showBanner(CLIMAX.mode, '#ff2d7a');
        spawnConfetti(parts, 60);
      }
    } else if (c.stage === 'rise') {
      if (c.t > 1.8) { climax = null; match.paused = false; p1.locked = false; p2.locked = false; p1.setState('idle'); }
    }
  }

  function updateFinisher(dt, b) {
    const f = finisher; f.t += dt;
    p1.anim += dt; p2.anim += dt;
    if (!f.done) {
      p2.flash = 0; p2.state = 'hitstun'; p2.stun = 1;
      if ((b.pressed.special || b.pressed.light || b.pressed.heavy || f.tapped) && f.t > 0.6) {
        f.done = true; f.t = 0;
        p1.attack = { type: 'super', phase: 'active', t: 0, cast: true, hasHit: true, fx: true };
        audio.sfx('bighonk'); shake = 1.2; flash = 0.6; flashColor = '#ff5c8a';
        f.rings = [];
      }
      f.tapped = false;
      return;
    }
    if (f.rings.length < 8 && f.t > f.rings.length * 0.08) f.rings.push({ t: 0 });
    for (const r of f.rings) r.t += dt;
    if (f.t > 0.4) { p2.x += 900 * dt; p2.y += 300 * dt; p2.setState('ko'); }
    if (f.t > 0.5 && !f.title) { f.title = true; showBanner(CLIMAX.finisher, '#ffd166'); spawnConfetti(parts, 80); }
    if (f.t > 4) {
      save.finished = false; persist();
      go(CutsceneScene({ ...ENDING, onDone: () => go(MemoriesScene(true)) }));
    }
  }

  return {
    get dbg() { return { p1, p2, match, finish, superSeq }; },
    enter() { setFighting(true); audio.playMusic(STAGE_MUSIC[opp.stage]); },
    exit() { setFighting(false); },
    tap(x, y) {
      if (climax && climax.stage === 'mash') climax.tapped = true;
      if (finisher && !finisher.done) finisher.tapped = true;
      if (paused) { const i = Math.floor((y - 220) / 56); if (i >= 0 && i < 3) { pauseSel = i; choosePause(); } }
    },
    update(dt, b) {
      for (const o of [p1, p2, ...match.world.projectiles, ...match.world.assists]) { o.px = o.x; o.py = o.y; }
      if (b.pressed.start && !climax && !finisher) { paused = !paused; audio.sfx('select'); }
      if (paused) {
        if (b.pressed.down) { pauseSel = (pauseSel + 1) % 3; audio.sfx('text'); }
        if (b.pressed.up) { pauseSel = (pauseSel + 2) % 3; audio.sfx('text'); }
        pauseA += (pauseSel - pauseA) * (1 - Math.exp(-20 * dt));
        if (b.pressed.light) choosePause();
        return;
      }
      updateCam(dt);
      // hit-stop: both fighters freeze for a few frames on impact; presses are kept for after
      if (hitstop > 0) {
        hitstop -= dt;
        for (const k in b.pressed) if (b.pressed[k]) stash[k] = true;
        updateParts(parts, dt);
        return;
      }
      if (Object.keys(stash).length) { const pr = { ...stash }; for (const k in b.pressed) if (b.pressed[k]) pr[k] = true; b = { ...b, pressed: pr }; stash = {}; }
      bannerT += dt;
      [p1, p2].forEach((f, i) => {
        // the light "chip" part of the bar waits a moment, then drains
        if (f.hp < lastHp[i]) ghostHold[i] = 0.55;
        lastHp[i] = f.hp;
        ghostHold[i] -= dt;
        if (ghostHold[i] <= 0) ghost[i] = Math.max(f.hp / f.maxHp, ghost[i] - dt * 0.8);
        ghost[i] = Math.max(ghost[i], f.hp / f.maxHp);
      });
      combo[0].t += dt; combo[1].t += dt;
      for (const bb of bubbles) bb.t += dt;
      for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].t > bubbles[i].life) bubbles.splice(i, 1);
      updateParts(parts, dt);

      if (finish) { updateFinish(dt, b); return; }
      if (climax) { updateClimax(dt, b); return; }
      if (finisher) { updateFinisher(dt, b); return; }
      if (superSeq) { updateSuperSeq(dt); return; }

      // Super move: freeze for a cut-in, then a giant honk beam, then slow motion on impact.
      if (superFx) {
        superFx.t += dt;
        if (superFx.phase === 'cutin') {
          superFx.who.anim += dt;
          if (superFx.t >= 1.0) { superFx.phase = 'beam'; superFx.t = 0; shake = 0.6; flash = 0.2; flashColor = '#fff'; audio.sfx('bighonk'); }
          return;
        }
        if (superFx.t > 1.1) superFx = null;
      }
      if (slowmo > 0) { slowmo -= dt; dt *= 0.3; }

      const b2 = match.phase === 'fight' ? ai.decide(p2, p1, dt, match.world) : { ...emptyButtons(), pressed: {} };
      const prevStun = [p1.state === 'hitstun', p2.state === 'hitstun'];
      const evs = match.update(dt, match.phase === 'fight' ? b : { ...emptyButtons(), pressed: {} }, b2);

      for (const f of [p1, p2]) {
        if (f.attack && f.attack.type === 'super' && !f.attack.fx) {
          f.attack.fx = true;
          superFx = { phase: 'cutin', t: 0, who: f, u: ULTIMATES[f.id] || ULTIMATES.goose };
          if (superFx.u.line && f === p2) say('p2', superFx.u.line, 2.2);
          audio.sfx('powerup'); audio.sfx('nathan');
          match.world.projectiles = [];
        }
      }
      for (const e of evs) {
        if ((e.type === 'hit' || e.type === 'block') && e.kind === 'super') {
          const u = ULTIMATES[e.attacker.id] || ULTIMATES.goose;
          shake = 1; flash = 0.35; flashColor = u.c2;
          // a clean hit starts this fighter's own cinematic; a blocked one only chips
          if (e.type === 'hit' && e.defender.alive) startSuperSeq(e.attacker, e.defender);
          else slowmo = 0.2;
          if (e.attacker === p1) spawnConfetti(parts, 50);
          for (let k = 0; k < 14; k++) parts.push({ type: 'word', text: u.glyphs[k % u.glyphs.length], x: e.x + (Math.random() - 0.5) * 80, y: GROUND - e.y - 40, vx: (Math.random() - 0.5) * 500, vy: -200 - Math.random() * 300, life: 1, t: 0, size: 26, color: u.c1 });
          if (e.type === 'block') parts.push({ type: 'word', text: 'BLOCKED!', x: e.x, y: GROUND - e.y - 60, vx: 0, vy: -40, life: 1.2, t: 0, size: 44, color: u.c1 });
        }
        if (e.type === 'fight') { showBanner(isNathan ? 'FINAL ROUND' : 'FIGHT!'); audio.sfx('honk'); }
        if (e.type === 'hit' || e.type === 'block') {
          const heavy = e.dmg >= 12;
          hitstop = Math.max(hitstop, e.type === 'block' ? 0.04 : e.kind === 'super' ? 0.14 : heavy ? 0.09 : 0.055);
          hitVictim = e.defender;
          if (e.type === 'hit') { const side = e.defender === p2 ? 0 : 1; combo[side].n = prevStun[1 - side] && combo[side].t < 1.2 ? combo[side].n + 1 : 1; combo[side].t = 0; }
          spawnHit(parts, e.x + (e.defender.x > e.attacker.x ? -18 : 18), GROUND - e.y + 20, heavy, e.type === 'block', e.kind);
          audio.sfx(e.type === 'block' ? 'block' : heavy ? 'heavyhit' : 'hit');
          if (e.type === 'hit') shake = Math.max(shake, heavy ? 0.25 : 0.12);
          if (e.type === 'hit' && e.attacker === p1) {
            stats.hits++;
            const r = Math.random();
            if (r < (opp.id === 'toerna' ? 0.15 : 0.28)) { const tt = opp.taunts[Math.floor(Math.random() * opp.taunts.length)]; say(tt.who === 'goose' ? 'p1' : tt.who === opp.id ? 'p2' : tt.who, tt.text); }
            else if (extra.detective && r < 0.4) say('detective', ['Noice.', 'Cool cool cool.', 'Toit.', 'No doubt no doubt.'][Math.floor(Math.random() * 4)]);
            else if (isNathan && !climaxDone && r < 0.45) say('toerna', 'You\'ve got this, silly goose!');
          }
        }
        if (e.type === 'projectile') { if (e.who === p1) { stats.honks++; audio.sfx('honk'); } else audio.sfx('whoosh'); }
        if (e.type === 'assist') {
          audio.sfx('meow'); stats.pamela = (stats.pamela || 0) + 1;
          const lines = { pounce: ['Pamela, get them!', 'Go Pamela!', 'Pamela, attack!'], drop: ['Pamela, from above!', 'Incoming cat!'], hairball: ['Pamela, do the gross thing!', 'Hairball! Ew!'], nap: ['Pamela, nap time!', 'Pamela, be a wall!'] }[e.move || 'pounce'];
          say('p1', lines[Math.floor(Math.random() * lines.length)], 1.4);
        }
        if (e.type === 'catland') { shake = Math.max(shake, 0.25); spawnDust(parts, e.x, GROUND, 7); }
        if (e.type === 'hairball') audio.sfx('grunt');
        if (e.type === 'napblock') { audio.sfx('block'); parts.push({ type: 'word', text: '*purr*', x: e.x, y: GROUND - 90, vx: 0, vy: -50, life: 0.8, t: 0, size: 24, color: '#ffb3c7' }); spawnHit(parts, e.x, GROUND - 50, false, true, 'nap'); }
        if (e.type === 'breaker') {
          hitstop = Math.max(hitstop, 0.12); shake = Math.max(shake, 0.6); flash = 0.3; flashColor = '#ffd166';
          audio.sfx('powerup'); audio.sfx('heavyhit');
          parts.push({ type: 'ring', x: e.x, y: GROUND - e.y, vx: 0, vy: 0, life: 0.45, t: 0, size: 220, color: '#ffd166' });
          showBanner('BREAKER!', '#ffd166', true);
          if (e.who === p1) say('p1', 'Get OFF me!', 1.4);
        }
        if (e.type === 'throw') { shake = Math.max(shake, 0.35); audio.sfx('whoosh'); parts.push({ type: 'word', text: e.who === p1 ? 'GOOSE TOSS!' : 'THROWN!', x: e.x, y: GROUND - e.y - 60, vx: 0, vy: -60, life: 1, t: 0, size: 34, color: '#ff9f1c' }); }
        if (e.type === 'projectile' && e.amp) { flash = 0.15; flashColor = '#ffd166'; audio.sfx('bighonk'); parts.push({ type: 'word', text: 'AMPLIFIED!', x: e.who.x, y: GROUND - e.who.h - 40, vx: 0, vy: -60, life: 0.9, t: 0, size: 26, color: '#ffd166' }); }
        if (e.type === 'special' && e.who === p2) {
          const col = SPECIAL_COLORS[e.id] || '#33e0ff';
          if (!seenSpecials.has(e.id)) { seenSpecials.add(e.id); showBanner(e.name, col, true); }
          else parts.push({ type: 'word', text: e.name, x: p2.x, y: GROUND - p2.h - 40, vx: 0, vy: -40, life: 1.2, t: 0, size: 26, color: col });
          audio.special(e.id);
          const line = SPECIAL_LINES[e.id];
          if (line) say('p2', line[Math.floor(Math.random() * line.length)], 1.8);
        }
        if (e.type === 'launch') { hitstop = Math.max(hitstop, 0.11); shake = Math.max(shake, 0.3); audio.sfx('heavyhit'); audio.sfx('whoosh'); parts.push({ type: 'word', text: e.kind === 'sweep' ? 'SWEPT!' : 'UPPERCUT!', x: e.who.x, y: GROUND - e.who.h - 30, vx: 0, vy: -70, life: 0.9, t: 0, size: 34, color: '#ff9f1c' }); }
        if (e.type === 'quake') { spawnDust(parts, e.who.x, GROUND, 10); shake = Math.max(shake, 0.45); audio.sfx('heavyhit'); for (let i = 0; i < 8; i++) parts.push({ type: 'spark', x: e.who.x + (Math.random() - 0.5) * 140, y: GROUND - 4, vx: (Math.random() - 0.5) * 300, vy: -150 - Math.random() * 200, life: 0.6, t: 0, size: 6 + Math.random() * 5, color: '#c9b79c' }); }
        if (e.type === 'teleport') { flash = 0.25; flashColor = '#9b6bff'; audio.sfx('whoosh'); }
        if (e.type === 'dizzy' && e.who === p1) say('p1', 'My ears!! Who listens to this?!', 2);
        if (e.type === 'stun' && e.who === p1) { stats.stuns++; parts.push({ type: 'word', text: 'STUNNED!', x: p1.x, y: GROUND - p1.h - 30, vx: 0, vy: -50, life: 1, t: 0, size: 30, color: '#ffd166' }); }
        if (e.type === 'slow' && e.who === p1) say('p1', 'Why do I feel so... grey...', 1.8);
        if (e.type === 'jump') { audio.sfx('jump'); spawnDust(parts, e.who.x, GROUND, 4); }
        if (e.type === 'round_end') {
          const perfect = match.perfect;
          showBanner(e.winner === 'p1' ? (perfect ? 'PERFECT!' : 'K.O.!') : 'K.O.', e.winner === 'p1' ? '#ff5c8a' : '#9b6bff');
          audio.sfx('ko');
          if (e.winner === 'p1' && Math.random() < 0.6) say('p1', ['Honk honk, loser.', 'That was for the bucket!', 'Silly goose: 1. You: zero.'][Math.floor(Math.random() * 3)], 2.2);
        }
      }

      [p1, p2].forEach((f, i) => {
        // dust when landing, afterimages while dashing or diving
        const air = !f.onGround;
        if (airborne[i] && !air && f.state !== 'ko') spawnDust(parts, f.x, GROUND, 6);
        airborne[i] = air;
        const a = f.attack, d = a && ATTACKS[a.type];
        const dashing = !!(a && a.phase !== 'recovery' && ((d && d.dash) || (a.type === 'dive' && a.phase === 'active') || (a.type === 'pound' && a.phase === 'active')));
        const tr = trails[i];
        if (dashing && (tr.lastX === undefined || Math.abs(f.x - tr.lastX) > 22 || Math.abs(f.y - tr.lastY) > 22)) {
          if (tr.lastX === undefined && f.onGround) spawnDust(parts, f.x, GROUND, 5, -f.facing);
          tr.push({ x: f.x, y: f.y, life: 0.2 }); tr.lastX = f.x; tr.lastY = f.y;
        }
        if (!dashing) tr.lastX = undefined;
        for (const g of tr) g.life -= dt;
        while (tr.length && tr[0].life <= 0) tr.shift();
        if (f.dizzy > 0 && Math.random() < 0.01) parts.push({ type: 'word', text: '♪', x: f.x + (Math.random() - 0.5) * 60, y: GROUND - f.h - 20, vx: 0, vy: -50, life: 0.8, t: 0, size: 22, color: '#33e0ff' });
      });

      if (match.phase === 'intro' && match.phaseT < 0.05) showBanner(isNathan ? 'THE VOID' : `ROUND ${match.round}`, '#fff');

      // The goose says "nathan" when she is left alone for a while.
      const anyHeld = b.left || b.right || b.up || b.down || b.light || b.heavy || b.special || b.block;
      idleT = anyHeld ? 0 : idleT + dt;
      if (idleT > 10 && match.phase === 'fight' && !idleSaid) { say('p1', 'nathan', 1.6); idleSaid = true; }

      if (isNathan && !climaxDone && match.phase === 'fight' && p2.hp <= p2.maxHp * 0.35) startClimax();

      if (match.phase === 'over') {
        endT += dt;
        if (endT > 0.4) {
          if (match.winner === 'p1') { audio.sfx('win'); go(CutsceneScene({ stage: opp.stage, music: null, actors: { goose: { x: 330, facing: 1 }, [opp.id]: { x: 640, facing: -1, freed: opp.id === 'toerna' } }, lines: opp.win, onDone: () => go(RewardScene(index, stats)) })); }
          else { audio.sfx('lose'); go(LoseScene(index)); }
        }
      }
    },
    draw(c) {
      // smooth drawing between simulation steps
      const movers = [p1, p2, ...match.world.projectiles, ...match.world.assists];
      const saved = movers.map((o) => [o.x, o.y]);
      for (const o of movers) {
        if (o.px === undefined || Math.abs(o.x - o.px) > 80) continue;
        o.x = o.px + (o.x - o.px) * renderAlpha; o.y = o.py + (o.y - o.py) * renderAlpha;
      }
      if (hitstop > 0 && hitVictim) hitVictim.x += Math.sin(T * 95) * 3.5 * Math.min(1, hitstop / 0.05);
      // camera: follows the fighters, zooms in a little when they are close, shakes on impact
      const [sx, sy] = shakeOffset();
      const z = Math.max(1, cam.z, 1 + (Math.abs(sx) * 2 + 2) / 960, 1 + (Math.abs(sy) * 2 + 2) / 540);
      const hw = 480 / z, hh = 270 / z;
      const cx = Math.max(hw, Math.min(960 - hw, cam.x - sx / z)), cy = Math.max(hh, Math.min(540 - hh, cam.y - sy / z));
      c.save();
      c.translate(480, 270); c.scale(z, z); c.translate(-cx, -cy);
      drawStage(c, opp.stage, T, extra);
      if (isNathan) drawCheerToerna(c, 70, T, sillyMode || (climax && climax.stage !== 'enough' && climax.stage !== 'title'));
      for (const pr of match.world.projectiles) drawProjectile(c, pr, T);
      [p1, p2].forEach((f, i) => {
        for (const g of trails[i]) {
          const ox = f.x, oy = f.y;
          c.save(); c.globalAlpha = 0.28 * Math.max(0, g.life / 0.2); f.x = g.x; f.y = g.y;
          drawFighter(c, f, T, { ghost: true }); c.restore();
          f.x = ox; f.y = oy;
        }
      });
      const order = p1.attack ? [p2, p1] : [p1, p2];
      if (finish && finish.state === 'silly' && !wrapped) { const fade = finish.doneT ? Math.max(0, 1 - (finish.t - finish.doneT) * 2) : 1; c.fillStyle = `rgba(20,5,30,${Math.min(0.55, finish.t) * fade})`; c.fillRect(-50, -50, 1060, 640); }
      if (superSeq) { const u = ULTIMATES[superSeq.attacker.id] || ULTIMATES.goose; const k = Math.min(1, superSeq.t * 5, (superSeq.dur - superSeq.t) * 4); c.fillStyle = `rgba(15,5,25,${0.5 * k})`; c.fillRect(-50, -50, 1060, 640); c.fillStyle = `rgba(${u.rgb},${0.12 * k})`; c.fillRect(-50, -50, 1060, 640); }
      for (const f of order) {
        if (f === p2 && wrapped) { drawGift(c, p2.x, finish ? finish.t - 1.6 : 9, T); continue; }
        if (f === p2 && remains) { drawSillyality(c, remains, p2, T); continue; }
        if (f === p2 && finish && finish.state === 'silly' && finish.kind !== 'gift') { drawSillyality(c, finish, p2, T); continue; }
        if (f === p2 && finish && finish.state === 'silly') {
          const k = Math.max(0, Math.min(1, (finish.t - 0.7) / 0.9));
          c.save(); const s2 = 1 - k * 0.5; c.translate(p2.x, GROUND - 60); c.rotate(k * k * 12); c.scale(s2, s2); c.translate(-p2.x, -GROUND + 60);
          drawFighter(c, p2, T); c.restore();
          if (finish.t > 0.7) drawRibbons(c, p2, k, T);
          continue;
        }
        if (finisher && f === p2) {
          c.save(); const s2 = finisher.done ? Math.max(0.05, 1 - finisher.t * 0.4) : 1;
          c.translate(p2.x, GROUND); c.scale(s2, s2); c.rotate(finisher.done ? finisher.t * 8 : Math.sin(T * 12) * 0.08); c.translate(-p2.x, -GROUND);
          drawFighter(c, p2, T); c.restore();
        } else drawFighter(c, f, T, { aura: f === p1 && sillyMode, freed: false });
      }
      for (const a of match.world.assists) drawPamela(c, a, T);
      if (finisher && finisher.rings) {
        for (const r of finisher.rings) {
          const rad = 40 + r.t * 900; c.strokeStyle = `rgba(255,92,138,${Math.max(0, 1 - r.t)})`; c.lineWidth = 14;
          c.beginPath(); c.arc(p1.x + 40, GROUND - 110, rad, -0.8, 0.8); c.stroke();
        }
        if (finisher.t < 1.5) outlined(c, 'HOOOOONK!', p1.x + 140 + finisher.t * 200, GROUND - 330, 54, '#fff', '#ff2d7a', 'center', 10);
      }
      if (superFx && superFx.phase === 'beam') drawSuperBeam(c);
      if (superSeq) drawSuperSeq(c, superSeq, T);
      drawParts(c, parts);
      for (const bb of bubbles) {
        if (bb.who === 'p1') bubble(c, p1.x, GROUND - p1.y - p1.h - 10, bb.text, '#fff');
        else if (bb.who === 'p2') bubble(c, p2.x, GROUND - p2.y - p2.h - 10, bb.text, '#f1e9ff');
        else if (bb.who === 'detective') bubble(c, 250, 330, bb.text, '#d8fff8');
        else if (bb.who === 'toerna') bubble(c, 90, 370, bb.text, '#dff0ff');
      }
      if (climax && climax.stage === 'enough') bubble(c, p2.x, GROUND - p2.h - 20, CLIMAX.nathanEnough, '#f1e9ff');
      c.restore();
      movers.forEach((o, i) => { o.x = saved[i][0]; o.y = saved[i][1]; });

      // HUD and overlays stay still while the camera moves
      drawHUD(c, match, ghost, T, { silly: sillyMode, infinite: isNathan, touch: isTouch(), portraits, combo });
      drawPamelaIcon(c, p1);
      if (bannerText && bannerT < 1.4) { if (bannerSmall) banner(c, bannerText, bannerT, bannerColor, 44, 165); else banner(c, bannerText, bannerT, bannerColor, bannerText.length > 12 ? 52 : 84); }
      if (superFx && superFx.phase === 'cutin') drawSuperCutin(c);
      if (climax) drawClimax(c);
      if (finish && finish.state === 'prompt' && finish.t > 1.2) {
        const pulse = 1 + Math.sin(T * 9) * 0.04;
        c.save(); c.translate(480, 135); c.scale(pulse, pulse); outlined(c, 'FINISH THEM!', 0, 0, 56, '#ff2d55', '#2a1f2d', 'center', 11); c.restore();
      }
      if (finish && finish.state === 'prompt' && finish.t > 0.4) {
        c.globalAlpha = Math.min(1, (finish.t - 0.4) * 4);
        rr(c, 150, 172, 660, 76, 16); c.fillStyle = 'rgba(20,10,30,0.72)'; c.fill();
        SILLYALITIES.forEach((sl, i) => {
          const x0 = i % 2 ? 498 : 172, y = 201 + Math.floor(i / 2) * 32;
          outlined(c, sl.name, x0, y, 15, '#fff', '#2a1f2d', 'left', 4);
          outlined(c, isTouch() ? sl.touch : sl.keys, x0 + 290, y + 1, 21, '#ffd166', '#2a1f2d', 'right', 6);
        });
        c.globalAlpha = 1;
      }
      if (finish && finish.doneT) {
        const k = Math.min(1, (finish.t - finish.doneT - 1.15) * 4); // after the SILLYALITY! banner
        if (k > 0) {
          c.globalAlpha = k; outlined(c, sillyByKind(finish.kind).name, 480, 300, 24, '#ffd166', '#2a1f2d', 'center', 7);
          outlined(c, sillyLine(finish.kind, opp.id), 480, 338, 28, '#fff', '#ff2d7a', 'center', 8);
          if (finish.kind !== 'gift') outlined(c, "* it's ketchup. probably.", 480, 366, 15, '#fff', '#2a1f2d', 'center', 4);
          c.globalAlpha = 1;
        }
      }
      if (finisher && !finisher.done && finisher.t > 0.6) {
        c.globalAlpha = 0.6 + Math.sin(T * 8) * 0.4;
        outlined(c, isTouch() ? 'Tap HONK!' : 'Press SPECIAL (A / L)!', 480, 330, 32, '#fff', '#ff2d7a', 'center', 8);
        c.globalAlpha = 1;
      }
      if (paused) drawPause(c);
    },
  };

  function updateCam(dt) {
    let tx = (p1.x + p2.x) / 2, ty = 284 - Math.min(40, Math.max(p1.y, p2.y) * 0.2);
    let tz = 1 + 0.08 * Math.max(0, Math.min(1, (560 - Math.abs(p1.x - p2.x)) / 380));
    if (superFx && superFx.phase !== 'cutin') { tz = 1.12; tx = superFx.who.x + superFx.who.facing * 120; }
    if (superSeq) { tz = 1.16; tx = (superSeq.target.x * 2 + superSeq.attacker.x) / 3; ty = 262; }
    if (match.phase === 'ko' && match.phaseT < 1.4) { const loser = match.roundWinner === 'p1' ? p2 : p1; tz = 1.12; tx = loser.x; }
    if (climax || finisher || match.phase === 'over') { tz = 1; tx = 480; ty = 270; }
    const k = 1 - Math.exp(-dt * (climax || finisher ? 10 : 4));
    cam.z += (tz - cam.z) * k; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  }

  function drawSuperCutin(c) {
    const f = superFx.who, t = superFx.t, mine = f === p1, u = superFx.u;
    const col = u.c1, col2 = u.c2;
    const inT = Math.min(1, t * 5), outT = t > 0.85 ? (t - 0.85) / 0.15 : 0;
    c.save();
    c.fillStyle = `rgba(10,5,20,${0.65 * (1 - outT)})`; c.fillRect(0, 0, W, H);
    // diagonal band with speed lines
    c.translate(480, 270); c.rotate(-0.12);
    const bh = 190 * inT * (1 - outT);
    const g = c.createLinearGradient(-600, 0, 600, 0); g.addColorStop(0, col); g.addColorStop(1, col2);
    c.fillStyle = g; c.fillRect(-700, -bh / 2, 1400, bh);
    c.save(); c.beginPath(); c.rect(-700, -bh / 2, 1400, bh); c.clip();
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3;
    for (let i = 0; i < 26; i++) { const y = -95 + ((i * 37) % 190), x = ((i * 211 - t * 2400) % 1600) + 800; c.beginPath(); c.moveTo(x - 800, y); c.lineTo(x - 650, y); c.stroke(); }
    // big portrait sliding in
    const px = -330 + (1 - inT) * -300 + t * 40;
    const fake = Object.assign(Object.create(Object.getPrototypeOf(f)), f, { x: px, y: 0, facing: 1, flash: 0, dizzy: 0, stunned: 0, attack: { type: 'super', phase: 'startup', t: 0 } });
    c.save(); c.translate(0, 96 - GROUND); drawFighter(c, fake, T, { scale: f.h > 150 ? 1.05 : 1.3, aura: mine }); c.restore();
    c.restore();
    c.strokeStyle = '#2a1f2d'; c.lineWidth = 6; c.strokeRect(-700, -bh / 2, 1400, bh);
    // title
    const tx = 120 + (1 - Math.min(1, Math.max(0, t - 0.15) * 6)) * 700;
    outlined(c, u.name, tx, 22, u.name.length > 12 ? 50 : 72, '#fff', '#2a1f2d', 'center', 12);
    outlined(c, u.sub, tx + 30, 62, 22, mine ? col2 : '#fff', '#2a1f2d', 'center', 6);
    if (!mine) outlined(c, f.name.toUpperCase(), tx, -58, 20, '#fff', '#2a1f2d', 'center', 6);
    c.restore();
  }

  function drawSuperBeam(c) {
    const f = superFx.who, t = superFx.t, dir = f.facing;
    const a = Math.max(0, 1 - t / 1.1);
    const x0 = f.x + dir * 40, y = GROUND - f.y - 100;
    c.save(); c.globalAlpha = a;
    const g = c.createLinearGradient(x0, 0, x0 + dir * 560, 0);
    const u = superFx.u, col = u.rgb;
    g.addColorStop(0, `rgba(255,255,255,0.95)`); g.addColorStop(0.3, `rgba(${col},0.85)`); g.addColorStop(1, `rgba(${col},0)`);
    const h = 90 + Math.sin(t * 40) * 10;
    c.fillStyle = g; c.beginPath(); c.moveTo(x0, y - 20); c.lineTo(x0 + dir * 560, y - h); c.lineTo(x0 + dir * 560, y + h); c.lineTo(x0, y + 20); c.closePath(); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 8;
    for (let i = 0; i < 6; i++) {
      const r = 40 + ((t * 700 + i * 90) % 540);
      c.globalAlpha = a * (1 - r / 580);
      c.beginPath(); c.arc(x0, y, r, dir > 0 ? -0.35 : Math.PI - 0.35, dir > 0 ? 0.35 : Math.PI + 0.35); c.stroke();
    }
    c.globalAlpha = a;
    c.font = '28px system-ui, sans-serif'; c.textAlign = 'center';
    for (let i = 0; i < 10; i++) {
      const k = ((t * 1.6 + i / 10) % 1);
      c.fillStyle = '#fff';
      c.fillText(u.glyphs[i % u.glyphs.length], x0 + dir * (60 + k * 500), y + Math.sin(i * 2.3 + t * 9) * 60 * k);
    }
    outlined(c, u.beam, x0 + dir * 260, y + 14, u.beam.length > 9 ? 36 : 46, '#fff', `rgb(${col})`, 'center', 10);
    c.restore();
  }

  function drawClimax(c) {
    const cl = climax;
    if (cl.stage === 'title') banner(c, CLIMAX.title, cl.t, '#d9c7ff', 96, 250, 99);
    if (cl.stage === 'despair' || cl.stage === 'cheer' || cl.stage === 'mash') {
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, 170, W, 120);
      c.font = 'italic 700 46px Fredoka, system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff';
      c.fillText(CLIMAX.despair.slice(0, Math.floor(cl.shown || CLIMAX.despair.length)), 480, 245);
    }
    if (cl.stage === 'cheer' || cl.stage === 'mash') {
      const pop = Math.min(1, (cl.stage === 'cheer' ? cl.t : 1) * 4);
      c.save(); c.translate(480, 140); c.scale(pop, pop);
      outlined(c, CLIMAX.cheer, 0, 0, 34, '#4aa3ff', '#fff', 'center', 8);
      c.restore();
      outlined(c, 'Toerna', 70, 330, 18, '#fff', '#4aa3ff', 'center', 5);
    }
    if (cl.stage === 'mash') {
      c.globalAlpha = 0.7 + Math.sin(T * 10) * 0.3;
      outlined(c, isTouch() ? 'TAP THE SCREEN TO GET UP!' : CLIMAX.mash, 480, 330, 34, '#ffd166', '#2a1f2d', 'center', 8);
      c.globalAlpha = 1;
      rr(c, 280, 345, 400, 30, 15); c.fillStyle = 'rgba(0,0,0,0.6)'; c.fill();
      if (cl.mash > 0.01) { rr(c, 283, 348, 394 * Math.min(1, cl.mash), 24, 12); c.fillStyle = '#ff5c8a'; c.fill(); }
      rr(c, 280, 345, 400, 30, 15); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
    }
  }

  function drawPause(c) {
    c.fillStyle = 'rgba(20,10,30,0.7)'; c.fillRect(0, 0, W, H);
    outlined(c, 'PAUSED', 480, 180, 60, '#fff', '#ff5c8a', 'center', 10);
    menu(c, ['Resume', 'Restart fight', 'Back to title'].map((label) => ({ label })), pauseSel, pauseA, 360, 220, 240, 44, 56, T);
  }
  function choosePause() {
    audio.sfx('select');
    if (pauseSel === 0) paused = false;
    else if (pauseSel === 1) go(FightScene(index));
    else go(TitleScene());
  }
}

// Small head shots for the health bars, drawn once per fighter into an offscreen canvas.
const portraitCache = {};
function portraitImg(id, facing) {
  const key = id + facing;
  if (portraitCache[key]) return portraitCache[key];
  const S = 128;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d');
  const f = puppet(id, 0, facing);
  const goose = id === 'goose' || id === 'toerna';
  const Hh = (LOOKS[id] || {}).h || 150;
  const hx = (goose ? 26 : 4) * facing, hy = goose ? -108 : -0.9 * Hh - (id === 'doomscroll' ? 6 : id === 'nathan' ? 4 : 0);
  const zoom = goose ? 1.35 : id === 'doomscroll' ? 0.95 : id === 'nathan' ? 1.15 : id === 'barry' ? 1.2 : 1.45;
  c.translate(S / 2, S / 2 + 4); c.scale(zoom, zoom); c.translate(-hx, -(GROUND + hy));
  try { drawFighter(c, f, 1, { freed: false }); } catch (err) { console.error(err); }
  portraitCache[key] = cv;
  return cv;
}

function drawPamelaIcon(c, p1) {
  const x = 262, y = 497, r = 19;
  const ready = p1.assistCd <= 0;
  c.save();
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = ready ? '#fff' : 'rgba(255,255,255,0.45)'; c.fill();
  if (!ready) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p1.assistCd / (p1.assistMax || 9))); c.closePath(); c.fillStyle = 'rgba(255,92,138,0.35)'; c.fill(); }
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.strokeStyle = '#2a1f2d'; c.lineWidth = 2.5; c.stroke();
  c.save(); c.beginPath(); c.arc(x, y, r - 1, 0, Math.PI * 2); c.clip();
  c.globalAlpha = ready ? 1 : 0.55; drawPamelaFace(c, x - 1, y + 4, 0.75, T); c.restore();
  if (ready) outlined(c, 'PAMELA', x + 26, y + 6, 13, '#fff', '#2a1f2d', 'left', 4);
  c.restore();
}

// A gift box with a big bow: what is left of an opponent after a SILLYALITY.
function drawGift(c, x, t, time) {
  const drop = Math.max(0, Math.min(1, t * 4));
  const bounce = Math.abs(Math.sin(Math.max(0, t) * 7)) * 26 * Math.exp(-Math.max(0, t) * 2.5);
  const y = GROUND - bounce - (1 - drop) * 120;
  c.save();
  c.globalAlpha = 0.25; c.beginPath(); c.ellipse(x, GROUND, 52, 9, 0, 0, Math.PI * 2); c.fillStyle = '#000'; c.fill(); c.globalAlpha = 1;
  c.translate(x, y); c.rotate(Math.sin(time * 3) * 0.04);
  rr(c, -44, -70, 88, 70, 8); c.fillStyle = '#ff5c8a'; c.fill(); c.strokeStyle = '#2a1f2d'; c.lineWidth = 3.5; c.stroke();
  rr(c, -50, -84, 100, 20, 6); c.fillStyle = '#ff7aa2'; c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(-8, -84, 16, 84); c.strokeRect(-8, -84, 16, 84);
  c.fillStyle = 'rgba(255,255,255,0.6)';
  for (const [hx, hy] of [[-30, -50], [26, -30], [-20, -18], [30, -58]]) { c.beginPath(); c.arc(hx, hy, 4, 0, Math.PI * 2); c.fill(); }
  drawBow(c, 0, -88, 1.7, '#e8203f', Math.sin(time * 4) * 0.1);
  // little tag
  c.save(); c.translate(36, -72); c.rotate(0.3); rr(c, 0, 0, 46, 18, 4); c.fillStyle = '#fff7fb'; c.fill(); c.lineWidth = 2; c.stroke();
  c.fillStyle = '#2a1f2d'; c.font = font(9); c.textAlign = 'center'; c.fillText('from: goose ♥', 23, 12); c.restore();
  c.restore();
}

function drawRibbons(c, f, k, time) {
  c.save(); c.lineCap = 'round';
  const n = 6, H2 = f.h * (1 - k * 0.5);
  for (let i = 0; i < n; i++) {
    const appear = Math.max(0, Math.min(1, k * 1.6 - i / n));
    if (appear <= 0) continue;
    const y = GROUND - 8 - (H2 * (i + 0.5)) / n, rx = (f.w * 0.75 + 10) * (1 - k * 0.4);
    const a0 = time * 9 + i;
    c.strokeStyle = '#2a1f2d'; c.lineWidth = 11; c.beginPath(); c.ellipse(f.x, y, rx, 12, -0.15, a0, a0 + Math.PI * 1.6 * appear); c.stroke();
    c.strokeStyle = i % 2 ? '#e8203f' : '#ff5c8a'; c.lineWidth = 7; c.stroke();
  }
  c.restore();
}

// ---------- Reward ----------
function RewardScene(index, stats) {
  const opp = OPPONENTS[index];
  const parts = [];
  spawnConfetti(parts, 70);
  let t = 0;
  function cont() {
    if (t < 0.8) return;
    if (opp.reward && !save.rewards.includes(opp.reward.id)) save.rewards.push(opp.reward.id);
    persist();
    startStage(index + 1);
  }
  return {
    enter() { audio.playMusic('title'); },
    update(dt, b) { t += dt; updateParts(parts, dt); if (advancePressed(b)) cont(); },
    tap() { cont(); },
    draw(c) {
      drawStage(c, 'home', T);
      drawParts(c, parts);
      const k = Math.min(1, t * 3.5), pop = 0.85 + 0.15 * k + Math.sin(k * Math.PI) * 0.06;
      c.save(); c.translate(480, 270); c.scale(pop, pop); c.translate(-480, -270); c.globalAlpha = k;
      rr(c, 200, 58, 560, 440, 28); c.fillStyle = 'rgba(42,31,45,0.25)'; c.fill();
      rr(c, 200, 50, 560, 440, 28); c.fillStyle = 'rgba(255,247,251,0.97)'; c.fill(); c.strokeStyle = '#2a1f2d'; c.lineWidth = 4; c.stroke();
      outlined(c, 'YOU WIN!', 480, 115, 56, '#ff5c8a', '#2a1f2d', 'center', 10);
      if (opp.reward) {
        c.font = font(18); c.fillStyle = '#9b6bff'; c.textAlign = 'center'; c.fillText('ITEM RECOVERED', 480, 165);
        outlined(c, opp.reward.name, 480, 205, 34, '#2a1f2d', 'rgba(0,0,0,0)', 'center', 0);
        c.font = font(20); c.fillStyle = '#5a4a5a'; c.fillText(opp.reward.desc, 480, 245);
        drawBow(c, 480, 300, 1.6 + Math.sin(T * 3) * 0.1, '#e8203f', Math.sin(T * 2) * 0.2);
      }
      c.font = font(20); c.fillStyle = '#2a1f2d'; c.textAlign = 'center';
      c.fillText(`Honks: ${stats.honks}     Hits landed: ${stats.hits}     Pamela attacks: ${stats.pamela || 0}`, 480, 370);
      c.fillText(`Times you got stunned: ${stats.stuns}` + (stats.silly ? `     SILLYALITY: ${stats.silly}` : ''), 480, 398);
      c.globalAlpha = t > 0.8 ? 0.6 + Math.sin(T * 4) * 0.4 : 0;
      c.fillText(isTouch() ? 'Tap to continue' : 'Press PECK to continue', 480, 450);
      c.globalAlpha = 1;
      c.restore();
    },
  };
}

// ---------- Lose ----------
function LoseScene(index) {
  const opp = OPPONENTS[index];
  let sel = 0, selA = 0;
  const opts = () => [
    { label: 'Try again', act: () => go(FightScene(index)) },
    save.difficulty === 'normal' ? { label: 'Try again on Silly (easy)', act: () => { save.difficulty = 'silly'; persist(); go(FightScene(index)); } } : null,
    { label: 'Back to title', act: () => go(TitleScene()) },
  ].filter(Boolean);
  const rect = (i) => ({ x: 330, y: 290 + i * 54, w: 300, h: 44 });
  return {
    enter() { audio.stopMusic(); },
    update(dt, b) {
      const o = opts();
      if (b.pressed.down) { sel = (sel + 1) % o.length; audio.sfx('text'); }
      if (b.pressed.up) { sel = (sel + o.length - 1) % o.length; audio.sfx('text'); }
      selA += (sel - selA) * (1 - Math.exp(-20 * dt));
      if (b.pressed.light || b.pressed.start) { audio.sfx('select'); o[sel].act(); }
    },
    tap(x, y) { opts().forEach((it, i) => { const r = rect(i); if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) it.act(); }); },
    draw(c) {
      drawStage(c, opp.stage, T, {});
      c.fillStyle = 'rgba(20,10,30,0.6)'; c.fillRect(0, 0, W, H);
      outlined(c, 'Oh no!', 480, 110, 64, '#fff', '#9b6bff', 'center', 10);
      bubble(c, 480, 220, opp.lose[0].text, '#f1e9ff', 520);
      c.font = font(20); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText('But a silly goose never gives up.', 480, 265);
      menu(c, opts(), sel, selA, 330, 290, 300, 44, 54, T, 21);
    },
  };
}

// ---------- Memories (HTML overlay so photos look sharp) ----------
function MemoriesScene(firstTime = false) {
  const el = document.getElementById('memories');
  const pages = [...MEMORIES.moments.map((m) => ({ type: 'month', ...m })), { type: 'letter' }, { type: 'message' }];
  let i = -1; // -1 = intro page
  const parts = [];
  function stopVideo() {
    const v = el.querySelector('video');
    if (v) { v.pause(); audio.duckMusic(false); }
  }
  function render() {
    const body = el.querySelector('.mem-body');
    stopVideo();
    body.innerHTML = '';
    const counter = el.querySelector('.mem-count');
    if (i === -1) {
      body.innerHTML = `<div class="mem-intro"><h1>${esc(MEMORIES.title)}</h1><p>${esc(MEMORIES.intro)}</p></div>`;
      counter.textContent = '';
    } else if (pages[i].type === 'month') {
      const m = pages[i];
      const card = document.createElement('div'); card.className = 'mem-card' + (m.special ? ' special' : '');
      const ph = document.createElement('div'); ph.className = 'mem-photo';
      if (m.video) {
        const v = document.createElement('video');
        v.src = m.video; if (m.poster) v.poster = m.poster;
        v.controls = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
        v.addEventListener('play', () => audio.duckMusic(true));
        v.addEventListener('pause', () => audio.duckMusic(false));
        v.addEventListener('ended', () => audio.duckMusic(false));
        ph.appendChild(v);
        v.play().catch(() => { /* needs a tap on some devices */ });
      } else if (m.photo) {
        const img = new Image(); img.alt = m.label; img.src = m.photo;
        img.onerror = () => { ph.classList.add('empty'); img.remove(); };
        ph.appendChild(img);
      } else ph.classList.add('empty');
      card.appendChild(ph);
      if (m.stamp) { const st = document.createElement('div'); st.className = 'mem-stamp'; st.textContent = m.stamp; card.appendChild(st); spawnConfetti(parts, 60); audio.sfx('bighonk'); }
      if (m.label || m.caption) {
        const cap = document.createElement('div'); cap.className = 'mem-caption';
        cap.innerHTML = `<div class="mem-month">${esc(m.label)}</div><div class="mem-text">${esc(m.caption)}</div>`;
        card.appendChild(cap);
      }
      body.appendChild(card);
      counter.textContent = `${i + 1} / ${MEMORIES.moments.length}`;
    } else if (pages[i].type === 'letter') {
      body.innerHTML = `<div class="mem-message mem-letter"><p class="msg">${esc(MEMORIES.message).replace(/\n/g, '<br>')}</p><p class="from">— ${esc(MEMORIES.from)}</p></div>`;
      counter.textContent = '';
    } else {
      body.innerHTML = `<div class="mem-message"><h1>${esc(MEMORIES.signoff)}</h1><button class="mem-done">Back to the start</button></div>`;
      body.querySelector('.mem-done').addEventListener('click', finish);
      counter.textContent = '';
      spawnConfetti(parts, 120);
      audio.sfx('win');
    }
    el.querySelector('.mem-prev').style.visibility = i > -1 ? 'visible' : 'hidden';
    el.querySelector('.mem-next').style.visibility = i < pages.length - 1 ? 'visible' : 'hidden';
  }
  function move(d) { const n = Math.max(-1, Math.min(pages.length - 1, i + d)); if (n !== i) { i = n; audio.sfx('select'); render(); } }
  function finish() { stopVideo(); save.finished = true; save.stage = 0; persist(); el.classList.remove('show'); go(TitleScene()); }
  const onPrev = () => move(-1), onNext = () => move(1);
  return {
    enter() {
      audio.playMusic('ending');
      el.classList.add('show');
      el.querySelector('.mem-prev').onclick = onPrev;
      el.querySelector('.mem-next').onclick = onNext;
      render();
    },
    exit() { stopVideo(); el.classList.remove('show'); },
    update(dt, b) {
      updateParts(parts, dt);
      if (b.pressed.right || b.pressed.light) { if (i === pages.length - 1 && b.pressed.light) finish(); else move(1); }
      if (b.pressed.left) move(-1);
      if (b.pressed.start) finish();
    },
    draw(c) { drawStage(c, 'home', T); drawParts(c, parts); },
  };
}
function esc(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

// ---------- Main loop ----------
// The game simulates in fixed 1/120 s steps, so movement and timing are identical at 30, 60
// or 120 fps. Drawing happens once per display frame and interpolates positions between steps.
const STEP = 1 / 120;
let last = performance.now();
let acc = 0;
let pendPressed = {}, pendAny = false;
function shakeOffset() {
  if (shake <= 0) return [0, 0];
  const a = 16 * Math.pow(Math.min(1.2, shake), 1.4);
  return [a * (Math.sin(T * 61.3) + Math.sin(T * 97.1) * 0.5) / 1.5, a * (Math.sin(T * 71.7 + 1.3) + Math.sin(T * 89.9) * 0.5) / 1.5];
}
function frame(now) {
  const frameDt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  T += frameDt;
  const b = input.poll();
  if (b.any) audio.unlock();
  // presses are kept until a simulation step has seen them, so no tap is ever lost
  for (const k in b.pressed) if (b.pressed[k]) pendPressed[k] = true;
  if (b.any) pendAny = true;
  acc += frameDt;
  let n = 0;
  while (acc >= STEP && n < 12) {
    const bb = { ...b, pressed: pendPressed, any: pendAny };
    pendPressed = {}; pendAny = false;
    try { scene.update(STEP, bb); } catch (err) { console.error(err); }
    acc -= STEP; n++;
  }
  if (n >= 12) acc = 0;
  renderAlpha = acc / STEP;
  shake = Math.max(0, shake - frameDt * 1.6);
  flash = Math.max(0, flash - frameDt);
  fade = Math.max(0, fade - frameDt * 3.2);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (!scene.ownCamera) { const [sx, sy] = shakeOffset(); if (sx || sy) ctx.translate(sx, sy); }
  try { scene.draw(ctx, T); } catch (err) { console.error(err); }
  ctx.restore();
  if (flash > 0) { ctx.globalAlpha = Math.min(0.85, flash * 1.4); ctx.fillStyle = flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  if (fade > 0) { ctx.globalAlpha = fade * fade * (3 - 2 * fade); ctx.fillStyle = '#1a0f1f'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  requestAnimationFrame(frame);
}

// Debug helpers for testing: ?scene=fight&stage=5, ?scene=memories
const qs = new URLSearchParams(location.search);
async function boot() {
  try { await Promise.race([document.fonts.load('bold 20px Fredoka'), new Promise((r) => setTimeout(r, 1500))]); } catch { /* */ }
  const s = qs.get('scene');
  if (s === 'fight') go(FightScene(+(qs.get('stage') || 0)));
  else if (s === 'stage') startStage(+(qs.get('stage') || 0));
  else if (s === 'title') go(TitleScene());
  else if (s === 'howto') go(HowToScene());
  else if (s === 'intro') go(CutsceneScene({ ...INTRO, onDone: () => startStage(0) }));
  else if (s === 'ending') go(CutsceneScene({ ...ENDING, onDone: () => go(MemoriesScene(true)) }));
  else if (s === 'memories') go(MemoriesScene());
  else if (s === 'gallery') go(GalleryScene(qs.get('pose') || 'idle', qs.get('phase') || 'active'));
  else if (s === 'reward') go(RewardScene(+(qs.get('stage') || 0), { honks: 3, hits: 12, stuns: 2 }));
  else go(BootScene());
  window.__game = { get scene() { return scene; }, go, FightScene, input };
  requestAnimationFrame(frame);
}
boot();
