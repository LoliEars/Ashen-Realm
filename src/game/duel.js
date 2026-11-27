// The Hall of Twin Dreams: a competitive danmaku duel. You fight in your own field (in the world); an AI rival fights in
// a mirrored field shown in a window on the right of the screen. Both fields fill with enemy waves; destroying an enemy
// sets off an explosion that can chain through its neighbours, and every white bullet an explosion swallows is sent to
// the other field. Hold Space to charge a four-level gauge: Level 1 is your Charge Shot, Level 2 and 3 send Spell
// Attacks to your rival, Level 4 summons your Boss into their field (or sends a boss in your field back to them).
// Nine original dream avatars, each with its own charge shot, charge-max power, extra attack, spells, boss and bomb.
// Counts, speeds and timings here are design values (approximations), not data from any other game.
import { DUNGEONS } from './data.js';
import { stageFloor } from './stages.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const FW = 11, FH = 13; // field size in tiles
export const DUEL = { W: 30, H: 30, fx: 9, fy: 4, lobby: { x0: 6, y0: 19, x1: 23, y1: 26 }, altar: { x: 15, y: 22 } };
export const DDIFF = [
  { name: 'Easy', col: '#7bdc7b', spd: 0.8, wave: 2.6, boss: 1, look: 0.2, bomb: 0.25, charge: 0.6, loot: 2 },
  { name: 'Normal', col: '#7ab8ff', spd: 1, wave: 2.2, boss: 1, look: 0.3, bomb: 0.45, charge: 0.8, loot: 3 },
  { name: 'Hard', col: '#ffb04a', spd: 1.15, wave: 1.9, boss: 3, look: 0.4, bomb: 0.65, charge: 1, loot: 4 },
  { name: 'Lunatic', col: '#ff5aa8', spd: 1.3, wave: 1.6, boss: 9, look: 0.5, bomb: 0.85, charge: 1.2, loot: 5 },
];
const MOB_COL = ['', '#ff5a5a', '#5adc6a', '#5aa8ff', '#b07aff']; // hits needed: red 1, green 2, blue 3, purple 4

export function makeDuelHall(id) {
  const D = DUNGEONS[id], { W, H, fx, fy, lobby } = DUEL, tiles = new Uint8Array(W * H).fill(1);
  for (let y = fy; y < fy + FH; y++) for (let x = fx; x < fx + FW; x++) tiles[y * W + x] = 0;
  for (let y = lobby.y0; y <= lobby.y1; y++) for (let x = lobby.x0; x <= lobby.x1; x++) tiles[y * W + x] = 0;
  const room = { x: lobby.x0, y: lobby.y0, w: lobby.x1 - lobby.x0 + 1, h: lobby.y1 - lobby.y0 + 1, cx: (lobby.x0 + lobby.x1 + 1) / 2, cy: (lobby.y0 + lobby.y1 + 1) / 2, kind: 'spawn', doors: [] };
  return { type: 'dungeon', id, name: D.name, W, H, tiles, duel: true, rooms: [room], branches: [], spawn: { x: room.cx, y: lobby.y1 - 1 }, theme: { floor: D.floor, wall: D.wall } };
}

/* ====================================================================== the nine dream avatars */
// Each kit: col (theme colour), rate (charge speed, levels per second), charge(G, F, o), max (charge-max power),
// extra(G, F) into the opponent's field, l2/l3(G, F, lv) into the opponent's field, boss { name, move, fire }, bomb name.
const K = {};
const bul = (F, x, y, a, spd, o = {}) => { F.bul.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: o.r ?? 0.14, white: o.white ?? true, col: o.col ?? '#f4f6ff', shape: o.shape || 'orb', dmg: o.dmg ?? 1, acc: o.acc || 0, home: o.home || 0, bounce: o.bounce || 0, life: o.life ?? 12, t: 0, len: o.len || 0 }); };
const fan = (F, x, y, a, n, sp, spd, o) => { for (let i = 0; i < n; i++) bul(F, x, y, a + (n > 1 ? (i / (n - 1) - 0.5) * sp : 0), spd, o); };
const ring = (F, x, y, n, spd, off, o) => { for (let i = 0; i < n; i++) bul(F, x, y, off + (i / n) * TAU, spd, o); };
const toOcc = (F, x, y) => Math.atan2(F.occ.y - y, F.occ.x - x);
const DOWN = Math.PI / 2, UP = -Math.PI / 2;
const sp3 = (o, lv) => ({ white: false, dmg: 1.2, ...o }); // a Level 3 projectile: coloured, cannot be swallowed by explosions
const cs = (F, o) => F.cs.push({ t: 0, life: 4, hit: new Set(), pierce: 1, power: 2, r: 0.4, vx: 0, vy: -12, ...o }); // a charge shot

K.charm = { name: 'Paper-Charm Weaver', col: '#ff6a5a', col2: '#f4ecd8', rate: 1.8, bomb: 'Bell Toll',
  charge(G, F, o) { cs(F, { x: o.x, y: o.y - 0.6, r: 0.7, power: 2, pierce: 3, shape: 'charm', vy: -11 }); }, max: { spd: 1.35, pow: 2 },
  extra(G, F) { bul(F, rand(2, FW - 2), 0.5, DOWN, 2.6, { r: 1.05, white: false, col: '#d8a040', shape: 'bell', dmg: 1.5, life: 9 }); }, // the great bell drops
  l2(G, F, lv) { spellCharm(F, lv, {}); }, l3(G, F, lv) { spellCharm(F, lv, sp3({ col: '#ff6a5a', shape: 'charm', r: 0.18 })); },
  boss: { name: 'Iron Bell Guardian', move(B, F, dt) { B.x = FW / 2 + Math.sin(B.t * 0.7) * 3.5; B.y = 3 + Math.sin(B.t * 1.3) * 0.6; },
    fire(B, F, dt, L) { if (every(B, 'r', 2.2 / L.rate)) ring(F, B.x, B.y, 10 + L.n, 2.6 * L.spd, rand(0, 1), { white: false, col: '#d8a040', r: 0.2 }); if (every(B, 'a', 1.3 / L.rate)) fan(F, B.x, B.y, toOcc(F, B.x, B.y), 3 + Math.floor(L.n / 3), 0.5, 4 * L.spd, {}); } } };
function spellCharm(F, lv, o) { const n = 10 + Math.min(14, lv); ring(F, FW / 2, 2.5, n, 2.8, rand(0, 1), o); setTimeout0(F, 0.6, () => { for (const x of [FW * 0.28, FW * 0.72]) fan(F, x, 1.5, toOcc(F, x, 1.5), 5, 0.7, 3.6, o); }); }

K.lantern = { name: 'Lantern Shade', col: '#b07aff', col2: '#2a1a3a', rate: 1.2, bomb: 'Field of Dusk',
  charge(G, F, o) { for (let k = -2; k <= 2; k++) cs(F, { x: o.x + k * 0.9, y: o.y - 0.5, vx: k * 0.9, r: 0.45, power: 2, pierce: 5, shape: 'web' }); }, max: { spd: 1.35, pow: 2, rapid: true },
  extra(G, F) { const x = rand(1, FW - 1); bul(F, x, 0.5, DOWN + rand(-0.8, 0.8), 9, { white: false, col: '#d8b8ff', shape: 'phantom', r: 0.3, bounce: 3, dmg: 1.2, life: 6 }); },
  l2(G, F, lv) { spellLantern(F, lv, {}); }, l3(G, F, lv) { spellLantern(F, lv, sp3({ col: '#b07aff', shape: 'phantom', r: 0.2 })); },
  boss: { name: 'Lantern Wraith', move(B, F, dt) { B.x = FW / 2 + Math.cos(B.t * 0.9) * 3.5; B.y = 3.5 + Math.sin(B.t * 1.8) * 1.2; },
    fire(B, F, dt, L) { B.sp = (B.sp || 0) + 2.2 * dt; if (every(B, 's', 0.16 / L.rate)) for (let k = 0; k < 3; k++) bul(F, B.x, B.y, B.sp + (k * TAU) / 3, 3 * L.spd, { white: k !== 0, col: '#d8b8ff', r: 0.16 }); if (every(B, 'b', 2.4 / L.rate)) ring(F, B.x, B.y, 12 + L.n, 2.2 * L.spd, rand(0, 1), {}); } } };
