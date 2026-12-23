/* ============================================================
   KNIGHT OF ASHGROVE: GAME
   The models and landscapes are in art.js. 3D by three.min.js.
   1 Settings  2 Sound  3 Input  4 World and effects  5 The player
   6 Knights  7 Witches  8 Dragons  9 The final boss
   10 Rules  11 Camera and menus
   ============================================================ */

/* ---------- 1. SETTINGS: change these to change the game ---------- */
const PLAYER = { health: 100, stamina: 100, regen: 34, run: 4.7, guardWalk: 2, flasks: 3, heal: 45, rollCost: 22, rollTime: .62, parryWindow: .2 };

// damage = how hard enemies hit, finale = the same for the last chapter only, attackers = how many may strike at once, health = enemy health
const DIFFICULTY = {
  squire: { damage: .55, finale: .32, attackers: 1, health: .8, pace: .8 },
  knight: { damage: 1, finale: .68, attackers: 2, health: 1, pace: 1 },
  legend: { damage: 1.4, finale: 1, attackers: 3, health: 1.2, pace: 1.2 }
};

const ALL_CHAPTERS_OPEN = true;                 // change to false to make players win each chapter to unlock the next

const ENEMIES = {                               // speed in metres a second, wait = seconds between attacks
  knight: { name: 'Knight', health: 62, speed: 2.5, wait: [1.1, 2.6], guard: .35, radius: .5 },
  black: { name: 'The Black Knight', health: 250, speed: 2.1, wait: [.7, 1.6], guard: 0, radius: .62, boss: 1 },
  witch: { name: 'Witch', health: 42, speed: 1.9, wait: [1.4, 2.8], radius: .5 },
  queen: { name: 'The Witch Queen', health: 270, speed: 2.1, wait: [.7, 1.4], radius: .6, boss: 1 },
  drake: { name: 'Young dragon', health: 260, size: .66, color: 0x2f3a1c, wait: [1, 2], boss: 1 },
  dragon: { name: 'Vharox, the old dragon', health: 620, size: 1, color: 0x4a1c14, wait: [.7, 1.6], boss: 1 },
  king: { name: 'The Hollow King', health: 720, wait: [.45, 1.1], radius: .8, boss: 1 }
};

// Each chapter is a place and a list of waves. Add names from ENEMIES to a wave to make it harder.
const CHAPTERS = [
  { place: 'castle', name: 'The castle gate', text: 'Knights', waves: [['knight'], ['knight', 'knight'], ['knight', 'knight', 'knight'], ['black', 'knight']] },
  { place: 'forest', name: 'The witch wood', text: 'Witches', waves: [['witch', 'witch'], ['witch', 'knight', 'knight'], ['witch', 'witch', 'witch', 'knight'], ['queen']] },
  { place: 'pass', name: 'The burning pass', text: 'Dragons', waves: [['drake'], ['witch', 'knight', 'knight', 'witch'], ['drake', 'knight'], ['dragon']] },
  { place: 'throne', name: 'The hollow throne', text: 'Final boss', waves: [['king']] }
];

// time in seconds, reach in metres, arc = width of the swing. keys = which pose to be in at which moment
const MOVES = {
  slash: { time: .52, hit: .22, reach: 2.5, arc: 1.25, damage: 17, cost: 11, step: 2.8, keys: [[.1, 'a1'], [.22, 'a2'], [.32, 'a3'], [.52, 'a3']], next: 'back' },
  back: { time: .5, hit: .2, reach: 2.5, arc: 1.25, damage: 17, cost: 11, step: 2.6, keys: [[.09, 'b1'], [.2, 'b2'], [.3, 'b3'], [.5, 'b3']], next: 'chop' },
  chop: { time: .72, hit: .32, reach: 2.6, arc: .8, damage: 28, cost: 15, step: 3.4, keys: [[.17, 'c1'], [.32, 'c2'], [.42, 'c3'], [.72, 'c3']], next: 'slash' },
  heavy: { time: 1.05, hit: .56, reach: 2.9, arc: .9, damage: 48, cost: 32, step: 4.2, heavy: 1, keys: [[.36, 'c1'], [.44, 'c1'], [.56, 'c2'], [.66, 'c3'], [1.05, 'c3']], next: 'slash' },
  foeSlash: { time: 1.3, hit: .74, reach: 2.3, arc: 1, damage: 14, step: 2.4, keys: [[.4, 'a1'], [.62, 'a1'], [.74, 'a2'], [.86, 'a3'], [1.3, 'a3']] },
  foeBack: { time: 1.2, hit: .66, reach: 2.3, arc: 1, damage: 13, step: 2.2, keys: [[.36, 'b1'], [.54, 'b1'], [.66, 'b2'], [.78, 'b3'], [1.2, 'b3']] },
  foeChop: { time: 1.5, hit: .9, reach: 2.4, arc: .7, damage: 20, step: 3, heavy: 1, keys: [[.5, 'c1'], [.78, 'c1'], [.9, 'c2'], [1, 'c3'], [1.5, 'c3']] },
  bigSweep: { time: 1.6, hit: .92, reach: 3.2, arc: 1.7, damage: 22, step: 3, heavy: 1, keys: [[.5, 'a1'], [.8, 'a1'], [.92, 'a2'], [1.05, 'a3'], [1.6, 'a3']], chain: 'bigBack' },
  kingSweep: { time: 1.45, hit: .82, reach: 4.2, arc: 1.7, damage: 22, step: 3.4, heavy: 1, keys: [[.45, 'a1'], [.7, 'a1'], [.82, 'a2'], [.96, 'a3'], [1.45, 'a3']], chain: 'kingBack' },
  kingBack: { time: 1.15, hit: .56, reach: 4.2, arc: 1.7, damage: 20, step: 3.4, heavy: 1, keys: [[.28, 'b1'], [.44, 'b1'], [.56, 'b2'], [.7, 'b3'], [1.15, 'b3']], chain: 'kingChop' },
  kingChop: { time: 1.8, hit: 1.05, reach: 4.3, arc: .55, damage: 30, step: 4.4, heavy: 1, quake: 1, keys: [[.5, 'c1'], [.92, 'c1'], [1.05, 'c2'], [1.16, 'c3'], [1.8, 'c3']] },
  bigBack: { time: 1.3, hit: .6, reach: 3.2, arc: 1.7, damage: 20, step: 3, heavy: 1, keys: [[.3, 'b1'], [.48, 'b1'], [.6, 'b2'], [.74, 'b3'], [1.3, 'b3']] },
  bigChop: { time: 1.9, hit: 1.15, reach: 3.3, arc: .6, damage: 32, step: 4.5, heavy: 1, quake: 1, keys: [[.6, 'c1'], [1.02, 'c1'], [1.15, 'c2'], [1.26, 'c3'], [1.9, 'c3']] }
};

/* ---------- 2. SOUND: made live with the Web Audio API ---------- */
let AC = null, out, hall, hiss, soundOn = true, wind, drumAt = 0, drumN = 0;
function startAudio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)(); out = AC.createGain(); out.gain.value = soundOn ? .8 : 0; const squash = AC.createDynamicsCompressor(); out.connect(squash).connect(AC.destination);
      hiss = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = AC.sampleRate * 1.8 | 0, b = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); for (let i = 0; i < n; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } const rev = AC.createConvolver(); rev.buffer = b; hall = AC.createGain(); hall.gain.value = .3; hall.connect(rev).connect(out);   // echo off stone
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), l = AC.createOscillator(), lg = AC.createGain(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.frequency.value = 320; f.Q.value = .8; g.gain.value = .05; l.frequency.value = .13; lg.gain.value = 170; l.connect(lg).connect(f.frequency); s.connect(f).connect(g).connect(out); s.start(); l.start(); wind = g;
    }
    AC.resume()?.catch(() => {});
  } catch (e) { AC = null; }
}
const play = (node, t, len, vol, attack = .003) => { const g = AC.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); node.connect(g); g.connect(out); g.connect(hall); };
function tone(type, f1, f2, len, vol, wait = 0, attack) { if (!AC || !soundOn) return; const t = AC.currentTime + wait, o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); play(o, t, len, vol, attack); o.start(t); o.stop(t + len + .02); }
function noise(kind, f1, f2, len, vol, wait = 0, q = .8, attack) { if (!AC || !soundOn) return; const t = AC.currentTime + wait, s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = hiss; s.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + len); s.connect(f); play(f, t, len, vol, attack); s.start(t, Math.random()); s.stop(t + len + .02); }
const SFX = {
  swing: (h = 0) => noise('bandpass', h ? 500 : 900, h ? 1500 : 2600, h ? .34 : .22, h ? .4 : .28, 0, 1.6, .06),
  clang: (v = 1) => { const f = rnd(1500, 1900); [1, 1.47, 2.09, 2.76, 3.9].forEach((k, i) => tone('triangle', f * k, f * k * .995, .75 - i * .11, .13 * v / (1 + i * .6))); noise('highpass', 3500, 5000, .06, .3 * v); },
  thud: () => { noise('lowpass', 900, 120, .18, .7); tone('sine', 130, 48, .2, .6); tone('triangle', 1150, 1140, .3, .05); },
  parry: () => { SFX.clang(1.5); tone('sine', 2600, 2580, 1.3, .09); }, hurt: () => { SFX.thud(); noise('bandpass', 420, 240, .32, .4, .03, 4); },
  step: v => { noise('lowpass', 500, 140, .07, .12 * v); if (Math.random() < .5) noise('highpass', 5000, 7000, .04, .02 * v); },
  roll: () => { noise('lowpass', 700, 200, .35, .3); noise('highpass', 4200, 6000, .2, .04); }, drink: () => [0, .16, .32].forEach(t => tone('sine', 300, 480, .09, .16, t)),
  cast: () => { tone('sawtooth', 110, 420, .7, .05, 0, .3); tone('sine', 660, 1320, .6, .07, 0, .3); }, spell: () => { noise('bandpass', 2200, 500, .5, .3, 0, 2); tone('sine', 900, 180, .5, .16); },
  boom: () => { noise('lowpass', 1400, 70, 1.1, 1); tone('sine', 90, 28, .8, .9); }, vanish: () => noise('bandpass', 600, 3800, .5, .24, 0, 3, .1), cackle: () => [0, .13, .25, .36, .46].forEach((t, i) => { tone('sawtooth', 560 - i * 42, 420 - i * 38, .09, .05, t); noise('bandpass', 1700, 1300, .09, .08, t, 5); }),
  roar: (k = 1) => { for (const f of [62, 93, 71]) tone('sawtooth', f * 1.4 * k, f * .75 * k, 1.7, .16, 0, .18); noise('bandpass', 700 * k, 240 * k, 1.7, .8, 0, 1.4, .15); noise('lowpass', 260, 90, 1.9, .7, .05, .8, .2); },
  fire: () => { noise('lowpass', 900, 520, .5, .32, 0, .6, .1); noise('bandpass', 160, 110, .5, .4, 0, 1, .1); }, flap: () => noise('lowpass', 420, 90, .42, .6, 0, .8, .12), stomp: () => { tone('sine', 70, 30, .3, .5); noise('lowpass', 300, 80, .2, .35); }, horn: () => { for (const f of [110, 165, 220]) tone('sawtooth', f, f * 1.004, 2, .05, 0, .25); }, win: () => [196, 247, 294, 392].forEach((f, i) => { tone('sawtooth', f, f, 1.8 - i * .2, .035, i * .2, .1); tone('triangle', f, f, 1.8 - i * .2, .08, i * .2, .1); })
};
function drums() {                              // slow war drums while enemies are alive
  if (!AC || !soundOn || G.mode !== 'play' || !G.foes.some(f => !f.dead)) return; if (drumAt < AC.currentTime) drumAt = AC.currentTime + .1;
  while (drumAt < AC.currentTime + .15) { const big = G.foes.some(f => f.kit.boss), hit = (big ? [1, 0, .4, .5, 1, 0, .6, .6] : [1, 0, 0, .4, .7, 0, .4, 0])[drumN++ % 8], w = drumAt - AC.currentTime; if (drumN % 16 === 1 && G.foes.some(f => f.kind === 'king' && !f.dead)) for (const f of drumN % 32 < 16 ? [55, 82.4, 110, 130.8] : [49, 73.4, 98, 116.5]) tone('sawtooth', f, f * 1.003, 4.6, .028, w, .7); if (hit) { tone('sine', 82, 38, .5, .34 * hit, w); noise('lowpass', 420, 90, .14, .16 * hit, w); } drumAt += big ? .3 : .36; }
}

