// The Hall of Answered Prayers: a boss-rush dungeon in the style of an early arcade shrine shooter.
//  - Realm: the Wandering Shrine Maiden roams the Adept and Veteran areas and sometimes drops the portal.
//  - Dungeon: one hall, no rooms. Ring the altar bell, pick a difficulty (Easy / Normal / Hard / Lunatic) and fight:
//      Stage 1  the Lantern Warden, a gatekeeper with three forms (lantern, acolyte, bell monk);
//      then choose a path:
//      Path of Chimes: the Chime Tree (five separate emitters) -> the Kite Imp (erratic movement) -> the Gilded Crane
//                      (a brutal opening, then a transformation into the Ashen Crane);
//      Path of Stone:  the Storm Hound (fast shots) -> the Lotus Wheel (dense overlapping emitters) -> the Stone Komainu
//                      (a long endurance fight whose last phase is the longest).
//  - Projectile classes: small white bullets, larger bullets, lasers, missiles and fire. Nothing can be shot down.
// All bosses, names and patterns here are original. Counts, speeds and timings are design values (approximations of
// the requested feel), not data taken from any other game.
import { DUNGEONS, ENEMIES, REGIONS } from './data.js';
import { glowSprite } from './sprites.js';
import { waningBosses, WANING, WANING_EXTRA } from './waning.js';
import { bloomBosses, bloomArt, BLOOM, BLOOM_ROUTE, BLOOM_EXTRA, BLOOM_BOSSES, BLOOM_PARTS } from './bloom.js';

/** Hall bullets are lethal: a single hit of any kind kills a fresh level-1 character on every difficulty. */
export const PR_HIT = 2.6; // a plain shot: about 160 damage on Normal (5 hits on a maxed character, still lethal for a fresh one)
const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const DIFF = [
  { name: 'Easy', dmg: 0.8, col: '#7bdc7b', rate: 0.7, dens: 0.7, rest: 1.35, extra: false, loot: 2 },
  { name: 'Normal', dmg: 1, col: '#7ab8ff', rate: 1, dens: 1, rest: 1, extra: false, loot: 3 },
  { name: 'Hard', dmg: 1.15, col: '#ffb04a', rate: 1.3, dens: 1.25, rest: 0.85, extra: true, loot: 4 },
  { name: 'Lunatic', dmg: 1.3, col: '#ff5aa8', rate: 1.6, dens: 1.5, rest: 0.7, extra: true, loot: 5 },
];
export const PR_DIFF = DIFF;
export const ROUTES = { chimes: { name: 'Path of Chimes', col: '#ffd84a', bosses: ['chimetree', 'kiteimp', 'giltcrane'] }, stone: { name: 'Path of Stone', col: '#9ab0c8', bosses: ['stormhound', 'lotuswheel', 'komainu'] } };

/* ====================================================================== the hall */
/** The hall is compact: bosses keep to the top, you start at the bottom. */
export const HALL = { W: 40, H: 34, x0: 9, y0: 6, x1: 30, y1: 23 };
HALL.cx = (HALL.x0 + HALL.x1 + 1) / 2; HALL.cy = (HALL.y0 + HALL.y1 + 1) / 2; HALL.top = HALL.y0 + 3.5; HALL.altar = { x: HALL.cx, y: HALL.y1 - 4 };
export function makePrayerHall(id) {
  const D = DUNGEONS[id], { W, H, x0, y0, x1, y1 } = HALL, tiles = new Uint8Array(W * H).fill(1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) tiles[y * W + x] = 0;
  for (let y = y1 + 1; y <= y1 + 4; y++) for (let x = Math.floor(HALL.cx) - 2; x <= Math.floor(HALL.cx) + 1; x++) tiles[y * W + x] = 0; // the entrance under the torii
  const room = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, cx: HALL.cx, cy: HALL.cy, kind: 'arena', doors: [] };
  return { type: 'dungeon', id, name: D.name, W, H, tiles, prayer: true, rooms: [room], branches: [], spawn: { x: HALL.cx, y: y1 + 2.5 }, theme: { floor: D.floor, wall: D.wall } };
}

