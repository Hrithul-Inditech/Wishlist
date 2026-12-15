// Santa peeks in from the left or right edge of the screen every so often, waves, and says a Christmas wish.
// Tap him for a belly laugh and a carol, or tap his nose. He stays away while someone is typing or has a tag open.
import * as THREE from 'three';
import { play, say, hush, soundOn, setSound } from './sound.js';

const FIRST = 6000, EVERY = [28000, 55000]; // ms before the first visit, and between visits
const WISHES = [
  'Merry Christmas! I\'ve checked the list twice. You made it!',
  'Have you been good this year? Never mind, I saw everything.',
  'See you at the X-citing Carnival on the 26th! I\'ll be the one in red.',
  'My doctor said fewer cookies. So I found a new doctor!',
  'I tried the gym once. The chimney was not impressed.',
  'Wishing you a Christmas as round and jolly as my belly!',
  'Rudolph says hello. He also ate your carrots.',
  'Shhh! Keep your Secret Santa a secret. I\'m watching!',
  'Added your wishes yet? My elves are getting bored!',
  'May your tea be hot and your meetings be cancelled!',
  'Peace, love and an unreasonable amount of cake to you!',
  'Merry Christmas! Now, where did I park the sleigh?',
  'May your stocking be full and your inbox be empty!',
  'Happy holidays to you and your whole family!',
];
const CHEERS = ['Wonderful choice! It\'s on my list.', 'Ooh, lovely! I want one too.', 'Noted! The elves are on it. Probably.'];
const NOSE = ['Honk! Hey, that\'s my nose!', 'Careful, it\'s attached!', 'Wrong nose! Rudolph\'s is the shiny one.'];

const TALL = 1.43, LEAN = 0.65; // canvas height / width; how far he leans in (radians)
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const $ = id => document.getElementById(id);

// ---- sound button ----
const btn = $('sound');
if (btn) {
  const show = () => { const on = soundOn(); btn.setAttribute('aria-pressed', on); btn.title = btn.ariaLabel = on ? 'Turn sound off' : 'Turn sound on'; btn.classList.toggle('off', !on); };
  btn.hidden = false;
  btn.onclick = () => { setSound(!soundOn()); show(); if (soundOn()) setTimeout(() => play('bells'), 120); };
  show();
}

// ---- layer: canvas, speech bubble, and an oval tap target just over Santa (the rest lets clicks through) ----
const layer = document.createElement('div');
layer.className = 'santa'; layer.hidden = true; layer.setAttribute('aria-hidden', 'true');
const tap = document.createElement('button'); tap.type = 'button'; tap.tabIndex = -1;
const bubble = document.createElement('p');
layer.append(tap, bubble); document.body.append(layer);