/* ---------- 3. INPUT ---------- */
const $ = id => document.getElementById(id), keys = {}, pressed = {}, stick = { x: 0, y: 0, id: null };
const USED = /^(Arrow|Space|Key[WASDJKLHPM]|Shift|Escape)/;
const press = k => { if (!keys[k]) pressed[k] = .22; keys[k] = true; };     // a press is remembered briefly, so quick taps are never lost
const took = k => { if (pressed[k] > 0) { pressed[k] = 0; return true; } return false; };
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (G.mode === 'play' && USED.test(e.code)) e.preventDefault(); if (e.repeat) return; press(e.code); if (e.code === 'KeyM') toggleSound(); if (e.code === 'KeyP' || e.code === 'Escape') G.mode === 'play' ? pause() : G.mode === 'pause' && resume(); });
addEventListener('keyup', e => { keys[e.code] = false; });
$('view').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') press(e.button === 2 ? 'KeyL' : 'KeyJ'); });
addEventListener('pointerup', e => { if (e.pointerType === 'mouse') keys[e.button === 2 ? 'KeyL' : 'KeyJ'] = false; });
addEventListener('contextmenu', e => { if (G.mode === 'play') e.preventDefault(); });
const dropKeys = () => { for (const k in keys) keys[k] = false; stick.x = stick.y = 0; };
addEventListener('blur', () => { dropKeys(); if (G.mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(); });
for (const b of document.querySelectorAll('#pads button')) { b.addEventListener('pointerdown', e => { e.preventDefault(); press(b.dataset.k); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { keys[b.dataset.k] = false; }); }
{ const s = $('stick'), knob = s.firstElementChild, move = e => { if (e.pointerId !== stick.id) return; const r = s.getBoundingClientRect(), x = (e.clientX - r.x) / r.width * 2 - 1, y = (e.clientY - r.y) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; knob.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; }, end = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; } };
  s.addEventListener('pointerdown', e => { stick.id = e.pointerId; try { s.setPointerCapture(e.pointerId); } catch (_) {} move(e); }); s.addEventListener('pointermove', move); s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); }

/* ---------- 4. WORLD AND EFFECTS ---------- */
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ashgrove-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ashgrove-' + k, JSON.stringify(v)); } catch (e) {} } };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const G = { mode: 'load', chapter: 0, wave: 0, t: 0, foes: [], shots: [], runes: [], rings: [], gap: 0, cut: 0, slow: 0, shake: 0, stop: 0, flash: 0, diff: 'knight' };
const places = {}, protos = {}; let renderer, camera, place, glow, smoke, player, orbGeo, orbMat = {}, runeTex;
const angle = v => { v = (v + Math.PI) % TAU; return (v < 0 ? v + TAU : v) - Math.PI; }, turn = (a, b, max) => a + clamp(angle(b - a), -max, max);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), heading = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const D = () => DIFFICULTY[G.diff];
const FIRE = [1, .42, .09], EMBER = [.75, .1, .015], GREEN = [.16, .85, .26], BLUE = [.2, .5, 1], DARK = [.05, .045, .05], DUST = { throne: [.13, .11, .12], castle: [.3, .25, .19], forest: [.12, .13, .12], pass: [.16, .12, .1] };
const spread = v => rnd(-v, v);
function sparks(x, y, z, n, c = [1, .78, .42]) { for (let i = 0; i < n; i++) glow.add({ x, y, z, vx: spread(4.5), vy: rnd(.5, 5), vz: spread(4.5), up: -13, life: rnd(.25, .7), a: rnd(.03, .07), b: .01, c, d: EMBER, spark: 1, drag: .6 }); glow.add({ x, y, z, life: .13, a: .9, b: 1.3, c, spark: 1, alpha: .8 }); }
function dust(x, z, n, s = 1) { for (let i = 0; i < n; i++) smoke.add({ x: x + spread(.3 * s), y: .12, z: z + spread(.3 * s), vx: spread(1.3 * s), vy: rnd(.1, .7), vz: spread(1.3 * s), life: rnd(.5, 1.2), a: .3 * s, b: 1.1 * s, c: DUST[place.name], alpha: .4, drag: 2.4 }); }
function blaze(x, y, z, s = 1, green = 0) { glow.add({ x: x + spread(.13 * s), y, z: z + spread(.13 * s), vx: spread(.2), vy: rnd(.7, 1.7) * s, vz: spread(.2), life: rnd(.35, .75), a: .42 * s, b: .12 * s, c: green === 'blue' ? BLUE : green ? GREEN : FIRE, d: green === 'blue' ? [.08, .1, .7] : green ? [.02, .5, .2] : EMBER, alpha: .6 }); }
function explode(x, y, z, s, green) { G.shake = Math.max(G.shake, .3 * s); SFX.boom(); const a = place.spell[1]; a.position.set(x, y + .8, z); a.color.setHex(green ? 0x66ff70 : 0xff7a30); a.intensity = 60 * s; for (let i = 0; i < 24; i++) glow.add({ x, y, z, vx: spread(4 * s), vy: rnd(.5, 4) * s, vz: spread(4 * s), life: rnd(.3, .8), a: .4 * s, b: 1.5 * s, c: green ? GREEN : FIRE, d: green ? [.02, .4, .15] : EMBER, alpha: .7, drag: 3 }); for (let i = 0; i < 12; i++) smoke.add({ x, y, z, vx: spread(2 * s), vy: rnd(.6, 2), vz: spread(2 * s), life: rnd(1, 2), a: .5 * s, b: 2.4 * s, c: DARK, alpha: .45, drag: 2 }); sparks(x, y, z, 14, green ? GREEN : undefined); }
function banner(big, small, len = 3) { $('bBig').textContent = big; $('bSmall').textContent = small; $('banner').classList.add('on'); G.bannerT = len; }
function openPlace(name) {
  place = places[name] ??= buildPlace(name, renderer); renderer.toneMappingExposure = { castle: 1.3, forest: 1.65, pass: 1.4, throne: 1.55 }[name];
  for (const p of [glow, smoke]) { p.list.length = 0; place.scene.add(p.points); }
}
class Trail {                                    // the faint streak a sword leaves in the air
  constructor(scene, col = 0xdfe8ff) {
    this.keep = 8; this.sub = 4; this.n = (this.keep - 1) * this.sub + 1; this.past = []; const g = this.g = new THREE.BufferGeometry(), idx = [], a = [];
    for (let i = 0; i < this.n; i++) { const f = 1 - i / (this.n - 1); a.push(f, f * .15); if (i < this.n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.n * 6), 3)); g.setAttribute('fade', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(idx);
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Color(col) } }, vertexShader: 'attribute float fade;varying float f;void main(){f=fade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float f;uniform float k;uniform vec3 c;void main(){gl_FragColor=vec4(c,f*f*k*.3);}' }); this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; scene.add(this.o);
  }
  update(on, a, b, dt) {
    const H = this.past, K = this.m.uniforms.k, P = this.g.attributes.position; H.unshift([a.x, a.y, a.z, b.x, b.y, b.z]); while (H.length < this.keep) H.push(H[H.length - 1]); H.length = this.keep; K.value += ((on ? 1 : 0) - K.value) * Math.min(1, dt * (on ? 30 : 9)); this.o.visible = K.value > .02; if (!this.o.visible) return;
    for (let i = 0; i < this.n; i++) { const q = Math.min(this.keep - 2, Math.floor(i / this.sub)), u = i / this.sub - q, A = H[Math.max(0, q - 1)], B = H[q], C = H[q + 1], E = H[Math.min(this.keep - 1, q + 2)]; for (let k = 0; k < 6; k++) P.array[i * 6 + k] = .5 * (2 * B[k] + (C[k] - A[k]) * u + (2 * A[k] - 5 * B[k] + 4 * C[k] - E[k]) * u * u + (3 * B[k] - A[k] - 3 * C[k] + E[k]) * u * u * u); } P.needsUpdate = true;   // a smooth curve through the last few positions
  }
}
class Human {                                    // everything the player, knights and witches share
  constructor(kind, x, z, face) {
    this.kind = kind; this.kit = ENEMIES[kind] || {}; this.rig = new Rig(protos[kind], { long: kind === 'black' || kind === 'king', witch: kind === 'witch' || kind === 'queen' }); Object.assign(this, { x, z, face, vx: 0, vz: 0, st: 'move', t: 0, r: this.kit.radius || .45, dead: false, fall: 0, stride: 0 }); this.hp = this.max = (this.kit.health || PLAYER.health) * (kind === 'player' ? 1 : D().health);
    place.scene.add(this.rig.holder); if (!this.rig.o.witch) this.trail = new Trail(place.scene, kind === 'black' || kind === 'king' ? 0xffb070 : 0xdfe8ff); this.rate = 14;
  }
  go(st, extra) { this.st = st; this.t = 0; Object.assign(this, extra); }
  attack(name, aim) { this.go('attack', { move: MOVES[name], from: this.rig.p.slice(), done: false }); if (aim != null) this.face = aim; }
  // where in the swing are we? Blends between the poses listed in `keys`
  swing(dt, speed = 1) {
    const m = this.move, before = this.t; this.t += dt * speed; let a = this.from, t0 = 0; for (const [t1, name] of m.keys) { const b = POSES[name]; if (this.t <= t1) { const u = smooth(0, 1, (this.t - t0) / (t1 - t0)); this.rig.p = a.map((v, i) => lerp(v, b[i], u)); break; } a = b; t0 = t1; this.rig.p = b.slice(); }
    const push = this.t > m.hit - .16 && this.t < m.hit + .04 ? m.step : 0; this.vx = Math.sin(this.face) * push; this.vz = Math.cos(this.face) * push; if (before < m.hit - .1 && this.t >= m.hit - .1) SFX.swing(m.heavy);
    return before < m.hit && this.t >= m.hit;
  }
  spots() { return [{ x: this.x, z: this.z, r: this.r }]; }
  settle(dt, want, rate = 12) { this.rig.set(want, dt * rate); }
  finish(dt) {                                   // move, stay inside the arena, update the model
    this.x += this.vx * dt; this.z += this.vz * dt; const d = Math.hypot(this.x, this.z), lim = 12.6; if (d > lim) { this.x *= lim / d; this.z *= lim / d; }
    const h = this.rig.holder, s = Math.sin(this.face), c = Math.cos(this.face), fz = this.vx * s + this.vz * c, fx = this.vx * c - this.vz * s, R = this.rig.root; h.position.set(this.x, this.dead ? h.position.y : hill(this.x, this.z) + (this.lift || 0), this.z); h.rotation.y = this.face;
    R.rotation.x = -this.fall * 1.5; R.position.y = this.fall * .16; if (this.spin) { const a = this.spin, k = R.scale.y * .52; R.rotation.x = a; R.position.set(0, k - Math.cos(a) * k + .02, -Math.sin(a) * k); } else R.position.z = 0;
    this.rig.o.air = this.lift > .2 || this.spin > 0 || this.fall > .3; this.rig.update(dt, G.t + this.r * 7, this.spin || this.st === 'attack' ? fx * .3 : fx, this.spin || this.st === 'attack' ? fz * .3 : fz); this.trail?.update(this.st === 'attack' && this.t > this.move.hit - .1 && this.t < this.move.hit + .14, this.rig.tip, this.rig.grip, dt);
    const sp = Math.hypot(fx, fz); if (sp > 1 && !this.rig.o.witch) { const q = Math.floor(this.rig.phase / Math.PI); if (q !== this.stride) { this.stride = q; SFX.step(this.kind === 'player' ? 1 : .5); if (sp > 3.5) dust(this.x, this.z, 1, .5); } }
  }
  remove() { place.scene.remove(this.rig.holder); if (this.trail) place.scene.remove(this.trail.o); for (const c of this.rig.cloths) c.n.geometry.dispose(); }
  die(dt) {                                      // fall, lie still, then drift away as embers
    this.t += dt; this.vx *= .9; this.vz *= .9; this.fall = smooth(.1, .95, this.t); this.settle(dt, POSES.die, 7); if (this.t > .7 && !this.landed) { this.landed = 1; dust(this.x, this.z, 8); SFX.thud(); SFX.clang(.35); }
    if (this.kind !== 'player' && this.t > 1.8) { const g = this.rig.o.witch; this.rig.holder.position.y -= dt * .22; if (Math.random() < .6) glow.add({ x: this.x + spread(.8), y: .15, z: this.z + spread(.8), vy: rnd(.4, 1.3), vx: spread(.3), vz: spread(.3), life: rnd(.7, 1.6), a: .05, b: .01, c: g ? GREEN : FIRE, spark: 1 }); }
  }
}