function spellLantern(F, lv, o) { const left = Math.random() < 0.5, x = left ? 1 : FW - 1, n = 12 + Math.min(16, lv * 1.5); for (let k = 0; k < n; k++) bul(F, x, 1, rand(0.1, Math.PI - 0.1), rand(2.2, 4.2), o); }

K.star = { name: 'Star Alchemist', col: '#ffd84a', col2: '#3a2a1a', rate: 1.3, bomb: 'Nebula Burst',
  charge(G, F, o) { F.lasers.push({ x: o.x, w: 0.55, t: 0.45, power: 3, hit: new Set() }); }, max: { spd: 1.2, pow: 2, laser: 5 },
  extra(G, F) { const x = Math.max(0.6, Math.min(FW - 0.6, F.occ.x + rand(-0.4, 0.4))); for (let k = 0; k < 9; k++) bul(F, x, FH - 0.2 + k * 0.32, UP, 13, { white: false, col: '#ffe880', shape: 'needle', r: 0.12, dmg: 1, life: 2 }); }, // the rising laser
  l2(G, F, lv) { spellPincer(F, lv, {}, 0.35); }, l3(G, F, lv) { spellPincer(F, lv, sp3({ col: '#ffd84a', shape: 'star', r: 0.18 }), 0.35); },
  boss: { name: 'Imp Familiar', move(B, F, dt) { B.mt = (B.mt ?? 0) - dt; if (B.mt <= 0) { B.tx = rand(2, FW - 2); B.ty = rand(2, 5); B.mt = 1.6; } B.x += (B.tx - B.x) * Math.min(1, dt * 3); B.y += (B.ty - B.y) * Math.min(1, dt * 3); },
    fire(B, F, dt, L) { if (every(B, 's', 0.9 / L.rate)) ring(F, B.x, B.y, 8 + L.n, 3.4 * L.spd, rand(0, 1), { white: false, col: '#ffe880', shape: 'star', r: 0.18 }); if (every(B, 'a', 0.5 / L.rate)) bul(F, B.x, B.y, toOcc(F, B.x, B.y), 5 * L.spd, {}); } } };
function spellPincer(F, lv, o, curve) { const n = 4 + Math.min(8, Math.floor(lv / 2)); for (let k = 0; k < n; k++) { const y = 1 + k * 1.1; bul(F, 0.2, y, curve * (k % 2 ? 1 : 0.6), 3.2, o); bul(F, FW - 0.2, y, Math.PI - curve * (k % 2 ? 1 : 0.6), 3.2, o); } }

K.needle = { name: 'Needle Seamstress', col: '#5aa8ff', col2: '#e8f0ff', rate: 0.8, bomb: 'Starlit Splash',
  charge(G, F, o) { const t = F.mobs.reduce((b, m) => (!b || Math.hypot(m.x - o.x, m.y - o.y) < Math.hypot(b.x - o.x, b.y - o.y) ? m : b), null), a = t ? Math.atan2(t.y - o.y, t.x - o.x) : UP; cs(F, { x: o.x, y: o.y, vx: Math.cos(a) * 16, vy: Math.sin(a) * 16, r: 0.3, power: 5, pierce: 6, shape: 'needle', ang: a }); },
  max: { spd: 1.15, pow: 2, needle: true },
  extra(G, F) { const x = rand(1, FW - 1); bul(F, x, 0.4, toOcc(F, x, 0.4), 13, { white: false, col: '#a8e0ff', shape: 'pendant', r: 0.2, dmg: 1.2, life: 3 }); },
  l2(G, F, lv) { spellDiagonal(F, lv, {}); }, l3(G, F, lv) { spellDiagonal(F, lv, sp3({ col: '#5aa8ff', shape: 'needle', r: 0.14 })); },
  boss: { name: 'Marionette', move(B, F, dt) { B.x = FW / 2 + Math.sin(B.t * 0.5) * 4; B.y = 3; },
    fire(B, F, dt, L) { if (every(B, 'l', 1.4 / L.rate)) { const g = Math.floor(rand(1, 8)); for (let k = 0; k < 10; k++) if (Math.abs(k - g) > 1) bul(F, 0.5 + k * 1.1, 0.4, DOWN, 2.8 * L.spd, { white: false, col: '#a8e0ff', shape: 'needle', r: 0.14 }); } if (every(B, 'a', 0.7 / L.rate)) fan(F, B.x, B.y, toOcc(F, B.x, B.y), 2 + Math.floor(L.n / 4), 0.3, 4.5 * L.spd, {}); } } };
function spellDiagonal(F, lv, o) { const lines = 3 + Math.min(5, Math.floor(lv / 3)), gap = Math.floor(rand(0, lines)); for (let k = 0; k < lines; k++) { if (k === gap) continue; for (let j = 0; j < 5; j++) { bul(F, 0.3 + k * 0.9, 0.3 - j * 0.5, Math.PI / 4, 3, o); bul(F, FW - 0.3 - k * 0.9, 0.3 - j * 0.5, (3 * Math.PI) / 4, 3, o); } } }

K.bastion = { name: 'Bastion Knight', col: '#c8d0e0', col2: '#3a4a6a', rate: 1.1, bomb: 'Unbroken Wall',
  charge(G, F, o) { const close = F.mobs.some((m) => Math.hypot(m.x - o.x, m.y - o.y) < 3.2); cs(F, { x: o.x, y: o.y - 0.6, r: 1, power: close ? 6 : 3, pierce: 6, shape: 'shield', vy: -7 }); }, max: { spd: 1, pow: 3 },
  extra(G, F) { const cx = F.occ.x, cy = Math.max(2, F.occ.y - 3); ring(F, cx, cy, 10, 3.2, rand(0, 1), { white: false, col: '#e8f0ff', r: 0.2, dmg: 1.1 }); },
  l2(G, F, lv) { spellAll(F, lv, {}); }, l3(G, F, lv) { spellAll(F, lv, sp3({ col: '#c8d0e0', r: 0.2 })); },
  boss: { name: 'Siege Golem', move(B, F, dt) { B.x = FW / 2 + Math.sin(B.t * 0.35) * 2.5; B.y = 2.6; },
    fire(B, F, dt, L) { for (let s = 0; s < 3; s++) if (every(B, 's' + s, (0.32 + s * 0.05) / L.rate)) { const ox = B.x + (s - 1) * 1.4; bul(F, ox, B.y + 0.6, DOWN + Math.sin(B.t * (1 + s * 0.4)) * 0.7, 3.6 * L.spd, { white: s !== 1, col: '#e8f0ff', r: 0.16 }); } } } };
function spellAll(F, lv, o) { const pts = 3 + Math.min(3, Math.floor(lv / 4)), n = 8 + Math.min(10, lv); for (let k = 0; k < pts; k++) ring(F, (FW * (k + 0.5)) / pts, 1.5 + (k % 2), n, 2.6, rand(0, 1), o); }

K.bard = { name: 'Wind Bard', col: '#7bdc6a', col2: '#2a4a2a', rate: 1.2, bomb: 'Mystery Ring',
  charge(G, F, o) { F.blasts.push({ x: o.x, y: o.y - 1.6, r: 2, t: 0.25, power: 6 }); cs(F, { x: o.x, y: o.y - 1, power: 2, pierce: 2, shape: 'noise' }); }, max: { spd: 1, pow: 2 },
  extra(G, F) { for (let k = 0; k < 6; k++) bul(F, 1 + k * ((FW - 2) / 5), 0.4, DOWN, 1, { white: false, col: '#a8f08a', shape: 'bird', acc: 3.2, r: 0.2, dmg: 1 }); }, // soul birds speed up as they fall
  l2(G, F, lv) { spellColumns(F, lv, {}); }, l3(G, F, lv) { spellColumns(F, lv, sp3({ col: '#7bdc6a', r: 0.18 })); },
  boss: { name: 'Whirling Phantoms', move(B, F, dt) { B.x = FW / 2 + Math.sin(B.t * 1.1) * 3; B.y = 3 + Math.cos(B.t * 0.9); },
    fire(B, F, dt, L) { for (let s = 0; s < 2; s++) if (every(B, 'w' + s, 0.2 / L.rate)) { const a = B.t * (s ? -2.4 : 2.4); bul(F, B.x, B.y, a, 2.8 * L.spd, { white: s === 0, col: '#a8f08a', r: 0.16 }); bul(F, B.x, B.y, a + Math.PI, 2.8 * L.spd, { white: s === 0, col: '#a8f08a', r: 0.16 }); } } } };
