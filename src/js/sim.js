// Match engine — pure logic (no DOM). Runs headless in Node for tests.
import { clamp, makeRng } from './rng.js';
import { POS } from './data.js';
import * as C from './court.js';
import { aiTick, aiRest } from './ai.js';

const { L, W, G, RIM_Z } = C;
const hyp = Math.hypot;
export const NOINP = { ax: 0, ay: 0, sprint: false, aDown: false, aUp: false, bDown: false, cDown: false, swDown: false };

const PAR = {
  1: { q: 0.46, smart: 1, spd: 0.93, steal: 0.7, contest: 0.5, gapOn: 1.6, gapOff: 2.2, react: 1.5, assist: 0.07 },
  2: { q: 0.55, smart: 2, spd: 0.96, steal: 0.85, contest: 0.7, gapOn: 1.35, gapOff: 1.95, react: 1.25, assist: 0.04 },
  3: { q: 0.64, smart: 3, spd: 1.0, steal: 1.0, contest: 0.9, gapOn: 1.15, gapOff: 1.75, react: 1.0, assist: 0.02 },
  4: { q: 0.72, smart: 4, spd: 1.02, steal: 1.15, contest: 1.1, gapOn: 1.0, gapOff: 1.6, react: 0.85, assist: 0 },
  5: { q: 0.8, smart: 5, spd: 1.04, steal: 1.3, contest: 1.3, gapOn: 0.9, gapOff: 1.45, react: 0.7, assist: 0 },
};

export function makeKit(team, away, other) {
  if (!away) return { jersey: team.c1, trim: team.c2, shorts: team.c1, text: lum(team.c1) > 0.6 ? '#111' : '#fff' };
  const clash = other && lum(other.c1) > 0.75;
  const j = clash ? '#1b1b20' : '#f4f1ea';
  return { jersey: j, trim: team.c1, shorts: j, text: lum(j) > 0.6 ? team.c1 : '#fff' };
}
function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}
const stat0 = () => ({ pts: 0, ast: 0, reb: 0, oreb: 0, dreb: 0, stl: 0, blk: 0, tov: 0, pf: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, sec: 0 });

export class Match {
  constructor(o) {
    this.o = o;
    this.rng = makeRng(o.seed || ((Math.random() * 4e9) | 0));
    this.qSec = o.qSec || 180;
    this.gs = 600 / this.qSec;
    this.ssRate = Math.sqrt(600 / this.qSec);
    this.diff = clamp(o.diff || 3, 1, 5);
    this.user = o.user == null ? null : o.user;
    this.single = o.single || null;
    this.autoSubs = o.autoSubs !== false;
    this.teams = [this.mkTeam(0, o.home), this.mkTeam(1, o.away)];
    this.teams[0].dir = 1; this.teams[1].dir = -1;
    this.q = 1; this.clock = 600; this.sc = 24; this.time = 0;
    this.phase = 'dead'; this.pt = 0.4;
    this.ball = { x: L / 2, y: W / 2, z: 1, vx: 0, vy: 0, vz: 0, state: 'dead', holder: null, last: 0, lastActor: null, shot: null, pass: null, rebPending: false, shotTeam: 0, netT: 9, dph: 0, dphPrev: 0 };
    this.ev = []; this.poss = 0; this.mu = new Map(); this.lastPass = null;
    this.ctrl = null; this.ctrlLock = 0; this.play = null; this.ft = null; this.next = null; this.trans = 0;
    this.subQ = []; this.score = [0, 0]; this.qs = [[], []]; this.shake = 0; this.crowd = 0.3;
    this.tip = this.rng() < 0.5 ? 0 : 1; this.ot = 0; this.qDone = 0;
    this.refreshAll();
    this.snapStart();
    this.startInbound(this.tip, { x: L / 2, y: -0.7 }, 'side');
  }

  mkTeam(idx, spec) {
    const acts = spec.roster.map((p, i) => this.mkActor(p, idx, i, spec.kit));
    return {
      idx, team: spec.team, kit: spec.kit, players: acts, on: acts.slice(0, 5), bench: acts.slice(5),
      tact: Object.assign({ off: 'balanced', def: 'man' }, spec.tactics || {}), fouls: 0, timeouts: 4, score: 0, dir: 1,
      spotT: 0, mir: 1, zoneT: 0, subT: 0, qs: [],
    };
  }
  mkActor(p, team, slot, kit) {
    return {
      id: p.id, p, team, slot, name: p.name, num: p.num, pos: p.pos, posIdx: POS.indexOf(p.pos), r: p.r, hgt: p.hgt, skin: p.skin, hair: p.hair, beard: p.beard, kit,
      x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, fx: team === 0 ? 1 : -1, fy: 0, ph: Math.random() * 6, dvx: 0, dvy: 0, st: 'idle', stT: 0, stagT: 0, burstT: 0, stlCd: 0, noPick: 0,
      hasBall: false, stamina: p.fat == null ? 100 : p.fat, fouls: 0, out: false, sh: null, sprint: false, look: null, holdT: 0, inb: false, on: slot < 5, s: stat0(), ai: { dec: 0, mode: 'hold', tgt: null, stlT: 1, cut: null, cutT: 0 }, mv: '',
    };
  }
  refreshAll() { this.all = this.teams[0].on.concat(this.teams[1].on); }
  par(team) { return PAR[this.user == null || team !== this.user ? this.diff : 3]; }
  hoopOf(team) { return C.hoopPos(this.teams[team].dir); }
  vmax(a) { return (4.3 + 2.6 * a.r.spd / 100) * (0.8 + 0.2 * a.stamina / 100) * (a === this.ctrl ? 1 : this.par(a.team).spd); }
  jumpH(a) { return 0.38 + 0.0055 * a.r.jmp; }
  drain() { const o = this.ev.slice(); this.ev.length = 0; return o; }
  emit(e) { this.ev.push(e); }

