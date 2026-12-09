// Menu / management UI (DOM). All strings go through i18n.
import { save, persist, resetAll, flush } from './save.js';
import { t, setLang, pname, tname, aname, lang } from './i18n.js';
import { TEAMS, teamById, POS, ATTR, SHOES, ACCESS, ARENA_SKINS, NATIONS, SKIN, makeCustomPlayer, autoLineup, genRoster, calcOvr } from './data.js';
import { makeKit } from './sim.js';
import * as LG from './league.js';
import { drawAvatar } from './render.js';
import { Game } from './game.js';
import { sfx, setVolume, initAudio } from './audio.js';
import { DRILLS } from './training.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const root = () => $('#ui');
const stack = [];
const S = { q: { home: 'ths', away: 'iza', arena: 'home', qSec: 240, diff: 3 }, hub: { tab: 'next' }, pick: null, cr: null, rs: null, qSec: 240, diff: 3, role: 'coach', cupSize: 8, shop: 'shoe', modal: null };

// ------------------------------------------------------------------ router
export function go(name, props) { stack.push({ name, props: props || {} }); render(); }
export function replace(name, props) { stack[stack.length - 1] = { name, props: props || {} }; render(); }
export function home() { stack.length = 0; stack.push({ name: 'home', props: {} }); render(); }
export function back() {
  if (S.modal) { S.modal = null; render(); return true; }
  if (stack.length > 1) { stack.pop(); render(); return true; }
  return false;
}
export function canBack() { return !!S.modal || stack.length > 1; }
function cur() { return stack[stack.length - 1]; }
export function render() {
  const c = cur(); if (!c) return;
  const fn = SCREENS[c.name];
  const el = root(); const sc = el.querySelector('.body'); const top = sc ? sc.scrollTop : 0;
  el.innerHTML = fn(c.props) + (S.modal ? '<div class="modal" data-act="modalclose"><div class="mcard" data-stop="1">' + S.modal + '</div></div>' : '');
  const b = el.querySelector('.body'); if (b && c.keepScroll) b.scrollTop = top;
  const after = AFTER[c.name]; if (after) after(c.props);
}
export function toast(msg) {
  const e = $('#toast'); e.textContent = msg; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2400);
}
const setModal = (html) => { S.modal = html; render(); };

// ------------------------------------------------------------------ small components
const initials = (team) => esc(tname(team).replace(/[^\p{L}\p{N} ]/gu, '').split(' ').map((w) => w[0]).join('').slice(0, 2));
const badge = (team, sz) => '<i class="bdg" style="--a:' + team.c1 + ';--b:' + team.c2 + ';--sz:' + (sz || 40) + 'px">' + initials(team) + '</i>';
const top = (title, right) => '<header class="top"><button class="back" data-act="back" aria-label="' + esc(t('back')) + '"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h1>' + esc(title) + '</h1><span class="grow"></span>' + (right || '') + '<span class="coin" title="' + esc(t('coins')) + '"><u></u>' + save.wallet + '</span></header>';
const bar = (v) => '<span class="abar"><u style="width:' + Math.max(4, Math.min(100, v)) + '%" class="' + (v >= 80 ? 'hi' : v >= 65 ? 'mid' : 'lo') + '"></u></span>';
const dirNote = () => '<p class="note">' + esc(t('fictional_note')) + '</p>';
const opt = (act, key, val, cur, label) => '<button class="chip ' + (String(cur) === String(val) ? 'on' : '') + '" data-act="' + act + '" data-k="' + key + '" data-v="' + val + '">' + esc(label) + '</button>';
function teamRowOvr(lgm, id) { return Math.round(LG.tOvr(lgm, id)); }

