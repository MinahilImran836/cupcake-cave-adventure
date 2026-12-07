// Little synth sound effects + a cheerful looping tune (no audio files needed)
let ac = null, master, musicGain, sfxGain, musicTimer = null, nextNote = 0, step = 0;
export let musicOn = true;

export function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new AudioContext(); } catch (e) { return; }
  master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
  musicGain = ac.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
  sfxGain = ac.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(master);
}

function tone(freq, dur, type = 'sine', vol = 0.15, slideTo = null, when = 0, out = sfxGain) {
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
const midi = n => 440 * Math.pow(2, (n - 69) / 12);

export const sfx = {
  jump: () => tone(380, 0.16, 'triangle', 0.15, 760),
  boing: () => { tone(160, 0.4, 'sine', 0.25, 900); tone(320, 0.3, 'triangle', 0.08, 1400); },
  catch: () => { tone(660, 0.08, 'square', 0.06); tone(990, 0.12, 'square', 0.06, null, 0.07); },
  whoosh: () => tone(900, 0.12, 'sine', 0.05, 300),
  throw: () => tone(520, 0.15, 'triangle', 0.12, 220),
  munch: () => { for (let i = 0; i < 4; i++) tone(170 + i * 30, 0.08, 'square', 0.07, null, i * 0.16); },
  pop: () => { tone(260, 0.3, 'triangle', 0.22, 1500); tone(1200, 0.2, 'sine', 0.08, 2400, 0.05); },
  hurt: () => tone(320, 0.32, 'sawtooth', 0.09, 90),
  land: () => tone(140, 0.06, 'sine', 0.08, 80),
  splat: () => tone(160, 0.12, 'triangle', 0.1, 60),
  pickup: () => tone(880, 0.1, 'triangle', 0.1, 1320),
  power: () => [72, 76, 79, 84].forEach((n, i) => tone(midi(n), 0.18, 'triangle', 0.13, null, i * 0.08)),
  enter: () => [60, 64, 67, 72, 76].forEach((n, i) => tone(midi(n), 0.3, 'sine', 0.12, null, i * 0.09)),
  ko: () => tone(500, 0.6, 'triangle', 0.15, 120),
  win: () => [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => tone(midi(n), 0.25, 'triangle', 0.14, null, i * 0.13)),
};

// ---- music: 4-bar loop ----
const MEL = [76, 79, 81, 79, 76, 74, 72, 74, 76, 79, 84, 83, 81, 79, 76, 79, 77, 81, 84, 81, 77, 76, 74, 76, 74, 79, 83, 79, 74, 76, 79, 0];
const BASS = [48, 45, 41, 43];
const STEP = 60 / 132 / 2;
function schedule() {
  if (!ac || !musicOn) return;
  while (nextNote < ac.currentTime + 0.25) {
    const when = nextNote - ac.currentTime;
    const n = MEL[step % MEL.length];
    if (n) tone(midi(n), STEP * 1.6, 'triangle', 0.09, null, when, musicGain);
    if (step % 2 === 0) tone(midi(n ? n + 12 : 84), 0.05, 'sine', 0.025, null, when, musicGain);
    if (step % 4 === 0) { const b = BASS[Math.floor(step / 8) % 4]; tone(midi(b), STEP * 3.5, 'sine', 0.16, null, when, musicGain); }
    if (step % 4 === 2) tone(midi(BASS[Math.floor(step / 8) % 4] + 7), STEP * 1.5, 'sine', 0.08, null, when, musicGain);
    nextNote += STEP; step++;
  }
}
export function startMusic() {
  if (!ac || musicTimer) return;
  nextNote = ac.currentTime + 0.1;
  musicTimer = setInterval(schedule, 60);
}
export function toggleMusic() {
  musicOn = !musicOn;
  if (musicOn && ac) nextNote = ac.currentTime + 0.1;
  return musicOn;
}
