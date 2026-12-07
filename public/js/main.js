// 🧁 Cupcake Cave Adventure — 2.5D co-op candy platformer (Three.js)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { initMaterials, makeBunny, makeGummy, makeBee, makeCupcake, makePowerup, canvasTex, rand } from './models.js';
import { buildWorld } from './world.js';
import { pollInput, pressed, endFrame, SCHEMES } from './input.js';
import * as audio from './audio.js';
import * as hud from './hud.js';

// ---------- tuning ----------
const GRAV = 32, JUMP_V = 13.5, BOUNCE_V = 20, RUN = 6.5, PW = 0.8, PH = 1.3, MAX_HP = hud.MAX_HP;
const SHOT_G = 18, MAX_AMMO = 3, START_LIVES = 5;
const DEFS = [
  { name: 'Berry', color: '#ff5fa8', accent: '#ffe0ef', bow: '#ffe066', joinKey: 'W' },
  { name: 'Minty', color: '#35cfd6', accent: '#dcfdff', bow: '#ff6fb5', joinKey: '↑' },
  { name: 'Plum', color: '#a66cf2', accent: '#f1e6ff', bow: '#8fe8c8', joinKey: 'I' },
];
const BEAR_COLORS = ['#ff3b5c', '#ff8a2a', '#3fcf78', '#c13bff'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- renderer / scene ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
scene.background = canvasTex(4, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#bff0dc'); gr.addColorStop(0.35, '#e9f7f0'); gr.addColorStop(0.6, '#f3dcf3'); gr.addColorStop(1, '#f7cde6');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
scene.fog = new THREE.Fog('#f3e1f0', 38, 95);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 250);
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
});

scene.add(new THREE.HemisphereLight('#fff3fb', '#f2c08a', 1.3));
const sun = new THREE.DirectionalLight('#fff4e6', 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -10, near: 1, far: 70 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);

initMaterials();
const world = buildWorld(scene);
const dyn = new THREE.Group(); scene.add(dyn);

// ---------- confetti particles ----------
const CONF_N = 800;
const conf = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.03), new THREE.MeshStandardMaterial({ roughness: 0.4 }), CONF_N);
conf.instanceMatrix.setUsage(THREE.DynamicDrawUsage); conf.frustumCulled = false; scene.add(conf);
const cps = Array.from({ length: CONF_N }, () => ({ life: 0 }));
const tmpC = new THREE.Color(), dummy = new THREE.Object3D();
for (let i = 0; i < CONF_N; i++) conf.setColorAt(i, tmpC.set('#fff'));
let confIdx = 0;
const PARTY = ['#ff6fb5', '#ffe066', '#8ee8ff', '#c58cff', '#9be3b0', '#ffffff'];
function burst(x, y, n, colors = PARTY, speed = 6, z = 0.5) {
  for (let k = 0; k < n; k++) {
    const i = confIdx; confIdx = (confIdx + 1) % CONF_N;
    const a = rand() * Math.PI * 2, s = speed * (0.3 + rand());
    Object.assign(cps[i], { life: 0.7 + rand() * 0.8, x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s + speed * 0.5, vz: (rand() - 0.5) * speed, rx: rand() * 6, ry: rand() * 6 });
    conf.setColorAt(i, tmpC.set(colors[k % colors.length]));
  }
  conf.instanceColor.needsUpdate = true;
}
function updateConfetti(dt) {
  for (let i = 0; i < CONF_N; i++) {
    const c = cps[i];
    if (c.life > 0) {
      c.life -= dt; c.vy -= 14 * dt; c.vx *= 0.985; c.vz *= 0.985;
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += dt * 9; c.ry += dt * 7;
      dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.rx, c.ry, 0); dummy.scale.setScalar(Math.min(1, c.life * 3));
    } else dummy.scale.setScalar(0);
    dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix);
  }
  conf.instanceMatrix.needsUpdate = true;
}

// ---------- game state ----------
window.__log = [];
const LOG = (...a) => { if (window.__log.length < 40) window.__log.push(a.join(' ')); };
let state = 'title', zone = 'outside', time = 0, enterT = 0;
let players = [], bears = [], bees = [], shots = [], powers = [], score = 0, lives = START_LIVES;
const joined = [true, false, false];
const shownHints = new Set();
const cam = { x: -10, y: 2, z: 18, halfW: 11 };