function spellColumns(F, lv, o) { const cols = 4 + Math.min(6, Math.floor(lv / 2)), per = 3 + Math.floor(lv / 5); for (let c = 0; c < cols; c++) for (let j = 0; j < per; j++) bul(F, (FW * (c + 0.5)) / cols, 0.3 - j * 0.7, DOWN, 3, o); }

K.tinker = { name: 'Gear Tinker', col: '#d8a050', col2: '#4a3a2a', rate: 1, bomb: 'Clockwork Science',
  charge(G, F, o) { cs(F, { x: o.x, y: o.y - 0.8, r: 0.9, power: 5, pierce: 8, shape: 'gear', vy: -4 }); }, max: { spd: 1, pow: 1, gears: true },
  extra(G, F) { for (let k = 0; k < 6; k++) { const x = 1 + k * 1.8; bul(F, x, 0.5, DOWN + rand(-0.3, 0.3), 3, { white: false, col: '#d8a050', shape: 'gear', r: 0.25, home: Math.random() < 0.5 ? 1.2 : 0, dmg: 1 }); } }, // half of them home in
  l2(G, F, lv) { spellPincer(F, lv, { shape: 'gear', col: '#f4e8d0' }, rand(0.15, 0.55)); }, l3(G, F, lv) { spellPincer(F, lv, sp3({ col: '#d8a050', shape: 'gear', r: 0.2 }), rand(0.15, 0.55)); },
  boss: { name: 'Clockwork Colossus', move(B, F, dt) { B.x = FW / 2; B.y = 3 + Math.sin(B.t * 0.6) * 0.8; },
    fire(B, F, dt, L) { if (every(B, 'g', 1.1 / L.rate)) { B.o = (B.o || 0) + 0.3; ring(F, B.x, B.y, 6 + Math.floor(L.n / 2), 2.6 * L.spd, B.o, { white: false, col: '#d8a050', shape: 'gear', r: 0.22 }); } if (every(B, 'h', 2 / L.rate)) bul(F, B.x, B.y, toOcc(F, B.x, B.y), 3 * L.spd, { white: false, col: '#ffb070', shape: 'gear', r: 0.25, home: 1.2 }); } } };

K.hourglass = { name: 'Hourglass Sage', col: '#5adcc8', col2: '#1a3a3a', rate: 1.4, bomb: 'Stopped Clock',
  charge(G, F, o) { cs(F, { x: o.x, y: o.y - 0.5, r: 0.3, power: 3, pierce: 4, shape: 'cutter', vy: -18 }); }, max: { spd: 1.35, pow: 2 },
  extra(G, F) { const gap = rand(1.5, FW - 1.5); for (let x = 0.3; x < FW; x += 0.45) if (Math.abs(x - gap) > 1.1) bul(F, x, 0.3, DOWN, 2.4, { white: false, col: '#a8fff0', shape: 'shard', r: 0.15, dmg: 1 }); }, // a wall of cut space
  l2(G, F, lv) { spellAimed(F, lv, {}); }, l3(G, F, lv) { spellAimed(F, lv, sp3({ col: '#5adcc8', shape: 'shard', r: 0.15 })); },
  boss: { name: 'Keeper of Hours', move(B, F, dt) { B.x = FW / 2; B.y = 3.5; },
    fire(B, F, dt, L) { B.h = (B.h || 0) + 1.3 * dt; if (every(B, 'h', 0.1 / L.rate)) for (const m of [1, 12]) bul(F, B.x, B.y, B.h * (m === 1 ? 1 : -0.3) + (m === 12 ? Math.PI : 0), 3 * L.spd, { white: m === 12, col: '#a8fff0', r: 0.15 }); if (every(B, 'r', 2.6 / L.rate)) ring(F, B.x, B.y, 12 + L.n, 2.4 * L.spd, rand(0, 1), {}); } } };
function spellAimed(F, lv, o) { const n = 8 + Math.min(12, lv); for (let k = 0; k < n; k++) setTimeout0(F, k * 0.08, () => { const x = rand(1, FW - 1); bul(F, x, 0.4, toOcc(F, x, 0.4) + rand(-0.12, 0.12), 4.2, o); }); }

K.scholar = { name: 'Starfall Scholar', col: '#ff5a8a', col2: '#3a1a2a', rate: 1.1, bomb: 'Scholar\'s Starfall',
  charge(G, F, o) { cs(F, { x: o.x, y: o.y - 0.5, r: 0.3, power: 1, pierce: 1, shape: 'dream', vy: -9, boom: 2.3 }); }, max: { spd: 1.35, pow: 2 },
  extra(G, F) { const cx = rand(3, FW - 3); for (let k = -4; k <= 4; k++) { bul(F, cx + k * 0.6, 0.5, DOWN, 2.6, { white: false, col: '#ff3a5a', r: 0.2 }); if (k) bul(F, cx, 0.5 - Math.abs(k) * 0.6, DOWN, 2.6, { white: false, col: '#ff3a5a', r: 0.2 }); } }, // the crimson cross
  l2(G, F, lv) { spellSix(F, lv, {}); }, l3(G, F, lv) { spellSix(F, lv, sp3({ col: '#ff5a8a', r: 0.18 })); },
  boss: { name: 'Legend Engine', move(B, F, dt) { B.x = FW / 2 + Math.sin(B.t * 0.6) * 3; B.y = 3; },
    fire(B, F, dt, L) { if (every(B, 'd', 0.6 / L.rate)) ring(F, B.x, B.y, 14 + L.n * 2, 3 * L.spd, rand(0, 1), { white: Math.random() < 0.5, col: '#ffb0c8', r: 0.15 }); if (every(B, 'c', 1.6 / L.rate)) fan(F, B.x, B.y, toOcc(F, B.x, B.y), 3, 0.5, 3.8 * L.spd, { white: false, col: '#ffd0e0', shape: 'crescent', r: 0.3, dmg: 1.3 }); } } };
function spellSix(F, lv, o) { for (let k = 0; k < 6; k++) setTimeout0(F, k * 0.25, () => ring(F, rand(1.5, FW - 1.5), rand(1, 4), 6 + Math.min(10, lv), 2.5, rand(0, 1), o)); }

export const KITS = K;
export const KIT_IDS = Object.keys(K);
const every = (S, k, per) => { S._dt ??= 0; S[k] = (S[k] ?? per) - S._dt; if (S[k] <= 0) { S[k] += per; return true; } return false; };
function setTimeout0(F, t, fn) { F.later.push({ t, fn }); }