/* ---------- 5. THE PLAYER ---------- */
class Player extends Human {
  constructor() { super('player', 0, 6, Math.PI); this.stam = PLAYER.stamina; this.flasks = PLAYER.flasks; this.rest = 0; this.block = 0; this.safe = 0; }
  nearest(range) { let best = null, bd = range; for (const f of G.foes) if (!f.dead && !f.flying) for (const s of f.spots()) { const d = dist(this, s) - s.r; if (d < bd) { bd = d; best = s; } } return best; }
  use(cost) { if (this.stam < 4) return false; this.stam -= cost; this.rest = .55; return true; }
  update(dt) {
    if (this.dead) { this.die(dt); this.finish(dt); return; }
    let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y; if (G.cut > 0) { ix = iz = 0; for (const k in pressed) pressed[k] = 0; } const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const moving = l > .15;
    this.rest -= dt; this.safe -= dt; if (this.rest <= 0) this.stam = Math.min(PLAYER.stamina, this.stam + PLAYER.regen * dt * (this.st === 'block' ? .4 : 1)); this.spin = 0; const guard = keys.KeyL || keys.ShiftLeft || keys.ShiftRight, near = this.nearest(4.5), free = this.st === 'move' || this.st === 'block';
    const strike = name => { if (!this.use(MOVES[name].cost)) return; const n = this.nearest(4.2); this.attack(name, n ? heading(this, n) : moving ? Math.atan2(ix, iz) : this.face); }, roll = () => { if (this.use(PLAYER.rollCost)) { this.go('roll'); if (moving) this.face = Math.atan2(ix, iz); SFX.roll(); dust(this.x, this.z, 4, .7); } };
    if (free || this.st === 'attack' && this.t > this.move.hit + .1) { if (took('Space')) roll(); }
    if (free) { if (took('KeyK')) strike('heavy'); else if (took('KeyJ')) strike(G.t - (this.lastHit || -9) < .5 ? this.combo : 'slash'); else if (this.flasks && this.hp < this.max && took('KeyH')) { this.go('drink'); this.flasks--; SFX.drink(); } }
    if (this.st === 'attack') {
      if (this.swing(dt)) this.land(this.move); this.combo = this.move.next; if (this.t > this.move.hit + .12) { if (took('KeyK')) strike('heavy'); else if (took('KeyJ')) strike(this.move.next); } if (this.st === 'attack' && this.t >= this.move.time) { this.lastHit = G.t; this.go('move'); }
    } else if (this.st === 'roll') { this.t += dt; const u = this.t / PLAYER.rollTime; this.spin = smooth(.02, .92, u) * TAU; const v = 7.4 * (1 - u * .55); this.vx = Math.sin(this.face) * v; this.vz = Math.cos(this.face) * v; this.settle(dt, POSES.roll, u < .7 ? 22 : 10); if (u >= 1) { this.spin = 0; this.go('move'); } }
    else if (this.st === 'hurt' || this.st === 'stun') { this.t += dt; this.vx *= .88; this.vz *= .88; this.settle(dt, POSES[this.st], 16); if (this.t > (this.st === 'hurt' ? .38 : 1)) this.go('move'); }
    else if (this.st === 'drink') { this.t += dt; this.vx = ix * 1.2; this.vz = iz * 1.2; this.settle(dt, POSES.drink, 10); if (this.t > .5 && !this.healed) { this.healed = 1; this.hp = Math.min(this.max, this.hp + PLAYER.heal); for (let i = 0; i < 16; i++) glow.add({ x: this.x + spread(.5), y: rnd(.2, 1.6), z: this.z + spread(.5), vy: rnd(.4, 1.2), life: rnd(.5, 1.1), a: .07, b: .01, c: [1.8, 1.1, .5], spark: 1 }); } if (this.t > .85) { this.healed = 0; this.go('move'); } }
    else {
      if (guard && this.st !== 'block') this.go('block'); else if (!guard && this.st === 'block') this.go('move'); this.t += dt; const sp = this.st === 'block' ? PLAYER.guardWalk : PLAYER.run, k = Math.min(1, dt * 11); this.vx += (ix * sp - this.vx) * k; this.vz += (iz * sp - this.vz) * k;
      if (this.st === 'block') { this.face = turn(this.face, near ? heading(this, near) : moving ? Math.atan2(ix, iz) : this.face, dt * 11); this.settle(dt, POSES.block, 20); } else { if (moving) this.face = turn(this.face, Math.atan2(ix, iz), dt * 12); this.settle(dt, moving ? POSES.run : G.foes.length ? POSES.guard : POSES.rest, 10); }
    }
    for (const f of G.foes) if (!f.dead && !f.flying && this.st !== 'roll') for (const s of f.spots()) { const d = dist(this, s), m = s.r + this.r; if (d < m && d > .01) { this.x += (this.x - s.x) / d * (m - d); this.z += (this.z - s.z) / d * (m - d); } }
    this.finish(dt);
  }
  land(m) {                                      // did the swing touch anyone?
    let any = false; for (const f of G.foes) { if (f.dead || f.flying) continue; for (const s of f.spots()) { const d = dist(this, s) - s.r; if (d < m.reach - .4 && (d < .3 || Math.abs(angle(heading(this, s) - this.face)) < m.arc)) { f.hurt(m.damage * (s.weak || 1), this, m, s); any = true; break; } } } if (any) G.stop = m.heavy ? .09 : .045;
    if (m.heavy && !any) { dust(this.x + Math.sin(this.face) * 1.6, this.z + Math.cos(this.face) * 1.6, 4); }
  }
  // kind: 'blade', 'spell' or 'fire'. Returns 'parry', 'block', 'miss' or 'hit'
  hurt(damage, from, kind = 'blade', heavy = 0) {
    if (this.dead || this.st === 'roll' && this.t < PLAYER.rollTime * .75 || this.safe > 0 && kind !== 'fire') return 'miss'; const dmg = damage * (G.chapter === CHAPTERS.length - 1 ? D().finale : D().damage), facing = Math.abs(angle(heading(this, from) - this.face)) < 1.25;
    if (this.st === 'block' && facing) {
      const sx = this.x + Math.sin(this.face) * .55, sz = this.z + Math.cos(this.face) * .55; if (this.t < PLAYER.parryWindow && kind !== 'fire') { SFX.parry(); sparks(sx, 1.3, sz, 26); G.stop = .1; this.stam = Math.min(PLAYER.stamina, this.stam + 15); return 'parry'; }
      this.stam -= dmg * (heavy ? 1.7 : 1.1); this.rest = .7; if (kind === 'fire') { this.hp -= dmg * .2; sparks(sx, 1.2, sz, 3); } else { SFX.clang(); sparks(sx, 1.3, sz, 14); this.vx = -Math.sin(this.face) * 3; this.vz = -Math.cos(this.face) * 3; G.shake = .12; } if (this.stam <= 0) { this.stam = 0; this.go('stun'); SFX.thud(); } if (this.hp <= 0) this.lose(); return 'block';
    }
    this.hp -= dmg; G.flash = 1; G.shake = .3; SFX.hurt(); if (kind !== 'fire') { this.safe = .7; const a = heading(from, this); this.vx = Math.sin(a) * 4.5; this.vz = Math.cos(a) * 4.5; sparks(this.x, 1.2, this.z, 10); this.healed = 0; this.go('hurt'); } if (this.hp <= 0) this.lose(); return 'hit';
  }
  lose() { this.hp = 0; this.dead = true; this.spin = 0; this.go('dead'); G.over = 2.6; }
}