// ---------- title screen ----------
const slotsBox = document.getElementById('slots');
DEFS.forEach((d, i) => {
  const el = document.createElement('div'); el.className = 'slot'; el.style.setProperty('--c', d.color);
  el.innerHTML = `<canvas width="96" height="96"></canvas><b>${d.name}</b><small>Player ${i + 1}: ${SCHEMES[i].label}<br>or Gamepad ${i + 1}</small><div class="state"></div>`;
  hud.drawPortrait(el.querySelector('canvas'), d.color, d.accent, d.bow);
  slotsBox.appendChild(el);
});
const preview = new THREE.Group(); scene.add(preview);
function refreshSlots() {
  [...slotsBox.children].forEach((el, i) => {
    el.classList.toggle('joined', joined[i]);
    el.querySelector('.state').textContent = joined[i] ? '✔ Ready!' : `Press ${DEFS[i].joinKey} to join`;
  });
  preview.clear();
  DEFS.forEach((d, i) => {
    if (!joined[i]) return;
    const b = makeBunny(d.color, d.accent, d.bow); b.group.position.set(-5.5 + i * 1.6, 0, 1); b.group.userData.ph = i;
    b.group.rotation.y = 0.3; preview.add(b.group);
  });
}
refreshSlots();

function toTitle() {
  state = 'title'; dyn.clear(); players = []; bears = []; bees = []; shots = []; powers = [];
  zone = 'outside';
  hud.show('hud', false); hud.show('msg', false); hud.show('title', true); preview.visible = true;
}

// ---------- spawning ----------
function createPlayer(i, x) {
  const d = DEFS[i];
  const m = makeBunny(d.color, d.accent, d.bow); dyn.add(m.group);
  return { i, def: d, m, x, y: 0, prevY: 0, vx: 0, vy: 0, facing: 1, onGround: true, coyote: 0, jumpBuf: 0, hp: MAX_HP, ammo: 0,
    catchT: 0, catchCd: 0, fly: 0, star: 0, invuln: 0, down: 0, out: false, safeX: x, safeY: 0, squash: 0, walk: 0, turn: 0.75 };
}
function spawnShot(x, y, vx, vy, friendly, rest = 0) {
  const m = makeCupcake(); m.position.set(x, y, 0); dyn.add(m);
  const s = { m, x, y, vx, vy, friendly, rest, age: 0, dead: false };
  shots.push(s); return s;
}
function removeShot(s) { s.dead = true; dyn.remove(s.m); }

function startGame() {
  if (!joined.some(Boolean)) joined[0] = true;
  dyn.clear(); preview.visible = false;
  score = 0; lives = START_LIVES; zone = 'outside'; shownHints.clear();
  players = DEFS.map((d, i) => joined[i] ? createPlayer(i, world.zones.outside.spawn + i * 1.3) : null).filter(Boolean);
  bears = world.bears.map(([x, y], i) => {
    const m = makeGummy(BEAR_COLORS[i % BEAR_COLORS.length]); m.group.position.set(x, y, 0); dyn.add(m.group);
    return { m, x, y, throwT: 1.5 + rand() * 2, wind: 0, eat: 0, dead: false, face: -1, turn: -0.6, ph: rand() * 6, heldT: 0, squash: 0 };
  });
  bees = world.bees.map(([x, y]) => {
    const m = makeBee(); m.group.position.set(x, y, 0); dyn.add(m.group);
    return { m, hx: x, hy: y, x, y, state: 'hover', cd: 2 + rand() * 2, ph: rand() * 6, t: 0, dir: -1, dead: false, tx: 0, ty: 0 };
  });
  powers = world.powerups.map(u => { const g = makePowerup(u.type); g.position.set(u.x, u.y, 0); dyn.add(g); return { ...u, g, taken: false }; });
  shots = [];
  world.cupcakes.forEach(([x, y]) => spawnShot(x, y, 0, 0, false, Infinity));
  cam.x = world.zones.outside.camMin; cam.y = 0; cam.z = 17;
  hud.buildHud(players);
  hud.show('hud', true); hud.show('title', false); hud.show('msg', false);
  state = 'play';
  audio.sfx.power();
}

