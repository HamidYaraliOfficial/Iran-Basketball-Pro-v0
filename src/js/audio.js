// Procedural audio (WebAudio). No audio files, no licensed recordings.
let ctx = null, master = null, noise = null, crowd = null, vol = 0.8;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination);
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; }
    noise = buf; startCrowd();
  } catch (e) { ctx = null; }
}
export function setVolume(v) { vol = v; if (master) master.gain.value = v; }
export function suspendAudio() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function resumeAudio() { if (ctx && ctx.state === 'suspended') ctx.resume(); }
function startCrowd() {
  const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 0.6;
  crowd = ctx.createGain(); crowd.gain.value = 0;
  src.connect(f); f.connect(crowd); crowd.connect(master); src.start();
}
export function setCrowd(level, on) {
  if (!ctx || !crowd) return;
  crowd.gain.setTargetAtTime(on ? 0.05 + level * 0.2 : 0, ctx.currentTime, 0.4);
}
function env(g, t0, a, d, peak) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); }
function tone(type, f0, f1, dur, peak, delay) {
  const t0 = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  env(g, t0, 0.004, dur, peak); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function burst(freq, q, dur, peak, type, delay) {
  const t0 = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(); s.buffer = noise;
  const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); env(g, t0, 0.006, dur, peak);
  s.connect(f); f.connect(g); g.connect(master); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
}
export function sfx(name, v) {
  if (!ctx || ctx.state !== 'running') return;
  v = v == null ? 1 : v;
  try {
    switch (name) {
      case 'bounce': tone('sine', 150, 55, 0.12, 0.5 * v); burst(300, 1, 0.05, 0.12 * v); break;
      case 'squeak': burst(2600 + Math.random() * 900, 12, 0.07, 0.05 * v); break;
      case 'swish': burst(4200, 0.8, 0.28, 0.22 * v, 'highpass'); break;
      case 'rim': tone('triangle', 520, 380, 0.25, 0.3 * v); tone('sine', 910, 700, 0.2, 0.15 * v); burst(1800, 3, 0.08, 0.1 * v); break;
      case 'pass': burst(900, 1.2, 0.07, 0.08 * v); break;
      case 'whistle': tone('sine', 2850, 2750, 0.45, 0.22); tone('sine', 3000, 2900, 0.45, 0.14); break;
      case 'buzzer': tone('square', 196, 190, 0.9, 0.2); tone('square', 294, 290, 0.9, 0.1); break;
      case 'cheer': burst(900, 0.5, 0.9, 0.3 * v); burst(1800, 0.7, 0.7, 0.14 * v, 'bandpass', 0.05); break;
      case 'dunk': tone('sine', 90, 40, 0.3, 0.6); burst(500, 0.6, 0.25, 0.3); break;
      case 'click': tone('triangle', 800, 600, 0.05, 0.08); break;
      case 'good': tone('sine', 660, 880, 0.12, 0.12); break;
      case 'ok': tone('sine', 523, 659, 0.1, 0.1); tone('sine', 784, 988, 0.12, 0.1, 0.09); break;
      default: break;
    }
  } catch (e) { /* ignore audio errors */ }
}
