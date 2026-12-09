// Data layer: fictional clubs (NOT official), generated players, ratings.
import { makeRng, clamp, hashStr } from './rng.js';

export const POS = ['PG', 'SG', 'SF', 'PF', 'C'];
export const ATTR = ['spd', 'acc', 'str', 'jmp', 'sta', 'hnd', 'pas', 'mid', 'thr', 'ft', 'lay', 'dnk', 'reb', 'blk', 'stl', 'daw', 'oaw'];

// Twelve fictional clubs inspired by Iranian cities & landscapes. Not official clubs.
export const TEAMS = [
  { id: 'ths', fa: 'سیمرغ تهران', en: 'Tehran Simurgh', c1: '#F26A1B', c2: '#17171B', ovr: 80, arena: { fa: 'سالن سیمرغ', en: 'Simurgh Hall', floor: '#d9a35f', paint: '#F26A1B', cap: 9200 } },
  { id: 'iza', fa: 'زاینده‌رود اصفهان', en: 'Isfahan Zayandeh', c1: '#12B5B0', c2: '#0E2A3A', ovr: 78, arena: { fa: 'سالن فیروزه', en: 'Firouzeh Arena', floor: '#dcae6e', paint: '#12B5B0', cap: 7800 } },
  { id: 'ssl', fa: 'پلنگ‌های شیراز', en: 'Shiraz Leopards', c1: '#E8B923', c2: '#1D1D1D', ovr: 77, arena: { fa: 'سالن پلنگ', en: 'Leopard Dome', floor: '#cf9a58', paint: '#E8B923', cap: 7200 } },
  { id: 'taz', fa: 'آذرگان تبریز', en: 'Tabriz Azargan', c1: '#D7263D', c2: '#F4F0EA', ovr: 76, arena: { fa: 'سالن آذرگان', en: 'Azargan Arena', floor: '#d6a566', paint: '#D7263D', cap: 8400 } },
  { id: 'rkh', fa: 'خزر رشت', en: 'Rasht Khazar', c1: '#2E6BE6', c2: '#0A1C45', ovr: 74, arena: { fa: 'سالن خزر', en: 'Khazar Hall', floor: '#d8a869', paint: '#2E6BE6', cap: 5600 } },
  { id: 'akr', fa: 'کارون اهواز', en: 'Ahvaz Karun', c1: '#17A2E0', c2: '#082B4C', ovr: 73, arena: { fa: 'سالن کارون', en: 'Karun Arena', floor: '#d3a263', paint: '#17A2E0', cap: 6100 } },
  { id: 'mto', fa: 'توس مشهد', en: 'Mashhad Toos', c1: '#1FA35B', c2: '#0C3320', ovr: 72, arena: { fa: 'سالن توس', en: 'Toos Hall', floor: '#d9aa6a', paint: '#1FA35B', cap: 8800 } },
  { id: 'kal', fa: 'البرز کرج', en: 'Karaj Alborz', c1: '#8E44C9', c2: '#20103A', ovr: 71, arena: { fa: 'سالن البرز', en: 'Alborz Arena', floor: '#d5a768', paint: '#8E44C9', cap: 5200 } },
  { id: 'kzg', fa: 'زاگرس کرمانشاه', en: 'Kermanshah Zagros', c1: '#A5283A', c2: '#F2D9A0', ovr: 70, arena: { fa: 'سالن زاگرس', en: 'Zagros Hall', floor: '#d2a165', paint: '#A5283A', cap: 4800 } },
  { id: 'bnk', fa: 'نخل بندرعباس', en: 'Bandar Abbas Nakhl', c1: '#0B3C8C', c2: '#F5C542', ovr: 69, arena: { fa: 'سالن نخل', en: 'Nakhl Arena', floor: '#dba96b', paint: '#0B3C8C', cap: 4500 } },
  { id: 'yka', fa: 'کویر یزد', en: 'Yazd Kavir', c1: '#C98E4B', c2: '#4A2C14', ovr: 68, arena: { fa: 'سالن کویر', en: 'Kavir Hall', floor: '#d7a468', paint: '#C98E4B', cap: 3900 } },
  { id: 'uar', fa: 'ارس ارومیه', en: 'Urmia Aras', c1: '#7FC41F', c2: '#17330A', ovr: 67, arena: { fa: 'سالن ارس', en: 'Aras Hall', floor: '#d6a76a', paint: '#7FC41F', cap: 4200 } },
];
export const teamById = (id) => TEAMS.find((t) => t.id === id);

