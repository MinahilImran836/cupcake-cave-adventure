// All 3D models are built from simple shapes so the game needs no external art files.
import * as THREE from 'three';

export const M = {}; // shared materials
let seed = 12345;
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(rx, ry);
  return t;
}

const spongeDraw = (base, pore) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6000; i++) {
    g.globalAlpha = 0.2 + r() * 0.45; g.fillStyle = pore;
    g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 2.6, 0, 7); g.fill();
  }
  g.globalAlpha = 0.35; g.fillStyle = '#fff';
  for (let i = 0; i < 2500; i++) g.fillRect(r() * w, r() * h, 1.5, 1.5);
  g.globalAlpha = 1;
};

const stripes = (cols, n) => (g, w, h) => {
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(i * w / n, 0, w / n + 1, h); }
};

export function initMaterials() {
  const sponge = (base, pore, rx, ry) => {
    const t = canvasTex(512, 512, spongeDraw(base, pore), rx, ry);
    return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: 0.95 });
  };
  M.sponge = sponge('#f4b868', '#c07a35', 0.12, 0.12);
  M.spongeS = sponge('#f4b868', '#c07a35', 2, 1);
  M.spongeLight = sponge('#f8dc97', '#caa055', 0.1, 0.1);
  M.spongeLightS = sponge('#f8dc97', '#caa055', 2, 1);
  M.spongeDark = sponge('#ef9a5c', '#b45d2c', 0.1, 0.1);

  const gloss = (c, r = 0.3) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  M.purple = gloss('#b356e8'); M.lime = gloss('#d8ee70'); M.pink = gloss('#ff80c4', 0.25);
  M.mint = gloss('#86e6c4', 0.35); M.cream = gloss('#fff3da', 0.5); M.white = gloss('#ffffff', 0.35);
  M.black = gloss('#1d1424', 0.15); M.cherry = gloss('#e5164e', 0.12); M.stick = gloss('#fff6ea', 0.6);
  M.maroon = gloss('#5a1531', 0.8); M.lilac = gloss('#d8b4ff', 0.3); M.sky = gloss('#9fe0ff', 0.3);
  M.chrome = new THREE.MeshStandardMaterial({ color: '#eef2f7', metalness: 1, roughness: 0.15 });
  M.mixerPink = new THREE.MeshStandardMaterial({ color: '#ff6fb6', roughness: 0.2, metalness: 0.05 });
  M.doorGlow = new THREE.MeshBasicMaterial({ color: '#ffe9b8' });

  M.linerHouse = new THREE.MeshStandardMaterial({ roughness: 0.6,
    map: canvasTex(512, 64, stripes(['#ff8fcf', '#ffffff', '#7fe0d6', '#ffffff'], 16), 6, 1) });
  M.linerCup = new THREE.MeshStandardMaterial({ roughness: 0.6,
    map: canvasTex(256, 32, stripes(['#7fe0d6', '#ffffff'], 16), 1, 1) });
  const dots = (bg, dot) => (g, w, h) => {
    stripes([bg, shade(bg, -12)], 24)(g, w, h);
    g.fillStyle = dot;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(i * w / 10 + (j % 2) * 12, 12 + j * 22, 7, 0, 7); g.fill(); }
  };
  M.liners = ['#d58cf5', '#fff0c2', '#ffb3d9', '#bfe9ff'].map(c =>
    new THREE.MeshStandardMaterial({ roughness: 0.65, side: THREE.DoubleSide, map: canvasTex(256, 64, dots(c, '#ffffffcc'), 2, 1) }));
  M.swirl = ['#c46be0', '#8fd3f0', '#ff7fb8', '#ffd36e', '#9be3b0'].map(c =>
    new THREE.MeshStandardMaterial({ roughness: 0.3, map: canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffffaa';
      for (let i = 0; i < 6; i++) g.fillRect(0, i * h / 6, w, h / 14);
    }, 1, 1) }));
  M.beeBody = new THREE.MeshStandardMaterial({ roughness: 0.35, map: canvasTex(64, 128, (g, w, h) => {
    for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#3a2340' : '#ffd84a'; g.fillRect(0, i * h / 7, w, h / 7 + 1); }
  }) });
  M.wing = new THREE.MeshStandardMaterial({ color: '#e6f8ff', transparent: true, opacity: 0.75, roughness: 0.1, side: THREE.DoubleSide });
  M.portal = new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, '#ffe1f5'); gr.addColorStop(0.7, '#d7b6ff'); gr.addColorStop(1, '#a6f0ff');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffffff88'; g.lineWidth = 6;
    for (let a = 0; a < 6; a++) { g.beginPath(); for (let r = 0; r < 120; r += 3) g.lineTo(w / 2 + Math.cos(a + r / 25) * r, h / 2 + Math.sin(a + r / 25) * r); g.stroke(); }
  }) });
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1, 7), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, v + amt)));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };
const sphere = (r, seg = 24) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
export function shadows(obj, cast = true, receive = false) {
  obj.traverse(o => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}

// ---------------- Player: fluffy candy bunny ----------------
export function makeBunny(color, accent, bowColor) {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const belly = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6 });
  const inner = new THREE.MeshStandardMaterial({ color: '#ffb6d5', roughness: 0.5 });
  const blush = new THREE.MeshStandardMaterial({ color: '#ff7fae', roughness: 0.6, transparent: true, opacity: 0.7 });

  const rig = new THREE.Group(); g.add(rig); // squash & stretch pivot (at feet)
  const body = mesh(sphere(0.42, 32), fur, 0, 0.45, 0); body.scale.set(1, 0.95, 0.9); rig.add(body);
  const tummy = mesh(sphere(0.3), belly, 0, 0.4, 0.2); tummy.scale.set(1, 1.05, 0.6); rig.add(tummy);
  const tail = mesh(sphere(0.15), M.white, 0, 0.42, -0.38); rig.add(tail);

  const head = new THREE.Group(); head.position.set(0, 0.98, 0); rig.add(head);
  const skull = mesh(sphere(0.37, 32), fur); skull.scale.set(1.05, 0.95, 0.95); head.add(skull);
  const ears = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.15, 0.26, -0.02); pivot.rotation.z = -s * 0.18; head.add(pivot);
    const ear = mesh(new THREE.CapsuleGeometry(0.1, 0.42, 8, 16), fur, 0, 0.3, 0); pivot.add(ear);
    const inn = mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 12), inner, 0, 0.3, 0.06); inn.scale.z = 0.5; pivot.add(inn);
    ears.push(pivot);
    const eye = mesh(sphere(0.12), M.white, s * 0.15, 0.04, 0.27); eye.scale.z = 0.6; head.add(eye);
    const pupil = mesh(sphere(0.08), M.black, s * 0.15, 0.03, 0.33); pupil.scale.z = 0.5; head.add(pupil);
    head.add(mesh(sphere(0.03, 8), M.white, s * 0.15 - 0.03, 0.07, 0.37));
    const ch = mesh(sphere(0.065, 12), blush, s * 0.25, -0.1, 0.24); ch.scale.z = 0.4; head.add(ch);
  }
  head.add(mesh(sphere(0.045, 10), inner, 0, -0.05, 0.35));
  // bow on one ear
  const bowM = new THREE.MeshStandardMaterial({ color: bowColor, roughness: 0.3 });
  const bow = new THREE.Group(); bow.position.set(0.2, 0.3, 0.05);
  for (const s of [-1, 1]) { const c = mesh(new THREE.ConeGeometry(0.09, 0.16, 12), bowM, s * 0.08, 0, 0); c.rotation.z = s * Math.PI / 2; bow.add(c); }
  bow.add(mesh(sphere(0.045, 10), bowM)); head.add(bow);

  const feet = [], arms = [];
  for (const s of [-1, 1]) {
    const f = mesh(sphere(0.14, 14), belly, s * 0.18, 0.08, 0.1); f.scale.set(1, 0.6, 1.4); rig.add(f); feet.push(f);
    const a = mesh(sphere(0.1, 12), fur, s * 0.38, 0.5, 0.08); a.scale.set(0.8, 1.2, 0.8); rig.add(a); arms.push(a);
  }
  // held cupcake (shown when carrying ammo)
  const held = makeCupcake('#8fd3f0'); held.scale.setScalar(0.75); held.position.set(0, 0.45, 0.45); rig.add(held); held.visible = false;
  // wings power-up
  const wings = new THREE.Group(); wings.visible = false; wings.position.set(0, 0.7, -0.3); rig.add(wings);
  for (const s of [-1, 1]) {
    const w = mesh(sphere(0.3, 16), M.wing, s * 0.3, 0.1, 0); w.scale.set(1.2, 0.6, 0.15); w.rotation.z = s * 0.4;
    const pv = new THREE.Group(); pv.add(w); wings.add(pv);
  }
  // catch bubble
  const bubble = mesh(sphere(0.75, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, roughness: 0.05 }), 0, 0.7, 0.4);
  bubble.visible = false; rig.add(bubble);

  shadows(g); bubble.castShadow = false; wings.traverse(o => (o.castShadow = false));
  return { group: g, rig, head, ears, feet, arms, held, wings, bubble, body };
}