// ---------- damage / KO ----------
const active = () => players.filter(p => !p.out && p.down <= 0);
function damage(p, n, fromX, force = false) {
  if (p.down > 0 || p.out) return;
  if (!force && (p.invuln > 0 || p.star > 0)) return;
  p.hp -= n; p.invuln = 1.4;
  p.vy = 8; p.vx = (p.x < fromX ? -1 : 1) * 7; p.fly = 0;
  audio.sfx.hurt(); burst(p.x, p.y + 0.8, 12, ['#ffffff', p.def.color], 5);
  if (p.hp <= 0) knockOut(p);
}
function knockOut(p) {
  p.hp = 0; p.ammo = 0; p.fly = 0; p.star = 0; audio.sfx.ko();
  if (lives > 0) { lives--; p.down = 3; }
  else { p.out = true; p.down = 3; }
  if (players.every(q => q.out)) setTimeout(() => { if (state === 'play') gameOver(); }, 1500);
}
function respawn(p) {
  const buddy = active().find(q => q !== p);
  if (buddy) { p.x = buddy.x; p.y = buddy.y + 2.5; } else { p.x = p.safeX; p.y = p.safeY + 1.5; }
  p.vx = 0; p.vy = 0; p.hp = MAX_HP; p.invuln = 2; p.down = 0;
  p.m.group.rotation.z = 0; p.m.group.scale.setScalar(1);
  burst(p.x, p.y + 0.8, 25, PARTY, 6);
}
function gameOver() {
  state = 'over';
  hud.message('Oh no!', ['The gummies got everyone this time.', `Score: ★ ${score}`, '', 'Press ENTER to try again']);
}
function win() {
  state = 'win'; audio.sfx.win();
  for (let i = 0; i < 6; i++) setTimeout(() => burst(world.exitX + (rand() - 0.5) * 4, 3 + rand() * 3, 60, PARTY, 9), i * 250);
  const team = players.map(p => p.def.name).join(' & ');
  hud.message('You did it! 🎉', [`${team} made it through the Cake Cave!`, `Score: ★ ${score}`, '', 'Press ENTER to play again']);
}

// ---------- player update ----------
function updatePlayer(p, inp, dt) {
  if (p.out) return;
  if (p.down > 0) {
    p.down -= dt;
    if (p.down <= 0 && !p.out) respawn(p);
    return;
  }
  p.prevY = p.y;
  const dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  if (dir) { p.vx += dir * (p.onGround ? 60 : 38) * dt; p.facing = dir; }
  else { const f = (p.onGround ? 40 : 8) * dt; p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), f); }
  p.vx = clamp(p.vx, -RUN, RUN);

  p.coyote = p.onGround ? 0.1 : p.coyote - dt;
  p.jumpBuf = inp.jumpPressed ? 0.13 : p.jumpBuf - dt;
  if (p.fly > 0) {
    p.fly -= dt;
    if (inp.jump) p.vy = Math.min(p.vy + 45 * dt, 7); else p.vy = Math.max(p.vy - 16 * dt, -2.2);
    if (rand() < 0.4) burst(p.x - p.facing * 0.3, p.y + 0.6, 1, ['#ffffff', '#dff6ff'], 1.5);
    if (inp.jumpPressed && p.onGround) p.vy = JUMP_V * 0.7;
  } else {
    if (p.jumpBuf > 0 && p.coyote > 0) {
      p.vy = JUMP_V; p.jumpBuf = 0; p.coyote = 0; p.squash = -0.25; audio.sfx.jump();
    }
    if (!inp.jump && p.vy > 4) p.vy -= GRAV * 1.6 * dt; // let go early = short hop
    p.vy -= GRAV * dt;
  }
  p.vy = Math.max(p.vy, -22);

  // horizontal move + collide
  p.x += p.vx * dt;
  p.x = clamp(p.x, cam.x - cam.halfW + 0.6, cam.x + cam.halfW - 0.6);
  for (const s of world.solids) {
    if (s.oneway) continue;
    if (p.x - PW / 2 < s.x2 && p.x + PW / 2 > s.x1 && p.y < s.y2 - 0.02 && p.y + PH > s.y1) {
      if (p.x < (s.x1 + s.x2) / 2) p.x = s.x1 - PW / 2; else p.x = s.x2 + PW / 2;
      p.vx = 0;
    }
  }
  // vertical move + collide
  const wasGround = p.onGround;
  p.y += p.vy * dt; p.onGround = false;
  for (const s of world.solids) {
    if (!(p.x - PW / 2 < s.x2 && p.x + PW / 2 > s.x1)) continue;
    if (s.oneway) {
      if (p.vy <= 0 && p.prevY >= s.y2 - 0.05 && p.y < s.y2) land(p, s, wasGround);
      continue;
    }
    if (p.y < s.y2 && p.y + PH > s.y1) {
      if (p.vy <= 0 && p.prevY >= s.y2 - 0.3) {
        if (s.bouncy) {
          p.y = s.y2; p.vy = BOUNCE_V; s.squish = 1; p.squash = -0.35;
          audio.sfx.boing(); burst(p.x, p.y, 14, ['#ff9ad5', '#ffffff', '#c58cff'], 4);
        } else land(p, s, wasGround);
      } else if (p.vy > 0) { p.y = s.y1 - PH; p.vy = 0; }
    }
  }
  // fell in a pit
  if (p.y < -10) {
    LOG('pit', p.i, p.x.toFixed(2), p.y.toFixed(2), time.toFixed(2));
    damage(p, 2, p.x, true);
    if (p.down <= 0) { p.x = p.safeX; p.y = p.safeY + 0.5; p.vx = p.vy = 0; p.invuln = 1.5; }
  }

  p.invuln = Math.max(0, p.invuln - dt);
  p.star = Math.max(0, p.star - dt);
  p.catchT = Math.max(0, p.catchT - dt);
  p.catchCd = Math.max(0, p.catchCd - dt);
  p.squash *= Math.pow(0.0005, dt);

  // catch / throw
  if (inp.actionPressed) {
    if (p.ammo > 0) {
      p.ammo--;
      spawnShot(p.x + p.facing * 0.6, p.y + 0.7, p.facing * 13 + p.vx * 0.3, 4.5, true);
      audio.sfx.throw(); p.squash = 0.15;
    } else if (p.catchCd <= 0) { p.catchT = 0.45; p.catchCd = 0.6; audio.sfx.whoosh(); }
  }

  // power-ups
  for (const u of powers) {
    if (u.taken) continue;
    if (Math.hypot(u.x - p.x, u.y - (p.y + 0.65)) < 1.1) {
      u.taken = true; dyn.remove(u.g); audio.sfx.power(); score += 50;
      burst(u.x, u.y, 30, ['#ffffff', '#ffe066', '#ff9ad5', '#8ee8ff'], 6);
      if (u.type === 'wings') { p.fly = 8; hud.toast(`${p.def.name} got WINGS! Hold JUMP to fly 🪽`); }
      LOG('power', u.type, u.x, u.y, p.i, p.x.toFixed(2), p.y.toFixed(2));
      if (u.type === 'star') { p.star = 9; hud.toast(`${p.def.name} is SPARKLING! Touch the baddies! ⭐`); }
      if (u.type === 'heart') p.hp = Math.min(MAX_HP, p.hp + 4);
    }
  }
}
function land(p, s, wasGround) {
  p.y = s.y2; p.vy = 0; p.onGround = true;
  if (!wasGround) { p.squash = 0.3; audio.sfx.land(); burst(p.x, p.y + 0.05, 5, ['#fff3da', '#ffffff'], 2); }
  if (s.kind === 'ground' && p.x > s.x1 + 1 && p.x < s.x2 - 1) { p.safeX = p.x; p.safeY = s.y2; }
}