  // ---------------------------------------------------------------- layout
  snapStart() {
    for (const T of this.teams) {
      T.on.forEach((a, i) => {
        const own = C.toCourt(24 - i * 2.5, -4 + i * 2, T.dir); // own half = far from the hoop this team attacks
        a.x = clamp(own.x, 1, L - 1); a.y = clamp(own.y, 1.5, W - 1.5); a.vx = a.vy = 0;
      });
    }
  }
  startInbound(team, spot, kind) {
    const T = this.teams[team];
    let best = null, bd = 1e9;
    for (const a of T.on) {
      const d = hyp(a.x - spot.x, a.y - spot.y) + (kind === 'base' && a.posIdx >= 4 ? 5 : 0) + (a.out ? 99 : 0);
      if (d < bd) { bd = d; best = a; }
    }
    for (const a of this.all) { a.hasBall = false; a.inb = false; if (a.st === 'shoot') { a.st = 'idle'; a.sh = null; } }
    best.x = spot.x; best.y = spot.y; best.vx = best.vy = 0; best.inb = true;
    const c = C.toCourt(L / 2, 0, 1);
    const dx = (L / 2) - best.x, dy = (W / 2) - best.y, dl = hyp(dx, dy) || 1; best.fx = dx / dl; best.fy = dy / dl;
    this.next = { team, spot, kind };
    this.give(best);
    this.poss = team; this.sc = 24; this.setMatchups();
    this.phase = 'inbound'; this.pt = 1.0; this.inb = { team, who: best };
    this.emit({ t: 'inbound', team });
    void c;
  }
  setMatchups() {
    this.mu = new Map();
    const O = this.teams[this.poss].on, D = this.teams[1 - this.poss].on;
    const pairs = [];
    for (const o of O) for (const d of D) pairs.push([hyp(o.x - d.x, o.y - d.y) + Math.abs(o.posIdx - d.posIdx) * 1.5, o, d]);
    pairs.sort((p, q) => p[0] - q[0]);
    const uo = new Set(), ud = new Set();
    for (const [, o, d] of pairs) { if (uo.has(o.id) || ud.has(d.id)) continue; uo.add(o.id); ud.add(d.id); this.mu.set(d.id, o); }
  }
  dead(t, next) {
    this.phase = 'dead'; this.pt = t; this.next = next; this.ft = null;
    this.doSubs(false);
  }

  // ---------------------------------------------------------------- ball ownership
  give(a) {
    const b = this.ball;
    if (b.holder && b.holder !== a) b.holder.hasBall = false;
    b.holder = a; a.hasBall = true; b.state = 'held'; b.shot = null; b.pass = null; b.vx = b.vy = b.vz = 0;
    a.holdT = 0; a.ai.mode = 'hold'; a.ai.dec = 0.25;
    if (a.team !== this.poss) {
      this.poss = a.team; this.sc = 24; this.trans = 3.2; this.setMatchups(); this.play = null; this.teams[a.team].spotT = 0;
      this.emit({ t: 'poss', team: a.team });
    }
    b.last = a.team; b.lastActor = a; this.ctrlLock = 0;
  }

  // ---------------------------------------------------------------- user control
  updateControl(inp) {
    if (this.user == null) { this.ctrl = null; return; }
    const T = this.teams[this.user], b = this.ball;
    let c = this.ctrl && T.on.includes(this.ctrl) ? this.ctrl : null;
    if (this.single) c = T.on.find((a) => a.id === this.single) || null;
    else {
      if (b.state === 'held' && b.holder && b.holder.team === this.user) c = b.holder;
      else if (b.state === 'pass' && b.pass.to.team === this.user) c = b.pass.to;
      else if (this.ctrlLock <= 0 || !c) {
        const ref = b.state === 'held' && b.holder ? b.holder : b;
        let bd = 1e9;
        for (const a of T.on) { const d = hyp(a.x - ref.x, a.y - ref.y) - (a === c ? 0.9 : 0); if (d < bd) { bd = d; c = a; } }
      }
      if (inp.swDown && !(b.state === 'held' && b.holder && b.holder.team === this.user)) {
        const ref = b.state === 'held' && b.holder ? b.holder : b;
        const cand = T.on.filter((a) => a !== c).sort((p, q) => hyp(p.x - ref.x, p.y - ref.y) - hyp(q.x - ref.x, q.y - ref.y));
        if (cand[0]) { c = cand[0]; this.ctrlLock = 1.6; this.emit({ t: 'switch', a: c }); }
      }
    }
    this.ctrl = c;
    if (!c || c.out) return;
    c.sprint = !!inp.sprint && c.stamina > 4;
    const vm = this.vmax(c) * (c.sprint ? 1.22 : 1);
    c.dvx = inp.ax * vm; c.dvy = inp.ay * vm; c.look = null;
    if (this.phase !== 'live') return;
    if (c.hasBall) {
      if (inp.aDown && c.st !== 'shoot') this.startShot(c, true);
      if (c.sh && c.sh.user && inp.aUp) c.sh.rel = true;
      if (inp.bDown) this.userPass(c, inp);
      if (inp.cDown) this.crossover(c);
    } else {
      if (this.single && inp.bDown) { c.call = 1.6; this.emit({ t: 'call', a: c }); }
      else if (inp.bDown) this.stealAttempt(c);
      if (inp.aDown && c.z === 0 && c.stagT <= 0) this.jump(c, this.jumpH(c) * 0.95, 'block');
    }
  }
  userPass(c, inp) {
    const T = this.teams[c.team], dir = T.dir, h = C.hoopPos(dir);
    const mag = hyp(inp.ax, inp.ay);
    let best = null, bs = -1e9;
    for (const t of T.on) {
      if (t === c || t.out) continue;
      const dx = t.x - c.x, dy = t.y - c.y, d = hyp(dx, dy) || 1;
      let s;
      if (mag > 0.35) { s = ((dx * inp.ax + dy * inp.ay) / (d * mag)) * 2 - d * 0.03; if ((dx * inp.ax + dy * inp.ay) / (d * mag) < 0.15) s -= 3; }
      else s = this.openness(t) * 1.2 + (hyp(c.x - h.x, c.y - h.y) - hyp(t.x - h.x, t.y - h.y)) * 0.04 - d * 0.02;
      if (s > bs) { bs = s; best = t; }
    }
    if (best) this.pass(c, best);
  }
  openness(t) {
    let md = 9;
    for (const d of this.teams[1 - t.team].on) { const x = hyp(d.x - t.x, d.y - t.y); if (x < md) md = x; }
    return clamp((md - 0.8) / 2.2, 0, 1);
  }
  jump(a, h, st) { if (a.z > 0 || a.vz > 0) return; a.vz = Math.sqrt(2 * G * h); a.st = st || 'jump'; a.stT = 0.75; this.emit({ t: 'squeak', a }); }
  crossover(a) {
    if (a.burstT > 0 || a.mvCd > 0) return;
    a.burstT = 0.42; a.mvCd = 0.9; a.mv = 'cross'; a.mvT = 0.45;
    let D = null, md = 1.8;
    for (const d of this.teams[1 - a.team].on) { const x = hyp(d.x - a.x, d.y - a.y); if (x < md) { md = x; D = d; } }
    if (D && this.rng() < clamp(0.45 + 0.012 * (a.r.hnd - D.r.daw), 0.15, 0.85)) { D.stagT = 0.55; this.emit({ t: 'juke', a, d: D }); }
    this.emit({ t: 'squeak', a });
  }
  stealAttempt(a) {
    if (a.stagT > 0 || a.stlCd > 0 || a.z > 0) return;
    a.st = 'steal'; a.stT = 0.4; a.stlCd = 1.0;
    a.vx += a.fx * 2.6; a.vy += a.fy * 2.6;
    const H = this.ball.state === 'held' ? this.ball.holder : null;
    if (H && H.team !== a.team) {
      const d = hyp(H.x - a.x, H.y - a.y);
      if (d < 1.4) {
        const pr = clamp(0.14 + 0.0042 * (a.r.stl - H.r.hnd) + 0.1 * (1 - d / 1.4) + (H.sprint ? -0.04 : 0) + (H.burstT > 0 ? -0.12 : 0), 0.04, 0.55) * this.par(a.team).steal;
        if (this.rng() < pr) {
          H.s.tov++; a.s.stl++; H.hasBall = false;
          this.emit({ t: 'steal', a, v: H });
          this.give(a); this.crowd = Math.min(1, this.crowd + 0.15);
        } else if (this.rng() < 0.2) this.callFoul(a, H, 'reach', 0);
      }
    }
  }