let S = null; // the 3D Santa, built on his first visit
function build() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  layer.prepend(renderer.domElement);
  const scene = new THREE.Scene(), HH = 2.5, HW = HH / TALL; // half the visible height and width at Santa's depth
  const cam = new THREE.PerspectiveCamera(24, 1 / TALL, 0.1, 40);
  cam.position.set(0, -0.3, HH / Math.tan(THREE.MathUtils.degToRad(12)));
  scene.add(new THREE.HemisphereLight(0xfff3e0, 0x7a2a3a, 1.7));
  const flip = new THREE.Group(); scene.add(flip); // mirrored for the right edge
  const key = new THREE.DirectionalLight(0xffe2b8, 2.3); key.position.set(3, 4, 6); flip.add(key);
  const rim = new THREE.DirectionalLight(0xffb0c0, 0.9); rim.position.set(2, 1, -4); flip.add(rim);

  const mat = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  const red = mat(0xb3152b), fur = new THREE.MeshStandardMaterial({ color: 0xfff6ea, roughness: 1, emissive: 0x4a3c34 }), skin = mat(0xf2b893, 0.7), blush = mat(0xe58a78, 0.8), green = mat(0x2f7a52), dark = mat(0x22100e, 0.25), mouthM = mat(0x5a0f1f), gold = new THREE.MeshStandardMaterial({ color: 0xe9c46a, roughness: 0.35, metalness: 0.4 });
  const ball = new THREE.SphereGeometry(1, 32, 24), puff = new THREE.IcosahedronGeometry(1, 2);
  const add = (p, g, m, x, y, z, sx = 1, sy = sx, sz = sx) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); p.add(o); return o; };

  const santa = new THREE.Group(); flip.add(santa);
  // body and coat
  add(santa, ball, red, -0.05, -1.62, -0.25, 1.05, 1.0, 0.9);

  const head = new THREE.Group(); santa.add(head);
  add(head, ball, skin, 0, 0, 0, 0.74, 0.76, 0.7);
  for (const s of [-1, 1]) add(head, ball, skin, s * 0.73, -0.02, -0.05, 0.13, 0.18, 0.1);
  for (const s of [-1, 1]) add(head, ball, blush, s * 0.38, -0.13, 0.53, 0.17, 0.14, 0.1);
  const nose = add(head, ball, blush, 0, -0.08, 0.76, 0.15, 0.135, 0.14);
  const eyes = [-1, 1].map(s => {
    const e = new THREE.Group(); e.position.set(s * 0.24, 0.12, 0.62); head.add(e);
    add(e, ball, dark, 0, 0, 0, 0.078, 0.095, 0.06); add(e, ball, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.025, 0.035, 0.052, 0.022);
    return e;
  });
  const brows = [-1, 1].map(s => { const b = add(head, ball, fur, s * 0.26, 0.31, 0.6, 0.16, 0.055, 0.08); b.rotation.z = -s * 0.18; return b; });
  for (const s of [-1, 1]) { const g = add(head, new THREE.TorusGeometry(0.165, 0.016, 8, 32), gold, s * 0.24, 0.08, 0.72); g.rotation.y = s * 0.16; }
  add(head, new THREE.CylinderGeometry(0.014, 0.014, 0.16, 8), gold, 0, 0.1, 0.77).rotation.z = Math.PI / 2;

  // beard: overlapping puffs in a bib shape; it drops a little with the jaw
  const jaw = new THREE.Group(); head.add(jaw);
  for (let r = 0; r < 5; r++) {
    const n = 7 - r, w = 0.68 - r * 0.115;
    for (let i = 0; i < n; i++) {
      const j = q => { const v = Math.sin((r * 7 + i) * 12.9 + q * 78.2) * 43758.5; return v - Math.floor(v) - 0.5; }; // steady jitter, so it looks fluffy, not knitted
      const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, k = 0.245 - r * 0.012 + j(1) * 0.09;
      add(jaw, puff, fur, u * w + j(2) * 0.07, -0.3 - r * 0.17 + u * u * 0.2 + j(3) * 0.07, 0.42 - u * u * 0.36 + r * 0.03 + j(4) * 0.12, k, k * (1.1 + j(5) * 0.3), k * 0.9);
    }
  }
  const mouth = add(head, ball, mouthM, 0, -0.36, 0.69, 0.13, 0.05, 0.06);
  for (const s of [-1, 1]) {
    const m = add(head, ball, fur, s * 0.17, -0.245, 0.72, 0.21, 0.085, 0.1); m.rotation.z = s * 0.28;
    add(head, ball, fur, s * 0.36, -0.2, 0.64, 0.1, 0.06, 0.07).rotation.z = s * 0.7;
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(head, puff, fur, s * (0.67 - i * 0.02), 0.2 - i * 0.2, 0.12, 0.17); // sideburns

  // hat: a soft cone whose tip flops over and swings behind his movements
  const hat = new THREE.Group(); hat.position.y = 0.36; hat.rotation.x = -0.12; head.add(hat);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; add(hat, puff, fur, Math.cos(a) * 0.66, 0.06, Math.sin(a) * 0.62, 0.17); }
  const H = 1.5, coneG = new THREE.ConeGeometry(0.68, H, 36, 16, true); coneG.translate(0, H / 2, 0);
  const base = coneG.attributes.position.array.slice();
  hat.add(new THREE.Mesh(coneG, new THREE.MeshStandardMaterial({ color: 0xb3152b, roughness: 0.8, side: THREE.DoubleSide })));
  const pom = add(hat, puff, fur, 0, H, 0, 0.2);
  // the hat follows an arc: the further up, the more it leans over
  const arc = (y, bend) => { const a = (y / H) * bend; return Math.abs(bend) < 1e-3 ? [0, y, 0] : [(H / bend) * (1 - Math.cos(a)), (H / bend) * Math.sin(a), a]; };
  function flop(bend) {
    const p = coneG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], [cx, cy, a] = arc(base[i * 3 + 1], bend);
      p.setXYZ(i, cx + x * Math.cos(a), cy - x * Math.sin(a), base[i * 3 + 2]);
    }
    p.needsUpdate = true; coneG.computeVertexNormals();
    const [px, py] = arc(H, bend); pom.position.set(px, py, 0);
  }

  // mittens: a real mitten outline (thumb on the left), puffed up at the edges, with a fluffy cuff
  const m2 = new THREE.Shape();
  m2.moveTo(-0.13, 0); m2.bezierCurveTo(-0.15, 0.08, -0.16, 0.12, -0.2, 0.16); m2.bezierCurveTo(-0.31, 0.22, -0.42, 0.34, -0.37, 0.44);
  m2.bezierCurveTo(-0.32, 0.52, -0.23, 0.46, -0.17, 0.37); m2.bezierCurveTo(-0.19, 0.55, -0.15, 0.78, 0.04, 0.78);
  m2.bezierCurveTo(0.2, 0.78, 0.24, 0.6, 0.22, 0.42); m2.bezierCurveTo(0.21, 0.24, 0.17, 0.12, 0.14, 0); m2.closePath();
  const mittG = new THREE.ExtrudeGeometry(m2, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.055, bevelSegments: 8, curveSegments: 18 });
  mittG.translate(0, 0, -0.025);
  const mitten = (p, s) => {
    const g = new THREE.Group(); g.scale.setScalar(s); p.add(g);
    add(g, mittG, green, 0, 0.06, 0);
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; add(g, puff, fur, Math.cos(a) * 0.19, 0.02, Math.sin(a) * 0.17, 0.115); }
    return g;
  };
  // waving arm: upper arm out of the coat, bent elbow, forearm up beside his face. It doesn't lean with the body.
  const R = 0.23, reach = new THREE.Group(); flip.add(reach);
  const upper = add(reach, new THREE.CapsuleGeometry(R, 1.05, 10, 22), red, 0.04, -1.42, 0.3); upper.rotation.z = Math.PI / 2 - 0.06;
  const arm = new THREE.Group(); arm.position.set(0.565, -1.39, 0.3); reach.add(arm); // the elbow
  add(arm, new THREE.CapsuleGeometry(R, 0.5, 10, 22), red, 0, 0.25, 0);
  const hand = mitten(arm, 0.98); hand.position.y = 0.66;
  // the other mitten holds on to the edge of the screen
  const grip = mitten(flip, 0.95); grip.position.set(-HW - 1, -1.28, 1.0); grip.rotation.set(0, 0.25, -Math.PI / 2 + 0.12);

  return { renderer, scene, cam, flip, santa, head, jaw, mouth, eyes, brows, nose, reach, arm, hand, grip, flop, HW };
}