// ---------- enemies ----------
function nearestPlayer(x, y) {
  let best = null, bd = Infinity;
  for (const p of active()) { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = p; } }
  return best;
}
function feedBear(b) { b.eat = 1.3; audio.sfx.munch(); burst(b.x, b.y + 1.9, 10, ['#ff9ad5', '#fff3da'], 3); }
function popBee(e) { e.dead = true; dyn.remove(e.m.group); audio.sfx.pop(); score += 75; burst(e.x, e.y, 30, ['#ffd84a', '#3a2340', '#ffffff', '#ff9ad5'], 7); }

function updateBears(dt) {
  for (const b of bears) {
    if (b.dead) continue;
    if (b.eat > 0) {
      b.eat -= dt;
      if (b.eat <= 0) {
        b.dead = true; dyn.remove(b.m.group); score += 100; audio.sfx.pop();
        burst(b.x, b.y + 1.2, 70, PARTY, 9);
      }
      continue;
    }
    const p = nearestPlayer(b.x, b.y);
    if (!p) continue;
    const dx = p.x - b.x;
    b.face = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) < 15 && Math.abs(p.y - b.y) < 10 && Math.abs(b.x - cam.x) < cam.halfW + 2) b.throwT -= dt;
    if (b.throwT <= 0 && b.wind <= 0) b.wind = 0.45;
    if (b.wind > 0) {
      b.wind -= dt;
      if (b.wind <= 0) {
        const sx = b.x + b.face * 0.7, sy = b.y + 1.9;
        const tx = p.x + p.vx * 0.25, ty = p.y + 0.5;
        const t = clamp(Math.abs(tx - sx) / 8, 0.6, 1.3);
        spawnShot(sx, sy, (tx - sx) / t, (ty - sy) / t + 0.5 * SHOT_G * t, false);
        b.throwT = 2 + rand() * 1.4; b.heldT = 0.7; audio.sfx.throw();
      }
    }
    b.heldT = Math.max(0, b.heldT - dt);
    // touching players
    for (const q of active()) {
      if (Math.abs(q.x - b.x) < 0.95 && q.y < b.y + 2.1 && q.y + PH > b.y) {
        if (q.star > 0) { feedBear(b); break; }
        if (q.vy < 0 && q.prevY >= b.y + 1.7) { q.vy = 12; q.y = b.y + 2.1; b.squash = 1; audio.sfx.boing(); }
        else damage(q, 1, b.x);
      }
    }
    b.squash = Math.max(0, b.squash - dt * 3);
  }
}

