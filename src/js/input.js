// Touch / keyboard controls. Floating joystick on the left, action buttons on the right.
import { save } from './save.js';

export class Controls {
  constructor(root) {
    this.root = root; this.ax = 0; this.ay = 0; this.sprint = false; this.edge = { aDown: false, aUp: false, bDown: false, cDown: false, swDown: false };
    this.keys = {}; this.jid = null; this.base = { x: 0, y: 0 }; this.visible = false; this.held = { a: false };
    root.innerHTML = '<div class="joy-zone"><div class="joy-base"><div class="joy-knob"></div></div></div>' +
      '<div class="btn-pad"><button class="cbtn cb-c" data-k="c"><i></i><span></span></button><button class="cbtn cb-a" data-k="a"><i></i><span></span></button><button class="cbtn cb-b" data-k="b"><i></i><span></span></button><button class="cbtn cb-d" data-k="d"><i></i><span></span></button></div>';
    this.zone = root.querySelector('.joy-zone'); this.jb = root.querySelector('.joy-base'); this.kn = root.querySelector('.joy-knob');
    this.btns = {}; root.querySelectorAll('.cbtn').forEach((b) => { this.btns[b.dataset.k] = b; });
    this.bind();
    this.onKey = (e, down) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd', 'j', 'k', 'l', 'e', 'shift'].indexOf(k) < 0) return;
      e.preventDefault();
      if (down && this.keys[k]) return;
      this.keys[k] = down;
      if (k === ' ' || k === 'j') { if (down) { this.edge.aDown = true; this.held.a = true; } else { this.edge.aUp = true; this.held.a = false; } }
      if (k === 'k' && down) this.edge.bDown = true;
      if (k === 'l' && down) this.edge.cDown = true;
      if (k === 'e' && down) { this.edge.swDown = true; this.edge.cDown = true; }
      this.sprint = !!this.keys.shift;
    };
    this._kd = (e) => this.onKey(e, true); this._ku = (e) => this.onKey(e, false);
    window.addEventListener('keydown', this._kd); window.addEventListener('keyup', this._ku);
  }
  destroy() { window.removeEventListener('keydown', this._kd); window.removeEventListener('keyup', this._ku); }
  vib(n) { if (save.settings.haptics && navigator.vibrate) { try { navigator.vibrate(n); } catch (e) { /* ignore */ } } }
  bind() {
    const z = this.zone;
    const move = (e) => {
      const r = 58 * save.settings.btn, dx = e.clientX - this.base.x, dy = e.clientY - this.base.y;
      let l = Math.hypot(dx, dy); const k = l > r ? r / l : 1;
      this.kn.style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)';
      const dz = save.settings.deadzone; l = Math.min(1, l / r);
      let m = l < dz ? 0 : (l - dz) / (1 - dz); m = Math.min(1, Math.pow(m, 0.9) * save.settings.sens);
      const ang = Math.atan2(dy, dx); this.ax = Math.cos(ang) * m; this.ay = Math.sin(ang) * m;
    };
    z.addEventListener('pointerdown', (e) => {
      if (this.jid != null) return; this.jid = e.pointerId; try { z.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      const zr = z.getBoundingClientRect(); this.base = { x: e.clientX, y: e.clientY };
      this.jb.style.left = (e.clientX - zr.left) + 'px'; this.jb.style.top = (e.clientY - zr.top) + 'px'; this.jb.classList.add('on');
      this.kn.style.transform = 'translate(0,0)'; move(e); e.preventDefault();
    });
    z.addEventListener('pointermove', (e) => { if (e.pointerId === this.jid) { move(e); e.preventDefault(); } });
    const up = (e) => { if (e.pointerId !== this.jid) return; this.jid = null; this.ax = 0; this.ay = 0; this.jb.classList.remove('on'); this.kn.style.transform = 'translate(0,0)'; };
    z.addEventListener('pointerup', up); z.addEventListener('pointercancel', up);
    for (const k of ['a', 'b', 'c', 'd']) {
      const b = this.btns[k]; let pid = null;
      b.addEventListener('pointerdown', (e) => {
        pid = e.pointerId; try { b.setPointerCapture(pid); } catch (x) { /* ignore */ } b.classList.add('down'); this.vib(10); e.preventDefault();
        if (k === 'a') { this.edge.aDown = true; this.held.a = true; } else if (k === 'b') this.edge.bDown = true;
        else if (k === 'c') this.sprint = true; else { this.edge.cDown = true; this.edge.swDown = true; }
      });
      const rel = (e) => {
        if (e.pointerId !== pid) return; pid = null; b.classList.remove('down');
        if (k === 'a') { this.edge.aUp = true; this.held.a = false; } else if (k === 'c') this.sprint = false;
      };
      b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
    }
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  setLabels(l) {
    for (const k of ['a', 'b', 'c', 'd']) { const s = this.btns[k].querySelector('span'); if (s && s.textContent !== l[k]) s.textContent = l[k]; this.btns[k].style.display = l[k] ? '' : 'none'; }
  }
  show(v) { this.visible = v; this.root.style.display = v ? '' : 'none'; if (!v) { this.ax = this.ay = 0; this.sprint = false; this.jid = null; } }
  poll() {
    let ax = this.ax, ay = this.ay;
    const k = this.keys;
    if (k.arrowleft || k.a) ax -= 1; if (k.arrowright || k.d) ax += 1; if (k.arrowup || k.w) ay -= 1; if (k.arrowdown || k.s) ay += 1;
    const l = Math.hypot(ax, ay); if (l > 1) { ax /= l; ay /= l; }
    const o = { ax, ay, sprint: this.sprint, aDown: this.edge.aDown, aUp: this.edge.aUp, bDown: this.edge.bDown, cDown: this.edge.cDown, swDown: this.edge.swDown };
    this.edge.aDown = this.edge.aUp = this.edge.bDown = this.edge.cDown = this.edge.swDown = false;
    return o;
  }
}