const FIRST = [['علی', 'Ali'], ['محمد', 'Mohammad'], ['رضا', 'Reza'], ['حسین', 'Hossein'], ['امیر', 'Amir'], ['مهدی', 'Mehdi'], ['سعید', 'Saeed'], ['پوریا', 'Pouria'], ['آرش', 'Arash'], ['کیان', 'Kian'], ['بابک', 'Babak'], ['بهنام', 'Behnam'], ['فرزاد', 'Farzad'], ['کامران', 'Kamran'], ['سامان', 'Saman'], ['نیما', 'Nima'], ['پیمان', 'Peyman'], ['سینا', 'Sina'], ['آرمان', 'Arman'], ['مسعود', 'Masoud'], ['یاسر', 'Yaser'], ['شهاب', 'Shahab'], ['ایمان', 'Iman'], ['میلاد', 'Milad'], ['دانیال', 'Danial'], ['مجتبی', 'Mojtaba'], ['وحید', 'Vahid'], ['بهروز', 'Behrooz'], ['کوروش', 'Kourosh'], ['اردلان', 'Ardalan'], ['آریا', 'Arya'], ['تیمور', 'Teymour'], ['هومن', 'Hooman'], ['رامین', 'Ramin'], ['سروش', 'Soroush'], ['بردیا', 'Bardia'], ['کاوه', 'Kaveh'], ['فرهاد', 'Farhad'], ['نادر', 'Nader'], ['جواد', 'Javad'], ['احسان', 'Ehsan'], ['مرتضی', 'Morteza'], ['ابراهیم', 'Ebrahim'], ['پدرام', 'Pedram'], ['شایان', 'Shayan'], ['امین', 'Amin'], ['هادی', 'Hadi'], ['داریوش', 'Dariush']];
const LAST = [['رضایی', 'Rezaei'], ['احمدی', 'Ahmadi'], ['کریمی', 'Karimi'], ['حسینی', 'Hosseini'], ['موسوی', 'Mousavi'], ['صادقی', 'Sadeghi'], ['نوری', 'Nouri'], ['فرهادی', 'Farhadi'], ['جعفری', 'Jafari'], ['محمدی', 'Mohammadi'], ['کاظمی', 'Kazemi'], ['رحیمی', 'Rahimi'], ['قاسمی', 'Ghasemi'], ['زارعی', 'Zarei'], ['عباسی', 'Abbasi'], ['طاهری', 'Taheri'], ['اکبری', 'Akbari'], ['یوسفی', 'Yousefi'], ['مرادی', 'Moradi'], ['شریفی', 'Sharifi'], ['نظری', 'Nazari'], ['توکلی', 'Tavakoli'], ['سلیمانی', 'Soleimani'], ['اسدی', 'Asadi'], ['امینی', 'Amini'], ['بهرامی', 'Bahrami'], ['پاکزاد', 'Pakzad'], ['حیدری', 'Heidari'], ['رستمی', 'Rostami'], ['ملکی', 'Maleki'], ['صالحی', 'Salehi'], ['خسروی', 'Khosravi'], ['آذری', 'Azari'], ['داوودی', 'Davoodi'], ['کیانی', 'Kiani'], ['منصوری', 'Mansouri'], ['فراهانی', 'Farahani'], ['نیک‌پور', 'Nikpour'], ['عطایی', 'Ataei'], ['تقوی', 'Taghavi'], ['باقری', 'Bagheri'], ['سعیدی', 'Saeedi'], ['فتحی', 'Fathi'], ['کاشانی', 'Kashani'], ['گلزار', 'Golzar'], ['ایزدی', 'Izadi']];
const IMP_F = [['مارکوس', 'Marcus'], ['جردن', 'Jordan'], ['دیوون', 'Devon'], ['آندره', 'Andre'], ['کوری', 'Corey'], ['لامار', 'Lamar'], ['آیزیا', 'Isaiah'], ['ترل', 'Terrell']];
const IMP_L = [['هیل', 'Hill'], ['بلیک', 'Blake'], ['کارتر', 'Carter'], ['مور', 'Moore'], ['ولز', 'Wells'], ['بنکس', 'Banks'], ['رید', 'Reed'], ['کول', 'Cole']];

