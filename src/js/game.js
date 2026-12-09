// Game session controller: owns the canvas loop, HUD, controls, replay and in-match overlays.
import { Match } from './sim.js';
import { Drill } from './training.js';
import { Renderer, snap } from './render.js';
import { Controls } from './input.js';
import { sfx, setCrowd, initAudio, suspendAudio, resumeAudio } from './audio.js';
import { save, persist } from './save.js';
import { t, commentary, pname, tname } from './i18n.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const POSN = ['PG', 'SG', 'SF', 'PF', 'C'];

export const Game = {
  m: null, spec: null, running: false, paused: false, overlay: null, replay: null, rec: [], recT: 0, lastReplay: -99, inited: false,
  init() {
    if (this.inited) return; this.inited = true;
    this.cv = $('#cv'); this.r = new Renderer(this.cv); this.ctl = new Controls($('#ctl'));
    this.root = $('#game'); this.ov = $('#ov');
    this.hud = { hn: $('#hn'), an: $('#an'), hs: $('#hs'), as: $('#as'), qt: $('#qt'), clk: $('#clk'), sclk: $('#sclk'), hf: $('#hf'), af: $('#af'), tick: $('#ticker'), hd: $('#hdot'), ad: $('#adot'), rep: $('#repbar'), dr: $('#drillbar') };
    $('#b-pause').addEventListener('click', () => this.pause());
    $('#b-cam').addEventListener('click', () => this.cycleCam());
    $('#b-skip').addEventListener('click', () => this.endReplay());
    this.ov.addEventListener('click', (e) => this.onOv(e));
    window.addEventListener('resize', () => this.resize());
    this.resize();
    this.last = 0; this.acc = 0; this.hudT = 0; this.perf = { n: 0, sum: 0 };
  },
  resize() {
    const w = Math.max(320, window.innerWidth), h = Math.max(200, window.innerHeight);
    if (this.r) this.r.resize(w, h);
    if (this.root) this.root.style.setProperty('--btn', save.settings.btn);
  },
  cycleCam() {
    const order = ['broadcast', 'sideline', 'follow', 'dynamic'];
    const i = (order.indexOf(save.settings.cam) + 1) % 4; save.settings.cam = order[i]; this.r.camMode = order[i]; persist();
    this.toast(t('cam_' + order[i]));
  },

  // ---------------------------------------------------------------- start / stop
  start(spec) {
    this.init(); initAudio();
    this.spec = spec; this.finished = false;
    const s = save.settings;
    this.root.className = 'game-on layout-' + s.layout;
    this.root.style.setProperty('--btn', s.btn);
    this.root.style.display = 'block';
    this.r.lang = s.lang; this.r.camMode = s.cam; this.r.setQuality(s.quality);
    if (spec.drill) {
      this.m = new Drill(spec.drill, spec.player);
      this.r.setArena(spec.home.team, spec.away.team, { floor: '#d9a35f', paint: '#ff6a13', cap: 3000 }, 'classic');
    } else {
      this.m = new Match({ home: spec.home, away: spec.away, qSec: spec.qSec, diff: spec.diff, user: spec.user, single: spec.single, autoSubs: s.autoSubs });
      this.r.setArena(spec.home.team, spec.away.team, spec.arena, spec.skin);
    }
    this.m.arenaName = spec.arena && spec.arena.name;
    this.rec = []; this.replay = null; this.lastReplay = -99; this.pendingReplay = null; this.paused = false; this.running = true; this.acc = 0; this.last = performance.now();
    this.resize();
    const hn = this.m.teams ? this.m.teams[0].team : spec.home.team, an = this.m.teams ? this.m.teams[1].team : spec.away.team;
    $('#hud').className = spec.drill ? 'isdrill' : '';
    if (!spec.drill) {
      this.hud.hn.textContent = tname(hn); this.hud.an.textContent = tname(an);
      this.hud.hd.style.background = this.m.teams[0].kit.jersey; this.hud.ad.style.background = this.m.teams[1].kit.jersey;
    }
    this.ctl.show(true); this.setLabels();
    if (!spec.drill && !save.tutorial) { this.showTutorial(); }
    else if (!spec.drill) this.showIntro(); else this.showDrillIntro();
    setCrowd(0.3, !spec.drill);
    cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame((n) => this.loop(n));
  },
  stop() {
    this.running = false; cancelAnimationFrame(this.raf); this.root.style.display = 'none'; this.ctl.show(false); this.ov.innerHTML = ''; this.ov.className = '';
    setCrowd(0, false); this.overlay = null; this.m = null;
  },
  isActive() { return this.running; },

  // ---------------------------------------------------------------- loop
  loop(now) {
    if (!this.running) return;
    this.raf = requestAnimationFrame((n) => this.loop(n));
    const m = this.m; if (!m) return;
    let dt = (now - this.last) / 1000; this.last = now; if (dt > 0.25) dt = 0.25;
    const t0 = performance.now();
    if (!this.paused && !this.overlay) {
      if (this.replay) this.stepReplay(dt);
      else {
        this.acc += dt;
        let n = 0;
        const inp = this.ctl.poll();
        while (this.acc >= 1 / 60 && n < 4) {
          m.update(1 / 60, n === 0 ? inp : Object.assign({}, inp, { aDown: false, aUp: false, bDown: false, cDown: false, swDown: false }));
          this.acc -= 1 / 60; n++;
          this.handleEvents(m.drain());
          if (this.finished || this.overlay) break;
        }
        if (n === 4) this.acc = 0;
        this.record(dt);
        this.checkFlow();
      }
    } else this.ctl.poll();
    if (!this.replay) { this.r.energy = m.crowd; this.r.frame(m, null, dt, { drill: !!this.spec.drill }); } else this.drawReplay(dt);
    this.hudT += dt; if (this.hudT > 0.08) { this.hudT = 0; this.updateHud(); }
    // dynamic resolution
    const ft = performance.now() - t0; this.perf.n++; this.perf.sum += ft;
    if (this.perf.n >= 45) {
      const avg = this.perf.sum / this.perf.n, tgt = 1000 / (save.settings.fps || 60);
      if (avg > tgt * 0.85 && this.r.scale > 0.6) { this.r.scale = Math.max(0.6, this.r.scale - 0.1); this.resize(); }
      else if (avg < tgt * 0.4 && this.r.scale < 1) { this.r.scale = Math.min(1, this.r.scale + 0.1); this.resize(); }
      this.perf.n = 0; this.perf.sum = 0;
    }
  },
  record(dt) {
    this.recT += dt; if (this.recT < 1 / 30 || !this.m.all) return; this.recT = 0;
    this.rec.push(snap(this.m)); if (this.rec.length > 150) this.rec.shift();
  },
  checkFlow() {
    const m = this.m;
    if (this.spec.drill) { if (m.done && !this.finished) { this.finished = true; this.showDrillEnd(); } return; }
    if (m.phase === 'qbreak' && !this.overlay) this.showBreak();
    else if (m.phase === 'ended' && !this.finished) { this.finished = true; this.showFinal(); }
    if (this.pendingReplay && m.time > this.pendingReplay && (m.phase === 'dead' || m.phase === 'inbound') && !this.overlay) { this.startReplay(); }
  },

  // ---------------------------------------------------------------- HUD
  setLabels() {
    const m = this.m; if (!m) return;
    let L;
    if (this.spec.drill) L = { a: t('b_shoot'), b: '', c: t('b_sprint'), d: this.spec.drill === 'slalom' || this.spec.drill === 'layup' ? t('b_move') : '' };
    else if (m.phase === 'ft') L = { a: t('b_shoot'), b: '', c: '', d: '' };
    else {
      const c = m.ctrl;
      if (c && c.hasBall) L = { a: t('b_shoot'), b: t('b_pass'), c: t('b_sprint'), d: t('b_move') };
      else if (c && m.poss === c.team) L = { a: t('b_jump'), b: m.single ? t('b_call') : t('b_pass'), c: t('b_sprint'), d: m.single ? '' : t('b_switch') };
      else L = { a: t('b_block'), b: t('b_steal'), c: t('b_sprint'), d: t('b_switch') };
    }
    const k = L.a + L.b + L.c + L.d;
    if (k !== this.lastLabels) { this.lastLabels = k; this.ctl.setLabels(L); }
  },
  fmtClock(c) { c = Math.max(0, c); const m = Math.floor(c / 60), s = c - m * 60; return c < 10 ? s.toFixed(1) : m + ':' + String(Math.floor(s)).padStart(2, '0'); },
  updateHud() {
    const m = this.m, h = this.hud; if (!m) return;
    this.setLabels();
    if (this.spec.drill) { const i = m.info(); h.dr.innerHTML = '<b>' + esc(t('drill_' + m.type)) + '</b><span>' + esc(i.a) + '</span><em>' + esc(i.b) + '</em>'; return; }
    h.hs.textContent = m.teams[0].score; h.as.textContent = m.teams[1].score;
    h.qt.textContent = m.q > 4 ? (m.q === 5 ? 'OT' : 'OT' + (m.q - 4)) : 'Q' + m.q;
    h.clk.textContent = this.fmtClock(m.clock);
    h.sclk.textContent = Math.ceil(Math.max(0, m.sc)); h.sclk.className = m.sc < 5 ? 'low' : '';
    h.hf.textContent = 'F' + m.teams[0].fouls + ' · T' + m.teams[0].timeouts; h.af.textContent = 'F' + m.teams[1].fouls + ' · T' + m.teams[1].timeouts;
    this.r.energy = m.crowd;
    setCrowd(m.crowd, true);
  },
  toast(text, ms) {
    const e = this.hud.tick; e.textContent = text; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), ms || 2600);
  },

  // ---------------------------------------------------------------- events
  handleEvents(evs) {
    const m = this.m, r = this.r, lang = save.settings.lang;
    for (const e of evs) {
      switch (e.t) {
        case 'bounce': sfx('bounce', e.v); break;
        case 'squeak': if (Math.random() < 0.35) sfx('squeak', 0.7); break;
        case 'pass': sfx('pass'); break;
        case 'rim': sfx('rim'); break;
        case 'whistle': sfx('whistle'); break;
        case 'buzzer': sfx('buzzer'); break;
        case 'land': break;
        case 'meter': r.pop(e.q > 0.8 ? t('m_perfect') : e.q > 0.55 ? t('m_good') : e.early ? t('m_early') : t('m_late'), e.a.x, e.a.y, e.a.hgt / 100 + 0.6, e.q > 0.8 ? '#4ade80' : e.q > 0.55 ? '#facc15' : '#f87171', 0.7); break;
        case 'score':
          if (e.kind === 'dunk') sfx('dunk'); sfx('swish'); if (e.kind !== 'ft') sfx('cheer', 0.4 + e.pts * 0.2);
          r.pop('+' + e.pts, e.a.x, e.a.y, 2.9, e.team === 0 ? m.teams[0].kit.jersey : '#ffffff', 1.1);
          this.say(commentary(e, lang));
          if (e.kind === 'dunk' || e.kind === 'three') { r.flash = 0.6; this.queueReplay(); }
          break;
        case 'block': sfx('cheer', 0.5); r.pop(t('c_blk'), e.a.x, e.a.y, 3, '#ff6a13', 1); this.say(commentary(e, lang)); this.queueReplay(); break;
        case 'steal': r.pop(t('c_stl'), e.a.x, e.a.y, 2.6, '#22d3ee', 0.9); this.say(commentary(e, lang)); break;
        case 'foul': this.say(commentary(e, lang)); break;
        case 'foulout': this.say(t('c_foulout', { n: pname(e.a, lang) })); break;
        case 'violation': this.say(t('c_shotclock')); break;
        case 'out': this.say(t('c_out')); break;
        case 'timeout': this.say(t('c_timeout')); break;
        case 'sub': this.say(t('c_sub', { a: pname(e.a, lang), o: pname(e.o, lang) })); break;
        case 'juke': r.pop(t('c_juke'), e.d.x, e.d.y, 2.3, '#facc15', 0.8); break;
        case 'ftmiss': break;
        case 'reb': if (e.off) r.pop(t('c_oreb'), e.a.x, e.a.y, 2.8, '#facc15', 0.8); break;
        case 'qstart': this.toast(t('c_qstart', { q: e.q > 4 ? 'OT' : e.q })); break;
        case 'drillres': sfx(e.made ? 'good' : 'bounce', 0.6); r.pop(e.made ? t('c_made') : t('c_miss'), m.me.x, m.me.y, 2.8, e.made ? '#4ade80' : '#f87171', 1); break;
        case 'drillpoint': sfx('good'); break;
        default: break;
      }
    }
    if (this.hud) this.setLabels();
  },
  say(text) { if (text && save.settings.commentary) this.toast(text, 3200); },
  queueReplay() {
    if (!save.settings.replays || this.spec.drill || this.m.time - this.lastReplay < 40 || this.pendingReplay) return;
    this.pendingReplay = this.m.time + 1.1;
  },

  // ---------------------------------------------------------------- replay
  startReplay() {
    this.pendingReplay = null;
    const frames = this.rec.slice(-105); if (frames.length < 30) return;
    this.lastReplay = this.m.time; this.replay = { frames, i: 0, f: 0 };
    this.hud.rep.style.display = 'flex'; $('#b-skip').style.display = 'block'; this.ctl.show(false); this.r.camSnap = true;
  },
  stepReplay(dt) { const rp = this.replay; rp.f += dt * 30 * 0.55; rp.i = Math.floor(rp.f); if (rp.i >= rp.frames.length) this.endReplay(); },
  drawReplay(dt) { const rp = this.replay; if (!rp) return; const fr = rp.frames[Math.min(rp.i, rp.frames.length - 1)]; this.r.frame(this.m, fr, dt, {}); },
  endReplay() {
    if (!this.replay) return; this.replay = null; this.hud.rep.style.display = 'none'; $('#b-skip').style.display = 'none'; this.ctl.show(true); this.last = performance.now();
  },

  // ---------------------------------------------------------------- overlays
  setOv(html, cls) { this.ov.innerHTML = html; this.ov.className = 'on ' + (cls || ''); this.overlay = cls || 'x'; this.ctl.show(false); },
  closeOv() { this.ov.innerHTML = ''; this.ov.className = ''; this.overlay = null; if (!this.replay) this.ctl.show(true); this.last = performance.now(); this.acc = 0; },
  pause() {
    if (!this.running || this.overlay || this.replay) return;
    this.paused = true; suspendAudio();
    if (this.spec.drill) {
      this.setOv('<div class="card pause"><h2>' + esc(t('paused')) + '</h2><button class="btn pri" data-a="resume">' + esc(t('resume')) + '</button><button class="btn" data-a="restart">' + esc(t('restart')) + '</button><button class="btn" data-a="quit">' + esc(t('quit_drill')) + '</button></div>', 'pause'); return;
    }
    this.showPause();
  },
  showPause() {
    const m = this.m, u = m.user == null ? 0 : m.user, T = m.teams[u];
    const canTO = T.timeouts > 0;
    this.setOv('<div class="card pause"><h2>' + esc(t('paused')) + '</h2>' +
      '<button class="btn pri" data-a="resume">' + esc(t('resume')) + '</button>' +
      '<div class="row2"><button class="btn" data-a="subs">' + esc(t('subs')) + '</button><button class="btn" data-a="timeout"' + (canTO ? '' : ' disabled') + '>' + esc(t('timeout')) + ' (' + T.timeouts + ')</button></div>' +
      '<div class="row2"><button class="btn" data-a="tactics">' + esc(t('tactics')) + '</button><button class="btn" data-a="box">' + esc(t('boxscore')) + '</button></div>' +
      '<div class="row2"><button class="btn" data-a="cam">' + esc(t('camera')) + ': ' + esc(t('cam_' + save.settings.cam)) + '</button><button class="btn" data-a="mute">' + esc(t('sound')) + ': ' + (save.settings.vol > 0 ? 'ON' : 'OFF') + '</button></div>' +
      '<button class="btn warn" data-a="quit">' + esc(t('quit_match')) + '</button></div>', 'pause');
  },
  onOv(e) {
    const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
    const a = el.dataset.a, m = this.m; sfx('click');
    switch (a) {
      case 'resume': this.paused = false; resumeAudio(); this.closeOv(); break;
      case 'restart': this.paused = false; resumeAudio(); this.closeOv(); this.restartDrill(); break;
      case 'quit': this.paused = false; resumeAudio(); this.quit(); break;
      case 'cam': this.cycleCam(); this.showPause(); break;
      case 'mute': save.settings.vol = save.settings.vol > 0 ? 0 : 0.8; import('./audio.js').then((x) => x.setVolume(save.settings.vol)); persist(); this.showPause(); break;
      case 'timeout': if (m.callTimeout(m.user == null ? 0 : m.user)) { this.paused = false; resumeAudio(); this.closeOv(); this.handleEvents(m.drain()); } else this.toast(t('timeout_no')); break;
      case 'subs': this.subSel = null; this.showSubs(); break;
      case 'tactics': this.showTactics(); break;
      case 'box': this.showBox(false); break;
      case 'back': this.showPause(); break;
      case 'pickout': this.subSel = el.dataset.id; this.showSubs(); break;
      case 'pickin': if (this.subSel) { m.queueSub(m.user == null ? 0 : m.user, this.subSel, el.dataset.id); this.subSel = null; this.toast(t('sub_queued')); this.showSubs(); } break;
      case 'off': case 'def': { const T = m.teams[m.user == null ? 0 : m.user]; T.tact[a] = el.dataset.v; if (this.spec.onTactics) this.spec.onTactics(T.tact); T.spotT = 0; T.zoneT = 0; this.showTactics(); break; }
      case 'cont': this.paused = false; resumeAudio(); this.closeOv(); m.resume(); this.handleEvents(m.drain()); this.setLabels(); break;
      case 'finish': this.finishAndClose(); break;
      case 'skiptut': save.tutorial = true; persist(); this.showIntro(); break;
      case 'skipintro': this.introDone(); break;
      case 'startdrill': this.closeOv(); this.last = performance.now(); break;
      case 'again': this.finished = false; this.restartDrill(); this.closeOv(); break;
      default: break;
    }
  },
  restartDrill() {
    const sp = this.spec; this.finished = false; this.m = new Drill(sp.drill, sp.player); this.last = performance.now(); this.acc = 0;
  },
  quit() {
    const sp = this.spec; this.stop(); if (sp.onQuit) sp.onQuit();
  },
  showTutorial() {
    this.setOv('<div class="card tut"><h2>' + esc(t('tut_title')) + '</h2><ul><li>' + esc(t('tut_1')) + '</li><li>' + esc(t('tut_2')) + '</li><li>' + esc(t('tut_3')) + '</li><li>' + esc(t('tut_4')) + '</li></ul><button class="btn pri" data-a="skiptut">' + esc(t('got_it')) + '</button></div>', 'tut');
  },
  showDrillIntro() {
    this.setOv('<div class="card tut"><h2>' + esc(t('drill_' + this.spec.drill)) + '</h2><p>' + esc(t('drilld_' + this.spec.drill)) + '</p><button class="btn pri" data-a="startdrill">' + esc(t('start')) + '</button></div>', 'tut');
  },
  showIntro() {
    const m = this.m, lang = save.settings.lang;
    const col = (T) => '<div class="introcol" style="--c:' + T.kit.jersey + '"><h3>' + esc(tname(T.team)) + '</h3>' + T.on.map((a) => '<div class="pl"><b>' + a.num + '</b><span>' + esc(pname(a, lang)) + '</span><i>' + a.pos + ' · ' + a.p.ovr + '</i></div>').join('') + '</div>';
    this.setOv('<div class="intro">' + col(m.teams[0]) + '<div class="vs"><span>' + esc(t('starting5')) + '</span><b>VS</b><small>' + esc(m.arenaName || '') + '</small></div>' + col(m.teams[1]) + '<button class="btn pri" data-a="skipintro">' + esc(t('tipoff')) + '</button></div>', 'intro');
    clearTimeout(this.introT); this.introT = setTimeout(() => { if (this.overlay === 'intro') this.introDone(); }, 6500);
  },
  introDone() { clearTimeout(this.introT); this.closeOv(); this.toast(t('c_start'), 2200); sfx('whistle'); },
  teamStats(T) {
    const s = { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, pf: 0 };
    for (const a of T.players) for (const k in s) s[k] += a.s[k] || 0;
    return s;
  },
  pct(a, b) { return b ? Math.round(100 * a / b) + '%' : '-'; },
  boxTable(T) {
    const lang = save.settings.lang;
    const rows = T.players.filter((a) => a.s.sec > 0 || a.s.pts > 0).sort((a, b) => b.s.pts - a.s.pts || b.s.sec - a.s.sec).map((a) => {
      const s = a.s, eff = s.pts + s.reb + s.ast + s.stl + s.blk - (s.fga - s.fgm) - (s.fta - s.ftm) - s.tov;
      return '<tr><td class="nm">' + a.num + ' ' + esc(pname(a, lang)) + '</td><td>' + a.pos + '</td><td>' + Math.round(s.sec / 60) + '</td><td><b>' + s.pts + '</b></td><td>' + s.reb + '</td><td>' + s.ast + '</td><td>' + s.stl + '</td><td>' + s.blk + '</td><td>' + s.tov + '</td><td>' + s.fgm + '/' + s.fga + '</td><td>' + s.tpm + '/' + s.tpa + '</td><td>' + s.ftm + '/' + s.fta + '</td><td>' + s.pf + '</td><td>' + eff + '</td></tr>';
    }).join('');
    return '<table class="box"><thead><tr><th>' + esc(tname(T.team)) + '</th><th></th><th>' + esc(t('s_min')) + '</th><th>' + esc(t('s_pts')) + '</th><th>' + esc(t('s_reb')) + '</th><th>' + esc(t('s_ast')) + '</th><th>' + esc(t('s_stl')) + '</th><th>' + esc(t('s_blk')) + '</th><th>' + esc(t('s_tov')) + '</th><th>FG</th><th>3P</th><th>FT</th><th>PF</th><th>' + esc(t('s_eff')) + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
  },
  showBox(final) {
    const m = this.m;
    this.setOv('<div class="card wide"><h2>' + esc(t('boxscore')) + '</h2><div class="scroll">' + this.boxTable(m.teams[0]) + this.boxTable(m.teams[1]) + '</div><button class="btn pri" data-a="' + (final ? 'finish' : 'back') + '">' + esc(t(final ? 'continue' : 'back')) + '</button></div>', 'box');
  },
  teamCompare() {
    const m = this.m, a = this.teamStats(m.teams[0]), b = this.teamStats(m.teams[1]);
    const row = (k, x, y) => '<tr><td>' + x + '</td><th>' + esc(t(k)) + '</th><td>' + y + '</td></tr>';
    return '<table class="cmp">' + row('s_pts', a.pts, b.pts) + row('s_fg', this.pct(a.fgm, a.fga), this.pct(b.fgm, b.fga)) + row('s_3p', this.pct(a.tpm, a.tpa), this.pct(b.tpm, b.tpa)) + row('s_ft', this.pct(a.ftm, a.fta), this.pct(b.ftm, b.fta)) + row('s_reb', a.reb, b.reb) + row('s_ast', a.ast, b.ast) + row('s_stl', a.stl, b.stl) + row('s_blk', a.blk, b.blk) + row('s_tov', a.tov, b.tov) + row('s_pf', a.pf, b.pf) + '</table>';
  },
  qLine() {
    const m = this.m; const n = Math.max(m.teams[0].qs.length, m.teams[1].qs.length, 4);
    let h = '<table class="qs"><tr><th></th>'; for (let i = 0; i < n; i++) h += '<th>' + (i < 4 ? 'Q' + (i + 1) : 'OT') + '</th>'; h += '<th>T</th></tr>';
    for (const T of m.teams) { h += '<tr><td class="nm">' + esc(tname(T.team)) + '</td>'; for (let i = 0; i < n; i++) h += '<td>' + (T.qs[i] || 0) + '</td>'; h += '<td><b>' + T.score + '</b></td></tr>'; }
    return h + '</table>';
  },
  showBreak() {
    const m = this.m, half = m.qDone === 2; this.paused = true;
    this.setOv('<div class="card wide"><h2>' + esc(half ? t('halftime') : t('q_end', { q: m.qDone > 4 ? 'OT' : m.qDone })) + '</h2>' + this.qLine() + this.teamCompare() + '<div class="row2"><button class="btn" data-a="subs">' + esc(t('subs')) + '</button><button class="btn" data-a="tactics">' + esc(t('tactics')) + '</button></div><button class="btn pri" data-a="cont">' + esc(t('continue')) + '</button></div>', 'break');
  },
  showSubs() {
    const m = this.m, u = m.user == null ? 0 : m.user, T = m.teams[u], lang = save.settings.lang;
    const q = m.subQ.filter((s) => s.team === u);
    const line = (a, act, sel) => '<button class="pl ' + (sel ? 'sel ' : '') + (a.out ? 'out' : '') + '" data-a="' + act + '" data-id="' + a.id + '"><b>' + a.num + '</b><span>' + esc(pname(a, lang)) + '</span><i>' + a.pos + ' · ' + a.p.ovr + '</i><em style="--s:' + Math.round(a.stamina) + '%"><u></u></em></button>';
    this.setOv('<div class="card wide"><h2>' + esc(t('subs')) + '</h2><p class="hint">' + esc(this.subSel ? t('sub_pick_in') : t('sub_pick_out')) + (q.length ? ' · ' + esc(t('sub_pending', { n: q.length })) : '') + '</p><div class="cols2"><div><h4>' + esc(t('on_court')) + '</h4>' + T.on.map((a) => line(a, 'pickout', this.subSel === a.id)).join('') + '</div><div><h4>' + esc(t('bench')) + '</h4>' + T.bench.filter((a) => !a.out).map((a) => line(a, 'pickin', false)).join('') + '</div></div><button class="btn pri" data-a="back">' + esc(t('back')) + '</button></div>', 'subs');
  },
  showTactics() {
    const m = this.m, T = m.teams[m.user == null ? 0 : m.user];
    const opt = (k, vs, cur) => vs.map((v) => '<button class="chip ' + (cur === v ? 'on' : '') + '" data-a="' + k + '" data-v="' + v + '">' + esc(t('tac_' + v)) + '</button>').join('');
    this.setOv('<div class="card"><h2>' + esc(t('tactics')) + '</h2><h4>' + esc(t('offense')) + '</h4><div class="chips">' + opt('off', ['balanced', 'fast', 'inside', 'three'], T.tact.off) + '</div><h4>' + esc(t('defense')) + '</h4><div class="chips">' + opt('def', ['man', 'zone'], T.tact.def) + '</div><button class="btn pri" data-a="back">' + esc(t('back')) + '</button></div>', 'tac');
  },
  mvp() {
    const m = this.m; let best = null, bs = -99;
    for (const T of m.teams) for (const a of T.players) { const s = a.s, v = s.pts + s.reb * 1.2 + s.ast * 1.5 + s.stl * 2 + s.blk * 2 - (s.fga - s.fgm) * 0.7 - s.tov * 1.5 + (T.score > m.teams[1 - T.idx].score ? 4 : 0); if (v > bs) { bs = v; best = a; } }
    return best;
  },
  showFinal() {
    const m = this.m, lang = save.settings.lang, sp = this.spec;
    let rewards = []; try { rewards = sp.onFinish ? sp.onFinish(m) || [] : []; } catch (e) { rewards = []; }
    const mv = this.mvp(), w = m.teams[0].score > m.teams[1].score ? 0 : 1;
    sfx('cheer', 1); sfx('buzzer');
    this.setOv('<div class="card wide final"><h2>' + esc(t('final')) + (m.q > 4 ? ' (OT)' : '') + '</h2><div class="bigscore"><span style="--c:' + m.teams[0].kit.jersey + '">' + esc(tname(m.teams[0].team)) + '<b>' + m.teams[0].score + '</b></span><span style="--c:' + m.teams[1].kit.jersey + '"><b>' + m.teams[1].score + '</b>' + esc(tname(m.teams[1].team)) + '</span></div>' +
      this.qLine() + '<div class="mvp"><i>' + esc(t('mvp')) + '</i><b>' + esc(pname(mv, lang)) + '</b><span>' + mv.s.pts + ' ' + esc(t('s_pts')) + ' · ' + mv.s.reb + ' ' + esc(t('s_reb')) + ' · ' + mv.s.ast + ' ' + esc(t('s_ast')) + '</span></div>' +
      (rewards.length ? '<ul class="rewards">' + rewards.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
      '<div class="row2"><button class="btn" data-a="box">' + esc(t('boxscore')) + '</button><button class="btn pri" data-a="finish">' + esc(t('continue')) + '</button></div></div>', 'final');
    void w; this.paused = true;
  },
  finishAndClose() {
    const sp = this.spec; this.paused = false; resumeAudio(); this.stop(); if (sp.afterClose) sp.afterClose();
  },
  showDrillEnd() {
    const m = this.m, sp = this.spec; const res = m.result;
    const pct = res.score / res.max, coins = Math.round(pct * 45);
    const prev = (save.drills[sp.drill] || { best: 0 }).best, isBest = res.score > prev;
    if (isBest) save.drills[sp.drill] = { best: res.score, max: res.max };
    save.wallet += coins; persist();
    const extra = sp.onDrill ? sp.onDrill(res) : '';
    sfx('ok');
    this.setOv('<div class="card"><h2>' + esc(t('drill_' + sp.drill)) + '</h2><div class="bigdrill">' + res.score + '<small>/' + res.max + '</small></div>' + (isBest ? '<p class="ok">' + esc(t('new_best')) + '</p>' : '') + '<p>+' + coins + ' ' + esc(t('coins')) + (extra ? ' · ' + esc(extra) : '') + '</p><div class="row2"><button class="btn" data-a="again">' + esc(t('again')) + '</button><button class="btn pri" data-a="quit">' + esc(t('back')) + '</button></div></div>', 'final');
  },
};
export const POSLIST = POSN;