/* ====================================================================== art (all original) */
const C = new Map();
const canvas = (key, w, h, draw) => { let c = C.get(key); if (c) return c; c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); C.set(key, c); return c; };
const E2 = (x, c, cx, cy, rx, ry, rot = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); x.fill(); };
const POLY = (x, c, pts) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
const OUT = (x, w = 3, c = '#140a10') => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
const ART = {
  brasscrawler(x, w, h, f) { // a walking siege engine: a brass dome on six iron legs, with two side cannons
    const cx = w / 2; E2(x, 'rgba(0,0,0,.3)', cx, h - 8, 50, 9); for (let k = 0; k < 6; k++) { const s = k < 3 ? -1 : 1, j = k % 3, lx = cx + s * (22 + j * 10); x.strokeStyle = '#3a3a44'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + s * 16, h - 34); x.lineTo(lx, h - 44 + ((j + f) % 2) * 4); x.lineTo(lx + s * 6, h - 10); x.stroke(); }
    E2(x, '#6a5030', cx, h - 36, 40, 18); E2(x, '#c8a050', cx, h - 44, 32, 22); E2(x, '#e8c878', cx - 8, h - 52, 10, 6); x.fillStyle = '#3a3a44'; x.fillRect(cx - 5, h - 70, 10, 20); E2(x, '#ff8a4a', cx, h - 44, 6, 6);
    for (const s of [-1, 1]) { x.fillStyle = '#4a4a54'; x.fillRect(cx + s * 40 - 6, h - 46, 12, 20); E2(x, '#ff6a3a', cx + s * 40, h - 26, 4, 3); }
  },
  hollowarmor(x, w, h, f) { // an empty suit of armour; only a cold glow inside the helm
    const cx = w / 2; E2(x, 'rgba(0,0,0,.3)', cx, h - 6, 26, 6); POLY(x, '#5a6070', [[cx - 22, h - 8], [cx + 22, h - 8], [cx + 14, 46], [cx - 14, 46]]); POLY(x, '#8a92a4', [[cx - 18, 50], [cx + 18, 50], [cx + 14, 30], [cx - 14, 30]]);
    E2(x, '#9aa2b4', cx, 22, 13, 14); x.fillStyle = '#101018'; x.fillRect(cx - 9, 20, 18, 5); E2(x, '#8ad8ff', cx - 4, 22.5, 2, 1.4); E2(x, '#8ad8ff', cx + 4, 22.5, 2, 1.4); POLY(x, '#c83a3a', [[cx, 4], [cx + 4, 10], [cx - 4, 10]]);
    x.save(); x.translate(cx + 26, 40); x.rotate(-0.5 + f * 0.1); x.fillStyle = '#d8e0f0'; x.fillRect(-3, -56, 6, 56); x.fillStyle = '#3a2a1a'; x.fillRect(-2, 0, 4, 12); x.fillStyle = '#c8a040'; x.fillRect(-9, -2, 18, 4); x.restore();
  },
  votivecourt(x) {},
  astronomer(x, w, h, f) { // a robed automaton inside a brass armillary ring
    const cx = w / 2; E2(x, 'rgba(0,0,0,.3)', cx, h - 6, 24, 6); POLY(x, '#2a3a6a', [[cx - 20, h - 8], [cx + 20, h - 8], [cx + 10, 34], [cx - 10, 34]]); for (let k = 0; k < 6; k++) E2(x, '#ffe08a', cx - 12 + k * 5, h - 20 + (k % 2) * 6, 1.2, 1.2);
    E2(x, '#c8a050', cx, 26, 11, 11); E2(x, '#1a1a2a', cx, 26, 7, 5); E2(x, '#ffd84a', cx - 3, 26, 1.6, 1.6); E2(x, '#ffd84a', cx + 3, 26, 1.6, 1.6);
    x.strokeStyle = '#d8b060'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(cx, 30, 30, 10, 0.3 + f * 0.1, 0, TAU); x.stroke(); x.beginPath(); x.ellipse(cx, 30, 26, 14, -0.6, 0, TAU); x.stroke();
  },
  eclipsemirror(x, w, h, f) { // a great bronze mirror whose face is a black eclipse with a burning corona
    const cx = w / 2, cy = h / 2 - 4; x.globalAlpha = 0.5 + f * 0.2; E2(x, '#ffd8a0', cx, cy, 52, 52); x.globalAlpha = 1; E2(x, '#8a5a2a', cx, cy, 44, 44); E2(x, '#c8903a', cx, cy, 39, 39); E2(x, '#ffe8b0', cx, cy, 33, 33); E2(x, '#0c0a14', cx, cy, 30, 30);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; x.fillStyle = '#c8903a'; x.beginPath(); x.arc(cx + Math.cos(a) * 41, cy + Math.sin(a) * 41, 3, 0, TAU); x.fill(); } for (const s of [-1, 1]) { x.fillStyle = '#c83a3a'; x.fillRect(cx + s * 30 - 2, cy + 40, 4, 22 + f * 2); }
  },
  skyleviathan(x, w, h, f) { // a whale-shaped airship of iron and brass with spinning propellers and a row of lit portholes
    const cx = w / 2, cy = h / 2; E2(x, '#2a2a34', cx, cy, 92, 34); E2(x, '#4a4a58', cx, cy - 6, 86, 24); POLY(x, '#8a6a3a', [[cx + 80, cy], [cx + 104, cy - 26], [cx + 104, cy + 26]]); POLY(x, '#8a6a3a', [[cx - 20, cy - 26], [cx + 10, cy - 52], [cx + 24, cy - 26]]);
    for (let k = 0; k < 7; k++) E2(x, '#ffd870', cx - 54 + k * 16, cy + 4, 4.5, 4.5); for (const s of [-1, 1]) { E2(x, '#3a3a44', cx + s * 40, cy + 30, 10, 8); x.fillStyle = '#c8c8d0'; x.fillRect(cx + s * 40 - 14 + (f ? 6 : 0), cy + 38, 28 - (f ? 12 : 0), 3); }
    E2(x, '#c83a3a', cx - 76, cy - 2, 6, 6); x.fillStyle = '#1a1a20'; for (let k = 0; k < 4; k++) x.fillRect(cx - 30 + k * 18, cy + 22, 8, 10);
  },
  shrinemaiden(x, w, h, f) { // white robe, deep-blue hakama, a lantern on a pole
    E2(x, 'rgba(0,0,0,.3)', 24, 45, 12, 3); POLY(x, '#2a3a8a', [[14, 44], [34, 44], [30, 28], [18, 28]]); POLY(x, '#f4f4ff', [[16, 30], [32, 30], [30, 18], [18, 18]]);
    E2(x, '#f6dcc4', 24, 13, 6, 6); POLY(x, '#3a2a3a', [[17, 12], [31, 12], [29, 5], [19, 5]]); E2(x, '#3a2a3a', 24, 8, 7, 4); E2(x, '#1a1420', 21.5, 13.5, 1.2, 1.6); E2(x, '#1a1420', 26.5, 13.5, 1.2, 1.6);
    x.fillStyle = '#7a5a3a'; x.fillRect(36, 10 + f, 2, 34); E2(x, '#ff9a4a', 37, 9 + f, 4, 5); E2(x, '#ffe0a0', 37, 9 + f, 2, 3);
  },
  lanternwarden(x, w, h, form, f) {
    const cx = w / 2;
    if (form === 0) { // a great paper lantern with a painted eye-less face of flame
      E2(x, 'rgba(0,0,0,.28)', cx, h - 6, 30, 7); x.fillStyle = '#3a1a14'; x.fillRect(cx - 18, 10, 36, 7); x.fillRect(cx - 18, h - 26, 36, 7);
      E2(x, '#d8402a', cx, h / 2 - 4, 34, 36); for (let k = -2; k <= 2; k++) { x.strokeStyle = 'rgba(80,10,10,.5)'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, h / 2 - 4, Math.abs(k) * 8 + 2, 36, 0, 0, TAU); x.stroke(); }
      E2(x, '#ffd070', cx, h / 2 - 4, 14 + f * 2, 18 + f * 2); E2(x, '#fff4d0', cx, h / 2 - 2, 7, 10); x.fillStyle = '#ffe0a0'; x.fillRect(cx - 2, h - 19, 4, 14);
    } else if (form === 1) { // the Ember Acolyte: a masked figure in orange robes with two flame censers
      E2(x, 'rgba(0,0,0,.3)', cx, h - 6, 26, 6); POLY(x, '#c8501e', [[cx - 26, h - 8], [cx + 26, h - 8], [cx + 14, 40], [cx - 14, 40]]); POLY(x, '#ff8a3a', [[cx - 10, h - 8], [cx + 10, h - 8], [cx + 6, 44], [cx - 6, 44]]);
      E2(x, '#f0d0b0', cx, 30, 13, 13); E2(x, '#fff8ec', cx, 31, 11, 11); E2(x, '#c8501e', cx - 4, 30, 2.4, 1.2); E2(x, '#c8501e', cx + 4, 30, 2.4, 1.2); x.fillStyle = '#c8501e'; x.fillRect(cx - 1, 35, 2, 4);
      POLY(x, '#2a1a1a', [[cx - 16, 24], [cx + 16, 24], [cx + 10, 12], [cx - 10, 12]]); for (const s of [-1, 1]) { x.fillStyle = '#5a3a22'; x.fillRect(cx + s * 30 - 1, 46, 2, 30); E2(x, '#ff6a2a', cx + s * 30, 44 - f, 7, 8); E2(x, '#ffe08a', cx + s * 30, 45 - f, 3.5, 4); }
    } else { // the Bell Monk: grey robes, a great bronze bell hanging before him
      E2(x, 'rgba(0,0,0,.3)', cx, h - 6, 28, 6); POLY(x, '#5a5a66', [[cx - 28, h - 8], [cx + 28, h - 8], [cx + 16, 34], [cx - 16, 34]]); POLY(x, '#8a2a2a', [[cx - 22, 40], [cx - 16, 34], [cx + 22, 62], [cx + 16, 66]]);
      E2(x, '#e8c8a8', cx, 26, 12, 12); E2(x, '#d8b898', cx, 21, 11, 6); x.fillStyle = '#2a1a1a'; x.fillRect(cx - 6, 26, 4, 1.6); x.fillRect(cx + 2, 26, 4, 1.6);
      x.fillStyle = '#3a2a1a'; x.fillRect(cx - 1, 46, 2, 10); POLY(x, '#c8902a', [[cx - 15, h - 16], [cx + 15, h - 16], [cx + 10, 56], [cx - 10, 56]]); E2(x, '#c8902a', cx, 57, 10, 4); E2(x, '#ffe08a', cx - 5, 64, 2, 5);
    }
  },
  chimetree(x, w, h, f) { // a small crystal heart in a ring of brass (the chimes are drawn separately)
    const cx = w / 2, cy = h / 2; E2(x, 'rgba(0,0,0,.25)', cx, h - 6, 14, 4); x.strokeStyle = '#c8a040'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, 15, 0, TAU); x.stroke();
    POLY(x, '#8ae8ff', [[cx, cy - 12 - f], [cx + 8, cy], [cx, cy + 12 + f], [cx - 8, cy]]); POLY(x, '#e8faff', [[cx, cy - 7], [cx + 3, cy], [cx, cy + 3], [cx - 3, cy]]);
  },
  stormhound(x, w, h, f) { // a lean wolf of storm cloud with a lightning mane
    const cx = w / 2; E2(x, 'rgba(0,0,0,.3)', cx, h - 8, 34, 6); E2(x, '#3a4a6a', cx, h - 30, 30, 15); E2(x, '#4a5a7a', cx + 22, h - 46, 13, 11); POLY(x, '#3a4a6a', [[cx + 26, h - 56], [cx + 34, h - 70], [cx + 32, h - 52]]);
    E2(x, '#ffe24a', cx + 26, h - 48, 2.4, 2.4); POLY(x, '#ffe24a', [[cx - 6, h - 46], [cx + 2, h - 62], [cx + 4, h - 50], [cx + 12, h - 66], [cx + 10, h - 44]]);
    for (const dx of [-20, -8, 8, 20]) { x.fillStyle = '#2a3450'; x.fillRect(cx + dx - 3, h - 22 + (dx % 16 ? f : -f), 6, 14); } POLY(x, '#5a6a8a', [[cx - 28, h - 34], [cx - 50, h - 50 - f * 2], [cx - 30, h - 26]]);
  },
  kiteimp(x, w, h, f) { // a mischievous paper kite with a grinning painted face and a ribbon tail
    const cx = w / 2, cy = h / 2 - 4; POLY(x, '#f4ecd8', [[cx, cy - 30], [cx + 24, cy], [cx, cy + 30], [cx - 24, cy]]); x.strokeStyle = '#7a4a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy - 30); x.lineTo(cx, cy + 30); x.moveTo(cx - 24, cy); x.lineTo(cx + 24, cy); x.stroke();
    E2(x, '#2a1a2a', cx - 8, cy - 6, 4, 5); E2(x, '#2a1a2a', cx + 8, cy - 6, 4, 5); E2(x, '#ff5a5a', cx - 8, cy - 7, 1.6, 2); E2(x, '#ff5a5a', cx + 8, cy - 7, 1.6, 2);
    x.beginPath(); x.arc(cx, cy + 6, 9, 0.2, Math.PI - 0.2); OUT(x, 3, '#c82a2a'); for (let k = 0; k < 5; k++) E2(x, k % 2 ? '#ff5aa8' : '#ffd84a', cx + Math.sin(k + f) * 4, cy + 36 + k * 7, 4, 3);
  },
  lotuswheel(x, w, h, f) { // a vast floating mandala of pink and gold petals around a calm white centre
    const cx = w / 2, cy = h / 2; x.save(); x.translate(cx, cy); x.rotate(f * 0.26);
    for (let k = 0; k < 12; k++) { x.save(); x.rotate((k / 12) * TAU); E2(x, k % 2 ? '#ff7ab8' : '#ffb0d8', 0, -34, 9, 20); x.restore(); }
    for (let k = 0; k < 8; k++) { x.save(); x.rotate((k / 8) * TAU + 0.2); E2(x, '#ffd84a', 0, -20, 6, 12); x.restore(); } x.restore(); E2(x, '#fff4fa', cx, cy, 14, 14); E2(x, '#ffd84a', cx, cy, 6, 6);
  },
  giltcrane(x, w, h, form, f) { // a crane spirit with immense wings: gold, then ashen
    const cx = w / 2, gold = form === 0, body = gold ? '#fff4d8' : '#4a4048', wing = gold ? '#ffd84a' : '#2a2026', tip = gold ? '#ff8a3a' : '#c83a3a';
    for (const s of [-1, 1]) { POLY(x, wing, [[cx, 54], [cx + s * 60, 20 - f * 3], [cx + s * 66, 44], [cx + s * 38, 70]]); POLY(x, tip, [[cx + s * 56, 22 - f * 3], [cx + s * 66, 44], [cx + s * 58, 40]]); }
    E2(x, body, cx, 62, 14, 22); x.fillStyle = body; x.fillRect(cx - 3, 22, 6, 30); E2(x, body, cx, 20, 8, 7); E2(x, tip, cx, 15, 5, 3); POLY(x, gold ? '#3a2a1a' : '#ff5a3a', [[cx + 6, 20], [cx + 22, 24], [cx + 6, 23]]);
    E2(x, gold ? '#2a1a1a' : '#ff3a3a', cx + 3, 19, 1.6, 1.6); x.fillStyle = gold ? '#3a2a1a' : '#1a1012'; x.fillRect(cx - 6, 82, 2, 18); x.fillRect(cx + 4, 82, 2, 18);
  },
  komainu(x, w, h, form, f) { // a stone guardian lion-dog on a plinth; cracks glow as it wakes
    const cx = w / 2, glow = ['#6a6a78', '#ffb04a', '#ff5a3a'][form] || '#6a6a78'; x.fillStyle = '#4a4a54'; x.fillRect(cx - 34, h - 22, 68, 16); x.fillStyle = '#5a5a66'; x.fillRect(cx - 30, h - 26, 60, 6);
    E2(x, '#8a8a96', cx, h - 46, 26, 20); E2(x, '#9a9aa6', cx, h - 74, 22, 20); for (let k = 0; k < 7; k++) E2(x, '#7a7a86', cx + Math.cos(k) * 22, h - 80 + Math.sin(k) * 16, 7, 7);
    E2(x, '#2a2a30', cx - 8, h - 78, 3, 3); E2(x, '#2a2a30', cx + 8, h - 78, 3, 3); if (form) { E2(x, glow, cx - 8, h - 78, 2, 2); E2(x, glow, cx + 8, h - 78, 2, 2); }
    POLY(x, '#6a6a76', [[cx - 10, h - 64], [cx + 10, h - 64], [cx, h - 56 + f]]); if (form) { x.strokeStyle = glow; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 14, h - 50); x.lineTo(cx - 4, h - 40); x.lineTo(cx - 10, h - 30); x.moveTo(cx + 12, h - 88); x.lineTo(cx + 4, h - 76); x.stroke(); }
  },
};