function updateBees(dt) {
  for (const e of bees) {
    if (e.dead) continue;
    e.t += dt;
    const p = nearestPlayer(e.x, e.y);
    if (e.state === 'hover') {
      const nx = e.hx + Math.sin(e.t * 1.2 + e.ph) * 2.2, ny = e.hy + Math.sin(e.t * 2.3 + e.ph) * 0.5;
      e.dir = nx >= e.x ? 1 : -1; e.x = nx; e.y = ny;
      e.cd -= dt;
      if (p && e.cd <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < 10) { e.state = 'dive'; e.tx = p.x; e.ty = p.y + 0.6; e.diveT = 1.4; }
    } else if (e.state === 'dive') {
      const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy) || 1;
      e.x += dx / d * 9 * dt; e.y += dy / d * 9 * dt; e.dir = dx >= 0 ? 1 : -1;
      e.diveT -= dt;
      if (e.diveT <= 0 || d < 0.3) e.state = 'return';
    } else {
      const nx = e.hx + Math.sin(e.t * 1.2 + e.ph) * 2.2, ny = e.hy + Math.sin(e.t * 2.3 + e.ph) * 0.5;
      const dx = nx - e.x, dy = ny - e.y, d = Math.hypot(dx, dy) || 1;
      e.x += dx / d * 4 * dt; e.y += dy / d * 4 * dt; e.dir = dx >= 0 ? 1 : -1;
      if (d < 0.3) { e.state = 'hover'; e.cd = 3 + rand() * 2; }
    }
    for (const q of active()) {
      if (Math.abs(q.x - e.x) < 0.8 && q.y < e.y + 0.4 && q.y + PH > e.y - 0.4) {
        if (q.star > 0 || (q.vy < 0 && q.prevY > e.y)) { popBee(e); q.vy = Math.max(q.vy, 12); break; }
        damage(q, 2, e.x);
      }
    }
  }
}

function updateShots(dt) {
  for (const s of shots) {
    if (s.dead) continue;
    if (s.rest > 0) {
      s.rest -= dt;
      if (s.rest <= 0) { removeShot(s); continue; }
      for (const p of active()) {
        if (p.ammo < MAX_AMMO && Math.abs(p.x - s.x) < 0.8 && s.y > p.y - 0.6 && s.y < p.y + PH) {
          p.ammo++; audio.sfx.pickup(); burst(s.x, s.y + 0.4, 8, ['#ffe066', '#ffffff'], 3); removeShot(s); break;
        }
      }
      continue;
    }
    s.age += dt;
    const py = s.y;
    s.vy -= SHOT_G * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    const cy = s.y + 0.3;
    if (s.friendly) {
      for (const b of bears) {
        if (!b.dead && b.eat <= 0 && Math.abs(s.x - b.x) < 0.8 && cy > b.y && cy < b.y + 2.2) { feedBear(b); removeShot(s); break; }
      }
      if (!s.dead) for (const e of bees) {
        if (!e.dead && Math.hypot(s.x - e.x, cy - e.y) < 0.85) { popBee(e); removeShot(s); break; }
      }
    } else {
      for (const p of active()) {
        const dx = s.x - p.x, dy = cy - (p.y + 0.65), d2 = dx * dx + dy * dy;
        if (p.catchT > 0 && d2 < 1.6 * 1.6) {
          if (p.ammo < MAX_AMMO) p.ammo++;
          score += 10; audio.sfx.catch(); burst(s.x, cy, 12, ['#ffe066', '#ffffff', '#ff9ad5'], 4);
          removeShot(s); break;
        }
        if (d2 < 0.6) { damage(p, 1, s.x); burst(s.x, cy, 14, ['#ff9ad5', '#fff3da', '#c58cff'], 4); removeShot(s); break; }
      }
    }
    if (s.dead) continue;
    for (const so of world.solids) {
      if (s.x > so.x1 && s.x < so.x2 && s.y < so.y2 && s.y > so.y1) {
        if (s.vy < 0 && py >= so.y2 - 0.05) { s.y = so.y2; s.vx = s.vy = 0; s.rest = 6; }
        else if (!so.oneway) { audio.sfx.splat(); burst(s.x, cy, 10, ['#ff9ad5', '#fff3da', '#c58cff'], 3); removeShot(s); }
        break;
      }
    }
    if (!s.dead && (s.y < -14 || s.age > 8)) removeShot(s);
  }
  shots = shots.filter(s => !s.dead);
}