/* ---------- 6. KNIGHTS ---------- */
const attackers = () => G.foes.filter(f => !f.dead && f.st === 'attack').length;
class Knight extends Human {
  constructor(kind, x, z) { super(kind, x, z, heading({ x, z }, player)); this.cool = rnd(.6, 2); this.orbit = Math.random() < .5 ? -1 : 1; this.poise = 0; }
  update(dt) {
    if (this.dead) { this.die(dt); this.finish(dt); return this.t < 5; }
    const p = player, d = dist(this, p), to = heading(this, p), big = this.kind === 'black', pace = D().pace; this.cool -= dt * pace; this.poise = Math.max(0, this.poise - dt * 12);
    if (this.st === 'attack') { const m = this.move; if (this.t < m.hit - .12) this.face = turn(this.face, to, dt * (big ? 2.2 : 3)); if (this.t < m.hit - .3 && this.t + dt >= m.hit - .3) glow.add({ x: this.rig.tip.x, y: this.rig.tip.y, z: this.rig.tip.z, life: .3, a: .5, b: .9, c: m.heavy ? [1, .3, .1] : [1, .95, .8], spark: 1 });
      if (this.swing(dt, .92 + pace * .08)) { if (dist(this, p) < m.reach + p.r && Math.abs(angle(heading(this, p) - this.face)) < m.arc) { const r = p.hurt(m.damage, this, 'blade', m.heavy); if (r === 'parry') { this.go('stun'); this.stunFor = big ? 1.4 : 1.9; } } if (m.quake) { const x = this.x + Math.sin(this.face) * 2, z = this.z + Math.cos(this.face) * 2; dust(x, z, 12, 1.4); SFX.stomp(); G.shake = Math.max(G.shake, .25); } }
      if (this.st === 'attack' && this.t >= m.time) { if (m.chain && d < 4 && Math.random() < .6) this.attack(m.chain); else { this.cool = rnd(...this.kit.wait); this.go('move'); } }
    } else if (this.st === 'hurt' || this.st === 'stun') { this.t += dt; this.vx *= .88; this.vz *= .88; this.settle(dt, POSES[this.st], 16); if (this.t > (this.st === 'hurt' ? .42 : this.stunFor)) { this.go('move'); this.cool = Math.max(this.cool, .4); } }
    else if (this.st === 'block') { this.t += dt; this.vx *= .85; this.vz *= .85; this.settle(dt, POSES.block, 22); if (this.t > .5) this.go('move'); }
    else {
      this.face = turn(this.face, to, dt * 5); const want = big ? 2.7 : 2.1, turnTo = this.cool <= 0 && attackers() < D().attackers, keep = turnTo ? want : 3.6 + (this.orbit > 0 ? .5 : 0); let f = d > keep + .3 ? 1 : d < keep - .6 ? -.7 : 0; if (Math.random() < dt * .3) this.orbit *= -1; const side = turnTo ? .1 : .45, sp = this.kit.speed * pace, fx = Math.sin(to), fz = Math.cos(to); let gx = (fx * f + fz * side * this.orbit) * sp, gz = (fz * f - fx * side * this.orbit) * sp; if (d > 6) { gx = fx * sp * 1.35; gz = fz * sp * 1.35; }
      for (const o of G.foes) if (o !== this && !o.dead && !o.model) { const q = dist(this, o); if (q < 1.7 && q > .01) { gx += (this.x - o.x) / q * 2; gz += (this.z - o.z) / q * 2; } } this.vx += (gx - this.vx) * Math.min(1, dt * 6); this.vz += (gz - this.vz) * Math.min(1, dt * 6); this.settle(dt, POSES.guard, 9);
      if (turnTo && d < want + .35 && !p.dead) this.attack(big ? ['bigSweep', 'bigChop'][Math.random() < .4 ? 1 : 0] : ['foeSlash', 'foeBack', 'foeChop'][Math.floor(rnd(0, 2.7))]);
    }
    this.finish(dt); return true;
  }
  hurt(damage, by, m) {
    const front = Math.abs(angle(heading(this, by) - this.face)) < 1.3, x = this.x, z = this.z; if (front && !m.heavy && (this.st === 'block' || this.st === 'move' && Math.random() < this.kit.guard)) { this.go('block'); SFX.clang(); sparks(x + (by.x - x) * .3, 1.3, z + (by.z - z) * .3, 14); return; }
    if (this.st === 'stun') damage *= 1.6; this.hp -= damage; this.poise += damage; SFX.thud(); SFX.clang(.45); sparks(x + (by.x - x) * .25, rnd(1, 1.5), z + (by.z - z) * .25, 12); const a = heading(by, this), push = m.heavy ? 5 : 2.5; if (this.hp <= 0) { this.dead = true; this.go('dead'); this.vx = Math.sin(a) * 4; this.vz = Math.cos(a) * 4; this.face = a + Math.PI; return; }
    const limit = this.kind === 'black' ? 62 : m.heavy ? 0 : this.st === 'attack' && this.t > this.move.hit - .2 ? 40 : 10; if (this.poise > limit && this.st !== 'stun') { this.poise = 0; this.vx = Math.sin(a) * push; this.vz = Math.cos(a) * push; this.go('hurt'); }
  }
}

/* ---------- 7. WITCHES ---------- */
function shoot(kind, x, y, z, aim, speed, by, extra) { const g = kind === 'orb', m = new THREE.Mesh(orbGeo, orbMat[g ? 'green' : 'fire']); m.position.set(x, y, z); place.scene.add(m); G.shots.push({ kind, m, x, y, z, vx: Math.sin(aim) * speed, vz: Math.cos(aim) * speed, vy: 0, speed, t: 0, by, damage: 16, ...extra }); }
function rune(x, z, r = 1.7, fire = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: fire ? 0xff6a20 : 0x55ff66 })); m.rotation.x = -Math.PI / 2; m.position.set(x, hill(x, z) + .06, z); m.renderOrder = 1; place.scene.add(m); G.runes.push({ m, x, z, r, fire, t: 0 }); }
class Witch extends Human {
  constructor(kind, x, z) { super(kind, x, z, heading({ x, z }, player)); this.cool = rnd(.8, 2.2); this.jump = 1.5; this.queen = kind === 'queen'; this.orbit = Math.random() < .5 ? -1 : 1; this.puff(); }
  puff() { SFX.vanish(); for (let i = 0; i < 16; i++) smoke.add({ x: this.x + spread(.4), y: rnd(.1, 1.8), z: this.z + spread(.4), vx: spread(1.5), vy: rnd(0, 1.2), vz: spread(1.5), life: rnd(.6, 1.4), a: .5, b: 1.5, c: [.05, .09, .06], alpha: .6, drag: 2 }); for (let i = 0; i < 12; i++) glow.add({ x: this.x, y: rnd(.2, 1.6), z: this.z, vx: spread(2), vy: rnd(0, 2), vz: spread(2), life: rnd(.4, .9), a: .08, b: .01, c: GREEN, spark: 1 }); }
  vanish() { this.puff(); let a = 0, x = 0, z = 0; for (let i = 0; i < 12; i++) { a = rnd(0, TAU); x = Math.sin(a) * rnd(5, 9); z = Math.cos(a) * rnd(4, 7.5) - 3; if (Math.hypot(x - player.x, z - player.z) > 6) break; } this.x = x; this.z = z; this.jump = this.queen ? 3.2 : 4.6; this.go('move'); this.cool = Math.max(this.cool, .5); this.puff(); }
  update(dt) {
    if (this.dead) { this.die(dt); this.finish(dt); return this.t < 5; }
    const p = player, d = dist(this, p), to = heading(this, p), pace = D().pace, tip = this.rig.tip; this.cool -= dt * pace; this.jump -= dt; if (Math.random() < .5) glow.add({ x: tip.x, y: tip.y, z: tip.z, vy: .4, vx: spread(.3), vz: spread(.3), life: .5, a: .22, b: .04, c: GREEN, alpha: .5 });
    if (this.st === 'hurt' || this.st === 'stun') { this.t += dt; this.vx *= .88; this.vz *= .88; this.settle(dt, POSES[this.st], 14); if (this.t > (this.st === 'hurt' ? .45 : 1.6)) { if (this.jump < 1.5) this.vanish(); else this.go('move'); } }
    else if (this.st === 'attack') {
      const was = this.t, at = this.queen ? .75 : 1; this.t += dt * pace; this.vx *= .9; this.vz *= .9; this.face = turn(this.face, to, dt * 5); this.settle(dt, this.t < at ? POSES.cast1 : POSES.cast2, this.t < at ? 6 : 20); const l = place.spell[0]; if (this.t < at) { l.color.setHex(0x62ff70); l.position.copy(tip); l.intensity = 15 * this.t / at; glow.add({ x: tip.x + spread(.6), y: tip.y + spread(.6), z: tip.z + spread(.6), life: .3, a: .06, b: .16, c: GREEN, alpha: .9 }); }
      if (was < at && this.t >= at) { SFX.spell(); if (this.spell === 'rune') { rune(p.x + p.vx * .35, p.z + p.vz * .35); if (this.queen) for (let i = 0; i < 3; i++) { const a = rnd(0, TAU); rune(p.x + Math.sin(a) * 3, p.z + Math.cos(a) * 3); } } else for (const o of this.queen ? [-.45, 0, .45] : [0]) shoot('orb', tip.x, Math.min(1.7, tip.y), tip.z, to + o, this.queen ? 6.2 : 5.4, this); }
      if (this.t > at + .55) { this.cool = rnd(...this.kit.wait); this.go('move'); }
    } else {
      this.face = turn(this.face, to, dt * 4); if (d < 3 && this.jump <= 0) { this.vanish(); if (Math.random() < .5) SFX.cackle(); } if (Math.random() < dt * .35) this.orbit *= -1; const f = d > 7.5 ? 1 : d < 5 ? -1 : 0, sp = this.kit.speed, fx = Math.sin(to), fz = Math.cos(to); this.vx += ((fx * f + fz * .6 * this.orbit) * sp - this.vx) * dt * 2.5; this.vz += ((fz * f - fx * .6 * this.orbit) * sp - this.vz) * dt * 2.5; this.settle(dt, POSES.float, 6);
      if (this.cool <= 0 && !p.dead && attackers() < D().attackers + 1) { this.go('attack', { spell: Math.random() < (this.queen ? .45 : .3) ? 'rune' : 'orb', move: { hit: 99 } }); SFX.cast(); }
      if (this.queen && this.hp < this.max * .5 && !this.called) { this.called = 1; SFX.cackle(); banner('Rise, sisters', 'The Witch Queen calls for help', 2); for (const s of [-1, 1]) G.foes.push(new Witch('witch', s * 8, -5)); }
    }
    this.finish(dt); return true;
  }
  hurt(damage, by, m) { this.hp -= damage; SFX.thud(); sparks(this.x, 1.3, this.z, 9, GREEN); const a = heading(by, this); if (this.hp <= 0) { this.dead = true; this.go('dead'); this.puff(); this.vx = Math.sin(a) * 3; this.vz = Math.cos(a) * 3; if (this.queen) for (const f of G.foes) if (f.kind === 'witch' && !f.dead) { f.hp = 0; f.dead = true; f.go('dead'); f.puff(); } return; } this.took = (this.took || 0) + damage; if (!this.queen || this.took > 55) { this.took = 0; this.vx = Math.sin(a) * 3.5; this.vz = Math.cos(a) * 3.5; this.go('hurt'); } }
}

