// Team AI. Functions receive the Match instance `m`.
import { clamp } from './rng.js';
import * as C from './court.js';

const { L, W } = C;
const hyp = Math.hypot;

const FORM = {
  balanced: [[9.0, 0], [6.8, 5.3], [6.8, -5.3], [2.3, -2.0], [1.8, 6.4]],
  three: [[9.4, 0], [7.0, 5.6], [7.0, -5.6], [1.8, 6.6], [1.8, -6.6]],
  inside: [[9.0, 0], [6.5, -5.2], [4.8, 2.2], [2.2, -1.8], [1.8, 6.4]],
  fast: [[9.0, 0], [6.8, 5.3], [6.8, -5.3], [2.3, -2.0], [1.8, 6.4]],
};
const ZONE = [[5.2, -2.8], [5.2, 2.8], [2.4, -4.4], [2.0, 0], [2.4, 4.4]];

function moveTo(a, tx, ty, frac, sprint) {
  const dx = tx - a.x, dy = ty - a.y, d = hyp(dx, dy);
  if (d < 0.12) { a.dvx = 0; a.dvy = 0; return; }
  const vm = 9 * frac * Math.min(1, d / 0.9);
  a.dvx = (dx / d) * vm; a.dvy = (dy / d) * vm;
  a.sprint = !!sprint && d > 1.6;
  if (a.sprint) { /* vmax limit handled in moveActor */ }
}
function nearestOpp(m, a) {
  let best = null, bd = 99;
  for (const o of m.teams[1 - a.team].on) { const d = hyp(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; best = o; } }
  return { o: best, d: bd };
}
function steer(m, a, tx, ty) {
  let dx = tx - a.x, dy = ty - a.y; const d = hyp(dx, dy) || 1; dx /= d; dy /= d;
  for (const o of m.teams[1 - a.team].on) {
    const ox = a.x - o.x, oy = a.y - o.y, od = hyp(ox, oy);
    if (od < 2.3 && od > 0.01) { const w = ((2.3 - od) / 2.3) * 1.2; dx += (ox / od) * w; dy += (oy / od) * w; }
  }
  const l = hyp(dx, dy) || 1;
  return { x: a.x + (dx / l) * 3, y: a.y + (dy / l) * 3 };
}
function passRisk(m, a, t) {
  let r = 0;
  for (const d of m.teams[1 - a.team].on) {
    const sd = m.segDist(d.x, d.y, a.x, a.y, t.x, t.y);
    if (sd < 0.95) r += ((0.95 - sd) / 0.95) * 0.4 * (0.6 + d.r.stl / 150);
  }
  return Math.min(0.85, r);
}
function defenderOf(m, h) {
  for (const [did, att] of m.mu) if (att === h) { const d = m.teams[1 - h.team].on.find((x) => x.id === did); if (d) return d; }
  return nearestOpp(m, h).o;
}

// ------------------------------------------------------------------ entry
export function aiTick(m, a, dt) {
  const b = m.ball;
  a.look = null; a.sprint = false;
  if (a.st === 'shoot') { a.dvx = 0; a.dvy = 0; return; }
  if (a.stagT > 0) { a.dvx = 0; a.dvy = 0; return; }
  if (b.state === 'shot' || b.state === 'loose') { reboundAI(m, a, dt); return; }
  if (b.state === 'net') { a.dvx = 0; a.dvy = 0; return; }
  if (m.play && (!b.holder || b.holder !== m.play.h)) m.play = null;
  if (m.poss === a.team) offenseAI(m, a, dt); else defenseAI(m, a, dt);
}