export const POSBIAS = {
  PG: { spd: 6, acc: 7, str: -8, jmp: -2, sta: 2, hnd: 10, pas: 10, mid: 2, thr: 4, ft: 3, lay: 3, dnk: -8, reb: -12, blk: -14, stl: 5, daw: 1, oaw: 4 },
  SG: { spd: 4, acc: 4, str: -5, jmp: 1, sta: 2, hnd: 4, pas: 0, mid: 5, thr: 8, ft: 4, lay: 3, dnk: -3, reb: -9, blk: -9, stl: 3, daw: 0, oaw: 3 },
  SF: { spd: 2, acc: 2, str: 0, jmp: 3, sta: 1, hnd: 0, pas: -3, mid: 3, thr: 2, ft: 0, lay: 3, dnk: 2, reb: -3, blk: -3, stl: 1, daw: 2, oaw: 1 },
  PF: { spd: -3, acc: -3, str: 6, jmp: 2, sta: 0, hnd: -8, pas: -6, mid: 0, thr: -8, ft: -4, lay: 2, dnk: 5, reb: 6, blk: 4, stl: -3, daw: 3, oaw: 0 },
  C: { spd: -7, acc: -7, str: 10, jmp: 0, sta: -1, hnd: -14, pas: -10, mid: -8, thr: -18, ft: -9, lay: 2, dnk: 7, reb: 12, blk: 12, stl: -6, daw: 4, oaw: -1 },
};
const W = {
  PG: { hnd: 2, pas: 2, thr: 1.2, mid: 1, spd: 1.2, acc: 1, stl: 1, oaw: 1, lay: 1, daw: 0.8, ft: 0.6, sta: 0.6, str: 0.2, jmp: 0.3, dnk: 0.1, reb: 0.1, blk: 0.1 },
  SG: { thr: 2, mid: 1.5, hnd: 1.2, spd: 1, acc: 1, lay: 1, oaw: 1, ft: 0.8, stl: 0.8, daw: 0.8, pas: 0.6, sta: 0.6, jmp: 0.5, dnk: 0.3, str: 0.3, reb: 0.2, blk: 0.2 },
  SF: { spd: 0.8, acc: 0.8, str: 0.8, jmp: 0.8, sta: 0.7, hnd: 0.6, pas: 0.6, mid: 1, thr: 1, ft: 0.6, lay: 1, dnk: 0.8, reb: 0.7, blk: 0.5, stl: 0.7, daw: 1, oaw: 0.9 },
  PF: { reb: 2, str: 1.5, blk: 1.3, lay: 1.2, dnk: 1.2, mid: 0.8, daw: 1.1, oaw: 0.8, jmp: 1, hnd: 0.3, pas: 0.4, thr: 0.3, ft: 0.5, spd: 0.5, acc: 0.5, stl: 0.5, sta: 0.7 },
  C: { reb: 2.2, blk: 2, str: 1.6, dnk: 1.4, lay: 1.3, jmp: 1, daw: 1.2, oaw: 0.8, ft: 0.4, mid: 0.3, pas: 0.3, hnd: 0.1, thr: 0.1, stl: 0.3, spd: 0.3, acc: 0.3, sta: 0.7 },
};
export function calcOvr(p) {
  const w = W[p.pos]; let s = 0, n = 0;
  for (const k of ATTR) { const x = w[k] || 0.3; s += x * p.r[k]; n += x; }
  return Math.round(s / n);
}
const HGT = { PG: [178, 192], SG: [187, 198], SF: [195, 205], PF: [200, 210], C: [205, 218] };
const LINEUP = ['PG', 'SG', 'SF', 'PF', 'C', 'PG', 'SG', 'SF', 'PF', 'SF', 'C', 'PF'];
export const SKIN = ['#f3d2b3', '#e6b98f', '#d19a6e', '#b57a50', '#8a5a37', '#5e3b22'];
export const HAIR = ['#14100d', '#2a1b12', '#3d2a1b', '#14100d', '#5a4030'];

