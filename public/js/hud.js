// On-screen HUD: player cards with portraits + segmented health bars, score, team lives, hint toasts.
export const MAX_HP = 8;
const $ = id => document.getElementById(id);

export function drawPortrait(canvas, color, accent, bow) {
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
  g.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * 0.6;
  // ears
  for (const s of [-1, 1]) {
    g.save(); g.translate(cx + s * w * 0.14, cy - h * 0.25); g.rotate(s * 0.25);
    g.fillStyle = color; g.beginPath(); g.ellipse(0, -h * 0.17, w * 0.09, h * 0.21, 0, 0, 7); g.fill();
    g.fillStyle = '#ffb6d5'; g.beginPath(); g.ellipse(0, -h * 0.17, w * 0.045, h * 0.15, 0, 0, 7); g.fill();
    g.restore();
  }
  g.fillStyle = color; g.beginPath(); g.ellipse(cx, cy, w * 0.3, h * 0.27, 0, 0, 7); g.fill();
  for (const s of [-1, 1]) {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx + s * w * 0.12, cy - h * 0.02, w * 0.08, h * 0.09, 0, 0, 7); g.fill();
    g.fillStyle = '#1d1424'; g.beginPath(); g.ellipse(cx + s * w * 0.12, cy, w * 0.055, h * 0.065, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + s * w * 0.12 - w * 0.02, cy - h * 0.025, w * 0.02, 0, 7); g.fill();
    g.fillStyle = '#ff7fae99'; g.beginPath(); g.ellipse(cx + s * w * 0.21, cy + h * 0.09, w * 0.05, h * 0.03, 0, 0, 7); g.fill();
  }
  g.fillStyle = '#ffb6d5'; g.beginPath(); g.arc(cx, cy + h * 0.07, w * 0.03, 0, 7); g.fill();
  g.fillStyle = bow;
  g.beginPath(); g.moveTo(cx + w * 0.2, cy - h * 0.3); g.lineTo(cx + w * 0.3, cy - h * 0.37); g.lineTo(cx + w * 0.3, cy - h * 0.23); g.closePath();
  g.moveTo(cx + w * 0.2, cy - h * 0.3); g.lineTo(cx + w * 0.1, cy - h * 0.37); g.lineTo(cx + w * 0.1, cy - h * 0.23); g.closePath(); g.fill();
}

const cards = [];
export function buildHud(players) {
  const box = $('players'); box.innerHTML = ''; cards.length = 0;
  players.forEach(p => {
    const el = document.createElement('div'); el.className = 'card';
    el.style.setProperty('--c', p.def.color);
    el.innerHTML = `<div class="portrait"><canvas width="96" height="96"></canvas></div>
      <div class="info"><div class="name">${p.def.name}</div><div class="bar">${'<i></i>'.repeat(MAX_HP)}</div>
      <div class="extras"><span class="ammo"></span><span class="pow"></span></div></div>`;
    drawPortrait(el.querySelector('canvas'), p.def.color, p.def.accent, p.def.bow);
    box.appendChild(el);
    cards.push({ el, segs: [...el.querySelectorAll('.bar i')], ammo: el.querySelector('.ammo'), pow: el.querySelector('.pow'), last: '' });
  });
}

export function updateHud(players, score, lives) {
  players.forEach((p, i) => {
    const c = cards[i]; if (!c) return;
    const pow = [p.fly > 0 ? `🪽${Math.ceil(p.fly)}` : '', p.star > 0 ? `⭐${Math.ceil(p.star)}` : ''].join(' ');
    const key = `${p.hp}|${p.ammo}|${pow}|${p.down > 0}|${p.out}`;
    if (key === c.last) return; c.last = key;
    c.segs.forEach((s, k) => s.classList.toggle('on', k < p.hp));
    c.ammo.textContent = '🧁'.repeat(p.ammo);
    c.pow.textContent = pow;
    c.el.classList.toggle('down', p.down > 0 || p.out);
  });
  $('score').textContent = score;
  $('lives').textContent = '💖'.repeat(Math.max(0, lives));
}

let toastTimer = null;
export function toast(text, ms = 3800) {
  const t = $('toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

export function show(id, on) { $(id).classList.toggle('hidden', !on); }
export function setFade(v) { $('fade').style.opacity = v; }
export function message(title, lines) {
  $('msg-title').textContent = title;
  $('msg-body').innerHTML = lines.map(l => `<p>${l}</p>`).join('');
  show('msg', true);
}