export function aiRest(m, a, dt) {
  void dt;
  a.look = null; a.sprint = false;
  if (a.inb || a.hasBall || !m.next) { a.dvx = 0; a.dvy = 0; return; }
  const n = m.next, T = m.teams[a.team];
  if (a.team === n.team) {
    const dir = T.dir;
    const s = C.toUV(clamp(n.spot.x, 0, L), clamp(n.spot.y, 0, W), dir);
    const others = T.on.filter((x) => !x.inb);
    const i = others.indexOf(a);
    const u = clamp(s.u - 3 - i * 3.2, 3, 26), v = [-4, 3, -1.5, 5, -5][i % 5];
    const t = C.toCourt(u, v, dir);
    moveTo(a, t.x, t.y, 0.8, true);
  } else {
    const man = m.mu.get(a.id);
    const O = m.teams[1 - a.team], hoop = C.hoopPos(O.dir);
    if (man) { const hx = hoop.x - man.x, hy = hoop.y - man.y, hl = hyp(hx, hy) || 1; moveTo(a, man.x + (hx / hl) * 1.6, man.y + (hy / hl) * 1.6, 0.8, true); }
    else { a.dvx = 0; a.dvy = 0; }
  }
}

// ------------------------------------------------------------------ offense
function permutations(n) {
  const out = [];
  const rec = (arr, used) => { if (arr.length === n) { out.push(arr.slice()); return; } for (let i = 0; i < n; i++) if (!used[i]) { used[i] = true; arr.push(i); rec(arr, used); arr.pop(); used[i] = false; } };
  rec([], []);
  return out;
}
const PERMS = {};
function refreshSpots(m, T) {
  T.spotT = 1.2;
  const dir = T.dir, b = m.ball;
  const hv = C.toUV(b.x, b.y, dir).v;
  if (hv > 1.5) T.mir = 1; else if (hv < -1.5) T.mir = -1;
  const F = FORM[T.tact.off] || FORM.balanced;
  let spots = F.map((s) => ({ u: s[0], v: s[1] * T.mir, p: C.toCourt(s[0], s[1] * T.mir, dir) }));
  const holder = T.on.find((p) => p.hasBall);
  if (holder) {
    let bi = 0, bd = 1e9;
    spots.forEach((s, i) => { const d = hyp(s.p.x - holder.x, s.p.y - holder.y); if (d < bd) { bd = d; bi = i; } });
    spots = spots.filter((_, i) => i !== bi);
  }
  const ps = T.on.filter((p) => !p.hasBall);
  const n = Math.min(ps.length, spots.length);
  if (!PERMS[n]) PERMS[n] = permutations(n);
  let best = null, bc = 1e9;
  for (const perm of PERMS[n]) {
    let c = 0;
    for (let i = 0; i < n; i++) {
      const p = ps[i], s = spots[perm[i]];
      c += hyp(p.x - s.p.x, p.y - s.p.y);
      if (p.posIdx >= 3) c += s.u < 5 ? -2 : 3; else c += s.u < 4 ? 3 : 0;
    }
    if (c < bc) { bc = c; best = perm; }
  }
  T.spots = new Map();
  if (best) for (let i = 0; i < n; i++) T.spots.set(ps[i].id, spots[best[i]].p);
}

function offenseAI(m, a, dt) {
  const T = m.teams[a.team], b = m.ball, par = m.par(a.team), dir = T.dir;
  if (a.hasBall) { handlerAI(m, a, dt, par, T); return; }
  if (T.spotT <= 0 || !T.spots) refreshSpots(m, T);
  if (b.state === 'pass' && b.pass.to === a) { moveTo(a, b.pass.tx, b.pass.ty, 1, true); a.look = b; return; }
  const pl = m.play && m.play.team === a.team ? m.play : null;
  if (pl && pl.s === a) { screenerAI(m, a, dt, pl, T); return; }
  const sp = T.spots.get(a.id);
  if (!sp) { a.dvx = 0; a.dvy = 0; return; }
  const ai = a.ai;
  const hoop = C.hoopPos(dir);
  if (ai.cutT > 0) {
    ai.cutT -= dt; moveTo(a, ai.cut.x, ai.cut.y, 1, true);
    if (hyp(a.x - ai.cut.x, a.y - ai.cut.y) < 0.8) ai.cutT = 0;
    a.look = b; return;
  }
  const holder = b.holder;
  if (holder && holder.team === a.team && m.trans <= 0 && a.posIdx < 4 && !pl && m.rng() < dt * 0.07 * (T.tact.off === 'inside' ? 1.5 : 1)) {
    const dd = hyp(a.x - hoop.x, a.y - hoop.y);
    if (dd > 4) { ai.cut = C.toCourt(2.4, (a.y > W / 2 ? 1 : -1) * 1.2, dir); ai.cutT = 1.6; }
  }
  const jit = Math.sin(m.time * 0.7 + a.slot * 1.9) * 0.6;
  const d = hyp(a.x - sp.x, a.y - sp.y);
  moveTo(a, sp.x, sp.y + jit * 0.5, m.trans > 0 ? 1 : 0.85, d > 3.5 || m.trans > 0);
  a.look = holder || b;
}

