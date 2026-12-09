// A scripted "human" drives the user-control path (movement, shoot timing, pass, steal, block, switch) headlessly.
import { Match, makeKit, NOINP } from '../src/js/sim.js';
import { TEAMS, genRoster, autoLineup } from '../src/js/data.js';
import * as C from '../src/js/court.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
function game(seed, diff) {
  const H = TEAMS[0], A = TEAMS[5];
  const m = new Match({ home: { team: H, roster: autoLineup(genRoster(H, 3)), kit: makeKit(H, false) }, away: { team: A, roster: autoLineup(genRoster(A, 3)), kit: makeKit(A, true, H) }, qSec: 120, diff, user: 0, seed });
  let t = 0, held = 0, stuck = 0, lastPhaseChange = 0, lastPhase = '';
  while (m.phase !== 'ended' && t < 900) {
    if (m.phase === 'qbreak') m.resume();
    const inp = Object.assign({}, NOINP); const c = m.ctrl;
    if (m.phase === 'ft' && m.ft && m.user === m.ft.sh.team) {
      const sh = m.ft.sh;
      if (m.ft.st === 'wait' && m.ft.t > 1.2) inp.aDown = true;
      else if (sh.sh && !sh.sh.released && sh.sh.t >= sh.sh.apex - 0.01) inp.aUp = true;
    }
    if (c && m.phase === 'live') {
      const dir = m.teams[0].dir, h = C.hoopPos(dir);
      if (c.hasBall) {
        held += 1 / 60;
        const dx = h.x - c.x, dy = h.y - c.y, d = Math.hypot(dx, dy);
        if (c.st !== 'shoot') {
          inp.ax = dx / d; inp.ay = dy / d; inp.sprint = d > 8;
          if (d < 6.2 || held > 3.5) { inp.aDown = true; held = 0; }
          else if (Math.random() < 0.004) inp.bDown = true;
          if (Math.random() < 0.01) inp.cDown = true;
        } else if (c.sh && c.sh.user && c.sh.t >= c.sh.apex - 0.01) inp.aUp = true;
      } else {
        held = 0;
        const ref = m.ball.holder || m.ball;
        const dx = ref.x - c.x, dy = ref.y - c.y, d = Math.hypot(dx, dy) || 1;
        inp.ax = dx / d; inp.ay = dy / d; inp.sprint = d > 4;
        if (d < 1.3 && Math.random() < 0.03) inp.bDown = true;
        if (d < 2.2 && Math.random() < 0.01) inp.aDown = true;
        if (Math.random() < 0.003) inp.swDown = true;
      }
    }
    m.update(1 / 60, inp); t += 1 / 60; m.drain();
    if (m.phase !== lastPhase) { lastPhase = m.phase; lastPhaseChange = t; }
    if (t - lastPhaseChange > 40 && m.phase !== 'qbreak') { stuck++; ok(false, 'stuck in phase ' + m.phase + ' for 40s'); break; }
    for (const a of m.all) if (!isFinite(a.x + a.y + a.z)) { ok(false, 'NaN'); return m; }
  }
  return m;
}
let u = 0, o = 0, n = 0;
for (const diff of [1, 3, 5]) for (let s = 1; s <= 3; s++) {
  const m = game(40 + s, diff); n++;
  ok(m.phase === 'ended', 'ended diff' + diff + ' seed' + s + ' q=' + m.q);
  u += m.teams[0].score; o += m.teams[1].score;
  console.log('diff', diff, 'seed', s, m.teams[0].score + '-' + m.teams[1].score, 'fouls', m.teams[0].players.reduce((a, p) => a + p.s.pf, 0) + '/' + m.teams[1].players.reduce((a, p) => a + p.s.pf, 0), 'stl', m.teams[0].players.reduce((a, p) => a + p.s.stl, 0));
}
console.log('bot avg', (u / n).toFixed(1), 'vs', (o / n).toFixed(1));
ok(u > 0, 'user team scored');
console.log(bad ? bad + ' failures' : 'USERBOT OK'); process.exit(bad ? 1 : 0);
