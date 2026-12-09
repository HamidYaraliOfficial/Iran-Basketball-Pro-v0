// Training drills built on top of the match engine (single athlete, no opponents).
import { Match, makeKit } from './sim.js';
import * as C from './court.js';
import { TEAMS, genRoster, autoLineup } from './data.js';

export const DRILLS = ['ft', 'mid', 'three', 'layup', 'slalom'];
const SPOTS = {
  mid: [[4.6, 0], [4.2, 3.0], [4.2, -3.0], [4.9, 1.6], [4.9, -1.6]],
  three: [[3.0, 6.7], [6.2, 5.0], [8.2, 0], [6.2, -5.0], [3.0, -6.7]],
};

export class Drill extends Match {
  constructor(type, player) {
    const H = TEAMS[0], A = TEAMS[1];
    const hr = autoLineup(genRoster(H, 11)); hr.unshift(player); hr.length = 12;
    const ar = autoLineup(genRoster(A, 11));
    super({ home: { team: H, roster: hr, kit: makeKit(H, false) }, away: { team: A, roster: ar, kit: makeKit(A, true, H) }, qSec: 600, diff: 3, user: 0, single: player.id, seed: 5 });
    this.type = type; this.me = this.teams[0].on[0];
    this.teams[0].on = [this.me]; this.teams[1].on = []; this.refreshAll();
    this.user = 0; this.single = this.me.id; this.ctrl = this.me; this.phase = 'drill';
    this.made = 0; this.shots = 0; this.n = type === 'layup' ? 8 : type === 'slalom' ? 8 : 10;
    this.wait = 0; this.done = false; this.result = null; this.dir = 1; this.timer = 0; this.limit = type === 'slalom' ? 32 : 7; this.idx = 0; this.marks = [];
    this.teams[0].dir = 1;
    this.forceType = type === 'ft' ? 'ft' : null;
    this.me.inb = false; this.me.stamina = 100;
    this.setup(); this.emit({ t: 'drillstart' });
  }
  place(u, v) { const c = C.toCourt(u, v, 1); this.me.x = c.x; this.me.y = c.y; this.me.vx = this.me.vy = 0; this.me.dvx = this.me.dvy = 0; const h = C.hoopPos(1); const dx = h.x - c.x, dy = h.y - c.y, l = Math.hypot(dx, dy) || 1; this.me.fx = dx / l; this.me.fy = dy / l; }
  setup() {
    const me = this.me;
    me.st = 'idle'; me.sh = null; me.z = 0; me.vz = 0;
    this.ballStop(); this.give(me); this.timer = 0;
    const t = this.type;
    if (t === 'ft') { this.place(C.FT_U, 0); this.marks = [{ x: C.toCourt(C.FT_U, 0, 1).x, y: W2, r: 0.5, active: true }]; }
    else if (t === 'mid' || t === 'three') { const s = SPOTS[t][Math.floor(this.shots / 2) % SPOTS[t].length]; this.place(s[0], s[1]); const c = C.toCourt(s[0], s[1], 1); this.marks = [{ x: c.x, y: c.y, r: 0.6, active: true }]; }
    else if (t === 'layup') { const c = C.toCourt(15, (this.shots % 2 ? -1 : 1) * 3.5, 1); this.place(15, (this.shots % 2 ? -1 : 1) * 3.5); this.marks = [{ x: c.x, y: c.y, r: 0.6, active: true }]; }
    else if (t === 'slalom') {
      this.marks = []; for (let i = 0; i < 8; i++) { const c = C.toCourt(24 - i * 2.6, (i % 2 ? 1 : -1) * 4.2, 1); this.marks.push({ x: c.x, y: c.y, r: 0.9, active: i === 0, label: String(i + 1) }); }
      this.place(26.4, 0); this.me.fx = -1; this.me.fy = 0;
    }
  }
  res(made) {
    if (this.type === 'slalom') return;
    this.shots++; if (made) this.made++;
    this.wait = 1.2; this.emit({ t: 'drillres', made });
  }
  scoreFG(a, pts) { void a; void pts; this.res(true); }
  ftResult(made) { if (this.wait > 0) return; this.res(made); }
  rimMiss(a, pts, ft, foul) { super.rimMiss(a, pts, ft, foul); if (!ft) this.res(false); }
  callFoul() {}
  info() {
    if (this.type === 'slalom') return { a: this.idx + '/' + this.n, b: Math.max(0, this.limit - this.timer).toFixed(1) };
    return { a: this.made + '/' + this.shots, b: (this.shots + 1 > this.n ? this.n : this.shots + 1) + '/' + this.n };
  }
  finish() {
    this.done = true;
    if (this.type === 'slalom') { const left = Math.max(0, Math.floor(this.limit - this.timer)); this.result = { score: this.idx * 10 + (this.idx >= this.n ? left : 0), max: this.n * 10 + this.limit }; }
    else this.result = { score: this.made, max: this.n };
    this.emit({ t: 'drillend' });
  }
  update(dt, inp) {
    dt = Math.min(dt, 0.05); const a = this.me;
    if (this.done) return;
    this.time += dt; this.ball.netT += dt; this.timer += dt;
    a.sprint = !!inp.sprint && a.stamina > 4;
    const vm = this.vmax(a) * (a.sprint ? 1.22 : 1);
    const frozen = this.type === 'ft' || this.wait > 0;
    a.dvx = frozen ? 0 : inp.ax * vm; a.dvy = frozen ? 0 : inp.ay * vm; a.look = null; this.ctrl = a;
    if (a.hasBall && this.wait <= 0) {
      if (inp.aDown && a.st !== 'shoot') this.startShot(a, true);
      if (inp.cDown) this.crossover(a);
    }
    if (a.sh && a.sh.user && inp.aUp) a.sh.rel = true;
    this.stepShot(a, dt); this.moveActor(a, dt); this.stepBall(dt);
    for (let i = 0; i < 1; i++) { a.stamina = Math.min(100, a.stamina + dt * 6); }
    if (this.type === 'slalom') {
      const mk = this.marks[this.idx];
      if (mk && Math.hypot(a.x - mk.x, a.y - mk.y) < mk.r + 0.3) { mk.active = false; this.idx++; this.emit({ t: 'drillpoint' }); if (this.marks[this.idx]) this.marks[this.idx].active = true; }
      if (this.idx >= this.n || this.timer >= this.limit) this.finish();
      return;
    }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) { if (this.shots >= this.n) this.finish(); else this.setup(); } return; }
    if (this.type === 'layup' && this.timer > this.limit && this.ball.state === 'held' && a.st !== 'shoot') this.res(false);
  }
}
const W2 = C.W / 2;