// ---------- camera ----------
function updateCamera(dt, snap = false) {
  const list = active().length ? active() : players.filter(p => !p.out);
  if (!list.length) return;
  let minX = Infinity, maxX = -Infinity, sy = 0;
  for (const p of list) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); sy += p.y; }
  const z = world.zones[zone];
  const tz = clamp(17 + Math.max(0, maxX - minX - 12) * 0.7, 17, 26);
  const tx = clamp((minX + maxX) / 2 + 1.5, z.camMin, z.camMax);
  const ty = clamp(sy / list.length - 0.5, 0, 8);
  const k = snap ? 1 : Math.min(1, dt * 4);
  cam.x += (tx - cam.x) * k; cam.z += (tz - cam.z) * k;
  cam.y += (ty - cam.y) * (snap ? 1 : Math.min(1, dt * 2.5));
  applyCamera();
}
function applyCamera() {
  camera.position.set(cam.x, cam.y + 4.2, cam.z);
  camera.lookAt(cam.x, cam.y + 2.3, 0);
  cam.halfW = cam.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
  sun.position.set(cam.x + 10, 24, 16); sun.target.position.set(cam.x, 0, 0);
}

// ---------- entering the cupcake ----------
function updateEntering(dt) {
  enterT += dt;
  if (enterT < 1.3) {
    for (const p of players) {
      if (p.out) continue;
      p.x += (world.doorX + (p.i - 1) * 0.5 - p.x) * Math.min(1, dt * 3);
      p.walk += dt * 10;
      p.m.group.position.set(p.x, p.y, -enterT * 2.6);
      p.m.group.rotation.y += (Math.PI - p.m.group.rotation.y) * Math.min(1, dt * 6);
      p.m.rig.position.y = Math.abs(Math.sin(p.walk)) * 0.12;
    }
    cam.x += (world.doorX - cam.x) * Math.min(1, dt * 2.5);
    cam.z += (9 - cam.z) * Math.min(1, dt * 1.8);
    cam.y += (0 - cam.y) * Math.min(1, dt * 2);
    applyCamera();
    hud.setFade(clamp((enterT - 0.55) / 0.7, 0, 1));
  } else {
    if (zone === 'outside') {
      zone = 'cave';
      players.forEach((p, k) => {
        if (p.out) return;
        Object.assign(p, { x: world.zones.cave.spawn + k * 1.3, y: 0, vx: 0, vy: 0, down: 0, safeX: world.zones.cave.spawn, safeY: 0, facing: 1, turn: 0.75 });
        if (p.hp <= 0) p.hp = MAX_HP;
        p.m.group.position.z = 0; p.m.group.rotation.set(0, 0.75, 0);
      });
      cam.x = world.zones.cave.camMin; cam.z = 17; cam.y = 0;
      updateCamera(0, true);
    }
    hud.setFade(clamp(1 - (enterT - 1.3) / 0.7, 0, 1));
    if (enterT >= 2) { state = 'play'; hud.setFade(0); hud.toast('Welcome to the Cake Cave! 🍰'); }
  }
}