// ------------------------------------------------------------------ screens
const SCREENS = {
  home() {
    const lgS = save.slots.league, crS = save.slots.career, cupS = save.slots.cup, mgS = save.slots.manager;
    const tile = (act, title, sub, cls, extra) => '<button class="tile ' + (cls || '') + '" data-act="' + act + '"' + (extra || '') + '><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></button>';
    return '<div class="home"><div class="hero"><svg class="logo" viewBox="0 0 120 120" width="92" height="92"><use href="#ibp-logo"/></svg><h1>' + esc(t('app_name')) + '</h1><p class="sub">Iran Basketball Pro</p><p class="by">' + esc(t('by')) + ' Hamid &amp; Hamed Yarali</p><p class="ver">v' + (window.__IBP_VERSION || '1.0.0') + '</p></div>' +
      '<div class="tiles">' + tile('quick', t('m_quick'), t('m_quick_s'), 'big') + tile('league', lgS ? t('m_continue_league') : t('m_league'), t('m_league_s')) + tile('career', crS ? t('m_continue_career') : t('m_career'), t('m_career_s')) + tile('manager', mgS ? t('m_continue_manager') : t('m_manager'), t('m_manager_s')) + tile('cup', cupS ? t('m_continue_cup') : t('m_cup'), t('m_cup_s')) + tile('training', t('m_training'), t('m_training_s')) + tile('shop', t('m_shop'), t('m_shop_s')) + tile('settings', t('m_settings'), t('m_settings_s')) + tile('about', t('m_about'), t('m_about_s'), 'small') + '</div></div>';
  },
  quick() {
    const q = S.q, sel = (k, v) => '<select data-act="qsel" data-k="' + k + '">' + TEAMS.map((x) => '<option value="' + x.id + '"' + (x.id === v ? ' selected' : '') + '>' + esc(tname(x)) + '</option>').join('') + '</select>';
    const H = teamById(q.home), A = teamById(q.away);
    return top(t('m_quick')) + '<div class="body"><div class="vsrow">' + '<div class="tcard">' + badge(H, 64) + '<label>' + esc(t('home')) + '</label>' + sel('home', q.home) + '</div><div class="vsx">VS</div><div class="tcard">' + badge(A, 64) + '<label>' + esc(t('away')) + '</label>' + sel('away', q.away) + '</div></div>' +
      '<div class="form"><label>' + esc(t('arena')) + '</label><div class="chips">' + opt('qopt', 'arena', 'home', q.arena, t('arena_home') + ' · ' + aname(H)) + opt('qopt', 'arena', 'away', q.arena, t('arena_away')) + opt('qopt', 'arena', 'neutral', q.arena, t('arena_neutral')) + '</div>' +
      '<label>' + esc(t('quarter_len')) + '</label><div class="chips">' + [2, 3, 4, 5, 8].map((m) => opt('qopt', 'qSec', m * 60, q.qSec, m + ' ' + t('min'))).join('') + '</div>' +
      '<label>' + esc(t('difficulty')) + '</label><div class="chips">' + [1, 2, 3, 4, 5].map((d) => opt('qopt', 'diff', d, q.diff, t('diff_' + d))).join('') + '</div></div>' +
      '<button class="btn pri wide" data-act="quickgo">' + esc(t('start')) + '</button></div>';
  },
  pick(p) {
    return top(p.title) + '<div class="body"><div class="grid4">' + TEAMS.map((x) => '<button class="tc" data-act="pickteam" data-id="' + x.id + '" style="--a:' + x.c1 + '">' + badge(x, 46) + '<b>' + esc(tname(x)) + '</b><span>' + esc(aname(x)) + '</span><em>' + esc(t('rating')) + ' ' + p.ovr[x.id] + '</em></button>').join('') + '</div>' + dirNote() + '</div>';
  },
  leagueNew(p) {
    const team = teamById(S.pick);
    return top(p.title) + '<div class="body"><div class="vsrow">' + '<div class="tcard">' + badge(team, 64) + '<b>' + esc(tname(team)) + '</b><span>' + esc(aname(team)) + '</span></div></div>' +
      '<div class="form">' + (p.slot === 'manager' ? '<p class="note">' + esc(t('manager_desc')) + '</p>' : '') + '<label>' + esc(t('quarter_len')) + '</label><div class="chips">' + [2, 3, 4, 5].map((m) => opt('lopt', 'qSec', m * 60, S.qSec, m + ' ' + t('min'))).join('') + '</div>' +
      '<label>' + esc(t('difficulty')) + '</label><div class="chips">' + [1, 2, 3, 4, 5].map((d) => opt('lopt', 'diff', d, S.diff, t('diff_' + d))).join('') + '</div></div><button class="btn pri wide" data-act="leaguego" data-slot="' + p.slot + '">' + esc(t('start_season')) + '</button></div>';
  },
  hub(p) {
    const lg = save.slots[p.slot]; if (!lg) return top('') + '<div class="body"></div>';
    const T = teamById(lg.userTeam), rec = lg.teams[lg.userTeam];
    const tabs = ['next', 'table', 'sched', 'roster', 'tac', 'club', 'stats'];
    if (lg.mode === 'player') tabs.splice(1, 0, 'me');
    if (lg.phase !== 'regular') tabs.splice(lg.mode === 'player' ? 2 : 1, 0, 'po');
    if (!tabs.includes(S.hub.tab)) S.hub.tab = 'next';
    const stage = lg.phase === 'regular' ? t('round') + ' ' + (lg.round + 1) + '/' + LG.ROUNDS : lg.phase === 'playoffs' ? t('st_' + lg.po.stage) : t('season_done');
    return top(tname(T), '<span class="meta">' + esc(t('season')) + ' ' + lg.season + ' · ' + esc(stage) + ' · ' + rec.w + '-' + rec.l + '</span><button class="ico" data-act="hubmenu" aria-label="menu">⋯</button>') +
      '<nav class="tabs">' + tabs.map((k) => '<button class="tab ' + (S.hub.tab === k ? 'on' : '') + '" data-act="tab" data-k="' + k + '">' + esc(t('tab_' + k)) + '</button>').join('') + '</nav><div class="body">' + HUB[S.hub.tab](lg, p.slot) + '</div>';
  },
  cupNew() {
    const team = teamById(S.pick);
    return top(t('m_cup')) + '<div class="body"><div class="vsrow"><div class="tcard">' + badge(team, 64) + '<b>' + esc(tname(team)) + '</b></div></div><div class="form"><label>' + esc(t('cup_size')) + '</label><div class="chips">' + [4, 8].map((n) => opt('lopt', 'cupSize', n, S.cupSize, n + ' ' + t('teams'))).join('') + '</div>' +
      '<label>' + esc(t('quarter_len')) + '</label><div class="chips">' + [2, 3, 4, 5].map((m) => opt('lopt', 'qSec', m * 60, S.qSec, m + ' ' + t('min'))).join('') + '</div><label>' + esc(t('difficulty')) + '</label><div class="chips">' + [1, 2, 3, 4, 5].map((d) => opt('lopt', 'diff', d, S.diff, t('diff_' + d))).join('') + '</div></div><button class="btn pri wide" data-act="cupgo">' + esc(t('start_cup')) + '</button></div>';
  },
  cup() {
    const cup = save.slots.cup; if (!cup) return top('') + '<div class="body"></div>';
    const ug = LG.cupUserGame(cup);
    const rounds = cup.rounds.map((r, i) => '<div class="rnd"><h4>' + esc(t('st_' + (r.length === 1 ? 'F' : r.length === 2 ? 'SF' : r.length === 4 ? 'QF' : 'R16'))) + '</h4>' + r.map((g) => '<div class="mu ' + (g.a === cup.userTeam || g.b === cup.userTeam ? 'me' : '') + '"><span class="' + (g.winner === g.a ? 'w' : '') + '">' + esc(tname(teamById(g.a))) + '<b>' + (g.res ? g.res[0] : '') + '</b></span><span class="' + (g.winner === g.b ? 'w' : '') + '">' + esc(tname(teamById(g.b))) + '<b>' + (g.res ? g.res[1] : '') + '</b></span></div>').join('') + '</div>').join('');
    let act = '';
    if (cup.champ) act = '<div class="banner">' + esc(t('cup_champ', { n: tname(teamById(cup.champ)) })) + '</div><button class="btn pri wide" data-act="cupend">' + esc(t('finish_cup')) + '</button>';
    else if (ug) act = '<div class="row2"><button class="btn pri" data-act="cupplay">' + esc(t('play_match')) + '</button><button class="btn" data-act="cupsim">' + esc(t('sim_match')) + '</button></div>';
    else act = '<p class="note">' + esc(t('cup_out')) + '</p><button class="btn pri wide" data-act="cupsimall">' + esc(t('sim_rest')) + '</button>';
    return top(t('m_cup')) + '<div class="body"><div class="bracket">' + rounds + '</div>' + act + '</div>';
  },
  careerNew() {
    const c = S.cr;
    const range = (k, label, mn, mx, v, unit) => '<label>' + esc(label) + ' <b id="v-' + k + '">' + v + ' ' + unit + '</b></label><input type="range" data-act="crrange" data-k="' + k + '" min="' + mn + '" max="' + mx + '" value="' + v + '">';
    const sw = SKIN.map((c2, i) => '<button class="sw ' + (c.skin === i ? 'on' : '') + '" data-act="crset" data-k="skin" data-v="' + i + '" style="background:' + c2 + '"></button>').join('');
    const hairs = [0, 1, 2, 3, 4].map((i) => opt('crset', 'hair', i, c.hair, t('hair_' + i))).join('');
    const shoes = SHOES.filter((s) => save.owned.shoe.includes(s.id)).map((s) => '<button class="sw ' + (c.shoe === s.id ? 'on' : '') + '" data-act="crset" data-k="shoe" data-v="' + s.id + '" style="background:' + s.c + '"></button>').join('');
    const accs = ACCESS.filter((s) => save.owned.acc.includes(s.id)).map((s) => opt('crset', 'acc', s.id, c.acc, t('acc_' + s.id))).join('');
    return top(t('m_career')) + '<div class="body creator"><div class="prev"><canvas id="avatar" width="220" height="300"></canvas><div class="pov" id="pov"></div></div><div class="form"><label>' + esc(t('p_name')) + '</label><input type="text" maxlength="22" data-act="crname" value="' + esc(c.name) + '" placeholder="' + esc(t('p_name_ph')) + '">' +
      '<label>' + esc(t('p_pos')) + '</label><div class="chips">' + POS.map((p) => opt('crset', 'pos', p, c.pos, p)).join('') + '</div>' + range('hgt', t('p_height'), 175, 222, c.hgt, 'cm') + range('wgt', t('p_weight'), 70, 140, c.wgt, 'kg') + range('num', t('p_number'), 0, 99, c.num, '') +
      '<label>' + esc(t('p_nation')) + '</label><select data-act="crset" data-k="nat">' + NATIONS.map((n, i) => '<option value="' + i + '"' + (c.nat === i ? ' selected' : '') + '>' + esc(lang() === 'fa' ? n[0] : n[1]) + '</option>').join('') + '</select>' +
      '<label>' + esc(t('p_skin')) + '</label><div class="sws">' + sw + '</div><label>' + esc(t('p_hair')) + '</label><div class="chips">' + hairs + opt('crset', 'beard', c.beard ? 0 : 1, c.beard, t('beard')) + '</div>' +
      '<label>' + esc(t('p_shoes')) + '</label><div class="sws">' + shoes + '</div><label>' + esc(t('p_acc')) + '</label><div class="chips">' + accs + '</div>' +
      '<label>' + esc(t('p_team')) + '</label><select data-act="crset" data-k="team">' + TEAMS.map((x) => '<option value="' + x.id + '"' + (c.team === x.id ? ' selected' : '') + '>' + esc(tname(x)) + '</option>').join('') + '</select>' +
      '<button class="btn pri wide" data-act="careergo">' + esc(t('start_career')) + '</button></div></div>';
  },
  training() {
    const cards = DRILLS.map((d) => { const b = save.drills[d]; return '<button class="drill" data-act="drill" data-id="' + d + '"><b>' + esc(t('drill_' + d)) + '</b><span>' + esc(t('drilld_' + d)) + '</span><em>' + esc(t('best')) + ': ' + (b ? b.best + '/' + b.max : '—') + '</em></button>'; }).join('');
    return top(t('m_training')) + '<div class="body"><p class="note">' + esc(t('training_note')) + '</p><div class="grid3">' + cards + '</div></div>';
  },
  shop() {
    const tabs = [['shoe', 'p_shoes'], ['acc', 'p_acc'], ['arena', 'arena_floor']];
    const list = S.shop === 'shoe' ? SHOES : S.shop === 'acc' ? ACCESS : ARENA_SKINS;
    const card = (it) => {
      const own = save.owned[S.shop].includes(it.id), eq = save.equip[S.shop] === it.id;
      const nm = S.shop === 'shoe' ? t('shoe_' + it.id) : S.shop === 'acc' ? t('acc_' + it.id) : t('floor_' + it.id);
      const prev = S.shop === 'shoe' ? '<i class="shoe" style="background:' + it.c + '"></i>' : S.shop === 'acc' ? '<i class="shoe acc"></i>' : '<i class="shoe fl ' + it.id + '"></i>';
      return '<div class="item ' + (eq ? 'eq' : '') + '">' + prev + '<b>' + esc(nm) + '</b>' + (own ? '<button class="btn ' + (eq ? '' : 'pri') + '" data-act="equip" data-id="' + it.id + '"' + (eq ? ' disabled' : '') + '>' + esc(eq ? t('equipped') : t('equip')) + '</button>' : '<button class="btn pri" data-act="buy" data-id="' + it.id + '" data-p="' + it.price + '">' + esc(t('buy')) + ' · ' + it.price + '</button>') + '</div>';
    };
    return top(t('m_shop')) + '<nav class="tabs">' + tabs.map((k) => '<button class="tab ' + (S.shop === k[0] ? 'on' : '') + '" data-act="shoptab" data-k="' + k[0] + '">' + esc(t(k[1])) + '</button>').join('') + '</nav><div class="body"><p class="note">' + esc(t('shop_note')) + '</p><div class="grid4">' + list.map(card).join('') + '</div></div>';
  },
  settings() {
    const s = save.settings;
    const row = (label, ctl) => '<div class="srow"><label>' + esc(label) + '</label><div class="chips">' + ctl + '</div></div>';
    const o = (k, v, lab) => opt('set', k, v, s[k], lab);
    return top(t('m_settings')) + '<div class="body">' +
      row(t('language'), o('lang', 'fa', 'فارسی') + o('lang', 'en', 'English')) +
      row(t('graphics'), ['low', 'medium', 'high', 'ultra'].map((q) => o('quality', q, t('q_' + q))).join('')) +
      row(t('fps'), [30, 60, 90].map((f) => o('fps', f, f + ' FPS')).join('')) +
      row(t('camera'), ['broadcast', 'sideline', 'follow', 'dynamic'].map((c) => o('cam', c, t('cam_' + c))).join('')) +
      row(t('sensitivity'), [0.8, 1, 1.25].map((v) => o('sens', v, v === 1 ? t('normal') : v < 1 ? t('low') : t('high'))).join('')) +
      row(t('layout'), o('layout', 'right', t('lay_right')) + o('layout', 'left', t('lay_left'))) +
      row(t('btn_size'), [0.85, 1, 1.2].map((v) => o('btn', v, v === 1 ? t('normal') : v < 1 ? t('small') : t('large'))).join('')) +
      row(t('haptics'), o('haptics', true, t('on')) + o('haptics', false, t('off'))) +
      row(t('sound'), o('vol', 0.8, t('on')) + o('vol', 0, t('off'))) +
      row(t('commentary'), o('commentary', true, t('on')) + o('commentary', false, t('off'))) +
      row(t('replays'), o('replays', true, t('on')) + o('replays', false, t('off'))) +
      row(t('auto_subs'), o('autoSubs', true, t('on')) + o('autoSubs', false, t('off'))) +
      '<div class="srow"><label>' + esc(t('data')) + '</label><div class="chips"><button class="chip warn" data-act="resetsave">' + esc(t('reset_save')) + '</button></div></div></div>';
  },
  about() {
    return top(t('m_about')) + '<div class="body about"><svg class="logo" viewBox="0 0 120 120" width="96" height="96"><use href="#ibp-logo"/></svg><h2>' + esc(t('app_name')) + ' · Iran Basketball Pro</h2><p class="by big">' + esc(t('by')) + ' Hamid &amp; Hamed Yarali</p><p>' + esc(t('about_1')) + '</p><p>' + esc(t('about_2')) + '</p><p class="note">' + esc(t('fictional_note')) + '</p><p class="note">' + esc(t('about_lic')) + '</p><p class="note">v' + (window.__IBP_VERSION || '1.0.0') + '</p></div>';
  },
  simres(p) {
    const r = p.res, h = teamById(p.home), a = teamById(p.away);
    return top(t('result')) + '<div class="body"><div class="bigscore"><span style="--c:' + h.c1 + '">' + esc(tname(h)) + '<b>' + r.hs + '</b></span><span style="--c:' + a.c1 + '"><b>' + r.as + '</b>' + esc(tname(a)) + '</span></div>' + (p.lines || []).map((x) => '<p class="ok">' + esc(x) + '</p>').join('') + '<button class="btn pri wide" data-act="simdone" data-slot="' + p.slot + '">' + esc(t('continue')) + '</button></div>';
  },
};
const AFTER = {
  careerNew() { drawPrev(); },
};
function drawPrev() {
  const cv = $('#avatar'); if (!cv) return; const c = S.cr;
  const T = teamById(c.team), shoe = SHOES.find((s) => s.id === c.shoe) || SHOES[0];
  drawAvatar(cv.getContext('2d'), cv.width, cv.height, { hgt: c.hgt, kit: makeKit(T, false), skin: c.skin, hair: c.hair, beard: c.beard, acc: c.acc, shoe: shoe.c, num: c.num });
  const p = previewPlayer(); const pov = $('#pov'); if (pov) pov.innerHTML = '<b>' + p.ovr + '</b><span>' + esc(t('rating')) + '</span>';
}
function previewPlayer() { const c = S.cr; return makeCustomPlayer({ name: c.name || 'P', pos: c.pos, hgt: c.hgt, wgt: c.wgt, num: c.num, nat: c.nat, skin: c.skin, hair: c.hair, beard: c.beard, acc: c.acc, shoeC: '#fff' }); }

