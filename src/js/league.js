// League / season / playoffs / cup logic (no DOM).
import { makeRng, clamp, hashStr } from './rng.js';
import { TEAMS, teamById, genRoster, genFreeAgents, teamOvr, autoLineup, calcOvr, ATTR, POS, genPlayer } from './data.js';

export const ROUNDS = 22;
const paceFor = (qSec) => 0.075 * 4 * qSec;

export function newLeague(o) {
  const seed = (Math.random() * 4e9) >>> 0;
  const lg = {
    v: 1, seed, season: 1, mode: o.mode || 'coach', userTeam: o.userTeam, qSec: o.qSec || 240, diff: o.diff || 3,
    teams: {}, fa: genFreeAgents(seed), round: 0, results: [], phase: 'regular', po: null, champions: [], news: [],
    budget: 120, trainedRound: -1, me: null, history: [],
  };
  for (const t of TEAMS) {
    const players = genRoster(t, seed);
    lg.teams[t.id] = { id: t.id, players, tactics: { off: 'balanced', def: 'man' }, w: 0, l: 0, pf: 0, pa: 0, facility: 1, auto: true, order: players.map((p) => p.id) };
  }
  if (o.player) {
    const T = lg.teams[o.userTeam];
    const same = T.players.filter((p) => p.pos === o.player.pos).sort((a, b) => a.ovr - b.ovr);
    const out = (same[0] || T.players[T.players.length - 1]);
    T.players[T.players.indexOf(out)] = o.player;
    o.player.team = o.userTeam;
    T.order = T.players.map((p) => p.id); T.auto = false;
    // created player starts in the starting five
    const rest = T.players.filter((p) => p !== o.player);
    const starters = autoLineup(rest).slice(0, 4).concat([o.player]);
    T.order = starters.map((p) => p.id).concat(T.players.filter((p) => !starters.includes(p)).map((p) => p.id));
    lg.me = { pid: o.player.id, xp: 0, pts: 3, games: 0, best: 0, doubleDouble: 0 };
  }
  lg.sched = makeSchedule(TEAMS.map((t) => t.id), seed);
  return lg;
}