// ---------------- Enemy: grumpy gummy bear (throws cupcakes) ----------------
export function makeGummy(color) {
  const g = new THREE.Group();
  const gum = new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1, transparent: true, opacity: 0.92, emissive: color, emissiveIntensity: 0.12 });
  const light = new THREE.MeshPhysicalMaterial({ color: shade(color, 50), roughness: 0.2, clearcoat: 1 });
  const rig = new THREE.Group(); g.add(rig);
  const body = mesh(sphere(0.55, 32), gum, 0, 0.8, 0); body.scale.set(1, 1.15, 0.85); rig.add(body);
  const tummy = mesh(sphere(0.38), light, 0, 0.75, 0.25); tummy.scale.set(1, 1.1, 0.5); rig.add(tummy);
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); rig.add(head);
  head.add(mesh(sphere(0.42, 32), gum));
  const muzzle = mesh(sphere(0.2), light, 0, -0.1, 0.33); muzzle.scale.set(1.25, 0.85, 0.7); head.add(muzzle);
  head.add(mesh(sphere(0.06, 10), M.black, 0, -0.03, 0.47));
  const brows = [];
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.14, 14), gum, s * 0.3, 0.3, 0));
    head.add(mesh(sphere(0.065, 12), M.black, s * 0.15, 0.08, 0.36));
    const b = mesh(new THREE.BoxGeometry(0.18, 0.045, 0.05), M.black, s * 0.15, 0.2, 0.37); b.rotation.z = s * 0.45; head.add(b); brows.push(b);
  }
  const mouth = mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 16, Math.PI), M.black, 0, -0.24, 0.4); head.add(mouth);
  const arms = [];
  for (const s of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(s * 0.5, 1.15, 0); rig.add(pv);
    const a = mesh(new THREE.CapsuleGeometry(0.13, 0.35, 6, 12), gum, 0, -0.25, 0); pv.add(a);
    pv.rotation.z = s * 0.35; arms.push(pv);
    const leg = mesh(new THREE.CapsuleGeometry(0.16, 0.18, 6, 12), gum, s * 0.27, 0.2, 0); rig.add(leg);
  }
  const held = makeCupcake('#b06cf2'); held.position.set(0, -0.55, 0.1); held.scale.setScalar(1.1); arms[1].add(held);
  shadows(g);
  return { group: g, rig, head, arms, held, mouth, brows };
}