/* ====================================================================== install */
export function installDuel(Game, KX) {
  const P = Game.prototype, { TS, rollKind, rollRarity } = KX;
  const D = DUEL, wx = (x) => D.fx + x, wy = (y) => D.fy + y;
  const R = (g) => g.area.dl;
  const newField = (side, kit) => ({ side, kit, mobs: [], bul: [], cs: [], booms: [], fire: [], lasers: [], blasts: [], later: [], boss: null, occ: { x: FW / 2, y: FH - 1.5, hearts: 5, inv: 0, gauge: 0, charge: 0, charging: false, chargeHold: 0, spLv: 1, bombs: 3, buff: 0, shotT: 0, think: 0, tx: FW / 2, ty: FH - 1.5, want: 0 }, chain: 0, chainT: 0, sp: 0, spT: 0, sp51: false, sp300: false, removed: 0, waveT: 1.5, waveN: 0, gear: 0 });
  const other = (D2, F) => (F.side ? D2.fA : D2.fB);
  const heartDmg = (D2, mul) => 0.5 * mul * Math.min(2.5, 1 + D2.t / 150);

  /* ---------------- setup, lobby, story ---------------- */
  P.dlPopulate = function () {
    const a = this.area; a.decor = []; a.enc = [];
    a.dl = { state: 'idle', diff: 1, kit: null, rivals: [], round: 0, won: 0, gap: 0, fA: null, fB: null, bossLv: 1, t: 0 };
    for (const [x, y] of [[D.fx - 0.6, D.fy + 2], [D.fx - 0.6, D.fy + FH - 3], [D.fx + FW + 0.6, D.fy + 2], [D.fx + FW + 0.6, D.fy + FH - 3]]) a.decor.push({ k: 'prlamp', x, y });
  };
  const altarNear = (g) => { const d = R(g); return d && (d.state === 'idle') && Math.hypot(g.p.x - D.altar.x, g.p.y - D.altar.y) < 2.4; };
  P.dlPrompt = function () { if (altarNear(this)) this.prompt = 'F: Touch the twin mirror'; };
  P.dlInteract = function () {
    if (!altarNear(this)) return false;
    this.dialogOpen('Twin Mirror', 'Your reflection waits for you. How fiercely will it fight?', DDIFF.map((d, i) => [d.name, () => this.dialogOpen('Twin Mirror', 'Choose the dream you will wear.', KIT_IDS.map((k) => [K[k].name, () => this.dlStart(i, k)]))]));
    return true;
  };
  P.dlStart = function (diff, kit) {
    const d = R(this); d.diff = diff; d.kit = kit; d.state = 'between'; d.round = 0; d.won = 0; d.gap = 2.5; d.bossLv = DDIFF[diff].boss;
    const final = kit === 'scholar' ? 'hourglass' : 'scholar'; d.rivals = [...shuffle(KIT_IDS.filter((k) => k !== kit && k !== final)).slice(0, 4), final]; // story: four rivals, then the last dream
    this.announce(`You wear the ${K[kit].name}. Five rivals wait in the mirror.`);
  };
  P.dlBeginRound = function () {
    const d = R(this); d.fA = newField(0, d.kit); d.fB = newField(1, d.rivals[d.round]); d.t = 0; d.state = 'round'; d.count = 2.5;
    this.p.x = wx(FW / 2); this.p.y = wy(FH - 1.5); if (d.look == null) d.look = !!this.lookUp; this.lookUp = true; // look ahead so the whole field fits on screen (X still toggles it)
    this.announce(`Round ${d.round + 1}: the ${K[d.rivals[d.round]].name}`);
  };
  P.dlEndRound = function (won) {
    const d = R(this); d.state = 'between'; d.gap = 3; if (d.look != null) { this.lookUp = d.look; d.look = null; } this.p.x = D.altar.x; this.p.y = D.altar.y + 2; this.p.st.speedy = 0;
    if (!won) { d.state = 'lost'; this.announce('Your dream fades… You lose the duel.'); this.addGold(150 * (d.round + 1)); this.portals.push({ x: D.altar.x + 3, y: D.altar.y, kind: 'nexus', t: 9999 }); return; }
    d.won++; d.round++; this.addGold(250 * (d.diff + 1)); this.char.totalXp = (this.char.totalXp || 0) + 800 * (d.diff + 1);
    if (d.round >= d.rivals.length) this.dlWin(); else this.announce(`Round won! Next: the ${K[d.rivals[d.round]].name}`);
  };
  P.dlWin = function () {
    const d = R(this), dd = DDIFF[d.diff]; d.state = 'done';
    const loot = []; for (let k = 0; k < dd.loot; k++) { const id = rollKind(pick(['weapon', 'ability', 'armor', 'ring']), d.diff >= 2 ? 6 : 5), q = rollRarity(6, 0.3 * d.diff); loot.push(q ? `${id}@${q}:${Math.floor(rand(1, 999999))}` : id); }
    if (d.diff >= 2) loot.push(`p:${pick(['atk', 'def', 'spd', 'dex', 'vit', 'wis'])}`); if (d.diff === 3) loot.push(`p:${pick(['hp', 'mp', 'atk', 'dex'])}`);
    if (KX.hasUniques?.('duel') && Math.random() < [0.15, 0.25, 0.4, 0.6][d.diff]) loot.push(KX.rollUnique('duel', 6));
    for (let i = 0; i < loot.length; i += 8) this.addBag(D.altar.x - 1 + i / 8, D.altar.y + 1.5, loot.slice(i, i + 8), true);
    this.addDust([15, 30, 50, 75][d.diff]);
    this.portals.push({ x: D.altar.x + 3, y: D.altar.y, kind: 'nexus', t: 9999 }); this.dungeonDone(); this.questEvent?.('boss'); this.questEvent?.('dungeon', 'duel');
    this.announce(`You won the duel on ${dd.name}! Every reflection bows.`);
  };

  /* ---------------- input: Space charges, release fires; Q bombs ---------------- */
  const prevAb = P.ability, prevUp = P.abilityUp;
  P.ability = function (...a) { if (this.area?.duel) { const d = R(this); if (d?.state === 'round' && d.count <= 0) { const o = d.fA.occ; if (!d.fA.cs.length) o.charging = true; } return; } return prevAb.apply(this, a); };
  P.abilityUp = function (...a) { if (this.area?.duel) { this.abDown = false; const d = R(this); if (d?.state === 'round') this.dlRelease(d.fA); return; } return prevUp?.apply(this, a); };
  const prevUse = P.useItem; P.useItem = function (slot, from = 'inv', ...r) { if (this.area?.duel && slot === 0 && from === 'inv' && R(this)?.state === 'round') { this.duelBomb(); return; } return prevUse.call(this, slot, from, ...r); };
  P.duelBomb = function () { const d = R(this); if (d?.state === 'round' && d.count <= 0) this.dlBomb(d.fA); };
  P.dlRelease = function (F) {
    const d = R(this), o = F.occ; if (!o.charging) return; o.charging = false; const lv = Math.floor(o.charge); o.charge = 0; o.chargeHold = 0; if (lv < 1) return;
    const kit = K[F.kit], opp = other(d, F);
    if (lv === 1) { kit.charge(this, F, o); return; }
    const need = lv - 1; if (o.gauge < need) return; o.gauge -= need;
    if (lv < 4) { (lv === 2 ? kit.l2 : kit.l3)(this, opp, o.spLv); o.spLv = Math.min(16, o.spLv + 1); this.dlFlash(F, `Level ${lv} Spell`); return; }
    if (F.boss) { const B = F.boss; F.boss = null; B.lv = d.bossLv; this.dlSummon(opp, B.kit, d.bossLv, 'Boss Reversal!'); return; } // send our own unwanted boss back
    if (opp.boss) { kit.l3(this, opp, Math.min(16, o.spLv + 3)); this.dlFlash(F, 'Boss present: a stronger Level 3!'); return; }
    this.dlSummon(opp, F.kit, d.bossLv); d.bossLv = Math.min(16, d.bossLv + 1);
  };
  P.dlSummon = function (F, kit, lv, msg) { const KB = K[kit].boss; F.boss = { kit, lv, x: FW / 2, y: -1, t: 0, hp: 30 + lv * 6, max: 30 + lv * 6, dur: 10 + lv * 1.5, name: KB.name }; this.dlFlash(F, msg || `${KB.name} appears!`); };
  P.dlFlash = function (F, txt) { F.msg = { txt, t: 1.6 }; };
  P.dlBomb = function (F) {
    const o = F.occ; if (o.bombs <= 0 || o.inv > 1) return; o.bombs--; o.inv = 2.5; F.bul.length = 0; F.fire.length = 0; F.bombFx = 1;
    for (const m of F.mobs) { m.dead = true; o.gauge = Math.min(4, o.gauge + 0.03); } F.mobs = []; if (F.boss) F.boss.hp -= F.boss.max * 0.25; this.dlFlash(F, K[F.kit].bomb);
  };

  /* ---------------- per frame ---------------- */
  P.dlTick = function (dt) {
    const d = R(this); if (!d) return;
    if (d.state === 'between') { d.gap -= dt; if (d.gap <= 0) this.dlBeginRound(); return; }
    if (d.state !== 'round') return;
    if (d.count > 0) { d.count -= dt; this.dlSyncPlayer(dt); return; }
    d.t += dt;
    this.dlSyncPlayer(dt); this.dlRival(d.fB, dt);
    for (const F of [d.fA, d.fB]) this.dlField(F, dt);
    this.dlPlayerShots(d.fA);
    if (d.fA.occ.hearts <= 0 || d.fB.occ.hearts <= 0) this.dlEndRound(d.fB.occ.hearts <= 0 && d.fA.occ.hearts > 0);
  };
  /** Keep the player inside the field and mirror their position into field coordinates. */
  P.dlSyncPlayer = function (dt) {
    const d = R(this), o = d.fA.occ, p = this.p; p.x = Math.max(wx(0.3), Math.min(wx(FW - 0.3), p.x)); p.y = Math.max(wy(0.3), Math.min(wy(FH - 0.3), p.y)); o.x = p.x - D.fx; o.y = p.y - D.fy;
    if (o.buff > 0 && K[d.fA.kit].max.spd > 1) p.st.speedy = Math.max(p.st.speedy, 0.2);
  };
  /** Your weapon's shots hit the enemies, fireballs and boss in your field (one hit each; more while Charge Max is up). */
  P.dlPlayerShots = function (F) {
    const o = F.occ, pow = o.buff > 0 ? K[F.kit].max.pow : 1;
    for (const s of this.shots) { if (s.life <= 0) continue; const x = s.x - D.fx, y = s.y - D.fy;
      const hit = (t, r) => { if ((s.dh ||= new Set()).has(t)) return false; if ((x - t.x) ** 2 + (y - t.y) ** 2 > (r + 0.2) ** 2) return false; s.dh.add(t); if ((s.pierce || 1) <= 1) s.life = 0; else s.pierce--; return true; };
      for (const m of F.mobs) if (!m.dead && hit(m, m.r)) this.dlHitMob(F, m, pow, true);
      for (const f of F.fire) if (!f.dead && hit(f, f.r)) this.dlHitFire(F, f, pow, true);
      if (F.boss && hit(F.boss, 0.9)) F.boss.hp -= pow; }
  };
  P.dlHitMob = function (F, m, pow, direct) { m.hits -= pow; m.flash = 0.1; if (m.hits <= 0 && !m.dead) this.dlKill(F, m, 0); };
  P.dlKill = function (F, m, chain) {
    m.dead = true; const o = F.occ; F.chain = Math.max(F.chain, chain + 1); F.chainT = 1.2; F.sp += Math.round(200 * 1.5 ** Math.min(chain, 14)); F.spT = 3;
    o.gauge = Math.min(4, o.gauge + 0.04 + 0.02 * chain); this.dlBoom(F, m.x, m.y, m.r + 1.2, chain);
  };
  /** An explosion: catches enemies (chains), swallows white bullets (sending them across) and can set off fireballs. */
  P.dlBoom = function (F, x, y, r, chain) {
    const d = R(this), opp = other(d, F); F.booms.push({ x, y, r, t: 0.35 });
    let n = 0; for (const b of F.bul) if (b.white && b.life > 0 && (b.x - x) ** 2 + (b.y - y) ** 2 < r * r) { b.life = 0; n++; bul(opp, rand(0.5, FW - 0.5), rand(0.2, 1.2), DOWN + rand(-0.25, 0.25), 2.6 * DDIFF[d.diff].spd, {}); }
    if (n) { F.removed += n; F.sp += 80 * n; F.spT = 3; F.occ.gauge = Math.min(4, F.occ.gauge + 0.005 * n); while (F.removed >= 16) { F.removed -= 16; F.fire.push({ x: rand(1, FW - 1), y: 0.4, y0: 0.4, vy: 1.6, hits: 6, r: 0.55 }); } }
    F.later.push({ t: 0.06, fn: () => { for (const m of F.mobs) if (!m.dead && (m.x - x) ** 2 + (m.y - y) ** 2 < r * r) this.dlKill(F, m, chain + 1); for (const f of F.fire) if (!f.dead && (f.x - x) ** 2 + (f.y - y) ** 2 < r * r) this.dlHitFire(F, f, 99, false); } });
  };
  /** Fireballs: shot directly near the top of the field they trigger your Extra Attack; destroyed they cross to the other field. */
  P.dlHitFire = function (F, f, pow, direct) {
    f.hits -= pow; f.flash = 0.1; if (f.hits > 0 || f.dead) return; f.dead = true; const d = R(this), opp = other(d, F);
    if (direct && f.y - f.y0 < 3) { K[F.kit].extra(this, opp); this.dlFlash(F, 'Extra Attack!'); }
    opp.fire.push({ x: rand(1, FW - 1), y: 0.4, y0: 0.4, vy: 1.6 * DDIFF[d.diff].spd, hits: 6, r: 0.55 }); this.dlBoom(F, f.x, f.y, 1.8, 0);
  };
  P.dlField = function (F, dt) {
    const d = R(this), o = F.occ, dd = DDIFF[d.diff], spd = dd.spd * Math.min(1.8, 1 + d.t / 120), opp = other(d, F);
    for (const L of F.later) L.t -= dt; const due = F.later.filter((L) => L.t <= 0); F.later = F.later.filter((L) => L.t > 0); for (const L of due) L.fn();
    // waves
    F.waveT -= dt; if (F.waveT <= 0) { F.waveT = dd.wave * rand(0.85, 1.15); this.dlWave(F, d); }
    for (const m of F.mobs) { m.t += dt; m.flash = Math.max(0, (m.flash || 0) - dt); m.x += m.vx * dt + (m.sine ? Math.cos(m.t * 2 + m.ph) * m.sine * dt : 0); m.y += m.vy * dt; m.fireT -= dt; if (m.fireT <= 0 && m.y < FH - 4) { m.fireT = rand(2.2, 4) / spd; bul(F, m.x, m.y, toOcc(F, m.x, m.y), 2.6 * spd, {}); } if (m.y > FH + 1) m.dead = true; }
    F.mobs = F.mobs.filter((m) => !m.dead);
    for (const f of F.fire) { f.y += f.vy * dt; f.flash = Math.max(0, (f.flash || 0) - dt); if (f.y > FH + 1) f.dead = true; if (!f.dead && o.inv <= 0 && Math.hypot(f.x - o.x, f.y - o.y) < f.r + 0.15) this.dlHurt(F, 1); }
    F.fire = F.fire.filter((f) => !f.dead);
    // bullets
    for (const b of F.bul) { b.t += dt; b.life -= dt; if (b.acc) { const s = Math.hypot(b.vx, b.vy) || 1, k = (s + b.acc * dt) / s; b.vx *= k; b.vy *= k; }
      if (b.home && b.t < 3) { const a0 = Math.atan2(b.vy, b.vx), tg = toOcc(F, b.x, b.y), s = Math.hypot(b.vx, b.vy); let df = Math.atan2(Math.sin(tg - a0), Math.cos(tg - a0)); df = Math.max(-b.home * dt, Math.min(b.home * dt, df)); b.vx = Math.cos(a0 + df) * s; b.vy = Math.sin(a0 + df) * s; }
      b.x += b.vx * dt; b.y += b.vy * dt; if (b.bounce > 0) { if ((b.x < 0 && b.vx < 0) || (b.x > FW && b.vx > 0)) { b.vx = -b.vx; b.bounce--; } if ((b.y < 0 && b.vy < 0) || (b.y > FH && b.vy > 0)) { b.vy = -b.vy; b.bounce--; } }
      if (b.x < -1.5 || b.x > FW + 1.5 || b.y < -6 || b.y > FH + 1.5) b.life = 0;
      if (b.life > 0 && o.inv <= 0 && (b.x - o.x) ** 2 + (b.y - o.y) ** 2 < (b.r + (F.side ? 0.18 : 0.12)) ** 2) { b.life = 0; this.dlHurt(F, b.dmg); } }
    F.bul = F.bul.filter((b) => b.life > 0);
    // charge shots, lasers and blasts
    for (const c of F.cs) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.y < -1 || c.x < -1 || c.x > FW + 1 || c.t > c.life) c.done = true;
      const hitT = (t, r) => !c.hit.has(t) && (t.x - c.x) ** 2 + (t.y - c.y) ** 2 < (r + c.r) ** 2;
      for (const m of F.mobs) if (!m.dead && hitT(m, m.r)) { c.hit.add(m); this.dlHitMob(F, m, c.power * (o.buff > 0 ? 1.5 : 1)); if (c.boom) { this.dlBoom(F, c.x, c.y, c.boom, 0); c.done = true; } if (--c.pierce <= 0) c.done = true; }
      for (const f of F.fire) if (!f.dead && hitT(f, f.r)) { c.hit.add(f); this.dlHitFire(F, f, c.power * 3, true); if (--c.pierce <= 0) c.done = true; }
      if (F.boss && hitT(F.boss, 0.9)) { c.hit.add(F.boss); F.boss.hp -= c.power * 2; if (--c.pierce <= 0) c.done = true; } }
    F.cs = F.cs.filter((c) => !c.done);
    for (const L of F.lasers) { L.t -= dt; for (const m of F.mobs) if (!m.dead && Math.abs(m.x - L.x) < L.w + m.r && m.y < o.y && !L.hit.has(m)) { L.hit.add(m); this.dlHitMob(F, m, L.power); } for (const f of F.fire) if (!f.dead && Math.abs(f.x - L.x) < L.w + f.r && !L.hit.has(f)) { L.hit.add(f); this.dlHitFire(F, f, L.power * 2, true); } if (F.boss && Math.abs(F.boss.x - L.x) < L.w + 0.9 && !L.hit.has(F.boss)) { L.hit.add(F.boss); F.boss.hp -= L.power * 2; } }
    F.lasers = F.lasers.filter((L) => L.t > 0);
    for (const B of F.blasts) { if (!B.done) { B.done = true; for (const m of F.mobs) if (!m.dead && Math.hypot(m.x - B.x, m.y - B.y) < B.r) this.dlHitMob(F, m, B.power); } B.t -= dt; } F.blasts = F.blasts.filter((B) => B.t > 0);
    for (const x of F.booms) x.t -= dt; F.booms = F.booms.filter((x) => x.t > 0);
    // boss
    const B = F.boss; if (B) { B.t += dt; B.dur -= dt; const KB = K[B.kit].boss, L = { rate: 1 + B.lv * 0.08, spd: 1 + B.lv * 0.04, n: B.lv }; if (B.t < 1) B.y += dt * 3; else { KB.move(B, F, dt); B._dt = dt; KB.fire(B, F, dt, L); }
      if (B.hp <= 0) { this.dlBoom(F, B.x, B.y, 3, 0); F.sp += 5000; F.boss = null; this.dlFlash(F, `${B.name} defeated!`); } else if (B.dur <= 0) { F.boss = null; this.dlFlash(F, `${B.name} fades away`); } }
    // spell points, chains, charge, buffs
    F.chainT -= dt; if (F.chainT <= 0) F.chain = 0; F.spT -= dt; if (F.spT <= 0) { F.sp = 0; F.sp51 = F.sp300 = false; }
    if (F.sp >= 51200 && !F.sp51) { F.sp51 = true; if (!opp.boss) { this.dlSummon(opp, F.kit, d.bossLv); d.bossLv = Math.min(16, d.bossLv + 1); } this.dlFlash(F, '51,200 Spell Points: Boss Attack!'); }
    if (F.sp >= 300000 && !F.sp300) { F.sp300 = true; F.boss = null; K[F.kit].l3(this, opp, 16); this.dlFlash(F, 'BOSS PANIC!'); }
    if (o.charging) { const cap = Math.min(4, 1 + Math.floor(o.gauge)); o.charge = Math.min(cap, o.charge + dt * K[F.kit].rate); if (o.charge >= 4) { o.chargeHold += dt; if (o.chargeHold > 1.2) { o.charging = false; o.charge = 0; o.chargeHold = 0; o.buff = 6; this.dlFlash(F, 'Charge Max!'); } } }
    o.inv = Math.max(0, o.inv - dt); o.buff = Math.max(0, o.buff - dt); if (F.msg) { F.msg.t -= dt; if (F.msg.t <= 0) F.msg = null; } F.bombFx = Math.max(0, (F.bombFx || 0) - dt);
    if (o.buff > 0 && K[F.kit].max.gears) { F.gear += dt * 3; for (let k = 0; k < 3; k++) { const gx = o.x + Math.cos(F.gear + (k * TAU) / 3) * 1.4, gy = o.y + Math.sin(F.gear + (k * TAU) / 3) * 1.4; for (const m of F.mobs) if (!m.dead && Math.hypot(m.x - gx, m.y - gy) < m.r + 0.4 && (m.gearT || 0) < d.t) { m.gearT = d.t + 0.3; this.dlHitMob(F, m, 1); } } }
    if (o.buff > 0 && K[F.kit].max.laser && every(F, 'mlz', 0.6)) F.lasers.push({ x: o.x, w: 0.6, t: 0.3, power: 4, hit: new Set() });
    if (o.buff > 0 && K[F.kit].max.needle && every(F, 'mnd', 1.2)) K.needle.charge(this, F, o);
    F._dt = dt;
  };
  P.dlHurt = function (F, mul) { const d = R(this), o = F.occ; o.hearts = Math.max(0, o.hearts - heartDmg(d, mul)); o.inv = 1.8; for (const b of F.bul) if (Math.hypot(b.x - o.x, b.y - o.y) < 2.5) b.life = 0; if (!F.side) { this.p.hurt = 0.4; this.shake = 0.3; } };
  P.dlWave = function (F, d) {
    const t = d.t, kind = pick(['line', 'v', 'snake', 'pair', 'cluster']), hitsFor = () => { const r = Math.random() + Math.min(0.6, t / 200); return r < 0.5 ? 1 : r < 0.85 ? 2 : r < 1.15 ? 3 : 4; }, add = (x, y, vx, vy, o = {}) => { const h = o.hits || hitsFor(); F.mobs.push({ x, y, vx, vy, hits: h, max: h, r: 0.3 + h * 0.07, t: 0, ph: rand(0, TAU), sine: o.sine || 0, fireT: rand(1.5, 3.5) }); };
    if (kind === 'line') { const n = 4 + Math.floor(rand(0, 3)), h = hitsFor(); for (let k = 0; k < n; k++) add(1 + (k * (FW - 2)) / (n - 1), -0.5, 0, 1.4, { hits: h }); }
    else if (kind === 'v') { for (let k = 0; k < 5; k++) add(FW / 2 + (k - 2) * 1.3, -0.5 - Math.abs(k - 2) * 0.8, 0, 1.6); }
    else if (kind === 'snake') { const x = rand(2, FW - 2); for (let k = 0; k < 6; k++) add(x, -0.5 - k * 0.8, 0, 1.5, { sine: 3 }); }
    else if (kind === 'pair') { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) add(FW / 2 + s * (1 + k * 1.2), -0.5 - k * 0.6, s * 0.4, 1.3); }
    else { const cx = rand(2.5, FW - 2.5); for (let k = 0; k < 7; k++) add(cx + rand(-1.6, 1.6), -0.5 - rand(0, 1.6), 0, 1.2); } // a tight cluster: perfect for a chain
  };

  /* ---------------- the rival ---------------- */
  P.dlRival = function (F, dt) {
    const d = R(this), o = F.occ, dd = DDIFF[d.diff], look = dd.look;
    // dodge: score candidate spots by the nearest bullet over the next `look` seconds, prefer standing under enemies
    o.think -= dt; if (o.think <= 0) { o.think = 0.08; let best = null, bs = -1e9;
      for (let k = 0; k < 13; k++) { const a = (k / 12) * TAU, step = k === 12 ? 0 : 0.9, cx = Math.max(0.4, Math.min(FW - 0.4, o.x + Math.cos(a) * step)), cy = Math.max(FH * 0.45, Math.min(FH - 0.5, o.y + Math.sin(a) * step));
        let danger = 0; for (const b of F.bul) { const fx = b.x + b.vx * look, fy = b.y + b.vy * look, dd2 = Math.min((b.x - cx) ** 2 + (b.y - cy) ** 2, (fx - cx) ** 2 + (fy - cy) ** 2); if (dd2 < 2.2) danger += (2.2 - dd2) * 3; }
        for (const f of F.fire) if (Math.abs(f.x - cx) < 1.2 && f.y < cy) danger += 2;
        const tgt = F.mobs.length ? F.mobs.reduce((s, m) => s + Math.exp(-Math.abs(m.x - cx)), 0) : 0, sc = -danger + tgt * 0.4 - Math.abs(cy - (FH - 2)) * 0.2 + rand(0, 0.15);
        if (sc > bs) { bs = sc; best = [cx, cy]; } }
      o.tx = best[0]; o.ty = best[1];
      const close = F.bul.some((b) => (b.x - o.x) ** 2 + (b.y - o.y) ** 2 < 0.5); if (close && o.inv <= 0 && o.bombs > 0 && Math.random() < dd.bomb * 0.4) this.dlBomb(F); }
    const sp = 5.5 * (o.buff > 0 ? K[F.kit].max.spd : 1), dx = o.tx - o.x, dy = o.ty - o.y, dist = Math.hypot(dx, dy); if (dist > 0.01) { const m = Math.min(dist, sp * dt); o.x += (dx / dist) * m; o.y += (dy / dist) * m; }
    // ordinary fire: straight up, hitting enemies above
    o.shotT -= dt; if (o.shotT <= 0) { o.shotT = K[F.kit].max.rapid && o.buff > 0 ? 0.08 : 0.14; const pow = o.buff > 0 ? K[F.kit].max.pow : 1;
      const tgt = F.mobs.filter((m) => Math.abs(m.x - o.x) < m.r + 0.3 && m.y < o.y).sort((a, b) => b.y - a.y)[0]; if (tgt) this.dlHitMob(F, tgt, pow * 0.5);
      const fb = F.fire.find((f) => Math.abs(f.x - o.x) < f.r + 0.3 && f.y < o.y); if (fb) this.dlHitFire(F, fb, pow * 0.5, true); if (F.boss && Math.abs(F.boss.x - o.x) < 1) F.boss.hp -= pow * 0.4; }
    // charging: aim for a level, release when reached
    if (!o.charging && !F.cs.length) { o.want = o.gauge >= 3 && Math.random() < 0.6 * dd.charge ? 4 : o.gauge >= 2 && Math.random() < 0.5 ? 3 : o.gauge >= 1 && Math.random() < 0.6 ? 2 : 1; if (Math.random() < dt * 0.6 * dd.charge) o.charging = true; }
    if (o.charging && o.charge >= Math.min(o.want, 1 + Math.floor(o.gauge))) this.dlRelease(F);
  };

  /* ---------------- drawing: your field in the world, the rival's in a window, and the HUD ---------------- */
  const SHAPE = {
    orb(ctx, b, s) { ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.arc(0, 0, s + 2, 0, TAU); ctx.fill(); ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.3, s * 0.3, 0, TAU); ctx.fill(); },
    star(ctx, b, s) { ctx.fillStyle = b.col; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = i % 2 ? s * 0.45 : s * 1.2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); },
  };
  const drawBullet = (ctx, b, scale) => { const s = Math.max(2, b.r * scale * 0.85); const sh = SHAPE[b.shape] || SHAPE.orb; ctx.save(); ctx.rotate(Math.atan2(b.vy, b.vx)); if (b.shape === 'needle' || b.shape === 'shard' || b.shape === 'phantom' || b.shape === 'bird' || b.shape === 'crescent' || b.shape === 'charm') { ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.7, s * 0.75, 0, 0, TAU); ctx.fill(); ctx.fillStyle = b.col; ctx.beginPath(); ctx.ellipse(0, 0, s * 1.45, s * 0.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * 0.3, 0, s * 0.6, s * 0.2, 0, 0, TAU); ctx.fill(); } else if (b.shape === 'gear' || b.shape === 'star' || b.shape === 'bell') { ctx.rotate(b.t * 6); (b.shape === 'bell' ? SHAPE.orb : SHAPE.star)(ctx, b, s); } else sh(ctx, b, s); ctx.restore(); };
  const drawField = (g, ctx, F, toS, scale, isPip) => {
    const T = g.t, d = R(g); ctx.save();
    for (const x of F.booms) { const [sx, sy] = toS(x.x, x.y); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = x.t / 0.35; ctx.fillStyle = '#ffb070'; ctx.beginPath(); ctx.arc(sx, sy, x.r * scale * (1.2 - x.t), 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    for (const m of F.mobs) { const [sx, sy] = toS(m.x, m.y), r = m.r * scale; ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.arc(sx, sy, r + 2, 0, TAU); ctx.fill(); ctx.fillStyle = m.flash > 0 ? '#ffffff' : MOB_COL[Math.max(1, Math.ceil(m.hits))]; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(sx - r * 0.3, sy - r * 0.3, r * 0.35, 0, TAU); ctx.fill(); if (!isPip) { ctx.fillStyle = '#1a0a14'; ctx.fillRect(sx - r * 0.38, sy, 3, 4); ctx.fillRect(sx + r * 0.38 - 3, sy, 3, 4); ctx.fillStyle = 'rgba(255,255,255,.55)'; for (const s2 of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx + s2 * r * 1.1, sy - r * 0.2, r * 0.55, r * 0.25, s2 * (0.5 + Math.sin(T * 14 + m.ph) * 0.3), 0, TAU); ctx.fill(); } } }
    for (const f of F.fire) { const [sx, sy] = toS(f.x, f.y), r = f.r * scale; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = f.flash > 0 ? '#ffffff' : '#ff7a2a'; ctx.beginPath(); ctx.arc(sx, sy, r * (1 + Math.sin(T * 12) * 0.08), 0, TAU); ctx.fill(); ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(sx, sy, r * 0.5, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    if (F.boss) { const B = F.boss, [sx, sy] = toS(B.x, B.y), kc = K[B.kit].col, r = 0.9 * scale; ctx.fillStyle = '#0a0614'; ctx.beginPath(); ctx.arc(sx, sy, r + 3, 0, TAU); ctx.fill(); ctx.fillStyle = kc; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill(); ctx.fillStyle = K[B.kit].col2; ctx.beginPath(); ctx.arc(sx, sy, r * 0.55, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, r * 1.25, T * 3, T * 3 + 4); ctx.stroke();
      ctx.fillStyle = '#300'; ctx.fillRect(sx - r, sy - r - 10, r * 2, 4); ctx.fillStyle = '#ff5a5a'; ctx.fillRect(sx - r, sy - r - 10, r * 2 * Math.max(0, B.hp / B.max), 4); if (!isPip) { ctx.font = '600 12px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(`${B.name} Lv${B.lv}`, sx, sy - r - 14); } }
    for (const L of F.lasers) { const [sx] = toS(L.x, 0), [, y0] = toS(0, 0), [, y1] = toS(0, F.occ.y); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,140,.7)'; ctx.fillRect(sx - L.w * scale, y0, L.w * scale * 2, y1 - y0); ctx.globalCompositeOperation = 'source-over'; }
    for (const c of F.cs) { const [sx, sy] = toS(c.x, c.y), r = c.r * scale; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = K[F.kit].col; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    for (const b of F.bul) { const [sx, sy] = toS(b.x, b.y); ctx.save(); ctx.translate(sx, sy); drawBullet(ctx, b, scale); ctx.restore(); }
    if (isPip) { const o = F.occ, [sx, sy] = toS(o.x, o.y); ctx.globalAlpha = o.inv > 0 && Math.floor(T * 12) % 2 ? 0.4 : 1; ctx.fillStyle = K[F.kit].col; ctx.beginPath(); ctx.moveTo(sx, sy - 8); ctx.lineTo(sx + 6, sy + 6); ctx.lineTo(sx - 6, sy + 6); ctx.fill(); ctx.fillStyle = '#ff2a3a'; ctx.beginPath(); ctx.arc(sx, sy, 2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (F.bombFx > 0) { const [sx, sy] = toS(F.occ.x, F.occ.y); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = F.bombFx; ctx.strokeStyle = K[F.kit].col; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(sx, sy, (1 - F.bombFx) * 12 * scale, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (F.occ.buff > 0 && K[F.kit].max.gears) { for (let k = 0; k < 3; k++) { const [sx, sy] = toS(F.occ.x + Math.cos(F.gear + (k * TAU) / 3) * 1.4, F.occ.y + Math.sin(F.gear + (k * TAU) / 3) * 1.4); ctx.fillStyle = '#d8a050'; ctx.beginPath(); ctx.arc(sx, sy, 0.35 * scale, 0, TAU); ctx.fill(); } }
    ctx.restore();
  };
  P.dlDraw = function (ctx, at, ox, oy, layer) {
    const d = R(this); if (!d || layer !== 'over') return; const T = this.t;
    if (d.state === 'idle') at(D.altar.x, D.altar.y, () => { ctx.fillStyle = '#3a3a4a'; ctx.fillRect(-30, -8, 60, 12); for (const s of [-1, 1]) { ctx.fillStyle = s < 0 ? '#5aa8ff' : '#ff5a8a'; ctx.beginPath(); ctx.ellipse(s * 13, -34, 12, 22, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(s * 13 - 3, -40, 4, 8, 0, 0, TAU); ctx.fill(); } });
    if (!d.fA) return; const TS0 = TS; ctx.save(); ctx.beginPath(); ctx.rect(wx(0) * TS + ox, wy(0) * TS + oy - TS, FW * TS, (FH + 1) * TS); ctx.clip(); drawField(this, ctx, d.fA, (x, y) => [wx(x) * TS0 + ox, wy(y) * TS0 + oy], TS0, false); ctx.restore();
    if (d.state === 'round') { const o = d.fA.occ, px = this.p.x * TS + ox, py = this.p.y * TS + oy, k = K[d.fA.kit];
      ctx.strokeStyle = k.col; ctx.globalAlpha = 0.35; ctx.lineWidth = 2; ctx.strokeRect(wx(0) * TS + ox, wy(0) * TS + oy, FW * TS, FH * TS); ctx.globalAlpha = 1;
      if (o.charge > 0) { ctx.lineWidth = 4; for (let i = 0; i < Math.ceil(o.charge); i++) { ctx.strokeStyle = ['#ffe08a', '#7ab8ff', '#ff7aa8', '#ffffff'][i]; ctx.beginPath(); ctx.arc(px, py, 22 + i * 5, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, o.charge - i)); ctx.stroke(); } }
      for (let i = 0; i < 4; i++) { const f = Math.max(0, Math.min(1, o.gauge - i)); ctx.fillStyle = '#1a1a2a'; ctx.fillRect(px - 26 + i * 13.5, py + 22, 11, 4); ctx.fillStyle = '#5a7aff'; ctx.fillRect(px - 26 + i * 13.5, py + 22, 11 * f, 4); }
      for (let i = 0; i < 5; i++) { const f = Math.max(0, Math.min(1, o.hearts - i)); ctx.fillStyle = '#3a1a1a'; ctx.fillRect(px - 26 + i * 11, py + 28, 9, 4); ctx.fillStyle = '#ff4a5a'; ctx.fillRect(px - 26 + i * 11, py + 28, 9 * f, 4); }
      ctx.lineWidth = 1; if (d.fA.msg) { ctx.font = '700 16px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = `rgba(255,232,140,${Math.min(1, d.fA.msg.t)})`; ctx.fillText(d.fA.msg.txt, wx(FW / 2) * TS + ox, wy(FH * 0.4) * TS + oy); } }
    void T;
  };
  /** Screen-space HUD: your gauge and hearts at the top, the rival's field in a window on the right. */
  P.dlHud = function (ctx, W, H) {
    const d = R(this); if (!d || !d.fA || (d.state !== 'round' && d.state !== 'between')) return; const A0 = d.fA, B0 = d.fB, T = this.t;
    const hud = (F, x, y, w) => { const o = F.occ, k = K[F.kit]; ctx.fillStyle = 'rgba(10,6,20,.8)'; ctx.fillRect(x, y, w, 62); ctx.strokeStyle = k.col; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 61);
      ctx.font = '600 12px "Pixelify Sans", monospace'; ctx.textAlign = 'left'; ctx.fillStyle = k.col; ctx.fillText(`${k.name}`, x + 6, y + 14);
      for (let i = 0; i < 5; i++) { const f = Math.max(0, Math.min(1, o.hearts - i)); ctx.fillStyle = '#3a1a1a'; ctx.fillRect(x + 6 + i * 14, y + 20, 11, 10); ctx.fillStyle = '#ff4a5a'; ctx.fillRect(x + 6 + i * 14, y + 20, 11 * f, 10); }
      ctx.fillStyle = '#cfe0ff'; ctx.fillText(`Bombs ${o.bombs}  Spell ${o.spLv}  Boss ${d.bossLv}`, x + 80, y + 29);
      for (let i = 0; i < 4; i++) { const f = Math.max(0, Math.min(1, o.gauge - i)), c = Math.max(0, Math.min(1, o.charge - i)); ctx.fillStyle = '#1a1a2a'; ctx.fillRect(x + 6 + i * 40, y + 36, 36, 8); ctx.fillStyle = '#5a7aff'; ctx.fillRect(x + 6 + i * 40, y + 36, 36 * f, 8); ctx.fillStyle = '#ffe08a'; ctx.fillRect(x + 6 + i * 40, y + 40, 36 * c, 4); }
      ctx.fillStyle = '#fff'; ctx.fillText(`${F.chain > 1 ? `Chain x${F.chain}  ` : ''}SP ${F.sp.toLocaleString()}`, x + 6, y + 57); if (o.buff > 0) { ctx.fillStyle = '#ffe08a'; ctx.fillText('CHARGE MAX', x + w - 86, y + 57); }
      };
    const pw = 176, ph = Math.round((pw * FH) / FW), px = 12, py = 222, sc = pw / FW;
    hud(B0, px, py + ph + 6, 250); hud(A0, px, py + ph + 74, 250);
    ctx.save(); ctx.fillStyle = 'rgba(8,6,16,.92)'; ctx.fillRect(px, py, pw, ph); ctx.beginPath(); ctx.rect(px, py, pw, ph); ctx.clip(); { const fl = stageFloor(d.kit, FW, FH); if (fl) { ctx.imageSmoothingEnabled = true; ctx.drawImage(fl, px, py, pw, ph); ctx.imageSmoothingEnabled = false; } }
    drawField(this, ctx, B0, (x, y) => [px + x * sc, py + y * sc], sc, true); ctx.restore(); ctx.strokeStyle = K[B0.kit].col; ctx.lineWidth = 2; ctx.strokeRect(px, py, pw, ph); ctx.lineWidth = 1; if (B0.msg) { ctx.textAlign = 'center'; ctx.fillStyle = `rgba(255,232,140,${Math.min(1, B0.msg.t)})`; ctx.font = '700 13px "Pixelify Sans", monospace'; ctx.fillText(B0.msg.txt, px + pw / 2, py + ph / 2); }
    ctx.font = '600 11px "Pixelify Sans", monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#cfc8e8'; ctx.fillText(`Rival ${d.round + 1}/5`, px + 2, py - 4);
    if (d.state === 'round' && d.count > 0) { ctx.font = '700 40px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(Math.ceil(d.count), (W - 230) / 2, H * 0.3); }
    void T;
  };
}