function screenerAI(m, a, dt, pl, T) {
  pl.t += dt;
  const h = pl.h, hoop = C.hoopPos(T.dir);
  if (pl.stage === 'set') {
    const D = defenderOf(m, h);
    let sx = h.x, sy = h.y;
    if (D) { const hx = hoop.x - D.x, hy = hoop.y - D.y, hl = hyp(hx, hy) || 1; sx = D.x + (hx / hl) * 0.85; sy = D.y + (hy / hl) * 0.85; }
    moveTo(a, sx, sy, 1, hyp(a.x - sx, a.y - sy) > 3);
    a.look = h;
    if (hyp(a.x - sx, a.y - sy) < 0.7 || pl.t > 2.6) { pl.stage = 'roll'; pl.t = 0; m.emit({ t: 'screen', a }); }
  } else {
    const t = C.toCourt(2.1, (a.y > W / 2 ? 1 : -1) * 0.9, T.dir);
    moveTo(a, t.x, t.y, 1, true); a.look = h;
    if (pl.t > 2.4) m.play = null;
  }
}

function handlerAI(m, a, dt, par, T) {
  const dir = T.dir, hoop = C.hoopPos(dir);
  const uv = C.toUV(a.x, a.y, dir);
  const nd = nearestOpp(m, a), dD = nd.d;
  const front = uv.u < 14.5;
  a.ai.dec -= dt;
  if (!front) {
    const t = C.toCourt(Math.max(9, uv.u - 8), uv.v * 0.5, dir);
    const p = steer(m, a, t.x, t.y);
    moveTo(a, p.x, p.y, 1, dD > 2.8 || m.trans > 0);
    if (a.ai.dec <= 0) {
      a.ai.dec = 0.4 * par.react;
      if (dD < 1.3 && a.holdT > 0.5) { const t2 = bestPass(m, a, T, null); if (t2 && t2.v > 0.5) m.pass(a, t2.t); }
    }
    return;
  }
  let pl = m.play && m.play.team === a.team ? m.play : null;
  if (pl && pl.stage === 'set' && m.sc > 5) { a.dvx = 0; a.dvy = 0; a.look = null; return; }
  if (a.ai.dec <= 0 || m.sc < 3.5) {
    a.ai.dec = m.rng.range(0.28, 0.55) * par.react * (T.tact.off === 'fast' ? 0.7 : 1);
    if (!pl && uv.u > 6 && uv.u < 12.5 && a.holdT > 1.0 && m.sc > 9 && T.tact.off !== 'fast' && m.rng() < 0.3) {
      const s = T.on.filter((x) => x !== a && x.posIdx >= 3 && !x.out).sort((p, q) => hyp(p.x - a.x, p.y - a.y) - hyp(q.x - a.x, q.y - a.y))[0];
      if (s) { m.play = { team: a.team, type: 'pnr', stage: 'set', h: a, s, t: 0 }; pl = m.play; a.ai.mode = 'hold'; return; }
    }
    a.ai.mode = chooseAction(m, a, T, par, pl);
  }
  const info = C.shotInfo(a.x, a.y, dir);
  switch (a.ai.mode) {
    case 'shoot':
      if (m.startShot(a, false) && a.sh) {
        const sk = info.kind === 'three' ? a.r.thr : info.kind === 'mid' ? a.r.mid : a.r.lay;
        a.sh.q = clamp(par.q + m.rng.norm() * 0.15 + (sk - 70) * 0.002, 0.05, 0.98);
        a.sh.relAt = a.sh.apex + (m.rng() < 0.5 ? -1 : 1) * (1 - a.sh.q) * 0.05;
      }
      a.ai.mode = 'hold'; break;
    case 'pass':
      if (a.ai.tgt && !a.ai.tgt.out) m.pass(a, a.ai.tgt);
      a.ai.mode = 'hold'; a.ai.dec = 0.4; break;
    case 'drive': {
      const t = C.toCourt(1.95, uv.v * 0.3, dir);
      const p = steer(m, a, t.x, t.y);
      moveTo(a, p.x, p.y, 1, true);
      if (info.d < 2.5) { a.ai.mode = 'shoot'; a.ai.dec = 0; }
      break;
    }
    default: {
      const sp = T.spots && T.spots.get(a.id);
      const hs = nearestSpot(T, dir, a);
      moveTo(a, hs.x, hs.y + Math.sin(m.time * 1.3 + a.slot) * 0.8, 0.5, false);
      void sp; break;
    }
  }
  if (a.ai.mode !== 'drive') a.look = null;
  void hoop;
}
function nearestSpot(T, dir, a) {
  const F = FORM[T.tact.off] || FORM.balanced;
  let best = null, bd = 1e9;
  for (const s of F) { const p = C.toCourt(s[0], s[1] * T.mir, dir); const d = hyp(p.x - a.x, p.y - a.y); if (d < bd) { bd = d; best = p; } }
  return best;
}