// ------------------------------------------------------------------ hub tabs
function nextGameCard(lg, slot) {
  if (lg.phase === 'done') {
    return '<div class="banner">' + esc(t('champion', { n: tname(teamById(lg.champ)) })) + '</div><button class="btn pri wide" data-act="nextseason" data-slot="' + slot + '">' + esc(t('next_season')) + '</button>' + (lg.mode === 'player' ? '<p class="note">' + esc(t('contract_hint')) + '</p>' : '');
  }
  const g = LG.userGame(lg);
  if (!g) return '<p class="note">' + esc(t('po_out')) + '</p><button class="btn pri wide" data-act="simpo" data-slot="' + slot + '">' + esc(t('sim_playoffs')) + '</button>';
  const H = teamById(g.home), A = teamById(g.away);
  const hO = teamRowOvr(lg, g.home), aO = teamRowOvr(lg, g.away);
  const inj = lg.teams[lg.userTeam].players.filter((p) => p.inj > 0);
  const manager = slot === 'manager';
  return '<div class="match"><div class="side">' + badge(H, 72) + '<b>' + esc(tname(H)) + '</b><span>' + esc(aname(H)) + '</span><em>' + esc(t('rating')) + ' ' + hO + '</em></div><div class="mid"><small>' + esc(g.label) + '</small><b>VS</b></div><div class="side">' + badge(A, 72) + '<b>' + esc(tname(A)) + '</b><span>' + esc(t('away')) + '</span><em>' + esc(t('rating')) + ' ' + aO + '</em></div></div>' +
    (inj.length ? '<p class="warn">' + esc(t('injured')) + ': ' + inj.map((p) => esc(pname(p, lang())) + ' (' + p.inj + ')').join('، ') + '</p>' : '') +
    '<div class="row2">' + (manager ? '' : '<button class="btn pri" data-act="playgame" data-slot="' + slot + '">' + esc(t('play_match')) + '</button>') + '<button class="btn ' + (manager ? 'pri' : '') + '" data-act="simgame" data-slot="' + slot + '">' + esc(t('sim_match')) + '</button></div>' +
    (lg.phase === 'regular' ? '<button class="btn wide" data-act="simseason" data-slot="' + slot + '">' + esc(t('sim_to_po')) + '</button>' : '') +
    (lg.mode === 'player' && lg.me ? '<p class="note">' + esc(t('career_hint')) + '</p>' : '');
}
const HUB = {
  next(lg, slot) { return nextGameCard(lg, slot); },
  table(lg) {
    const st = LG.standings(lg);
    return '<table class="tbl"><thead><tr><th>#</th><th class="nm">' + esc(t('team')) + '</th><th>W</th><th>L</th><th>PF</th><th>PA</th><th>+/-</th><th>Pts</th></tr></thead><tbody>' + st.map((r, i) => '<tr class="' + (r.id === lg.userTeam ? 'me ' : '') + (i < 8 ? 'q' : '') + '"><td>' + (i + 1) + '</td><td class="nm">' + badge(teamById(r.id), 22) + esc(tname(teamById(r.id))) + '</td><td>' + r.w + '</td><td>' + r.l + '</td><td>' + r.pf + '</td><td>' + r.pa + '</td><td>' + (r.diff > 0 ? '+' : '') + r.diff + '</td><td><b>' + r.pts + '</b></td></tr>').join('') + '</tbody></table><p class="note">' + esc(t('po_line')) + '</p>';
  },
  sched(lg) {
    const uid = lg.userTeam; let rows = '';
    lg.sched.forEach((games, r) => {
      const g = games.find((x) => x[0] === uid || x[1] === uid); if (!g) return;
      const home = g[0] === uid, opp = teamById(home ? g[1] : g[0]);
      const res = lg.results.find((x) => x.r === r && x.season === lg.season && x.h === g[0] && x.a === g[1]);
      let outc = '';
      if (res) { const mine = home ? res.hs : res.as, th = home ? res.as : res.hs; outc = '<b class="' + (mine > th ? 'w' : 'l') + '">' + (mine > th ? 'W' : 'L') + ' ' + mine + '-' + th + '</b>'; }
      rows += '<tr class="' + (r === lg.round && lg.phase === 'regular' ? 'me' : '') + '"><td>' + (r + 1) + '</td><td>' + esc(home ? t('home') : t('away')) + '</td><td class="nm">' + badge(opp, 22) + esc(tname(opp)) + '</td><td>' + outc + '</td></tr>';
    });
    return '<table class="tbl"><tbody>' + rows + '</tbody></table>';
  },
  roster(lg, slot) {
    const T = lg.teams[lg.userTeam], ord = LG.orderedRoster(lg, lg.userTeam);
    const rows = ord.map((p, i) => '<tr class="' + (i < 5 ? 'st ' : '') + (S.hub.sel === p.id ? 'sel ' : '') + (p.inj > 0 ? 'inj' : '') + '" data-act="rosterrow" data-id="' + p.id + '" data-slot="' + slot + '"><td>' + (i < 5 ? '★' : '') + '</td><td>' + p.num + '</td><td class="nm">' + esc(pname(p, lang())) + (p.inj > 0 ? ' ✚' : '') + '</td><td>' + p.pos + '</td><td>' + p.age + '</td><td><b>' + p.ovr + '</b></td><td>' + (p.st.gp ? (p.st.pts / p.st.gp).toFixed(1) : '—') + '</td><td><button class="mini" data-act="pinfo" data-id="' + p.id + '" data-slot="' + slot + '">i</button></td></tr>').join('');
    return '<p class="note">' + esc(t('roster_hint')) + '</p><div class="chips"><button class="chip ' + (T.auto ? 'on' : '') + '" data-act="autolineup" data-slot="' + slot + '">' + esc(t('auto_lineup')) + '</button></div><table class="tbl"><thead><tr><th></th><th>#</th><th class="nm">' + esc(t('player')) + '</th><th>' + esc(t('pos')) + '</th><th>' + esc(t('age')) + '</th><th>' + esc(t('ovr')) + '</th><th>' + esc(t('ppg')) + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>';
  },
  tac(lg, slot) {
    const T = lg.teams[lg.userTeam];
    const c = (k, vs, cur) => vs.map((v) => '<button class="tcc ' + (cur === v ? 'on' : '') + '" data-act="tact" data-k="' + k + '" data-v="' + v + '" data-slot="' + slot + '"><b>' + esc(t('tac_' + v)) + '</b><span>' + esc(t('tacd_' + v)) + '</span></button>').join('');
    return '<h4>' + esc(t('offense')) + '</h4><div class="grid4">' + c('off', ['balanced', 'fast', 'inside', 'three'], T.tactics.off) + '</div><h4>' + esc(t('defense')) + '</h4><div class="grid4">' + c('def', ['man', 'zone'], T.tactics.def) + '</div>';
  },
  club(lg, slot) {
    const T = lg.teams[lg.userTeam], cost = LG.facilityCost(lg);
    const fa = lg.fa.slice(0, 10).map((p) => '<tr><td class="nm">' + esc(pname(p, lang())) + '</td><td>' + p.pos + '</td><td>' + p.age + '</td><td><b>' + p.ovr + '</b></td><td>' + p.salary + '</td><td><button class="mini pri" data-act="sign" data-id="' + p.id + '" data-slot="' + slot + '">' + esc(t('sign')) + ' · ' + p.salary * 2 + '</button></td></tr>').join('');
    return '<div class="stats3"><div><b>' + lg.budget + '</b><span>' + esc(t('budget')) + '</span></div><div><b>' + LG.payroll(lg) + '</b><span>' + esc(t('payroll')) + '</span></div><div><b>' + T.facility + '/5</b><span>' + esc(t('facility')) + '</span></div></div>' +
      '<div class="row2"><button class="btn" data-act="upgrade" data-slot="' + slot + '"' + (T.facility >= 5 ? ' disabled' : '') + '>' + esc(t('upgrade_fac')) + (T.facility >= 5 ? '' : ' · ' + cost) + '</button></div><p class="note">' + esc(t('facility_hint')) + '</p><h4>' + esc(t('free_agents')) + '</h4><table class="tbl"><thead><tr><th class="nm">' + esc(t('player')) + '</th><th>' + esc(t('pos')) + '</th><th>' + esc(t('age')) + '</th><th>' + esc(t('ovr')) + '</th><th>' + esc(t('salary')) + '</th><th></th></tr></thead><tbody>' + fa + '</tbody></table>';
  },
  stats(lg) {
    const all = []; for (const id in lg.teams) for (const p of lg.teams[id].players) if (p.st.gp >= 2) all.push({ p, id });
    const top = (k, label) => '<div class="lead"><h4>' + esc(label) + '</h4>' + all.slice().sort((a, b) => b.p.st[k] / b.p.st.gp - a.p.st[k] / a.p.st.gp).slice(0, 8).map((r, i) => '<div class="lr"><i>' + (i + 1) + '</i><span>' + esc(pname(r.p, lang())) + ' <small>' + esc(tname(teamById(r.id))) + '</small></span><b>' + (r.p.st[k] / r.p.st.gp).toFixed(1) + '</b></div>').join('') + '</div>';
    return all.length ? '<div class="grid3">' + top('pts', t('ppg')) + top('reb', t('rpg')) + top('ast', t('apg')) + '</div>' : '<p class="note">' + esc(t('no_stats')) + '</p>';
  },
  po(lg) {
    const stages = (lg.po ? lg.po.hist : []).concat(lg.po && lg.phase === 'playoffs' ? [{ stage: lg.po.stage, series: lg.po.series }] : []);
    if (lg.phase === 'done' && lg.po) { /* final shown from hist */ }
    return stages.map((s) => '<div class="rnd"><h4>' + esc(t('st_' + s.stage)) + '</h4>' + s.series.map((x) => '<div class="mu"><span class="' + (x.winner === x.a ? 'w' : '') + '">' + esc(tname(teamById(x.a))) + '<b>' + x.w[0] + '</b></span><span class="' + (x.winner === x.b ? 'w' : '') + '">' + esc(tname(teamById(x.b))) + '<b>' + x.w[1] + '</b></span></div>').join('') + '</div>').join('') || '<p class="note">' + esc(t('po_none')) + '</p>';
  },
  me(lg) {
    const p = LG.findPlayer(lg, lg.me.pid), me = lg.me;
    const attrs = ATTR.map((k) => '<div class="at"><label>' + esc(t('a_' + k)) + '</label>' + bar(p.r[k]) + '<b>' + p.r[k] + '</b>' + (me.pts > 0 && p.r[k] < 99 ? '<button class="plus" data-act="spend" data-k="' + k + '">+</button>' : '') + '</div>').join('');
    const trained = lg.trainedRound === lg.round && lg.phase === 'regular';
    const foc = Object.keys(LG.TRAIN_FOCUS).map((k) => '<button class="chip" data-act="train" data-k="' + k + '"' + (trained ? ' disabled' : '') + '>' + esc(t('tr_' + k)) + '</button>').join('');
    const ach = ['pts20', 'dd', 'ast8', 'three3', 'def4', 'champ'].map((k) => '<span class="ach ' + (save.ach[k] ? 'on' : '') + '">' + esc(t('ach_' + k)) + '</span>').join('');
    let offers = '';
    if (lg.phase === 'done') offers = '<h4>' + esc(t('contract_offers')) + '</h4><div class="chips"><button class="chip on" data-act="stay">' + esc(t('stay')) + '</button>' + LG.contractOffers(lg).map((o) => '<button class="chip" data-act="movecareer" data-id="' + o.team + '">' + esc(tname(teamById(o.team))) + ' · ' + o.salary + '</button>').join('') + '</div>';
    return '<div class="prow"><canvas id="avatar2" width="110" height="150"></canvas><div class="pinfo"><h3>' + esc(pname(p, lang())) + ' <small>#' + p.num + ' · ' + p.pos + ' · ' + p.hgt + 'cm</small></h3><div class="statline"><b>' + p.ovr + '</b><span>' + esc(t('ovr')) + '</span></div><div class="xp"><u style="width:' + me.xp + '%"></u></div><small>' + esc(t('xp')) + ' ' + me.xp + '/100 · ' + esc(t('points_left')) + ': <b>' + me.pts + '</b></small></div></div><h4>' + esc(t('training_session')) + '</h4><div class="chips">' + foc + '</div>' + (trained ? '<p class="note">' + esc(t('trained_done')) + '</p>' : '') + '<div class="attrs">' + attrs + '</div><h4>' + esc(t('achievements')) + '</h4><div class="chips">' + ach + '</div>' + offers;
  },
};