/* ---------- 8. DRAGONS ---------- */
class Dragon {
  constructor(kind, x, z) {
    const kit = this.kit = ENEMIES[kind], s = this.s = kit.size; this.kind = kind; this.model = new DragonModel(s, kit.color); this.model.onStep = p => { if (dist(p, player) < 16) SFX.stomp(); dust(p.x, p.z, 3, s); G.shake = Math.max(G.shake, .07 * s); }; Object.assign(this, { x, z, face: heading({ x, z }, player), y: 11, st: 'land', t: 0, dead: false, flying: true, cool: 1.4, r: 1 }); this.hp = this.max = kit.health * D().health; place.scene.add(this.model.holder); SFX.roar(1.25 - s * .3);
  }
  go(st, o) { this.st = st; this.t = 0; Object.assign(this, o); }
  dir(f = 0, r = 0) { const s = Math.sin(this.face), c = Math.cos(this.face); return { x: this.x + (s * f + c * r) * this.s, z: this.z + (c * f - s * r) * this.s }; }
  spots() { const m = this.model.mouth, low = m.y < 2.4; return [...(low ? [{ x: m.x, z: m.z, r: .55 * this.s, weak: 1.35, head: 1 }] : []), { ...this.dir(1), r: 1 * this.s }, { ...this.dir(-.9), r: .95 * this.s }]; }
  local(x, y, z) { const dx = (x - this.x) / this.s, dz = (z - this.z) / this.s, s = Math.sin(this.face), c = Math.cos(this.face); return V(dx * c - dz * s, (y - this.y) / this.s, dx * s + dz * c); }
  update(dt) {
    const M = this.model, p = player, s = this.s, d = dist(this, p), off = angle(heading(this, p) - this.face), pace = D().pace; this.t += dt; const t = this.t; let head = V(Math.sin(G.t * .8) * .25, 2.75 + Math.sin(G.t * 1.6) * .08, 3), gape = 0, open = .06, tail = 0, body = 1.75, pitch = 0, rate = 5, air = 0; const eye = this.local(p.x, 1.1, p.z); M.lookAt.lerp(eye, Math.min(1, dt * 5));
    if (this.dead) { head = V(.7, .32, 3.3); body = Math.max(.72, 1.75 - t * 1.1); gape = .5; rate = 2.2; open = .3; M.lookAt.set(2, .1, 8); if (t > 1.1 && !this.down) { this.down = 1; G.shake = .5; SFX.stomp(); dust(this.x, this.z, 26, 2); } if (t > 2.4) { this.y -= dt * .35; for (let i = 0; i < 2; i++) { const q = this.dir(rnd(-3, 3), spread(1)); glow.add({ x: q.x, y: .3, z: q.z, vy: rnd(.6, 2), vx: spread(.4), vz: spread(.4), life: rnd(1, 2), a: .09, b: .01, c: FIRE, spark: 1 }); } } }
    else if (this.st === 'walk') {
      this.cool -= dt * pace; this.face += clamp(off, -1, 1) * dt * 1.25 * pace; const v = d > 4.4 * s + 1 ? 2 * pace : d < 2.6 * s ? -1 : 0; this.x += Math.sin(this.face) * v * dt; this.z += Math.cos(this.face) * v * dt;
      if (this.cool <= 0 && !p.dead) { const behind = Math.abs(off) > 1.9; if (behind && d < 6 * s) this.go('sweep', { hit: 0, sideways: off > 0 ? 1 : -1 }); else if (this.hp < this.max * .7 && !this.flew && Math.random() < .5) { this.go('rise'); this.flew = 1; SFX.roar(1.2 - s * .2); } else if (Math.abs(off) < .7 && d < 5.3 * s && Math.random() < .62) this.go('bite', { hit: 0 }); else if (Math.abs(off) < .6) { this.go('breath', { tick: 0 }); this.flew = 0; } }
    } else if (this.st === 'bite') {
      if (t < .6) { head = V(0, 3.5, 1.9); gape = t; this.face += clamp(off, -1, 1) * dt * 1.6; this.target = eye; } else if (t < .98) { const q = this.target, l = Math.hypot(q.x, q.z), k = clamp(l, 2.4, 4.9) / l; head = V(q.x * k, .95 / s, q.z * k - .7); gape = t < .78 ? 1 : 0; rate = 17; pitch = -.12; if (t > .72 && !this.hit) { this.hit = 1; const m = M.mouth; if (Math.hypot(m.x - p.x, m.z - p.z) < 1.35 * s + .5) { const r = p.hurt(24, this.dir(2), 'blade', 1); if (r === 'parry') { this.go('stun'); } } SFX.clang(.2); SFX.stomp(); } } else { head = V(0, 1.3, 3.3); rate = 3; } if (t > 1.75) this.rest();
    } else if (this.st === 'sweep') {
      const w = this.sideways; tail = t < .65 ? -w * 1.7 * smooth(0, .6, t) : lerp(-1.7, 2.1, smooth(.65, 1, t)) * w; rate = 6; if (t < 1.1) this.face += w * dt * (t > .6 ? 1.6 : 0); if (t > .82 && !this.hit) { this.hit = 1; SFX.swing(1); dust(this.dir(-3.4).x, this.dir(-3.4).z, 10, 1.3); if (d < 6.2 * s && Math.abs(off) > 1.2) p.hurt(20, this, 'blade', 1); } if (t > 1.5) this.rest();
    } else if (this.st === 'breath') {
      if (t < .95) { head = V(0, 3.1, 2.1); gape = .3; if (t < .05) SFX.roar(1.1); const m = M.mouth; glow.add({ x: m.x + spread(.9), y: m.y + spread(.7), z: m.z + spread(.9), life: .3, a: .05, b: .22, c: FIRE, alpha: .9 }); } else if (t < 3) { head = V(clamp(eye.x * .25, -1, 1), 1.9, 3); gape = 1; this.face += clamp(off, -1, 1) * dt * .75 * pace; this.flame(dt, 8.5 * s + 1.5); } if (t > 3.5) this.rest();
    } else if (this.st === 'rise' || this.st === 'fly' || this.st === 'land') {
      open = 1; air = clamp(this.y / 2, 0, 1); body = 1.75; head = V(0, 2.3, 3.4); const beat = this.st === 'land' ? 7 : 5.5; M.flap = Math.sin(G.t * beat) * .55 + .1; if (Math.sin(G.t * beat) > 0 !== this.beat) { this.beat = Math.sin(G.t * beat) > 0; if (this.beat) SFX.flap(); } if (this.y < 5 && Math.random() < .5) dust(this.x + spread(3), this.z + spread(3), 1, 1.6);
      if (this.st === 'rise') { this.y = 6.5 * smooth(0, 1.5, t); this.flying = this.y > 1.5; if (t > 1.5) this.go('fly', { ang: Math.atan2(this.x, this.z), shots: 0 }); }
      else if (this.st === 'fly') { this.ang += dt * .62; const tx = Math.sin(this.ang) * 8, tz = Math.cos(this.ang) * 3.5 - 8; this.x += (tx - this.x) * dt * 1.4; this.z += (tz - this.z) * dt * 1.4; this.face = turn(this.face, heading(this, p), dt * 2.2); this.y = 6.2 + Math.sin(G.t * 2) * .4; if (t > .9 + this.shots * 1.25 && this.shots < 4) { this.shots++; gape = 1; const m = M.mouth, l = Math.max(1, Math.hypot(p.x - m.x, p.z - m.z)), sp = 11, tm = l / sp; SFX.fire(); SFX.roar(1.5); shoot('ball', m.x, m.y, m.z, Math.atan2(p.x + p.vx * tm * .6 - m.x, p.z + p.vz * tm * .6 - m.z), sp, this, { vy: -(m.y - .3) / tm, damage: 24 }); } gape = Math.max(gape, (t - .9) % 1.25 > 1 ? .8 : .15); if (t > 6.3) this.go('land', { fromY: this.y }); }
      else { this.fromY ??= this.y; this.x *= 1 - dt * .5; this.y = this.fromY * (1 - smooth(0, 1.6, t)); this.face = turn(this.face, heading(this, p), dt * 2); if (this.y < .06) { this.y = 0; this.flying = false; this.fromY = null; G.shake = .45; SFX.stomp(); SFX.boom(); dust(this.x, this.z, 22, 1.8); if (d < 3.2 * s + .6) p.hurt(14, this, 'blade', 1); SFX.roar(1.2 - s * .25); this.go('roar'); } }
    } else if (this.st === 'roar') { open = .95; M.flap = .25 + Math.sin(t * 9) * .05; head = V(0, 3.5, 2.6); gape = 1; pitch = .16; M.lookAt.set(0, 5, 9); if (t > 1.3) this.rest(); }
    else if (this.st === 'stun') { head = V(Math.sin(t * 5) * .3, 1, 3.1); gape = .4; rate = 7; if (t > 2.2) this.rest(); }
    if (!this.dead && !this.flying) { const q = Math.hypot(this.x, this.z), lim = 9.5; if (q > lim) { this.x *= lim / q; this.z *= lim / q; } }
    const k = Math.min(1, dt * rate); M.headAt.lerp(head, k); M.gape += (gape - M.gape) * Math.min(1, dt * 12); M.open += (open - M.open) * Math.min(1, dt * 3.5); M.tail += (tail - M.tail) * Math.min(1, dt * 14); M.bodyY += (body - M.bodyY) * Math.min(1, dt * 4); M.pitch += (pitch - M.pitch) * Math.min(1, dt * 5); M.hide.emissive.setScalar(this.lit > 0 ? .12 : 0); this.lit -= dt; M.holder.position.set(this.x, this.y, this.z); M.holder.rotation.y = this.face; M.update(dt, G.t, air); return !(this.dead && t > 8);
  }
  rest() { this.go('walk'); this.cool = rnd(...this.kit.wait); }
  flame(dt, range) {
    const m = this.model.mouth, a = this.model.aim.clone().transformDirection(this.model.root.matrixWorld), l = place.spell[0]; a.y = clamp(a.y, -.4, .1); a.normalize(); l.color.setHex(0xff7a30); l.position.copy(m).addScaledVector(a, 4.5); l.position.y += 1; l.intensity = 95; G.shake = Math.max(G.shake, .08);
    for (let i = 0; i < 5; i++) { const v = range * rnd(1, 1.5), w = 1.6; glow.add({ x: m.x + a.x * i * .1, y: m.y + a.y * i * .1, z: m.z + a.z * i * .1, vx: a.x * v + spread(w), vy: a.y * v + spread(w * .6), vz: a.z * v + spread(w), life: rnd(.5, .9), a: .22 * this.s, b: 1.9 * this.s, c: [1, .4, .08], d: [.6, .06, .01], alpha: .34, up: 1.4, drag: .9 }); } if (Math.random() < .5) smoke.add({ x: m.x + a.x * range * .7, y: m.y + a.y * range * .7 + .5, z: m.z + a.z * range * .7, vx: a.x * 3, vy: 1.6, vz: a.z * 3, life: 1.6, a: .7, b: 2.8, c: DARK, alpha: .35 });
    this.tick -= dt; if (this.tick <= 0) { this.tick = .22; SFX.fire(); const q = Math.hypot(player.x - m.x, player.z - m.z); if (q < range && (q < 1 || Math.abs(angle(Math.atan2(player.x - m.x, player.z - m.z) - Math.atan2(a.x, a.z))) < .34)) player.hurt(7, m, 'fire'); }
  }
  hurt(damage, by, m, spot) { if (this.st === 'stun') damage *= 1.5; this.hp -= damage; this.lit = .08; SFX.thud(); const x = lerp(spot.x, by.x, .4), z = lerp(spot.z, by.z, .4); sparks(x, 1.3, z, 12, FIRE); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.flying = false; this.go('dead'); SFX.roar(.8); } else if (this.hp < this.max * .35 && !this.angry) { this.angry = 1; this.go('roar'); SFX.roar(1); } else if (this.hp < this.max * .35 && Math.random() < .04) this.flew = 0; }
  remove() { place.scene.remove(this.model.holder); }
}

