// Pseudo-3D canvas renderer (broadcast-style perspective). Honest note: this is 2.5D, not real 3D.
import { L, W, RIM_Z, hoopPos, FT_U } from './court.js';
import { SKIN, HAIR } from './data.js';

const QUALITY = {
  low: { dpr: 1, crowd: 0, light: false, fans: 0, boards: false },
  medium: { dpr: 1.25, crowd: 1, light: false, fans: 60, boards: true },
  high: { dpr: 1.5, crowd: 1, light: false, fans: 160, boards: true },
  ultra: { dpr: 2, crowd: 1, light: true, fans: 260, boards: true },
};
const REF_KIT = { jersey: '#f2d03b', trim: '#222', shorts: '#222', text: '#222' };
const TAU = Math.PI * 2;

function seg(g, x1, y1, x2, y2, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }

// Draws one athlete. (sx,sy) = foot position in px, k = px per metre.
export function drawFigure(g, sx, sy, k, f) {
  const H = f.hgt / 100, ds = f.ds;
  const crouch = f.pose === 'def' ? 0.11 : f.pose === 'shoot' && !f.air ? 0.05 : 0;
  const hipH = 0.5 * H - crouch, shH = 0.82 * H - crouch * 1.3, headH = 0.935 * H - crouch * 1.3;
  const X = (m) => sx + m * ds * k, Y = (m) => sy - m * k;
  const run = f.run, ph = f.ph * 2.2;
  const legs = [];
  for (let i = 0; i < 2; i++) {
    const sw = Math.sin(ph + i * Math.PI) * run;
    let fx = sw * 0.42, fl = Math.max(0, Math.cos(ph + i * Math.PI)) * 0.2 * run;
    if (f.air) { fx = i ? 0.14 : -0.06; fl = 0.28; }
    else if (f.pose === 'def') { fx = i ? 0.28 : -0.28; fl = 0; }
    legs.push({ fx, fl, i });
  }
  legs.sort((a, b) => a.fx - b.fx);
  const skin = SKIN[f.skin % SKIN.length] || SKIN[2];
  for (const l of legs) {
    const hx = (l.i ? 0.05 : -0.05), hy = hipH, fx = l.fx, fy = l.fl + 0.045;
    const kx = (hx + fx) / 2 + 0.1 + 0.08 * run, ky = (hy + fy) / 2 + 0.03;
    seg(g, X(hx), Y(hy), X(kx), Y(ky), 0.19 * k, f.kit.shorts);
    seg(g, X(kx), Y(ky), X(fx), Y(fy + 0.07), 0.12 * k, skin);
    seg(g, X(fx), Y(fy + 0.1), X(fx), Y(fy + 0.2), 0.13 * k, '#f4f1ea');
    g.fillStyle = f.shoe; g.beginPath(); g.ellipse(X(fx + 0.08), Y(fy), 0.15 * k, 0.065 * k, 0, 0, TAU); g.fill();
  }
  // torso + shorts
  seg(g, X(0), Y(hipH + 0.02), X(0.03), Y(shH), 0.37 * k, f.kit.jersey);
  seg(g, X(0), Y(hipH + 0.02), X(0), Y(hipH - 0.16), 0.37 * k, f.kit.shorts);
  seg(g, X(-0.17), Y(hipH + 0.03), X(-0.15), Y(shH - 0.03), 0.04 * k, f.kit.trim);
  if (f.num != null && k * 0.2 > 6) {
    g.fillStyle = f.kit.text; g.font = '800 ' + Math.round(0.2 * k) + 'px Vazirmatn,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(f.num), X(0.03), Y((hipH + shH) / 2 + 0.03));
  }
  // arms
  const arms = [];
  for (let i = 0; i < 2; i++) {
    let hx, hy;
    const sw = Math.sin(ph + i * Math.PI);
    if (f.pose === 'shoot' && f.ball) { hx = 0.2 + i * 0.03; hy = shH + 0.55 + (f.air ? 0.08 : 0); }
    else if (f.pose === 'block') { hx = 0.1 + i * 0.12; hy = shH + 0.72; }
    else if (f.pose === 'steal') { hx = i ? 0.45 : 0.78; hy = shH - 0.14 - i * 0.12; }
    else if (f.pose === 'dribble' && f.ball) {
      if (i === 0) { hx = Math.max(-0.5, Math.min(0.85, f.ball.x * ds)); hy = Math.max(shH - 0.8, Math.min(shH - 0.15, f.ball.z + 0.1)); }
      else { hx = -0.22; hy = shH - 0.45; }
    } else if (f.pose === 'def') { hx = i ? 0.5 : -0.4; hy = shH - 0.32; }
    else { hx = sw * 0.34 * run + 0.02; hy = shH - 0.5 + Math.abs(sw) * 0.06 * run; }
    arms.push({ hx, hy, i });
  }
  arms.sort((a, b) => b.i - a.i);
  for (const a of arms) {
    const ex = 0.03 + (a.hx - 0.03) * 0.5 - 0.02, ey = shH + (a.hy - shH) * 0.5 - 0.04;
    seg(g, X(0.03), Y(shH - 0.04), X(ex), Y(ey), 0.13 * k, f.kit.jersey);
    seg(g, X(ex), Y(ey), X(a.hx), Y(a.hy), 0.1 * k, skin);
    if (f.acc === 'sleeve' || f.acc === 'both') seg(g, X(ex), Y(ey), X(ex + (a.hx - ex) * 0.5), Y(ey + (a.hy - ey) * 0.5), 0.11 * k, '#f4f1ea');
    dot(g, X(a.hx), Y(a.hy), 0.055 * k, skin);
  }
  // head
  const hcx = X(0.05), hcy = Y(headH), hr = 0.118 * k;
  const hair = HAIR[f.hair % HAIR.length];
  if (f.hair === 2) dot(g, hcx - ds * 0.02 * k, hcy - 0.02 * k, hr * 1.28, hair);
  if (f.hair === 4) { seg(g, hcx - ds * hr, hcy, hcx - ds * hr * 1.9, hcy + hr * 0.9, 0.07 * k, hair); }
  dot(g, hcx, hcy, hr, skin);
  if (f.hair !== 3) {
    g.fillStyle = hair; g.beginPath();
    g.arc(hcx - ds * 0.005 * k, hcy, hr * 1.04, Math.PI * (f.hair === 0 ? 1.15 : 1.0), Math.PI * (f.hair === 0 ? 1.85 : 2.0)); g.fill();
    if (f.hair === 1 || f.hair === 4) { g.beginPath(); g.arc(hcx - ds * 0.04 * k, hcy - 0.01 * k, hr * 1.05, Math.PI * 0.85, Math.PI * 1.9); g.fill(); }
  }
  if (f.beard) { g.fillStyle = hair; g.beginPath(); g.arc(hcx + ds * 0.015 * k, hcy + 0.01 * k, hr * 1.02, 0.15 * Math.PI, 0.85 * Math.PI); g.fill(); }
  dot(g, hcx + ds * hr * 0.98, hcy + 0.01 * k, 0.025 * k, skin);
  dot(g, hcx + ds * hr * 0.45, hcy - 0.02 * k, 0.014 * k, '#1a1a1a');
  if (f.acc === 'headband' || f.acc === 'both') seg(g, hcx - hr * 0.95, hcy - hr * 0.3, hcx + hr * 0.95, hcy - hr * 0.3, 0.035 * k, '#ff6a13');
}

