// Interactive 3D hero: a low-poly Christmas tree with baubles, garland lights and gifts.
// Drag to spin (velocity carries into the spin), tap baubles / the star / gifts for a reaction.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host = document.getElementById('scene');
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

if (host) {
  try { start(); } catch (e) { console.error(e); host.classList.add('off'); }
}

function start() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const cv = renderer.domElement;
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', '3D Christmas tree with gold and burgundy baubles. Drag to spin it, tap a bauble to make it sparkle.');
  host.prepend(cv);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const camBase = new THREE.Vector3(0, 2.3, 11);
  const TREE_W = 4.2; // widest part of the tree (bottom tier + garland), in world units
  camera.position.copy(camBase);
  const look = new THREE.Vector3(0, 1.85, 0);

  scene.add(new THREE.HemisphereLight(0xffe9c4, 0x3d0914, 0.55));
  const key = new THREE.DirectionalLight(0xffd9a0, 2.4); key.position.set(-4, 7, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff8aa0, 1.1); rim.position.set(5, 3, -5); scene.add(rim);

  // seeded random so the tree looks the same for everyone
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const world = new THREE.Group();
  scene.add(world);

  // ---- tree ----
  const greens = [0x143826, 0x1a4430, 0x12301f, 0x1f4a33].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, envMapIntensity: 0.35 }));
  const tiers = [{ r: 1.95, h: 1.9, y: 1.05 }, { r: 1.55, h: 1.6, y: 1.95 }, { r: 1.12, h: 1.35, y: 2.75 }, { r: 0.72, h: 1.05, y: 3.45 }];
  tiers.forEach((t, i) => {
    const g = new THREE.ConeGeometry(t.r, t.h, 11, 3);
    const p = g.attributes.position;
    for (let v = 0; v < p.count; v++) {
      if (p.getY(v) > t.h / 2 - 0.01) continue; // keep the tip
      const k = 1 + (rnd() - 0.5) * 0.14;
      p.setX(v, p.getX(v) * k); p.setZ(v, p.getZ(v) * k);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, greens[i]);
    m.position.y = t.y; m.rotation.y = i * 0.37;
    world.add(m);
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.5, 10), new THREE.MeshStandardMaterial({ color: 0x4a1f14, roughness: 0.9 }));
  trunk.position.y = 0.05; world.add(trunk);

  // ---- materials ----
  const gold = new THREE.MeshStandardMaterial({ color: 0xe9c46a, metalness: 1, roughness: 0.18 });
  const champagne = new THREE.MeshStandardMaterial({ color: 0xf6e3a1, metalness: 0.9, roughness: 0.32 });
  const wine = new THREE.MeshStandardMaterial({ color: 0x8a1730, metalness: 0.55, roughness: 0.22 });
  const pickables = [];

  // ---- baubles ----
  const counts = [9, 7, 5, 3];
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  const baubles = [];
  tiers.forEach((t, ti) => {
    for (let k = 0; k < counts[ti]; k++) {
      const a = (k / counts[ti]) * Math.PI * 2 + ti * 0.9 + rnd() * 0.35;
      const frac = 0.12 + rnd() * 0.42;
      const hb = frac * t.h, rad = t.r * (1 - frac) * 1.02;
      const size = 0.1 + rnd() * 0.06;
      const m = new THREE.Mesh(sphere, [gold, wine, champagne, wine][(k + ti) % 4]);
      m.position.set(Math.cos(a) * rad, t.y - t.h / 2 + hb - 0.04, Math.sin(a) * rad);
      m.scale.setScalar(size);
      m.userData = { kind: 'bauble', base: size, s: 1, sv: 0 };
      world.add(m); baubles.push(m); pickables.push(m);
    }
  });

  // ---- garland + twinkling lights ----
  const pts = [];
  for (let i = 0; i <= 140; i++) {
    const t = i / 140, y = 0.3 + t * 3.45;
    const r = (1.98 - t * 1.78) * 1.0 + 0.04;
    const a = t * Math.PI * 2 * 4.2;
    pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 420, 0.02, 6), new THREE.MeshStandardMaterial({ color: 0xe9c46a, metalness: 1, roughness: 0.3, emissive: 0x5a3d10 })));
  const NL = 64;
  const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c4 }), NL);
  const lightPos = [], tmp = new THREE.Object3D();
  for (let i = 0; i < NL; i++) {
    const p = curve.getPointAt((i + 0.5) / NL);
    lightPos.push(p);
    tmp.position.copy(p); tmp.updateMatrix(); lights.setMatrixAt(i, tmp.matrix);
  }
  world.add(lights);

  // ---- star ----
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.16 : 0.4, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
  sg.center();
  const star = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: 0xf6d98a, metalness: 0.85, roughness: 0.22, emissive: 0xb8893a, emissiveIntensity: 0.55 }));
  star.position.y = 4.22;
  star.userData = { kind: 'star', spin: 0 };
  world.add(star); pickables.push(star);
  const starLight = new THREE.PointLight(0xffd27a, 9, 7, 2); starLight.position.y = 4.1; world.add(starLight);

  const tex = (stops, size = 128) => {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const glowTex = tex([[0, 'rgba(255,240,200,1)'], [0.25, 'rgba(246,210,120,.55)'], [1, 'rgba(233,196,106,0)']]);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(1.9); glow.position.y = 4.22; world.add(glow);

  // ---- gifts ----
  // Placed around the tree by angle (degrees; 0 = front). The distance comes from the gift's own size, so even its
  // nearest corner stays outside the widest branches (2.09) and the garland, at rest and while hopping.
  const gifts = [], CLEAR = 2.25;
  const blobTex = tex([[0, 'rgba(20,0,6,.7)'], [0.45, 'rgba(20,0,6,.45)'], [1, 'rgba(20,0,6,0)']]);
  function gift(w, h, d, col, rib, angle, twist) {
    const a = THREE.MathUtils.degToRad(angle), tw = THREE.MathUtils.degToRad(twist);
    const dist = CLEAR + 0.53 * (d * Math.cos(tw) + w * Math.abs(Math.sin(tw))); // 0.53 = half of the lid's 1.06 overhang
    const x = Math.sin(a) * dist, z = Math.cos(a) * dist, ry = a + tw;
    const g = new THREE.Group();
    const boxM = new THREE.MeshStandardMaterial({ color: col, roughness: 0.55, metalness: 0.05 });
    const ribM = rib === 'gold' ? gold : wine;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxM);
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, 0.07), ribM);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, h * 1.02, d * 1.02), ribM);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, h * 0.14, d * 1.06), boxM); lid.position.y = h / 2;
    const bowG = new THREE.TorusGeometry(0.09, 0.032, 8, 20);
    const b1 = new THREE.Mesh(bowG, ribM); b1.position.set(-0.08, h / 2 + 0.12, 0); b1.rotation.set(0, 0, 0.6);
    const b2 = new THREE.Mesh(bowG, ribM); b2.position.set(0.08, h / 2 + 0.12, 0); b2.rotation.set(0, 0, -0.6);
    g.add(box, r1, r2, lid, b1, b2);
    g.position.set(x, h / 2 - 0.2, z); g.rotation.y = ry;
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, d * 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    blob.rotation.set(-Math.PI / 2, 0, ry); blob.position.set(x, -0.185, z); blob.renderOrder = 1; world.add(blob);
    g.userData = { kind: 'gift', y0: h / 2 - 0.2, vy: 0, blob };
    g.children.forEach(c => { c.userData.root = g; pickables.push(c); });
    world.add(g); gifts.push(g);
  }
  gift(0.8, 0.6, 0.7, 0x8a1730, 'gold', 52, 12);
  gift(0.6, 0.75, 0.6, 0x1f4a33, 'gold', -50, -14);
  gift(0.5, 0.42, 0.5, 0xe9c46a, 'wine', 4, 10);
  gift(0.55, 0.5, 0.55, 0x8a1730, 'gold', -158, 16);

  // soft cast shadow under the tree
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: tex([[0, 'rgba(20,0,6,.6)'], [0.6, 'rgba(20,0,6,.25)'], [1, 'rgba(20,0,6,0)']]), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.19; world.add(shadow);

  // sparkle sprite for tap bursts (the falling snow now lives in a page-wide layer in index.html)
  const sparkTex = tex([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,236,180,.9)'], [0.5, 'rgba(233,196,106,.25)'], [1, 'rgba(233,196,106,0)']], 64);

  // ---- burst particles (tap reactions) ----
  const NB = 300;
  const bp = new Float32Array(NB * 3), bc = new Float32Array(NB * 3), bb = new Float32Array(NB * 3), bv = new Float32Array(NB * 3), bl = new Float32Array(NB);
  const burstG = new THREE.BufferGeometry();
  burstG.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  burstG.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  const burstPts = new THREE.Points(burstG, new THREE.PointsMaterial({ size: 0.14, map: sparkTex, vertexColors: true, transparent: true, depthWrite: false,
    // add light only, never opacity: otherwise a faded (black) sparkle shows as a dark speck on the see-through canvas
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  scene.add(burstPts);
  let bi = 0;
  const palette = [new THREE.Color(0xf6e3a1), new THREE.Color(0xe9c46a), new THREE.Color(0xff9db0), new THREE.Color(0xfff6d6)];
  const wp = new THREE.Vector3();
  function burst(obj, n, power = 2.6) {
    obj.getWorldPosition(wp);
    for (let k = 0; k < n; k++) {
      const i = bi = (bi + 1) % NB;
      bp[i * 3] = wp.x; bp[i * 3 + 1] = wp.y; bp[i * 3 + 2] = wp.z;
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), m = power * (0.4 + Math.random() * 0.8);
      bv[i * 3] = s * Math.cos(th) * m; bv[i * 3 + 1] = u * m + 1.2; bv[i * 3 + 2] = s * Math.sin(th) * m;
      bl[i] = 0.9 + Math.random() * 0.6;
      palette[k % 4].toArray(bb, i * 3);
    }
    wake();
  }

  // ---- interaction ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = false, moved = false, sx = 0, sy = 0, lx = 0, lt = 0, vel = 0;
  const AUTO = () => (RM() ? 0 : 0.18);
  let spin = AUTO();
  const par = { x: 0, y: 0, tx: 0, ty: 0 };

  function hit(e) {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(pickables, false)[0];
    return h ? (h.object.userData.root || h.object) : null;
  }
  function react(o) {
    const d = o.userData;
    if (d.kind === 'bauble') { d.sv += 9; burst(o, 34); }
    else if (d.kind === 'star') { d.spin += 16; burst(o, 90, 3.4); }
    else if (d.kind === 'gift') { if (o.position.y <= d.y0 + 0.01) d.vy = 3.1; burst(o, 30, 2); }

  }
  cv.addEventListener('pointerdown', e => {
    down = true; moved = false; sx = lx = e.clientX; sy = e.clientY; lt = performance.now(); vel = 0;
    cv.setPointerCapture(e.pointerId); wake();
  });
  cv.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    par.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    par.ty = Math.max(-1, ((e.clientY - r.top) / r.height - 0.5) * 2);
    if (down) {
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) { moved = true; host.classList.add('grab'); }
      if (moved) {
        const now = performance.now(), dx = e.clientX - lx, dt = Math.max(1, now - lt) / 1000;
        const dr = dx * 0.011;
        world.rotation.y += dr;                       // 1:1 tracking while dragging
        vel = vel * 0.4 + (dr / dt) * 0.6;            // short velocity history for the hand-off
        lx = e.clientX; lt = now;
      }
    } else if (e.pointerType === 'mouse') {
      cv.style.cursor = hit(e) ? 'pointer' : '';
    }
    wake();
  });
  const end = (e, cancelled) => {
    if (!down) return;
    down = false; host.classList.remove('grab');
    if (!moved && !cancelled) { const o = hit(e); if (o) react(o); }
    else if (moved) spin = performance.now() - lt > 80 ? 0 : Math.max(-9, Math.min(9, vel)); // hand release velocity to the spin
    wake();
  };
  cv.addEventListener('pointerup', e => end(e, false));
  cv.addEventListener('pointercancel', e => end(e, true));
  cv.addEventListener('pointerleave', () => { par.tx = par.ty = 0; });
  addEventListener('santa:cheer', () => { star.userData.spin += 12; spin += 2.2; burst(star, 110, 3.6); });

  // ---- loop ----
  let running = false, visible = true, last = 0, awakeUntil = 0, t = 0;
  function wake() { awakeUntil = performance.now() + 2500; if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    const calm = RM();

    if (!down) {
      spin += (AUTO() - spin) * (1 - Math.exp(-dt * 1.4)); // momentum decays back to the idle spin
      world.rotation.y += spin * dt;
    }
    par.x += (par.tx - par.x) * (1 - Math.exp(-dt * 3.5));
    par.y += (par.ty - par.y) * (1 - Math.exp(-dt * 3.5));
    camera.position.set(camBase.x + par.x * 0.7, camBase.y - par.y * 0.4, camBase.z);
    camera.lookAt(look);

    for (const b of baubles) {
      const d = b.userData;
      if (d.sv || d.s !== 1) {
        const a = -195 * (d.s - 1) - 9.5 * d.sv; d.sv += a * dt; d.s += d.sv * dt;
        if (Math.abs(d.s - 1) < 1e-3 && Math.abs(d.sv) < 1e-2) { d.s = 1; d.sv = 0; }
        b.scale.setScalar(d.base * d.s);
      }
    }
    star.userData.spin *= Math.exp(-dt * 2.2);
    star.rotation.y += (0.6 * (calm ? 0 : 1) + star.userData.spin) * dt;
    const pulse = calm ? 1 : 1 + Math.sin(t * 2.2) * 0.06;
    glow.scale.setScalar(1.9 * pulse + Math.min(1.2, Math.abs(star.userData.spin) * 0.06));
    for (const g of gifts) {
      const d = g.userData;
      if (d.vy || g.position.y > d.y0) {
        d.vy -= 9.8 * dt; g.position.y += d.vy * dt;
        if (g.position.y < d.y0) { g.position.y = d.y0; d.vy = Math.abs(d.vy) > 0.8 ? -d.vy * 0.35 : 0; }
        d.blob.material.opacity = 1 - Math.min(0.6, (g.position.y - d.y0) * 1.2); // shadow lightens as the gift lifts off
      }
    }
    if (!calm) {
      for (let i = 0; i < NL; i++) {
        tmp.position.copy(lightPos[i]);
        tmp.scale.setScalar(0.65 + 0.5 * (0.5 + 0.5 * Math.sin(t * 3 + i * 1.7)));
        tmp.updateMatrix(); lights.setMatrixAt(i, tmp.matrix);
      }
      lights.instanceMatrix.needsUpdate = true;
    }
    let alive = false;
    for (let i = 0; i < NB; i++) {
      if (bl[i] <= 0) continue;
      alive = true;
      bl[i] -= dt;
      bv[i * 3 + 1] -= 3.2 * dt;
      bp[i * 3] += bv[i * 3] * dt; bp[i * 3 + 1] += bv[i * 3 + 1] * dt; bp[i * 3 + 2] += bv[i * 3 + 2] * dt;
      const f = Math.max(0, Math.min(1, bl[i] * 1.6)); // additive blending: darker = more transparent
      for (let c = 0; c < 3; c++) bc[i * 3 + c] = bb[i * 3 + c] * f;
    }
    if (alive) { burstG.attributes.position.needsUpdate = true; burstG.attributes.color.needsUpdate = true; }

    renderer.render(scene, camera);
    if (!host.classList.contains('ready')) host.classList.add('ready');

    const idle = calm && !down && !alive && Math.abs(spin) < 0.01 && now > awakeUntil;
    if (visible && !idle) requestAnimationFrame(frame); else running = false;
  }

  // ---- sizing + pausing ----
  const header = host.closest('header');
  const sizer = new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    // Frame the tree against the right edge so its right quarter is cut off (3/4 visible).
    const ppu = h / (2 * camBase.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))); // pixels per world unit at the tree
    const tw = TREE_W * ppu, cx = w - tw / 4;
    // The canvas reaches above its box (behind the garland, up to the top of the header) so the star's
    // burst has room to fly. 4.4 world units is the highest a sparkle can get; the tree doesn't move.
    const room = header ? host.getBoundingClientRect().top - header.getBoundingClientRect().top : 0;
    const ext = Math.round(Math.max(0, Math.min(room, 4.4 * ppu)));
    // ...and a little below it, so a gift passing the front of the tree keeps its base and shadow
    const below = header ? header.getBoundingClientRect().bottom - host.getBoundingClientRect().bottom : 0;
    const extB = Math.round(Math.max(0, Math.min(below, 0.6 * ppu)));
    renderer.setSize(w, h + ext + extB, false);
    host.style.setProperty('--ext', ext + 'px');
    host.style.setProperty('--extb', extB + 'px');
    camera.setViewOffset(w, h, w / 2 - cx, -0.32 * ppu - ext, w, h + ext + extB); // small nudge down so the star's glow isn't clipped
    camera.updateProjectionMatrix();
    host.style.setProperty('--cx', cx + 'px');
    wake();
  });
  sizer.observe(host);
  if (header) sizer.observe(header); // the room above changes when the text wraps differently
  const seen = new IntersectionObserver(([en]) => { visible = en.isIntersecting && !document.hidden; if (visible) wake(); });
  seen.observe(host);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) wake(); });
  wake();
}