// ---- one visit ----
let on = false, side = 'left', p = 0, pv = 0, target = 0, bend = 1.5, bv = 0, talkUntil = 0, leaveAt = 0, t = 0, last = 0, laugh = 0, nextTimer = 0, speaking = false, blinkAt = 1, lookX = 0, lookY = 0, mx = null, my = 0, vw = 0;
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
let typedAt = -1e9, lastLine = '';
addEventListener('keydown', () => { typedAt = performance.now(); }, { passive: true });

const busy = () => document.hidden || document.querySelector('dialog[open]') || performance.now() - typedAt < 4000;
function plan(ms) { clearTimeout(nextTimer); nextTimer = setTimeout(() => (busy() ? plan(5000) : visit()), ms); }

let sq = 0, turn = 0; // goes up whenever he starts saying something else, so late callbacks from the previous line are ignored
function speak(line, priv) {
  const mine = ++turn, now = performance.now();
  bubble.textContent = line;
  bubble.classList.add('show');
  leaveAt = now + Math.max(5600, 3000 + line.length * 70);
  play('pop'); play('bells', 0.1);
  const ho = play('hoho', 0.35), wait = ho ? (ho + 0.6) * 1000 : 700; // the wish follows the laugh
  talkUntil = now + wait - 150; if (ho) laugh = ho + 0.35;
  setTimeout(() => {
    if (!on || target === 0 || mine !== turn) return;
    speaking = say(line, () => { if (mine !== turn) return; speaking = false; talkUntil = 0; leaveAt = Math.max(leaveAt, performance.now() + 1200); }, priv);
    if (speaking) leaveAt = Math.max(leaveAt, performance.now() + 2500 + line.length * 90);
    else { talkUntil = performance.now() + 1200 + line.length * 35; leaveAt = Math.max(leaveAt, performance.now() + play('tune') * 1000); } // no voice on this device: a carol instead
  }, wait);
}