// ------------------------------------------------------------------ actions
function arenaFor(H, A, mode) {
  const src = mode === 'away' ? A : H, ar = mode === 'neutral' ? { floor: '#d9a35f', paint: '#ff6a13', cap: 5000, fa: 'سالن ملی', en: 'National Hall' } : src.arena;
  return { floor: ar.floor, paint: ar.paint, cap: ar.cap, name: lang() === 'fa' ? ar.fa : ar.en };
}
function tspec(team, roster, tactics, away, other) { return { team, roster, kit: makeKit(team, away, other), tactics: Object.assign({}, tactics) }; }
function resumeUI() { render(); }

function startQuick() {
  const q = S.q; if (q.home === q.away) { toast(t('same_team')); return; }
  const H = teamById(q.home), A = teamById(q.away), seed = 9;
  const hr = autoLineup(genRoster(H, seed)), ar = autoLineup(genRoster(A, seed));
  hr.forEach((p) => (p.fat = 100)); ar.forEach((p) => (p.fat = 100));
  Game.start({
    home: tspec(H, hr, {}, false), away: tspec(A, ar, {}, true, H), qSec: q.qSec, diff: q.diff, user: 0, single: null,
    arena: arenaFor(H, A, q.arena), skin: q.arena === 'home' ? save.equip.arena : 'classic', mode: 'quick',
    onFinish(m) { const won = m.teams[0].score > m.teams[1].score; const c = won ? 40 : 12; save.wallet += c; save.stats.games++; if (won) save.stats.wins++; save.stats.points += m.teams[0].players.reduce((a, p) => a + p.s.pts, 0); persist(); return ['+' + c + ' ' + t('coins')]; },
    afterClose: resumeUI, onQuit: resumeUI,
  });
}
function leagueSpec(slot, g) {
  const lg = save.slots[slot], H = teamById(g.home), A = teamById(g.away);
  const hr = LG.orderedRoster(lg, g.home), ar = LG.orderedRoster(lg, g.away);
  hr.forEach((p) => (p.fat = 100)); ar.forEach((p) => (p.fat = 100));
  const side = g.home === lg.userTeam ? 0 : 1;
  return {
    home: tspec(H, hr, lg.teams[g.home].tactics, false), away: tspec(A, ar, lg.teams[g.away].tactics, true, H), qSec: lg.qSec, diff: lg.diff, user: side, single: lg.mode === 'player' ? lg.me.pid : null,
    arena: arenaFor(H, A, 'home'), skin: g.home === lg.userTeam ? save.equip.arena : 'classic', mode: slot,
    onTactics(tc) { lg.teams[lg.userTeam].tactics = Object.assign({}, tc); persist(); },
    onFinish(m) { return finishLeagueGame(slot, g, m); }, afterClose: () => { S.hub.tab = 'next'; resumeUI(); }, onQuit: resumeUI,
  };
}
function grantAch(id, lines) { if (!save.ach[id]) { save.ach[id] = true; save.wallet += 60; lines.push(t('ach_unlocked') + ': ' + t('ach_' + id) + ' (+60)'); } }
function finishLeagueGame(slot, g, m) {
  const lg = save.slots[slot], lines = [];
  const res = LG.matchResult(m);
  const side = g.home === lg.userTeam ? 0 : 1, won = (side === 0) === (res.hs > res.as);
  const mine = side === 0 ? res.boxH : res.boxA;
  for (const T of m.teams) for (const a of T.players) { a.p.fat = a.stamina; }
  const wasPlayoff = lg.phase === 'playoffs';
  LG.advance(lg, res);
  let c = won ? 40 : 12; if (wasPlayoff && won) c += 20;
  save.stats.games++; if (won) save.stats.wins++; save.stats.points += mine.reduce((a, b) => a + b.pts, 0);
  if (lg.mode === 'player') {
    const r = LG.applyCareerGame(lg, mine, won);
    lines.push('+' + r.xp + ' ' + t('xp')); if (r.ups) lines.push(t('point_gained', { n: r.ups }));
    r.ach.forEach((k) => grantAch(k, lines));
  }
  if (lg.phase === 'done' && lg.champ === lg.userTeam) { c += 300; lines.push(t('champion', { n: tname(teamById(lg.userTeam)) })); grantAch('champ', lines); }
  save.wallet += c; lines.unshift('+' + c + ' ' + t('coins'));
  persist(); return lines;
}
function simLeagueGame(slot) {
  const lg = save.slots[slot], g = LG.userGame(lg); if (!g) return;
  const res = LG.simUserGameScore(lg, g.home, g.away);
  const side = g.home === lg.userTeam ? 0 : 1, won = (side === 0) === (res.hs > res.as);
  const wasPlayoff = lg.phase === 'playoffs';
  LG.advance(lg, res);
  let c = won ? 25 : 8; if (wasPlayoff && won) c += 12;
  const lines = []; let champ = false;
  if (lg.phase === 'done' && lg.champ === lg.userTeam) { c += 300; champ = true; lines.push(t('champion', { n: tname(teamById(lg.userTeam)) })); }
  if (lg.mode === 'player') { const mine = side === 0 ? res.boxH : res.boxA; const r = LG.applyCareerGame(lg, mine, won); lines.push('+' + r.xp + ' ' + t('xp')); if (r.ups) lines.push(t('point_gained', { n: r.ups })); r.ach.forEach((k) => grantAch(k, lines)); }
  if (champ) grantAch('champ', lines);
  save.wallet += c; lines.unshift('+' + c + ' ' + t('coins')); persist();
  go('simres', { res, home: g.home, away: g.away, lines, slot });
}
function newSlot(slot) {
  const mode = slot === 'career' ? 'player' : slot === 'manager' ? 'manager' : 'coach';
  const o = { userTeam: S.pick, qSec: S.qSec, diff: S.diff, mode };
  if (slot === 'career') {
    const c = S.cr, shoe = SHOES.find((s) => s.id === c.shoe) || SHOES[0];
    o.userTeam = c.team; o.player = makeCustomPlayer({ name: c.name.trim() || t('p_name_def'), pos: c.pos, hgt: c.hgt, wgt: c.wgt, num: c.num, nat: c.nat, skin: c.skin, hair: c.hair, beard: c.beard, acc: c.acc, shoeC: shoe.c });
  }
  save.slots[slot] = LG.newLeague(o); persist();
}
function ovrMap() { const o = {}; for (const x of TEAMS) o[x.id] = Math.round(x.ovr - 3); return o; }
function startPick(title, slot, then) {
  S.pickThen = then; S.pickSlot = slot; go('pick', { title, ovr: ovrMap() });
}

