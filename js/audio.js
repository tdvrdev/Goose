// All music and sound effects are synthesised in the browser (no audio files).
let ctx = null;
let master = null;
let musicGain = null;
let sfxGain = null;
let muted = false;
let current = null;
let timer = null;

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.45; musicGain.connect(master);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.8; sfxGain.connect(master);
      loadClips();
    }
    if (ctx.state === 'suspended') ctx.resume();
    // iOS needs a sound started inside the gesture.
    const b = ctx.createBuffer(1, 1, 22050); const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0);
  } catch { /* audio is optional */ }
}

export function duckMusic(on) {
  if (!ctx || !musicGain) return;
  musicGain.gain.setTargetAtTime(on ? 0.0001 : 0.45, ctx.currentTime, 0.15);
}

export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.8; }
export function isMuted() { return muted; }

function env(g, t, a, peak, d) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function osc(type, freq, t, dur, peak, dest, slideTo) {
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env(g, t, 0.005, peak, dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
let noiseBuf = null;
function noise(t, dur, peak, dest, hp = 6000, bp) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = bp ? 'bandpass' : 'highpass'; f.frequency.value = bp || hp;
  const g = ctx.createGain(); env(g, t, 0.002, peak, dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.05);
}

// ---------- Music ----------
// Afrobeats-inspired grooves: tresillo kick, off-beat claps, shakers, log-drum bass, marimba lead.
const MAJ = [0, 2, 4, 7, 9, 12, 14, 16];
const MIN = [0, 3, 5, 7, 10, 12, 15, 17];
const TRACKS = {
  title: { bpm: 104, root: 53, scale: MAJ, bass: [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, -1, 4, -1, -1, 3, -1], mel: [4, -1, 3, -1, 2, -1, 4, 5, -1, 4, -1, 2, 3, -1, 1, -1], prog: [0, 5, 3, 4] },
  groningen: { bpm: 106, root: 50, scale: MIN, bass: [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, 2, -1, -1, 3, -1, -1], mel: [5, -1, 4, 3, -1, 4, -1, 2, 3, -1, 2, -1, 1, -1, 0, -1], prog: [0, 3, 5, 4] },
  bucket: { bpm: 112, root: 55, scale: MAJ, bass: [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, -1, 0, 4, -1, 3, -1], mel: [2, 3, 4, -1, 4, -1, 5, 4, 2, -1, 3, -1, 1, -1, 2, -1], prog: [0, 4, 5, 3] },
  uni: { bpm: 100, root: 52, scale: MAJ, bass: [0, -1, -1, 0, -1, -1, 2, -1, 0, -1, -1, 3, -1, -1, 4, -1], mel: [0, -1, 2, -1, 4, -1, 2, -1, 5, -1, 4, -1, 2, -1, 1, -1], prog: [0, 3, 4, 4] },
  hospital: { bpm: 98, root: 48, scale: MIN, bass: [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, -1, 0, -1, 2, -1, -1], mel: [4, -1, -1, 3, -1, -1, 2, -1, 3, -1, -1, 1, -1, -1, 0, -1], prog: [0, 5, 3, 4] },
  edge: { bpm: 96, root: 47, scale: MIN, bass: [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, -1, 3, -1, -1, 2, -1], mel: [5, -1, -1, 4, -1, -1, 3, -1, 2, -1, -1, 1, -1, -1, 0, -1], prog: [0, 3, 4, 3] },
  void: { bpm: 92, root: 45, scale: MIN, bass: [0, -1, -1, -1, -1, -1, 1, -1, 0, -1, -1, -1, 2, -1, 1, -1], mel: [-1, -1, 5, -1, -1, -1, 4, -1, -1, -1, 3, -1, -1, -1, 1, -1], prog: [0, 0, 5, 4], dark: true },
  silly: { bpm: 120, root: 57, scale: MAJ, bass: [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, 4, -1, 0, 3, -1, 4], mel: [4, 5, 4, 2, -1, 4, -1, 7, 6, 5, 4, -1, 2, 3, 4, -1], prog: [0, 5, 3, 4] },
  ending: { bpm: 84, root: 53, scale: MAJ, bass: [0, -1, -1, -1, -1, -1, 3, -1, 0, -1, -1, -1, 4, -1, -1, -1], mel: [4, -1, -1, 2, -1, -1, 3, -1, 5, -1, -1, 4, -1, -1, 2, -1], prog: [0, 5, 3, 4], soft: true },
};

export function playMusic(name) {
  if (!ctx || current === name) return;
  stopMusic();
  const tr = TRACKS[name];
  if (!tr) return;
  current = name;
  const stepDur = 60 / tr.bpm / 4;
  let step = 0;
  let next = ctx.currentTime + 0.08;
  const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(musicGain);
  timer = { id: setInterval(() => {
    if (!ctx) return;
    while (next < ctx.currentTime + 0.15) {
      scheduleStep(tr, step, next, stepDur, bus);
      step++; next += stepDur;
    }
  }, 25), bus };
}

function scheduleStep(tr, step, t, sd, bus) {
  const s = step % 16;
  const bar = Math.floor(step / 16) % tr.prog.length;
  const chordRoot = tr.root + tr.scale[tr.prog[bar] % tr.scale.length] - (tr.prog[bar] >= 4 ? 12 : 0);
  const soft = tr.soft;
  // kick: tresillo 3+3+2 per half bar
  if (!soft && [0, 3, 6, 8, 11, 14].includes(s)) osc('sine', 120, t, 0.18, 0.9, bus, 45);
  if (soft && (s === 0 || s === 8)) osc('sine', 100, t, 0.25, 0.5, bus, 45);
  // clap / rim
  if (!soft && (s === 4 || s === 12)) noise(t, 0.12, 0.35, bus, 0, 1500);
  if (!tr.dark && !soft && (s === 7 || s === 15) && step % 32 > 16) noise(t, 0.05, 0.18, bus, 0, 2500);
  // shaker
  if (!tr.dark) noise(t, 0.03, s % 2 ? 0.05 : 0.09, bus, 8000);
  // log drum bass
  const b = tr.bass[s];
  if (b >= 0) osc(tr.dark ? 'sawtooth' : 'sine', NOTE(chordRoot - 12 + tr.scale[b % tr.scale.length]), t, sd * 2.2, tr.dark ? 0.12 : 0.55, bus, NOTE(chordRoot - 14 + tr.scale[b % tr.scale.length]));
  // marimba lead
  const m = tr.mel[s];
  if (m >= 0) {
    const f = NOTE(chordRoot + 12 + tr.scale[m % tr.scale.length]);
    osc('triangle', f, t, soft ? 0.5 : 0.22, soft ? 0.18 : 0.22, bus);
    osc('sine', f * 4, t, 0.05, 0.04, bus);
  }
  // pad on the bar
  if (s === 0 && (tr.dark || soft)) {
    for (const iv of [0, tr.scale[2], 7]) osc(tr.dark ? 'sawtooth' : 'triangle', NOTE(chordRoot + iv), t, sd * 15, tr.dark ? 0.03 : 0.06, bus);
  }
}

export function stopMusic() {
  if (timer) {
    clearInterval(timer.id);
    try { timer.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.05); const b = timer.bus; setTimeout(() => b.disconnect(), 400); } catch { /* ignore */ }
  }
  timer = null; current = null;
}