const PLAQUE = [['#ff8a4a', 'sun'], ['#6ab8ff', 'wave'], ['#7bdc6a', 'leaf'], ['#ff5a6a', 'flame'], ['#d8c8ff', 'moon']];
for (let i = 0; i < 5; i++) ART['votive' + i] = (x, w, h) => { // a wooden ema plaque with a painted emblem, hung on a red cord
  const [c, mk] = PLAQUE[i], cx = w / 2; x.strokeStyle = '#c82a2a'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 6, 10); x.lineTo(cx, 2); x.lineTo(cx + 6, 10); x.stroke();
  POLY(x, '#8a5a32', [[cx - 18, 14], [cx, 6], [cx + 18, 14], [cx + 18, 38], [cx - 18, 38]]); POLY(x, '#c8945a', [[cx - 15, 16], [cx, 9], [cx + 15, 16], [cx + 15, 35], [cx - 15, 35]]);
  if (mk === 'sun') { E2(x, c, cx, 24, 6, 6); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; E2(x, c, cx + Math.cos(a) * 9, 24 + Math.sin(a) * 9, 1.6, 1.6); } }
  else if (mk === 'wave') { x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); for (let k = 0; k <= 20; k++) x.lineTo(cx - 11 + k * 1.1, 25 + Math.sin(k * 0.8) * 4); x.stroke(); }
  else if (mk === 'leaf') { E2(x, c, cx, 24, 5, 9, 0.6); x.strokeStyle = '#3a6a2a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx - 4, 31); x.lineTo(cx + 4, 17); x.stroke(); }
  else if (mk === 'flame') { POLY(x, c, [[cx - 7, 32], [cx + 7, 32], [cx, 14]]); E2(x, '#ffe08a', cx, 28, 3, 4); }
  else { E2(x, c, cx, 24, 8, 8); E2(x, '#c8945a', cx + 4, 21, 7, 7); }
};
const PLANET = [['#ff8a5a', 1], ['#6ab8ff', 0], ['#ffd84a', 1], ['#b07aff', 0]];
for (let i = 0; i < 4; i++) ART['planet' + i] = (x, w, h) => { const [c, ringed] = PLANET[i], cx = w / 2, cy = h / 2; E2(x, c, cx, cy, 11, 11); E2(x, 'rgba(255,255,255,.35)', cx - 4, cy - 4, 4, 3); E2(x, 'rgba(0,0,0,.25)', cx + 3, cy + 4, 7, 5);
  if (ringed) { x.strokeStyle = '#f4e0b0'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, 18, 5, -0.3, 0, TAU); x.stroke(); } };
const SIZE = { brasscrawler: [128, 96], hollowarmor: [80, 96], votivecourt: [4, 4], astronomer: [80, 88], eclipsemirror: [120, 128], skyleviathan: [224, 128], votive0: [48, 44], votive1: [48, 44], votive2: [48, 44], votive3: [48, 44], votive4: [48, 44], planet0: [40, 30], planet1: [40, 30], planet2: [40, 30], planet3: [40, 30], shrinemaiden: [48, 48], lanternwarden: [112, 112], chimetree: [48, 48], stormhound: [128, 96], kiteimp: [72, 112], lotuswheel: [128, 128], giltcrane: [140, 110], komainu: [104, 120] };
const BLA = bloomArt(E2, POLY); Object.assign(SIZE, BLA.SIZE); Object.assign(ART, BLA.ART);
export function bossArt(id, form = 0, frame = 0) {
  const [w, h] = SIZE[id]; return canvas(`${id}:${form}:${frame}`, w, h, (x) => { x.imageSmoothingEnabled = false; const fn = ART[id]; fn.length >= 5 ? fn(x, w, h, form, frame) : fn(x, w, h, frame); });
}
/** Chimes, drums of the Chime Tree: a brass tube with a paper strip. */
const chimeArt = (hot) => canvas(`chime:${hot ? 1 : 0}`, 20, 40, (x) => { x.fillStyle = '#5a3a22'; x.fillRect(9, 0, 2, 6); x.fillStyle = hot ? '#fff0a0' : '#d8b04a'; x.fillRect(5, 6, 10, 22); x.fillStyle = '#8a6a2a'; x.fillRect(5, 6, 3, 22); x.fillStyle = '#f4ecd8'; x.fillRect(8, 28, 4, 11); });