/* ---------- 9. THE FINAL BOSS ---------- */
// Phase 1: sword and leaping slams. Phase 2: the blade sends out waves of fire, and two guards rise.
// Phase 3: faster, with fire falling from the sky.
function shockwave(x, z, damage = 18) { G.rings.push({ x, z, t: 0, damage, hit: 0 }); SFX.boom(); SFX.stomp(); G.shake = Math.max(G.shake, .5); dust(x, z, 18, 1.6); sparks(x, .3, z, 24, FIRE); const a = place.spell[1]; a.color.setHex(0xff7a30); a.position.set(x, 1.4, z); a.intensity = 60; }
class King extends Human {
  constructor(x, z) { super('king', x, z, 0); this.st = 'intro'; this.phase = 1; this.cool = .5; this.poise = 0; this.lift = 0; this.rig.p = POSES.kneel.slice(); G.cut = 4.2; }
  fireWave(n, wide) { SFX.fire(); for (let i = 0; i < n; i++) { const a = this.face + (n > 1 ? (i / (n - 1) - .5) * wide : 0); shoot('wave', this.x + Math.sin(a) * 1.6, .35, this.z + Math.cos(a) * 1.6, a, 8.5, this, { damage: 16 }); } }
  update(dt) {
    const p = player, tip = this.rig.tip, grip = this.rig.grip;
    if (this.dead) { this.die(dt); if (this.t < 2.2) { this.fall = 0; this.settle(dt, this.t < 1.3 ? POSES.kneel : POSES.die, 5); if (Math.random() < .7) blaze(this.x + spread(.8), rnd(.4, 2.2), this.z + spread(.8), 1.5); } if (this.t > 2.2 && !this.burst) { this.burst = 1; explode(this.x, 1.4, this.z, 2.4); for (let i = 0; i < 120; i++) glow.add({ x: this.x + spread(.8), y: rnd(.2, 2.6), z: this.z + spread(.8), vx: spread(2.5), vy: rnd(1, 6), vz: spread(2.5), life: rnd(1.5, 4), a: rnd(.04, .12), b: .01, c: FIRE, spark: 1, drag: .7 }); this.rig.holder.visible = false; } this.finish(dt); return this.t < 7; }
    const d = dist(this, p), to = heading(this, p), pace = D().pace * (this.phase === 3 ? 1.22 : 1); this.t += this.st === 'attack' ? 0 : dt; this.cool -= dt * pace; this.poise = Math.max(0, this.poise - dt * 14);
    for (let i = 0; i < this.phase; i++) if (Math.random() < .75) { const u = rnd(.1, 1); blaze(lerp(grip.x, tip.x, u), lerp(grip.y, tip.y, u), lerp(grip.z, tip.z, u), this.phase > 1 ? .8 : .45); }
    const t = this.t, still = () => { this.vx *= .86; this.vz *= .86; };
    if (this.st === 'intro') { this.settle(dt, t < 1.5 ? POSES.kneel : t < 2.3 ? POSES.guard : POSES.rage, 4); if (t > 2.3 && !this.cried) { this.cried = 1; SFX.roar(.72); G.shake = .4; sparks(tip.x, tip.y, tip.z, 30, FIRE); } if (t > 4.2) this.go('move'); }
    else if (this.st === 'shift') { still(); this.settle(dt, t < .7 ? POSES.kneel : POSES.rage, 6); if (t > .7 && !this.cried) { this.cried = 1; SFX.roar(.66); shockwave(this.x, this.z, 12); player.flasks++; if (this.phase === 2) { banner('The blade burns', 'His guards answer the call', 2.4); for (const s of [-1, 1]) { G.foes.push(new Knight('knight', s * 8, -7)); dust(s * 8, -7, 14, 1.4); } } else banner('The sky falls', 'Finish him', 2.4); } if (t > 2.3) { this.go('move'); this.cool = .3; } }
    else if (this.st === 'attack') {
      const m = this.move; if (this.t < m.hit - .12) this.face = turn(this.face, to, dt * 2.4 * pace); if (this.t < m.hit - .3 && this.t + dt * pace >= m.hit - .3) glow.add({ x: tip.x, y: tip.y, z: tip.z, life: .3, a: .8, b: 1.4, c: [1, .4, .1], spark: 1 });
      if (this.swing(dt, pace)) { if (d < m.reach + p.r && Math.abs(angle(heading(this, p) - this.face)) < m.arc && p.hurt(m.damage, this, 'blade', 1) === 'parry') { this.go('stun'); return this.after(dt); } if (m.quake) { shockwave(this.x + Math.sin(this.face) * 2.6, this.z + Math.cos(this.face) * 2.6, 14); if (this.phase > 1) this.fireWave(this.phase === 3 ? 5 : 3, 1.1); } else if (this.phase === 3) this.fireWave(1, 0); }
      if (this.t >= m.time) { if (m.chain && d < 6 && Math.random() < .45 + this.phase * .12) this.attack(m.chain); else this.rest(); }
    } else if (this.st === 'leap') {
      if (t < .55) { still(); this.face = turn(this.face, to, dt * 6); this.settle(dt, POSES.kneel, 10); this.x0 = this.x; this.z0 = this.z; const k = Math.max(0, d - 1.7) / Math.max(d, .1); this.x1 = lerp(this.x, p.x, k); this.z1 = lerp(this.z, p.z, k); } else if (t < 1.35) { const u = (t - .55) / .8; this.vx = this.vz = 0; this.x = lerp(this.x0, this.x1, u); this.z = lerp(this.z0, this.z1, u); this.lift = Math.sin(u * Math.PI) * 2.7; this.settle(dt, u < .72 ? POSES.leap : POSES.c3, 18); } else { if (!this.hit) { this.hit = 1; this.lift = 0; shockwave(this.x + Math.sin(this.face) * 1.2, this.z + Math.cos(this.face) * 1.2); if (d < 2.9) p.hurt(26, this, 'blade', 1); if (this.phase === 3) this.fireWave(7, TAU * 6 / 7); } this.settle(dt, POSES.c3, 14); if (t > 2.3) this.rest(); }
    } else if (this.st === 'rain') { still(); this.face = turn(this.face, to, dt * 3); this.settle(dt, POSES.rage, 8); if (t > .5 && this.drops < 8 && t > .5 + this.drops * .24) { this.drops++; const a = rnd(0, TAU), r = this.drops % 3 ? rnd(1.5, 5.5) : 0; rune(clamp(p.x + p.vx * .4 + Math.sin(a) * r, -11, 11), clamp(p.z + p.vz * .4 + Math.cos(a) * r, -11, 11), 1.6, 1); } if (t > 2.8) this.rest(); }
    else if (this.st === 'hurt' || this.st === 'stun') { still(); this.settle(dt, POSES[this.st], 12); if (t > (this.st === 'hurt' ? .6 : 1.8)) { this.go('move'); this.cool = .3; } }
    else {
      this.face = turn(this.face, to, dt * 3.5); const near = d < 3.7, sp = 2.3 * pace, f = d > 3.2 ? 1 : d < 1.8 ? -.6 : 0, k = Math.min(1, dt * 5); this.vx += (Math.sin(to) * sp * f - this.vx) * k; this.vz += (Math.cos(to) * sp * f - this.vz) * k; this.settle(dt, POSES.guard, 8);
      if (this.cool <= 0 && !p.dead) { const r = Math.random(); if (this.phase === 3 && r < .24 && this.last !== 'rain') this.go('rain', { drops: 0 }); else if (d > 4.6 && d < 12 && r < .75 || near && r > .9) this.go('leap', { hit: 0 }); else if (near) this.attack(r < .62 ? 'kingSweep' : 'kingChop'); else if (this.phase > 1 && r > .88) this.attack('kingChop'); this.last = this.st; }
    }
    return this.after(dt);
  }
  after(dt) { this.finish(dt); return true; }
  rest() { this.go('move'); this.cool = rnd(...this.kit.wait); }
  hurt(damage, by, m) {
    const mx = this.x + (by.x - this.x) * .3, mz = this.z + (by.z - this.z) * .3; if (this.st === 'intro' || this.st === 'shift') { SFX.clang(.6); sparks(mx, 1.6, mz, 8); return; } if (this.st === 'stun') damage *= 1.6; this.hp -= damage; this.poise += damage; SFX.thud(); SFX.clang(.5); sparks(mx, rnd(1.1, 1.8), mz, 14, FIRE);
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.lift = 0; this.vx = this.vz = 0; this.go('dead'); SFX.roar(.55); G.slow = 1.1; G.shake = .5; clearHazards(); for (const f of G.foes) if (f !== this && !f.dead) { f.hp = 0; f.dead = true; f.go('dead'); } return; }
    const phase = this.hp < this.max * .34 ? 3 : this.hp < this.max * .67 ? 2 : 1; if (phase > this.phase) { this.phase = phase; this.lift = 0; this.cried = 0; this.poise = 0; this.go('shift'); return; }
    if (this.poise > 100 && this.st !== 'stun' && this.st !== 'leap') { this.poise = 0; this.go('hurt'); }
  }
}