// ---------- Sound effects ----------
export function sfx(name) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  switch (name) {
    case 'honk': {
      for (const det of [0, 7]) {
        const o = ctx.createOscillator(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(420 + det, t); o.frequency.linearRampToValueAtTime(520 + det, t + 0.05); o.frequency.exponentialRampToValueAtTime(330, t + 0.28);
        f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 3;
        env(g, t, 0.01, 0.35, 0.3);
        o.connect(f); f.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.35);
      }
      break;
    }
    case 'bighonk': {
      for (const det of [0, 5, -7]) {
        const o = ctx.createOscillator(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(300 + det, t); o.frequency.linearRampToValueAtTime(380 + det, t + 0.15); o.frequency.exponentialRampToValueAtTime(180, t + 1.4);
        f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
        env(g, t, 0.02, 0.5, 1.4);
        o.connect(f); f.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 1.5);
      }
      break;
    }
    case 'hit': osc('square', 180, t, 0.08, 0.25, sfxGain, 60); noise(t, 0.08, 0.4, sfxGain, 1500); break;
    case 'heavyhit': osc('square', 140, t, 0.15, 0.35, sfxGain, 40); noise(t, 0.15, 0.5, sfxGain, 800); break;
    case 'block': osc('triangle', 900, t, 0.05, 0.2, sfxGain, 700); break;
    case 'whoosh': noise(t, 0.12, 0.15, sfxGain, 0, 2000); break;
    case 'jump': osc('sine', 300, t, 0.12, 0.15, sfxGain, 600); break;
    case 'select': osc('triangle', 880, t, 0.06, 0.25, sfxGain); osc('triangle', 1320, t + 0.06, 0.08, 0.2, sfxGain); break;
    case 'text': osc('triangle', 600 + Math.random() * 200, t, 0.03, 0.05, sfxGain); break;
    case 'ko': osc('sawtooth', 400, t, 0.9, 0.3, sfxGain, 60); break;
    case 'nathan': osc('sawtooth', 110, t, 1.6, 0.35, sfxGain, 40); osc('sine', 55, t, 1.8, 0.4, sfxGain, 30); noise(t, 1.2, 0.2, sfxGain, 0, 300); break;
    case 'powerup': [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => osc('triangle', NOTE(72 + n), t + i * 0.06, 0.25, 0.25, sfxGain)); break;
    case 'win': [0, 4, 7, 12].forEach((n, i) => osc('triangle', NOTE(67 + n), t + i * 0.12, 0.35, 0.25, sfxGain)); break;
    case 'lose': [7, 4, 0, -5].forEach((n, i) => osc('triangle', NOTE(60 + n), t + i * 0.18, 0.4, 0.2, sfxGain)); break;
    case 'meow': {
      const o = ctx.createOscillator(); const f = ctx.createBiquadFilter(); const g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(600, t); o.frequency.linearRampToValueAtTime(950, t + 0.12); o.frequency.exponentialRampToValueAtTime(520, t + 0.45);
      f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1800, t + 0.12); f.frequency.linearRampToValueAtTime(800, t + 0.45);
      env(g, t, 0.03, 0.35, 0.45); o.connect(f); f.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + 0.55);
      break;
    }
    case 'jasper': {
      // A deliberately questionable song: off-key, wobbly and far too confident.
      const notes = [64, 67, 71, 70, 64, 76, 61, 66, 64, 63, 75, 60];
      notes.forEach((n, i) => {
        const det = (Math.random() - 0.5) * 1.4;
        osc(i % 2 ? 'square' : 'sawtooth', NOTE(n + det), t + i * 0.11, 0.14, 0.12, sfxGain, NOTE(n + det - 0.6));
        if (i % 3 === 0) osc('sine', NOTE(n - 24 + det), t + i * 0.11, 0.2, 0.25, sfxGain);
      });
      noise(t, 0.08, 0.2, sfxGain, 0, 3000);
      break;
    }
    case 'mash': osc('square', 500 + Math.random() * 300, t, 0.04, 0.12, sfxGain); break;
    case 'patryk': {
      // A loud, cracking kid's shout: "PA-TRYK!" from a sawtooth voice through vowel formants.
      const syll = (start, dur, f0a, f0b, formants, peak) => {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(f0a, start); o.frequency.linearRampToValueAtTime(f0b, start + dur);
        const vib = ctx.createOscillator(); const vg = ctx.createGain(); vib.frequency.value = 9; vg.gain.value = 18; vib.connect(vg); vg.connect(o.frequency);
        const g = ctx.createGain(); env(g, start, 0.015, peak, dur);
        for (const [fr, q, amp] of formants) {
          const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q;
          const a = ctx.createGain(); a.gain.value = amp; o.connect(f); f.connect(a); a.connect(g);
        }
        g.connect(sfxGain); o.start(start); vib.start(start); o.stop(start + dur + 0.05); vib.stop(start + dur + 0.05);
      };
      noise(t, 0.03, 0.5, sfxGain, 0, 1500);                       // P
      syll(t + 0.02, 0.2, 520, 600, [[850, 6, 1.6], [1250, 8, 1.1], [2800, 10, 0.4]], 0.7);  // "a"
      noise(t + 0.24, 0.04, 0.5, sfxGain, 3500);                    // t
      syll(t + 0.28, 0.5, 680, 470, [[380, 6, 1.5], [2100, 9, 1.2], [3000, 10, 0.5]], 0.75); // "ryy"
      noise(t + 0.8, 0.05, 0.6, sfxGain, 0, 2500);                  // k
      break;
    }
    case 'quiz': [0, 7].forEach((n, i) => osc('square', NOTE(76 + n), t + i * 0.1, 0.1, 0.15, sfxGain)); break;
    case 'crash': osc('sawtooth', 900, t, 0.7, 0.2, sfxGain, 120); break;
    case 'zap': osc('square', 1400, t, 0.25, 0.2, sfxGain, 200); noise(t, 0.2, 0.3, sfxGain, 2000); break;
    case 'drama': [0, 3, 7, 12].forEach((n, i) => osc('sawtooth', NOTE(48 + n), t + i * 0.05, 0.9, 0.08, sfxGain)); break;
    case 'grunt': osc('sawtooth', 160, t, 0.25, 0.3, sfxGain, 90); break;
    default: break;
  }
}