function visit(line, where) {
  if (on) return;
  try { S = S || build(); } catch (e) { console.error(e); return; } // no WebGL: the page simply has no Santa
  on = true; side = where || (Math.random() < 0.5 ? 'left' : 'right');
  vw = document.documentElement.clientWidth;
  const w = Math.round(Math.max(165, Math.min(280, vw * 0.2))), h = Math.round(w * TALL);
  S.renderer.setSize(w, h);
  const top = Math.round(rand(110, Math.max(120, innerHeight - h - 30)));
  layer.className = 'santa ' + side; layer.style.cssText = `top:${top}px;width:${w}px;height:${h}px;--room:${vw - w - 12}px`;
  layer.hidden = false;
  S.flip.scale.x = side === 'left' ? 1 : -1;
  p = RM() ? 1 : 0; pv = 0; target = 1; bend = 1.5; bv = 0; t = 0; laugh = 0; blinkAt = 1.2; speaking = false; leaveAt = talkUntil = 0;
  last = performance.now(); requestAnimationFrame(frame);
  play('slide');
  let priv = false;
  if (!line) {
    const d = new Date(), past = d.getMonth() !== 11 || d.getDate() > 26, pool = WISHES.filter(w => w !== lastLine && !(past && w.includes('Carnival')));
    line = lastLine = pool[Math.floor(Math.random() * pool.length)];
    const name = !$('editor')?.hidden && $('wName')?.value.trim().split(/\s+/)[0]; // greet the signed-in person now and then
    if (name && name.length < 16 && Math.random() < 0.2) { line = `Merry Christmas, ${name}! You're my favourite. Don't tell the others.`; priv = true; }
  }
  setTimeout(() => on && speak(line, priv), RM() ? 100 : 450);
}
function leave() { if (target) play('slide', 0, 0); target = 0; turn++; bubble.classList.remove('show'); if (speaking) { hush(); speaking = false; } }
function gone() { on = false; layer.hidden = true; plan(rand(...EVERY)); }

const np = new THREE.Vector3();
tap.onclick = e => { // a belly laugh, or an indignant honk if you get him on the nose
  if (target === 0) return;
  turn++; hush(); speaking = false;
  const r = layer.getBoundingClientRect(), now = performance.now();
  S.nose.getWorldPosition(np).project(S.cam);
  const onNose = Math.hypot(e.clientX - r.left - (np.x + 1) / 2 * r.width, e.clientY - r.top - (1 - np.y) / 2 * r.height) < r.width * 0.085;
  bubble.classList.add('show');
  if (onNose) {
    sq = 1; play('honk'); play('boing', 0.4);
    bubble.textContent = NOSE[Math.floor(Math.random() * NOSE.length)];
    const len = play('hoho', 1.1); laugh = 0; talkUntil = now + 1200 + len * 1000;
    leaveAt = now + 3600 + len * 1000;
  } else {
    bubble.textContent = 'Ho ho ho ho ho!';
    const ha = play('giggle'), len = play('tune', ha + 0.3);
    laugh = ha || 1.5; talkUntil = now + laugh * 1000;
    leaveAt = now + (len ? (ha + len) * 1000 + 600 : 3000);
  }
};

