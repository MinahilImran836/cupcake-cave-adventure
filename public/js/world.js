// Builds the level: the meadow outside the giant cupcake, then the cake cave inside.
import * as THREE from 'three';
import { M, rand, mesh, sphere, shadows, makeMixer, makeLollipop, makeLinerStack, canvasTex } from './models.js';

export const MIXER_H = 2.2;

export function buildWorld(scene) {
  const solids = [];
  const mixers = [];
  const updaters = [];
  const root = new THREE.Group(); scene.add(root);
  const add = o => (root.add(o), o);

  // ---------- helpers ----------
  function ground(x1, x2, top = 0, ribbons = ['purple', 'lime']) {
    solids.push({ x1, x2, y1: top - 30, y2: top, kind: 'ground' });
    const b = 0.3, s = new THREE.Shape();
    const L = x1 + b, R = x2 - b, T = top - b, r = 0.5;
    s.moveTo(L, -9); s.lineTo(R, -9); s.lineTo(R, T - r); s.quadraticCurveTo(R, T, R - r, T);
    const n = Math.max(2, Math.floor((R - L) / 1.2));
    for (let i = n - 1; i >= 1; i--) { const x = L + r + (R - L - 2 * r) * i / n; s.lineTo(x, T + Math.sin(x * 1.7) * 0.05); }
    s.lineTo(L + r, T); s.quadraticCurveTo(L, T, L, T - r); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: true, bevelThickness: 0.4, bevelSize: b, bevelSegments: 4, curveSegments: 8 });
    geo.translate(0, 0, -3);
    const m = add(new THREE.Mesh(geo, M.sponge)); m.receiveShadow = true; m.castShadow = true;
    // frosting ribbons draping along the front edge
    ribbons.forEach((name, k) => {
      const pts = [];
      for (let x = x1 + 0.2; x <= x2 - 0.2; x += 0.5) pts.push(new THREE.Vector3(x, top - 0.15 - k * 0.42 + Math.sin(x * 0.9 + k) * 0.12, 3.25 + k * 0.05));
      if (pts.length < 2) return;
      const tube = add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, 0.3 - k * 0.06, 10), M[name]));
      tube.scale.z = 1; tube.castShadow = true;
    });
    // frosting skin on top (meadow only)
    if (ribbons[0] !== 'mint') return;
    const skin = add(mesh(new THREE.BoxGeometry(x2 - x1 - 0.2, 0.12, 6.4), M[ribbons[0]], (x1 + x2) / 2, top + 0.02, 0));
    skin.receiveShadow = true;
  }

  function wall(x1, x2) { solids.push({ x1, x2, y1: -30, y2: 60, kind: 'wall' }); }

  function cakeDisc(x, y, r) {
    solids.push({ x1: x - r * 0.95, x2: x + r * 0.95, y1: y - 0.4, y2: y, kind: 'platform', oneway: true });
    const g = add(new THREE.Group()); g.position.set(x, y, 0);
    const cake = mesh(new THREE.CylinderGeometry(r, r * 0.85, 0.8, 40), M.spongeS, 0, -0.45, 0); cake.scale.z = 0.8; g.add(cake);
    const top = mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, 0.16, 40), M.cream, 0, -0.04, 0); top.scale.z = 0.8; g.add(top);
    for (let a = 0; a < Math.PI * 2; a += 0.45) {
      const d = mesh(new THREE.CapsuleGeometry(0.08, 0.12 + rand() * 0.18, 4, 8), M.cream, Math.cos(a) * r, -0.2, Math.sin(a) * r * 0.8); g.add(d);
    }
    shadows(g, true, true);
  }

  function donut(x, y, r) {
    solids.push({ x1: x - r, x2: x + r, y1: y - 0.4, y2: y, kind: 'platform', oneway: true });
    const g = add(new THREE.Group()); g.position.set(x, y, 0);
    const tube = r * 0.42;
    const dough = mesh(new THREE.TorusGeometry(r * 0.6, tube, 20, 40), M.spongeS, 0, -tube * 0.8, 0); dough.rotation.x = Math.PI / 2; dough.scale.z = 0.8; g.add(dough);
    const glaze = mesh(new THREE.TorusGeometry(r * 0.6, tube * 1.06, 20, 40), M.pink, 0, -tube * 0.55, 0); glaze.rotation.x = Math.PI / 2; glaze.scale.z = 0.55; g.add(glaze);
    const cols = ['#fff', '#ffe066', '#8fd3f0', '#b06cf2', '#9be3b0'];
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2, rr = r * 0.6 + (rand() - 0.5) * tube * 1.2;
      const sp = mesh(new THREE.CapsuleGeometry(0.025, 0.08, 2, 6), new THREE.MeshStandardMaterial({ color: cols[i % 5], roughness: 0.4 }), Math.cos(a) * rr, 0.02, Math.sin(a) * rr);
      sp.rotation.set(Math.PI / 2, 0, rand() * 3); g.add(sp);
    }
    shadows(g, true, true);
  }

  function linerPillar(x, n, base = 0, idx = 0) {
    const r = 0.95;
    const top = base + n * 0.62 + 0.14;
    solids.push({ x1: x - r * 0.9, x2: x + r * 0.9, y1: base - 1, y2: top, kind: 'pillar' });
    const p = add(makeLinerStack(r, n, idx)); p.position.set(x, base, 0);
  }

  function mixer(x, base = 0) {
    const s = { x1: x - 0.7, x2: x + 0.7, y1: base, y2: base + MIXER_H, kind: 'mixer', bouncy: true, squish: 0 };
    solids.push(s);
    const m = makeMixer(MIXER_H); m.group.position.set(x, base, 0); add(m.group);
    s.model = m; mixers.push(s);
  }

  function pebbles(cx, y, z, n, spread = 1.6) {
    const geo = sphere(0.22, 14); geo.scale(1, 0.45, 0.7);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.25 }), n);
    const cols = ['#e05bd0', '#c77dff', '#f3eaa0', '#b9a8d8', '#ff8fcf', '#e4f29a'].map(c => new THREE.Color(c));
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * spread;
      const h = Math.max(0, (1 - rr / spread)) * spread * 0.55;
      d.position.set(cx + Math.cos(a) * rr, y + rand() * h + 0.05, z + Math.sin(a) * rr * 0.6);
      d.rotation.set(rand() * 0.6, rand() * 6, rand() * 0.6); d.updateMatrix();
      im.setMatrixAt(i, d.matrix); im.setColorAt(i, cols[i % cols.length]);
    }
    im.castShadow = im.receiveShadow = true; add(im);
  }

  function lolli(x, y, z, h, r, i) { const l = add(makeLollipop(h, r, i)); l.position.set(x, y, z); }

  function cloud(x, y, z, s, col) {
    const g = add(new THREE.Group()); g.position.set(x, y, z);
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 1, emissive: col, emissiveIntensity: 0.35 });
    for (let i = 0; i < 6; i++) { const b = mesh(sphere(s * (0.5 + rand() * 0.5), 20), mat, (i - 2.5) * s * 0.6, rand() * s * 0.3, 0); b.scale.y = 0.7; g.add(b); }
  }

  function blobPath(cx, cy, rx, ry, k) {
    const pts = [];
    for (let i = 0; i < 48; i++) {
      const a = i / 48 * Math.PI * 2;
      const w = 1 + 0.1 * Math.sin(a * 3 + k) + 0.06 * Math.sin(a * 5 + k * 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * rx * w, cy + Math.sin(a) * ry * w));
    }
    return new THREE.Path(pts);
  }

  // =====================================================================
  //  OUTSIDE: frosting meadow in front of the giant cupcake house
  // =====================================================================
  ground(-48, 8, 0, ['mint', 'pink']);
  wall(-50, -47.5);
  // back meadow floor + hills
  const meadow = add(mesh(new THREE.BoxGeometry(80, 1, 40), M.mint, -20, -0.6, -23)); meadow.receiveShadow = true;
  [['#c8f3df', -40, -28, 9], ['#f7c6e6', -22, -32, 12], ['#d9c2ff', 2, -34, 13], ['#c8f3df', 18, -26, 8], ['#f7c6e6', -55, -30, 11]]
    .forEach(([c, x, z, r]) => { const h = add(mesh(sphere(r, 40), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), x, -1, z)); h.scale.y = 0.55; });
  for (let i = 0; i < 16; i++) lolli(-46 + i * 3.4 + rand() * 1.5, -0.1, -6 - rand() * 10, 2 + rand() * 3, 0.6 + rand() * 0.6, i);
  pebbles(-30, 0, -2.2, 40, 1.4); pebbles(-14, 0, -2.4, 30, 1.2);
  // tutorial bits
  cakeDisc(-30, 2.2, 1.6);
  mixer(-21);
  cakeDisc(-15, 3.8, 1.5);

  // ---- the giant cupcake house ----
  const house = add(new THREE.Group()); house.position.set(0, -0.2, -7.5);
  house.add(mesh(new THREE.CylinderGeometry(5.4, 4.4, 5.8, 56), M.linerHouse, 0, 2.9, 0));
  const cakeTop = mesh(sphere(5.6, 48), M.spongeS, 0, 5.8, 0); cakeTop.scale.y = 0.42; house.add(cakeTop);
  const fcols = ['#a64fd6', '#b862e2', '#c977ee', '#d88ff5', '#e6abfa'];
  for (let i = 0; i < 5; i++) {
    const t = mesh(new THREE.TorusGeometry(4.6 - i * 0.95, 1.15 - i * 0.12, 20, 56), new THREE.MeshStandardMaterial({ color: fcols[i], roughness: 0.3 }), 0, 6.9 + i * 1.25, 0);
    t.rotation.x = Math.PI / 2; t.rotation.z = i; house.add(t);
  }
  house.add(mesh(new THREE.ConeGeometry(0.9, 1.6, 24), new THREE.MeshStandardMaterial({ color: '#e6abfa', roughness: 0.3 }), 0, 12.6, 0));
  house.add(mesh(sphere(0.85, 28), M.cherry, 0, 13.9, 0));
  const stem = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), new THREE.MeshStandardMaterial({ color: '#4d8a3a' }), 0.3, 14.8, 0); stem.rotation.z = -0.4; house.add(stem);
  // door (arch) on the front of the liner
  const doorShape = new THREE.Shape(); doorShape.moveTo(-1.3, 0); doorShape.lineTo(1.3, 0); doorShape.lineTo(1.3, 2.2); doorShape.absarc(0, 2.2, 1.3, 0, Math.PI, false); doorShape.closePath();
  const door = mesh(new THREE.ExtrudeGeometry(doorShape, { depth: 0.4, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.1 }), M.maroon, 0, 0.2, 4.55); house.add(door);
  const frame = mesh(new THREE.TorusGeometry(1.45, 0.14, 10, 40, Math.PI), M.pink, 0, 2.4, 4.95); house.add(frame);
  for (const s of [-1, 1]) house.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.3, 12), M.pink, s * 1.45, 1.3, 4.95));
  const glow = mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshBasicMaterial({ color: '#ffd9a8', transparent: true, opacity: 0.5 }), 0, 1.6, 5.02); house.add(glow);
  shadows(house, true, true);
  // sign arrow
  const arrow = add(new THREE.Group());
  const arrowShape = new THREE.Shape(); arrowShape.moveTo(-0.5, 0.25); arrowShape.lineTo(0.1, 0.25); arrowShape.lineTo(0.1, 0.55); arrowShape.lineTo(0.6, 0); arrowShape.lineTo(0.1, -0.55); arrowShape.lineTo(0.1, -0.25); arrowShape.lineTo(-0.5, -0.25); arrowShape.closePath();
  const am = mesh(new THREE.ExtrudeGeometry(arrowShape, { depth: 0.15, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 }), new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffb000', emissiveIntensity: 0.4 }));
  am.rotation.z = -Math.PI / 2; arrow.add(am); arrow.position.set(0, 4.3, -2);
  updaters.push(t => { arrow.position.y = 4.3 + Math.sin(t * 4) * 0.25; });

  for (let i = 0; i < 12; i++) cloud(-60 + i * 9, 13 + rand() * 6, -30 - rand() * 8, 2 + rand() * 1.5, ['#ffffff', '#f6e6ff', '#e6fff5'][i % 3]);

  // =====================================================================
  //  INSIDE: the cake cave
  // =====================================================================
  const CX1 = 92, CX2 = 340;
  // cupcake wall we just came through (inside view of the liner)
  const backDoorWall = add(mesh(new THREE.BoxGeometry(10, 22, 2), M.linerHouse, 96, 8, -4.5));
  const insideDoor = add(mesh(new THREE.ExtrudeGeometry(doorShape, { depth: 0.3, bevelEnabled: false }), M.doorGlow, 99, 0, -3.4));
  insideDoor.scale.setScalar(1.1);
  wall(CX1, 96.5); wall(334, 340);

  // ground segments with gaps
  ground(96, 130); ground(134, 160);
  ground(160, 174, 1.5);
  ground(179, 214); ground(221, 255); ground(259, 300); ground(300, 336);

  // back floor of the cave (gives depth behind the play lane)
  const bf = add(mesh(new THREE.BoxGeometry(CX2 - CX1, 2, 12), M.spongeDark, (CX1 + CX2) / 2, -3, -9.5)); bf.receiveShadow = true;

  // big back walls with holes (sky + clouds peek through)
  function caveWall(z, depth, mat, holes, bottomFn) {
    const s = new THREE.Shape();
    s.moveTo(CX1, 26);
    for (let x = CX1; x <= CX2; x += 0.75) s.lineTo(x, bottomFn ? bottomFn(x) : -5);
    s.lineTo(CX2, 26); s.closePath();
    holes.forEach(h => s.holes.push(blobPath(...h)));
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.7, bevelSegments: 4, curveSegments: 16 });
    const m = add(new THREE.Mesh(geo, mat)); m.position.z = z; m.receiveShadow = true;
    return m;
  }
  const backHoles = [];
  for (let x = 104; x < 330; x += 13 + rand() * 6) backHoles.push([x, 6 + rand() * 5, 3 + rand() * 2.5, 2.5 + rand() * 2, rand() * 6]);
  caveWall(-24, 2, M.spongeLight, backHoles);
  const pillars = [118, 166, 207, 249, 290, 325];
  caveWall(-15, 3, M.sponge, [], x => {
    let y = 10.5 + 2 * Math.sin(x * 0.13) + 1 * Math.sin(x * 0.37);
    for (const p of pillars) { const d = Math.abs(x - p); if (d < 5) { const t = d / 5; y = Math.min(y, -5 + (y + 5) * t * t); } }
    return y;
  });
  caveWall(-7, 2.5, M.spongeDark, [], x => 13 + 1.8 * Math.sin(x * 0.21) + 1.2 * Math.sin(x * 0.53) - (Math.sin(x * 0.07) > 0.85 ? 3 : 0));
  // frosting ribbons hanging along the cave ceiling
  for (const [z, mat, off] of [[-4.2, M.purple, 0], [-4.0, M.lime, -0.5]]) {
    let pts = [];
    for (let x = CX1; x <= CX2; x += 1) {
      pts.push(new THREE.Vector3(x, 12.4 + off + 1.8 * Math.sin(x * 0.21) + 1.2 * Math.sin(x * 0.53) - (Math.sin(x * 0.07) > 0.85 ? 3 : 0), z));
    }
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.45, 10), mat));
  }
  // clouds far behind the holes
  for (let i = 0; i < 26; i++) cloud(CX1 + i * 10, 4 + rand() * 9, -34 - rand() * 6, 2.5 + rand() * 2, ['#ffffff', '#f3e3ff', '#dcfff0'][i % 3]);
  // decorations
  for (let i = 0; i < 30; i++) lolli(CX1 + 6 + i * 8 + rand() * 4, -2, -6 - rand() * 6, 2.5 + rand() * 3, 0.5 + rand() * 0.7, i);
  for (let i = 0; i < 12; i++) { const l = add(makeLinerStack(1 + rand() * 0.6, 2 + Math.floor(rand() * 3), i)); l.position.set(CX1 + 10 + i * 20 + rand() * 6, -2, -5 - rand() * 3); }
  [108, 140, 186, 226, 268, 306].forEach(x => pebbles(x, 0, -2.3, 36, 1.4));
  [124, 170, 214, 262, 316].forEach(x => pebbles(x, -1.6, 4.2, 40, 2.2));

  // ---- platforms ----
  cakeDisc(110, 2.2, 1.6); donut(116, 4.2, 1.4);
  mixer(127);
  linerPillar(140, 3);
  cakeDisc(146, 3.6, 1.8); donut(152, 5.8, 1.5);
  cakeDisc(168, 4.6, 1.6);
  donut(176.5, 2.6, 1.4);
  donut(186, 2.6, 1.4); cakeDisc(192, 4.8, 1.8);
  linerPillar(200, 3);
  mixer(210);
  donut(217.5, 2.4, 1.6);
  cakeDisc(230, 3, 1.8); cakeDisc(236.5, 5.8, 1.8);
  linerPillar(245, 3);
  mixer(252);
  donut(257, 2.6, 1.4);
  cakeDisc(270, 2.8, 1.6); cakeDisc(277, 5.2, 1.6);
  cakeDisc(290, 3.2, 1.8);
  mixer(297);

  // ---- exit portal ----
  const portal = add(new THREE.Group()); portal.position.set(326, 3.2, -0.5);
  ['#ff6fb5', '#ffb347', '#ffe066', '#9be3b0', '#8fd3f0', '#b06cf2'].forEach((c, i) => {
    const t = mesh(new THREE.TorusGeometry(2.9 - i * 0.22, 0.13, 12, 60), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, roughness: 0.3 }));
    portal.add(t);
  });
  const disc = mesh(new THREE.CircleGeometry(1.75, 48), M.portal, 0, 0, -0.05); portal.add(disc);
  updaters.push((t) => { disc.rotation.z = -t * 1.5; portal.scale.setScalar(1 + Math.sin(t * 3) * 0.03); });

  // ---- spawn lists ----
  const bears = [[122, 0], [146, 3.6], [168, 4.6], [192, 4.8], [226, 0], [236.5, 5.8], [264, 0], [277, 5.2], [290, 3.2], [312, 0]];
  const bees = [[136, 5.5], [181, 6.5], [212, 6.5], [250, 7], [284, 7.5], [318, 6]];
  const powerups = [
    { type: 'heart', x: 116, y: 5.6 }, { type: 'wings', x: 152, y: 7.2 }, { type: 'heart', x: 200, y: 3.4 },
    { type: 'wings', x: 217.5, y: 3.8 }, { type: 'star', x: 270, y: 4.2 }, { type: 'heart', x: 303, y: 1 },
    { type: 'heart', x: -15, y: 5 },
  ];
  const cupcakes = [[103, 0], [104.2, 0], [105.4, 0], [158, 0], [182, 0], [223, 0], [261, 0], [-34, 0]];
  const hints = [
    { x: -45, text: 'Welcome to the Candy Meadow! 🍭 Walk right →' },
    { x: -32, text: 'Jump on the cake platforms!' },
    { x: -24, text: 'Land on a MIXER for a super bounce! 🌀' },
    { x: -8, text: 'Walk into the cupcake door to enter the Cake Cave! 🧁' },
    { x: 101, text: 'Pick up cupcakes, then press your CATCH/THROW button to throw!' },
    { x: 114, text: 'Gummy bears throw cupcakes — press CATCH/THROW just before one hits you to catch it!' },
    { x: 121, text: 'Feed them a cupcake and they go POP! 💥' },
    { x: 133, text: 'Bounce on candy bees from above, or throw a cupcake at them 🐝' },
    { x: 150, text: 'Grab the wings — hold JUMP to fly! 🪽' },
    { x: 268, text: 'Sparkle Star = super power for a while! ⭐' },
    { x: 318, text: 'The rainbow portal! Jump in! 🌈' },
  ];

  return {
    solids, mixers, bears, bees, powerups, cupcakes, hints,
    zones: {
      outside: { camMin: -35, camMax: -6, spawn: -44 },
      cave: { camMin: 107, camMax: 323, spawn: 100 },
    },
    doorX: 0, exitX: 326,
    update(t, dt) {
      updaters.forEach(f => f(t, dt));
      for (const m of mixers) {
        m.squish = Math.max(0, m.squish - dt * 3);
        m.model.head.scale.y = 1 - Math.sin(m.squish * Math.PI) * 0.35;
        m.model.head.position.y = MIXER_H - 0.35 - Math.sin(m.squish * Math.PI) * 0.15;
        m.model.whisk.rotation.y += dt * 18;
      }
    },
  };
}