// Real recorded clips (loaded once audio is unlocked). Falls back to synth when missing.
const CLIPS = { patryk: 'assets/sfx/patryk.mp3' };
const clipBufs = {};
let clipsLoading = false;
function loadClips() {
  if (clipsLoading || !ctx) return;
  clipsLoading = true;
  for (const [k, url] of Object.entries(CLIPS)) {
    fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
      .then((buf) => { clipBufs[k] = buf; })
      .catch(() => { /* keep the synth fallback */ });
  }
}
function playClip(name, gain = 1.3) {
  const buf = clipBufs[name];
  if (!ctx || muted || !buf) return false;
  const src = ctx.createBufferSource(); src.buffer = buf;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(g); g.connect(sfxGain); src.start();
  return true;
}

// Tries the device's own voice for a real shout; the synth version always plays as a backup layer.
function shout(text, opts = {}) {
  try {
    if (muted || !('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    u.pitch = opts.pitch ?? 2; u.rate = opts.rate ?? 1.15; u.volume = 1;
    if (opts.lang) {
      const v = speechSynthesis.getVoices().find((vv) => vv.lang && vv.lang.startsWith(opts.lang));
      if (v) { u.voice = v; u.lang = v.lang; }
    }
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* no voice available */ }
}

export function special(id) {
  switch (id) {
    case 'patryk': if (!playClip('patryk')) { sfx('patryk'); shout('Patryk!', { pitch: 2, rate: 1.1, lang: 'pl' }); } break;
    case 'jasper': sfx('jasper'); break;
    case 'stomp': case 'groundpound': case 'bellybump': sfx('grunt'); break;
    case 'popquiz': sfx('quiz'); break;
    case 'marketcrash': sfx('crash'); break;
    case 'monologue': sfx('drama'); break;
    case 'defib': sfx('zap'); shout('Clear!', { pitch: 0.8, rate: 1 }); break;
    case 'greywave': sfx('nathan'); break;
    case 'voidpillar': case 'teleport': sfx('whoosh'); break;
    default: sfx('whoosh');
  }
}