/* ---------- 10. RULES ---------- */
const make = (kind, x, z) => kind === 'king' ? new King(0, -9) : kind === 'dragon' || kind === 'drake' ? new Dragon(kind, x, z) : kind === 'witch' || kind === 'queen' ? new Witch(kind, x, z) : new Knight(kind, x, z);
function clearHazards() { for (const s of [...G.shots, ...G.runes]) place.scene.remove(s.m); G.shots = []; G.runes = []; G.rings = []; }
function clearField() { for (const f of [...G.foes, ...(player ? [player] : [])]) f.remove(); clearHazards(); G.foes = []; player = null; if (G.sky) { place.scene.remove(G.sky.holder); G.sky = null; } }
function startChapter(n) { if (place) clearField(); G.chapter = n; const c = CHAPTERS[n]; openPlace(c.place); player = new Player(); Object.assign(G, { wave: -1, gap: 2.4, cut: 0, slow: 0, over: 0, t: 0, flash: 0, shake: 0, won: 0, started: performance.now() }); cam.set = 0; banner(c.name, 'Chapter ' + (n + 1)); SFX.horn(); }
function nextWave() { const c = CHAPTERS[G.chapter]; G.wave++; if (G.wave >= c.waves.length) { G.won = G.chapter === CHAPTERS.length - 1 ? 1 : 2.5; return; } const w = c.waves[G.wave]; w.forEach((k, i) => { const u = w.length > 1 ? i / (w.length - 1) - .5 : 0; G.foes.push(make(k, u * 9, -9 + Math.abs(u) * 3)); }); const b = w.find(k => ENEMIES[k].boss); if (b) banner(ENEMIES[b].name, b === 'king' ? 'Lord of Ashgrove, dead these hundred years' : 'Prepare yourself', b === 'king' ? 4 : 2.6); else if (G.wave) SFX.horn(); }
function update(dt) {
  G.t += dt; for (const k in pressed) pressed[k] -= dt; if (G.bannerT > 0 && (G.bannerT -= dt) <= 0) $('banner').classList.remove('on'); for (const l of place.spell) l.intensity *= Math.exp(-dt * 7);
  if (G.mode === 'play') {
    G.cut -= dt; player.update(dt); G.foes = G.foes.filter(f => { if (f.update(dt)) return true; f.remove(); return false; });
    G.shots = G.shots.filter(s => { if (moveShot(s, dt)) return true; place.scene.remove(s.m); return false; });
    G.runes = G.runes.filter(r => { r.t += dt; r.m.rotation.z += dt * .8; r.m.material.opacity = Math.min(1, r.t * 2) * (.55 + .45 * Math.sin(r.t * r.t * 22)); if (r.fire && r.t > .35) { const y = Math.max(.3, (1.25 - r.t) * 17); blaze(r.x + y * .25, y, r.z - y * .2, 2.4); } if (r.t < 1.25) return true; explode(r.x, .3, r.z, .8, !r.fire); for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), q = rnd(0, r.r); glow.add({ x: r.x + Math.sin(a) * q, y: .1, z: r.z + Math.cos(a) * q, vy: rnd(4, 9), life: rnd(.3, .6), a: .5, b: .1, c: r.fire ? FIRE : GREEN, alpha: .6 }); } if (dist(r, player) < r.r) player.hurt(18, r, 'spell', 1); place.scene.remove(r.m); return false; });
    G.rings = G.rings.filter(r => {              // a ring of fire racing outwards: roll through it or block it
      r.t += dt; const R = r.t * 8.5; for (let i = 0; i < 16; i++) { const a = rnd(0, TAU); blaze(r.x + Math.sin(a) * R, .12, r.z + Math.cos(a) * R, .8); } const d = dist(r, player); if (!r.hit && Math.abs(d - R) < .45) { r.hit = 1; player.hurt(r.damage, r, 'spell', 1); } return r.t < 1.1;
    });
    if (!G.foes.some(f => !f.dead || f.kind === 'king') && !player.dead && !G.won) { if ((G.gap -= dt) <= 0) { if (G.wave >= 0 && G.wave < CHAPTERS[G.chapter].waves.length - 1) { player.hp = Math.min(player.max, player.hp + 25); if (G.wave) player.flasks++; } G.gap = 2.2; nextWave(); } }
    if (G.over > 0 && (G.over -= dt) <= 0) return lost(); if (G.won > 0 && (G.won -= dt) <= 0) return won();
  }
  ambience(dt); glow.update(dt); smoke.update(dt);
}
function moveShot(s, dt) {
  s.t += dt; const orb = s.kind === 'orb', goal = s.back ? s.by : player; if (orb && s.t < 3.2) { const a = turn(Math.atan2(s.vx, s.vz), heading(s, goal), dt * (s.back ? 6 : 1.15)); s.vx = Math.sin(a) * s.speed; s.vz = Math.cos(a) * s.speed; s.y += (1.15 - s.y) * dt * 3; } s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.m.position.set(s.x, s.y, s.z);
  glow.add({ x: s.x + spread(.08), y: s.y + spread(.08), z: s.z + spread(.08), life: rnd(.25, .5), a: orb ? .5 : .85, b: .08, c: orb ? GREEN : FIRE, d: orb ? [.02, .4, .2] : EMBER, alpha: .6 }); const l = place.spell[0]; l.color.setHex(orb ? 0x62ff70 : 0xff7a30); l.position.set(s.x, s.y, s.z); l.intensity = orb ? 13 : 30;
  if (s.kind === 'wave') { s.m.visible = false; for (let i = 0; i < 3; i++) blaze(s.x + spread(.4), .1, s.z + spread(.4), 1.25); if (dist(s, player) < .85 && !s.hit) { s.hit = 1; if (player.hurt(s.damage, { x: s.x - s.vx, z: s.z - s.vz }, 'spell') !== 'miss') return false; } return s.t < 1.7; }
  if (!orb) { if (s.y < .35) { explode(s.x, .4, s.z, 1.1); if (dist(s, player) < 2.1) player.hurt(s.damage, s, 'spell', 1); return false; } return s.t < 5; }
  if (s.back) { if (s.by.dead) return false; if (dist(s, s.by) < .8) { explode(s.x, s.y, s.z, .6, 1); s.by.hurt(48, player, MOVES.heavy); return false; } } else if (dist(s, player) < .75) { const r = player.hurt(s.damage, { x: s.x - s.vx, z: s.z - s.vz }, 'spell'); if (r === 'parry') { s.back = 1; s.speed = 13; s.t = 0; return true; } if (r !== 'miss') { explode(s.x, s.y, s.z, .5, 1); return false; } } if (s.t > 6 || Math.hypot(s.x, s.z) > 22) { return false; } return true;
}
function ambience(dt) {                          // braziers, mist, embers, falling leaves
  place.wind.value += dt; for (const f of place.fires) { blaze(f.x, f.y, f.z, 1.1, f.green); if (Math.random() < .3) blaze(f.x, f.y + .3, f.z, .9, f.green); if (Math.random() < .12) glow.add({ x: f.x, y: f.y + .5, z: f.z, vx: spread(.6), vy: rnd(1, 2.4), vz: spread(.6), life: rnd(.8, 1.8), a: .035, b: .01, c: f.green === 'blue' ? BLUE : f.green ? GREEN : FIRE, spark: 1, drag: .3 }); f.l.intensity = 26 * (.82 + Math.sin(G.t * 11 + f.x) * .09 + Math.sin(G.t * 23) * .06 + spread(.05)); }
  const n = place.name; if (Math.random() < dt * (n === 'forest' ? 5 : 1.6)) { smoke.add({ x: spread(17), y: rnd(.2, 1), z: rnd(-17, 7), vx: rnd(.2, .7), life: rnd(5, 9), a: 3, b: 6, c: n === 'forest' ? [.1, .15, .17] : n === 'pass' || n === 'throne' ? [.12, .07, .07] : [.42, .33, .27], alpha: n === 'forest' ? .3 : .12, drag: 0 }); }
  if ((n === 'pass' || n === 'throne') && Math.random() < dt * (n === 'pass' ? 34 : 12)) glow.add({ x: spread(18), y: rnd(0, 2), z: rnd(-20, 8), vx: rnd(-.2, 1.1), vy: rnd(.4, 1.6), vz: spread(.4), life: rnd(2, 5), a: rnd(.02, .055), b: .01, c: FIRE, d: EMBER, spark: 1, drag: 0 }); if (n === 'forest' && Math.random() < dt * 7) glow.add({ x: spread(15), y: rnd(.3, 2.5), z: rnd(-16, 6), vx: spread(.3), vy: spread(.2), vz: spread(.3), life: rnd(2, 5), a: .05, b: .05, c: [.6, 1.2, .4], spark: 1, drag: 0 }); if (n === 'castle' && Math.random() < dt * 10) glow.add({ x: spread(12), y: rnd(.3, 4), z: rnd(-12, 7), vx: rnd(.1, .4), vy: spread(.1), life: rnd(3, 6), a: .022, b: .022, c: [1, .75, .45], alpha: .6, spark: 1, drag: 0 });
}

