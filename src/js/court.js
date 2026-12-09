// Court constants (metres) and shared geometry / shot maths.
import { clamp } from './rng.js';

export const L = 28, W = 15, HOOP_X = 1.575, RIM_Z = 3.05, RIM_R = 0.23, G = 9.8;
export const FT_U = 5.8; // free-throw line distance from baseline

export const hoopPos = (dir) => ({ x: dir > 0 ? L - HOOP_X : HOOP_X, y: W / 2 });
export const toCourt = (u, v, dir) => ({ x: dir > 0 ? L - u : u, y: W / 2 + v });
export const toUV = (x, y, dir) => ({ u: dir > 0 ? L - x : x, v: y - W / 2 });
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function shotInfo(x, y, dir) {
  const h = hoopPos(dir);
  const d = Math.hypot(x - h.x, y - h.y);
  const uv = toUV(x, y, dir);
  const three = d >= 6.75 || (Math.abs(uv.v) >= 6.6 && uv.u < 3.0);
  const kind = three ? 'three' : d < 2.6 ? 'lay' : 'mid';
  return { d, three, kind, u: uv.u, v: uv.v };
}

// Probability that a shot goes in, before the random draw.
// r: ratings, kind: 'three'|'mid'|'lay'|'dunk'|'ft', d: distance (m), q: timing quality 0..1,
// contest: 0..1, fat: stamina 0..100, speed: m/s, assist: difficulty help
export function makeProb(r, kind, d, q, contest, fat, speed, assist) {
  let p;
  if (kind === 'dunk') p = 0.72 + 0.0030 * r.dnk;
  else if (kind === 'lay') p = 0.43 + 0.0036 * r.lay;
  else if (kind === 'mid') p = 0.20 + 0.0046 * r.mid - 0.012 * (d - 4.5);
  else if (kind === 'three') p = 0.11 + 0.0034 * r.thr - 0.013 * (d - 6.75);
  else p = 0.30 + 0.0055 * r.ft;
  if (kind === 'mid' || kind === 'three' || kind === 'ft') p += (q - 0.55) * (kind === 'ft' ? 0.34 : 0.30);
  else p += (q - 0.55) * 0.12;
  p -= (kind === 'dunk' ? 0.12 : 0.30) * contest;
  p *= 0.88 + 0.12 * (fat / 100);
  if (kind === 'mid' || kind === 'three') p -= 0.012 * Math.min(speed, 5);
  p += assist || 0;
  return clamp(p, 0.04, kind === 'dunk' ? 0.97 : 0.95);
}

// Solve a ballistic launch so the ball reaches (tx,ty,tz) after T seconds.
export function launch(x0, y0, z0, tx, ty, tz, T) {
  return { vx: (tx - x0) / T, vy: (ty - y0) / T, vz: (tz - z0 + 0.5 * G * T * T) / T };
}