export function genPlayer(rng, pos, base, idStr, opts = {}) {
  const r = {};
  const pb = POSBIAS[pos];
  for (const k of ATTR) r[k] = clamp(Math.round(base + pb[k] + rng.norm() * 6), 35, 97);
  const imp = !!opts.imp;
  const fi = imp ? rng.pick(IMP_F) : rng.pick(FIRST), li = imp ? rng.pick(IMP_L) : rng.pick(LAST);
  const [h0, h1] = HGT[pos];
  const p = {
    id: idStr, pos, imp,
    name: { fa: fi[0] + ' ' + li[0], en: fi[1] + ' ' + li[1] },
    num: opts.num != null ? opts.num : rng.int(0, 45),
    age: rng.int(19, 35), hgt: rng.int(h0, h1), wgt: 0,
    skin: imp ? rng.int(2, 5) : rng.int(0, 3), hair: rng.int(0, 4), beard: rng.chance(0.28) ? 1 : 0,
    pot: rng.int(-2, 5), r, fat: 100, inj: 0,
    salary: 0, years: rng.int(1, 3), team: opts.team || null,
    st: { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, min: 0 },
  };
  p.wgt = Math.round(p.hgt * 0.42 + (pos === 'C' ? 12 : pos === 'PF' ? 8 : 0) + rng.int(-6, 8));
  p.ovr = calcOvr(p);
  p.salary = Math.max(2, Math.round((p.ovr - 55) * 1.1 + rng.int(0, 4)));
  return p;
}

export function genRoster(team, seed) {
  const rng = makeRng(hashStr(team.id) ^ (seed >>> 0));
  const nums = new Set();
  const out = [];
  for (let i = 0; i < 12; i++) {
    const pos = LINEUP[i];
    const base = team.ovr - 9 + (i < 5 ? 5 : i < 8 ? 0 : -6) + rng.range(-1.5, 1.5);
    let num = rng.int(0, 45); while (nums.has(num)) num = rng.int(0, 45); nums.add(num);
    out.push(genPlayer(rng, pos, base, team.id + '-' + i, { imp: i === 3 || (i === 0 && rng.chance(0.3)), num, team: team.id }));
  }
  out.sort((a, b) => b.ovr - a.ovr);
  return out;
}

export function genFreeAgents(seed, n = 14) {
  const rng = makeRng(seed ^ 0x9e3779b1);
  const out = [];
  for (let i = 0; i < n; i++) {
    const pos = POS[i % 5];
    const p = genPlayer(rng, pos, rng.range(56, 72), 'fa' + (seed % 1000) + '-' + i, { imp: rng.chance(0.2), num: rng.int(0, 45), team: null });
    p.age = rng.int(19, 34);
    out.push(p);
  }
  return out.sort((a, b) => b.ovr - a.ovr);
}

export function teamOvr(players) {
  const top = players.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 8);
  const w = [1.6, 1.5, 1.4, 1.3, 1.2, 0.8, 0.6, 0.4];
  let s = 0, n = 0; top.forEach((p, i) => { s += p.ovr * w[i]; n += w[i]; });
  return s / n;
}