// ---------- animation ----------
function animatePlayer(p, dt) {
  const m = p.m, g = m.group;
  if (p.out && p.down <= 0) { g.visible = false; return; }
  if (p.down > 0) {
    g.visible = true; g.position.set(p.x, p.y + (3 - p.down) * 1.3, 0.5);
    g.rotation.z += dt * 10; g.scale.setScalar(Math.max(0.05, p.down / 3));
    return;
  }
  g.position.set(p.x, p.y, 0);
  p.turn += (p.facing * 0.75 - p.turn) * Math.min(1, dt * 12);
  g.rotation.set(0, p.turn, 0);
  const sq = p.squash;
  m.rig.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
  const moving = p.onGround && Math.abs(p.vx) > 0.5;
  if (moving) p.walk += dt * Math.abs(p.vx) * 2.4;
  m.rig.position.y = moving ? Math.abs(Math.sin(p.walk)) * 0.14 : Math.sin(time * 3 + p.i) * 0.015;
  m.feet[0].position.z = 0.1 + (moving ? Math.sin(p.walk) * 0.18 : 0);
  m.feet[1].position.z = 0.1 - (moving ? Math.sin(p.walk) * 0.18 : 0);
  const earTilt = p.onGround ? (moving ? -0.25 : 0.05 * Math.sin(time * 2)) : clamp(-p.vy * 0.05, -0.7, 0.6);
  m.ears.forEach((e, k) => { e.rotation.x += (earTilt - e.rotation.x) * Math.min(1, dt * 10); e.rotation.z = (k ? -1 : 1) * (0.18 + Math.sin(time * 4 + k) * 0.03); });
  m.head.rotation.z = moving ? Math.sin(p.walk) * 0.06 : 0;
  m.held.visible = p.ammo > 0;
  m.arms.forEach(a => (a.position.z = p.ammo > 0 || p.catchT > 0 ? 0.3 : 0.08));
  m.bubble.visible = p.catchT > 0;
  if (p.catchT > 0) { m.bubble.scale.setScalar(0.6 + (0.45 - p.catchT) * 1.5); m.bubble.material.opacity = p.catchT * 0.8; }
  m.wings.visible = p.fly > 0;
  if (p.fly > 0) m.wings.children.forEach((w, k) => (w.rotation.y = (k ? 1 : -1) * (0.3 + Math.sin(time * 28) * 0.5)));
  m.body.material.emissive.setHSL((time * 1.5) % 1, 1, 0.5);
  m.body.material.emissiveIntensity = p.star > 0 ? 0.45 : 0;
  g.visible = !(p.invuln > 0 && Math.floor(time * 14) % 2);
  g.rotation.z = 0; g.scale.setScalar(1);
}

function animateEnemies(dt) {
  for (const b of bears) {
    if (b.dead) continue;
    const m = b.m;
    m.group.position.set(b.x, b.y, 0);
    b.turn += (b.face * 0.6 - b.turn) * Math.min(1, dt * 6); m.group.rotation.y = b.turn;
    if (b.eat > 0) {
      const k = 1.3 - b.eat, s = 1 + k * 0.35;
      m.rig.scale.set(s + Math.sin(time * 30) * 0.05, s - Math.sin(time * 30) * 0.05, s);
      m.mouth.rotation.z = Math.PI; m.mouth.scale.set(1.6, 1.6 + Math.abs(Math.sin(time * 20)), 1);
      m.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * -0.6));
      m.held.visible = false;
      m.brows.forEach((br, i) => (br.rotation.z = (i ? 1 : -1) * 0.3));
      continue;
    }
    const bob = Math.sin(time * 3 + b.ph) * 0.03 - Math.sin(b.squash * Math.PI) * 0.25;
    m.rig.scale.set(1 - bob * 0.5, 1 + bob, 1 - bob * 0.5);
    const arm = m.arms[1];
    const targetArm = b.wind > 0 ? 2.4 : (b.heldT > 0.45 ? -1.2 : 0.35 + Math.sin(time * 2 + b.ph) * 0.1);
    arm.rotation.z += (targetArm - arm.rotation.z) * Math.min(1, dt * 14);
    m.arms[0].rotation.z = -0.35 - Math.sin(time * 2 + b.ph) * 0.1;
    m.held.visible = b.heldT <= 0;
    m.head.rotation.z = Math.sin(time * 1.5 + b.ph) * 0.08;
  }
  for (const e of bees) {
    if (e.dead) continue;
    e.m.group.position.set(e.x, e.y, 0);
    e.m.group.rotation.y = e.dir > 0 ? -0.5 : Math.PI + 0.5;
    e.m.group.rotation.z = e.state === 'dive' ? -0.3 : Math.sin(time * 3 + e.ph) * 0.1;
    e.m.wings.forEach((w, k) => (w.rotation.x = (k ? 1 : -1) * Math.sin(time * 45) * 0.7));
  }
  for (const u of powers) if (!u.taken) { u.g.rotation.y = time * 2; u.g.position.y = u.y + Math.sin(time * 3 + u.x) * 0.2; }
  for (const s of shots) {
    if (s.rest > 0) {
      s.m.position.set(s.x, s.y, 0); s.m.rotation.set(0, time * 1.5, 0);
      s.m.visible = s.rest > 1.5 || Math.floor(time * 10) % 2 === 0;
    } else { s.m.position.set(s.x, s.y, 0); s.m.rotation.z += dt * (s.friendly ? -10 : 10); }
  }
}