// ---------------- Enemy: candy bee (swoops at you) ----------------
export function makeBee() {
  const g = new THREE.Group();
  const body = mesh(sphere(0.36, 24), M.beeBody); body.rotation.z = Math.PI / 2; body.scale.set(1, 1.3, 1); g.add(body);
  const face = new THREE.Group(); face.position.x = 0.38; g.add(face);
  for (const s of [-1, 1]) {
    face.add(mesh(sphere(0.12, 14), M.white, 0, 0.08, s * 0.14));
    face.add(mesh(sphere(0.07, 10), M.black, 0.08, 0.07, s * 0.14));
    const b = mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), M.black, 0.06, 0.2, s * 0.13); b.rotation.x = s * 0.5; face.add(b);
  }
  const sting = mesh(new THREE.ConeGeometry(0.07, 0.25, 10), M.black, -0.55, 0, 0); sting.rotation.z = Math.PI / 2; g.add(sting);
  const wings = [];
  for (const s of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(0, 0.25, s * 0.1); g.add(pv);
    const w = mesh(sphere(0.25, 12), M.wing, 0, 0.18, s * 0.12); w.scale.set(1.2, 0.8, 0.12); pv.add(w); wings.push(pv);
  }
  shadows(g);
  return { group: g, wings, face };
}

// ---------------- Cupcake (projectile / pickup / held) ----------------
const FROST = ['#ff9ad5', '#8fd3f0', '#b06cf2', '#ffd36e', '#9be3b0'];
export function makeCupcake(frost = FROST[Math.floor(rand() * FROST.length)]) {
  const g = new THREE.Group();
  const fm = new THREE.MeshStandardMaterial({ color: frost, roughness: 0.3 });
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.28, 20), M.linerCup, 0, 0.14, 0));
  const cake = mesh(sphere(0.26, 16), M.spongeS, 0, 0.28, 0); cake.scale.y = 0.4; g.add(cake);
  const t1 = mesh(new THREE.TorusGeometry(0.19, 0.1, 10, 20), fm, 0, 0.36, 0); t1.rotation.x = Math.PI / 2; g.add(t1);
  const t2 = mesh(new THREE.TorusGeometry(0.11, 0.08, 10, 18), fm, 0, 0.47, 0); t2.rotation.x = Math.PI / 2; g.add(t2);
  g.add(mesh(new THREE.ConeGeometry(0.1, 0.18, 14), fm, 0, 0.58, 0));
  g.add(mesh(sphere(0.06, 12), M.cherry, 0.02, 0.69, 0));
  shadows(g);
  return g;
}

