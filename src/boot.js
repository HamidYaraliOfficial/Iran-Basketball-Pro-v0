/* ES5 boot script: polyfills + visible loading/error status for old Android WebViews. */
(function () {
  'use strict';
  var w = window;
  var stage = 'boot';
  function el(id) { return document.getElementById(id); }
  w.__boot = {
    stage: function (s, pct) { stage = s; var m = el('bt-msg'); if (m) m.textContent = s; var b = el('bt-bar'); if (b && pct != null) b.style.width = pct + '%'; },
    done: function () { var b = el('boot'); if (b) { b.style.opacity = '0'; setTimeout(function () { b.style.display = 'none'; }, 400); } w.__booted = true; },
    fail: function (msg) { show('Error: ' + msg); },
  };
  function chromeVer() { var m = /Chrome\/(\d+)/.exec(navigator.userAgent); return m ? m[1] : '?'; }
  function show(msg) {
    var b = el('boot'); if (!b) return; b.style.display = 'flex'; b.style.opacity = '1';
    var l = el('bt-log'); if (!l) return;
    var gl = '-'; try { var c = document.createElement('canvas'); gl = c.getContext('webgl2') ? 'webgl2' : c.getContext('webgl') ? 'webgl' : 'none'; } catch (e) { gl = 'err'; }
    l.textContent = msg + '\nstage: ' + stage + '\nWebView/Chrome: ' + chromeVer() + '\nwebgl: ' + gl + '\nscreen: ' + w.innerWidth + 'x' + w.innerHeight + ' dpr ' + (w.devicePixelRatio || 1) + '\nua: ' + navigator.userAgent;
  }
  w.addEventListener('error', function (e) { if (!w.__booted) show((e && e.message) || 'script error'); });
  w.addEventListener('unhandledrejection', function (e) { if (!w.__booted) show('promise: ' + (e && e.reason && (e.reason.message || e.reason))); });
  setTimeout(function () { if (!w.__booted) show('Still loading after 12 s'); }, 12000);

  // ---- polyfills (kept tiny; the bundle itself is transpiled to ES2018)
  if (!w.globalThis) w.globalThis = w;
  if (!w.WeakRef) { w.WeakRef = function (o) { this._o = o; }; w.WeakRef.prototype.deref = function () { return this._o; }; }
  if (!w.FinalizationRegistry) { w.FinalizationRegistry = function () {}; w.FinalizationRegistry.prototype.register = function () {}; w.FinalizationRegistry.prototype.unregister = function () {}; }
  var EP = Element.prototype;
  if (!EP.replaceChildren) EP.replaceChildren = function () { while (this.firstChild) this.removeChild(this.firstChild); for (var i = 0; i < arguments.length; i++) { var a = arguments[i]; this.appendChild(typeof a === 'string' ? document.createTextNode(a) : a); } };
  if (!Array.prototype.flat) Array.prototype.flat = function (d) { d = d === undefined ? 1 : d; var o = []; (function f(a, n) { for (var i = 0; i < a.length; i++) { if (Array.isArray(a[i]) && n > 0) f(a[i], n - 1); else o.push(a[i]); } })(this, d); return o; };
  if (!Array.prototype.flatMap) Array.prototype.flatMap = function (fn, t) { return Array.prototype.map.call(this, fn, t).flat(1); };
  if (!Array.prototype.at) Array.prototype.at = function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; };
  if (!String.prototype.at) String.prototype.at = function (i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this.charAt(i); };
  if (!Object.fromEntries) Object.fromEntries = function (it) { var o = {}; for (var e of it) o[e[0]] = e[1]; return o; };
  if (!String.prototype.replaceAll) String.prototype.replaceAll = function (a, b) { return typeof a === 'string' ? this.split(a).join(b) : this.replace(a, b); };
  if (!Promise.allSettled) Promise.allSettled = function (ps) { return Promise.all(Array.prototype.map.call(ps, function (p) { return Promise.resolve(p).then(function (v) { return { status: 'fulfilled', value: v }; }, function (r) { return { status: 'rejected', reason: r }; }); })); };
  if (!String.prototype.padStart) String.prototype.padStart = function (n, s) { var r = String(this); s = s === undefined ? ' ' : String(s); while (r.length < n) r = s + r; return r.slice(-Math.max(n, this.length)); };
  if (!Math.trunc) Math.trunc = function (x) { return x < 0 ? Math.ceil(x) : Math.floor(x); };
  if (!w.CanvasRenderingContext2D.prototype.ellipse) {
    w.CanvasRenderingContext2D.prototype.ellipse = function (x, y, rx, ry, rot, a0, a1, ccw) { this.save(); this.translate(x, y); this.rotate(rot); this.scale(rx, ry); this.arc(0, 0, 1, a0, a1, ccw); this.restore(); };
  }
  w.__boot.stage('Loading game…', 15);
})();
