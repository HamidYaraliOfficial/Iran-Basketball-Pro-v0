// Entry point.
import { load, save, flush } from './save.js';
import { setLang } from './i18n.js';
import { initUI, backAction, applyLang, home } from './ui.js';
import { Game } from './game.js';
import { suspendAudio, resumeAudio, setVolume } from './audio.js';

const boot = window.__boot || { stage() {}, done() {}, fail() {} };

function fit() {
  const h = window.innerHeight, w = window.innerWidth;
  const px = Math.max(11, Math.min(34, Math.round(Math.min(h / 26, w / 46))));
  document.documentElement.style.fontSize = px + 'px';
}

function init() {
  boot.stage('Loading data…', 40);
  load();
  setLang(save.settings.lang); setVolume(save.settings.vol);
  window.__IBP_VERSION = '__VERSION__';
  fit(); window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit);
  boot.stage('Building interface…', 70);
  setTimeout(() => {
    try {
      initUI(); Game.init(); applyLang();
      boot.stage('Ready', 100);
      boot.done();
    } catch (e) { boot.fail((e && e.message) || String(e)); throw e; }
  }, 30);
}

// Android shell hooks
window.__ibp = { Game, save };
window.__ic = {
  back() { return backAction(); },
  save() { flush(); },
};
function onHide() { try { flush(); if (Game.isActive() && !Game.overlay && !Game.paused) Game.pause(); suspendAudio(); } catch (e) { /* ignore */ } }
window.addEventListener('pagehide', onHide);
document.addEventListener('visibilitychange', () => { if (document.hidden) onHide(); else resumeAudio(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { backAction(); } });

boot.stage('Starting…', 25);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
void home;