/* ---------- 11. CAMERA AND MENUS ---------- */
const cam = { set: 0, at: V(), look: V(), zoom: 1 };
function moveCamera(dt) {
  if (G.mode === 'menu' || !player) { const t = G.t * .12, tall = innerWidth < innerHeight; camera.position.set(Math.sin(t) * .35 + (tall ? .1 : -.75), 1.42, tall ? 5.2 : 3.75); camera.lookAt(tall ? .1 : -.78, tall ? .55 : 1.32, 0); return; }
  const king = G.foes.find(f => f.kind === 'king' && (f.st === 'intro' || f.dead)); if (king) { const u = Math.min(1, king.t / 4.2); camera.position.lerp(V(king.x + (king.dead ? 2.6 : lerp(2.2, .5, u)), king.dead ? 1.8 : lerp(.7, 1.5, u), king.z + (king.dead ? 6 : lerp(4, 5.4, u))), king.t < .1 && !king.dead ? 1 : 1 - Math.exp(-dt * 5)); camera.lookAt(king.x, lerp(1.5, 2.1, king.dead ? 0 : u), king.z); cam.set = 0; return; }
  // frame the knight and every enemy near him, so nobody can attack from off the screen
  let x0 = player.x, x1 = x0, z0 = player.z, z1 = z0, high = 0, big = 0; const see = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
  for (const f of G.foes) if (!f.dead && (f.model || dist(f, player) < 11)) { if (f.model) { big = f.s; high = Math.max(high, f.y); const p = f.flying ? [f] : f.spots(); for (const q of p) see(q.x, q.z); } else { see(f.x, f.z); if (f.kind === 'king') { big = .75; high = Math.max(high, f.lift * 1.6); } } }
  const tall = innerWidth < innerHeight, back = 4.9 + (x1 - x0) * (tall ? .95 : .42) + (z1 - z0) * .16 + big * 1.300 + Math.min(high, 7) * .5 + (tall ? 1.500 : 0), k = cam.set ? 1 - Math.exp(-dt * 3.2) : 1; cam.at.lerp(V(lerp(player.x, (x0 + x1) / 2, .75), back, z1), k); cam.look.lerp(V(0, 1.150 + big * .5 + Math.min(high, 7) * .3, lerp(z1, z0, .5) - .8), k); cam.set = 1;
  const sh = calm.matches ? 0 : G.shake * .3, cz = Math.min(21, cam.at.z + cam.at.y); camera.position.set(cam.at.x + spread(sh), Math.max(1.500 + cam.at.y * .28, hill(cam.at.x, cz) + 1) + spread(sh), cz); camera.lookAt(cam.at.x, cam.look.y, Math.min(cam.look.z, cz - 3));
}
function hud() {
  if (!player) return; $('hp').style.width = player.hp / player.max * 100 + '%'; $('st').style.width = player.stam / PLAYER.stamina * 100 + '%'; if (G.shownFlasks !== player.flasks) { G.shownFlasks = player.flasks; $('flasks').innerHTML = '<i></i>'.repeat(player.flasks); $('flasks').setAttribute('aria-label', player.flasks + ' healing flasks'); } $('hurt').style.opacity = Math.max(G.flash, player.hp < 28 && !player.dead ? .45 + Math.sin(G.t * 4) * .15 : 0);
  const b = G.foes.find(f => f.kit.boss && !f.dead); $('boss').hidden = !b || G.cut > 0; $('banner').classList.toggle('low', G.cut > 0); if (b) { $('bossName').textContent = b.kit.name; $('bossHp').style.width = b.hp / b.max * 100 + '%'; }
  const T = $('tags'), list = G.foes.filter(f => !f.dead && !f.kit.boss && f.hp < f.max); while (T.children.length < list.length) T.insertAdjacentHTML('beforeend', '<b><i></i></b>'); [...T.children].forEach((e, i) => { const f = list[i]; e.hidden = !f; if (!f) return; const v = V(f.x, 2.25, f.z).project(camera); e.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px)`; e.firstChild.style.width = f.hp / f.max * 100 + '%'; });
}
let action = () => {}, picked = 0;
function menu(o) {
  dropKeys(); $('menu').hidden = false; $('hud').hidden = true; $('mTitle').textContent = o.title; $('mText').textContent = o.text; $('mGo').textContent = o.go; $('mAlt').hidden = !o.alt; $('chapters').hidden = !o.pick; $('mDiff').hidden = !o.pick; $('banner').classList.remove('on'); action = o.action; if (o.pick) drawChapters(); $('mGo').focus({ preventScroll: true });
}
function drawChapters() { const open = ALL_CHAPTERS_OPEN ? 99 : store.get('open', 0); $('chapters').innerHTML = CHAPTERS.map((c, i) => `<button data-i="${i}" aria-pressed="${i === picked}" ${i > open ? 'disabled' : ''}>${c.name}<span>${i > open ? 'Locked' : c.text}</span></button>`).join(''); for (const b of $('chapters').children) b.onclick = () => { picked = +b.dataset.i; drawChapters(); $('chapters').children[picked].focus(); }; }
function begin(n) { G.diff = document.querySelector('[name=d]:checked').value; store.set('diff', G.diff); $('menu').hidden = true; banner(CHAPTERS[n].name, places[CHAPTERS[n].place] ? '' : 'Loading', 9); setTimeout(() => { startChapter(n); resume(); }, places[CHAPTERS[n].place] ? 0 : 60); }
function resume() { G.mode = 'play'; $('menu').hidden = true; $('hud').hidden = false; for (const k in pressed) pressed[k] = 0; $('view').focus({ preventScroll: true }); }
function pause() { G.mode = 'pause'; menu({ title: 'Paused', text: 'Catch your breath.', go: 'Continue', alt: 1, action: resume }); }
function home() { if (place) clearField(); openPlace('castle'); player = null; G.mode = 'menu'; G.hero = new Rig(protos.player); G.hero.p = POSES.rest.slice(); G.hero.holder.rotation.y = -.35; place.scene.add(G.hero.holder); G.sky = new DragonModel(1.5, ENEMIES.dragon.color); G.sky.open = 1; G.sky.lookAt.set(0, 1, 9); place.scene.add(G.sky.holder); picked = ALL_CHAPTERS_OPEN ? 0 : Math.min(store.get('open', 0), CHAPTERS.length - 1); menu({ title: 'Knight of Ashgrove', text: 'Rival knights hold the castle, witches the wood and dragons the pass. Beyond them waits a dead king.', go: 'Draw your sword', pick: 1, action: () => leaveMenu(picked) }); }
function leaveMenu(n) { if (G.hero) { place.scene.remove(G.hero.holder); G.hero = null; } begin(n); }
function lost() { G.mode = 'over'; menu({ title: 'You have fallen', text: 'You reached wave ' + (G.wave + 1) + ' of ' + CHAPTERS[G.chapter].waves.length + ' in ' + CHAPTERS[G.chapter].name.toLowerCase() + '.', go: 'Stand and fight again', alt: 1, action: () => begin(G.chapter) }); }
function won() { const n = G.chapter, last = n === CHAPTERS.length - 1; G.mode = 'won'; SFX.win(); store.set('open', Math.max(store.get('open', 0), Math.min(n + 1, CHAPTERS.length - 1))); picked = Math.min(n + 1, CHAPTERS.length - 1); menu({ title: last ? 'Ashgrove is saved' : CHAPTERS[n].name + ' is won', text: last ? 'The Hollow King is dust, the curse is broken, and songs will be sung about you. Dare you try it on Legend?' : 'Next: ' + CHAPTERS[n + 1].name.toLowerCase() + '.', go: last ? 'Fight the king again' : 'March on', alt: 1, action: () => begin(last ? n : n + 1) }); }
function toggleSound(v = !soundOn) { soundOn = v; if (out) out.gain.value = v ? .8 : 0; store.set('sound', v); $('bSound').textContent = v ? 'Sound on' : 'Sound off'; $('bSound').setAttribute('aria-pressed', v); }
$('mGo').onclick = () => { startAudio(); action(); }; $('mAlt').onclick = home; $('bPause').onclick = pause; $('bSound').onclick = () => { toggleSound(); $('view').focus(); };

let ratio = 1, slow = 0, last = 0;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 58 : 48; camera.updateProjectionMatrix(); const k = h * ratio / (2 * Math.tan(camera.fov * Math.PI / 360)); glow.mat.uniforms.h.value = smoke.mat.uniforms.h.value = k; }
// if the computer is struggling, lower the picture sharpness, then the shadows
function keepSmooth(ms) { slow = slow * .97 + ms * .03; if (G.t < 4 || G.mode !== 'play') return; if (slow > 25 && ratio > .6) { ratio = Math.max(.6, ratio - .2); slow = 17; resize(); } else if (slow > 34 && renderer.shadowMap.autoUpdate) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; place.key.castShadow = false; slow = 17; } }
function frame(now) {
  requestAnimationFrame(frame); const ms = Math.min(100, now - last); last = now; if (G.manual) return; let dt = Math.min(.05, ms / 1000); keepSmooth(ms); if (G.mode === 'pause') { return draw(0); } if (G.stop > 0) { G.stop -= dt; dt *= .06; } else if (G.slow > 0) { G.slow -= dt; dt *= .3; } G.shake = Math.max(0, G.shake - dt * 1.3); G.flash = Math.max(0, G.flash - dt * 2.2); update(dt); draw(dt);
}
function draw(dt) {
  if (G.hero) G.hero.update(dt, G.t); if (G.sky) { const a = G.t * .16 + 2.6, h = G.sky.holder; h.position.set(Math.sin(a) * 26 + 6, 17 + Math.sin(G.t * .5) * 2, -46 + Math.cos(a) * 14); h.rotation.set(0, a + Math.PI / 2, 0); G.sky.flap = Math.sin(G.t * 3.4) * .5; G.sky.update(dt, G.t, 1); }
  moveCamera(dt); if (player) { const k = place.key; k.target.position.set(cam.at.x, 0, cam.look.z - 1); k.position.set(...place.K.sun).normalize().multiplyScalar(40).add(k.target.position); } hud(); drums(); renderer.render(place.scene, camera);
}
function boot(saved) {
  renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.physicallyCorrectLights = true; renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; ratio = Math.min(1.5, devicePixelRatio || 1); camera = new THREE.PerspectiveCamera(48, 1, .1, 260);
  makeMaterials(); const enemyShield = shieldTexture('#16283f', '#b9b2a0'); protos.player = knightModel({ metal: MAT.steel, trim: MAT.brass, cloth: MAT.red, helm: 'visor', shield: shieldTexture('#8e1822', '#e0b354') }); protos.knight = knightModel({ metal: MAT.iron, trim: MAT.iron, cloth: MAT.blue, helm: 'great', shield: enemyShield, cape: false }); protos.black = knightModel({ metal: MAT.black, trim: MAT.gold, cloth: MAT.dark, helm: 'horns', long: 1, bulk: 1.18 }); protos.king = knightModel({ metal: MAT.black, trim: MAT.gold, cloth: MAT.red, helm: 'crown', long: 'fire', bulk: 1.52 }); protos.witch = witchModel({ robe: MAT.robe }); protos.queen = witchModel({ robe: MAT.queen, crown: 1 });
  const s0 = new THREE.Scene(); glow = new Particles(s0, 1100, true); smoke = new Particles(s0, 260, false); orbGeo = ball(.13, 14, 10); orbMat = { green: new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(.62, 1, .6) }), fire: new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(1, .72, .32) }) };
  const k = document.createElement('canvas'); k.width = k.height = 256; const c = k.getContext('2d'); c.translate(128, 128); c.strokeStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 8; c.lineWidth = 3; for (const r of [120, 104, 56]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); } for (let i = 0; i < 7; i++) { c.save(); c.rotate(i / 7 * TAU); c.beginPath(); c.moveTo(0, -56); c.quadraticCurveTo(38, -74, 12, -104); c.stroke(); c.beginPath(); c.arc(0, -80, 7, 0, TAU); c.stroke(); c.restore(); } for (let i = 0; i < 18; i++) { c.save(); c.rotate(i / 18 * TAU); c.beginPath(); c.moveTo(-5, -117); c.lineTo(fixed(-6, 6), -107); c.lineTo(5, -116); c.stroke(); c.restore(); } runeTex = new THREE.CanvasTexture(k);
  addEventListener('resize', resize); const d = $('d-' + store.get('diff', 'knight')); if (d) d.checked = true; toggleSound(store.get('sound', true)); home(); resize(); $('mGo').disabled = false; $('mGo').focus({ preventScroll: true });
  if (saved && saved.chapter != null) { G.diff = saved.diff; leaveMenu(saved.chapter); setTimeout(pause, 400); } requestAnimationFrame(frame);
}
function start(saved) { setTimeout(() => { try { boot(saved); } catch (e) { console.error(e); $('mGo').textContent = 'Cannot start'; $('mText').textContent = 'This game needs 3D graphics (WebGL), and this browser has them turned off or does not support them. Try Chrome, Edge or Firefox on another computer.'; } }, 60); }
const hot = window.claude?.hot;                  // returns to the same chapter if the page updates
hot?.snapshot?.(() => G.mode === 'play' || G.mode === 'pause' ? { chapter: G.chapter, diff: G.diff } : {});
hot?.ready ? hot.ready(start) : start(hot?.data);
