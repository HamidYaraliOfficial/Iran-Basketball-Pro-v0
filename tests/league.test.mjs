import { newLeague, advance, standings, userGame, nextSeason, newCup, cupAdvance, cupUserGame, userEliminated, spendPoint, applyCareerGame, trainSession, contractOffers, moveTeam, orderedRoster } from '../src/js/league.js';
import { genPlayer } from '../src/js/data.js';
import { makeRng } from '../src/js/rng.js';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const lg = newLeague({ userTeam: 'ths', qSec: 240 });
let guard = 0;
while (lg.phase !== 'done' && guard++ < 80) advance(lg, null);
ok(lg.phase === 'done', 'season ends'); ok(lg.champions.length === 1, 'champion');
const st = standings(lg); console.log(st.slice(0, 4).map((x) => x.id + ' ' + x.w + '-' + x.l).join(', '), 'champ', lg.champ, 'games', lg.results.length);
ok(st.every((s) => s.w + s.l === 22), 'each team 22 games');
const avg = lg.results.filter((r) => r.ph === 'regular').reduce((a, r) => a + r.hs + r.as, 0) / lg.results.filter((r) => r.ph === 'regular').length / 2;
console.log('avg pts per team', avg.toFixed(1));
nextSeason(lg); ok(lg.season === 2 && lg.round === 0, 'next season');
for (let i = 0; i < 3; i++) { const lg2 = newLeague({ userTeam: 'yka', qSec: 180 }); let g = 0; while (lg2.phase !== 'done' && g++ < 80) advance(lg2, null); ok(lg2.phase === 'done', 'season ' + i); }
// career
const rng = makeRng(5); const me = genPlayer(rng, 'SG', 66, 'me-1', { num: 7, team: 'kal' }); me.name = { fa: 'من', en: 'Me' };
const lc = newLeague({ userTeam: 'kal', mode: 'player', player: me });
ok(orderedRoster(lc, 'kal').slice(0, 5).includes(me), 'career player starts');
const r = applyCareerGame(lc, [{ id: me.id, pts: 22, reb: 3, ast: 9, stl: 1, blk: 0, sec: 900, s: { tpm: 3 } }], true);
console.log('career', r.xp, r.ach); ok(spendPoint(lc, 'thr'), 'spend point');
console.log('train', trainSession(lc, 'shoot'));
console.log('offers', contractOffers(lc)); moveTeam(lc, contractOffers(lc)[0].team); ok(lc.userTeam !== 'kal', 'moved');
const cup = newCup({ userTeam: 'ths', size: 8 }); let c = 0; while (!cup.champ && c++ < 10) cupAdvance(cup, null);
ok(!!cup.champ, 'cup champ ' + cup.champ);
console.log(bad ? bad + ' failures' : 'LEAGUE OK');
process.exit(bad ? 1 : 0);