function bestPass(m, a, T, pl) {
  const dir = T.dir, tact = T.tact.off;
  let best = null;
  for (const t of T.on) {
    if (t === a || t.out) continue;
    const ti = C.shotInfo(t.x, t.y, dir), open = m.openness(t);
    const pr = C.makeProb(t.r, ti.kind, ti.d, 0.64, (1 - open) * 0.6, t.stamina, 0, 0);
    let v = pr * (ti.three ? 3 : 2) * (0.92 + 0.16 * t.r.oaw / 100);
    if (ti.d > 9.5) v *= 0.4;
    if (tact === 'three' && ti.three) v *= 1.15;
    if (tact === 'inside' && ti.kind === 'lay') v *= 1.2;
    v -= passRisk(m, a, t) * 1.1; v -= 0.12;
    if (ti.d < 3) v += 0.08;
    if (t.call > 0) v += 0.3;
    if (pl && pl.stage === 'roll' && t === pl.s) v += 0.5 * open;
    if (a.holdT < 0.5) v -= 0.25;
    if (!best || v > best.v) best = { t, v };
  }
  return best;
}

function chooseAction(m, a, T, par, pl) {
  const dir = T.dir, tact = T.tact.off;
  const info = C.shotInfo(a.x, a.y, dir);
  const con = m.contest(a, dir).c;
  const nd = nearestOpp(m, a), dD = nd.d;
  const noise = () => m.rng.norm() * 0.035 * (6 - par.smart);
  let p = C.makeProb(a.r, info.kind, info.d, par.q, con, a.stamina, 0, 0);
  let sv = p * (info.three ? 3 : 2);
  if (tact === 'three' && info.three) sv *= 1.2;
  if (tact === 'inside' && info.kind === 'lay') sv *= 1.2;
  if (tact === 'inside' && info.three) sv *= 0.85;
  sv *= 0.9 + 0.2 * a.r.oaw / 100;
  if (info.d > 9.5) sv *= 0.45;
  if (info.three && con < 0.3) sv += 0.14 * clamp((a.r.thr - 55) / 30, 0, 1.2);
  if (a.holdT < 0.9 && info.d > 3) sv -= 0.35;
  if (info.three && a.holdT < 1.4 && con > 0.3) sv -= 0.3;
  const urg = clamp((12 - m.sc) / 12, 0, 1);
  sv += urg * 0.5; if (m.sc < 3.5) sv += 2;
  let best = { m: 'shoot', v: sv + noise() };
  if (info.d > 2.6) {
    const lane = 1 - clamp((2.4 - dD) / 2.4, 0, 1) * 0.45;
    let dv = (0.42 + 0.003 * a.r.lay) * 2 * 0.72 * lane + (a.r.spd - 70) * 0.002 + (a.r.hnd - 70) * 0.0012;
    if (tact === 'inside' || tact === 'fast') dv += 0.12;
    if (a.holdT < 0.4) dv -= 0.2;
    if (pl && pl.stage === 'roll' && pl.t < 1.4) dv += 1.5;
    dv += noise();
    if (dv > best.v) best = { m: 'drive', v: dv };
  }
  const bp = bestPass(m, a, T, pl);
  if (bp) { const v = bp.v + noise(); if (v > best.v) { best = { m: 'pass', v }; a.ai.tgt = bp.t; } }
  const hv = 0.42 + (a.holdT < 1.3 ? 0.28 : 0) - urg * 0.4 + noise();
  if (hv > best.v) best = { m: 'hold', v: hv };
  return best.m;
}