// Pick starting five (position aware) from a roster; returns array of 12 with starters first.
export function autoLineup(players) {
  const avail = players.filter((p) => !p.inj);
  const used = new Set(); const starters = [];
  for (const pos of POS) {
    const cand = avail.filter((p) => !used.has(p.id)).sort((a, b) => (b.pos === pos) - (a.pos === pos) || b.ovr - a.ovr);
    const same = cand.filter((p) => p.pos === pos)[0];
    const pick = same && same.ovr >= cand[0].ovr - 6 ? same : cand[0];
    if (pick) { used.add(pick.id); starters.push(pick); }
  }
  const bench = players.filter((p) => !used.has(p.id)).sort((a, b) => (a.inj ? 1 : 0) - (b.inj ? 1 : 0) || b.ovr - a.ovr);
  return starters.concat(bench);
}

export const ARENA_SKINS = [
  { id: 'classic', fa: 'کلاسیک', en: 'Classic', price: 0 },
  { id: 'night', fa: 'شب‌تاب', en: 'Night glow', price: 400 },
  { id: 'marble', fa: 'سنگ‌مرمر', en: 'Marble tint', price: 600 },
];
export const SHOES = [
  { id: 'white', c: '#f4f1ea', fa: 'سفید', en: 'White', price: 0 },
  { id: 'orange', c: '#ff6a13', fa: 'نارنجی', en: 'Orange', price: 150 },
  { id: 'cyan', c: '#22d3ee', fa: 'فیروزه‌ای', en: 'Turquoise', price: 250 },
  { id: 'gold', c: '#f5c542', fa: 'طلایی', en: 'Gold', price: 350 },
  { id: 'black', c: '#18181b', fa: 'مشکی', en: 'Black', price: 150 },
];
export const ACCESS = [
  { id: 'none', fa: 'هیچ', en: 'None', price: 0 },
  { id: 'headband', fa: 'هدبند', en: 'Headband', price: 100 },
  { id: 'sleeve', fa: 'آستین', en: 'Arm sleeve', price: 200 },
  { id: 'both', fa: 'هر دو', en: 'Both', price: 280 },
];
export const NATIONS = [['ایران', 'Iran'], ['ترکیه', 'Türkiye'], ['عراق', 'Iraq'], ['لبنان', 'Lebanon'], ['قزاقستان', 'Kazakhstan'], ['چین', 'China'], ['آمریکا', 'USA'], ['دیگر', 'Other']];

export function makeCustomPlayer(spec) {
  const rng = makeRng(hashStr(spec.name + spec.pos) ^ 0x5bd1e995);
  const base = 60 + (spec.bonus || 0);
  const r = {};
  const hAdj = (spec.hgt - 195) / 25; // taller → more inside, shorter → quicker
  for (const k of ATTR) {
    let v = base + POSBIAS[spec.pos][k] * 0.55 + rng.norm() * 2;
    if (['spd', 'acc', 'hnd', 'thr'].includes(k)) v -= hAdj * 5;
    if (['reb', 'blk', 'str', 'dnk'].includes(k)) v += hAdj * 5;
    r[k] = clamp(Math.round(v), 38, 88);
  }
  const p = {
    id: 'me-' + (Date.now() % 1e9).toString(36), pos: spec.pos, imp: false, custom: true,
    name: { fa: spec.name, en: spec.name }, num: spec.num, age: 19, hgt: spec.hgt, wgt: spec.wgt, nat: spec.nat,
    skin: spec.skin, hair: spec.hair, beard: spec.beard, acc: spec.acc, shoeC: spec.shoeC, pot: 4, r, fat: 100, inj: 0, salary: 6, years: 2, team: null,
    st: { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, min: 0 },
  };
  p.ovr = calcOvr(p);
  return p;
}