export function makeSchedule(ids, seed) {
  const rng = makeRng(seed ^ 0xabc123);
  const n = ids.length, arr = ids.slice();
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const games = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      games.push(r % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(games);
    arr.splice(1, 0, arr.pop());
  }
  const second = rounds.map((g) => g.map(([a, b]) => [b, a]));
  const all = rounds.concat(second);
  // light shuffle of round order within halves
  const sh = (xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
  return sh(all.slice(0, 11)).concat(sh(all.slice(11)));
}

export const roster = (lg, id) => lg.teams[id].players;
export const orderedRoster = (lg, id) => {
  const T = lg.teams[id];
  if (T.auto) return autoLineup(T.players);
  const map = new Map(T.players.map((p) => [p.id, p]));
  const ord = T.order.map((i) => map.get(i)).filter(Boolean);
  for (const p of T.players) if (!ord.includes(p)) ord.push(p);
  // injured starters drop to the bench
  const hurt = ord.filter((p, i) => i < 5 && p.inj > 0), fine = ord.filter((p, i) => i >= 5 && !(p.inj > 0));
  const out = ord.slice();
  hurt.forEach((h) => { const r = fine.shift(); if (r) { const a = out.indexOf(h), b = out.indexOf(r); out[a] = r; out[b] = h; } });
  return out;
};
export const tOvr = (lg, id) => teamOvr(lg.teams[id].players.filter((p) => !(p.inj > 0)));

export function standings(lg) {
  return Object.values(lg.teams).map((t) => ({ id: t.id, w: t.w, l: t.l, pf: t.pf, pa: t.pa, diff: t.pf - t.pa, pts: t.w * 2 + t.l }))
    .sort((a, b) => b.pts - a.pts || b.diff - a.diff || b.pf - a.pf);
}
export function userGame(lg) {
  const uid = lg.userTeam;
  if (lg.phase === 'regular') {
    const g = (lg.sched[lg.round] || []).find((x) => x[0] === uid || x[1] === uid);
    return g ? { home: g[0], away: g[1], label: 'R' + (lg.round + 1) } : null;
  }
  if (lg.phase === 'playoffs') {
    const s = lg.po.series.find((x) => !x.done && (x.a === uid || x.b === uid));
    if (!s) return null;
    const g = s.w[0] + s.w[1];
    const home = g % 2 === 0 ? s.a : s.b;
    return { home, away: home === s.a ? s.b : s.a, label: lg.po.stage + ' G' + (g + 1), series: s };
  }
  return null;
}

// -------------------------------------------------------------- abstract simulation
export function simScore(lg, hId, aId, rng) {
  const base = paceFor(lg.qSec);
  const sH = tOvr(lg, hId) + 2 + tactBonus(lg.teams[hId], lg.teams[aId]);
  const sA = tOvr(lg, aId) + tactBonus(lg.teams[aId], lg.teams[hId]);
  const k = base * 0.007;
  let hs = Math.round(base * 1.0 + (sH - sA) * k * 0.5 + rng.norm() * base * 0.085);
  let as = Math.round(base * 1.0 - (sH - sA) * k * 0.5 + rng.norm() * base * 0.085);
  hs = Math.max(10, hs); as = Math.max(10, as);
  if (hs === as) { if (rng() < 0.5 + (sH - sA) * 0.02) hs += 2; else as += 2; }
  return [hs, as];
}
function tactBonus(t, o) {
  let b = 0;
  if (t.tactics.off === 'three' && o.tactics.def === 'man') b += 0.4;
  if (t.tactics.off === 'inside' && o.tactics.def === 'zone') b -= 0.3;
  if (t.tactics.def === 'zone') b += 0.2;
  return b;
}
function distribute(lg, teamId, score, rng) {
  const ps = orderedRoster(lg, teamId).filter((p) => !(p.inj > 0)).slice(0, 9);
  const mins = [30, 29, 27, 25, 22, 16, 11, 8, 4].slice(0, ps.length);
  const ms = mins.reduce((a, b) => a + b, 0);
  const w = ps.map((p, i) => Math.pow(p.ovr / 70, 2.5) * mins[i] * (0.8 + rng() * 0.4) * (0.6 + 0.8 * (p.r.mid + p.r.thr + p.r.lay) / 210));
  const ws = w.reduce((a, b) => a + b, 0);
  let left = score; const pts = w.map((x) => { const v = Math.floor(score * x / ws); left -= v; return v; });
  while (left-- > 0) pts[Math.floor(rng() * Math.min(5, pts.length))]++;
  const rebT = Math.round(score * 0.44 + rng.norm() * 3), astT = Math.round(score * 0.2 + rng.norm() * 2);
  const wr = ps.map((p, i) => p.r.reb * mins[i] * (0.7 + rng() * 0.6)), war = ps.map((p, i) => p.r.pas * mins[i] * (0.7 + rng() * 0.6));
  const sr = wr.reduce((a, b) => a + b, 0), sa = war.reduce((a, b) => a + b, 0);
  return ps.map((p, i) => ({ id: p.id, pts: pts[i], reb: Math.round(rebT * wr[i] / sr), ast: Math.round(astT * war[i] / sa), stl: rng() < 0.2 + p.r.stl / 250 ? 1 + (rng() < 0.2 ? 1 : 0) : 0, blk: rng() < p.r.blk / 400 ? 1 : 0, sec: mins[i] / ms * 40 * 60 }));
}
function applyBox(lg, teamId, box) {
  const T = lg.teams[teamId];
  for (const b of box) {
    const p = T.players.find((x) => x.id === b.id); if (!p) continue;
    p.st.gp++; p.st.pts += b.pts; p.st.reb += b.reb; p.st.ast += b.ast; p.st.stl += b.stl; p.st.blk += b.blk; p.st.min += Math.round(b.sec / 60);
  }
}
function maybeInjure(lg, teamId, rng, rate) {
  for (const p of lg.teams[teamId].players.slice(0, 8)) if (!(p.inj > 0) && rng() < rate) { p.inj = rng.int(1, 4); lg.news.unshift({ k: 'inj', t: lg.teams[teamId].id, p: p.id, r: lg.round }); }
}

function recordGame(lg, h, a, hs, as, boxH, boxA, user) {
  const H = lg.teams[h], A = lg.teams[a];
  if (lg.phase === 'regular') {
    H.pf += hs; H.pa += as; A.pf += as; A.pa += hs;
    if (hs > as) { H.w++; A.l++; } else { A.w++; H.l++; }
  }
  applyBox(lg, h, boxH); applyBox(lg, a, boxA);
  lg.results.push({ r: lg.phase === 'regular' ? lg.round : -1, h, a, hs, as, user: !!user, season: lg.season, ph: lg.phase });
  if (lg.results.length > 400) lg.results.splice(0, lg.results.length - 400);
}

// userRes: {hs, as, boxH, boxA} when the user played the game for real (or null to sim it)
export function advance(lg, userRes) {
  const rng = makeRng(lg.seed ^ (lg.round * 977 + lg.season * 31 + (lg.results.length * 13)));
  const uid = lg.userTeam;
  for (const T of Object.values(lg.teams)) for (const p of T.players) { if (p.inj > 0) p.inj--; p.fat = 100; }
  if (lg.phase === 'regular') {
    const games = lg.sched[lg.round];
    for (const [h, a] of games) {
      const isUser = h === uid || a === uid;
      if (isUser && userRes) { recordGame(lg, h, a, userRes.hs, userRes.as, userRes.boxH, userRes.boxA, true); continue; }
      const [hs, as] = simScore(lg, h, a, rng);
      recordGame(lg, h, a, hs, as, distribute(lg, h, hs, rng), distribute(lg, a, as, rng), isUser);
    }
    for (const id of Object.keys(lg.teams)) maybeInjure(lg, id, rng, id === uid ? 0.012 : 0.01);
    lg.round++;
    if (lg.round >= ROUNDS) startPlayoffs(lg);
    return;
  }
  if (lg.phase === 'playoffs') {
    for (const s of lg.po.series) {
      if (s.done) continue;
      const g = s.w[0] + s.w[1], home = g % 2 === 0 ? s.a : s.b, away = home === s.a ? s.b : s.a;
      const isUser = home === uid || away === uid;
      let hs, as, bh, ba;
      if (isUser && userRes) { hs = userRes.hs; as = userRes.as; bh = userRes.boxH; ba = userRes.boxA; }
      else { [hs, as] = simScore(lg, home, away, rng); bh = distribute(lg, home, hs, rng); ba = distribute(lg, away, as, rng); }
      recordGame(lg, home, away, hs, as, bh, ba, isUser);
      const winner = hs > as ? home : away;
      s.w[winner === s.a ? 0 : 1]++;
      s.games.push([home, hs, as]);
      const need = Math.floor(s.best / 2) + 1;
      if (s.w[0] >= need || s.w[1] >= need) { s.done = true; s.winner = s.w[0] >= need ? s.a : s.b; }
    }
    if (lg.po.series.every((s) => s.done)) nextStage(lg);
  }
}
export function simUserGameScore(lg, h, a) {
  const rng = makeRng((Math.random() * 4e9) >>> 0);
  const [hs, as] = simScore(lg, h, a, rng);
  return { hs, as, boxH: distribute(lg, h, hs, rng), boxA: distribute(lg, a, as, rng) };
}

function startPlayoffs(lg) {
  const st = standings(lg).slice(0, 8).map((x) => x.id);
  lg.phase = 'playoffs';
  const mk = (a, b, best) => ({ a, b, best, w: [0, 0], done: false, winner: null, games: [] });
  lg.po = { stage: 'QF', series: [mk(st[0], st[7], 3), mk(st[3], st[4], 3), mk(st[1], st[6], 3), mk(st[2], st[5], 3)], hist: [] };
}
function nextStage(lg) {
  const w = lg.po.series.map((s) => s.winner);
  lg.po.hist.push({ stage: lg.po.stage, series: lg.po.series });
  const mk = (a, b, best) => ({ a, b, best, w: [0, 0], done: false, winner: null, games: [] });
  if (lg.po.stage === 'QF') { lg.po.stage = 'SF'; lg.po.series = [mk(w[0], w[1], 3), mk(w[2], w[3], 3)]; }
  else if (lg.po.stage === 'SF') { lg.po.stage = 'F'; lg.po.series = [mk(w[0], w[1], 5)]; }
  else { lg.phase = 'done'; lg.champions.push({ season: lg.season, team: w[0] }); lg.champ = w[0]; }
}
export function userEliminated(lg) {
  if (lg.phase !== 'playoffs') return lg.phase === 'done';
  return !lg.po.series.some((s) => !s.done && (s.a === lg.userTeam || s.b === lg.userTeam));
}
export function userMadePlayoffs(lg) { return standings(lg).slice(0, 8).some((x) => x.id === lg.userTeam); }
export function seedOf(lg, id) { return standings(lg).findIndex((x) => x.id === id) + 1; }

// -------------------------------------------------------------- new season & progression
export function nextSeason(lg) {
  const rng = makeRng(lg.seed ^ (lg.season * 7919));
  for (const T of Object.values(lg.teams)) {
    const fac = T.id === lg.userTeam ? T.facility : 1;
    for (const p of T.players) { developPlayer(p, rng, fac, T.id === lg.userTeam); p.st = { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, min: 0 }; p.inj = 0; p.years--; if (p.years <= 0 && T.id !== lg.userTeam) p.years = rng.int(1, 3); }
    T.w = T.l = T.pf = T.pa = 0;
  }
  lg.season++; lg.round = 0; lg.phase = 'regular'; lg.po = null; lg.results = []; lg.champ = null; lg.trainedRound = -1;
  lg.seed = (lg.seed * 1664525 + 1013904223) >>> 0;
  lg.sched = makeSchedule(TEAMS.map((t) => t.id), lg.seed);
  lg.fa = genFreeAgents(lg.seed);
  lg.budget += 60;
}
export function developPlayer(p, rng, fac, mine) {
  p.age++;
  let d;
  if (p.age <= 23) d = rng.range(0.5, 3.8) + p.pot * 0.4; else if (p.age <= 29) d = rng.range(-1, 1.8); else if (p.age <= 33) d = rng.range(-2.5, 0.5); else d = rng.range(-4, -0.5);
  if (mine) d += (fac - 1) * 0.35;
  for (const k of ATTR) {
    let x = d + rng.norm() * 1.2;
    if (['spd', 'acc', 'jmp'].includes(k) && p.age > 29) x -= 0.8;
    if (['mid', 'thr', 'ft', 'oaw', 'daw', 'pas'].includes(k) && p.age > 29) x += 0.8;
    p.r[k] = clamp(Math.round(p.r[k] + x), 30, 99);
  }
  p.ovr = calcOvr(p);
}

// -------------------------------------------------------------- manager actions
export function signFreeAgent(lg, pid) {
  const T = lg.teams[lg.userTeam], i = lg.fa.findIndex((p) => p.id === pid);
  if (i < 0) return 'none';
  const p = lg.fa[i];
  if (T.players.length >= 14) return 'full';
  if (lg.budget < p.salary * 2) return 'money';
  lg.budget -= p.salary * 2; lg.fa.splice(i, 1);
  p.team = T.id; p.id = T.id + '-' + hashStr(p.id + lg.season).toString(36); p.years = 2;
  T.players.push(p); T.order.push(p.id);
  return 'ok';
}
export function releasePlayer(lg, pid) {
  const T = lg.teams[lg.userTeam];
  if (T.players.length <= 9) return 'min';
  if (lg.me && lg.me.pid === pid) return 'me';
  const i = T.players.findIndex((p) => p.id === pid); if (i < 0) return 'none';
  const [p] = T.players.splice(i, 1); T.order = T.order.filter((x) => x !== pid);
  p.team = null; lg.fa.push(p); lg.budget += Math.round(p.salary * 0.5);
  return 'ok';
}
export function upgradeFacility(lg) {
  const T = lg.teams[lg.userTeam], cost = 30 + T.facility * 30;
  if (T.facility >= 5) return 'max';
  if (lg.budget < cost) return 'money';
  lg.budget -= cost; T.facility++; return 'ok';
}
export const facilityCost = (lg) => 30 + lg.teams[lg.userTeam].facility * 30;
export function payroll(lg) { return lg.teams[lg.userTeam].players.reduce((a, p) => a + p.salary, 0); }

// -------------------------------------------------------------- result extraction from a played Match
export function matchResult(m) {
  const box = (T) => T.players.map((a) => ({ id: a.id, pts: a.s.pts, reb: a.s.reb, ast: a.s.ast, stl: a.s.stl, blk: a.s.blk, sec: a.s.sec, s: a.s })).filter((b) => b.sec > 0 || b.pts > 0);
  const injured = [];
  return { hs: m.teams[0].score, as: m.teams[1].score, boxH: box(m.teams[0]), boxA: box(m.teams[1]), injured, overtime: m.q > 4 };
}

// -------------------------------------------------------------- career player
export function xpForGame(b, won) {
  if (!b) return 10;
  return Math.round(10 + b.pts * 1.6 + b.reb * 1.2 + b.ast * 1.6 + b.stl * 2 + b.blk * 2 + (won ? 12 : 0));
}
export function applyCareerGame(lg, box, won) {
  const me = lg.me; if (!me) return { xp: 0, ups: 0, ach: [] };
  const b = box.find((x) => x.id === me.pid);
  const xp = xpForGame(b, won);
  me.xp += xp; me.games++;
  let ups = 0; while (me.xp >= 100) { me.xp -= 100; me.pts++; ups++; }
  const ach = [];
  if (b) {
    me.best = Math.max(me.best, b.pts);
    if (b.pts >= 10 && b.reb >= 10) me.doubleDouble++;
    if (b.pts >= 20) ach.push('pts20');
    if (b.pts >= 10 && b.reb >= 10) ach.push('dd');
    if (b.ast >= 8) ach.push('ast8');
    if (b.s && b.s.tpm >= 3) ach.push('three3');
    if (b.stl >= 4 || b.blk >= 4) ach.push('def4');
  }
  return { xp, ups, ach, b };
}
export function spendPoint(lg, attr) {
  const me = lg.me; if (!me || me.pts <= 0) return false;
  const p = findPlayer(lg, me.pid); if (!p || p.r[attr] >= 99) return false;
  p.r[attr]++; me.pts--; p.ovr = calcOvr(p); return true;
}
export const TRAIN_FOCUS = {
  shoot: ['mid', 'thr', 'ft'], hand: ['hnd', 'pas', 'oaw'], def: ['daw', 'stl', 'blk'], ath: ['spd', 'acc', 'jmp', 'sta'], inside: ['lay', 'dnk', 'reb', 'str'],
};
export function trainSession(lg, focus) {
  if (lg.trainedRound === lg.round && lg.phase === 'regular') return null;
  const p = findPlayer(lg, lg.me.pid); const rng = makeRng((Math.random() * 4e9) >>> 0);
  const keys = TRAIN_FOCUS[focus]; const gains = {};
  const fac = lg.teams[lg.userTeam].facility;
  for (const k of keys) { if (rng() < 0.45 + fac * 0.07 && p.r[k] < 99) { p.r[k]++; gains[k] = 1; } }
  p.ovr = calcOvr(p); lg.trainedRound = lg.round;
  return gains;
}
export function findPlayer(lg, pid) { for (const T of Object.values(lg.teams)) { const p = T.players.find((x) => x.id === pid); if (p) return p; } return null; }
export function contractOffers(lg) {
  const p = findPlayer(lg, lg.me.pid); const rng = makeRng(lg.seed ^ 0x77);
  const ids = Object.keys(lg.teams).filter((id) => id !== p.team).sort(() => rng() - 0.5).slice(0, 3);
  return ids.map((id) => ({ team: id, salary: Math.max(2, Math.round(p.salary * (0.9 + rng() * 0.6))) }));
}
export function moveTeam(lg, newId) {
  const p = findPlayer(lg, lg.me.pid); const from = lg.teams[p.team], to = lg.teams[newId];
  from.players = from.players.filter((x) => x !== p); from.order = from.order.filter((x) => x !== p.id);
  const worst = to.players.slice().sort((a, b) => a.ovr - b.ovr)[0];
  to.players[to.players.indexOf(worst)] = p; p.team = newId;
  const starters = autoLineup(to.players.filter((x) => x !== p)).slice(0, 4).concat([p]);
  to.order = starters.map((x) => x.id).concat(to.players.filter((x) => !starters.includes(x)).map((x) => x.id)); to.auto = false;
  worst.team = null; lg.fa.push(worst);
  // old team order cleanup
  from.auto = true;
  lg.userTeam = newId;
}

// -------------------------------------------------------------- cup (single elimination)
export function newCup(o) {
  const seed = (Math.random() * 4e9) >>> 0, rng = makeRng(seed);
  const ids = TEAMS.map((t) => t.id).filter((id) => id !== o.userTeam).sort(() => rng() - 0.5).slice(0, o.size - 1);
  ids.push(o.userTeam); ids.sort(() => rng() - 0.5);
  const cup = { seed, userTeam: o.userTeam, size: o.size, qSec: o.qSec || 240, diff: o.diff || 3, rounds: [], round: 0, champ: null, out: false, rosters: null };
  const first = []; for (let i = 0; i < ids.length; i += 2) first.push({ a: ids[i], b: ids[i + 1], res: null, winner: null });
  cup.rounds.push(first);
  return cup;
}
export function cupRosters(cup) {
  const m = {};
  for (const t of TEAMS) m[t.id] = autoLineup(genRoster(t, cup.seed));
  return m;
}
export function cupStageName(cup) { const n = cup.rounds[cup.round].length; return n === 1 ? 'F' : n === 2 ? 'SF' : n === 4 ? 'QF' : 'R16'; }
export function cupUserGame(cup) {
  if (cup.champ || cup.out) return null;
  return cup.rounds[cup.round].find((g) => !g.winner && (g.a === cup.userTeam || g.b === cup.userTeam)) || null;
}
export function cupAdvance(cup, userRes) {
  const rng = makeRng(cup.seed ^ (cup.round * 131 + 5));
  const R = cupRosters(cup);
  const lgLike = { qSec: cup.qSec, teams: Object.fromEntries(TEAMS.map((t) => [t.id, { players: R[t.id], tactics: { off: 'balanced', def: 'man' } }])) };
  for (const g of cup.rounds[cup.round]) {
    if (g.winner) continue;
    const isUser = g.a === cup.userTeam || g.b === cup.userTeam;
    let as, bs;
    if (isUser && userRes) { as = userRes.hs; bs = userRes.as; }
    else [as, bs] = simScore(lgLike, g.a, g.b, rng);
    g.res = [as, bs]; g.winner = as > bs ? g.a : g.b;
  }
  const done = cup.rounds[cup.round];
  if (done.some((g) => !g.winner)) return;
  if (!done.some((g) => g.winner === cup.userTeam)) cup.out = true;
  if (done.length === 1) { cup.champ = done[0].winner; return; }
  const next = []; for (let i = 0; i < done.length; i += 2) next.push({ a: done[i].winner, b: done[i + 1].winner, res: null, winner: null });
  cup.rounds.push(next); cup.round++;
}