  // ---------------------------------------------------------------- passing
  pass(from, to, force) {
    const b = this.ball;
    if (b.holder !== from) return false;
    const spd = 13.5;
    const d0 = hyp(to.x - from.x, to.y - from.y);
    let T = d0 / spd + 0.06;
    let tx = clamp(to.x + to.vx * T * 0.85, 0.3, L - 0.3), ty = clamp(to.y + to.vy * T * 0.85, 0.3, W - 0.3);
    T = hyp(tx - from.x, ty - from.y) / spd + 0.06;
    let kind = force || 'chest';
    if (!force) {
      if (d0 > 11) kind = 'over';
      else {
        for (const d of this.teams[1 - from.team].on) {
          const t = this.segDist(d.x, d.y, from.x, from.y, tx, ty);
          if (t < 1.3) { kind = 'bounce'; break; }
        }
      }
    }
    if (kind === 'over') T *= 1.18;
    b.state = 'pass'; b.pass = { from, to, t: 0, T, sx: b.x, sy: b.y, sz: b.z, tx, ty, kind, bounced: false };
    b.holder = null; from.hasBall = false; from.noPick = 0.25;
    from.st = 'idle'; from.sh = null;
    this.lastPass = { from, to, t: this.time };
    this.emit({ t: 'pass', a: from, to, kind });
    return true;
  }
  segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
    return hyp(px - (ax + dx * t), py - (ay + dy * t));
  }

  // ---------------------------------------------------------------- shooting
  contest(a, dir) {
    const h = C.hoopPos(dir);
    let best = null, bc = 0;
    for (const d of this.teams[1 - a.team].on) {
      const dd = hyp(d.x - a.x, d.y - a.y);
      if (dd > 2.4) continue;
      const hx = h.x - a.x, hy = h.y - a.y, hl = hyp(hx, hy) || 1;
      const dot = ((d.x - a.x) * hx + (d.y - a.y) * hy) / (hl * Math.max(dd, 0.01));
      const front = clamp(0.35 + 0.65 * dot, 0.15, 1);
      const c = (1 - dd / 2.4) * front * (0.7 + 0.3 * d.r.daw / 100) * (d.z > 0.25 ? 1.25 : 1) * (d.st === 'block' ? 1.1 : 1);
      if (c > bc) { bc = c; best = d; }
    }
    return { c: clamp(bc, 0, 1), def: best };
  }
  startShot(a, user) {
    if (!a.hasBall || a.st === 'shoot' || a.stagT > 0 || a.z > 0) return false;
    const T = this.teams[a.team], dir = T.dir, h = C.hoopPos(dir);
    const info = C.shotInfo(a.x, a.y, dir), spd = hyp(a.vx, a.vy);
    let type = 'jump';
    if (this.forceType) type = this.forceType;
    else if (this.phase === 'ft') type = 'ft';
    else if (info.d < 1.9 && a.r.dnk >= 72 && spd > 1.2) type = 'dunk';
    else if (info.d < 1.35 && a.r.dnk >= 68) type = 'dunk';
    else if (info.d < 2.3 && spd > 1.4) type = 'lay';
    a.st = 'shoot'; a.stT = 0;
    a.sh = { t: 0, type, apex: 0.5, released: false, q: 0.6, user: !!user, rel: false, relAt: 0.4 };
    if (type !== 'ft') { this.jump(a, this.jumpH(a), 'shoot'); a.sh.apex = a.vz / G; a.st = 'shoot'; }
    else { a.vx = a.vy = 0; a.dvx = a.dvy = 0; }
    const dx = h.x - a.x, dy = h.y - a.y, dl = hyp(dx, dy) || 1; a.fx = dx / dl; a.fy = dy / dl;
    if (type === 'dunk') a.vx += a.fx * 1.2, a.vy += a.fy * 1.2;
    this.emit({ t: 'shotstart', a, type });
    return true;
  }
  stepShot(a, dt) {
    const s = a.sh;
    if (!s || s.released) return;
    s.t += dt;
    if (s.type === 'dunk') { if (s.t >= s.apex * 0.78) this.releaseDunk(a); }
    else if (s.type === 'lay') { if (s.t >= s.apex * 0.82) { s.q = 0.72; this.releaseShot(a); } }
    else if (s.user) {
      if ((s.rel && s.t >= 0.14) || s.t >= s.apex + 0.32) {
        s.q = clamp(1 - Math.abs(s.t - s.apex) / 0.30, 0, 1);
        this.emit({ t: 'meter', a, q: s.q, early: s.t < s.apex });
        this.releaseShot(a);
      }
    } else if (s.t >= s.relAt) this.releaseShot(a);
  }
  tryBlock(a, info, dir, lay) {
    for (const d of this.teams[1 - a.team].on) {
      const dd = hyp(d.x - a.x, d.y - a.y);
      if (dd > 1.55 || !(d.st === 'block' || d.z > 0.35)) continue;
      const pr = clamp(0.1 + 0.42 * d.r.blk / 100 - 0.0016 * (a.r.hgt || 0) * 0, 0.04, 0.55) * (1 - 0.55 * dd / 1.55) * (lay ? 1.2 : 1) * this.par(d.team).contest * 0.3;
      if (this.rng() < pr) { this.doBlock(a, d, info); return true; }
    }
    return false;
  }
  doBlock(a, d, info) {
    const b = this.ball, sh = a.sh;
    sh.released = true; a.hasBall = false; b.holder = null;
    b.state = 'loose'; b.x = a.x + a.fx * 0.3; b.y = a.y + a.fy * 0.3; b.z = a.z + 2.3;
    const ang = Math.atan2(d.fy, d.fx) + this.rng.range(-0.8, 0.8);
    const sp = this.rng.range(3, 6.5);
    b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; b.vz = this.rng.range(0, 2);
    b.shot = null; b.rebPending = false; b.lastActor = d; b.last = d.team;
    a.s.fga++; if (info.three) a.s.tpa++;
    d.s.blk++; a.noPick = 0.5;
    this.emit({ t: 'block', a: d, v: a }); this.crowd = Math.min(1, this.crowd + 0.25);
    this.sc = Math.max(this.sc, 0);
  }
  releaseDunk(a) {
    const s = a.sh, dir = this.teams[a.team].dir, h = C.hoopPos(dir), b = this.ball;
    s.released = true;
    const info = C.shotInfo(a.x, a.y, dir);
    if (this.tryBlock(a, info, dir, true)) return;
    const con = this.contest(a, dir);
    const foul = con.def && con.c > 0.3 && this.rng() < 0.05 + 0.07 * con.c ? con.def : null;
    const p = C.makeProb(a.r, 'dunk', info.d, 0.7, con.c, a.stamina, 0, this.userAssist(a));
    const made = this.rng() < p;
    a.s.fga++; a.hasBall = false; b.holder = null; a.noPick = 0.6;
    b.x = h.x; b.y = h.y; b.z = RIM_Z + 0.2; b.last = a.team; b.lastActor = a;
    if (made) {
      b.state = 'net'; b.vx = b.vy = 0; b.vz = -2.5; b.netT = 0; b.shot = null;
      this.scoreFG(a, 2, 'dunk', foul);
    } else {
      this.rimMiss(a, 2, false, foul);
    }
  }
  userAssist(a) { return a === this.ctrl ? this.par(a.team).assist : 0; }
  releaseShot(a) {
    const s = a.sh, T = this.teams[a.team], dir = T.dir, h = C.hoopPos(dir), b = this.ball;
    s.released = true;
    const ft = s.type === 'ft';
    const info = C.shotInfo(a.x, a.y, dir);
    if (!ft && this.tryBlock(a, info, dir, s.type === 'lay')) return;
    const con = ft ? { c: 0, def: null } : this.contest(a, dir);
    const spd = hyp(a.vx, a.vy);
    const foul = !ft && con.def && con.c > 0.25 && this.rng() < 0.05 + 0.09 * con.c ? con.def : null;
    const kind = ft ? 'ft' : info.kind;
    const p = C.makeProb(a.r, kind, ft ? 4.6 : info.d, s.q, con.c, a.stamina, spd, this.userAssist(a));
    const made = this.rng() < p;
    if (ft) a.s.fta++; else { a.s.fga++; if (info.three) a.s.tpa++; }
    const x0 = a.x + a.fx * 0.15, y0 = a.y + a.fy * 0.15, z0 = a.z + (ft ? 2.05 : 2.3);
    const Tt = ft ? 0.95 : clamp(0.62 + 0.045 * info.d, 0.7, 1.05);
    let tx = h.x, ty = h.y;
    if (made) { tx += this.rng.range(-0.04, 0.04); ty += this.rng.range(-0.04, 0.04); }
    else {
      const ang = this.rng.range(0, 6.283), mag = this.rng() < 0.12 ? this.rng.range(0.7, 1.1) : this.rng.range(0.27, 0.52);
      tx += Math.cos(ang) * mag; ty += Math.sin(ang) * mag;
    }
    const v = C.launch(x0, y0, z0, tx, ty, RIM_Z, Tt);
    b.state = 'shot'; b.holder = null; a.hasBall = false;
    b.x = x0; b.y = y0; b.z = z0; b.vx = v.vx; b.vy = v.vy; b.vz = v.vz;
    b.shot = { a, made, three: info.three, kind, type: s.type, ft, team: a.team, foul, pts: ft ? 1 : info.three ? 3 : 2, tt: 0, T: Tt, q: s.q };
    b.rebPending = false; b.shotTeam = a.team; b.last = a.team; b.lastActor = a; a.noPick = 0.6;
    this.emit({ t: 'release', a, made, three: info.three, ft, q: s.q });
    if (foul && !made && !ft) { this.pendingFoul = null; this.callFoul(foul, a, 'shooting', info.three ? 3 : 2); }
    else if (foul && made) this.pendingFoul = foul; else this.pendingFoul = null;
  }
  rimResolve() {
    const b = this.ball, s = b.shot;
    if (!s) return;
    const a = s.a, h = C.hoopPos(this.teams[s.team].dir);
    if (s.made) {
      b.x = h.x; b.y = h.y; b.vx = b.vy = 0; b.vz = Math.min(-2.2, b.vz); b.state = 'net'; b.netT = 0;
      b.shot = null;
      if (s.ft) this.ftResult(true);
      else this.scoreFG(a, s.pts, s.type === 'dunk' ? 'dunk' : s.three ? 'three' : s.kind === 'lay' ? 'layup' : 'two', this.pendingFoul);
    } else {
      this.rimMiss(a, s.pts, s.ft, null);
    }
  }
  rimMiss(a, pts, ft, foul) {
    const b = this.ball, dir = this.teams[a.team].dir, h = C.hoopPos(dir);
    let dx = b.x - h.x, dy = b.y - h.y; const dl = hyp(dx, dy);
    if (dl < 0.05) { const an = this.rng.range(0, 6.283); dx = Math.cos(an); dy = Math.sin(an); } else { dx /= dl; dy /= dl; }
    // bias bounce away from the backboard (towards court)
    const away = dir > 0 ? -1 : 1;
    const sp = this.rng.range(1.4, 3.8);
    b.x = h.x + dx * 0.2; b.y = h.y + dy * 0.2; b.z = RIM_Z + 0.05;
    b.vx = dx * sp * 0.6 + away * this.rng.range(0.8, 2.6); b.vy = dy * sp + this.rng.range(-0.8, 0.8); b.vz = this.rng.range(2.4, 4.4);
    b.state = 'loose'; b.shot = null; b.rebPending = true; b.shotTeam = a.team; b.last = a.team;
    this.emit({ t: 'rim', a });
    if (ft) { this.ftResult(false); return; }
    if (foul) this.callFoul(foul, a, 'shooting', pts);
    this.crowd = Math.max(0.1, this.crowd - 0.03);
  }
  scoreFG(a, pts, kind, foul) {
    const T = this.teams[a.team];
    a.s.pts += pts; a.s.fgm++; if (pts === 3) a.s.tpm++;
    T.score += pts; this.score[a.team] = T.score; T.qs[this.q - 1] = (T.qs[this.q - 1] || 0) + pts;
    let ast = null;
    if (this.lastPass && this.lastPass.to === a && this.time - this.lastPass.t < 2.4 && this.lastPass.from !== a && this.lastPass.from.team === a.team) { ast = this.lastPass.from; ast.s.ast++; }
    this.crowd = Math.min(1, this.crowd + (kind === 'dunk' ? 0.3 : kind === 'three' ? 0.22 : 0.12));
    if (kind === 'dunk') this.shake = 0.35;
    this.emit({ t: 'score', a, team: a.team, pts, kind, assist: ast, and1: !!foul });
    this.lastPass = null;
    const other = 1 - a.team;
    if (foul) {
      this.callFoulAfterMake(foul, a);
    } else {
      const h = C.hoopPos(T.dir);
      this.dead(1.9, { team: other, spot: { x: T.dir > 0 ? L + 0.7 : -0.7, y: W / 2 }, kind: 'base' });
      void h;
    }
  }
  callFoulAfterMake(foul, a) {
    foul.s.pf++; foul.fouls++; this.teams[foul.team].fouls++;
    this.emit({ t: 'foul', a: foul, v: a, type: 'shooting' }); this.emit({ t: 'whistle' });
    this.checkOut(foul);
    this.startFT(a, 1);
  }
  callFoul(fouler, victim, type, ftN) {
    fouler.s.pf++; fouler.fouls++;
    const FT = this.teams[fouler.team]; FT.fouls++;
    this.emit({ t: 'foul', a: fouler, v: victim, type }); this.emit({ t: 'whistle' });
    this.checkOut(fouler);
    const b = this.ball;
    if (b.holder) { b.holder.hasBall = false; }
    if (b.state === 'held' || b.state === 'pass') { b.state = 'loose'; b.vx = b.vy = 0; b.vz = 0; b.holder = null; b.pass = null; }
    if (victim.sh && !victim.sh.released) { victim.sh = null; victim.st = 'idle'; }
    let n = ftN || 0;
    if (!n && FT.fouls >= 5) n = 2;
    if (n > 0) this.startFT(victim, n);
    else {
      const sp = this.sidelineSpot(victim.x, victim.y);
      this.dead(1.0, { team: victim.team, spot: sp, kind: 'side' });
    }
  }
  checkOut(a) { if (a.fouls >= 5 && !a.out) { a.out = true; this.emit({ t: 'foulout', a }); } }
  sidelineSpot(x, y) {
    const cx = clamp(x, 1.5, L - 1.5);
    const dTop = y, dBot = W - y;
    return { x: cx, y: dTop < dBot ? -0.7 : W + 0.7 };
  }
  outOfBounds(x, y, lastTeam) {
    const spot = (x < 0 || x > L) ? { x: x < 0 ? -0.7 : L + 0.7, y: clamp(y, 2, W - 2) } : { x: clamp(x, 1.5, L - 1.5), y: y < 0 ? -0.7 : W + 0.7 };
    const b = this.ball;
    this.emit({ t: 'out' });
    if (b.lastActor) b.lastActor.s.tov += 0; 
    this.ballStop();
    this.dead(1.0, { team: 1 - lastTeam, spot, kind: 'side' });
  }
  ballStop() { const b = this.ball; b.vx = b.vy = 0; b.vz = 0; b.state = 'loose'; b.holder = null; b.pass = null; b.shot = null; for (const a of this.all) a.hasBall = false; }

  // ---------------------------------------------------------------- free throws
  startFT(shooter, n) {
    const T = this.teams[shooter.team], O = this.teams[1 - shooter.team], dir = T.dir;
    this.ballStop();
    this.phase = 'ft'; this.ft = { sh: shooter, n, i: 0, st: 'wait', t: 0, made: 0, t2: 0 };
    const place = (a, u, v) => { const c = C.toCourt(u, v, dir); a.x = c.x; a.y = c.y; a.vx = a.vy = 0; a.dvx = a.dvy = 0; a.st = 'idle'; a.sh = null; a.z = 0; a.vz = 0; a.inb = false; };
    const tOth = T.on.filter((a) => a !== shooter), oOth = O.on.slice();
    place(shooter, C.FT_U, 0);
    const lane = [[2.0, -2.9], [2.0, 2.9], [3.4, -2.9], [3.4, 2.9]];
    oOth.forEach((a, i) => { if (i === 0) place(a, 2.0, -2.9); else if (i === 1) place(a, 2.0, 2.9); else if (i === 4) place(a, 9.6, 1.5); else place(a, 4.8 + (i - 2) * 0, i === 2 ? -2.9 : 2.9); });
    tOth.forEach((a, i) => { if (i === 0) place(a, 3.4, -2.9); else if (i === 1) place(a, 3.4, 2.9); else place(a, 9.6 + i * 0.6, -1.5 + i); });
    void lane;
    for (const a of this.all) { const h = C.hoopPos(dir); a.fx = Math.sign(h.x - a.x) || 1; a.fy = 0; }
    this.give(shooter);
    this.poss = shooter.team; this.sc = 24;
    this.emit({ t: 'ftstart', a: shooter, n });
  }
  ftResult(made) {
    const f = this.ft; if (!f) return;
    const a = f.sh, T = this.teams[a.team];
    f.i++; f.last = f.i >= f.n;
    if (made) { f.made++; a.s.pts++; a.s.ftm++; T.score++; this.score[a.team] = T.score; T.qs[this.q - 1] = (T.qs[this.q - 1] || 0) + 1; this.emit({ t: 'score', a, team: a.team, pts: 1, kind: 'ft' }); }
    else this.emit({ t: 'ftmiss', a });
    f.st = 'after'; f.t2 = made ? 1.2 : 0.9;
    if (!made && f.last) {
      this.phase = 'live'; this.ft = null; this.sc = 14;
      this.ball.rebPending = true; this.ball.shotTeam = a.team;
      for (const x of this.all) { x.sh = null; if (x.st === 'shoot') x.st = 'idle'; }
    }
  }
  stepFT(dt, inp) {
    const f = this.ft; if (!f) return;
    f.t += dt;
    const sh = f.sh, T = this.teams[sh.team];
    for (const a of this.all) { if (a.st !== 'shoot') { a.dvx = a.dvy = 0; } }
    const mine = this.user === sh.team && (!this.single || this.single === sh.id);
    if (f.st === 'wait') {
      this.ctrl = mine ? sh : this.ctrl;
      if (f.t > 0.9) {
        if (mine) { if (inp.aDown) { this.startShot(sh, true); f.st = 'shooting'; } else if (f.t > 7) { this.startShot(sh, true); sh.sh.rel = true; f.st = 'shooting'; } }
        else {
          this.startShot(sh, false); const par = this.par(sh.team);
          sh.sh.q = clamp(par.q + 0.1 + this.rng.norm() * 0.12, 0.05, 1); sh.sh.relAt = sh.sh.apex + this.rng.range(-0.03, 0.03); f.st = 'shooting';
        }
      }
    } else if (f.st === 'shooting') {
      if (sh.sh && sh.sh.user && inp.aUp) sh.sh.rel = true;
    } else if (f.st === 'after' && this.phase === 'ft') {
      f.t2 -= dt;
      if (f.t2 <= 0) {
        if (f.i < f.n) { this.ballStop(); this.give(sh); sh.st = 'idle'; sh.sh = null; f.st = 'wait'; f.t = 0; }
        else {
          const made = f.made > 0 && this.lastFTMade();
          void made;
          sh.sh = null; sh.st = 'idle';
          const dir = T.dir;
          this.ft = null;
          this.dead(0.6, { team: 1 - sh.team, spot: { x: dir > 0 ? L + 0.7 : -0.7, y: W / 2 }, kind: 'base' });
        }
      }
    }
    for (const a of this.all) { this.stepShot(a, dt); this.moveActor(a, dt); }
    this.stepBall(dt);
  }
  lastFTMade() { return true; }

  // ---------------------------------------------------------------- subs & timeouts
  queueSub(team, outId, inId) { this.subQ.push({ team, outId, inId }); }
  callTimeout(team) {
    const T = this.teams[team];
    if (T.timeouts <= 0) return false;
    if (!(this.phase === 'dead' || this.phase === 'inbound' || (this.phase === 'live' && this.poss === team && this.ball.state !== 'shot'))) return false;
    T.timeouts--; for (const a of T.on) a.stamina = Math.min(100, a.stamina + 14);
    this.emit({ t: 'timeout', team }); return true;
  }
  swap(T, o, i) {
    const k = T.on.indexOf(o); if (k < 0) return false;
    i.x = o.x; i.y = o.y; i.vx = i.vy = 0; i.st = 'idle'; i.fx = o.fx; i.fy = o.fy; i.z = 0; i.vz = 0;
    T.on[k] = i; i.on = true; o.on = false; o.hasBall = false; o.sh = null; o.st = 'idle'; o.vx = o.vy = 0;
    T.bench = T.bench.filter((x) => x !== i); T.bench.push(o);
    this.refreshAll(); this.emit({ t: 'sub', team: T.idx, a: i, o });
    return true;
  }
  doSubs() {
    for (const q of this.subQ) {
      const T = this.teams[q.team];
      const o = T.on.find((a) => a.id === q.outId), i = T.bench.find((a) => a.id === q.inId);
      if (o && i && !i.out && !o.hasBall) this.swap(T, o, i);
    }
    this.subQ.length = 0;
    for (const T of this.teams) {
      for (const o of T.on.slice()) {
        const prot = this.single && o.id === this.single;
        if (!(o.out || (o.stamina < (prot ? 14 : 30)) || (o.p.inj > 0))) continue;
        if (T.idx === this.user && !this.autoSubs && !o.out) continue;
        const cand = T.bench.filter((a) => !a.out && !(a.p.inj > 0)).sort((x, y) => (Math.abs(x.posIdx - o.posIdx) - Math.abs(y.posIdx - o.posIdx)) * 8 + (y.p.ovr * (y.stamina / 100 + 0.25) - x.p.ovr * (x.stamina / 100 + 0.25)));
        if (cand[0] && (o.out || cand[0].stamina > o.stamina + 20)) this.swap(T, o, cand[0]);
      }
      if (this.time - T.subT > 25 && (T.idx !== this.user || this.autoSubs)) {
        for (const i of T.bench) {
          if (i.out || i.slot >= 5 || i.stamina < 85 || i.p.inj > 0) continue;
          const o = T.on.find((a) => a.slot >= 5 && Math.abs(a.posIdx - i.posIdx) <= 1 && a.stamina < 80 && !(this.single && a.id === this.single));
          if (o) { this.swap(T, o, i); T.subT = this.time; break; }
        }
      }
    }
  }

  // ---------------------------------------------------------------- update loop
  update(dt, inp) {
    dt = Math.min(dt, 0.05); inp = inp || NOINP;
    if (this.phase === 'ended' || this.phase === 'qbreak') return;
    this.time += dt; this.ball.netT += dt;
    if (this.ctrlLock > 0) this.ctrlLock -= dt;
    if (this.trans > 0) this.trans -= dt;
    if (this.shake > 0) this.shake -= dt;
    this.crowd = Math.max(0.05, this.crowd - dt * 0.012);
    for (const T of this.teams) { T.spotT -= dt; T.zoneT -= dt; }
    if (this.phase === 'ft') { this.stepFT(dt, inp); this.recover(dt, false); return; }
    const live = this.phase === 'live';
    if (live || this.phase === 'inbound' || this.phase === 'dead') this.updateControl(live ? inp : NOINP);
    for (const a of this.all) {
      if (a === this.ctrl && live) continue;
      if (live) aiTick(this, a, dt); else aiRest(this, a, dt);
    }
    for (const a of this.all) { this.stepShot(a, dt); this.moveActor(a, dt); }
    this.separate();
    this.stepBall(dt);
    if (this.phase === 'dead') { this.pt -= dt; if (this.pt <= 0) this.beginInbound(); }
    else if (this.phase === 'inbound') { this.pt -= dt; if (this.pt <= 0) this.inboundPass(); }
    else if (this.phase === 'live') this.clocks(dt);
    this.recover(dt, live);
  }
  beginInbound() {
    const n = this.next || { team: this.poss, spot: { x: L / 2, y: -0.7 }, kind: 'side' };
    this.startInbound(n.team, n.spot, n.kind);
  }
  inboundPass() {
    const who = this.inb.who, T = this.teams[who.team], dir = T.dir, h = C.hoopPos(dir);
    if (this.ball.holder !== who) { this.phase = 'live'; return; }
    let best = null, bs = -1e9;
    for (const t of T.on) {
      if (t === who) continue;
      const s = this.openness(t) * 1.4 + (hyp(who.x - h.x, who.y - h.y) - hyp(t.x - h.x, t.y - h.y)) * 0.03 - (t.posIdx >= 4 ? 0.5 : 0) - hyp(t.x - who.x, t.y - who.y) * 0.02;
      if (s > bs) { bs = s; best = t; }
    }
    this.phase = 'live'; this.sc = 24; this.trans = 3;
    this.pass(who, best, 'chest');
    who.inb = false;
  }
  clocks(dt) {
    const b = this.ball;
    this.clock -= dt * this.gs;
    if (b.state === 'held' || b.state === 'pass') {
      this.sc -= dt * this.ssRate;
      if (this.sc <= 0) {
        this.sc = 0; const who = b.holder || b.lastActor;
        if (who) who.s.tov++;
        this.emit({ t: 'violation', kind: 'shotclock', team: this.poss }); this.emit({ t: 'whistle' });
        const ref = b.holder || b;
        this.ballStop();
        this.dead(1.2, { team: 1 - this.poss, spot: this.sidelineSpot(ref.x, ref.y), kind: 'side' });
        return;
      }
    }
    if (this.clock <= 0) {
      this.clock = 0;
      if (b.state !== 'shot' && b.state !== 'net') this.endQuarter();
    }
  }
  recover(dt, live) {
    const g = dt * this.gs;
    for (const T of this.teams) {
      for (const a of T.on) {
        if (!live) { a.stamina = Math.min(100, a.stamina + 0.02 * g); continue; }
        a.s.sec += g;
        const sp = hyp(a.vx, a.vy);
        let d = sp > 0.6 ? 0.05 : -0.025;
        if (a.sprint && sp > 3) d += 0.2;
        a.stamina = clamp(a.stamina - d * g * (1.15 - a.r.sta / 160), 0, 100);
      }
      for (const a of T.bench) a.stamina = Math.min(100, a.stamina + 0.1 * g);
    }
  }
  endQuarter() {
    this.emit({ t: 'buzzer' });
    this.ballStop();
    this.qDone = this.q;
    const s0 = this.teams[0].score, s1 = this.teams[1].score;
    if (this.q >= 4 && s0 !== s1) { this.phase = 'ended'; this.emit({ t: 'end' }); return; }
    this.phase = 'qbreak';
    this.emit({ t: 'qend', q: this.q });
  }
  // called by UI after the break overlay
  resume() {
    if (this.phase !== 'qbreak') return;
    const was = this.q;
    this.q++;
    const half = was === 2;
    for (const T of this.teams) {
      T.fouls = 0; T.timeouts = Math.max(T.timeouts, 0);
      for (const a of T.players) a.stamina = Math.min(100, a.stamina + (half ? 28 : 12));
    }
    if (half) { this.teams[0].dir = -1; this.teams[1].dir = 1; }
    this.clock = this.q <= 4 ? 600 : 300;
    if (this.q === 5) { for (const T of this.teams) T.timeouts += 1; }
    this.phase = 'dead'; this.pt = 0.1;
    this.doSubs();
    for (const T of this.teams) T.on.forEach((a, i) => { const c = C.toCourt(24 - i * 2.5, -4 + i * 2, T.dir); a.x = clamp(c.x, 1, L - 1); a.y = clamp(c.y, 1.5, W - 1.5); a.vx = a.vy = 0; a.st = 'idle'; });
    const t = this.q === 2 || this.q === 3 ? 1 - this.tip : this.q === 4 ? this.tip : this.rng() < 0.5 ? 0 : 1;
    this.next = { team: t, spot: { x: L / 2, y: -0.7 }, kind: 'side' };
    this.emit({ t: 'qstart', q: this.q });
  }

  // ---------------------------------------------------------------- actors
  moveActor(a, dt) {
    if (a.stagT > 0) a.stagT -= dt;
    if (a.burstT > 0) a.burstT -= dt;
    if (a.stlCd > 0) a.stlCd -= dt;
    if (a.noPick > 0) a.noPick -= dt;
    if (a.mvCd > 0) a.mvCd -= dt;
    if (a.mvT > 0) { a.mvT -= dt; if (a.mvT <= 0) a.mv = ''; }
    if (a.call > 0) a.call -= dt;
    if (a.stT > 0) { a.stT -= dt; if (a.stT <= 0 && (a.st === 'steal' || a.st === 'block' || a.st === 'jump')) a.st = 'idle'; }
    const shooting = a.st === 'shoot' && a.sh && !a.sh.released && a.sh.type === 'ft';
    let lim = this.vmax(a) * (a.sprint ? 1.22 : 1) * (a.burstT > 0 ? 1.28 : 1) * (a.stagT > 0 ? 0.25 : 1) * (a.hasBall ? 0.95 : 1);
    let wx = a.dvx, wy = a.dvy;
    const wl = hyp(wx, wy);
    if (wl > lim) { wx = wx / wl * lim; wy = wy / wl * lim; }
    if (shooting || a.st === 'steal') { wx *= 0.25; wy *= 0.25; }
    const air = a.z > 0;
    const ac = (13 + 11 * a.r.acc / 100) * (air ? 0.08 : 1) * (a.stagT > 0 ? 0.5 : 1);
    let ddx = wx - a.vx, ddy = wy - a.vy; const dl = hyp(ddx, ddy);
    if (dl > ac * dt) { ddx = ddx / dl * ac * dt; ddy = ddy / dl * ac * dt; }
    a.vx += ddx; a.vy += ddy;
    a.x += a.vx * dt; a.y += a.vy * dt;
    if (!a.inb) {
      const mx = clamp(a.x, 0.25, L - 0.25), my = clamp(a.y, 0.25, W - 0.25);
      if (mx !== a.x || my !== a.y) {
        const out = a.x < -0.05 || a.x > L + 0.05 || a.y < -0.05 || a.y > W + 0.05;
        if (out) { a.x += (mx - a.x) * Math.min(1, dt * 5); a.y += (my - a.y) * Math.min(1, dt * 5); }
        else { a.x = mx; a.y = my; }
        if (a.x === mx) { } else { a.vx *= 0.5; }
      }
    }
    if (a.z > 0 || a.vz > 0) {
      a.vz -= G * dt; a.z += a.vz * dt;
      if (a.z <= 0) {
        a.z = 0; a.vz = 0;
        if (a.st === 'shoot') { if (a.sh && !a.sh.released) { /* landed w/o release */ a.sh.rel = true; if (a.sh.type === 'jump') { a.sh.q = 0.1; this.releaseShot(a); } } a.st = 'idle'; a.sh = null; a.stT = 0; }
        else if (a.st === 'block' || a.st === 'jump') a.st = 'idle';
        this.emit({ t: 'land', a });
      }
    }
    const sp = hyp(a.vx, a.vy);
    if (a.look) { const lx = a.look.x - a.x, ly = a.look.y - a.y, ll = hyp(lx, ly); if (ll > 0.05) { a.fx += (lx / ll - a.fx) * Math.min(1, dt * 12); a.fy += (ly / ll - a.fy) * Math.min(1, dt * 12); } }
    else if (sp > 0.5 && a.st !== 'shoot') { a.fx += (a.vx / sp - a.fx) * Math.min(1, dt * 10); a.fy += (a.vy / sp - a.fy) * Math.min(1, dt * 10); }
    const fl = hyp(a.fx, a.fy) || 1; a.fx /= fl; a.fy /= fl;
    a.ph += sp * dt * 1.35;
  }
  separate() {
    const A = this.all;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const p = A[i], q = A[j];
      const dx = q.x - p.x, dy = q.y - p.y, d = hyp(dx, dy);
      if (d < 0.8 && d > 0.001 && (p.z < 0.3 || q.z < 0.3)) {
        const o = (0.8 - d) * 0.5, wp = q.r.str / (p.r.str + q.r.str), wq = 1 - wp;
        const nx = dx / d, ny = dy / d;
        p.x -= nx * o * wp * 2; p.y -= ny * o * wp * 2; q.x += nx * o * wq * 2; q.y += ny * o * wq * 2;
        const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
        if (rv < 0) { const imp = rv * 0.25; p.vx += nx * imp * wp * 2; p.vy += ny * imp * wp * 2; q.vx -= nx * imp * wq * 2; q.vy -= ny * imp * wq * 2; }
      }
    }
  }

  // ---------------------------------------------------------------- ball
  handPos(a) {
    const b = this.ball;
    if (a.st === 'shoot' && a.sh && !a.sh.released) {
      const t = a.sh.t;
      return { x: a.x + a.fx * 0.18, y: a.y + a.fy * 0.18, z: a.z + (t < 0.12 ? 1.0 + t * 8 : 2.0 + Math.min(0.45, (t - 0.12) * 1.6)) };
    }
    const k = a.inb ? 1.0 : 0;
    if (a.inb) return { x: a.x + a.fx * 0.3, y: a.y + a.fy * 0.3, z: 1.7 };
    const sp = hyp(a.vx, a.vy);
    const ph = b.dph;
    const hi = Math.abs(Math.sin(ph));
    const side = (a.mv === 'cross') ? Math.sin(a.mvT * 14) * 0.5 : 0.22;
    void k;
    return { x: a.x + a.fx * (0.42 + (sp > 4 ? 0.25 : 0)) - a.fy * side, y: a.y + a.fy * (0.42 + (sp > 4 ? 0.25 : 0)) + a.fx * side, z: 0.12 + (0.55 + sp * 0.06) * hi };
  }
  stepBall(dt) {
    const b = this.ball;
    switch (b.state) {
      case 'held': {
        const h = b.holder;
        if (!h) { b.state = 'loose'; break; }
        const sp = hyp(h.vx, h.vy);
        b.dphPrev = b.dph; b.dph += dt * (6.2 + sp * 0.9);
        const p = this.handPos(h);
        b.x = p.x; b.y = p.y; b.z = p.z;
        if (h.st !== 'shoot' && !h.inb && Math.floor(b.dph / Math.PI) !== Math.floor(b.dphPrev / Math.PI)) this.emit({ t: 'bounce', v: 0.45, a: h });
        h.holdT += dt;
        break;
      }
      case 'pass': {
        const p = b.pass; p.t += dt;
        const s = Math.min(1, p.t / p.T);
        b.x = p.sx + (p.tx - p.sx) * s; b.y = p.sy + (p.ty - p.sy) * s;
        if (p.kind === 'bounce') {
          if (s < 0.55) b.z = 0.12 + (p.sz - 0.12) * (1 - s / 0.55); else { b.z = 0.12 + 0.95 * ((s - 0.55) / 0.45); if (!p.bounced) { p.bounced = true; this.emit({ t: 'bounce', v: 0.7 }); } }
        } else if (p.kind === 'over') b.z = 1.8 + 1.1 * Math.sin(Math.PI * s) * (1 - 0.0 * s);
        else b.z = 1.15 + (p.sz - 1.15) * Math.max(0, 1 - s * 3) + 0.28 * Math.sin(Math.PI * s);
        if (b.x < 0 || b.x > L || b.y < 0 || b.y > W) {
          if (p.entered) { this.outOfBounds(b.x, b.y, p.from.team); return; }
        } else p.entered = true;
        // interception
        for (const d of this.teams[1 - p.from.team].on) {
          if (d.stagT > 0) continue;
          const dd = hyp(d.x - b.x, d.y - b.y);
          if (dd < 0.75 && b.z < 2.5 + d.z) {
            const rate = (2.0 + 4.0 * d.r.stl / 100) * (1 - dd / 0.75) * this.par(d.team).steal;
            if (this.rng() < rate * dt && p.t > 0.08) {
              p.from.s.tov++; d.s.stl++; this.emit({ t: 'steal', a: d, v: p.from }); this.give(d); this.crowd = Math.min(1, this.crowd + 0.15); return;
            }
          }
        }
        if (s >= 1) {
          const to = p.to;
          if (hyp(to.x - b.x, to.y - b.y) < 1.7 && !to.out) this.give(to);
          else {
            let near = null, nd = 1.1;
            for (const a of this.teams[p.from.team].on) { const d = hyp(a.x - b.x, a.y - b.y); if (d < nd && a !== p.from) { nd = d; near = a; } }
            if (near) this.give(near);
            else { const sx = (p.tx - p.sx) / p.T, sy = (p.ty - p.sy) / p.T; b.state = 'loose'; b.vx = sx * 0.6; b.vy = sy * 0.6; b.vz = 0; b.pass = null; b.rebPending = false; b.last = p.from.team; this.emit({ t: 'fumble' }); }
          }
        }
        break;
      }
      case 'shot': {
        const s = b.shot, pz = b.z;
        s.tt += dt;
        b.vz -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.vz < 0 && pz > RIM_Z && b.z <= RIM_Z) this.rimResolve();
        else if (b.z <= 0.12 && b.vz < 0) { b.z = 0.12; b.state = 'loose'; b.shot = null; b.rebPending = true; b.shotTeam = s.team; if (s.ft) this.ftResult(false); }
        break;
      }
      case 'net': {
        b.vz -= G * dt * 0.6; b.z += b.vz * dt;
        if (b.z <= 0.4) { b.state = 'loose'; b.z = 0.4; b.vz = -b.vz * 0.4; b.vx = this.rng.range(-0.6, 0.6); b.vy = this.rng.range(-0.6, 0.6); }
        break;
      }
      case 'loose': {
        b.vz -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        if (b.z <= 0.12) {
          b.z = 0.12;
          if (b.vz < -0.8) { this.emit({ t: 'bounce', v: Math.min(1, -b.vz / 6) }); }
          b.vz = -b.vz * 0.72; if (Math.abs(b.vz) < 0.9) b.vz = 0;
          b.vx *= 0.9; b.vy *= 0.9;
        }
        if (b.z <= 0.13) { b.vx *= 1 - Math.min(1, dt * 0.6); b.vy *= 1 - Math.min(1, dt * 0.6); }
        if (this.phase === 'live') {
          if ((b.x < -0.05 || b.x > L + 0.05 || b.y < -0.05 || b.y > W + 0.05) && !(b.z > 3.2 && hyp(b.x - C.hoopPos(1).x, b.y - W / 2) < 1.0)) { this.outOfBounds(clamp(b.x, -1, L + 1), clamp(b.y, -1, W + 1), b.last); return; }
          this.tryPickup();
        }
        break;
      }
      default: break;
    }
  }
  tryPickup() {
    const b = this.ball;
    if (b.z > 3.4) return;
    let best = null, bs = -1e9;
    for (const a of this.all) {
      if (a.noPick > 0 || a.stagT > 0.2 || a.out) continue;
      const d = hyp(a.x - b.x, a.y - b.y);
      const reach = 2.25 + (a.hgt - 190) * 0.012 + a.z;
      if (d < 0.95 && b.z <= reach && b.z >= Math.max(0, a.z - 0.5)) {
        const s = a.r.reb * 0.9 + 14 * (1 - d / 0.95) + (a.z > 0.2 ? 10 : 0) + this.rng() * 30 + a.r.str * 0.2 + (b.rebPending && a.team !== b.shotTeam ? 4 : 0);
        if (s > bs) { bs = s; best = a; }
      }
    }
    if (!best) return;
    const off = b.rebPending && best.team === b.shotTeam;
    if (b.rebPending) {
      best.s.reb++; if (off) best.s.oreb++; else best.s.dreb++;
      this.emit({ t: 'reb', a: best, off }); b.rebPending = false;
    }
    const prevPoss = this.poss;
    this.give(best);
    if (off && prevPoss === best.team) { this.sc = Math.max(14, this.sc); }
  }
}