export function drawAvatar(g, w, h, spec) {
  g.clearRect(0, 0, w, h);
  const k = h / 2.4;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(w / 2, h * 0.93, 0.5 * k, 0.12 * k, 0, 0, TAU); g.fill();
  drawFigure(g, w / 2, h * 0.93, k, {
    hgt: spec.hgt, ds: 1, ph: 1.2, run: 0.0, air: false, pose: 'def', ball: null, kit: spec.kit, skin: spec.skin, hair: spec.hair, beard: spec.beard,
    acc: spec.acc, shoe: spec.shoe, num: spec.num,
  });
}

export function snap(m) {
  return {
    p: m.all.map((a) => ({ x: a.x, y: a.y, z: a.z, fx: a.fx, fy: a.fy, ph: a.ph, st: a.st, mv: a.mv, hb: a.hasBall, vx: a.vx, vy: a.vy, shT: a.sh ? a.sh.t : 0 })),
    b: { x: m.ball.x, y: m.ball.y, z: m.ball.z, state: m.ball.state, netT: m.ball.netT },
  };
}

export class Renderer {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d'); this.w = 640; this.h = 360; this.q = 'high'; this.scale = 1;
    this.cam = { x: L / 2, vw: 18 }; this.pops = []; this.time = 0; this.crowdCv = null; this.fans = [];
    this.floor = '#d9a35f'; this.paint = '#F26A1B'; this.home = null; this.skin = 'classic'; this.refs = [{ x: 8, y: 2.2 }, { x: 18, y: 12.5 }];
    this.camMode = 'broadcast'; this.ctrlRef = null; this.lang = 'fa'; this.flash = 0;
  }
  setQuality(q) { this.q = QUALITY[q] ? q : 'high'; this.resize(this.cssW || 640, this.cssH || 360); }
  resize(cssW, cssH) {
    this.cssW = cssW; this.cssH = cssH;
    const Q = QUALITY[this.q];
    const dpr = Math.min(window.devicePixelRatio || 1, Q.dpr) * this.scale;
    this.cv.width = Math.max(2, Math.round(cssW * dpr)); this.cv.height = Math.max(2, Math.round(cssH * dpr));
    this.cv.style.width = cssW + 'px'; this.cv.style.height = cssH + 'px';
    this.w = cssW; this.h = cssH; this.dpr = dpr;
  }
  setArena(home, away, arena, skin) {
    this.home = home; this.away = away; this.floor = arena.floor; this.paint = arena.paint; this.skin = skin || 'classic';
    this.buildCrowd(home, away, arena);
    this.camSnap = true;
  }
  buildCrowd(home, away, arena) {
    const cw = 2600, ch = 360, c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, ch); bg.addColorStop(0, '#08080b'); bg.addColorStop(1, '#16161c'); g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
    let seed = (arena.cap * 7919) >>> 0; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const pal = [home.c1, home.c1, home.c1, home.c1, '#f4f1ea', '#f4f1ea', '#1b1b20', away.c1, away.c1, '#8b8b95', home.c2];
    const rows = 12; this.fans = [];
    for (let r = 0; r < rows; r++) {
      const y = ch - 24 - r * 27, shade = 0.15 + r * 0.045;
      for (let x = 8 + (r % 2) * 6; x < cw; x += 13) {
        if (rnd() < 0.05) continue;
        const col = pal[Math.floor(rnd() * pal.length)];
        g.fillStyle = SKIN[Math.floor(rnd() * 4)]; g.beginPath(); g.arc(x, y - 17, 3.4, 0, TAU); g.fill();
        g.fillStyle = col; g.fillRect(x - 5, y - 13, 10, 14);
        if (this.fans.length < 300 && rnd() < 0.05) this.fans.push({ x, y, col, ph: rnd() * 6 });
      }
      g.fillStyle = 'rgba(0,0,0,' + shade + ')'; g.fillRect(0, y - 24, cw, 27);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(0, y + 3, cw, 2);
    }
    this.crowdCv = c;
  }
  pop(text, x, y, z, color, size) { this.pops.push({ text, x, y, z, color: color || '#fff', t: 0, size: size || 1 }); }

  // ---------------------------------------------------------------- frame
  frame(m, view, dt, opt) {
    const g = this.g, Q = QUALITY[this.q];
    this.time += dt; opt = opt || {};
    const w = this.w, h = this.h;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    // camera
    const cam = this.cam, b = view ? view.b : m.ball;
    const focus = (this.camMode === 'follow' && m.ctrl && !view) ? m.ctrl : b;
    let vw = 18;
    if (this.camMode === 'sideline') vw = 13.5; else if (this.camMode === 'follow') vw = 11.5;
    else if (this.camMode === 'dynamic') { const sp = Math.min(1, Math.hypot(b.vx || 0, b.vy || 0) / 12); vw = 17 - sp * 3; }
    else if (this.camMode === 'broadcast') vw = 18;
    if (opt.drill) vw = 12;
    cam.vw += (vw - cam.vw) * Math.min(1, dt * 2);
    const half = cam.vw * 0.5;
    let tx = focus.x + (view ? 0 : (focus.vx || 0) * 0.18);
    tx = Math.max(half - 1.8, Math.min(L - half + 1.8, tx));
    if (this.camSnap) { cam.x = tx; this.camSnap = false; } else cam.x += (tx - cam.x) * Math.min(1, dt * 3.2);
    this.S = w / cam.vw; this.yFar = h * 0.385; this.yNear = h * 0.935;
    let shx = 0, shy = 0; if (m && m.shake > 0) { shx = (Math.random() - 0.5) * 7 * m.shake; shy = (Math.random() - 0.5) * 7 * m.shake; }
    g.save(); g.translate(shx, shy);
    this.drawBackground(g, Q);
    this.drawCourt(g, Q);
    if (m && m.marks) this.drawMarks(g, m);
    // depth sorted items
    const items = [];
    const players = m.all;
    for (let i = 0; i < players.length; i++) { const a = players[i], v = view ? view.p[i] : a; items.push({ y: v.y, k: 0, a, v, i }); }
    items.push({ y: 7.2, k: 1, dir: 1 }, { y: 7.2, k: 1, dir: -1 });
    items.push({ y: b.y + (b.state === 'held' ? 0.02 : 0), k: 2 });
    if (!opt.drill) for (let i = 0; i < 2; i++) { const r = this.refs[i]; items.push({ y: r.y, k: 3, r, i }); }
    items.sort((p, q) => p.y - q.y);
    if (!opt.drill) this.drawBenches(g, m);
    this.updateRefs(b, dt);
    this.drawShadowBall(g, b);
    for (const it of items) {
      if (it.k === 0) this.drawActor(g, m, it.a, it.v, !view && m.ctrl === it.a);
      else if (it.k === 1) this.drawHoop(g, it.dir, m, b);
      else if (it.k === 2) this.drawBall(g, b);
      else this.drawRef(g, it.r, b);
    }
    this.drawPops(g, dt);
    if (!view && m.ctrl && m.ctrl.sh && m.ctrl.sh.user && !m.ctrl.sh.released) this.drawMeter(g, m.ctrl);
    g.restore();
    if (Q.light) this.drawLights(g);
    this.drawVignette(g);
    if (this.flash > 0) { g.fillStyle = 'rgba(255,255,255,' + this.flash * 0.35 + ')'; g.fillRect(0, 0, w, h); this.flash = Math.max(0, this.flash - dt * 3); }
  }

  P(x, y, z) {
    const f = 0.66 + 0.34 * (y / W), s = this.S * f;
    return [this.w / 2 + (x - this.cam.x) * s, this.yFar + (this.yNear - this.yFar) * (y / W) - z * s * 0.95, s];
  }

  drawBackground(g, Q) {
    const w = this.w, h = this.h;
    const grad = g.createLinearGradient(0, 0, 0, this.yFar); grad.addColorStop(0, '#05050a'); grad.addColorStop(1, '#121218');
    g.fillStyle = grad; g.fillRect(0, 0, w, this.yFar + 4);
    if (Q.crowd && this.crowdCv) {
      const top = h * 0.02, bot = this.yFar - this.S * 0.62 * 0.0 - h * 0.012;
      const dh = bot - top, dw = this.crowdCv.width * (dh / this.crowdCv.height);
      const x0 = w / 2 - dw / 2 - (this.cam.x - L / 2) * this.S * 0.3;
      g.drawImage(this.crowdCv, x0, top, dw, dh);
      const en = this.energy || 0.3, nf = Math.min(Q.fans, this.fans.length), sc = dh / this.crowdCv.height;
      for (let i = 0; i < nf; i++) {
        const f = this.fans[i], bob = Math.abs(Math.sin(this.time * (4 + f.ph) + f.ph)) * (3 + en * 16) * sc;
        const px = x0 + f.x * sc, py = top + (f.y - 13) * sc - bob;
        if (px < -10 || px > w + 10) continue;
        g.fillStyle = f.col; g.fillRect(px - 5 * sc, py, 10 * sc, 14 * sc);
        g.fillStyle = SKIN[i % 4]; g.beginPath(); g.arc(px, py - 4 * sc, 3.4 * sc, 0, TAU); g.fill();
        if (en > 0.45) seg(g, px - 4 * sc, py + 2 * sc, px - 6 * sc, py - 10 * sc * Math.min(1, en * 1.4), 2 * sc, f.col);
      }
      const dark = g.createLinearGradient(0, top, 0, bot); dark.addColorStop(0, 'rgba(0,0,0,.45)'); dark.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = dark; g.fillRect(0, top, w, dh);
    }
    // LED boards behind far sideline
    if (Q.boards) {
      const p0 = this.P(-3, -0.9, 0), p1 = this.P(L + 3, -0.9, 0), p2 = this.P(L + 3, -0.9, 0.95), p3 = this.P(-3, -0.9, 0.95);
      g.fillStyle = '#0a0a10'; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.lineTo(p3[0], p3[1]); g.closePath(); g.fill();
      const msgs = ['IRAN BASKETBALL PRO', 'بسکتبال حرفه‌ای ایران', 'HAMID & HAMED YARALI', this.home ? (this.lang === 'fa' ? this.home.fa : this.home.en) : ''];
      const cols = ['#ff6a13', '#ffffff', '#ff6a13', '#ffffff'];
      const fs = Math.max(8, 0.52 * p0[2]);
      g.font = '800 ' + fs + 'px Vazirmatn,Arial,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
      const off = (this.time * 1.6) % 28;
      for (let i = -1; i < 7; i++) {
        const mx = i * 7 - off + 0.4;
        const pp = this.P(mx, -0.9, 0.48);
        g.fillStyle = cols[((i % 4) + 4) % 4]; g.fillText(msgs[((i % 4) + 4) % 4], pp[0], pp[1]);
      }
      g.fillStyle = 'rgba(255,106,19,.55)'; g.fillRect(p3[0], p3[1] - 1, p2[0] - p3[0], 2);
    }
  }

  poly(g, pts, close) {
    g.beginPath();
    for (let i = 0; i < pts.length; i++) { const p = this.P(pts[i][0], pts[i][1], 0); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
    if (close) g.closePath();
  }
  drawCourt(g, Q) {
    const w = this.w;
    // surround
    this.poly(g, [[-2.2, -1.1], [L + 2.2, -1.1], [L + 2.2, W + 2.0], [-2.2, W + 2.0]], true);
    const sg = g.createLinearGradient(0, this.yFar, 0, this.h); sg.addColorStop(0, '#2a1e12'); sg.addColorStop(1, '#3b2a18'); g.fillStyle = sg; g.fill();
    // floor
    const floorCol = this.skin === 'night' ? '#2a3350' : this.skin === 'marble' ? '#cfc9bd' : this.floor;
    this.poly(g, [[0, 0], [L, 0], [L, W], [0, W]], true);
    const fg = g.createLinearGradient(0, this.yFar, 0, this.yNear); fg.addColorStop(0, shade(floorCol, -18)); fg.addColorStop(0.5, floorCol); fg.addColorStop(1, shade(floorCol, 12));
    g.fillStyle = fg; g.fill();
    // planks
    g.strokeStyle = 'rgba(70,40,10,.10)'; g.lineWidth = 1;
    for (let x = 0; x <= L; x += 1.4) { const a = this.P(x, 0, 0), b = this.P(x, W, 0); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // paints
    for (const dir of [1, -1]) {
      const pts = [[0, -2.45], [FT_U, -2.45], [FT_U, 2.45], [0, 2.45]].map(([u, v]) => ctc(u, v, dir));
      this.poly(g, pts, true); g.fillStyle = hexA(this.paint, 0.88); g.fill();
    }
    const lw = Math.max(1.2, 0.075 * this.S * 0.82);
    g.strokeStyle = '#f7f4ee'; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'butt';
    this.poly(g, [[0, 0], [L, 0], [L, W], [0, W]], true); g.stroke();
    this.poly(g, [[L / 2, 0], [L / 2, W]], false); g.stroke();
    const circ = (cx, cy, r, a0, a1) => { const pts = []; for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } this.poly(g, pts, false); g.stroke(); };
    circ(L / 2, W / 2, 1.8, 0, TAU);
    // centre star (khatam) + circle fill
    { const pts = []; for (let i = 0; i < 16; i++) { const r = i % 2 ? 0.85 : 1.55, a = i * Math.PI / 8; pts.push([L / 2 + r * Math.cos(a), W / 2 + r * Math.sin(a)]); } this.poly(g, pts, true); g.fillStyle = hexA(this.paint, 0.9); g.fill(); g.stroke(); }
    for (const dir of [1, -1]) {
      const ft = ctc(FT_U, 0, dir), hp = hoopPos(dir);
      this.poly(g, [ctc(0, -2.45, dir), ctc(FT_U, -2.45, dir), ctc(FT_U, 2.45, dir), ctc(0, 2.45, dir)], true); g.stroke();
      const a0 = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      circ(ft[0], ft[1], 1.8, a0, a0 + Math.PI);
      g.setLineDash([lw * 1.6, lw * 1.6]); circ(ft[0], ft[1], 1.8, a0 + Math.PI, a0 + 2 * Math.PI); g.setLineDash([]);
      circ(hp.x, hp.y, 1.25, dir > 0 ? Math.PI / 2 : -Math.PI / 2, dir > 0 ? Math.PI * 1.5 : Math.PI * 0.5);
      // three-point
      const ph = Math.asin(6.6 / 6.75), pts = [];
      pts.push(ctc(0, -6.6, dir)); pts.push(ctc(3.0, -6.6, dir));
      for (let i = 0; i <= 40; i++) { const t = -ph + (2 * ph) * i / 40; pts.push(ctc(1.575 + 6.75 * Math.cos(t), 6.75 * Math.sin(t), dir)); }
      pts.push(ctc(3.0, 6.6, dir)); pts.push(ctc(0, 6.6, dir));
      this.poly(g, pts, false); g.stroke();
    }
    // gloss
    const gl = g.createLinearGradient(0, this.yFar, 0, this.yNear); gl.addColorStop(0, 'rgba(255,255,255,.10)'); gl.addColorStop(0.35, 'rgba(255,255,255,.02)'); gl.addColorStop(1, 'rgba(0,0,0,.10)');
    this.poly(g, [[0, 0], [L, 0], [L, W], [0, W]], true); g.fillStyle = gl; g.fill();
    void w;
  }

  drawMarks(g, m) {
    for (const k of m.marks) {
      const p = this.P(k.x, k.y, 0), r = k.r * p[2];
      g.strokeStyle = k.active ? 'rgba(255,106,19,' + (0.7 + 0.3 * Math.sin(this.time * 8)) + ')' : 'rgba(255,255,255,.35)';
      g.lineWidth = Math.max(2, 0.09 * p[2]); g.beginPath(); g.ellipse(p[0], p[1], r, r * 0.36, 0, 0, TAU); g.stroke();
      if (k.active) { g.fillStyle = 'rgba(255,106,19,.18)'; g.fill(); }
      if (k.label) { g.fillStyle = k.active ? '#fff' : 'rgba(255,255,255,.6)'; g.font = '800 ' + Math.max(10, 0.4 * p[2]) + 'px Vazirmatn,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k.label, p[0], p[1]); }
    }
  }
  drawBenches(g, m) {
    if (!m || !m.teams) return;
    for (let t = 0; t < 2; t++) {
      const T = m.teams[t], bx = t === 0 ? 7.5 : 16.5;
      for (let i = 0; i < 6; i++) {
        const p = this.P(bx + i * 0.95, -2.2, 0), s = p[2];
        g.fillStyle = '#17171d'; g.fillRect(p[0] - 0.4 * s, p[1] - 0.45 * s, 0.8 * s, 0.45 * s);
        g.fillStyle = T.kit.jersey; g.fillRect(p[0] - 0.22 * s, p[1] - 0.95 * s, 0.44 * s, 0.55 * s);
        dot(g, p[0], p[1] - 1.1 * s, 0.11 * s, SKIN[(i + t) % 4]);
      }
      const c = this.P(bx + 2.2, -1.5, 0), s = c[2];
      g.fillStyle = '#222'; g.fillRect(c[0] - 0.2 * s, c[1] - 1.2 * s, 0.4 * s, 0.9 * s);
      g.fillStyle = '#222'; g.fillRect(c[0] - 0.14 * s, c[1] - 0.4 * s, 0.1 * s, 0.4 * s); g.fillRect(c[0] + 0.04 * s, c[1] - 0.4 * s, 0.1 * s, 0.4 * s);
      dot(g, c[0], c[1] - 1.35 * s, 0.11 * s, SKIN[2]);
    }
  }
  updateRefs(b, dt) {
    const t0 = [Math.max(2, Math.min(L - 2, b.x - 4)), 1.8], t1 = [Math.max(2, Math.min(L - 2, b.x + 5)), 13.2];
    this.refs[0].x += (t0[0] - this.refs[0].x) * Math.min(1, dt * 0.9); this.refs[0].y = t0[1];
    this.refs[1].x += (t1[0] - this.refs[1].x) * Math.min(1, dt * 0.9); this.refs[1].y = t1[1];
  }
  drawRef(g, r, b) {
    const p = this.P(r.x, r.y, 0), k = p[2];
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(p[0], p[1], 0.38 * k, 0.14 * k, 0, 0, TAU); g.fill();
    drawFigure(g, p[0], p[1], k, { hgt: 182, ds: b.x >= r.x ? 1 : -1, ph: this.time * 2, run: 0.15, air: false, pose: 'idle', ball: null, kit: REF_KIT, skin: 2, hair: 0, beard: 0, acc: 'none', shoe: '#111', num: null });
  }

  drawShadowBall(g, b) {
    const p = this.P(b.x, b.y, 0), k = p[2];
    g.fillStyle = 'rgba(0,0,0,' + (0.32 * Math.max(0.2, 1 - b.z / 6)) + ')'; g.beginPath(); g.ellipse(p[0], p[1], 0.15 * k, 0.055 * k, 0, 0, TAU); g.fill();
  }
  drawBall(g, b) {
    const p = this.P(b.x, b.y, b.z), r = Math.max(3.5, 0.125 * p[2]);
    const gr = g.createRadialGradient(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.2, p[0], p[1], r); gr.addColorStop(0, '#ff9440'); gr.addColorStop(1, '#c4490a');
    g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(30,10,0,.8)'; g.lineWidth = Math.max(0.8, r * 0.1);
    g.beginPath(); g.moveTo(p[0] - r, p[1]); g.lineTo(p[0] + r, p[1]); g.moveTo(p[0], p[1] - r); g.lineTo(p[0], p[1] + r);
    g.moveTo(p[0] - r * 0.7, p[1] - r * 0.7); g.quadraticCurveTo(p[0] - r * 0.1, p[1], p[0] - r * 0.7, p[1] + r * 0.7);
    g.moveTo(p[0] + r * 0.7, p[1] - r * 0.7); g.quadraticCurveTo(p[0] + r * 0.1, p[1], p[0] + r * 0.7, p[1] + r * 0.7); g.stroke();
  }

  drawHoop(g, dir, m, b) {
    const hx = dir > 0 ? L - 1.575 : 1.575, hy = W / 2, bb = dir > 0 ? L - 1.2 : 1.2, pole = dir > 0 ? L + 1.0 : -1.0;
    // pole + arm
    const p0 = this.P(pole, hy, 0), p1 = this.P(pole, hy, 3.45), a1 = this.P(bb, hy, 3.45);
    seg(g, p0[0], p0[1], p1[0], p1[1], 0.2 * p0[2], '#23232b'); seg(g, p1[0], p1[1], a1[0], a1[1], 0.14 * p0[2], '#2c2c36');
    // backboard
    const c = [this.P(bb, hy - 0.9, 2.9), this.P(bb, hy + 0.9, 2.9), this.P(bb, hy + 0.9, 3.95), this.P(bb, hy - 0.9, 3.95)];
    g.fillStyle = 'rgba(235,245,255,.34)'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(c[0][0], c[0][1]); for (let i = 1; i < 4; i++) g.lineTo(c[i][0], c[i][1]); g.closePath(); g.fill(); g.stroke();
    // rim + net
    const sway = b.netT < 0.5 ? Math.sin(b.netT * 22) * (0.5 - b.netT) * 0.35 : 0;
    const rim = [], low = [];
    for (let i = 0; i < 14; i++) { const a = i * TAU / 14; rim.push(this.P(hx + 0.23 * Math.cos(a), hy + 0.23 * Math.sin(a), RIM_Z)); low.push(this.P(hx + 0.13 * Math.cos(a) + sway * (dir), hy + 0.13 * Math.sin(a), 2.52)); }
    g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1;
    g.beginPath(); for (let i = 0; i < 14; i++) { g.moveTo(rim[i][0], rim[i][1]); g.lineTo(low[(i + 1) % 14][0], low[(i + 1) % 14][1]); g.moveTo(rim[i][0], rim[i][1]); g.lineTo(low[(i + 13) % 14][0], low[(i + 13) % 14][1]); } g.stroke();
    g.strokeStyle = '#ff5a14'; g.lineWidth = Math.max(2, 0.05 * rim[0][2]); g.beginPath(); for (let i = 0; i <= 14; i++) { const q = rim[i % 14]; if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke();
    void m;
  }

  drawActor(g, m, a, v, isCtrl) {
    const p = this.P(v.x, v.y, 0), k = p[2];
    g.fillStyle = 'rgba(0,0,0,' + (0.38 - Math.min(0.2, v.z * 0.12)) + ')'; g.beginPath(); g.ellipse(p[0], p[1], 0.44 * k, 0.15 * k, 0, 0, TAU); g.fill();
    if (isCtrl) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 6);
      g.strokeStyle = 'rgba(255,106,19,' + (0.6 + 0.4 * pulse) + ')'; g.lineWidth = Math.max(2, 0.07 * k); g.beginPath(); g.ellipse(p[0], p[1], 0.62 * k, 0.22 * k, 0, 0, TAU); g.stroke();
    }
    if (a._ds === undefined) a._ds = v.fx >= 0 ? 1 : -1;
    if (Math.abs(v.fx) > 0.2) a._ds = v.fx >= 0 ? 1 : -1;
    const sp = Math.hypot(v.vx, v.vy);
    let pose = 'idle';
    if (v.st === 'shoot') pose = 'shoot'; else if (v.st === 'block' || (v.st === 'jump' && v.z > 0.15)) pose = 'block'; else if (v.st === 'steal') pose = 'steal';
    else if (v.hb) pose = 'dribble'; else if (sp < 2.2 && !v.hb) pose = 'def';
    const b = m.ball;
    const fig = {
      hgt: a.hgt, ds: a._ds, ph: v.ph, run: Math.min(1, sp / 5), air: v.z > 0.08, pose, ball: v.hb || pose === 'shoot' ? { x: (b.x - v.x), z: b.z - v.z } : null,
      kit: a.kit, skin: a.skin, hair: a.hair, beard: a.beard, acc: a.p.acc || 'none', shoe: a.p.shoeC || (a.team === 0 ? '#f4f1ea' : '#18181b'), num: a.num,
    };
    drawFigure(g, p[0], p[1] - v.z * k * 0.95, k, fig);
    if (isCtrl) {
      const hy = p[1] - v.z * k * 0.95 - (a.hgt / 100 + 0.45) * k, bounce = Math.sin(this.time * 7) * 0.05 * k;
      g.fillStyle = '#ff6a13'; g.beginPath(); g.moveTo(p[0] - 0.14 * k, hy + bounce - 0.14 * k); g.lineTo(p[0] + 0.14 * k, hy + bounce - 0.14 * k); g.lineTo(p[0], hy + bounce + 0.06 * k); g.closePath(); g.fill();
    }
  }

  drawPops(g, dt) {
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const q = this.pops[i]; q.t += dt;
      if (q.t > 1.4) { this.pops.splice(i, 1); continue; }
      const p = this.P(q.x, q.y, q.z + q.t * 0.9), fs = Math.max(11, 0.42 * p[2] * q.size);
      g.globalAlpha = Math.min(1, (1.4 - q.t) * 1.6); g.font = '900 ' + fs + 'px Vazirmatn,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = fs * 0.14; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(q.text, p[0], p[1]); g.fillStyle = q.color; g.fillText(q.text, p[0], p[1]);
      g.globalAlpha = 1;
    }
  }
  drawMeter(g, a) {
    const p = this.P(a.x, a.y, 0), k = p[2], s = a.sh;
    const x = p[0], y = p[1] - (a.z + a.hgt / 100 + 0.8) * k * 0.95, wd = Math.max(60, 0.95 * k), ht = Math.max(7, 0.1 * k);
    const T = s.apex + 0.32, f = Math.min(1, s.t / T), win0 = (s.apex - 0.08) / T, win1 = (s.apex + 0.08) / T;
    g.fillStyle = 'rgba(0,0,0,.65)'; rr(g, x - wd / 2 - 2, y - 2, wd + 4, ht + 4, 4); g.fill();
    g.fillStyle = '#1f9d55'; g.fillRect(x - wd / 2 + win0 * wd, y, (win1 - win0) * wd, ht);
    g.fillStyle = '#f5f3ef'; g.fillRect(x - wd / 2 + f * wd - 1.5, y - 3, 3, ht + 6);
  }
  drawLights(g) {
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const cx = this.w * (0.2 + i * 0.3) - (this.cam.x - L / 2) * this.S * 0.1, gr = g.createRadialGradient(cx, this.yNear * 0.85, 0, cx, this.yNear * 0.85, this.w * 0.28);
      gr.addColorStop(0, 'rgba(255,240,210,.10)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(0, this.yFar, this.w, this.h - this.yFar);
    }
    g.restore();
  }
  drawVignette(g) {
    const gr = g.createRadialGradient(this.w / 2, this.h * 0.55, this.h * 0.35, this.w / 2, this.h * 0.55, this.w * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = gr; g.fillRect(0, 0, this.w, this.h);
  }
}

function ctc(u, v, dir) { return [dir > 0 ? L - u : u, W / 2 + v]; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
function shade(hex, d) { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, v + d)); return 'rgb(' + c(n >> 16) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')'; }