function frame(now) {
  if (!on) return;
  const dt = Math.min(0.04, (now - last) / 1000); last = now; t += dt;
  const calm = RM();
  if (target === 1 && leaveAt && now > leaveAt && !(speaking && now < leaveAt + 4000)) leave();
  if (document.querySelector('dialog[open]') && target === 1) leave();

  // spring in with a small overshoot, duck out quickly
  const resp = target ? 0.65 : 0.4, damp = target ? 0.68 : 1, k = (2 * Math.PI / resp) ** 2, c = 4 * Math.PI * damp / resp;
  if (calm) p = target; else for (let i = 0; i < 4; i++) { const h = dt / 4; pv += (-k * (p - target) - c * pv) * h; p += pv * h; }

  // the hat's tip lags behind and swings
  const want = 1.55 + pv * 0.16; for (let i = 0; i < 4; i++) { const h = dt / 4; bv += (-60 * (bend - want) - 3.4 * bv) * h; bend += bv * h; }
  S.flop(calm ? 1.55 : Math.max(-0.4, Math.min(2.6, bend)));

  laugh = Math.max(0, laugh - dt);
  const giggle = calm ? 0 : Math.min(1, laugh) * Math.abs(Math.sin(t * 13)) * 0.07, sway = calm ? 0 : Math.sin(t * 1.7) * 0.04;
  S.santa.position.set(-S.HW - 1.6 + p * 2.55, giggle, 0);
  S.santa.rotation.z = 0.15 - p * (LEAN + 0.15) + sway;
  S.reach.position.copy(S.santa.position); S.reach.rotation.z = S.santa.rotation.z + LEAN;
  sq *= Math.exp(-dt * 5); const boing = calm ? 0 : sq * Math.cos(t * 30); // squeezed nose
  S.nose.scale.set(0.15 * (1 + boing * 0.45), 0.135 * (1 + boing * 0.45), 0.14 * (1 - boing * 0.5));
  S.grip.position.x = -S.HW - 1 + Math.min(1.05, p * 1.15) * 0.82;

  // he looks at the pointer, or at the reader
  const r = layer.getBoundingClientRect(), dir = side === 'left' ? 1 : -1;
  const ax = mx === null ? 0.35 : Math.max(-0.5, Math.min(0.75, ((mx - r.left - r.width / 2) * dir) / 700)), ay = mx === null ? 0 : Math.max(-0.35, Math.min(0.35, (my - r.top - r.height / 2) / 900));
  lookX += (ax - lookX) * (1 - Math.exp(-dt * 5)); lookY += (ay - lookY) * (1 - Math.exp(-dt * 5));
  S.head.rotation.set(lookY, lookX, LEAN - 0.2 - sway); // keeps his face nearly upright

  const talking = now < talkUntil || speaking || laugh > 0;
  const open = talking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 3.1 + 1)) : 0;
  S.mouth.scale.y += (0.045 + open * 0.09 - S.mouth.scale.y) * (1 - Math.exp(-dt * 22));
  S.jaw.position.y = -(S.mouth.scale.y - 0.045) * 1.1;
  if (t > blinkAt + 0.14) blinkAt = t + rand(1.6, 4);
  const shut = laugh > 0 ? 0.22 : t > blinkAt ? 0.12 : 1;
  S.eyes.forEach(e => { e.scale.y += (shut - e.scale.y) * (1 - Math.exp(-dt * 40)); });
  S.brows.forEach(b => { b.position.y = 0.31 + (talking ? 0.035 : 0); });
  const w = calm ? 0 : Math.min(1, Math.max(0, p));
  S.arm.rotation.z = -0.62 + Math.sin(t * 7.5) * 0.22 * w;
  S.hand.rotation.z = 0.22 + Math.sin(t * 7.5 - 0.9) * 0.3 * w; // the wrist trails the arm, like a real wave

  S.renderer.render(S.scene, S.cam);
  if (target === 0 && p < 0.02) return gone();
  requestAnimationFrame(frame);
}

// a visit on request: Santa approves when someone adds a wish (wide screens only, so he never covers the form)
addEventListener('santa:cheer', () => { if (innerWidth >= 900) setTimeout(() => visit(CHEERS[Math.floor(Math.random() * CHEERS.length)], 'right'), 900); });
addEventListener('santa:visit', e => visit(e.detail?.line, e.detail?.side));
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); speaking = false; } });
plan(FIRST);