/* ====================================================================== install */
export function installPrayer(Game, K) {
  const P = Game.prototype, { HELL } = K;
  const PRB = ['lanternwarden', 'chimetree', 'kiteimp', 'giltcrane', 'stormhound', 'lotuswheel', 'komainu', ...WANING, WANING_EXTRA, ...BLOOM_BOSSES];
  const PARTS = ['votive0', 'votive1', 'votive2', 'votive3', 'votive4', 'planet0', 'planet1', 'planet2', 'planet3', ...BLOOM_PARTS];
  // custom sprites: the engine asks enemySprite(def), which reads def._spr / def._spr1
  for (const id of ['shrinemaiden', ...PRB, ...PARTS]) {
    const def = ENEMIES[id]; if (!def) continue; let form = 0;
    Object.defineProperty(def, '_spr', { get: () => bossArt(id, def._form ?? form, 0), set() {}, configurable: true });
    Object.defineProperty(def, '_spr1', { get: () => bossArt(id, def._form ?? form, 1), set() {}, configurable: true });
  }
  ENEMIES.shrinemaiden.onDeath = (g, e) => { if (g.area.type !== 'realm') return; const r = Math.random(), d = r < 0.06 ? 'prayer' : r < 0.12 ? 'waning' : r < 0.18 ? 'duel' : r < 0.24 ? 'bloomhall' : null; if (d) { g.openDungeonPortal(e.x, e.y, d); g.say(`The shrine maiden drops a portal to the ${DUNGEONS[d].name}!`, DUNGEONS[d].color); } };
  // parts (plaques, planets) are moved and fired by their owner; on Lunatic each one bursts into two fast aimed shots when destroyed
  for (const id of PARTS) { ENEMIES[id].brain = () => true; ENEMIES[id].onDeath = (g, e) => { if (g.area.pr?.diff === 3) { const a = Math.atan2(g.p.y - e.y, g.p.x - e.x); for (const o of [-0.08, 0.08]) g.bullet(e.x, e.y, a + o, 11, 38 * PR_HIT, { col: '#ffffff', look: 'orb', sz: 0.7, ghost: true, src: e.def.name, life: 4 }); } }; }
  for (const id of PRB) {
    ENEMIES[id].brain = (g, e, dt, p) => { g.prBoss(e, dt, p); return true; };
    ENEMIES[id].onDmg = (g, e, raw, silent, pure) => {
      if (id === 'votivecourt') return 0; // the court itself is only a conductor: hit the plaques
      if (e.prInv > 0 || e.lInv || e.dying > 0 || !g.area.pr || g.area.pr.boss !== e) { if (!silent) g.text(e.x, e.y - 1.4, 'invulnerable', '#cfe0ff'); return 0; }
      e.lHit = g.t; const sf = B[id]?.shield?.(e); if (sf) { const d = Math.max(1, raw * sf); e.hp -= d; e.flash = 0.1; if (!silent) g.text(e.x, e.y - 1.3, Math.round(d), '#9aa0b8'); if (e.hp <= 0) g.killEnemy(e); return d; } // satellites shield the witch
      if (id === 'astronomer' && (e.parts || []).some((q) => !q.dead)) { const d = Math.max(1, raw * 0.12); e.hp -= d; e.flash = 0.1; if (!silent) g.text(e.x, e.y - 1.3, Math.round(d), '#9aa0b8'); if (e.hp <= 0) g.killEnemy(e); return d; } // the planets shield it
      if (B[id]?.deathBoom && !e.dying && raw >= e.hp) { e.hp = 1; e.dying = 1.6; g.prClear(); g.announce(`${e.def.name} is breaking apart! Get clear!`); return raw; } // a death blast, not an instant removal
      return undefined;
    };
    ENEMIES[id].onDeath = (g, e) => g.prBossDown(e);
  }

  /* ---------------- helpers: projectiles ---------------- */
  const pr = (g) => g.area.pr;
  const scale = (g) => DIFF[pr(g)?.diff ?? 1];
  const cnt = (g, n) => Math.max(1, Math.round(n * scale(g).dens));
  const every = (S, k, per, dt, first) => { if (S[k] === undefined) S[k] = first ?? per; S[k] -= dt; if (S[k] <= 0) { S[k] += per; return true; } return false; };
  const per = (g, s) => s / scale(g).rate;
  const toP = (g, x, y) => Math.atan2(g.p.y - y, g.p.x - x);
  /** A small white bullet. */
  const wb = (g, x, y, a, spd, o = {}) => g.bullet(x, y, a, spd, (o.dmg ?? 38) * PR_HIT * (DIFF[g.area.pr?.diff ?? 1]?.dmg ?? 1), { life: o.life ?? 8, col: o.col ?? '#f4f6ff', look: o.look ?? 'orb', sz: o.sz ?? 0.7, ghost: true, src: g._prSrc, white: o.white ?? true, m: o.m && { ...o.m, orbit: o.m.orbit && { ...o.m.orbit } }, bounce: o.bounce }); // each bullet gets its own movement state
  /** A big, heavier-hitting bullet. */
  const big = (g, x, y, a, spd, o = {}) => wb(g, x, y, a, spd, { look: 'orb', sz: 1.6, dmg: 60, col: '#ff6a6a', ...o, white: false });
  const fanW = (g, x, y, a, n, spread, spd, o) => { for (let i = 0; i < n; i++) wb(g, x, y, a + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), spd, o); };
  const ringW = (g, x, y, n, spd, off = 0, o, gapAt = null, gapW = 0) => { for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; if (gapAt !== null && Math.abs(Math.atan2(Math.sin(a - gapAt), Math.cos(a - gapAt))) < gapW / 2) continue; wb(g, x, y, a, spd, o); } };
  const dmgOf = (g, d) => d * PR_HIT * (DIFF[g.area.pr?.diff ?? 1]?.dmg ?? 1) * HELL.dmg * g.md().bossDmg;
  /** Lasers: telegraphed by a thin line, then a beam that hurts along its whole length. */
  const laser = (g, x, y, a, o = {}) => pr(g).lasers.push({ x, y, a, len: o.len ?? 40, w: o.w ?? 0.9, warn: o.warn ?? 0.9, dur: o.dur ?? 1.2, wv: o.wv ?? 0, t: 0, dmg: o.dmg ?? 70, from: o.from || o.follow || null, dx: o.dx || 0, dy: o.dy || 0, col: o.col || '#ff5a8a' });
  /** Missiles: a slow launch, then they accelerate and steer toward you; they explode on contact or when they burn out. */
  const missile = (g, x, y, a, o = {}) => pr(g).missiles.push({ x, y, a, spd: o.spd ?? 2, max: o.max ?? 8, acc: o.acc ?? 6, turn: o.turn ?? 1.5, life: o.life ?? 4.5, dmg: o.dmg ?? 75, r: o.r ?? 1.5 });
  /** Fire: a patch of flames that burns anyone standing in it; it can drift. */
  const fire = (g, x, y, o = {}) => pr(g).fires.push({ x, y, r: o.r ?? 1.3, life: o.life ?? 5, max: o.life ?? 5, vx: o.vx ?? 0, vy: o.vy ?? 0, dmg: o.dmg ?? 35, warn: o.warn ?? 0.7, tick: 0 });
  const A = HALL, clampX = (x) => Math.max(A.x0 + 1.5, Math.min(A.x1 - 0.5, x)), clampY = (y) => Math.max(A.y0 + 1.5, Math.min(A.y1 - 4, y));
  const go = (e, tx, ty, spd, dt) => { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 0.05) return true; const s = Math.min(d, spd * dt); e.x += (dx / d) * s; e.y += (dy / d) * s; return d - s < 0.05; };
  const awayFromYou = (g, n, minD, gen) => { for (let k = 0; k < 20; k++) { const q = gen(); if (Math.hypot(q.x - g.p.x, q.y - g.p.y) >= minD) return q; } return gen(); };

  /* ---------------- the bosses: phases (by HP), each with its own movement and attacks ---------------- */
  const B = {
    lanternwarden: { title: 'Gatekeeper of the Hall', phases: [
      { below: 1, form: 0, name: "Warden's Lantern", // broad fans that sweep a wide band of the hall
        move(g, e, S) { e.x = A.cx + Math.sin(S.t * 0.5) * 8; e.y = A.top + Math.sin(S.t * 0.9) * 1.5; },
        fire(g, e, S, dt) {
          if (every(S, 'fan', per(g, 1.3), dt, 1)) { S.v = (S.v || 0) + 1; const down = Math.PI / 2, a = down + (toP(g, e.x, e.y) - down) * 0.3;
            if (S.v % 2) fanW(g, e.x, e.y, a, cnt(g, 13), 2.4, 4.2); else { fanW(g, e.x, e.y, a, cnt(g, 9), 2.2, 3.6); fanW(g, e.x, e.y, a + 2.2 / (cnt(g, 9) - 1) / 2, cnt(g, 9), 2.2, 4.8); } }
          if (scale(g).extra && every(S, 'side', per(g, 3.2), dt, 2)) for (const s of [-1, 1]) fanW(g, e.x + s * 2, e.y, Math.PI / 2 + s * 0.6, cnt(g, 5), 0.6, 5);
        } },
      { below: 2 / 3, form: 1, name: 'Ember Acolyte', // two separate streams from the two censers, never quite the same twice
        move(g, e, S, dt) { if (!S.tx || go(e, S.tx, A.top, 3, dt)) { S.wait = (S.wait ?? 0) - dt; if (S.wait <= 0) { S.tx = clampX(A.cx + rand(-7, 7)); S.wait = 2.6; } } },
        fire(g, e, S, dt) {
          if (every(S, 'cyc', per(g, 1.7), dt, 0.8)) { S.cfg = pick([{ l: 'sweepR', r: 'aim' }, { l: 'aim', r: 'sweepL' }, { l: 'sweepR', r: 'sweepL' }, { l: 'down', r: 'aim' }]); S.k = 0; S.base = toP(g, e.x, e.y); }
          if (S.cfg && S.k < 9 && every(S, 'st', 0.07, dt, 0)) { const u = S.k / 8, ang = (mode, side) => mode === 'aim' ? toP(g, e.x + side, e.y + 0.4) : mode === 'down' ? Math.PI / 2 + side * 0.15 : mode === 'sweepR' ? 2.2 - u * 1.3 : 0.94 + u * 1.3;
            wb(g, e.x - 1.5, e.y + 0.4, ang(S.cfg.l, -1.5), 5, { col: '#ffe0c0' }); wb(g, e.x + 1.5, e.y + 0.4, ang(S.cfg.r, 1.5), 6.5, { col: '#ffe0c0' }); S.k++; }
          if (scale(g).extra && every(S, 'emb', per(g, 2.6), dt, 1.5)) for (const s of [-1, 1]) big(g, e.x + s * 1.5, e.y + 0.4, toP(g, e.x + s * 1.5, e.y) + s * 0.2, 3.4, { col: '#ff8a3a', sz: 1.3 });
        } },
      { below: 1 / 3, form: 2, name: 'Bell Monk', // bullets appear in scattered rows, plus a bell ring with a gap at you
        move(g, e, S) { e.x = A.cx + Math.sin(S.t * 0.7) * 2; e.y = A.top; },
        fire(g, e, S, dt) {
          if (every(S, 'row', per(g, 0.95), dt, 0.6)) { const y = A.y0 + rand(1.5, (A.y1 - A.y0) * 0.55); for (let k = 0; k < cnt(g, 8); k++) { const q = awayFromYou(g, 1, 3, () => ({ x: rand(A.x0 + 1, A.x1), y: y + rand(-0.6, 0.6) })); g.tele({ ring: true, x: q.x, y: q.y, r: 0.4, t: 0.35, col: '255,255,255' }); wb(g, q.x, q.y, Math.PI / 2 + rand(-0.25, 0.25), 4, { m: { delay: 0.35, go: 4 } }); } }
          if (every(S, 'bell', per(g, 2.5), dt, 1.2)) ringW(g, e.x, e.y + 1, cnt(g, 18), 3.4, rand(0, 1), { col: '#ffe8b0' }, toP(g, e.x, e.y + 1), 0.6);
        } },
    ] },

    chimetree: { title: 'Five Brass Voices', phases: [
      { below: 1, name: 'Wind in the Chimes', // five chimes, five timers, five patterns
        move(g, e, S) { e.x = A.cx + Math.sin(S.t * 0.4) * 2.5; e.y = A.top - 1 + Math.sin(S.t * 0.7); S.rot = 0; },
        fire(g, e, S, dt) { chimeVolleys(g, e, S, dt, false); } },
      { below: 0.5, name: 'Chimes in a Gale', // the chimes start to circle and each one changes song every volley
        move(g, e, S, dt) { e.x = A.cx + Math.sin(S.t * 0.6) * 3; e.y = A.top - 1; S.rot = (S.rot || 0) + 0.35 * dt; },
        fire(g, e, S, dt) { chimeVolleys(g, e, S, dt, true); } },
    ] },
    kiteimp: { title: 'Twister on a String', phases: [
      { below: 1, name: 'Tug of the Wind', // random destinations, random speeds and pauses; it fires from wherever it is
        move(g, e, S, dt) { kiteMove(g, e, S, dt, 1); },
        fire(g, e, S, dt) { if (every(S, 'aim', per(g, 0.55), dt, 0.6)) fanW(g, e.x, e.y, toP(g, e.x, e.y), cnt(g, 5), 0.7, 6, { col: '#fff0f4' }); if (every(S, 'ring', per(g, 1.8), dt, 1.2)) ringW(g, e.x, e.y, cnt(g, 12), 3.6, rand(0, 1), { col: '#ffd84a' }); } },
      { below: 0.45, name: 'Snapped String', // faster and wilder, trailing paper charms that dive at you
        move(g, e, S, dt) { kiteMove(g, e, S, dt, 1.5); },
        fire(g, e, S, dt) { if (every(S, 'tr', per(g, 0.2), dt)) wb(g, e.x, e.y, 0, 0, { look: 'arrow', col: '#ff5aa8', sz: 0.9, life: 4, m: { delay: 1, aim: 1, go: 4.5 } });
          if (every(S, 'ring', per(g, 1.2), dt, 0.8)) { const o = rand(0, 1); ringW(g, e.x, e.y, cnt(g, 10), 3.2, o); ringW(g, e.x, e.y, cnt(g, 10), 4.4, o + Math.PI / cnt(g, 10)); }
          if (scale(g).extra && every(S, 'aim', per(g, 0.9), dt)) fanW(g, e.x, e.y, toP(g, e.x, e.y), 3, 0.3, 7.5); } },
    ] },
    giltcrane: { title: 'Wings over the Last Rite', phases: [
      { below: 1, form: 0, name: 'Gilded Crane', // the brutal opening: lasers, feather streams and homing missiles all at once
        move(g, e, S) { e.x = A.cx + Math.sin(S.t * 0.35) * 5; e.y = A.top + 0.5; },
        fire(g, e, S, dt) {
          if (every(S, 'las', per(g, 2.6), dt, 1)) { const a0 = toP(g, e.x, e.y); for (const o of [-0.5, 0, 0.5]) laser(g, e.x, e.y, a0 + o, { wv: o ? -o * 0.5 : 0, warn: 0.9, dur: 1.2, col: '#ffd84a', from: e }); }
          if (every(S, 'fe', per(g, 0.12), dt)) { const w = Math.sin(S.t * 2.2) * 0.9; for (const s of [-1, 1]) wb(g, e.x + s * 3, e.y + 0.4, Math.PI / 2 + s * (0.4 + w * 0.5), 5.2, { look: 'arrow', col: '#fff4c0' }); }
          if (every(S, 'mis', per(g, 3), dt, 2)) for (const s of [-1, 1]) missile(g, e.x + s * 3.5, e.y, Math.PI / 2 - s * 0.8, { dmg: 70 });
          if (scale(g).extra && every(S, 'r', per(g, 2.2), dt, 1.6)) ringW(g, e.x, e.y, cnt(g, 16), 3.4, rand(0, 1), { col: '#ffe08a' });
        } },
      { below: 0.45, form: 1, transform: 2.4, name: 'Ashen Crane', // reborn in ash: falling fire columns, a turning cross of lasers, missile salvos
        move(g, e, S) { e.x = A.cx; e.y = A.top + 2 + Math.sin(S.t * 0.8); },
        fire(g, e, S, dt) {
          if (every(S, 'cross', per(g, 4.2), dt, 0.6)) { S.cr = (S.cr || 0) + 0.4; for (let k = 0; k < 4; k++) laser(g, e.x, e.y, S.cr + (k * Math.PI) / 2, { wv: 0.45 * (S.dir = -(S.dir || -1)), warn: 1.1, dur: 2.4, len: 32, col: '#ff5a3a', from: e }); }
          if (every(S, 'col', per(g, 1.1), dt, 1)) { const x = awayFromYou(g, 1, 2.5, () => ({ x: rand(A.x0 + 1, A.x1), y: A.y0 + 1 })).x; fire(g, x, A.y0 + 1, { vy: 2.6, life: 7, r: 1.2, warn: 0.4 }); }
          if (every(S, 'gap', per(g, 1.6), dt, 0.9)) ringW(g, e.x, e.y, cnt(g, 22), 3.2, rand(0, 1), { col: '#d8d0d8' }, toP(g, e.x, e.y), 0.55);
          if (every(S, 'mis', per(g, 3.5), dt, 2.5)) for (let k = 0; k < (scale(g).extra ? 6 : 4); k++) missile(g, e.x, e.y, Math.PI / 2 + (k - 1.5) * 0.5, { dmg: 70, turn: 1.8 });
        } },
    ] },

    stormhound: { title: 'Thunder at a Gallop', phases: [
      { below: 1, name: 'Lightning Strides', // dashes across the hall, raining bolts, then stops to fire fast aimed bursts
        move(g, e, S, dt) { houndMove(g, e, S, dt); },
        fire(g, e, S, dt) {
          if (S.dash && every(S, 'bolt', per(g, 0.15), dt, 0)) big(g, e.x, e.y + 0.6, Math.PI / 2, 9, { look: 'bolt', col: '#ffe24a', sz: 1.1, dmg: 55 });
          if (!S.dash && S.burst > 0 && every(S, 'b', 0.06, dt, 0)) { S.burst--; const a = S.ba; for (let k = 0; k < (scale(g).extra ? 5 : 3); k++) wb(g, e.x, e.y, a + (k - (scale(g).extra ? 2 : 1)) * 0.12, 11, { col: '#fff8c0' }); }
        } },
      { below: 0.5, name: 'Storm Front', // adds fast lines sweeping in from the walls and scattered fast shots
        move(g, e, S, dt) { houndMove(g, e, S, dt, 1.25); },
        fire(g, e, S, dt) {
          if (S.dash && every(S, 'bolt', per(g, 0.13), dt, 0)) big(g, e.x, e.y + 0.6, Math.PI / 2, 10, { look: 'bolt', col: '#ffe24a', sz: 1.1, dmg: 55 });
          if (!S.dash && S.burst > 0 && every(S, 'b', 0.06, dt, 0)) { S.burst--; for (let k = 0; k < (scale(g).extra ? 5 : 3); k++) wb(g, e.x, e.y, S.ba + (k - (scale(g).extra ? 2 : 1)) * 0.12, 11.5, { col: '#fff8c0' }); }
          if (every(S, 'line', per(g, 1.5), dt, 1)) { const fromL = Math.random() < 0.5, y = clampY(g.p.y + rand(-2.5, 2.5)); for (let k = 0; k < cnt(g, 6); k++) wb(g, fromL ? A.x0 : A.x1 + 1, y + (k - 2.5) * 0.7, fromL ? 0 : Math.PI, 9, { col: '#fff8c0', m: { delay: k * 0.05, go: 9 } }); }
          if (every(S, 'sc', per(g, 0.45), dt)) wb(g, e.x, e.y, Math.PI / 2 + rand(-1.1, 1.1), rand(8, 12));
        } },
    ] },
    lotuswheel: { title: 'A Thousand-Petal Mandala', phases: [
      { below: 1, name: 'Turning of the Wheel', // six rim emitters with different speeds and timers, a slow core ring, spin reversing
        move(g, e, S, dt) { e.x = A.cx; e.y = A.top + 1; S.spin = S.spin ?? 1; if (every(S, 'flip', 6, dt)) S.spin *= -1; S.rot = (S.rot || 0) + 0.5 * S.spin * dt; },
        fire(g, e, S, dt) { lotusVolleys(g, e, S, dt, false); } },
      { below: 0.5, name: 'Lotus in Flames', // denser petals, and burning pools that drift slowly downward
        move(g, e, S, dt) { e.x = A.cx; e.y = A.top + 1; S.spin = S.spin ?? 1; if (every(S, 'flip', 5, dt)) S.spin *= -1; S.rot = (S.rot || 0) + 0.65 * S.spin * dt; },
        fire(g, e, S, dt) { lotusVolleys(g, e, S, dt, true); if (every(S, 'fp', per(g, 2.2), dt, 1)) { const q = awayFromYou(g, 1, 3, () => ({ x: rand(A.x0 + 2, A.x1 - 1), y: rand(A.y0 + 5, A.y1 - 3) })); fire(g, q.x, q.y, { r: 1.5, life: 6, vy: 0.35, warn: 0.9 }); } } },
    ] },
    komainu: { title: 'The Guardian That Does Not Sleep', phases: [
      { below: 1, form: 0, name: 'Stone Vigil', // descending walls with two gaps and aimed fans
        move(g, e, S) { e.x = A.cx + Math.sin(S.t * 0.3) * 3; e.y = A.top; },
        fire(g, e, S, dt) { if (every(S, 'wall', per(g, 2.2), dt, 1)) wallW(g, 2); if (every(S, 'fan', per(g, 1.4), dt, 0.7)) fanW(g, e.x, e.y, toP(g, e.x, e.y), cnt(g, 5), 0.7, 5); } },
      { below: 0.8, form: 1, name: 'Waking Stone', // pillars of light (lasers) avoid your column; missiles join
        move(g, e, S) { e.x = A.cx + Math.sin(S.t * 0.35) * 4; e.y = A.top; },
        fire(g, e, S, dt) {
          if (every(S, 'wall', per(g, 2.4), dt, 1.5)) wallW(g, 2);
          if (every(S, 'pil', per(g, 4), dt, 1)) { const cols = []; while (cols.length < 3) { const x = rand(A.x0 + 1, A.x1); if (Math.abs(x - g.p.x) > 2.2 && cols.every((c) => Math.abs(c - x) > 3)) cols.push(x); } for (const x of cols) laser(g, x, A.y0, Math.PI / 2, { len: A.y1 - A.y0 + 2, warn: 1.1, dur: 1.4, w: 1.2, col: '#ffb04a' }); }
          if (every(S, 'mis', per(g, 3), dt, 2)) for (const s of [-1, 1]) missile(g, e.x + s * 2.5, e.y + 1, Math.PI / 2 + s * 0.6, { dmg: 65 });
        } },
      { below: 0.55, form: 2, name: 'Endless Watch', // the long last stand: everything at once, ramping up, with short lulls between cycles
        move(g, e, S) { e.x = A.cx + Math.sin(S.t * 0.4) * 5; e.y = A.top + Math.sin(S.t * 0.6); },
        fire(g, e, S, dt) {
          const ramp = 1 + Math.min(0.4, S.t / 90), cyc = S.t % 9.5; if (cyc > 8) return; // a 1.5s lull every cycle
          S.sp = (S.sp || 0) + 1.4 * dt; if (every(S, 'sp', per(g, 0.16 / ramp), dt)) for (const s of [1, -1]) for (let k = 0; k < 2; k++) wb(g, e.x, e.y, S.sp * s + k * Math.PI, 3.6, { col: '#ffe0c0' });
          if (every(S, 'grid', per(g, 5.5), dt, 2)) { const gx = g.p.x + rand(-4, 4), gy = g.p.y + rand(-4, 4); for (const d of [-2.4, 2.4]) { laser(g, clampX(gx + d), A.y0, Math.PI / 2, { len: A.y1 - A.y0 + 2, warn: 1.2, dur: 1.6, col: '#ff5a3a' }); laser(g, A.x0, clampY(gy + d), 0, { len: A.x1 - A.x0 + 2, warn: 1.2, dur: 1.6, col: '#ff5a3a' }); } }
          if (every(S, 'mis', per(g, 3.4 / ramp), dt, 2.5)) for (let k = 0; k < 3; k++) missile(g, e.x, e.y + 1, Math.PI / 2 + (k - 1) * 0.7, { dmg: 65 });
          if (every(S, 'wall', per(g, 3.6), dt, 3)) wallW(g, scale(g).extra ? 2 : 3);
        } },
    ] },
  };
  /** A line of white bullets descending from the top wall with `gaps` gaps, none of them right on top of you. */
  function wallW(g, gaps) {
    const holes = []; for (let k = 0; k < gaps; k++) holes.push(rand(A.x0 + 2, A.x1 - 1));
    for (let x = A.x0 + 0.5; x <= A.x1 + 0.5; x += 0.75) { if (holes.some((h) => Math.abs(x - h) < 1.3)) continue; wb(g, x, A.y0 + 0.5, Math.PI / 2, 3.2, { col: '#e8e8f4', life: 12 }); }
  }
  /** The Chime Tree's five emitters: each has its own timer and song; in the gale they swap songs every volley. */
  function chimeVolleys(g, e, S, dt, gale) {
    const songs = [
      (x, y) => fanW(g, x, y, toP(g, x, y), 3, 0.35, 5.5, { col: '#fff4c0' }),
      (x, y, k) => { S['r' + k] = (S['r' + k] || 0) + 0.5; for (let j = 0; j < 4; j++) wb(g, x, y, S['r' + k] + (j * TAU) / 4, 3.6, { col: '#ffe08a' }); },
      (x, y) => fanW(g, x, y, Math.PI / 2, cnt(g, 7), 1.4, 4.2),
      (x, y) => ringW(g, x, y, cnt(g, 10), 2.8, rand(0, 1), { col: '#c8f0ff' }),
      (x, y) => { for (let j = 0; j < 5; j++) wb(g, x, y, toP(g, x, y), 7 + j * 0.5, { col: '#fff8e0' }); },
    ], pers = [1.1, 1.5, 1.9, 1.3, 1.7];
    e.chimes = []; for (let k = 0; k < 5; k++) {
      const a = Math.PI / 2 + (k - 2) * 0.62 + (S.rot || 0), x = e.x + Math.cos(a) * 4.6, y = e.y + Math.sin(a) * 2.6 - 0.6; e.chimes.push({ x, y, hot: (S['c' + k] ?? 1) < 0.25 });
      if (every(S, 'c' + k, per(g, pers[k] * (gale ? 0.8 : 1)), dt, 0.6 + k * 0.35)) { const song = gale ? (S['s' + k] = ((S['s' + k] ?? k) + 1) % 5) : k; songs[song](x, y, k); }
    }
  }
  /** The Kite Imp never flies a simple loop: a random point, a random speed, a random pause. */
  function kiteMove(g, e, S, dt, k) {
    if (S.wait > 0) { S.wait -= dt; return; }
    if (!S.to || go(e, S.to.x, S.to.y, S.spd, dt)) { let q; do { q = { x: rand(A.x0 + 2, A.x1 - 1), y: rand(A.y0 + 1.5, A.y0 + (A.y1 - A.y0) * 0.6) }; } while (Math.hypot(q.x - e.x, q.y - e.y) < 4); S.to = q; S.spd = rand(5, 9) * k; S.wait = rand(0.3, 1.2) / k; }
  }
  /** The Storm Hound gallops from one side of the hall to the other, then stops to fire. */
  function houndMove(g, e, S, dt, k = 1) {
    if (S.dash) { if (go(e, S.tx, e.y, 9 * k, dt)) { S.dash = false; S.pause = 0.7 / k; S.burst = 5; S.ba = toP(g, e.x, e.y); } return; }
    S.pause = (S.pause ?? 0.8) - dt; if (S.pause <= 0) { S.dash = true; S.tx = e.x < A.cx ? rand(A.cx + 3, A.x1 - 1) : rand(A.x0 + 2, A.cx - 3); e.y = A.top + rand(-1, 1.5); }
  }
  /** The Lotus Wheel: six petal emitters on the rim, alternating jobs, with a slow core ring under them. */
  function lotusVolleys(g, e, S, dt, hot) {
    for (let k = 0; k < 6; k++) { const a = (S.rot || 0) + (k / 6) * TAU, x = e.x + Math.cos(a) * 2.4, y = e.y + Math.sin(a) * 2.4;
      if (k % 2 === 0) { if (every(S, 'p' + k, per(g, 0.12 * (hot ? 0.8 : 1)), dt, k * 0.05)) wb(g, x, y, a, 3.2, { col: '#ffb0d8' }); }
      else if (every(S, 'p' + k, per(g, 0.9 + k * 0.08), dt, 0.4 + k * 0.1)) for (let j = 0; j < (hot ? 2 : 1); j++) fanW(g, x, y, toP(g, x, y) + j * 0.3, 3, 0.4, 5.5 - j, { col: '#ffd84a' }); }
    if (every(S, 'core', per(g, 2), dt, 1)) ringW(g, e.x, e.y, cnt(g, 20), 2.4, rand(0, 1), { col: '#fff4fa' });
  }

  /* ---------------- the second hall: explosions, rotating formations, fixed attack cycles ---------------- */
  /** Explosions: a warning ring, then a short active blast, then gone. */
  const boom = (g, x, y, o = {}) => pr(g).booms.push({ x, y, r: o.r ?? 1.4, warn: o.warn ?? 0.9, act: o.act ?? 0.35, t: 0, dmg: o.dmg ?? 70 });
  /** A ring of bullets that turns around a fixed point and drifts outward (the point stays put even if the caster leaves). */
  const rotor = (g, cx, cy, n, r0, w, dr, o = {}) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (o.off || 0); wb(g, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, 0, 0, { ...o, life: o.life ?? 9, m: { orbit: { c: { x: cx, y: cy }, r: r0, a, w, dr } } }); } };
  /** Run a fixed cycle of attacks [[seconds, fn(g, e, state, dt, loop)], ...]; each attack gets fresh state. */
  const cycle = (g, e, S, dt, list) => { S.ci ??= 0; S.ct = (S.ct || 0) + dt; S.cs ||= {}; const [dur, fn] = list[S.ci % list.length]; fn(g, e, S.cs, dt, Math.floor(S.ci / list.length)); if (S.ct >= dur) { S.ct = 0; S.ci++; S.cs = {}; e.chargeT = 0; } };
  Object.assign(B, waningBosses({ A, every, per, cnt, scale, toP, wb, big, fanW, ringW, laser, boom, rotor, cycle, go, clampX, rand, pick, TAU, slash: (e, a) => { const g = e.prG; if (g) pr(g).fx.push({ x: e.x, y: e.y, a, t: 0.35 }); } }));

  /** A scythe thrown by its owner: it homes on you for a while, swings back to its owner, and goes out again until the phase ends. */
  const scythe = (g, e, n = 1) => { for (let k = 0; k < n; k++) pr(g).scythes.push({ x: e.x, y: e.y, a: toP(g, e.x, e.y) + (k ? 0.8 : 0), spd: 0, st: 'out', t: -k * 1.2, owner: e, spin: 0 }); };
  /** A small homing missile that can be shot down. */
  const missileFoe = (g, x, y) => { const q = g.spawnEnemy('lmissile', x, y); q.x = x; q.y = y; q.aggro = true; q.ma = Math.PI / 2; q.mspd = 1.5; q.mt = 0; q.prG = g; };
  ENEMIES.lmissile.brain = (g, e, dt) => { e.mt += dt; e.mspd = Math.min(7, e.mspd + 4 * dt); const tg = Math.atan2(g.p.y - e.y, g.p.x - e.x); let df = Math.atan2(Math.sin(tg - e.ma), Math.cos(tg - e.ma)); const lim = 1.8 * dt; e.ma += Math.max(-lim, Math.min(lim, df)); e.x += Math.cos(e.ma) * e.mspd * dt; e.y += Math.sin(e.ma) * e.mspd * dt;
    if (Math.hypot(g.p.x - e.x, g.p.y - e.y) < 0.5) { e.dead = true; g.burst(e.x, e.y, '#ff6aa8', 14, 4); g.hitPlayer(dmgOf(g, 60), 'a missile'); } else if (e.mt > 7) { e.dead = true; g.burst(e.x, e.y, '#ff6aa8', 10, 3); } return true; };
  ENEMIES.lmissile.onDeath = () => {};
  ENEMIES.lbloomtwin.onDmg = (g, e, raw, silent) => { const o = e.owner; if (!o || o.dead) return 0; const d = g.damageEnemy(o, raw, silent, true); e.flash = 0.1; return d || 0; }; // both Florists are real: hurting either hurts her
  ENEMIES.lbloomtwin.onDeath = () => {};
  Object.assign(B, bloomBosses({ A, every, per, cnt, scale, toP, wb, big, fanW, ringW, laser, rotor, cycle, go, clampX, rand, pick, TAU, pr, scythe, missileFoe }));

  /* ---------------- the boss runner ---------------- */
  P.prBoss = function (e, dt, p) {
    const R = pr(this); if (!R || R.boss !== e) return; const def = B[e.def.id], ratio = e.hp / e.max;
    if (e.dying > 0) { e.dying -= dt; e.flash = 0.12; this.shake = Math.max(this.shake || 0, 0.3); if (e.dying <= 0) { R.booms.push({ x: e.x, y: e.y, r: 5, warn: 0, act: 0.4, t: 0, dmg: 120 }); this.burst(e.x, e.y, '#ffffff', 80, 10); this.killEnemy(e); } return; }
    let ph = 0; def.phases.forEach((q, i) => { if (ratio <= q.below && (!q.need || q.need(this))) ph = i; }); if (ph < (e.prPh ?? 0)) ph = e.prPh; // phases only move forward
    if (ph !== (e.prPh ?? 0)) { e.prPh = ph; const q = def.phases[ph]; e.prInv = q.transform || 1.6; e.prS = { t: 0 }; this.prClear(); this.burst(e.x, e.y, '#ffffff', 40, 8); this.shake = Math.max(this.shake || 0, q.transform ? 0.5 : 0.25);
      if (q.form !== undefined) e.def._form = q.form; this.banner = { txt: `${e.def.name}: ${q.name}`, t: this.t }; }
    const q = def.phases[e.prPh ?? 0], S = (e.prS ||= { t: 0 }); if (q.form !== undefined) e.def._form = q.form;
    if (e.prInv > 0) { e.prInv -= dt; e.flash = e.prInv % 0.2 < 0.1 ? 0.1 : 0; return; } // transforming: untouchable and silent
    S.t += dt; e.prG = this; this._shooter = e; this._prSrc = e.def.name; q.move(this, e, S, dt); this._shooter = e; q.fire(this, e, S, dt); this._shooter = null;
  };
  P.prClear = function () { const R = pr(this); for (const b of this.eshots) b.life = 0; if (R) { R.lasers = []; R.missiles = []; R.fires = []; R.booms = []; R.scythes = []; } for (const e of this.enemies) if (e.def.id === 'lmissile') e.dead = true; };
  /** A multi-part boss whose parts are all gone falls with them. */
  P.prPartsDone = function (e) { if (!e.dead) this.killEnemy(e); };

  /* ---------------- the encounter: altar, difficulty, stages, route, reward ---------------- */
  P.prPopulate = function () {
    const a = this.area; a.decor = []; a.enc = [];
    a.pr = { hall: a.id, state: 'idle', diff: 1, stage: 0, route: null, boss: null, lasers: [], missiles: [], fires: [], booms: [], scythes: [], fx: [], gap: 0, hitT: 0, extra: false, xs: 0, rank: 0 };
    for (let y = A.y0 + 2; y <= A.y1 - 1; y += 4) for (const x of [A.x0 + 0.6, A.x1 + 0.4]) a.decor.push({ k: 'prlamp', x, y });
    a.decor.push({ k: 'prtorii', x: A.cx, y: A.y1 + 1.4 });
    for (let x = A.x0 + 2; x <= A.x1 - 1; x += 3) a.decor.push({ k: 'prrope', x, y: A.y0 + 0.4 });
  };
  const altarNear = (g) => { const R = pr(g); return R && (R.state === 'idle' || R.state === 'extraOffer') && Math.hypot(g.p.x - A.altar.x, g.p.y - A.altar.y) < 2.4; };
  P.prPrompt = function () { if (altarNear(this)) this.prompt = pr(this).state === 'extraOffer' ? 'F: Ring the bell again (Extra encounter)' : 'F: Ring the prayer bell'; };
  P.prInteract = function () {
    if (!altarNear(this)) return false; const R = pr(this);
    if (R.state === 'extraOffer') { this.dialogOpen('Prayer Bell', R.hall === 'bloomhall' ? 'A dream within the dream opens: two sisters wait beyond a nameless light. Ring the bell again?' : 'Something vast stirs above the clouds. Ring the bell again to call it down?', [['Ring it', () => { R.extra = true; R.state = 'fight'; R.gap = 3; this.announce('Thunder rolls over the hall…'); }], ['Not now', () => {}]]); return true; }
    this.dialogOpen('Prayer Bell', 'The bell waits to be rung. How hard will you pray? (Easy and Normal drop less loot than Hard and Lunatic.)', DIFF.map((d, i) => [d.name, () => this.prStart(i)]));
    return true;
  };
  P.prStart = function (diff) {
    const R = pr(this); if (!R || R.state !== 'idle') return; R.diff = diff; R.state = 'fight'; R.stage = 0; R.gap = 2;
    this.announce(`The bell rings out. Difficulty: ${DIFF[diff].name}.`); this.burst(A.altar.x, A.altar.y, DIFF[diff].col, 40, 6); this.p.x = A.cx; this.p.y = A.y1 - 2;
  };
  P.prSpawn = function (id) {
    const R = pr(this), e = this.spawnEnemy(id, A.cx, A.top); e.x = A.cx; e.y = A.y0 + 1; e.aggro = true; e.prPh = 0; e.prS = { t: 0 }; e.prInv = 1.6; e.dying = 0; e.aligned = 0; e.prG = this; e.def._form = B[id].phases[0].form ?? 0; R.boss = e; if (B[id].init) B[id].init(this, e);
    const label = R.extra ? 'Extra Stage' : R.hall === 'bloomhall' ? ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Stage 5', 'Final Stage'][R.stage] : R.hall === 'waning' ? ['Stage 1', 'Stage 2', 'Stage 3', 'Stage 4', 'Final Stage'][R.stage] : ['Stage 1', 'Stage 2', 'Stage 3', 'Final Stage'][R.stage];
    this.announce(`${label}: ${e.def.name}, ${B[id].title}`);
  };
  P.prBossDown = function (e) {
    const R = pr(this); if (!R || R.boss !== e) return; R.boss = null; this.prClear(); e.def._form = 0; for (const q of e.parts || []) q.dead = true;
    if (R.hall === 'bloomhall') { if (R.extra) { if (R.xs < 2) { R.xs++; R.gap = 2.5; return; } this.prWin(true); return; }
      if (R.stage === 2) { R.state = 'route'; this.dialogOpen('Two rivals', 'Two rivals answer the dream. Who will you face?', Object.entries(BLOOM_ROUTE).map(([k, r]) => [r.name, () => { R.route = k; R.state = 'fight'; R.stage = 3; R.gap = 2.5; this.announce(`${r.name} answers the dream.`); }])); return; }
      if (R.stage < 5) { R.stage++; R.gap = 3 * DIFF[R.diff].rest; return; } this.prWin(false); return; }
    if (R.hall === 'waning') { if (R.extra) { this.prWin(true); return; } if (R.stage < 4) { R.stage++; R.gap = 3 * DIFF[R.diff].rest; return; } this.prWin(false); return; }
    if (R.stage === 0) { R.state = 'route'; this.dialogOpen('Two paths', 'The gatekeeper falls. Two doors of light open before you.', Object.entries(ROUTES).map(([k, r]) => [r.name, () => { R.route = k; R.state = 'fight'; R.stage = 1; R.gap = 2.5; this.announce(`You walk the ${r.name}.`); }])); return; }
    if (R.stage < 3) { R.stage++; R.gap = 3 * DIFF[R.diff].rest; return; }
    this.prWin();
  };
  P.prWin = function (extra = false) {
    const R = pr(this), d = DIFF[R.diff], { rollKind, rollRarity } = K, waning = R.hall === 'waning' || R.hall === 'bloomhall'; R.state = waning && !extra ? 'extraOffer' : 'done';
    const loot = []; if (Math.random() < [0.15, 0.25, 0.4, 0.6][R.diff] + (extra ? 0.2 : 0)) loot.push(K.rollUnique(R.hall, 6)); for (let k = 0; k < d.loot + (extra ? 2 : 0); k++) { const id = rollKind(pick(['weapon', 'ability', 'armor', 'ring']), R.diff >= 2 ? 6 : 5); const q = rollRarity(6, 0.3 * R.diff); loot.push(q ? `${id}@${q}:${Math.floor(rand(1, 999999))}` : id); }
    if (R.diff >= 2) loot.push(`p:${pick(['atk', 'def', 'spd', 'dex', 'vit', 'wis'])}`); if (R.diff === 3) loot.push(`p:${pick(['hp', 'mp', 'atk', 'dex'])}`);
    for (let i = 0; i < loot.length; i += 8) this.addBag(A.cx + i / 8, A.cy, loot.slice(i, i + 8), true); // bags hold 8 this.char.totalXp = (this.char.totalXp || 0) + 2500 * (R.diff + 1); this.addGold(400 * (R.diff + 1));
    this.addDust([20, 35, 55, 80][R.diff] * (extra ? 1.5 : 1) * (R.hall === 'bloomhall' ? 1.2 : 1)); // the shrine halls pay dust by difficulty
    if (extra) { this.announce(R.hall === 'bloomhall' ? `The dream sisters fade with the dawn! Extra cleared on ${d.name}.` : `The Sky Leviathan falls from the clouds! Extra cleared on ${d.name}.`); return; }
    this.portals.push({ x: A.cx, y: A.cy - 3, kind: 'nexus', t: 9999 }); this.dungeonDone(); this.questEvent?.('boss'); this.questEvent?.('dungeon', R.hall);
    this.announce(R.hall === 'bloomhall' ? `The parasol closes; the garden sleeps. Cleared on ${d.name}. The altar bell hums… ring it again if you dare.` : waning ? `The Eclipse Mirror shatters! Cleared on ${d.name}. The altar bell hums… ring it again if you dare.` : `Your prayers are answered! ${ROUTES[R.route].name} cleared on ${d.name}.`);
  };

  /* ---------------- per frame: stages, white-bullet cancelling, lasers, missiles, fire ---------------- */
  P.prTick = function (dt) {
    const R = pr(this); if (!R) return; const p = this.p;
    if (R.state === 'fight' && !R.boss) { R.gap -= dt; if (R.gap <= 0) this.prSpawn(R.hall === 'bloomhall' ? (R.extra ? BLOOM_EXTRA[R.xs] : R.stage === 3 ? BLOOM_ROUTE[R.route].boss : BLOOM[R.stage]) : R.hall === 'waning' ? (R.extra ? WANING_EXTRA : WANING[R.stage]) : R.stage === 0 ? 'lanternwarden' : ROUTES[R.route].bosses[R.stage - 1]); }
    // bouncing shells reflect off the hall's walls (keeping their speed)
    for (const b of this.eshots) if (b.bounce > 0) { if ((b.x < A.x0 + 0.3 && b.vx < 0) || (b.x > A.x1 + 0.7 && b.vx > 0)) { b.vx = -b.vx; b.bounce--; } if ((b.y < A.y0 + 0.3 && b.vy < 0) || (b.y > A.y1 + 0.7 && b.vy > 0)) { b.vy = -b.vy; b.bounce--; } }
    for (const f of R.fx) f.t -= dt; R.fx = R.fx.filter((f) => f.t > 0);
    R.hitT = Math.max(0, R.hitT - dt); const hit = (d, src) => { if (R.hitT > 0) return; R.hitT = 0.35; this.hitPlayer(dmgOf(this, d), src); };
    if (R.hall === 'bloomhall' && R.state === 'fight') { // the hidden rank: up while you go unhit, down when you're hit
      if (R.lastHp !== undefined && p.hp < R.lastHp - 1) R.rank = Math.max(0, R.rank - 0.25); else if (R.boss) R.rank = Math.min(1, R.rank + dt / 120); R.lastHp = p.hp; }
    for (const c of R.scythes || []) { const o = c.owner; if (!o || o.dead || R.boss !== o) { c.dead = true; continue; } c.t += dt; c.spin += dt * 14; if (c.t < 0) { c.x += (o.x - c.x) * Math.min(1, dt * 8); c.y += (o.y - c.y) * Math.min(1, dt * 8); continue; }
      if (c.st === 'out') { c.spd = Math.min(7.5, c.spd + 9 * dt); const tg = Math.atan2(p.y - c.y, p.x - c.x); const df = Math.atan2(Math.sin(tg - c.a), Math.cos(tg - c.a)); c.a += Math.max(-1.3 * dt, Math.min(1.3 * dt, df)); if (c.t > 1.8) { c.st = 'back'; c.t = 0; } }
      else { const tg = Math.atan2(o.y - c.y, o.x - c.x); const df = Math.atan2(Math.sin(tg - c.a), Math.cos(tg - c.a)); c.a += Math.max(-4 * dt, Math.min(4 * dt, df)); c.spd = 7; if (Math.hypot(o.x - c.x, o.y - c.y) < 0.8 || c.t > 2.6) { c.st = 'out'; c.t = -0.3; c.spd = 2; c.a = Math.atan2(p.y - o.y, p.x - o.x); } }
      c.x += Math.cos(c.a) * c.spd * dt; c.y += Math.sin(c.a) * c.spd * dt; c.x = Math.max(A.x0, Math.min(A.x1 + 1, c.x)); c.y = Math.max(A.y0, Math.min(A.y1 + 1, c.y));
      if (Math.hypot(p.x - c.x, p.y - c.y) < 0.85) hit(75, 'a scythe'); }
    if (R.scythes) R.scythes = R.scythes.filter((c) => !c.dead);
    for (const L of R.lasers) { L.t += dt; if (L.from && !L.from.dead) { L.x = L.from.x + L.dx; L.y = L.from.y + L.dy; } L.a += L.wv * dt * (L.t > L.warn ? 1 : 0.3);
      if (L.t > L.warn && L.t < L.warn + L.dur) { const dx = Math.cos(L.a), dy = Math.sin(L.a), px = p.x - L.x, py = p.y - L.y, u = px * dx + py * dy; if (u > 0 && u < L.len && Math.abs(px * dy - py * dx) < L.w / 2) hit(L.dmg, 'a laser'); } }
    R.lasers = R.lasers.filter((L) => L.t < L.warn + L.dur);
    for (const x of R.booms) { x.t += dt; if (x.t > x.warn && x.t < x.warn + x.act && Math.hypot(p.x - x.x, p.y - x.y) < x.r) hit(x.dmg, 'an explosion'); if (x.t > x.warn && !x.lit) { x.lit = true; this.burst(x.x, x.y, '#ffb070', 14, 4); } }
    R.booms = R.booms.filter((x) => x.t < x.warn + x.act);
    for (const m of R.missiles) { m.life -= dt; m.t = (m.t || 0) + dt; m.spd = Math.min(m.max, m.spd + m.acc * dt * (m.t > 0.5 ? 1 : 0.2)); const tg = Math.atan2(p.y - m.y, p.x - m.x); let df = Math.atan2(Math.sin(tg - m.a), Math.cos(tg - m.a)); const lim = m.turn * dt; df = Math.max(-lim, Math.min(lim, df)); if (m.t > 0.4) m.a += df;
      m.x += Math.cos(m.a) * m.spd * dt; m.y += Math.sin(m.a) * m.spd * dt; if (this.fx.length < 300 && Math.random() < 0.5) this.addFx(m.x, m.y, 0, 0, 0.3, '#ffb070', 3);
      if (Math.hypot(p.x - m.x, p.y - m.y) < 0.45 || m.life <= 0 || this.solid(m.x, m.y)) { m.life = 0; this.burst(m.x, m.y, '#ff8a4a', 16, 4); this.tele({ ring: true, x: m.x, y: m.y, r: m.r, t: 0.25, col: '255,140,70' }); if (Math.hypot(p.x - m.x, p.y - m.y) < m.r) hit(m.dmg, 'a missile'); } }
    R.missiles = R.missiles.filter((m) => m.life > 0);
    for (const f of R.fires) { f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.max - f.life > f.warn && Math.hypot(p.x - f.x, p.y - f.y) < f.r) { f.tick -= dt; if (f.tick <= 0) { f.tick = 0.35; R.hitT = 0; hit(f.dmg, 'flames'); } } }
    R.fires = R.fires.filter((f) => f.life > 0 && f.y < A.y1 + 2);
  };

  /* ---------------- drawing ---------------- */
  const PROPS = {
    prlamp(x, d, T) { x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(0, 0, 14, 5, 0, 0, TAU); x.fill(); x.fillStyle = '#5a5a66'; x.fillRect(-8, -6, 16, 6); x.fillRect(-3, -26, 6, 20); x.fillRect(-10, -36, 20, 10); x.fillStyle = `rgba(255,${190 + Math.round(Math.sin(T * 5 + d.y) * 30)},110,.95)`; x.fillRect(-6, -34, 12, 6); x.fillStyle = '#4a4a56'; x.beginPath(); x.moveTo(-13, -36); x.lineTo(13, -36); x.lineTo(0, -46); x.fill(); },
    prtorii(x) { x.fillStyle = '#b8282a'; x.fillRect(-60, -90, 10, 90); x.fillRect(50, -90, 10, 90); x.fillRect(-74, -100, 148, 12); x.fillRect(-64, -78, 128, 8); x.fillStyle = '#1a1012'; x.fillRect(-78, -106, 156, 7); },
    prrope(x, d, T) { x.strokeStyle = '#d8c890'; x.lineWidth = 3; x.beginPath(); x.moveTo(-24, -6); x.quadraticCurveTo(0, 6, 24, -6); x.stroke(); x.fillStyle = '#f4f4ff'; const s = Math.sin(T * 2 + d.x) * 2; x.fillRect(-2 + s, 2, 4, 12); },
  };
  Object.assign(K.DECOR, Object.fromEntries(Object.entries(PROPS).map(([k, f]) => [k, (ctx, d, T) => f(ctx, d, T)])));
  P.prDraw = function (ctx, at, ox, oy, layer) {
    const R = pr(this), T = this.t, TS = K.TS; if (!R) return;
    if (layer === 'under') {
      for (const x of R.booms) at(x.x, x.y, () => { const on = x.t > x.warn; ctx.globalAlpha = on ? 0.85 : 0.35 + 0.25 * Math.sin(T * 18); ctx.strokeStyle = on ? '#fff0c0' : '#ff7a4a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, x.r * TS, 0, TAU); ctx.stroke(); if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#ff8a3a'), -x.r * TS * 1.3, -x.r * TS * 1.3, x.r * TS * 2.6, x.r * TS * 2.6); ctx.globalCompositeOperation = 'source-over'; } ctx.globalAlpha = 1; ctx.lineWidth = 1; });
      if (R.state === 'idle' || R.state === 'extraOffer') at(A.altar.x, A.altar.y, () => { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 6, 34, 10, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a3a2a'; ctx.fillRect(-30, -10, 60, 16); ctx.fillStyle = '#7a5a3a'; ctx.fillRect(-26, -14, 52, 6); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(-20, -56, 4, 42); ctx.fillRect(16, -56, 4, 42); ctx.fillRect(-24, -60, 48, 6);
        ctx.fillStyle = '#c8902a'; ctx.beginPath(); ctx.moveTo(-10, -22); ctx.lineTo(10, -22); ctx.lineTo(7, -48); ctx.lineTo(-7, -48); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 + Math.sin(T * 3) * 0.2; ctx.drawImage(glowSprite('#ffd84a'), -40, -70, 80, 80); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; });
      for (const f of R.fires) at(f.x, f.y, () => { const warm = f.max - f.life < f.warn, k = Math.min(1, f.life * 2); ctx.globalAlpha = (warm ? 0.35 : 0.85) * k; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#ff6a2a'), -f.r * TS * 1.4, -f.r * TS * 1.4, f.r * TS * 2.8, f.r * TS * 2.8);
        if (!warm) for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU + T * 2, r = f.r * TS * 0.55; ctx.fillStyle = j % 2 ? '#ffd84a' : '#ff5a2a'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.4 - Math.abs(Math.sin(T * 9 + j)) * 10, 6, 12, 0, 0, TAU); ctx.fill(); }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; });
      return;
    }
    if (layer === 'over') {
      const bo0 = R.boss; if (bo0 && bo0.chargeT > 0) at(bo0.x, bo0.y, () => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + Math.sin(T * 30) * 0.3; const s = 60 + bo0.chargeT * 60; ctx.drawImage(glowSprite('#cfe0ff'), -s / 2, -s / 2 - 20, s, s); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; });
      for (const f of R.fx) at(f.x, f.y, () => { ctx.rotate(f.a); ctx.globalAlpha = f.t / 0.35; ctx.strokeStyle = '#e8f0ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 54, -1.1, 1.1); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1; });
      const bo = R.boss; if (bo && bo.chimes) for (const c of bo.chimes) at(c.x, c.y, () => { const s = Math.sin(T * 3 + c.x) * 0.15; ctx.rotate(s); if (c.hot) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#ffe08a'), -22, -10, 44, 44); ctx.globalCompositeOperation = 'source-over'; } ctx.drawImage(chimeArt(c.hot), -10, -4); });
      for (const L of R.lasers) { const on = L.t > L.warn, x0 = L.x * TS + ox, y0 = L.y * TS + oy, x1 = x0 + Math.cos(L.a) * L.len * TS, y1 = y0 + Math.sin(L.a) * L.len * TS;
        ctx.lineCap = 'round'; if (!on) { ctx.globalAlpha = 0.35 + 0.3 * Math.sin(T * 20); ctx.strokeStyle = L.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
        else { const k = Math.min(1, (L.t - L.warn) * 8, (L.warn + L.dur - L.t) * 6); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = L.col; ctx.lineWidth = L.w * TS * 1.3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.globalAlpha = 0.95 * k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = L.w * TS * 0.45; ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
        ctx.globalAlpha = 1; ctx.lineCap = 'butt'; ctx.lineWidth = 1; }
      for (const c of R.scythes || []) at(c.x, c.y, () => { ctx.rotate(c.spin); ctx.scale(1.3, 1.3); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3; ctx.drawImage(glowSprite('#e8e0ff'), -30, -30, 60, 60); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#5a3a2a'; ctx.fillRect(-3, -20, 6, 40); ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(-30, -26, -38, -6); ctx.quadraticCurveTo(-22, -16, 0, -12); ctx.fill(); ctx.fillStyle = '#e8ecf8'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.quadraticCurveTo(-27, -23, -34, -7); ctx.quadraticCurveTo(-20, -15, 0, -13); ctx.fill(); });
      for (const m of R.missiles) at(m.x, m.y, () => { ctx.rotate(m.a); ctx.fillStyle = '#3a3a44'; ctx.fillRect(-12, -4, 18, 8); ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(14, 0); ctx.lineTo(6, 4); ctx.fill(); ctx.fillStyle = '#ffd84a'; ctx.fillRect(-16, -2, 4, 4); });
    }
  };
}