// ------------------------------------------------------------------ defense
function zoneAssign(m, T, O) {
  T.zoneT = 1.0;
  const hoop = C.hoopPos(O.dir);
  const anchors = ZONE.map((z) => C.toCourt(z[0], z[1], O.dir));
  const ps = T.on.slice();
  const n = Math.min(ps.length, anchors.length);
  if (!PERMS[n]) PERMS[n] = permutations(n);
  let best = null, bc = 1e9;
  for (const perm of PERMS[n]) {
    let c = 0;
    for (let i = 0; i < n; i++) c += hyp(ps[i].x - anchors[perm[i]].x, ps[i].y - anchors[perm[i]].y);
    if (c < bc) { bc = c; best = perm; }
  }
  T.zone = new Map();
  if (best) for (let i = 0; i < n; i++) T.zone.set(ps[i].id, best[i]);
  void hoop;
}

function defenseAI(m, a, dt) {
  const T = m.teams[a.team], O = m.teams[1 - a.team], b = m.ball, par = m.par(a.team);
  const hoop = C.hoopPos(O.dir);
  const H = b.holder && b.holder.team === O.idx ? b.holder : null;
  let man = m.mu.get(a.id);
  if (!man || !O.on.includes(man)) man = nearestOpp(m, a).o;
  let tx, ty;
  const zone = T.tact.def === 'zone' && m.trans <= 0;
  if (zone) {
    if (T.zoneT <= 0 || !T.zone) zoneAssign(m, T, O);
    const zi = T.zone.get(a.id) ?? 3;
    const an = ZONE[zi];
    const bu = C.toUV(b.x, b.y, O.dir);
    const u = an[0] + (bu.u - an[0]) * 0.14, v = an[1] + (bu.v - an[1]) * 0.32;
    const p = C.toCourt(u, v, O.dir);
    tx = p.x; ty = p.y;
    if (H && hyp(H.x - a.x, H.y - a.y) < 2.6) {
      let closest = true;
      for (const t of T.on) if (t !== a && hyp(H.x - t.x, H.y - t.y) < hyp(H.x - a.x, H.y - a.y)) closest = false;
      if (closest) { const hx = hoop.x - H.x, hy = hoop.y - H.y, hl = hyp(hx, hy) || 1; tx = H.x + (hx / hl) * par.gapOn; ty = H.y + (hy / hl) * par.gapOn; man = H; }
    }
  } else if (man) {
    const hasB = man === H;
    const gap = hasB ? par.gapOn : par.gapOff;
    const hx = hoop.x - man.x, hy = hoop.y - man.y, hl = hyp(hx, hy) || 1;
    tx = man.x + (hx / hl) * gap; ty = man.y + (hy / hl) * gap;
    if (!hasB) {
      const db = hyp(man.x - b.x, man.y - b.y);
      if (db > 7) { const k = clamp((db - 7) / 8, 0, 0.45); tx += ((hoop.x + man.x) / 2 - tx) * k; ty += ((hoop.y + man.y) / 2 - ty) * k; }
    }
  } else { tx = a.x; ty = a.y; }
  const d = hyp(a.x - tx, a.y - ty);
  moveTo(a, tx, ty, 1, d > 2.5);
  a.look = H || man || null;
  if (H && man === H && hyp(a.x - H.x, a.y - H.y) < 1.25) {
    a.ai.stlT -= dt;
    if (a.ai.stlT <= 0) { a.ai.stlT = m.rng.range(1.6, 3.4) / par.steal; if (m.rng() < 0.45) m.stealAttempt(a); }
  }
  for (const s of O.on) {
    if (s.st === 'shoot' && s.sh && !s.sh.released && s.sh.t < 0.22 && a.z === 0 && a.stT <= 0) {
      const dd = hyp(s.x - a.x, s.y - a.y);
      if (dd < 2.0 && m.rng() < par.contest * dt * 7) m.jump(a, m.jumpH(a) * 0.95, 'block');
    }
  }
}

