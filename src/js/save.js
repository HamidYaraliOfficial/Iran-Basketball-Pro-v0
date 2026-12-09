// Local save system with versioned migration. Everything stays on the device.
const KEY = 'ibp.save.v1';
export const DEFAULT = () => ({
  v: 1,
  settings: { lang: 'fa', quality: 'high', fps: 60, sens: 1, deadzone: 0.12, layout: 'right', btn: 1, haptics: true, vol: 0.8, commentary: true, cam: 'broadcast', replays: true, autoSubs: true },
  wallet: 250,
  owned: { shoe: ['white'], acc: ['none'], arena: ['classic'] },
  equip: { shoe: 'white', acc: 'none', arena: 'classic' },
  ach: {}, slots: { league: null, career: null, cup: null, manager: null }, stats: { games: 0, wins: 0, points: 0 }, drills: {}, tutorial: false,
});
export const save = DEFAULT();
function replaceWith(d) { for (const k of Object.keys(save)) delete save[k]; Object.assign(save, d); }
function migrate(d) {
  const base = DEFAULT();
  d = Object.assign(base, d);
  d.settings = Object.assign(base.settings, d.settings || {});
  d.owned = Object.assign(base.owned, d.owned || {});
  d.equip = Object.assign(base.equip, d.equip || {});
  d.slots = Object.assign(base.slots, d.slots || {});
  d.stats = Object.assign(base.stats, d.stats || {});
  d.v = 1;
  return d;
}
export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) replaceWith(migrate(JSON.parse(raw)));
  } catch (e) { replaceWith(DEFAULT()); }
  return save;
}
let pending = 0;
export function persist() {
  clearTimeout(pending);
  pending = setTimeout(flush, 200);
}
export function flush() {
  clearTimeout(pending);
  try { localStorage.setItem(KEY, JSON.stringify(save)); return true; } catch (e) { return false; }
}
export function resetAll() { replaceWith(DEFAULT()); try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } return save; }