const ACTS = {
  back() { back(); },
  modalclose(d, el, e) { if (e.target.dataset.act === 'modalclose') { S.modal = null; render(); } },
  quick() { go('quick'); },
  qsel(d, el) { S.q[d.k] = el.value; render(); },
  qopt(d) { S.q[d.k] = isNaN(+d.v) ? d.v : +d.v; render(); },
  quickgo() { startQuick(); },
  league() { openSlot('league'); },
  manager() { openSlot('manager'); },
  career() { openSlot('career'); },
  cup() { if (save.slots.cup) go('cup'); else startPick(t('pick_team'), 'cup', () => { replace('cupNew'); }); },
  training() { go('training'); },
  shop() { go('shop'); },
  settings() { go('settings'); },
  about() { go('about'); },
  pickteam(d) { S.pick = d.id; S.pickThen(d.id); },
  lopt(d) { const v = +d.v; if (d.k === 'qSec') S.qSec = v; else if (d.k === 'diff') S.diff = v; else if (d.k === 'cupSize') S.cupSize = v; render(); },
  leaguego(d) { newSlot(d.slot); stack.length = 1; go('hub', { slot: d.slot }); },
  tab(d) { S.hub.tab = d.k; S.hub.sel = null; const c = cur(); c.keepScroll = false; render(); if (d.k === 'me') drawMe(); },
  hubmenu() {
    const slot = cur().props.slot;
    setModal('<h3>' + esc(t('hub_menu')) + '</h3><button class="btn wide" data-act="exitsave">' + esc(t('save_exit')) + '</button><button class="btn wide warn" data-act="delslot" data-slot="' + slot + '">' + esc(t('delete_slot')) + '</button>');
  },
  exitsave() { S.modal = null; flush(); home(); },
  delslot(d) { S.modal = null; save.slots[d.slot] = null; persist(); home(); },
  playgame(d) { const lg = save.slots[d.slot], g = LG.userGame(lg); if (g) Game.start(leagueSpec(d.slot, g)); },
  simgame(d) { simLeagueGame(d.slot); },
  simdone(d) { stack.pop(); S.hub.tab = 'next'; render(); void d; },
  simseason(d) { const lg = save.slots[d.slot]; let n = 0; while (lg.phase === 'regular' && n++ < 40) LG.advance(lg, null); persist(); S.hub.tab = 'table'; toast(t('sim_done')); render(); },
  simpo(d) { const lg = save.slots[d.slot]; let n = 0; while (lg.phase === 'playoffs' && n++ < 20) LG.advance(lg, null); if (lg.phase === 'done' && lg.champ === lg.userTeam) { save.wallet += 300; } persist(); render(); },
  nextseason(d) { const lg = save.slots[d.slot]; LG.nextSeason(lg); persist(); S.hub.tab = 'next'; render(); },
  rosterrow(d, el, e) {
    if (e.target.closest('[data-act="pinfo"]')) return;
    const lg = save.slots[d.slot], T = lg.teams[lg.userTeam];
    if (!S.hub.sel) { S.hub.sel = d.id; render(); return; }
    if (S.hub.sel !== d.id) {
      const ord = LG.orderedRoster(lg, lg.userTeam).map((p) => p.id), i = ord.indexOf(S.hub.sel), j = ord.indexOf(d.id);
      [ord[i], ord[j]] = [ord[j], ord[i]]; T.order = ord; T.auto = false; persist();
    }
    S.hub.sel = null; render();
  },
  autolineup(d) { const lg = save.slots[d.slot], T = lg.teams[lg.userTeam]; if (T.auto) { T.order = LG.orderedRoster(lg, lg.userTeam).map((p) => p.id); T.auto = false; } else T.auto = true; persist(); render(); },
  pinfo(d) {
    const lg = save.slots[d.slot], p = LG.findPlayer(lg, d.id); if (!p) return;
    const at = ATTR.map((k) => '<div class="at"><label>' + esc(t('a_' + k)) + '</label>' + bar(p.r[k]) + '<b>' + p.r[k] + '</b></div>').join('');
    setModal('<h3>' + esc(pname(p, lang())) + ' <small>#' + p.num + ' · ' + p.pos + '</small></h3><p class="note">' + esc(t('ovr')) + ' <b>' + p.ovr + '</b> · ' + esc(t('age')) + ' ' + p.age + ' · ' + p.hgt + 'cm · ' + p.wgt + 'kg · ' + esc(t('salary')) + ' ' + p.salary + ' · ' + esc(t('contract')) + ' ' + p.years + 'y</p><div class="attrs">' + at + '</div>' + (p.st.gp ? '<p class="note">' + esc(t('season_avg')) + ': ' + (p.st.pts / p.st.gp).toFixed(1) + ' / ' + (p.st.reb / p.st.gp).toFixed(1) + ' / ' + (p.st.ast / p.st.gp).toFixed(1) + '</p>' : '') + '<div class="row2"><button class="btn warn" data-act="release" data-id="' + p.id + '" data-slot="' + d.slot + '">' + esc(t('release')) + '</button><button class="btn pri" data-act="modalclose">' + esc(t('close')) + '</button></div>');
  },
  release(d) { const lg = save.slots[d.slot]; const r = LG.releasePlayer(lg, d.id); S.modal = null; toast(r === 'ok' ? t('released') : r === 'min' ? t('roster_min') : t('cannot_release')); persist(); render(); },
  tact(d) { const lg = save.slots[d.slot]; lg.teams[lg.userTeam].tactics[d.k] = d.v; persist(); render(); },
  sign(d) { const lg = save.slots[d.slot]; const r = LG.signFreeAgent(lg, d.id); toast(r === 'ok' ? t('signed') : r === 'money' ? t('no_money') : t('roster_full')); persist(); render(); },
  upgrade(d) { const lg = save.slots[d.slot]; const r = LG.upgradeFacility(lg); toast(r === 'ok' ? t('upgraded') : t('no_money')); persist(); render(); },
  spend(d) { const lg = save.slots.career; if (LG.spendPoint(lg, d.k)) { sfx('good'); persist(); render(); drawMe(); } },
  train(d) { const lg = save.slots.career; const g = LG.trainSession(lg, d.k); if (g) { const keys = Object.keys(g); toast(keys.length ? t('trained', { a: keys.map((k) => t('a_' + k)).join('، ') }) : t('trained_none')); persist(); render(); drawMe(); } },
  stay() { toast(t('contract_ext')); },
  movecareer(d) { const lg = save.slots.career; LG.moveTeam(lg, d.id); persist(); toast(t('moved', { n: tname(teamById(d.id)) })); render(); },
  cupgo() { save.slots.cup = LG.newCup({ userTeam: S.pick, size: S.cupSize, qSec: S.qSec, diff: S.diff }); persist(); replace('cup'); },
  cupplay() {
    const cup = save.slots.cup, g = LG.cupUserGame(cup); if (!g) return;
    const H = teamById(g.a), A = teamById(g.b), R = LG.cupRosters(cup);
    R[g.a].forEach((p) => (p.fat = 100)); R[g.b].forEach((p) => (p.fat = 100));
    const side = g.a === cup.userTeam ? 0 : 1;
    Game.start({
      home: tspec(H, R[g.a], {}, false), away: tspec(A, R[g.b], {}, true, H), qSec: cup.qSec, diff: cup.diff, user: side, single: null, arena: arenaFor(H, A, 'home'), skin: g.a === cup.userTeam ? save.equip.arena : 'classic', mode: 'cup',
      onFinish(m) { const res = LG.matchResult(m); const won = (side === 0) === (res.hs > res.as); LG.cupAdvance(cup, res); const c = won ? 50 : 15; save.wallet += c; const l = ['+' + c + ' ' + t('coins')]; if (cup.champ === cup.userTeam) { save.wallet += 250; l.push('+250 ' + t('coins') + ' · ' + t('cup_champ', { n: tname(teamById(cup.userTeam)) })); } persist(); return l; },
      afterClose: resumeUI, onQuit: resumeUI,
    });
  },
  cupsim() { const cup = save.slots.cup, g = LG.cupUserGame(cup); if (!g) return; const lgL = { qSec: cup.qSec, teams: {} }; LG.cupAdvance(cup, null); persist(); void lgL; render(); },
  cupsimall() { const cup = save.slots.cup; let n = 0; while (!cup.champ && n++ < 6) LG.cupAdvance(cup, null); persist(); render(); },
  cupend() { save.slots.cup = null; persist(); home(); },
  crset(d, el) {
    const v = el.tagName === 'SELECT' ? el.value : d.v; const k = d.k;
    S.cr[k] = (k === 'pos' || k === 'shoe' || k === 'acc' || k === 'team') ? v : +v; render();
  },
  crrange(d, el) { S.cr[d.k] = +el.value; const lab = $('#v-' + d.k); if (lab) lab.textContent = el.value + (d.k === 'hgt' ? ' cm' : d.k === 'wgt' ? ' kg' : ' '); drawPrev(); },
  crname(d, el) { S.cr.name = el.value; },
  careergo() { const c = S.cr; if (!c.name.trim()) { toast(t('need_name')); return; } newSlot('career'); stack.length = 1; go('hub', { slot: 'career' }); },
  drill(d) {
    const lg = save.slots.career, p0 = lg && lg.me ? LG.findPlayer(lg, lg.me.pid) : null;
    const base = p0 || makeCustomPlayer({ name: t('p_name_def'), pos: 'SG', hgt: 192, wgt: 86, num: 7, nat: 0, skin: 2, hair: 1, beard: 0, acc: 'none', shoeC: '#fff', bonus: 8 });
    const player = JSON.parse(JSON.stringify(base)); player.id = 'drill-me'; player.fat = 100;
    Game.start({ drill: d.id, player, home: { team: TEAMS[0] }, away: { team: TEAMS[1] }, afterClose: resumeUI, onQuit: resumeUI, mode: 'drill' });
  },
  shoptab(d) { S.shop = d.k; render(); },
  buy(d) { const p = +d.p; if (save.wallet < p) { toast(t('no_coins')); return; } save.wallet -= p; save.owned[S.shop].push(d.id); save.equip[S.shop] = d.id; sfx('ok'); persist(); render(); },
  equip(d) { save.equip[S.shop] = d.id; sfx('click'); persist(); render(); },
  set(d) {
    let v = d.v; if (v === 'true') v = true; else if (v === 'false') v = false; else if (!isNaN(+v)) v = +v;
    save.settings[d.k] = v;
    if (d.k === 'lang') setLang(v); if (d.k === 'vol') setVolume(v);
    persist(); applyLang(); render();
  },
  resetsave() { setModal('<h3>' + esc(t('reset_save')) + '</h3><p>' + esc(t('reset_confirm')) + '</p><div class="row2"><button class="btn warn" data-act="resetyes">' + esc(t('yes')) + '</button><button class="btn pri" data-act="modalclose">' + esc(t('cancel')) + '</button></div>'); },
  resetyes() { resetAll(); S.modal = null; setLang(save.settings.lang); applyLang(); home(); },
};
function drawMe() {
  setTimeout(() => {
    const cv = $('#avatar2'); const lg = save.slots.career; if (!cv || !lg || !lg.me) return;
    const p = LG.findPlayer(lg, lg.me.pid), T = teamById(p.team);
    drawAvatar(cv.getContext('2d'), cv.width, cv.height, { hgt: p.hgt, kit: makeKit(T, false), skin: p.skin, hair: p.hair, beard: p.beard, acc: p.acc || 'none', shoe: p.shoeC || '#fff', num: p.num });
  }, 0);
}
function openSlot(slot) {
  if (save.slots[slot]) { S.hub.tab = 'next'; go('hub', { slot }); return; }
  S.qSec = 240; S.diff = 3;
  if (slot === 'career') {
    S.cr = { name: '', pos: 'SG', hgt: 192, wgt: 86, num: 7, nat: 0, skin: 2, hair: 1, beard: 0, shoe: save.equip.shoe, acc: save.equip.acc, team: TEAMS[Math.floor(Math.random() * 6) + 6].id };
    go('careerNew'); return;
  }
  startPick(t(slot === 'manager' ? 'm_manager' : 'm_league') + ' · ' + t('pick_team'), slot, () => { replace('leagueNew', { slot, title: t(slot === 'manager' ? 'm_manager' : 'm_league') }); });
}
export function applyLang() {
  document.documentElement.lang = save.settings.lang; document.documentElement.dir = save.settings.lang === 'fa' ? 'rtl' : 'ltr';
}
export function backAction() {
  if (Game.isActive()) { if (Game.overlay === 'pause') { Game.onOv({ target: { closest: () => ({ dataset: { a: 'resume' } }) } }); return 'game'; } if (Game.overlay) return 'game'; Game.pause(); return 'game'; }
  return back() ? 'menu' : 'exit';
}

export function initUI() {
  const el = root();
  el.addEventListener('click', (e) => {
    const t0 = e.target.closest('[data-act]'); if (!t0 || t0.tagName === 'SELECT' || t0.tagName === 'INPUT') return;
    if (t0.disabled) return;
    initAudio(); sfx('click');
    const f = ACTS[t0.dataset.act]; if (f) f(t0.dataset, t0, e);
  });
  el.addEventListener('change', (e) => { const t0 = e.target; if (t0.tagName === 'SELECT' && t0.dataset.act) { const f = ACTS[t0.dataset.act]; if (f) f(t0.dataset, t0, e); } });
  el.addEventListener('input', (e) => { const t0 = e.target; if ((t0.type === 'range' || t0.type === 'text') && t0.dataset.act) { const f = ACTS[t0.dataset.act]; if (f) f(t0.dataset, t0, e); } });
  applyLang(); home();
}
export const UI = { go, back, home, render };
void calcOvr; void resumeUI;
