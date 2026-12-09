// Headless engine tests: run full AI-vs-AI games and check rules/statistics sanity.
import { Match, makeKit } from '../src/js/sim.js';
import { TEAMS, genRoster, autoLineup } from '../src/js/data.js';

function mk(hi, ai, opts = {}) {
  const H = TEAMS[hi], A = TEAMS[ai];
  const hr = autoLineup(genRoster(H, 1)), ar = autoLineup(genRoster(A, 1));
  return new Match(Object.assign({
    home: { team: H, roster: hr, kit: makeKit(H, false), tactics: { off: 'balanced', def: 'man' } },
    away: { team: A, roster: ar, kit: makeKit(A, true, H), tactics: { off: 'balanced', def: 'man' } },
    qSec: 120, diff: 3, user: null, seed: opts.seed || 7,
  }, opts));
}
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL:', msg); } };

function runGame(m, maxSec = 4000) {
  let t = 0, steps = 0; const evc = {};
  while (m.phase !== 'ended' && t < maxSec) {
    if (m.phase === 'qbreak') m.resume();
    m.update(1 / 30, null); t += 1 / 30; steps++;
    for (const e of m.drain()) evc[e.t] = (evc[e.t] || 0) + 1;
    for (const a of m.all) {
      if (!isFinite(a.x) || !isFinite(a.y) || !isFinite(a.z)) { ok(false, 'NaN actor ' + a.name.en); return { t, evc, bad: true }; }
    }
    const b = m.ball; if (!isFinite(b.x + b.y + b.z)) { ok(false, 'NaN ball'); return { t, evc, bad: true }; }
  }
  return { t, evc, steps };
}

const N = +process.argv[2] || 6;
const t0 = Date.now();
let tot = [0, 0], games = 0, stats = { fga: 0, fgm: 0, tpa: 0, tpm: 0, fta: 0, ftm: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0 };
for (let g = 0; g < N; g++) {
  const m = mk(g % 12, (g * 5 + 3) % 12 === g % 12 ? (g + 1) % 12 : (g * 5 + 3) % 12, { seed: 100 + g });
  const r = runGame(m);
  ok(m.phase === 'ended', 'game ended (g' + g + ') phase=' + m.phase + ' t=' + r.t.toFixed(0) + ' q=' + m.q);
  const s0 = m.teams[0].score, s1 = m.teams[1].score;
  ok(s0 !== s1, 'no tie at end');
  let sum0 = 0; for (const a of m.teams[0].players) sum0 += a.s.pts; ok(sum0 === s0, 'player pts sum == team score ' + sum0 + ' vs ' + s0);
  tot[0] += s0; tot[1] += s1; games++;
  for (const T of m.teams) for (const a of T.players) for (const k in stats) stats[k] += a.s[k] || 0;
  console.log(`g${g} ${TEAMS[g % 12].en} ${s0}-${s1} q=${m.q} real=${(r.t).toFixed(0)}s events:`, JSON.stringify(r.evc).slice(0, 220));
}
console.log('avg pts/team', (tot[0] + tot[1]) / (2 * games), 'in', ((Date.now() - t0) / 1000).toFixed(1), 's');
const gs = games * 2;
console.log('per team/game', Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, +(v / gs).toFixed(1)])));
console.log('FG%', (stats.fgm / stats.fga * 100).toFixed(1), '3P%', (stats.tpm / stats.tpa * 100).toFixed(1), 'FT%', (stats.ftm / Math.max(1, stats.fta) * 100).toFixed(1));
if (fails) { console.log(fails + ' failures'); process.exit(1); } else console.log('ALL OK');