// ---------------- Power-ups ----------------
function starShape(r1, r2) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? r2 : r1, a = i * Math.PI / 5 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return s;
}
function heartShape(k) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5 * k); s.bezierCurveTo(-0.9 * k, 0.1 * k, -0.5 * k, 0.85 * k, 0, 0.35 * k);
  s.bezierCurveTo(0.5 * k, 0.85 * k, 0.9 * k, 0.1 * k, 0, -0.5 * k);
  return s;
}
const ext = { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4 };
export function makePowerup(type) {
  const g = new THREE.Group();
  const halo = mesh(sphere(0.55, 20), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, depthWrite: false }));
  g.add(halo);
  if (type === 'star') {
    const s = mesh(new THREE.ExtrudeGeometry(starShape(0.42, 0.18), ext), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb300', emissiveIntensity: 0.5, roughness: 0.2, metalness: 0.3 }));
    s.geometry.center(); g.add(s);
  } else if (type === 'heart') {
    const h = mesh(new THREE.ExtrudeGeometry(heartShape(0.5), ext), new THREE.MeshStandardMaterial({ color: '#ff3d7f', emissive: '#ff3d7f', emissiveIntensity: 0.3, roughness: 0.2 }));
    h.geometry.center(); g.add(h);
  } else { // wings
    for (const s of [-1, 1]) { const w = mesh(sphere(0.3, 16), new THREE.MeshStandardMaterial({ color: '#e9fbff', emissive: '#bdefff', emissiveIntensity: 0.4, roughness: 0.2 }), s * 0.28, 0.05, 0); w.scale.set(1, 0.6, 0.2); w.rotation.z = s * 0.4; g.add(w); }
    const h = mesh(new THREE.ExtrudeGeometry(heartShape(0.22), ext), M.pink); h.geometry.center(); g.add(h);
  }
  g.children.forEach(c => { if (c !== halo) c.castShadow = true; });
  return g;
}

// ---------------- Props ----------------
export function makeMixer(height) {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.3, 32), M.mixerPink, 0, 0.15, 0); base.scale.z = 0.8; g.add(base);
  const col = mesh(new THREE.CapsuleGeometry(0.28, height - 0.9, 8, 20), M.mixerPink, -0.35, (height - 0.1) / 2, 0); g.add(col);
  const head = new THREE.Group(); head.position.y = height - 0.35; g.add(head);
  const hm = mesh(new THREE.CapsuleGeometry(0.36, 0.95, 10, 24), M.mixerPink); hm.rotation.z = Math.PI / 2; head.add(hm);
  head.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 24), M.chrome, 0.1, 0, 0.36).rotateX(Math.PI / 2));
  const stripe = mesh(new THREE.TorusGeometry(0.37, 0.03, 8, 24), M.chrome, -0.3, 0, 0); stripe.rotation.y = Math.PI / 2; head.add(stripe);
  const whisk = new THREE.Group(); whisk.position.set(0.35, -0.75, 0); head.add(whisk);
  whisk.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), M.chrome, 0, 0.35, 0));
  for (let i = 0; i < 4; i++) { const l = mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 24), M.chrome); l.scale.y = 1.6; l.rotation.y = i * Math.PI / 4; whisk.add(l); }
  shadows(g, true, true);
  return { group: g, head, whisk };
}

export function makeLollipop(h, r, matIdx) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, h, 8), M.stick, 0, h / 2, 0));
  const ball = mesh(sphere(r, 28), M.swirl[matIdx % M.swirl.length], 0, h, 0); ball.rotation.z = 0.5; g.add(ball);
  return shadows(g, true, false);
}

export function makeLinerStack(r, n, matIdx = 0) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const c = mesh(new THREE.CylinderGeometry(r, r * 0.8, 0.75, 32, 1, true), M.liners[(matIdx + i) % M.liners.length], 0, 0.37 + i * 0.62, 0);
    g.add(c);
  }
  g.add(mesh(new THREE.CylinderGeometry(r * 0.98, r * 0.98, 0.05, 32), M.liners[(matIdx + n - 1) % M.liners.length], 0, n * 0.62 + 0.12, 0));
  return shadows(g, true, true);
}

export { starShape, heartShape, sphere, mesh };