// ---------- hints ----------
function checkHints() {
  const lead = Math.max(...active().map(p => p.x), -Infinity);
  for (let i = 0; i < world.hints.length; i++) {
    const h = world.hints[i];
    if (!shownHints.has(i) && lead >= h.x && lead < h.x + 12) { shownHints.add(i); hud.toast(h.text); }
  }
}

// ---------- main loop ----------
let audioStarted = false;
addEventListener('keydown', () => { audio.init(); if (!audioStarted) { audioStarted = true; audio.startMusic(); } });

let last = performance.now();
function frame() {
  const now = performance.now();
  step(clamp((now - last) / 1000, 0, 0.033)); last = now;
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
function step(dt) {
  time += dt;
  const inputs = pollInput();
  if (inputs.some(i => i.jumpPressed || i.actionPressed || i.startPressed)) { audio.init(); if (!audioStarted) { audioStarted = true; audio.startMusic(); } }
  if (pressed('KeyM')) hud.toast(audio.toggleMusic() ? 'Music on 🎵' : 'Music off', 1500);
  const startKey = pressed('Enter') || inputs.some(i => i.startPressed);

  if (state === 'title') {
    inputs.forEach((inp, i) => { if (inp.jumpPressed) { joined[i] = !joined[i]; refreshSlots(); audio.sfx.pickup(); } });
    if (startKey) startGame();
    camera.position.set(-4 + Math.sin(time * 0.25) * 4, 4 + Math.sin(time * 0.3) * 0.5, 17);
    camera.lookAt(-2.5, 3.6, -3);
    sun.position.set(6, 24, 16); sun.target.position.set(-4, 0, 0);
    preview.children.forEach(b => { const ph = b.userData.ph; b.position.y = Math.max(0, Math.sin(time * 4 + ph * 2)) * 0.6; });
  } else if (state === 'play') {
    if (pressed('KeyP') || pressed('Escape')) { state = 'paused'; hud.message('Paused', ['Press P to keep playing']); }
    else {
      players.forEach(p => updatePlayer(p, inputs[p.i], dt));
      updateBears(dt); updateBees(dt); updateShots(dt);
      updateCamera(dt);
      checkHints();
      if (zone === 'outside' && active().some(p => p.x > world.doorX - 0.8)) { state = 'entering'; enterT = 0; audio.sfx.enter(); }
      if (zone === 'cave' && active().some(p => p.x > world.exitX - 0.8)) win();
    }
  } else if (state === 'paused') {
    if (pressed('KeyP') || pressed('Escape')) { state = 'play'; hud.show('msg', false); }
  } else if (state === 'entering') {
    updateEntering(dt);
  } else if (state === 'win' || state === 'over') {
    if (startKey) toTitle();
  }

  if (state !== 'title' && state !== 'entering') players.forEach(p => animatePlayer(p, dt));
  if (state !== 'title') { animateEnemies(dt); hud.updateHud(players, score, lives); }
  world.update(time, dt);
  updateConfetti(dt);
  endFrame();
}
requestAnimationFrame(frame);

// Dev helper: open http://localhost:3000/#test:cave:150 to jump straight to a spot with 3 players
if (location.hash.startsWith('#test')) {
  const [, z, x] = location.hash.split(':');
  joined.fill(true); refreshSlots(); startGame();
  if (z === 'cave') zone = 'cave';
  if (x) players.forEach((p, k) => { p.x = +x + k * 1.3; p.y = 0; p.safeX = +x; });
  updateCamera(0, true);
}
window.__dbg = () => ({ shots: shots.filter(s => !s.friendly && s.rest <= 0).map(s => [+s.x.toFixed(2), +s.y.toFixed(2)]), score, log: window.__log, time, state, zone, cam: { x: +cam.x.toFixed(2), y: +cam.y.toFixed(2), halfW: +cam.halfW.toFixed(2) },
  players: players.map(p => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), vx: +p.vx.toFixed(2), vy: +p.vy.toFixed(2), hp: p.hp, star: +p.star.toFixed(2), down: +p.down.toFixed(2), out: p.out, vis: p.m.group.visible })) });
// Dev helper for automated tests: simulate N seconds of game time
window.__sim = (sec, dt = 1 / 60, render = true) => { for (let t = 0; t < sec - 1e-9; t += dt) step(dt); if (render) renderer.render(scene, camera); return window.__dbg(); };
window.__key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