// ------------------------------------------------------------------ rebounds
function predictLand(m) {
  const b = m.ball;
  if (b.state === 'shot' && b.shot) {
    const dir = m.teams[b.shot.team].dir, h = C.hoopPos(dir);
    return { x: h.x + (dir > 0 ? -1.4 : 1.4), y: h.y };
  }
  const z0 = b.z, vz = b.vz;
  const disc = vz * vz + 2 * C.G * (z0 - 1.2);
  const t = disc > 0 ? (vz + Math.sqrt(disc)) / C.G : 0;
  return { x: clamp(b.x + b.vx * t, 0.5, L - 0.5), y: clamp(b.y + b.vy * t, 0.5, W - 0.5) };
}
function reboundAI(m, a, dt) {
  const b = m.ball, T = m.teams[a.team], land = predictLand(m);
  const fromShot = b.state === 'shot' || b.rebPending;
  const shotTeam = b.state === 'shot' && b.shot ? b.shot.team : b.shotTeam;
  const off = fromShot && shotTeam === a.team;
  let rank = 0;
  const da = hyp(a.x - land.x, a.y - land.y);
  for (const t of T.on) if (t !== a && hyp(t.x - land.x, t.y - land.y) < da) rank++;
  let chase = fromShot ? rank < (off ? 2 : 3) : rank < 2;
  if (fromShot && a.posIdx >= 3 && rank < 3) chase = true;
  if (b.state === 'shot' && !off && b.shot && b.shot.three && a.posIdx < 2) chase = false;
  a.look = b;
  if (chase) {
    moveTo(a, land.x, land.y, 1, true);
    if (da < 2.2 && b.z < 4.3 && b.z > 1.4 && a.z === 0 && a.stT <= 0 && (b.state === 'loose' || b.vz < 2) && b.state !== 'shot') m.jump(a, m.jumpH(a) * 0.9, 'jump');
  } else if (!off || !fromShot) {
    const O = m.teams[1 - a.team];
    const hoop = C.hoopPos(O.dir);
    const man = m.mu.get(a.id);
    if (man) moveTo(a, man.x + (hoop.x - man.x) * 0.18, man.y + (hoop.y - man.y) * 0.18, 1, true);
    else { a.dvx = 0; a.dvy = 0; }
  } else {
    const t = C.toCourt(12, a.y - W / 2, T.dir);
    moveTo(a, t.x, t.y, 1, true);
  }
  void dt;
}
