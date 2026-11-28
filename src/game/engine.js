import { SKINS, KEY_DUNGEONS, keyPrice, STATS, STAT_MAX, CLASSES, ENEMIES, ZONES, DUNGEONS, BOSS_PORTAL, PET_SPECIES, PET_ABILITIES, PET_AB_RENAME, item, canEquip, startingKit, TIER_COLORS, lootValue, UNIQUE_IDS, GUILD_RANKS, GUILD_MEMBERS, NPC_LINES, NEG_STATUS, UNIQUE_BY_SRC, REGIONS, MOD_TIERS, MODS, NO_MOD, rollMods, buildMod, modText, RARITY } from './data.js';
import { enemySprite, enemyFlies, playerSprite, petSprite, groundSprite, floorSprite, wallSprite, waterSprite, obstacleSprite, regionGround, regionObstacle, roadSprite, plankSprite, hedgeSprite, TILESETS, plazaSprite, plazaMini, beaconSprite, statusShotSprite, statusIcon, spriteURL, bagSprite, glowSprite, itemIconCanvas, portalSprite, rng } from './sprites.js';
import { writeSave } from './save.js';
import { sfx } from './audio.js';
import { UFX } from './uniques.js';
import { MOVES, moveEnd } from './bosses.js';
import { installMoonlight, makeVillage } from './moonlight.js';
import { installPrayer, makePrayerHall } from './prayer.js';
import { installDuel, makeDuelHall, DUEL, FW as DFW, FH as DFH } from './duel.js';
import { drawStage, stepStage } from './stages.js';
import { chestIcon } from './sprites.js';
import { installSetPieces, SETPIECES, spTile, SP_MINI } from './setpieces.js';
import { installEnchants, rollEnchants, writeEnchants, rerollCost } from './enchants.js';
import { makePuttyCave, installPutty, puttyBehaviours, puttyArt } from './putty.js';
import { makeTrench, installTrench, trenchBehaviours, trenchArt } from './trench.js';
import { installDomain } from './domain.js';
import { installGospel } from './gospel.js';
import { DG_DECOR, dgFloor, dgWall, dressDungeon } from './dressing.js';
import { makeSite, installSite, installScpFx, scpBehaviours, scpArt, SCP_POOL } from './scp.js';
import { HALL } from './prayer.js';
import { installClasses } from './classes.js';
import { installTreasure } from './treasure.js';
import { LIVE_WT, LIVE_AB } from './data.js';

export const TS = 48;
const CH = 8; // terrain chunk size in tiles
const rand = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const xpNeed = (l) => 50 + l * l * 25;
/**
 * Loot bags by what they hold, lowest to highest priority: brown (health/mana potions, and anything you drop yourself),
 * pink (tiered equipment), pet (eggs), blue (stat potions), white (unique items). A bag takes the colour of the highest
 * thing in it, and nearby bags fold into the higher-priority one.
 */
export const BAG_KINDS = ['brown', 'pink', 'pet', 'blue', 'white'];
export const BAG_COLOR = { brown: '#9a6a3a', pink: '#ff7ad0', pet: '#5fe0a8', blue: '#3f8cff', white: '#ffffff' };
const BAG_COLORS = BAG_KINDS.map((k) => BAG_COLOR[k]);
export function itemBagRank(id) { if (!id) return 0; const it = item(id); if (!it) return 0; if (it.unique) return 4; if (it.kind === 'potion') return 3; if (it.kind === 'egg') return 2; if (['weapon', 'ability', 'armor', 'ring'].includes(it.kind)) return 1; return 0; }
const bagRank = (b) => (b.player ? 0 : Math.max(0, ...b.items.map(itemBagRank)));
const ZONE_GROUND = ['sand', 'grass', 'forest', 'rock', 'ash'];
const NEG = NEG_STATUS;
const SAFE_R = 6; // radius of the paved safe plaza around every realm beacon
// how a scripted boss positions itself for each kind of attack
const POS = { gapring: 'center', pulse: 'center', spiral: 'center', sweep: 'center', wall: 'center', adds: 'center', rain: 'kite', aimstream: 'kite', circles: 'chase', homing: 'retreat', charge: 'dash' };
const NOMOD = NO_MOD;
const isBoss = (def) => !!(def.boss || def.keeper);
/** Kills needed in a region (by difficulty ring) before its boss rises. */
export const bossKills = (zone) => 20 + 6 * zone;
// Object pooling helpers: finished objects go back to a free list and are reused instead of re-allocated.
const wrapAng = (a) => (((a + Math.PI) % 6.2832) + 6.2832) % 6.2832 - Math.PI;
const rel = (pool, o) => { if (pool.length < 3000) pool.push(o); };
const sweep = (arr, alive, pool) => { let w = 0; for (let i = 0; i < arr.length; i++) { const o = arr[i]; if (alive(o)) arr[w++] = o; else rel(pool, o); } arr.length = w; };
const drain = (arr, pool) => { for (let i = 0; i < arr.length; i++) rel(pool, arr[i]); arr.length = 0; };
const ENEMY_EXTRA = ['venom', 'cuts', 'cutT', 'enc', 'turret', 'elite', 'home', 'gk', 'wardOf', 'add', 'addOwner', 'ai', 'sc', 'dash', 'dashHit', 'dots', 'dacc', 'hex', 'hexT', 'curse', 'mourn', 'ember', 'oath', 'oathT', 'frost', 'rime', 'rimeT', 'phase', 'region', 'guard', 'cap', 'camp', 'fey', 'kids', 'exposed', 'empowered', 'burn', 'bt', 'slow', 'life', 'ca', 'sp', 'ecd', 'seenMap', 'pool', 'rid', 'parent'];
const ZONE_MINI = ['#d8c27a', '#4f9a46', '#3b7a3f', '#7d7d86', '#5a3f7a'];

/* ---------- noise + map generation ---------- */
const hash2 = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

// tile codes: 0 floor, 1 wall, 2 water, 3 obstacle (1..3 are solid)
function makeRealm() {
  const W = 220, H = 220, s = (Math.random() * 1e9) | 0, tiles = new Uint8Array(W * H), zone = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - W / 2) / (W / 2), dy = (y - H / 2) / (H / 2), d = Math.hypot(dx, dy) + (vnoise(x / 14, y / 14, s) - 0.5) * 0.16, i = y * W + x;
    zone[i] = d > 0.84 ? 0 : d > 0.64 ? 1 : d > 0.42 ? 2 : d > 0.2 ? 3 : 4;
    tiles[i] = d > 0.96 ? 2 : (zone[i] >= 1 && d > 0.07 && vnoise(x / 3.5, y / 3.5, s + 9) > 0.77) ? 3 : 0;
  }
  let sx = 4; const row = (H / 2) * W; while (sx < W / 2 && !(tiles[row + sx] === 0 && tiles[row + sx + 1] === 0)) sx++;
  return { type: 'realm', name: 'The Ashen Realm', W, H, tiles, zone, spawn: { x: sx + 1.5, y: H / 2 + 0.5 }, theme: null };
}

/**
 * The Nexus: a round plaza ringed by a moat, with the services standing in a circle around a central fountain.
 * A bridge leads north up a canal-lined avenue to the Realm Portal. Arriving in the Nexus does not refill you: stand
 * in or beside the central fountain to heal and restore mana. The water is shallow, so you can wade through it.
 */
export const NEX = { cx: 22.5, cy: 41.5, plaza: 11, moat: 14, half: 3.5, top: 6.5 };
function makeNexus() {
  const W = 45, H = 58, tiles = new Uint8Array(W * H).fill(1), { cx, cy, plaza, moat, half, top } = NEX;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + 0.5, py = y + 0.5, d = Math.hypot(px - cx, py - cy), i = y * W + x, ax = Math.abs(px - cx);
    if (d < 2.3) tiles[i] = 2; // central fountain basin
    else if (d < plaza) tiles[i] = 0;
    else if (d < moat) tiles[i] = ax < half && py < cy ? 0 : 2; // moat with a bridge to the north
    else if (py < cy && py > top - 4 && ax < half) tiles[i] = 0; // the avenue
    else if (py < cy && py > top - 2 && ax < half + 2) tiles[i] = 2; // canals along the avenue
    if (Math.hypot(px - cx, py - top) < 4.2) tiles[i] = 0; // portal landing
  }
  const ring = [['vault', 'Vault'], ['pets', 'Pet Yard'], ['shop', 'Merchant'], ['quests', 'Quest Board'], ['guild', 'Guild Hall'], ['wardrobe', 'Wardrobe'], ['roster', 'Hall of Heroes'], ['enchanter', 'Enchanting Gate']];
  // services stand on a circle around the fountain; the north is left open for the avenue and the south for the spawn
  const angs = [-162, -125, -55, 55, 18, 125, 162, -18].map((a) => (a * Math.PI) / 180); // four stations either side of the fountain, clear of the avenue (north) and the spawn (south)
  const objects = ring.map(([k, label], n) => ({ k, label, x: cx + Math.cos(angs[n]) * 7, y: cy + Math.sin(angs[n]) * 7 }));
  objects.push({ k: 'portal', x: cx, y: top, label: 'Realm Portal' }, { k: 'centerpiece', x: cx, y: cy, label: '', deco: true, heal: true });
  return { type: 'nexus', name: 'Nexus', W, H, tiles, spawn: { x: cx, y: cy + 8 }, theme: { floor: '#4a4562', wall: '#221f33' }, objects };
}

/** Hand-drawn dungeon props (canvas, origin at the prop's foot). v varies the look a little. */
const R2 = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const OV = (ctx, c, x, y, rx, ry) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.28); ctx.fill(); };
const SH = (ctx, w = 14) => OV(ctx, 'rgba(0,0,0,.28)', 0, 2, w, w * 0.35);
const DECOR = {
  coral(ctx, d, T) { const C = d.v ? ['#ff7aa0', '#ffb0c8'] : ['#ff9a4a', '#ffd08a']; ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 8, 14, 4, 0, 0, 6.28); ctx.fill(); ctx.strokeStyle = C[0]; ctx.lineWidth = 4; for (const [a, l] of [[-0.5, 18], [0, 24], [0.55, 16]]) { ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(Math.sin(a) * l, 8 - Math.cos(a) * l); ctx.stroke(); } ctx.lineWidth = 1; ctx.fillStyle = C[1]; for (const [a, l] of [[-0.5, 18], [0, 24], [0.55, 16]]) { ctx.beginPath(); ctx.arc(Math.sin(a) * l, 8 - Math.cos(a) * l, 3, 0, 6.28); ctx.fill(); } },
  kelp(ctx, d, T) { ctx.strokeStyle = '#3a8a4a'; ctx.lineWidth = 3; for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * 5, 8); for (let s = 1; s <= 6; s++) ctx.lineTo(k * 5 + Math.sin(T * 1.6 + s * 0.8 + k + d.x) * (s * 0.9), 8 - s * 7); ctx.stroke(); } ctx.lineWidth = 1; },
  bones(ctx, d) { ctx.fillStyle = '#c8c0b0'; ctx.fillRect(-14, 2, 28, 3); for (let k = -2; k <= 2; k++) { ctx.fillRect(-12 + (k + 2) * 6, -6, 2, 9); } ctx.beginPath(); ctx.ellipse(-16, 3, 4, 3, 0, 0, 6.28); ctx.fill(); },
  barrel(ctx, d) { SH(ctx, 12); R2(ctx, '#2a1a10', -11, -26, 22, 28); R2(ctx, '#7a4a26', -9, -24, 18, 24); R2(ctx, '#9a6030', -9, -24, 5, 24); for (const y of [-20, -8]) R2(ctx, '#3a3a40', -10, y, 20, 3); OV(ctx, '#5a3418', 0, -25, 9, 3); },
  crate(ctx, d) { SH(ctx, 14); R2(ctx, '#2a1a10', -14, -26, 28, 28); R2(ctx, '#a0703a', -12, -24, 24, 24); ctx.strokeStyle = '#6a4422'; ctx.lineWidth = 3; ctx.strokeRect(-11, -23, 22, 22); ctx.beginPath(); ctx.moveTo(-11, -23); ctx.lineTo(11, -1); ctx.stroke(); ctx.lineWidth = 1; if (d.v === 1) { R2(ctx, '#2a1a10', -9, -44, 20, 20); R2(ctx, '#b07c44', -7, -42, 16, 16); } },
  rope(ctx) { SH(ctx, 13); for (let r = 12; r > 2; r -= 3) { ctx.strokeStyle = r % 2 ? '#c8a870' : '#a88850'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -6, r, r * 0.55, 0, 0, 6.28); ctx.stroke(); } ctx.lineWidth = 1; },
  chest(ctx, d, T) { SH(ctx, 15); R2(ctx, '#2a1a10', -15, -22, 30, 22); R2(ctx, '#8a4a22', -13, -20, 26, 18); R2(ctx, '#a85a2a', -13, -28, 26, 9); R2(ctx, '#e8c050', -13, -21, 26, 3); R2(ctx, '#e8c050', -2, -19, 4, 6); if (Math.sin(T * 3 + d.x) > 0.6) { R2(ctx, '#fff6c0', 6, -27, 2, 2); } },
  skull(ctx, d) { SH(ctx, 9); for (const [x, y] of d.v ? [[-6, -2], [6, -1]] : [[0, -2]]) { OV(ctx, '#e8e2d0', x, y - 6, 6, 5.5); R2(ctx, '#e8e2d0', x - 3, y - 3, 6, 4); R2(ctx, '#2a2024', x - 4, y - 8, 3, 3); R2(ctx, '#2a2024', x + 1, y - 8, 3, 3); } if (d.v === 2) { R2(ctx, '#d8d0bc', -12, -2, 24, 3); } },
  torch(ctx, d, T) { SH(ctx, 6); R2(ctx, '#4a2e1a', -2, -34, 4, 34); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 + Math.sin(T * 9 + d.x) * 0.15; ctx.drawImage(glowSprite('#ff9a3a'), -40, -76, 80, 80); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; OV(ctx, '#ff8a2a', 0, -38, 5, 7 + Math.sin(T * 12 + d.x)); OV(ctx, '#ffe080', 0, -37, 2.5, 4); },
  rock(ctx, d) { SH(ctx, 13); OV(ctx, '#4a3e36', 0, -6, 13, 9); OV(ctx, '#6a5a4c', -3, -9, 8, 5); if (d.v) OV(ctx, '#5a4c40', 10, -3, 6, 4); },
  wrock(ctx, d, T) { ctx.strokeStyle = `rgba(220,240,255,${0.35 + 0.2 * Math.sin(T * 2 + d.x)})`; ctx.beginPath(); ctx.ellipse(0, -2, 15, 6, 0, 0, 6.28); ctx.stroke(); OV(ctx, '#3a3a40', 0, -5, 10, 6); OV(ctx, '#5a5a64', -3, -7, 5, 3); },
  shell(ctx, d) { const c = ['#ffb0c0', '#f0e0c0', '#ffd0a0'][d.v]; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-6, -1); ctx.lineTo(0, -10); ctx.lineTo(6, -1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#a07060'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(-3, -1); ctx.moveTo(0, -9); ctx.lineTo(3, -1); ctx.stroke(); },
  crystal(ctx, d, T) { const c = ['#b06cff', '#6ad0ff', '#ff6ad0'][d.v]; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + Math.sin(T * 2.5 + d.x) * 0.15; ctx.drawImage(glowSprite(c), -30, -50, 60, 60); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; for (const [x, h, w] of [[-7, 18, 5], [2, 28, 6], [9, 14, 4]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w, 0); ctx.lineTo(x, -h); ctx.lineTo(x + w, 0); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.moveTo(x - w / 2, -2); ctx.lineTo(x, -h); ctx.lineTo(x, -2); ctx.fill(); } },
  tree(ctx, d, T) { SH(ctx, 20); R2(ctx, '#3a2414', -4, -26, 8, 26); const g = ['#2a6a26', '#336e2a', '#285a22'][d.v], sway = Math.sin(T * 1.3 + d.x) * 1.5; OV(ctx, '#123a12', sway, -40, 23, 19); OV(ctx, g, sway, -42, 21, 17); OV(ctx, '#3e8a34', -7 + sway, -48, 10, 8); OV(ctx, g, 9 + sway, -34, 10, 8); },
  flower(ctx, d) { const c = ['#ff7ab0', '#ffe060', '#a0b0ff'][d.v]; R2(ctx, '#2e6a26', -1, -8, 2, 8); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28; OV(ctx, c, Math.cos(a) * 3, -10 + Math.sin(a) * 3, 2.4, 2.4); } OV(ctx, '#fff4b0', 0, -10, 1.6, 1.6); },
  mushroom(ctx, d) { SH(ctx, 8); R2(ctx, '#e8dcc0', -2, -8, 4, 8); const c = d.v === 1 ? '#c0503a' : '#b08a5a'; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -9, 8, 5, 0, Math.PI, 0); ctx.fill(); if (d.v === 1) { R2(ctx, '#fff', -4, -12, 2, 2); R2(ctx, '#fff', 2, -11, 2, 2); } },
  fern(ctx, d, T) { const sw = Math.sin(T * 1.6 + d.x) * 2; ctx.strokeStyle = '#3e9a34'; ctx.lineWidth = 3; for (const a of [-1.1, -0.5, 0, 0.5, 1.1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a) * 10 + sw, -10, Math.sin(a) * 16 + sw, -14 + Math.abs(a) * 5); ctx.stroke(); } ctx.lineWidth = 1; },
  log(ctx, d) { SH(ctx, 16); R2(ctx, '#2a1a10', -17, -12, 34, 12); R2(ctx, '#6a4224', -15, -11, 30, 9); OV(ctx, '#a07444', 15, -6, 4, 5); OV(ctx, '#6a4224', 15, -6, 2, 2.5); R2(ctx, '#3e8a34', -6, -14, 8, 3); },
};
Object.assign(DECOR, DG_DECOR); // themed wall fixtures and props for the standard dungeons (dressing.js)
/** Pirate Cave floor colours by type (see makePirateCave); 3 is the ship deck. */
const CAVE_FLOOR = { 1: '#b8945e', 2: '#7a5a3a', 4: '#3a2c30', 5: '#4a8a3a', 6: '#3c7432' };
/** Walking on a realm road multiplies your speed by this (a terrain bonus, not the Speedy buff). */
export const ROAD_SPEED = 1.3;
/** Wading through water is slower (a plain speed penalty, not the Slowed status). */
export const WATER_SPEED = 0.7;
/** Dungeons play like a Touhou-style bullet hell: a pin-point hitbox to micro-dodge with, much deadlier shots, denser
 *  patterns (see hellPat here and hellMove in bosses.js), grazing (bullets that brush past refund a little MP).
 *  HELL.focus is the old half-speed focus mode, no longer bound to a button. */
export const HELL = { dmg: 1.6, hit: 0.12, graze: 0.62, focus: 0.5, grazeMp: 1.5 };
const HELL_PAT = new WeakMap();
/** A minion's shot pattern as it fires inside a dungeon: more bullets, tighter fans, a touch slower so the lanes read. */
export function hellPat(pat) {
  let h = HELL_PAT.get(pat); if (h) return h;
  h = { ...pat, spd: pat.spd * 0.88, range: pat.range || 12 };
  if (pat.k === 'aim') { if ((pat.n || 1) <= 1) { h.n = 3; h.spread = 16; } else { h.n = pat.n * 2 - 1; h.spread = (pat.spread || 20) * 1.15; } }
  else if (pat.k === 'ring') h.n = Math.round(pat.n * 1.6);
  else if (pat.k === 'spiral') h.n = pat.n + 1;
  HELL_PAT.set(pat, h); return h;
}
let SHADOW = null;
const shadowImg = () => { if (!SHADOW) { SHADOW = document.createElement('canvas'); SHADOW.width = 64; SHADOW.height = 24; const x = SHADOW.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(32, 12, 32, 12, 0, 0, 6.283); x.fill(); } return SHADOW; };
/** How far behind you a pet sits once it has caught up. */
export const PET_SIT = 0.9;
/** How far back along your path a pet trails while you move. */
export const PET_FOLLOW = 1.5;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/**
 * Dungeons are laid out on a 6x6 grid of cells: a main path of rooms (entrance, combat rooms, boss arena) joined by
 * straight 3-wide corridors, plus a few dead-end side rooms off the path (shrine, treasure, elite pack).
 * Combat rooms use shaped templates; the boss arena is a large octagon with cover pillars.
 */
function makeDungeon(id) {
  const D = DUNGEONS[id], CELL = 18, G = 6, W = CELL * G + 6, H = W, tiles = new Uint8Array(W * H).fill(1);
  const inb = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1, open = (x, y) => { if (inb(x, y)) tiles[y * W + x] = 0; }, wall = (x, y) => { if (inb(x, y)) tiles[y * W + x] = 1; };
  const len = clamp(Math.round(D.rooms * 0.65), 6, 9);
  let path = null;
  for (let tries = 0; tries < 300 && !path; tries++) {
    const st = [ri(0, G - 1), ri(0, G - 1)], seen = new Set([st.join()]), pth = [st]; let dir = pick(DIRS);
    while (pth.length < len) {
      const [cx, cy] = pth[pth.length - 1], opts = DIRS.filter(([dx, dy]) => { const nx = cx + dx, ny = cy + dy; return nx >= 0 && ny >= 0 && nx < G && ny < G && !seen.has(nx + ',' + ny); });
      if (!opts.length) break;
      const straight = opts.find((o) => o[0] === dir[0] && o[1] === dir[1]); dir = straight && Math.random() < 0.55 ? straight : pick(opts);
      const n = [cx + dir[0], cy + dir[1]]; seen.add(n.join()); pth.push(n);
    }
    if (pth.length === len) path = pth;
  }
  const used = new Set(path.map((c) => c.join())), branchCells = [], maxB = D.rooms >= 12 ? 3 : 2;
  for (const i of [...Array(len - 2).keys()].map((k) => k + 1).sort(() => Math.random() - 0.5)) {
    if (branchCells.length >= maxB) break;
    const [cx, cy] = path[i], opts = DIRS.filter(([dx, dy]) => { const nx = cx + dx, ny = cy + dy; return nx >= 0 && ny >= 0 && nx < G && ny < G && !used.has(nx + ',' + ny); });
    if (!opts.length) continue; const d = pick(opts), n = [cx + d[0], cy + d[1]]; used.add(n.join()); branchCells.push({ cell: n, from: path[i] });
    // half the side wings run one room deeper
    const o2 = DIRS.filter(([dx, dy]) => { const nx = n[0] + dx, ny = n[1] + dy; return nx >= 0 && ny >= 0 && nx < G && ny < G && !used.has(nx + ',' + ny); });
    if (o2.length && Math.random() < 0.5) { const d2 = pick(o2), n2 = [n[0] + d2[0], n[1] + d2[1]]; used.add(n2.join()); branchCells.push({ cell: n2, from: n, deep: true }); }
  }
  const ctr = (c) => ({ x: 3 + c[0] * CELL + Math.floor(CELL / 2), y: 3 + c[1] * CELL + Math.floor(CELL / 2) });
  const corridor = (a, b) => { const A = ctr(a), B = ctr(b); if (A.y === B.y) { for (let x = Math.min(A.x, B.x); x <= Math.max(A.x, B.x); x++) for (let k = -1; k <= 1; k++) open(x, A.y + k); } else { for (let y = Math.min(A.y, B.y); y <= Math.max(A.y, B.y); y++) for (let k = -1; k <= 1; k++) open(A.x + k, y); } };
  for (let i = 1; i < len; i++) corridor(path[i - 1], path[i]);
  for (const b of branchCells) corridor(b.from, b.cell);
  const room = (c, kind, w, h) => {
    const { x: cx, y: cy } = ctr(c), x0 = cx - Math.floor(w / 2), y0 = cy - Math.floor(h / 2), cut = Math.floor(Math.min(w, h) / 4);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const lx = x - x0, ly = y - y0, dx = (lx + 0.5 - w / 2) / (w / 2), dy = (ly + 0.5 - h / 2) / (h / 2);
      let ok = true;
      if (kind === 'round') ok = dx * dx + dy * dy <= 1.05;
      else if (kind === 'cross') ok = Math.abs(dx) < 0.42 || Math.abs(dy) < 0.42;
      else if (kind === 'octagon' || kind === 'boss') ok = Math.min(lx, w - 1 - lx) + Math.min(ly, h - 1 - ly) >= cut;
      else if (kind === 'diamond') ok = Math.abs(dx) + Math.abs(dy) <= 1.2 || Math.abs(dx) < 0.25 || Math.abs(dy) < 0.25;
      if (ok) open(x, y);
    }
    const offAxis = (x, y) => Math.abs(x - cx) > 1 && Math.abs(y - cy) > 1;
    if (kind === 'pillars') { const rr = Math.min(w, h) / 2 - 2.2; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8, x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr); if (offAxis(x, y)) wall(x, y); } } // a ring of columns
    if (kind === 'square' || kind === 'octagon' || kind === 'pillars') for (let k = 2; k < Math.max(w, h) - 2; k += 3) { // buttresses: one-tile bumps along the walls
      for (const [x, y] of [[x0 + k, y0], [x0 + k, y0 + h - 1], [x0, y0 + k], [x0 + w - 1, y0 + k]]) if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + h && Math.abs(x - cx) > 2 && Math.abs(y - cy) > 2 && Math.random() < 0.6) wall(x, y); }
    if (kind === 'hall') for (let y = y0 + 2; y < y0 + h - 2; y += 3) for (let x = x0 + 2; x < x0 + w - 2; x += 3) if (Math.abs(x - cx) > 1 && Math.abs(y - cy) > 1) wall(x, y);
    return { x: x0, y: y0, w, h, cx: cx + 0.5, cy: cy + 0.5, kind };
  };
  const shapes = ['square', 'round', 'cross', 'hall', 'octagon', 'diamond', 'pillars'], rooms = path.map((c, i) => {
    if (i === 0) return room(c, 'square', 7, 7);
    if (i === len - 1) return room(c, 'boss', 17, 17);
    return room(c, shapes[(i + ri(0, 6)) % shapes.length], 9 + 2 * ri(0, 3), 9 + 2 * ri(0, 3));
  });
  const branches = branchCells.map((b) => { const r = room(b.cell, pick(['square', 'round', 'octagon', 'hall', 'pillars', 'diamond']), 9 + 2 * ri(0, 1), 9 + 2 * ri(0, 1)); r.deep = !!b.deep; return r; });
  // doors: the corridor tiles just outside each room's bounding box, one 3-wide gap per connection
  const links = []; for (let i = 1; i < len; i++) links.push([path[i - 1], path[i]]); for (const b of branchCells) links.push([b.from, b.cell]);
  const all = [...path.map((c, i) => [c, rooms[i]]), ...branchCells.map((b, i) => [b.cell, branches[i]])], byCell = new Map(all.map(([c, r]) => [c.join(), r]));
  for (const [, r] of all) r.doors = [];
  for (const [a, b] of links) for (const [from, to] of [[a, b], [b, a]]) {
    const r = byCell.get(from.join()), dx = to[0] - from[0], dy = to[1] - from[1], cx = Math.floor(r.cx), cy = Math.floor(r.cy), t = [];
    if (dx) { const x = dx > 0 ? r.x + r.w : r.x - 1; for (let k = -1; k <= 1; k++) t.push([x, cy + k]); } else { const y = dy > 0 ? r.y + r.h : r.y - 1; for (let k = -1; k <= 1; k++) t.push([cx + k, y]); }
    r.doors.push(...t);
  }
  return { type: 'dungeon', id, name: D.name, W, H, tiles, rooms, branches, spawn: { x: rooms[0].cx, y: rooms[0].cy }, theme: { floor: D.floor, wall: D.wall } };
}

/**
 * Pirate Cave: organic cave rooms (round sand coves, dirt chambers, dark grottos) grown outward from the spawn cove and
 * joined by straight 3-wide tunnels, all ringed with shallow water and rock. The farthest cove opens onto Dreadstump's
 * pirate ship: a long plank deck with a pointed bow, a mast in the middle and deck cannons that fire down its length.
 * Floor types per tile (a.ft): 1 sand, 2 dirt, 3 ship planks, 4 dark rock.
 */
function makePirateCave(id) {
  const D = DUNGEONS[id], W = 150, H = 150, SHIP_L = 34, SHIP_HW = 7;
  for (let attempt = 0; attempt < 80; attempt++) {
    const R = [], want = ri(17, 20), links = [];
    const fits = (cx, cy, rx, ry, pad) => cx - rx - pad > 5 && cy - ry - pad > 5 && cx + rx + pad < W - 6 && cy + ry + pad < H - 6 && R.every((o) => Math.abs(o.cx - cx) > o.rx + rx + pad || Math.abs(o.cy - cy) > o.ry + ry + pad);
    R.push({ cx: ri(50, 100), cy: ri(50, 100), rx: 6, ry: 6, kind: 'sand', parent: -1, depth: 0 });
    for (let t = 0; t < 600 && R.length < want; t++) {
      const pi = Math.random() < 0.5 ? R.length - 1 - ri(0, Math.min(3, R.length - 1)) : ri(0, R.length - 1), P0 = R[pi], [dx, dy] = pick(DIRS);
      const k = Math.random(), kind = k < 0.35 ? 'sand' : k < 0.85 ? 'dirt' : 'dark';
      const rx = kind === 'sand' ? ri(5, 7) : ri(4, 7), ry = kind === 'sand' ? rx : kind === 'dark' ? ri(3, 5) : ri(4, 7), gap = ri(4, 8);
      const lat = ri(-2, 2), cx = P0.cx + dx * (P0.rx + gap + rx) + (dy ? lat : 0), cy = P0.cy + dy * (P0.ry + gap + ry) + (dx ? lat : 0);
      if (!fits(cx, cy, rx, ry, 2)) continue;
      R.push({ cx, cy, rx, ry, kind, parent: pi, depth: P0.depth + 1 }); links.push([pi, R.length - 1]);
    }
    if (R.length < want) continue;
    // a couple of extra tunnels between rooms that line up, for loops
    for (let i = 0; i < R.length && links.length < R.length + 1; i++) for (let j = i + 1; j < R.length; j++) {
      const a = R[i], b = R[j]; if (links.some(([x, y]) => (x === i && y === j) || (x === j && y === i))) continue;
      const hz = Math.abs(a.cy - b.cy) <= Math.min(a.ry, b.ry) - 2 && Math.abs(a.cx - b.cx) - a.rx - b.rx < 9, vt = Math.abs(a.cx - b.cx) <= Math.min(a.rx, b.rx) - 2 && Math.abs(a.cy - b.cy) - a.ry - b.ry < 9;
      if ((hz || vt) && Math.random() < 0.5) { links.push([i, j]); break; }
    }
    // the ship: off the side of the deepest coves, bow pointing away
    const order = R.map((r, i) => i).sort((x, y) => R[y].depth - R[x].depth); let ship = null;
    for (const fi of order.slice(0, 8)) {
      const f = R[fi]; for (const side of [1, -1].sort(() => Math.random() - 0.5)) {
        const cx = f.cx + side * (f.rx + 4 + SHIP_L / 2), cy = f.cy + ri(-1, 1);
        if (fits(cx, cy, SHIP_L / 2, SHIP_HW + 1, 3)) { ship = { cx, cy, rx: SHIP_L / 2, ry: SHIP_HW, kind: 'ship', parent: fi, bow: side, depth: f.depth + 1 }; break; }
      }
      if (ship) break;
    }
    if (!ship || ship.depth < 6) continue;
    R.push(ship); links.push([ship.parent, R.length - 1]);
    // rasterise
    const tiles = new Uint8Array(W * H).fill(1), ft = new Uint8Array(W * H), set = (x, y, f) => { if (x > 1 && y > 1 && x < W - 2 && y < H - 2) { tiles[y * W + x] = 0; if (!ft[y * W + x] || f === 3) ft[y * W + x] = f; } };
    for (const r of R) {
      if (r.kind === 'ship') {
        for (let u = -SHIP_L / 2; u <= SHIP_L / 2; u++) { const fwd = u * r.bow, hw = fwd > SHIP_L / 2 - 9 ? Math.max(0.6, (SHIP_HW * (SHIP_L / 2 - fwd)) / 9) : fwd < -SHIP_L / 2 + 1 ? SHIP_HW - 1 : SHIP_HW; for (let v = -Math.floor(hw); v <= Math.floor(hw); v++) set(r.cx + u, r.cy + v, 3); }
        continue;
      }
      for (let y = -r.ry; y <= r.ry; y++) for (let x = -r.rx; x <= r.rx; x++) {
        if (r.kind === 'sand' && (x * x) / (r.rx + 0.5) ** 2 + (y * y) / (r.ry + 0.5) ** 2 > 1) continue;
        if (r.kind !== 'sand' && Math.abs(x) === r.rx && Math.abs(y) === r.ry) continue; // clipped corners
        set(r.cx + x, r.cy + y, r.kind === 'sand' ? 1 : r.kind === 'dark' ? 4 : 2);
      }
    }
    for (const [i, j] of links) { // straight tunnels (an L when the rooms are offset)
      const a = R[i], b = R[j], horiz = Math.abs(a.cx - b.cx) - a.rx - b.rx >= Math.abs(a.cy - b.cy) - a.ry - b.ry;
      const lane = horiz ? Math.round((Math.max(a.cy - a.ry, b.cy - b.ry) + Math.min(a.cy + a.ry, b.cy + b.ry)) / 2) : Math.round((Math.max(a.cx - a.rx, b.cx - b.rx) + Math.min(a.cx + a.rx, b.cx + b.rx)) / 2);
      if (horiz) { for (let x = Math.min(a.cx, b.cx); x <= Math.max(a.cx, b.cx); x++) for (let k = -1; k <= 1; k++) set(x, lane + k, 2); for (const r of [a, b]) for (let y = Math.min(r.cy, lane); y <= Math.max(r.cy, lane); y++) for (let k = -1; k <= 1; k++) set(r.cx + k, y, 2); }
      else { for (let y = Math.min(a.cy, b.cy); y <= Math.max(a.cy, b.cy); y++) for (let k = -1; k <= 1; k++) set(lane + k, y, 2); for (const r of [a, b]) for (let x = Math.min(r.cx, lane); x <= Math.max(r.cx, lane); x++) for (let k = -1; k <= 1; k++) set(x, r.cy + k, 2); }
    }
    // mast: a solid post in the middle of the deck
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = (ship.cy - 1 + y) * W + ship.cx + x; tiles[i] = 1; ft[i] = 3; }
    // shallow water rings the whole cave
    for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = y * W + x; if (tiles[i] !== 1 || ft[i] === 3) continue; let near = false;
      for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) { const j = i + dy * W + dx; if (tiles[j] === 0 && ft[j] !== 3) { near = true; break; } if (tiles[j] === 0 && ft[j] === 3 && Math.abs(dx) <= 1 && Math.abs(dy) <= 1) { near = true; break; } }
      if (near) tiles[i] = 2;
    }
    // rooms for the dungeon systems: the main path is spawn -> ... -> ship; everything else is a side room
    const box = (r) => ({ x: r.cx - r.rx, y: r.cy - r.ry, w: r.rx * 2 + 1, h: r.ry * 2 + 1, cx: r.cx + 0.5, cy: r.cy + 0.5, kind: r.kind === 'ship' ? 'boss' : r.kind, doors: [], cave: r.kind });
    const chain = []; for (let i = R.length - 1; i >= 0; i = R[i].parent) chain.unshift(i);
    const rooms = chain.map((i) => box(R[i])), branches = R.map((r, i) => i).filter((i) => !chain.includes(i)).map((i) => { const b = box(R[i]); b.deep = R[i].depth > 3 && Math.random() < 0.3; return b; });
    const boss = rooms[rooms.length - 1]; boss.mast = { x: ship.cx + 1, y: ship.cy }; boss.bow = ship.bow;
    const back = -ship.bow, cannons = [];
    for (const dy of [-5.5, -2.5, 2.5, 5.5]) cannons.push({ k: 'cannon', x: ship.cx + 0.5 + ship.bow * (SHIP_L / 2 - 10), y: ship.cy + 0.5 + dy, dir: ship.bow > 0 ? Math.PI : 0, len: SHIP_L - 12, off: 0.4 + cannons.length * 0.55 });
    for (const dy of [-4, 4]) cannons.push({ k: 'cannon', x: ship.cx + 0.5 + back * (SHIP_L / 2 - 2), y: ship.cy + 0.5 + dy, dir: ship.bow > 0 ? 0 : Math.PI, len: SHIP_L - 6, off: 1.2 + cannons.length * 0.5 });
    return { type: 'dungeon', id, name: D.name, W, H, tiles, ft, rooms, branches, cannons, spawn: { x: rooms[0].cx, y: rooms[0].cy }, theme: { floor: D.floor, wall: D.wall } };
  }
  return makeDungeon(id); // could not grow a cave this time: fall back to the standard layout
}

/**
 * Forest Maze: a grid of blob-shaped grass clearings (a few overlapping circles each) grown as a random maze from the
 * spawn clearing, joined by short 2-wide paths, with a couple of extra links for loops. Single trees stand inside the
 * clearings. The deepest clearing is Mama Megamoth's square glade. Floor types (a.ft): 5 grass, 6 path.
 */
function makeForestMaze(id) {
  const D = DUNGEONS[id], CELL = 17, COLS = 7, ROWS = 5, W = COLS * CELL + 10, H = ROWS * CELL + 10;
  for (let attempt = 0; attempt < 80; attempt++) {
    const want = ri(16, 19), cells = new Map(), key = (c, r) => c + ',' + r, start = [ri(0, 1) ? 0 : COLS - 1, ri(0, ROWS - 1)], list = [];
    const add = (c, r, parent) => { const n = { c, r, parent, depth: parent ? parent.depth + 1 : 0, links: [] }; cells.set(key(c, r), n); list.push(n); if (parent) { parent.links.push(n); n.links.push(parent); } return n; };
    add(start[0], start[1], null);
    for (let t = 0; t < 900 && list.length < want; t++) {
      const from = Math.random() < 0.6 ? list[list.length - 1 - ri(0, Math.min(2, list.length - 1))] : pick(list), [dc, dr] = pick(DIRS), c = from.c + dc, r = from.r + dr;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS || cells.has(key(c, r))) continue; add(c, r, from);
    }
    if (list.length < want) continue;
    const boss = list.reduce((m, n) => (n.depth > m.depth ? n : m), list[0]); if (boss.depth < 6) continue;
    for (let k = 0, tries = 0; k < 2 && tries < 60; tries++) { const a = pick(list), [dc, dr] = pick(DIRS), b = cells.get(key(a.c + dc, a.r + dr)); if (!b || b === boss || a === boss || a.links.includes(b)) continue; a.links.push(b); b.links.push(a); k++; }
    const tiles = new Uint8Array(W * H).fill(1), ft = new Uint8Array(W * H), set = (x, y, f) => { if (x > 1 && y > 1 && x < W - 2 && y < H - 2) { tiles[y * W + x] = 0; if (!ft[y * W + x] || f === 5) ft[y * W + x] = f; } };
    const ctr = (n) => ({ x: 5 + n.c * CELL + Math.floor(CELL / 2), y: 5 + n.r * CELL + Math.floor(CELL / 2) });
    for (const n of list) { // clearings
      const o = ctr(n); n.x0 = o.x; n.y0 = o.y; n.x1 = o.x; n.y1 = o.y;
      const disc = (cx, cy, r) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.5) { set(x, y, 5); n.x0 = Math.min(n.x0, x); n.y0 = Math.min(n.y0, y); n.x1 = Math.max(n.x1, x); n.y1 = Math.max(n.y1, y); } };
      if (n === boss || n === list[0]) { const h = n === boss ? 7 : 5; for (let y = o.y - h; y <= o.y + h; y++) for (let x = o.x - h; x <= o.x + h; x++) if (Math.abs(x - o.x) + Math.abs(y - o.y) <= h * 2 - 2) disc(x, y, 0); n.square = true; }
      else { const cx = o.x + ri(-1, 1), cy = o.y + ri(-1, 1); disc(cx, cy, 5 + Math.random() * 1.2); for (let k = ri(1, 3); k > 0; k--) disc(cx + ri(-2, 2), cy + ri(-2, 2), 3 + Math.random() * 1.2); }
    }
    const done = new Set();
    for (const a of list) for (const b of a.links) { // short paths between neighbouring clearings
      const kk = [a, b].map((q) => key(q.c, q.r)).sort().join('|'); if (done.has(kk)) continue; done.add(kk);
      const A = ctr(a), B = ctr(b);
      if (A.y === B.y) { for (let x = Math.min(A.x, B.x); x <= Math.max(A.x, B.x); x++) for (let k = 0; k <= 1; k++) set(x, A.y + k, 6); } else { for (let y = Math.min(A.y, B.y); y <= Math.max(A.y, B.y); y++) for (let k = 0; k <= 1; k++) set(A.x + k, y, 6); }
    }
    const box = (n) => ({ x: n.x0, y: n.y0, w: n.x1 - n.x0 + 1, h: n.y1 - n.y0 + 1, cx: ctr(n).x + 0.5, cy: ctr(n).y + 0.5, kind: n === boss ? 'boss' : 'glade', doors: [], cave: 'glade' });
    const trees = [];
    for (const n of list) { // lone trees inside the clearings, never blocking the middle or the way through
      if (n === boss || n === list[0]) continue; const o = ctr(n);
      for (let k = 0, t = 0; k < ri(2, 4) && t < 40; t++) {
        const x = n.x0 + ri(1, n.x1 - n.x0 - 1), y = n.y0 + ri(1, n.y1 - n.y0 - 1); if (Math.hypot(x - o.x, y - o.y) < 2.5 || Math.abs(x - o.x) <= 1 || Math.abs(y - o.y) <= 1) continue;
        let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (tiles[(y + dy) * W + x + dx] !== 0) { ok = false; break; } if (!ok) continue;
        tiles[y * W + x] = 1; ft[y * W + x] = 5; trees.push({ k: 'tree', x: x + 0.5, y: y + 0.9, v: ri(0, 2) }); k++;
      }
    }
    const chain = []; for (let n = boss; n; n = n.parent) chain.unshift(n);
    const rooms = chain.map(box), branches = list.filter((n) => !chain.includes(n)).map(box);
    return { type: 'dungeon', id, name: D.name, W, H, tiles, ft, rooms, branches, trees, spawn: { x: rooms[0].cx, y: rooms[0].cy }, theme: { floor: D.floor, wall: D.wall } };
  }
  return makeDungeon(id);
}

/* ---------- loot ---------- */
const WTYPES = LIVE_WT, ATYPES = LIVE_AB, RTYPES = ['leather', 'robe', 'heavy'];
/** The class whose gear drops lean toward (set when a Game starts). */
export const LOOT_FOR = { cls: null };
function rollBase(lt) {
  const early = lt <= 3, t = clamp(lt - (Math.random() < (early ? 0.35 : 0.6) ? 1 : 0) + (Math.random() < (early ? 0.3 : 0.15) ? 1 : 0), 0, 6), k = Math.random(); // early tiers lean upward so drops are real upgrades
  const C = LOOT_FOR.cls && CLASSES[LOOT_FOR.cls], mine = C && Math.random() < 0.5; // half of weapon, ability and armor drops suit the class you play
  if (k < 0.3) return `w:${mine ? C.weapon : pick(WTYPES)}:${t}`;
  if (k < 0.5) return `a:${mine ? C.ability : pick(ATYPES)}:${Math.min(t, 5)}`;
  if (k < 0.75) return `r:${mine ? C.armor : pick(RTYPES)}:${t}`;
  return `g:${pick(STATS)}:${Math.min(t, 5)}`;
}
const rollRarity = (lt, boost) => { const m = 1 + lt * 0.18 + boost, p = [0.004 * m, 0.03 * m, 0.1 * m, 0.27 * m]; let x = Math.random(); if (x < p[0]) return 4; x -= p[0]; if (x < p[1]) return 3; x -= p[1]; if (x < p[2]) return 2; x -= p[2]; return x < p[3] ? 1 : 0; };
/** Equipment drop; may carry an enchantment ("@rarity:seed"). Shops pass plain = true. */
function rollEquip(lt, boost = 0, plain = false) { const id = rollBase(lt); if (plain) return id; const r = rollRarity(lt, boost); return r ? `${id}@${r}:${ri(1, 999999)}` : id; }
/** A unique drop; like other gear it can roll an enchantment ("u:key@rarity:seed") at the same odds. */
export function rollUnique(src, lt) { const id = `u:${pick(UNIQUE_BY_SRC[src])}`, r = rollRarity(lt || 4, 0); return r ? `${id}@${r}:${ri(1, 999999)}` : id; }
const eggTier = (lt) => (lt <= 3 ? ri(0, 1) : lt === 4 ? ri(1, 2) : lt === 5 ? 2 : 3);
const rollKind = (kind, t) => (kind === 'weapon' ? `w:${pick(WTYPES)}:${Math.min(t, 6)}` : kind === 'ability' ? `a:${pick(ATYPES)}:${Math.min(t, 5)}` : kind === 'armor' ? `r:${pick(RTYPES)}:${Math.min(t, 6)}` : `g:${pick(STATS)}:${Math.min(t, 5)}`);
function rollLoot(def, bonus = false, src = 'realm', mult = 1, pots = 1) {
  const out = [];
  if (def.thief) {
    for (let i = 0; i < ri(2, 4); i++) out.push(rollEquip(Math.max(def.lt, 4), 1));
    out.push(`p:${pick(STATS)}`, 'c:hp');
  } else if (bonus) {
    for (let i = 0; i < ri(1, 2); i++) out.push(rollEquip(def.lt + 1, 0.5));
    if (Math.random() < 0.3) out.push(`p:${pick(STATS)}`);
  } else if (def.loot) {
    const r = (kind, lo, hi) => rollKind(kind === 'ring' ? 'ring' : kind, ri(lo, hi)), ench = (id) => { const q = rollRarity(def.lt, 0.5); return q ? `${id}@${q}:${ri(1, 999999)}` : id; };
    out.push(...def.loot({ mult, r, ench, unique: (s2) => (UNIQUE_BY_SRC[s2] ? rollUnique(s2, def.lt) : null) }).filter(Boolean));
  } else if (def.boss) {
    for (let i = 0; i < Math.max(1, Math.round(ri(3, 5) * mult)); i++) out.push(rollEquip(def.lt, 1));
    for (let i = 0; i < Math.max(1, Math.round(ri(1, 2) * mult)); i++) out.push(`p:${pick(STATS)}`);
    if (Math.random() < 0.25 * Math.min(mult, 2)) out.push(`egg:${eggTier(def.lt)}`);
    if (def.id === 'sovereign' && UNIQUE_BY_SRC[src]) out.push(rollUnique(src, def.lt));
    if (def.scpU) { if (def.scpU.length && Math.random() < 0.45 * Math.min(mult, 1.5)) { const r = rollRarity(def.lt, 0), id = `u:${pick(def.scpU)}`; out.push(r ? `${id}@${r}:${ri(1, 999999)}` : id); } } // an anomaly drops its own item
    else if ((def.id === 'obelisk' || def.id === 'sovereign' || Math.random() < (src === 'realm' ? 0.2 : 0.35) * Math.min(mult, 1.5)) && UNIQUE_BY_SRC[src]) out.push(rollUnique(src, def.lt));
  } else {
    if (Math.random() < (0.05 + def.lt * 0.008 + (def.lt <= 2 ? 0.04 : 0)) * mult) out.push(rollEquip(def.lt)); // early monsters drop gear more often
    if (Math.random() < 0.04 * mult * pots) out.push(pick(['c:hp', 'c:mp']));
    if (def.lt >= 2 && Math.random() < 0.006 * mult) out.push(`p:${pick(STATS)}`);
    if (def.lt >= 2 && Math.random() < 0.002 * mult) out.push(`egg:${eggTier(def.lt)}`);
    if (def.lt >= 4 && UNIQUE_BY_SRC[src] && Math.random() < (src === 'realm' ? 0.002 : 0.006) * mult) out.push(rollUnique(src, def.lt));
  }
  return out;
}

export class Game {
  constructor(save, charId, onUi) {
    this.save = save; this.char = save.chars.find((c) => c.id === charId); this.onUi = onUi;
    const c = this.char; if (c.pack && !c.packs) c.packs = 1; c.pots ||= { hp: 0, mp: 0 }; if ((c.packs || 0) > 2 || c.inv.length > 20) { const it = c.inv.filter(Boolean); if (it.length <= 20) { c.inv = it.concat(Array(20 - it.length).fill(null)); c.packs = 2; } } this.cls = c.cls; this.C = CLASSES[c.cls]; LOOT_FOR.cls = c.cls; this.clsReset();
    this.p = { x: 0, y: 0, hp: 1, mp: 1, fireCd: 0, abCd: 0, st: { berserk: 0, armored: 0, invis: 0, speedy: 0, healing: 0, slowed: 0, weak: 0, sick: 0, dazed: 0, quiet: 0, bleeding: 0, confused: 0, paralyzed: 0, broken: 0, stunned: 0, exposed: 0, cursed: 0, incombat: 0, petstasis: 0, drought: 0, energized: 0, inspired: 0, damaging: 0, invuln: 0 }, face: 1, hurt: 0 };
    this.pb = {}; this.dyn = { def: 0, atk: 0, dmg: 1, rate: 1, spd: 1, mp: 1 }; this.zones = []; this.teles = []; this.qchests = []; this.pendingAdds = []; this.cleared = new Map(); this.shake = 0; this.flash = 0; this._ux = null; this._uxe = []; this._saved = false; this.usedMantle = false; this.autofire = false; this.lookUp = false; this.lookOff = 0; this.stash = null; this.mod = null; this.stKeys = Object.keys(this.p.st); this.chunks = new Map(); this.frame = 0; this.chunkCap = 64; this.keys = new Set(); this.mouse = { x: 0, y: 0, down: false };
    this.enemies = []; this.shots = []; this.eshots = []; this.bags = []; this.portals = []; this.fx = []; this.texts = []; this.log = []; this.corpses = [];
    this.pools = { shot: [], eshot: [], fx: [], text: [], enemy: [] }; this.pstat = { created: 0, reused: 0 }; this.grid = new Map(); this.miniR = 36; this.overlay = null; this.overlayDirty = false;
    this.t = 0; this.dead = null; this.pet = null; this.spawnT = 0; this.saveT = 0; this.uiT = 0; this.bossQueue = []; this.panel = null; this.prompt = null; this.nearBag = null; this.nearObj = null; this.nearPortal = null; this.kills = c.kills || 0;
    this.cam = 0; this.score = 0; this.finale = 0; this.tpCd = 0; this.beacons = []; this.regions = []; this.showLoot = false; this.traps = []; this.hazards = []; this.marks = []; this.closing = 0; this.qTarget = null; this.qT = 0; this.banner = null; this.chat = []; this.chatOpen = false;
    this.evT = 60; this.npcT = 20; this.stock = []; this.offers = []; this.usedPhoenix = false;
    this.ensureAccount();
    this.enter('nexus');
    this.p.hp = this.stats().hp; this.p.mp = this.stats().mp;
  }

  /* ----- stats ----- */
  stats() {
    const c = this._sc, eq = this.char.eq, b = this.char.base;
    if (c) {
      let same = true; for (let i = 0; i < 4; i++) if (this._ce[i] !== eq[i]) { same = false; break; }
      if (same) for (let i = 0; i < 8; i++) if (this._cb[i] !== b[STATS[i]]) { same = false; break; }
      if (same && this._smod === this.md() && this._sebv === (this.ebv || 0)) return c;
    }
    this._ce = eq.slice(); this._cb = STATS.map((k) => b[k]); this._smod = this.md(); this._sebv = this.ebv || 0; return (this._sc = this.computeStats());
  }
  computeStats() {
    const s = { ...this.char.base }, si = this.setInfo();
    for (const id of this.char.eq) { const it = item(id); if (it?.bonus) for (const k in it.bonus) s[k] += it.bonus[k]; }
    if (this.cls === 'paladin') { s.atk += 3; s.wis += 3; } if (this.cls === 'ninja') s.spd += 5;
    for (const id of this.char.eq) { const ub = id && item(id)?.ubonus; if (ub) for (const k in ub) s[k] += ub[k]; }
    for (const id of this.char.eq) { const dv = id && item(id)?.derive; if (dv) for (const [k, from, f] of dv) s[k] += Math.round(s[from] * f); } // e.g. '+80% of VIT as HP'
    this.enStats(s); for (const bf of this.enS?.buffs || []) s[bf.stat] += bf.v; // enchantments: relative and conversion bonuses, then timed boosts
    if (this.mlHp) s.hp += this.mlHp; // Leisurely mode's HP boost in the Moonlight Village
    if (si.n >= 2) s.def += 4; if (si.n >= 3) { s.atk += 8; s.dex += 8; } if (si.n >= 4) { s.hp += 60; s.mp += 40; }
    const M = this.md(); // dungeon mods
    if (M !== NOMOD) { s.def += M.pdef; s.spd += M.pspd; s.dex += M.pdex; s.atk += M.patk; s.wis += M.pwis; s.vit += M.pvit; s.dex *= 1 + M.dexPct; s.atk *= 1 + M.atkPct; for (const k of ['def', 'spd', 'dex', 'atk', 'wis', 'vit']) s[k] = Math.max(0, Math.round(s[k])); }
    for (const k of STATS) s[k] = Math.round(s[k] * 10) / 10;
    return s;
  }
  setInfo() {
    const cnt = {}; for (const id of this.char.eq) { const src = item(id)?.src; if (src) cnt[src] = (cnt[src] || 0) + 1; }
    let best = { src: null, n: 0 }; for (const [src, n] of Object.entries(cnt)) if (n > best.n) best = { src, n }; return best;
  }
  maxed() { return STATS.filter((k) => this.char.base[k] >= STAT_MAX[k]).length; }
  fame() { const c = this.char; let xp = c.totalXp || 0; return Math.floor(xp / 80) + this.maxed() * 40 + c.lvl * 6 + Math.floor(this.kills / 25) + (c.cleared || 0) * 250; }
  say(txt, col = '#fff') { this.chat.push({ txt, col, t: this.t }); if (this.chat.length > 60) this.chat.shift(); }
  ui() { this.onUi?.(); }

  /* ----- areas ----- */
  enter(type, id, mod, ret) {
    const p = this.p;
    // The realm persists (score, regions, enemies) while you visit the Nexus or dungeons; it closes when the final fortress opens.
    if (this.area?.type === 'realm' && type !== 'realm') { if (type === 'dungeon' && id === 'keep') this.closeRealm(); else this.stashRealm(); }
    this.clearPools(); this.dropChunks(); this.corpses = []; this.mlLeave?.(type); this.decoy = null; this.clsReset(); if (this.pet) { this.pet.trail = []; this.pet.hunt = null; this.pet.fury = 0; } this.zones = []; this.teles = []; this.qchests = []; this.pendingAdds = []; this.finale = 0; this.overlay = null; this.bags = []; this.portals = []; this.bossQueue = []; this.panel = null; this.beacons = []; this.regions = []; this.traps = []; this.hazards = []; this.marks = []; this.hazardSrc = null; this.closing = 0; this.qTarget = null; this.banner = null;
    const back = type === 'realm' && this.stash;
    if (type === 'nexus') this.area = makeNexus(); else if (type === 'realm') this.area = back ? this.stash.area : makeRealm(); else this.area = DUNGEONS[id].layout === 'prayer' ? makePrayerHall(id) : DUNGEONS[id].layout === 'duel' ? makeDuelHall(id) : DUNGEONS[id].layout === 'putty' ? makePuttyCave(id) : DUNGEONS[id].layout === 'trench' ? makeTrench(id) : DUNGEONS[id].layout === 'scp' ? makeSite(id) : DUNGEONS[id].layout === 'village' ? makeVillage(id) : DUNGEONS[id].layout === 'maze' ? makeForestMaze(id) : DUNGEONS[id].layout === 'cave' ? makePirateCave(id) : makeDungeon(id);
    this.mod = type === 'dungeon' ? mod || null : null;
    const a = this.area; p.x = a.spawn.x; p.y = a.spawn.y;
    if (type === 'realm') p.st.invuln = Math.max(p.st.invuln, 2); // a moment of safety when you arrive, so nothing sitting on the spawn pops you
    if (type === 'nexus') { const S = this.stats(); p.hp = p.hp > 0 ? Math.min(p.hp, S.hp) : S.hp; p.mp = p.mp >= 0 ? Math.min(p.mp, S.mp) : S.mp; this.usedPhoenix = false; this.usedMantle = false; this.refreshNexus(); }
    if (type === 'realm') { if (back) this.restoreRealm(ret); else { this.cleared = new Map(); this.score = 0; this.fairT = rand(70, 140); this.populateRealm(); this.evT = rand(40, 70); } }
    if (type === 'dungeon') this.populateDungeon();
    this.buildMini(); sfx('portal');
    this.say(type === 'nexus' ? 'You return to the Nexus.' : `Entering ${a.name}.`, '#ffd34d'); if (this.mod) this.say(`Dungeon mods ${modText(this.mod)}`, this.mod.color);
    this.syncPet(); this.persist(); this.ui();
  }
  /** Ground you have just fought over stays clear: no ambient respawns within a 12-tile cell (or its neighbours) for 2 minutes after a kill there. */
  recentlyCleared(x, y) { const cx = Math.floor(x / 12), cy = Math.floor(y / 12); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const t = this.cleared.get(((cy + dy) << 8) | (cx + dx)); if (t !== undefined && this.t - t < 120) return true; } return false; }
  stashRealm() {
    this.stash = { cleared: this.cleared, px: this.p.x, py: this.p.y, area: this.area, enemies: this.enemies, regions: this.regions, beacons: this.beacons, bags: this.bags, portals: this.portals, bossQueue: this.bossQueue, marks: this.marks, score: this.score, fairT: this.fairT, evT: this.evT, overlay: this.overlay, qTarget: this.qTarget };
    this.enemies = []; this.regions = []; this.beacons = []; this.bags = []; this.portals = []; this.bossQueue = []; this.marks = []; this.qTarget = null; this.overlay = null;
  }
  restoreRealm(ret) {
    const S = this.stash; this.stash = null; if (ret) { const L = S.beacons.find((b) => b.rid == null), at = L && (this.openSpot(L, 1.5, 3) || { x: L.x, y: L.y + 2 }); if (at) { this.p.x = at.x; this.p.y = at.y; } else { this.p.x = S.px; this.p.y = S.py; } } /* back from a dungeon: arrive at the Landing beacon */ this.cleared = S.cleared || new Map(); this.enemies = S.enemies; this.regions = S.regions; this.beacons = S.beacons; this.bags = S.bags; this.portals = S.portals; this.bossQueue = S.bossQueue; this.marks = S.marks;
    this.score = S.score; this.fairT = S.fairT; this.evT = S.evT; this.overlay = S.overlay; this.qTarget = S.qTarget;
  }
  closeRealm() { const S = this.stash; if (S) { for (const e of S.enemies) rel(this.pools.enemy, e); this.stash = null; } this.score = 0; }
  solid(x, y) { const a = this.area; const tx = Math.floor(x), ty = Math.floor(y); if (tx < 0 || ty < 0 || tx >= a.W || ty >= a.H) return true; const t = a.tiles[ty * a.W + tx]; return t === 1 || t === 3 || t === 8; }
  tileAt(x, y) { const a = this.area, tx = Math.floor(x), ty = Math.floor(y); return tx < 0 || ty < 0 || tx >= a.W || ty >= a.H ? 1 : a.tiles[ty * a.W + tx]; }
  zoneAt(x, y) { const a = this.area; if (a.type !== 'realm') return -1; return a.zone[clamp(Math.floor(y), 0, a.H - 1) * a.W + clamp(Math.floor(x), 0, a.W - 1)]; }
  openSpot(near, minD = 0, maxD = 999) {
    const a = this.area;
    for (let i = 0; i < 80; i++) {
      let x, y;
      if (near) { const ang = rand(0, 6.283), d = rand(minD, maxD); x = near.x + Math.cos(ang) * d; y = near.y + Math.sin(ang) * d; } else { x = rand(2, a.W - 2); y = rand(2, a.H - 2); }
      if (!this.solid(x, y) && !this.solid(x + 0.6, y) && !this.solid(x - 0.6, y) && this.tileAt(x, y) !== 2) return { x, y };
    }
    return null;
  }
  take(name, make) { const P = this.pools[name]; if (P.length) { this.pstat.reused++; return P.pop(); } this.pstat.created++; return make(); }
  clearPools() { const P = this.pools; for (const e of this.enemies) rel(P.enemy, e); this.enemies.length = 0; drain(this.shots, P.shot); drain(this.eshots, P.eshot); drain(this.fx, P.fx); drain(this.texts, P.text); }
  spawnEnemy(id, x, y) {
    const def = ENEMIES[id], e = this.take('enemy', () => ({ cd: [] }));
    const z = this.area.type === 'realm' && this.safeAt(x, y);
    if (z) { const an = Math.atan2(y - z.y, x - z.x) || rand(0, 6.283); for (let k = 0; k < 12; k++) { const a2 = an + k * 0.52, nx = z.x + Math.cos(a2) * (z.r + 2), ny = z.y + Math.sin(a2) * (z.r + 2); if (!this.solid(nx, ny) && this.tileAt(nx, ny) !== 2) { x = nx; y = ny; break; } } }
    e.id = id; e.def = def; e.x = x; e.y = y; const M = this.md(), hm = isBoss(def) ? M.bossHp : M.minHp; e.hp = e.max = Math.round(def.hp * hm); e.cd.length = 0; for (let i = 0; i < def.shoot.length; i++) e.cd.push(rand(0.5, 2));
    for (const k in e) if (k.charCodeAt(0) === 95) delete e[k]; // pooled: drop timers a previous monster's brain kept (_name)
    e.noFinish = false; e.locks = 0; e.skel = 0; e.plague = 0; e.moonT = 0; e.em = null; e.lost = 0; e.collared = false; e.t2 = 0; e.pull = 0; e.rain = 0; e.dash = null; e.swing = null; e.feather = 0; e.doorT = 0; e.abroken = 0; e.guard = undefined; e.mom = undefined;
    e.age = 0; e.atkT = 0; e.lag = undefined; e.px0 = undefined; e.py0 = undefined; e.mvT = 0;
    e.stun = 0; e.flash = 0; e.aggro = false; e.t = rand(0, 5); e.dir = Math.random() < 0.5 ? 1 : -1; e.wa = rand(0, 6.28); e.state = 'approach'; e.st = 0; e.spiral = 0; e.hitCd = 0; e.dead = false;
    for (let i = 0; i < ENEMY_EXTRA.length; i++) e[ENEMY_EXTRA[i]] = undefined;
    this.enemies.push(e); return e;
  }
  /** Return a dead enemy to the pool, first scrubbing every reference other systems hold to it. */
  releaseEnemy(e) {
    if (e.region) { const l = e.region.pieces, i = l.indexOf(e); if (i >= 0) l.splice(i, 1); if (e.region.boss === e) e.region.boss = null; }
    if (e.parent && e.parent.kids) { const i = e.parent.kids.indexOf(e); if (i >= 0) e.parent.kids.splice(i, 1); }
    if (e.kids) for (const k of e.kids) if (k.parent === e) k.parent = undefined;
    if (this.qTarget === e) this.qTarget = null;
    rel(this.pools.enemy, e);
  }
  sweepEnemies() { const arr = this.enemies; let w = 0; for (let i = 0; i < arr.length; i++) { const e = arr[i]; if (!e.dead) arr[w++] = e; else this.releaseEnemy(e); } arr.length = w; }
  buildGrid() {
    const g = this.grid, px = this.p.x, py = this.p.y; for (const a of g.values()) a.length = 0;
    for (const e of this.enemies) { if (e.dead || Math.abs(e.x - px) > 40 || Math.abs(e.y - py) > 40) continue; const k = (Math.floor(e.x / 4) + 1) * 4096 + Math.floor(e.y / 4) + 1; let a = g.get(k); if (!a) { a = []; g.set(k, a); } a.push(e); }
  }
  populateRealm() {
    const a = this.area; this.setupRegions(); this.spPlace(); let n = 0;
    while (n < 80) { const s = this.openSpot(); if (!s) break; if (Math.hypot(s.x - a.spawn.x, s.y - a.spawn.y) < 14) continue; this.spawnEnemy(pick(this.poolAt(s.x, s.y)), s.x, s.y); n++; }
    for (const r of this.regions) this.spawnExtras(r);
    this.pirateBand();
  }
  /** A band of pirates lurks just outside the Landing; they carry the way into the Pirate Cave. */
  pirateBand() {
    const L = this.beacons?.[0]; if (!L) return;
    for (let i = 0, n = 0; i < 60 && n < 4; i++) { const an = rand(0, 6.283), d = rand(10, 16), x = L.x + Math.cos(an) * d, y = L.y + Math.sin(an) * d; if (this.solid(x, y) || this.tileAt(x, y) === 2 || this.safeAt(x, y, 1)) continue; this.spawnEnemy('pirate', x, y); n++; }
  }
  findInZone(z) { for (let i = 0; i < 400; i++) { const s = this.openSpot(); if (s && this.zoneAt(s.x, s.y) === z) return z === 4 ? { x: this.area.W / 2, y: this.area.H / 2 } : s; } return null; }
  /**
   * Rooms are encounters, not just packs. Along the main path: open packs, ambushes (the doors seal and monsters drop in
   * at marked spots), trap halls
   * and two sealed keeper duels. Side wings hold the shrine, a treasure vault that springs an ambush, and elites.
   */
  populateDungeon() {
    if (DUNGEONS[this.area.id].layout === 'village') { this.mlPopulate(); return; }
    if (DUNGEONS[this.area.id].layout === 'prayer') { this.prPopulate(); return; }
    if (DUNGEONS[this.area.id].layout === 'duel') { this.dlPopulate(); return; }
    if (DUNGEONS[this.area.id].layout === 'putty') { this.pzPopulate(); return; }
    if (DUNGEONS[this.area.id].layout === 'trench') { this.tzPopulate(); return; }
    if (DUNGEONS[this.area.id].layout === 'scp') { this.scPopulate(); return; }
    const a = this.area, D = DUNGEONS[a.id], last = a.rooms.length - 1; a.decor = []; a.enc = [];
    const kIdx = D.keeper ? [Math.max(1, Math.round(last / 3)), Math.min(last - 1, Math.max(2, Math.round((2 * last) / 3)))] : [];
    const dress = (r, traps = ri(1, 2)) => {
      if (D.festival) this.addFestivalDecor(a, r);
      if (D.trap) for (let k = 0; k < traps; k++) { const x = r.x + rand(1.5, Math.max(1.6, r.w - 1.5)), y = r.y + rand(1.5, Math.max(1.6, r.h - 1.5)); if (!this.solid(x, y) && Math.hypot(x - r.cx, y - r.cy) > 2) this.traps.push({ kind: D.trap, x, y, r: D.trap !== 'spikes' ? 1.6 : 0.9, t: rand(0, 3), hit: false }); }
    };
    const enc = (r, type) => { const E = { id: a.enc.length + 1, room: r, type, state: 'idle', seal: false }; a.enc.push(E); return E; };
    const types = ['pack', 'pack', 'pack', D.trap ? 'traps' : 'pack'].sort(() => Math.random() - 0.5); let ti = 0; // every room is a plain fight: no ambushes, turret galleries or loot-carrying elites
    a.rooms.forEach((r, i) => {
      if (i === 0) { if (D.festival) this.addFestivalDecor(a, r); return; }
      if (i === last) {
        const at = r.mast ? { x: r.mast.x - r.bow * 5, y: r.mast.y } : { x: r.cx, y: r.cy }, bo = this.spawnEnemy(D.boss, at.x, at.y); a.bossRef = bo; bo.home = r.mast ? { ...r.mast } : { x: r.cx, y: r.cy }; bo.lair = r;
        if (r.mast) { bo.mastR = 4.5; a.decor.push({ k: 'mast', x: r.mast.x, y: r.mast.y + 0.5 }, ...(a.cannons || [])); }
        if (D.finale) for (let q = 0; q < 4; q++) { const an = q * 1.571 + 0.78, pl = this.spawnEnemy('sovpillar', r.cx + Math.cos(an) * 5.5, r.cy + Math.sin(an) * 5.5); pl.guard = bo; }
        if (D.festival) this.addFestivalDecor(a, r);
        return;
      }
      if (kIdx.includes(i)) { const E = enc(r, 'keeper'), k = this.spawnEnemy(D.keeper, r.cx, r.cy); k.guard = true; k.enc = E.id; k.home = { x: r.cx, y: r.cy }; k.lair = r; this.packIn(r, 2, 0, E.id); dress(r); return; }
      const type = types[ti++ % types.length], E = enc(r, type), big = i > last / 2 ? 1 : 0;
      if (type === 'pack') for (let p = 0; p < 1 + Math.round((i / last) * 2); p++) this.packIn(r, 2 + big, p, E.id);
      else if (type === 'traps') { dress(r, 5 + big * 2); this.packIn(r, 2, 0, E.id); return; }
      dress(r);
    });
    for (const e of this.enemies) if (e.guard === true) e.guard = a.bossRef;
    const B = a.branches || []; // side rooms are ordinary fights too (no free shrines or treasure bags)
    B.forEach((r, i) => {
      const E = enc(r, 'pack'); this.packIn(r, 3, 0, E.id); if (r.w * r.h > 90) this.packIn(r, 2, 2, E.id);
      dress(r);
    });
    if (D.heavy) for (let k = 0; k < D.heavy.n; k++) { // heavy monsters (Big Squirrels) in random middle rooms
      const r = pick([...a.rooms.slice(1, last), ...B]); if (!r) break; const m = this.spawnEnemy(D.heavy.id, r.cx + rand(-1, 1), r.cy + rand(-1, 1)); m.x = r.cx + rand(-1, 1); m.y = r.cy + rand(-1, 1); m.home = { x: r.cx, y: r.cy };
    }
    if (D.layout) this.decorate(a, D); else dressDungeon(a, a.id, rand, ri, pick); // themed fixtures and props (dressing.js)
    if (D.mini) { // a mini-boss waits in one random room (never the spawn or the boss room)
      const r = pick([...a.rooms.slice(1, last), ...B].filter((q) => q.w >= 7 && q.h >= 7)) || a.rooms[Math.max(1, last - 1)];
      const m = this.spawnEnemy(D.mini, r.cx, r.cy); m.home = { x: r.cx, y: r.cy }; m.lair = r; a.miniRoom = r;
    }
    this.trMaybe(); // now and then, a treasure room (treasure.js)
  }
  /**
   * Set dressing for the hand-built dungeons (purely visual, never blocks). Pirate Cave: barrels, crates, treasure chests,
   * skulls, torches, rocks, shells and glowing crystals in the dark grottos, barrels and rope on deck. Forest Maze: trees,
   * flowers, mushrooms, ferns and fallen logs.
   */
  decorate(a, D) {
    const all = [...a.rooms, ...(a.branches || [])], W = a.W, floorAt = (x, y) => a.tiles[Math.floor(y) * W + Math.floor(x)] === 0;
    const spot = (r, edge) => { for (let t = 0; t < 30; t++) { const x = r.x + rand(1, r.w - 1), y = r.y + rand(1, r.h - 1), d = Math.hypot(x - r.cx, y - r.cy); if (floorAt(x, y) && d > (edge ? Math.min(r.w, r.h) * 0.28 : 1.5) && !a.decor.some((q) => Math.hypot(q.x - x, q.y - y) < 1.6)) return { x, y }; } return null; };
    if (D.layout === 'cave') {
      for (const r of all) {
        const kinds = r.cave === 'ship' ? ['barrel', 'barrel', 'rope', 'crate', 'barrel'] : r.cave === 'dark' ? ['crystal', 'crystal', 'crystal', 'skull', 'rock'] : r.cave === 'sand' ? ['shell', 'rock', 'skull', 'chest', 'barrel', 'shell'] : ['barrel', 'crate', 'torch', 'barrel', 'crate', 'rock', 'chest'];
        const n = r.cave === 'ship' ? 6 : ri(3, 6);
        for (let k = 0; k < n; k++) { const s = spot(r, true); if (!s) break; const kind = r.cave === 'ship' ? kinds[k % kinds.length] : pick(kinds); if (kind === 'chest' && Math.random() < 0.5) continue; a.decor.push({ k: kind, x: s.x, y: s.y, v: ri(0, 2) }); }
      }
      for (let k = 0, t = 0; k < 40 && t < 2000; t++) { const x = rand(3, a.W - 3), y = rand(3, a.H - 3); if (a.tiles[Math.floor(y) * W + Math.floor(x)] === 2 && Math.random() < 0.5) { a.decor.push({ k: 'wrock', x, y, v: ri(0, 2) }); k++; } }
    } else if (D.layout === 'maze') {
      a.decor.push(...(a.trees || []));
      for (const r of all) for (let k = 0, n = ri(4, 8); k < n; k++) { const s = spot(r, false); if (!s) break; a.decor.push({ k: pick(['flower', 'flower', 'mushroom', 'fern', 'fern', 'log']), x: s.x, y: s.y, v: ri(0, 2) }); }
    }
  }
  /** A pack of one monster type in a small circle somewhere in the room. */
  packIn(r, n, k = 0, encId) {
    const D = DUNGEONS[this.area.id], id = pick(D.mobs), grp = (id === 'sparkling' ? 4 : n) + this.md().pack, out = []; let c = null;
    for (let t = 0; t < 20 && !c; t++) { const q = { x: r.cx + rand(-r.w / 3, r.w / 3), y: r.cy + rand(-r.h / 3, r.h / 3) }; if (!this.solid(q.x, q.y)) c = q; }
    c ||= { x: r.cx, y: r.cy };
    for (let q = 0; q < grp; q++) { const an = (q / grp) * 6.283 + k, s = { x: c.x + Math.cos(an) * 1.3, y: c.y + Math.sin(an) * 1.3 }, at = !this.solid(s.x, s.y) ? s : c; const m = this.spawnEnemy(id, at.x, at.y); m.enc = encId; out.push(m); }
    return out;
  }
  /** Seal or open a room's doors. Door tiles become walls; the chunk cache and minimap are refreshed for those tiles. */
  sealRoom(r, on) {
    const a = this.area; for (const [x, y] of r.doors || []) this.setTile(x, y, on ? 1 : 0);
  }
  setTile(x, y, v) {
    const a = this.area; if (x < 0 || y < 0 || x >= a.W || y >= a.H) return; a.tiles[y * a.W + x] = v;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const key = (Math.floor((y + dy) / CH)) * 4096 + Math.floor((x + dx) / CH), c = this.chunks.get(key); if (c) { c.cv.width = c.cv.height = 0; if (c.cv1) c.cv1.width = c.cv1.height = 0; this.chunks.delete(key); } }
    if (this.miniBase) { const m = this.miniBase.getContext('2d'); m.fillStyle = v === 0 ? a.theme?.floor || '#555' : '#08080c'; m.fillRect(x, y, 1, 1); }
  }
  /** Encounter flow: a sealing room locks when you are well inside it and opens when every monster tagged to it is gone. */
  updateEncounters(dt) {
    const a = this.area, p = this.p; if (!a.enc) return;
    for (const E of a.enc) {
      const r = E.room;
      if (E.state === 'idle') {
        const inside = p.x > r.x + 1.5 && p.x < r.x + r.w - 1.5 && p.y > r.y + 1.5 && p.y < r.y + r.h - 1.5;
        if (!inside) continue;
        E.state = 'active'; for (const e of this.enemies) if (e.enc === E.id) { e.aggro = true; if (e.add) e.add.dormant = false; }
        if (E.seal) { this.sealRoom(r, true); E.sealed = true; this.burst(p.x, p.y, DUNGEONS[a.id].color, 18, 4); }
        if (E.type === 'ambush' || E.ambush) {
          const n = E.ambush || 3, pts = []; for (let i = 0; i < n; i++) { const an = (i / n) * 6.283 + rand(0, 1), q = { x: r.cx + Math.cos(an) * r.w * 0.3, y: r.cy + Math.sin(an) * r.h * 0.3 }; pts.push(this.solid(q.x, q.y) ? { x: r.cx, y: r.cy } : q); }
          for (const q of pts) this.tele({ ring: true, x: q.x, y: q.y, r: 1.2, t: 1.1, col: '255,90,90' });
          E.drop = { t: 1.1, pts }; this.announce(E.type === 'vault' ? 'The vault was a trap!' : 'Ambush!');
        }
        else if (E.type === 'keeper') this.say('A keeper guards this room. Both keepers must fall before the boss can be hurt.', '#9fd8ff');
      } else if (E.state === 'active') {
        if (E.drop) { E.drop.t -= dt; if (E.drop.t <= 0) { for (const q of E.drop.pts) { const r2 = { cx: q.x, cy: q.y, w: 3, h: 3 }; for (const m of this.packIn(r2, 2, rand(0, 6), E.id)) m.aggro = true; } E.drop = null; } continue; }
        if (this.enemies.some((e) => !e.dead && e.enc === E.id)) continue;
        E.state = 'done';
        if (E.sealed) { this.sealRoom(r, false); E.sealed = false; this.say('The doors open.', '#9fd8ff'); }
      }
    }
  }
  buildMini() {
    const a = this.area, c = document.createElement('canvas'); c.width = a.W; c.height = a.H; const x = c.getContext('2d');
    for (let ty = 0; ty < a.H; ty++) for (let tx = 0; tx < a.W; tx++) {
      const t = a.tiles[ty * a.W + tx];
      x.fillStyle = a.type === 'realm' ? ((t === 7 || t === 8) ? (t === 8 ? '#2a2228' : SP_MINI[a.spStyle?.[ty * a.W + tx]] || '#a89880') : t === 2 ? '#1f4a7a' : t === 3 ? '#222' : t === 4 ? (a.reg && plazaMini(this.regions[a.reg[ty * a.W + tx]]?.id)) || '#d6cfe2' : t === 5 ? '#a08a66' : (a.reg && TILESETS[this.regions[a.reg[ty * a.W + tx]]?.id]?.mini) || ZONE_MINI[a.zone[ty * a.W + tx]]) : t === 0 ? (a.ft && a.ft[ty * a.W + tx] ? (a.ft[ty * a.W + tx] === 3 ? '#6a4028' : CAVE_FLOOR[a.ft[ty * a.W + tx]]) : a.theme.floor) : t === 2 ? '#2a5a9a' : '#08080c';
      x.fillRect(tx, ty, 1, 1);
    }
    this.miniBase = c;
  }

  /* ----- pets ----- */
  getPet() { return this.save.pets.find((p) => p.id === this.char.petId) || null; }
  syncPet() { const d = this.getPet(); this.decoy = null; this.pet = d ? { d, x: this.p.x, y: this.p.y, trail: [], cd: { heal: 3, magicheal: 3, attackclose: 1, attackmid: 1, attackfar: 1, decoy: 6 }, fury: 0, biteT: 0, hunt: null } : null; }
  petXpNeed(l) { return 30 + l * l * 6; }
  feedPet(petId, from) {
    const pet = this.save.pets.find((x) => x.id === petId), id = this.get(from); if (!pet || !id || pet.lvl >= 30) return;
    const it = item(id); pet.xp += ((it.tier ?? 0) + 1) ** 2 * 6 + 4;
    while (pet.lvl < 30 && pet.xp >= this.petXpNeed(pet.lvl)) { pet.xp -= this.petXpNeed(pet.lvl); pet.lvl++; this.say(`${pet.name} reached level ${pet.lvl}!`, '#9fe0c8'); }
    this.removeFrom(from); this.persist(); this.ui();
  }
  hatch(slot) {
    const id = this.char.inv[slot], it = item(id); if (this.area.type !== 'nexus' || it?.kind !== 'egg') return;
    const sp = ri(0, PET_SPECIES.length - 1), keys = Object.keys(PET_ABILITIES).sort(() => Math.random() - 0.5), n = it.tier === 0 ? 1 : it.tier === 3 ? 3 : 2;
    const pet = { id: this.save.nextPet++, sp, name: PET_SPECIES[sp].name, tier: it.tier, lvl: 1, xp: 0, ab: keys.slice(0, n) };
    this.save.pets.push(pet); this.char.inv[slot] = null; if (!this.char.petId) { this.char.petId = pet.id; this.syncPet(); }
    this.say(`An egg hatched: ${pet.name}!`, '#ffd34d'); this.persist(); this.ui();
  }
  /** Mark a pet as your favourite: new characters start with it following them. */
  favPet(id) { this.save.favPet = this.save.favPet === id ? null : id; this.persist(); this.ui(); }
  setPet(id) { this.char.petId = id; this.syncPet(); this.persist(); this.ui(); }
  releasePet(id) { if (this.save.favPet === id) this.save.favPet = null; this.save.pets = this.save.pets.filter((p) => p.id !== id); if (this.char.petId === id) this.char.petId = null; this.save.chars.forEach((c) => { if (c.petId === id) c.petId = null; }); this.syncPet(); this.persist(); this.ui(); }

  /* ----- inventory ----- */
  get({ z, i }) { return z === 'eq' ? this.char.eq[i] : z === 'inv' ? this.char.inv[i] : z === 'bag' ? this.nearBag?.items[i] ?? null : z === 'vault' ? this.save.vault[i] ?? null : z === 'belt' ? (this.char.pots[i === 0 ? 'hp' : 'mp'] > 0 ? (i === 0 ? 'c:hp' : 'c:mp') : null) : null; }
  set({ z, i }, v) { if (z === 'eq') this.char.eq[i] = v; else if (z === 'inv') this.char.inv[i] = v; else if (z === 'bag' && this.nearBag) this.nearBag.items[i] = v; else if (z === 'vault' && i < this.save.vault.length) this.save.vault[i] = v; }
  /** Remove one item from a slot (belt slots hold a stack, so only one potion leaves). */
  removeFrom(from) { if (from.z === 'belt') this.char.pots[from.i === 0 ? 'hp' : 'mp']--; else this.set(from, null); }
  move(a, b) {
    if (a.z === b.z && a.i === b.i) return;
    if (a.z === 'belt') { // pull one potion out of the belt into an empty slot
      const k = a.i === 0 ? 'hp' : 'mp'; if (this.char.pots[k] <= 0 || !['inv', 'bag', 'vault'].includes(b.z) || this.get(b)) return;
      if ((b.z === 'bag' && !this.nearBag) || (b.z === 'vault' && this.panel !== 'vault')) return;
      this.set(b, k === 'hp' ? 'c:hp' : 'c:mp'); this.char.pots[k]--; this.persist(); this.ui(); return;
    }
    if (b.z === 'belt') { // only matching potions, up to a stack of 10
      const id = this.get(a), k = b.i === 0 ? 'hp' : 'mp'; if (!id || a.z === 'eq' || id !== (k === 'hp' ? 'c:hp' : 'c:mp') || this.char.pots[k] >= 10) return;
      if ((a.z === 'bag' && !this.nearBag) || (a.z === 'vault' && this.panel !== 'vault')) return;
      this.set(a, null); this.char.pots[k]++; this.persist(); this.ui(); return;
    }
    const ia = this.get(a), ib = this.get(b); if (!ia) return;
    if (a.z === 'vault' || b.z === 'vault') { if (this.panel !== 'vault') return; }
    if ((a.z === 'bag' || b.z === 'bag') && !this.nearBag) return;
    if (b.z === 'eq' && !canEquip(b.i, ia, this.cls)) return;
    if (a.z === 'eq' && ib && !canEquip(a.i, ib, this.cls)) return;
    this.set(a, ib ?? null); this.set(b, ia); if (a.z === 'bag' && b.z !== 'bag') this.gotUnique(ia);
    this.clampVitals(); this.persist(); this.ui();
  }
  clampVitals() { const s = this.stats(); this.p.hp = Math.min(this.p.hp, s.hp); this.p.mp = Math.min(this.p.mp, s.mp); }
  dropItem(from) {
    const id = this.get(from); if (!id) return;
    let bag = this.nearBag; if (bag && bag.items.every((x) => x)) bag = null;
    if (!bag) { bag = this.addBag(this.p.x, this.p.y, [], true); bag.player = true; }
    bag.items[bag.items.findIndex((x) => !x)] = id; this.removeFrom(from); this.refreshBag(bag); this.persist(); this.ui();
  }
  addBag(x, y, items, noMerge = false) {
    const bag = { x, y, items: [...items, ...Array(8 - items.length).fill(null)].slice(0, 8), t: 70, color: BAG_COLORS[0] }; this.refreshBag(bag);
    items.forEach((id) => { if (id && id[0] === 'u') { (this.save.codex ||= {})[id.split('@')[0]] = 1; this.say(`A unique item dropped: ${item(id).name}!`, '#ffd34d'); this.burst(x, y, '#ffe9a8', 36, 7); sfx('unique'); this.flash = 0.45; this.shake = 0.4; this.uniqueToast = { id, at: this.t }; bag.t = 240; } });
    if (!noMerge) { const into = this.mergeBags(bag); if (into) return into; }
    if (this.bags.length > 80) this.bags.shift();
    this.bags.push(bag); sfx('loot'); return bag;
  }
  /** Loot bags never sit on a portal: any bag within reach of one slides out to the side (so walking onto the portal doesn't open the bag, and the reverse). */
  clearPortalBags() {
    if (!this.bags.length || !this.portals.length) return;
    for (const b of this.bags) for (const q of this.portals) { if (q.t <= 0) continue; const d = Math.hypot(b.x - q.x, b.y - q.y); if (d >= 1.7) continue;
      const side = b.x >= q.x ? 1 : -1; let moved = false; for (const [dx, dy] of [[side * 2, 0], [-side * 2, 0], [side * 1.6, 1.2], [-side * 1.6, 1.2], [side * 1.6, -1.2], [-side * 1.6, -1.2], [0, 2.2]]) { const x = q.x + dx, y = q.y + dy; if (!this.solid(x, y)) { b.x = x; b.y = y; moved = true; break; } }
      if (!moved) b.x = q.x + side * 2; }
  }
  /** Bags close together are combined: a bag folds into a nearby one of the same or higher priority, and absorbs lower ones. Bags you dropped are left alone. */
  mergeBags(bag) {
    const rank = bagRank; let last = null;
    for (const o of this.bags) {
      if (o.t > 1000 || o.player || (o.x - bag.x) ** 2 + (o.y - bag.y) ** 2 > 6.25) continue;
      if (rank(o) >= rank(bag)) {
        for (let i = 0; i < 8; i++) { const id = bag.items[i]; if (!id) continue; const f = o.items.indexOf(null); if (f < 0) break; o.items[f] = id; bag.items[i] = null; last = o; }
        this.refreshBag(o); o.t = Math.max(o.t, 60);
      } else {
        for (let i = 0; i < 8; i++) { const id = o.items[i]; if (!id) continue; const f = bag.items.indexOf(null); if (f < 0) break; bag.items[f] = id; o.items[i] = null; }
        this.refreshBag(bag); this.refreshBag(o);
      }
      if (bag.items.every((x) => !x)) break;
    }
    for (let i = this.bags.length - 1; i >= 0; i--) if (!this.bags[i].items.some(Boolean)) this.bags.splice(i, 1);
    return bag.items.some(Boolean) ? null : last;
  }
  refreshBag(bag) { bag.rank = bagRank(bag); bag.kind = BAG_KINDS[bag.rank]; bag.color = BAG_COLORS[bag.rank]; bag.unique = !bag.player && bag.rank === 4; }
  useItem(slot, from = 'inv') {
    if (from === 'belt') { this.usePotion(slot === 0 ? 'hp' : 'mp'); return; }
    if (from === 'vault') { // double-clicking a vault item takes it into your inventory
      const id = this.get({ z: 'vault', i: slot }), f = this.char.inv.indexOf(null); if (!id) return;
      if (f < 0) { this.say('Your inventory is full.', '#ff8a8a'); return; }
      this.char.inv[f] = id; this.set({ z: 'vault', i: slot }, null); this.persist(); this.ui(); return;
    }
    const id = this.get({ z: from, i: slot }), it = item(id); if (!it) return;
    const s = this.stats(), p = this.p;
    if (it.kind === 'questchest') { // set the chest down; it opens a moment later
      if (this.area.type !== 'nexus') { this.say('Quest chests can only be opened in the Nexus.', '#ff8a8a'); return; }
      const sp = this.openSpot({ x: p.x, y: p.y - 1.4 }, 0, 2) || { x: p.x, y: p.y }; this.set({ z: from, i: slot }, null); (this.qchests ||= []).push({ x: sp.x, y: sp.y, d: it.d, t: 0 });
      this.burst(sp.x, sp.y, DUNGEONS[it.d].color, 24, 5); this.say(`You set down a ${it.name}...`, DUNGEONS[it.d].color); this.persist(); this.ui(); return;
    }
    if (it.kind === 'key') { // open a portal right here (Realm or Nexus only); it rolls its grade like any portal
      if (p.st.drought > 0) { this.say('Drought: you cannot use keys right now.', '#d8b060'); return; }
      if (this.area.type !== 'realm' && this.area.type !== 'nexus') { this.say('Keys can only be opened in the Realm or the Nexus.', '#ff8a8a'); return; }
      this.set({ z: from, i: slot }, null); this.openDungeonPortal(p.x, p.y - 1.6, it.d); const q = this.portals.at(-1);
      this.burst(q.x, q.y, DUNGEONS[it.d].color, 30, 6); this.say(`You open the ${DUNGEONS[it.d].name}${q.mod ? ` (Grade ${q.mod.tier})` : ''}!`, DUNGEONS[it.d].color); this.persist(); this.ui(); return;
    }
    if (it.kind === 'consumable' && it.heal === 'tofu') { if (this.mlEat()) this.set({ z: from, i: slot }, null); }
    else if (it.kind === 'consumable') { if (it.heal === 'hp') p.hp = Math.min(s.hp, p.hp + 100); else p.mp = Math.min(s.mp, p.mp + 100); this.set({ z: from, i: slot }, null); }
    else if (it.kind === 'potion' && this.char.base[it.stat] >= STAT_MAX[it.stat]) { this.say(`Your ${it.stat.toUpperCase()} is already maxed.`, '#ff8a8a'); return; }
    else if (it.kind === 'potion') { const k = it.stat, inc = k === 'hp' || k === 'mp' ? 5 : 1; this.char.base[k] = Math.min(STAT_MAX[k], this.char.base[k] + inc); this.set({ z: from, i: slot }, null); this.say(`${it.name} drunk: +${inc} ${k.toUpperCase()}`, '#c46cff'); }
    else if (it.kind === 'egg') { if (from === 'inv') this.hatch(slot); }
    else if (from !== 'eq') { const k = ['weapon', 'ability', 'armor', 'ring'].indexOf(it.kind); if (k >= 0 && canEquip(k, id, this.cls)) this.move({ z: from, i: slot }, { z: 'eq', i: k }); }
    this.persist(); this.ui();
  }
  pickupAll() {
    const bag = this.nearBag; if (!bag) return;
    for (let i = 0; i < 8; i++) { const id = bag.items[i]; if (!id) continue; if (this.stashPotion(id)) { bag.items[i] = null; continue; } const f = this.char.inv.findIndex((x) => !x); if (f >= 0) { this.char.inv[f] = id; bag.items[i] = null; this.gotUnique(id); } }
    this.refreshBag(bag); this.persist(); this.ui();
  }
  usePotion(k) {
    const c = this.char, s = this.stats(), p = this.p, id = k === 'hp' ? 'c:hp' : 'c:mp';
    if (c.pots[k] > 0) c.pots[k]--; else { const i = c.inv.indexOf(id); if (i < 0) { this.say(`No ${k === 'hp' ? 'health' : 'mana'} potions.`, '#ff8a8a'); return; } c.inv[i] = null; }
    if (k === 'hp') p.hp = Math.min(s.hp, p.hp + 100 * this.md().heal); else p.mp = Math.min(s.mp, p.mp + 100 * this.md().mana);
    this.text(p.x, p.y - 1, `+100 ${k.toUpperCase()}`, k === 'hp' ? '#ff6b6b' : '#6fa0ff'); this.persist(); this.ui();
  }
  stashPotion(id) { const k = id === 'c:hp' ? 'hp' : id === 'c:mp' ? 'mp' : null; if (k && this.char.pots[k] < 10) { this.char.pots[k]++; return true; } return false; }
  gotUnique(id) { if (!id || id[0] !== 'u') return; this.burst(this.p.x, this.p.y, '#ffe9a8', 40, 7); this.text(this.p.x, this.p.y - 1.2, item(id).name, '#ffe9a8'); this.flash = Math.max(this.flash, 0.25); sfx('level'); }
  takeBag(i) {
    const bag = this.nearBag, id = bag?.items[i]; if (!id) return; this.gotUnique(id);
    if (this.stashPotion(id)) bag.items[i] = null; else { const f = this.char.inv.findIndex((x) => !x); if (f < 0) return; this.char.inv[f] = id; bag.items[i] = null; }
    this.refreshBag(bag); this.persist(); this.ui();
  }
  toggleAuto() { this.autofire = !this.autofire; this.say(this.autofire ? 'Autofire on.' : 'Autofire off.', '#9fd8ff'); }

  /* ----- combat ----- */
  /* ----- unique item toolkit (see uniques.js) ----- */
  getUx() {
    const eq = this.char.eq, c = this._uxe; let same = !!this._ux; for (let i = 0; i < 4; i++) if (c[i] !== eq[i]) { same = false; break; }
    if (same) return this._ux;
    this._uxe = eq.slice(); const L = []; for (const id of eq) if (id && id[0] === 'u') { const k = id.split('@')[0].slice(2), h = UFX[k]; if (h) L.push({ h, it: item(id), st: {}, k }); }
    return (this._ux = L);
  }
  hook(name, a, b, c, d) { const L = this.getUx(); for (let i = 0; i < L.length; i++) { const f = L[i].h[name]; if (f) f(this, L[i], a, b, c, d); } }
  hookHurt(dmg) { const L = this.getUx(); for (let i = 0; i < L.length; i++) { const f = L[i].h.onHurt; if (f) { const r = f(this, L[i], dmg); if (r !== undefined) dmg = r; if (dmg <= 0) return 0; } } return dmg; }
  am() { return 0.5 + (this.stats().atk + (this.dyn?.atk || 0)) / 50; }
  near(x, y, r, fn) { const r2 = r * r, L = this.enemies; for (let i = 0; i < L.length; i++) { const e = L[i]; if (!e.dead && (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y) <= r2) fn(e); } }
  pdmg(e, n) { return this.damageEnemy(e, n, true, true); } // poison-style damage that ignores defense
  dot(e, tag, dps, secs) { if (e.dead) return; const L = (e.dots ||= []); for (const d of L) if (d.tag === tag) { d.t = Math.max(d.t, secs); d.dps = Math.max(d.dps, dps); return; } L.push({ tag, dps, t: secs }); }
  chain(e0, dmg, n, r, k, col, stun = 0, skip = false) {
    const hit = [e0]; let cur = e0, dm = dmg; if (!skip) { this.damageEnemy(e0, dm, true); if (stun) e0.stun = Math.max(e0.stun, stun); }
    for (let i = 0; i < n; i++) {
      let best = null, bd = r * r; for (const o of this.enemies) { if (o.dead || hit.includes(o)) continue; const d = (o.x - cur.x) ** 2 + (o.y - cur.y) ** 2; if (d < bd) { bd = d; best = o; } }
      if (!best) break; dm *= k; this.damageEnemy(best, dm, true); if (stun) best.stun = Math.max(best.stun, stun);
      for (let j = 0; j < 6; j++) this.addFx(cur.x + ((best.x - cur.x) * j) / 5, cur.y + ((best.y - cur.y) * j) / 5, 0, 0, 0.2, col, 4); hit.push(best); cur = best;
    }
  }
  ring(x, y, n, dmg, spd = 10, col = '#fff', range = 5, pierce = 2) { for (let i = 0; i < n; i++) { const an = (i / n) * 6.283; this.addShot(x, y, Math.cos(an) * spd, Math.sin(an) * spd, an, dmg, range / spd, pierce, col, 'orb'); } }
  heal(n, silent) { n *= this.md().heal; const s = this.stats(); this.p.hp = Math.min(s.hp, this.p.hp + n); if (!silent) this.text(this.p.x, this.p.y - 1, `+${Math.round(n)}`, '#6fcf6f'); }
  mana(n) { this.p.mp = Math.min(this.stats().mp, this.p.mp + n * this.md().mana); }
  cleanse() { for (const k of NEG) this.p.st[k] = 0; }
  buff(name, t) { this.pb[name] = Math.max(this.pb[name] || 0, t); }
  has(name) { return (this.pb[name] || 0) > 0; }
  explode(x, y, r, dmg, col) { this.burst(x, y, col, 18, 5); this.near(x, y, r, (e) => this.damageEnemy(e, dmg, true)); }
  beam(ang, len, w, dmg, col) {
    const p = this.p, dx = Math.cos(ang), dy = Math.sin(ang); for (let i = 0; i < len * 2; i++) this.addFx(p.x + dx * i * 0.5, p.y + dy * i * 0.5, 0, 0, 0.25, col, 5);
    for (const e of this.enemies) { if (e.dead) continue; const rx = e.x - p.x, ry = e.y - p.y, t = rx * dx + ry * dy; if (t < 0 || t > len) continue; if (Math.abs(-rx * dy + ry * dx) < w + e.def.r) this.damageEnemy(e, dmg, true); }
  }
  zone(x, y, r, t, k, dps = 0, pw = 1) { if (this.zones.length > 24) this.zones.shift(); this.zones.push({ x, y, r, t, k, dps, tk: 0, pw }); }
  updateZones(dt) {
    const p = this.p;
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i]; z.t -= dt; if (z.t <= 0) { this.zones.splice(i, 1); continue; }
      if (z.k === 'heal' || z.k === 'dew') {
        if ((p.x - z.x) ** 2 + (p.y - z.y) ** 2 < z.r * z.r) { this.heal(8 * dt * (z.pw || 1), true); if (z.k === 'dew') { this.mana(5 * dt * (z.pw || 1)); z.tk -= dt; if (z.tk <= 0) { z.tk = 1; this.cleanse(); } } }
      } else { z.tk -= dt; if (z.tk <= 0) { z.tk = 0.25; this.near(z.x, z.y, z.r, (e) => { if (z.k === 'slow' || z.k === 'grove') e.slow = Math.max(e.slow || 0, 0.6); if (z.k !== 'slow') this.pdmg(e, z.dps * 0.25); }); } }
    }
  }
  hitPlayer(dmg, src, ap) {
    const p = this.p, s = this.stats();
    if (this.clsDodge()) return; // the kensei's dash
    if (p.st.invuln > 0) return; // Invulnerable: no damage at all
    dmg = this.hookHurt(dmg); if (dmg <= 0) return;
    const def = ap || p.st.broken > 0 ? 0 : Math.max(0, (s.def + this.dyn.def) * (p.st.armored > 0 ? 2 : 1) - (p.st.exposed > 0 ? 10 : 0)), d = Math.max(dmg - def, dmg * 0.15) * (p.st.cursed > 0 ? 1.25 : 1) * (1 - this.en().dr);
    const leth = this.md().lethal; if (leth > 0 && p.hp > 0) { const x = p.hp * leth; p.hp -= x; } 
    p.hp -= d; p.hurt = 0.25; sfx('hurt'); this.text(p.x, p.y - 0.8, `-${Math.round(d)}`, '#ff5a5a');
    this.hook('onDamaged', d); this.enHurt(d);
    if (p.hp <= 0) { this._saved = false; this.hook('onLethal', src); if (this._saved) drain(this.eshots, this.pools.eshot); }
    if (p.hp <= 0 && !this.dead) this.die(src);
  }
  die(src) {
    const fame = this.fame(), c = this.char;
    this.dead = { fame, killer: src || 'the realm', cls: c.cls, lvl: c.lvl, area: this.area.name, maxed: this.maxed(), kills: this.kills };
    this.save.fame += fame; this.save.famePool = (this.save.famePool || 0) + fame; (this.save.best ||= {})[c.cls] = Math.max(this.save.best[c.cls] || 0, c.lvl); this.save.graveyard.unshift(this.dead); this.save.graveyard = this.save.graveyard.slice(0, 30);
    this.save.chars = this.save.chars.filter((x) => x.id !== c.id); writeSave(this.save); this.ui();
  }
  text(x, y, txt, col) { if (this.texts.length > 80) return; const t = this.take('text', () => ({})); t.x = x; t.y = y; t.txt = txt; t.col = col; t.life = 0.9; this.texts.push(t); }
  addFx(x, y, vx, vy, life, col, size) { if (this.fx.length > 700) return; const f = this.take('fx', () => ({})); f.x = x; f.y = y; f.vx = vx; f.vy = vy; f.life = life; f.col = col; f.size = size; this.fx.push(f); }
  burst(x, y, col, n = 8, sp = 3) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28); this.addFx(x, y, Math.cos(a) * rand(0.3, 1) * sp, Math.sin(a) * rand(0.3, 1) * sp, rand(0.3, 0.6), col, rand(2, 5)); } }
  addShot(x, y, vx, vy, ang, dmg, life, pierce, col, shape, fx, skip) {
    const b = this.take('shot', () => ({ hit: [] })); b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.ang = ang; b.dmg = dmg; b.life = life; b.pierce = pierce; b.col = col; b.shape = shape; b.fx = fx; b.boom = undefined; b.ap = false; b.wave = false; b.ghost = false; b.para = 0; b.age = 0; b.ab = 0; b.vg = 0; b.hit.length = 0; if (skip) b.hit.push(skip);
    this.shots.push(b); return b;
  }
  /** Shots with a speed curve and a sideways weave. o = { acc (tiles/s^2), vmin, delay (s before accel), amp (tiles),
   *  freq (weave cycles per lifetime), sgn (weave side), life (seconds) }. Speeds are relative to the shot's current speed. */
  curveShot(b, ang, o) {
    const sp = Math.hypot(b.vx, b.vy) || 1; b.vg = 1; b.sp0 = sp; b.acc = o.acc || 0; b.vmin = o.vmin ?? sp; b.adl = o.delay || 0; b.amp = o.amp || 0; b.freq = o.freq || 0; b.sgn = o.sgn || 1;
    if (o.life) b.life = o.life; b.life0 = b.life; b.ux = Math.cos(ang); b.uy = Math.sin(ang); b.bx = b.x; b.by = b.y; b.age = 0; return b;
  }
  /** Vigor bolts: speed 21 slowing at 28/s to 7 over 0.5s (about 7 tiles), weaving; sgn flips the weave for the twin bolt. */
  vigorShot(b, ang, amp, sgn) { const k = (Math.hypot(b.vx, b.vy) || 21) / 21; return this.curveShot(b, ang, { acc: -28 * k, vmin: 7 * k, amp, freq: 1.5, sgn, life: b.life * 1.5 }); }
  vigorStep(b, dt) {
    b.age += dt; const ta = Math.max(0, b.age - b.adl), sp = b.acc < 0 ? Math.max(b.vmin, b.sp0 + b.acc * ta) : Math.min(b.vmin, b.sp0 + b.acc * ta); b.bx += b.ux * sp * dt; b.by += b.uy * sp * dt;
    const off = b.amp ? b.sgn * b.amp * Math.sin((6.2832 * b.freq * b.age) / b.life0) : 0, tx = b.bx - b.uy * off, ty = b.by + b.ux * off;
    b.vx = (tx - b.x) / dt; b.vy = (ty - b.y) / dt;
  }
  playerShot(ang, dmg, spd, range, pierce, col, shape, fx) { if (this.p.st.inspired > 0) { const m = this.inspire || { spd: 1.25, range: 1.25 }; spd *= m.spd; range *= m.range; } return this.addShot(this.p.x, this.p.y, Math.cos(ang) * spd, Math.sin(ang) * spd, ang, dmg, range / spd, pierce, col, shape, fx); }
  damageEnemy(e, raw, silent, pure) {
    if (e.def.onDmg) { const r = e.def.onDmg(this, e, raw, silent, pure); if (r !== undefined) return r; }
    if (e.def.boss && this.enemies.some((x) => x.guard === e && !x.dead)) { if (!silent) this.text(e.x, e.y - 1.4, 'shielded', '#9fd8ff'); return 0; }
    if (e.shieldAdds && this.enemies.some((x) => x.mom === e && x.swarm && !x.dead)) { if (!silent) this.text(e.x, e.y - 1.4, 'invulnerable', '#c8a8ff'); return 0; }
    if (e.region && e.def.boss) raw *= 1 - 0.15 * e.region.pieces.filter((q) => !q.dead).length;
    if (e.curse > 0) raw *= 1.25; if (e.mourn > 0) raw *= 1.15;
    const M = this.md(), edef = e.abroken > 0 ? 0 : e.def.def * (isBoss(e.def) ? M.bossDef : M.minDef) * (e.defMul || 1) * (e.armorT > 0 ? 1.5 : 1), d = pure ? raw : Math.max(raw - edef, raw * 0.15); e.hp -= d; e.flash = 0.1; e.aggro = true;
    if (!silent) this.text(e.x + rand(-0.3, 0.3), e.y - e.def.r - 0.3, Math.round(d), '#ffe27a');
    if (e.hp <= 0) this.killEnemy(e); return d;
  }
  killEnemy(e) {
    if (e.dead) return; e.dead = true; if (this.corpses.length < 40) this.corpses.push({ def: e.def, x: e.x, y: e.y, flip: e.x < this.p.x, t: 0.42 }); const def = e.def, c = this.char, pk = this.perks(), xp = Math.round(def.xp * pk.xp * this.md().xp); this.kills++; this.regionKill(e);
    c.totalXp = (c.totalXp || 0) + xp; sfx(def.boss ? 'boss' : 'kill'); this.burst(e.x, e.y, def.pal[0], def.boss ? 30 : 10);
    if (c.lvl < 20) { c.xp += xp; while (c.lvl < 20 && c.xp >= xpNeed(c.lvl)) { c.xp -= xpNeed(c.lvl); this.levelUp(); } }
    this.addGold(def.xp * (def.boss ? 1.2 : 0.35) * rand(0.6, 1.4));
    if (def.boss && this.area.type === 'dungeon' && !this.area.pr && !this.area.dl && !e.region) this.addDust(dustFor(this.area.id) * rand(0.8, 1.2), e.x, e.y); // every dungeon boss pays out dust
    this.clsKill(e);
    this.hook('onKill', e);
    if (this.md().burst && !def.boss && !def.keeper && !e.add) { const n = this.md().burst, o = rand(0, 6.283); for (let k = 0; k < n; k++) this.bullet(e.x, e.y, o + (k / n) * 6.283, 3.2, 30, { col: def.pal[0], src: 'a volatile corpse', life: 3 }); }
    if (this.area.type === 'realm') this.cleared.set((Math.floor(e.y / 12) << 8) | Math.floor(e.x / 12), this.t);
    const src = this.area.type === 'dungeon' ? this.area.id : 'realm', lm = this.md().loot * (1 + this.en().loot), loot = e.add ? [] : rollLoot(def, false, src, lm, this.md().pots);
    if (e.cap || e === this.qTarget) loot.push(...rollLoot(def, true, src));
    if ((def.piece || def.nest) && Math.random() < 0.4) loot.push(...rollLoot(def, true, src));
    if (e.exposed) loot.push(...rollLoot(def, true, src));
    for (let i = 0; i < loot.length; i += 8) this.addBag(e.x + rand(-0.5, 0.5), e.y + rand(-0.5, 0.5), loot.slice(i, i + 8));
    if (e === this.qTarget) { this.say('Quest target slain! Bonus reward.', '#ffd34d'); this.addGold(def.xp); this.qTarget = null; }
    this.questEvent('kill', def.id);
    if (e.guard && !this.enemies.some((x) => x.guard === e.guard && !x.dead)) { this.say(`The seal on the ${e.guard.def.name} breaks!`, '#9fd8ff'); this.burst(e.guard.x, e.guard.y, '#9fd8ff', 30, 6); }
    if (this.area.type === 'realm') this.addScore(this.scoreFor(e));
    if (def.onDeath) def.onDeath(this, e);
    if (def.id === 'wagon') this.bossQueue.push({ id: 'wagon', t: 300, rid: e.rid });
    if (def.id === 'sovereign') { this.char.cleared = (this.char.cleared || 0) + 1; this.save.cleared = (this.save.cleared || 0) + 1; this.char.totalXp += 8000; this.announce('The Ashen Sovereign falls! The realm is saved.'); }
    if (def.piece && e.region) this.pieceDown(e);
    if (e.region && def.boss) this.regionBossDown(e);
    if (def.nest) this.bossQueue.push({ id: 'nest', t: 240, rid: e.rid });
    if (e.camp) this.bossQueue.push({ id: 'warcamp', t: 300, rid: e.rid });
    if (def.boss) {
      this.questEvent('boss'); if (this.area.type === 'dungeon') this.questEvent('dungeon', this.area.id);
      this.say(`${def.name} has fallen!`, '#ffd34d');
      const d = BOSS_PORTAL[def.id];
      if (d) this.openDungeonPortal(e.x + 1.5, e.y, d);
      else if (this.area.type === 'dungeon' && !def.noFinish && !e.noFinish) this.portals.push({ x: e.x + 1.5, y: e.y, kind: 'nexus', t: 999 });
      if (this.area.type === 'dungeon' && !def.noFinish && !e.noFinish) this.dungeonDone();
      if (this.area.type === 'realm') { if (!e.region && !def.noRespawn) this.bossQueue.push({ id: def.id, t: 150, rid: e.rid }); }
    } else if (def.portal) {
      this.openDungeonPortal(e.x, e.y, def.portal); this.say(`The ${def.name} opens a portal to the ${DUNGEONS[def.portal].name}!`, DUNGEONS[def.portal].color);
    } else if (e.fey) {
      this.openDungeonPortal(e.x, e.y, 'gloam'); this.say('The fey ring unravels. A Gloamwood Hollow portal opens!', DUNGEONS.gloam.color); this.bossQueue.push({ id: 'feyring', t: 200, rid: e.rid });
    } else if (this.area.type === 'realm' && def.id === 'forestgoblin' && Math.random() < 0.2) {
      this.openDungeonPortal(e.x, e.y, 'maze'); this.say('A Forest Maze portal opens!', DUNGEONS.maze.color);
    } else if (this.area.type === 'realm' && def.id === 'pirate' && Math.random() < 0.25) {
      this.openDungeonPortal(e.x, e.y, 'pirate'); this.say('A Pirate Cave portal opens!', DUNGEONS.pirate.color);
    } else if (this.area.type === 'realm' && def.id === 'wraith' && Math.random() < 0.05) {
      this.openDungeonPortal(e.x, e.y, 'gaol'); this.say('A Wailing Gaol portal opens!', DUNGEONS.gaol.color);
    } else if (this.area.type === 'realm' && def.id === 'dknight' && Math.random() < 0.04) {
      this.openDungeonPortal(e.x, e.y, 'citadel'); this.say('An Ironbound Citadel portal opens!', DUNGEONS.citadel.color);
    } else if (this.area.type === 'realm' && def.id === 'golem' && Math.random() < 0.04) {
      this.openDungeonPortal(e.x, e.y, 'frost'); this.say('A Frostbitten Vault portal opens!', DUNGEONS.frost.color);
    } else if (this.area.type === 'realm' && def.lt >= 2 && Math.random() < 0.025) {
      const d = pick(['crypt', 'crypt', 'hive', 'sanctum', 'forge', 'mire']); this.openDungeonPortal(e.x, e.y, d); this.say(`A ${DUNGEONS[d].name} portal opens!`, DUNGEONS[d].color);
    }
  }
  levelUp() {
    const c = this.char; c.lvl++; const b = c.base;
    b.hp = Math.min(STAT_MAX.hp, b.hp + ri(20, 30)); b.mp = Math.min(STAT_MAX.mp, b.mp + ri(8, 12));
    STATS.slice(2).forEach((k) => { b[k] = Math.min(STAT_MAX[k], b[k] + ri(0, 2)); });
    this.say(`Level ${c.lvl}!`, '#ffd34d'); sfx('level'); this.text(this.p.x, this.p.y - 1, 'LEVEL UP', '#ffd34d'); this.burst(this.p.x, this.p.y, '#ffd34d', 18, 4);
    const s = this.stats(); this.p.hp = Math.min(s.hp, this.p.hp + 40);
  }
  fire() {
    const w = item(this.char.eq[0]), p = this.p, s = this.stats(); if (!w || p.st.stunned > 0) return;
    if (this.mlFire()) return; // fishing: the rod casts instead of the weapon
    const ang = this.aimAngle(), bz = p.st.berserk > 0, m = this.fm || (this.fm = {}); m.dmg = 1; m.rate = 1; m.pierce = w.pierce; m.range = 1; m.ap = false;
    this.hook('onFirePre', m, w); this.clsFire(m); const EN = this.en(); m.dmg *= (1 + EN.wdmg) * (p.st.damaging > 0 ? 1.25 : 1); m.rate *= 1 + EN.wrate; m.range *= (1 + EN.wlife) * (1 + EN.wspd);
    const base = (0.5 + (s.atk + this.dyn.atk) / 50) * (bz ? 1.3 : 1) * (p.st.weak > 0 ? 0.5 : 1) * m.dmg * this.dyn.dmg;
    for (let i = 0; i < w.shots; i++) {
      const a = ang + (w.shots > 1 ? (i - (w.shots - 1) / 2) * (w.spread * Math.PI) / 180 : 0);
      const sh = this.playerShot(a, rand(w.dmg[0], w.dmg[1]) * base, w.spd * (1 + EN.wspd), w.range * m.range, m.pierce, w.color, w.shape, w.id); if (w.wave) sh.wave = true; if (m.ap) sh.ap = true;
    }
    this.hook('onFire', ang, w); this.enShoot(ang); p.recoil = 1;
    sfx('shoot', w.wt); p.fireCd = 1 / (w.rate * (1.5 + 6.5 * (s.dex / 75)) * (bz ? 1.5 : 1) * (p.st.dazed > 0 ? 0.5 : 1) * m.rate * this.dyn.rate); p.face = this.mouse.x < innerWidth / 2 ? -1 : 1;
  }
  /** The MP the equipped ability costs right now (gear like the Twilight Gemstone and passives included). */
  abMp() { const a = item(this.char.eq[1]); if (!a) return 0; const n = Math.round(a.mp * this.dyn.mp * this.md().mpCost * (1 - this.en().mpcost)); return this.cls === 'wizard' ? Math.round(n * 0.85) : n; }
  ability() {
    if (this.mlAbility()) return;
    const a = item(this.char.eq[1]), p = this.p, s = this.stats(), cost0 = a ? Math.round(a.mp * this.dyn.mp * this.md().mpCost * (1 - this.en().mpcost)) : 0; if (!a || p.abCd > 0 || p.mp < cost0 || p.st.quiet > 0) return; const cost = this.clsCost(cost0);
    const pw = a.power * (1 + this.en().statmod), atk = (0.5 + (s.atk + this.dyn.atk) / 50) * (p.st.weak > 0 ? 0.5 : 1), T = a.tier, uab = this.getUx().find((u) => u.it.kind === 'ability'), rep = !!(uab && uab.h.replace), ang = this.aimAngle();
    p.mp -= cost; p.abCd = a.cd; sfx('ability');
    const tg = this.cursorTarget(rep ? 9 : a.ab === 'skull' ? 6 : 9);
    if (!rep) switch (a.ab) {
      case 'quiver': for (let i = 0; i < 5 + Math.floor(T / 2); i++) { const n = 5 + Math.floor(T / 2); this.playerShot(ang + (i - (n - 1) / 2) * 0.12, 45 * pw * atk, 20, 10, 99, '#ffe27a', 'arrow'); } break;
      case 'spell': { const n = 12 + T * 2; for (let i = 0; i < n; i++) { const an = (i / n) * 6.283; this.addShot(tg.x, tg.y, Math.cos(an) * 11, Math.sin(an) * 11, an, 70 * pw * atk, 6 / 11, 2, '#ff7a3a', 'orb'); } this.burst(tg.x, tg.y, '#ff7a3a', 24, 5); break; }
      case 'shield': p.st.armored = 4 + T * 0.5; p.st.speedy = 3; this.burst(p.x, p.y, '#cfd8e3', 14, 3); break;
      case 'tome': NEG.forEach((k) => { p.st[k] = 0; }); p.hp = Math.min(s.hp, p.hp + 70 * pw); p.st.healing = 3; this.text(p.x, p.y - 1, `+${Math.round(70 * pw)}`, '#6fcf6f'); this.burst(p.x, p.y, '#6fcf6f', 16, 3); break;
      case 'cloak': p.st.invis = 4 + T * 0.5; this.burst(p.x, p.y, '#9b8cd6', 14, 3); break;
      case 'rune': p.st.berserk = 5 + T; this.burst(p.x, p.y, '#ff6b6b', 14, 4); break;
      case 'helm': p.st.berserk = Math.max(p.st.berserk, 4 + T * 0.6); p.st.speedy = Math.max(p.st.speedy, 3); this.burst(p.x, p.y, '#ff8a5a', 18, 4); break;
      case 'skull': this.enemies.forEach((e) => { if (Math.hypot(e.x - tg.x, e.y - tg.y) < 3) { this.damageEnemy(e, 90 * pw * atk); p.hp = Math.min(s.hp, p.hp + 12 * pw); } }); this.burst(tg.x, tg.y, '#c46cff', 26, 4); break;
      default: this.clsAbility(a, { p, s, pw, atk, T, ang, tg }); break;
    }
    this.clsAfterAbility(); this.hook('onAbility', a, tg); this.enAbility();
  }
  nexusKey() { if (this.area.type !== 'nexus' && !this.dead) this.enter('nexus'); }

  /* ----- main update ----- */
  moveBody(o, dx, dy, r) {
    if (!this.solid(o.x + dx + Math.sign(dx) * r, o.y - r * 0.6) && !this.solid(o.x + dx + Math.sign(dx) * r, o.y + r * 0.6)) o.x += dx;
    if (!this.solid(o.x - r * 0.6, o.y + dy + Math.sign(dy) * r) && !this.solid(o.x + r * 0.6, o.y + dy + Math.sign(dy) * r)) o.y += dy;
  }
  /** Enemy bullet from any position. Options: life, col, turn (homing rate), ap, wave, st, src. */
  bullet(x, y, ang, spd, dmg, o = {}) {
    const M = this.md(), sh = this._shooter, hell = this.area?.type === 'dungeon'; dmg *= (sh && isBoss(sh.def) ? M.bossDmg : M.minDmg) * (hell ? HELL.dmg : 1); if (sh) sh.atkT = 0.14;
    const b = this.take('eshot', () => ({})), c = Math.cos(ang), sn = Math.sin(ang);
    b.x = x; b.y = y; b.ox = x; b.oy = y; b.dx = c; b.dy = sn; b.spd = spd; b.age = 0; b.vx = c * spd; b.vy = sn * spd; b.dmg = dmg;
    const mv = this._mv; b.life = o.life || 5; b.col = (mv && mv.col) || o.col || '#ff6a6a'; b.src = o.src || this._src || 'a bullet'; b.ap = o.ap; b.wave = o.wave; b.st = o.st ?? (mv && mv.st); b.turn = o.turn; b.m = o.m || null; b.ghost = !!o.ghost; b.leech = o.leech || null; b.rot = o.rot || 0;
    b.sz = o.sz ?? (mv && mv.sz) ?? 1; b.look = o.look ?? (mv && mv.look); b.white = !!o.white; b.bounce = o.bounce || 0; b.hr = Math.max(0.05, (hell ? HELL.hit : 0.2) + (hell ? 0.15 : 0.17) * (b.sz - 1)) ** 2; b.grazed = false; this.eshots.push(b);
  }
  eshot(e, ang, pat) {
    const realm = this.area.type === 'realm', k = realm && !e.def.boss ? 0.85 : 1, st = realm && !(e.def.boss || e.def.piece || e.def.nest || e.region || e.cap || e.addOwner || e.def.id === 'obelisk' || e.def.id === 'crystal') ? undefined : pat.st;
    this.bullet(e.x, e.y, ang, pat.spd * k, pat.dmg, { life: (pat.range || 12) / (pat.spd * k), col: pat.look === 'cannon' ? '#2a2a30' : e.def.pal[0], src: e.def.name, ap: pat.ap, wave: pat.wave, st, sz: pat.sz, look: pat.look }); }
  tele(o) { this.teles.push({ ...o, max: o.t }); }
  /** A bullet brushed past without hitting: refund a little MP and count it. */
  graze(b) { const p = this.p; this.grazes = (this.grazes || 0) + 1; this.hook('onGraze', b); p.mp = Math.min(this.stats().mp, p.mp + HELL.grazeMp); if (this.fx.length < 300) this.addFx(p.x + (b.x - p.x) * 0.5, p.y + (b.y - p.y) * 0.5, (b.x - p.x) * 2, (b.y - p.y) * 2, 0.25, '#ffffff', 3); if (this.grazes % 25 === 0) this.text(p.x, p.y - 1.2, `Graze ×${this.grazes}`, '#e8f0ff'); }
  hazard(x, y, r, t, o = {}) { this.hazards.push({ x, y, r, t, max: t, ...o }); }
  /** Run a boss's scripted phase: a looping list of telegraphed moves (see bosses.js). */
  runScript(e, def, dt, p) {
    const S = e.sc || (e.sc = { ph: -1, i: 0, t: 0, g: 0, a: 0, acc: 0, begun: false, go: false }), ratio = e.hp / e.max; let ph = 0;
    for (let k = 0; k < def.script.length; k++) if (ratio <= def.script[k].below) ph = k;
    if (S.ph > ph) ph = S.ph; // phases only move forward, even if the boss is healed
    if (ph !== S.ph) { const first = S.ph < 0, PH = def.script[ph]; S.ph = ph; S.i = 0; S.begun = false; if (!first) this.burst(e.x, e.y, def.pal[0], 30, 6); if (PH.say) this.taunt(e, pick(PH.say)); if (PH.armor) e.defMul = PH.armor; if (PH.cannons) e.cannons = true; if (PH.circle) e.mastR = PH.circle; if (PH.nova) { e.shieldAdds = false; e.redT = 0.9; e.novaT = 0.9; } }
    const moves = (this.area.type === 'dungeon' && def.script[ph].hell) || def.script[ph].moves, mv = moves[S.i], M = MOVES[mv.k]; this._src = def.name;
    if (!S.begun) { S.begun = true; S.t = 0; S.g = 0; S.acc = 0; S.a = rand(0, 6.283); S.go = false; S.started = false; S.wt = 0; S.pos = mv.pos || POS[mv.k] || 'kite'; S.wait = S.pos === 'center' && !!e.home && Math.hypot(e.x - e.home.x, e.y - e.home.y) > 0.8; }
    if (S.wait) { // bullet-hell patterns are cast from the middle of the arena: walk there first
      S.wt += dt; e.ai = 'turret'; const dx = e.home.x - e.x, dy = e.home.y - e.y, dd = Math.hypot(dx, dy), st = Math.min(dd, Math.max(def.spd * 2.5, 5) * dt);
      if (dd <= 0.8 || S.wt > 3) S.wait = false; else { this.moveBody(e, (dx / dd) * st, (dy / dd) * st, 0.45); return; }
    }
    this._mv = mv;
    if (!S.started) { S.started = true; e.ai = { center: 'turret', chase: 'chase', retreat: 'retreat', dash: 'turret', mast: 'mast' }[S.pos] || 'orbit'; if (M.begin) M.begin(this, e, mv, S, p); }
    S.t += dt; if (M.tick) M.tick(this, e, mv, S, dt, p);
    this._mv = null; if (e.cannons) this.shipCannons(e, dt);
    if (S.t >= moveEnd(mv)) { S.i = (S.i + 1) % moves.length; S.begun = false; }
  }
  /** A Mini Megamoth for Mama Megamoth: ring = circles her at that radius; chase = hunts you; heal = HP/s it gives her. */
  mothling(e, o) {
    if (this.enemies.filter((x) => x.mom === e && !x.dead).length >= 14) return null;
    const an = o.ang ?? rand(0, 6.283), r = o.ring || 2.2, m = this.spawnEnemy('minimegamoth', e.x + Math.cos(an) * r, e.y + Math.sin(an) * r); m.x = e.x + Math.cos(an) * r; m.y = e.y + Math.sin(an) * r;
    m.mom = e; m.aggro = true; m.heal = o.heal || 0; m.swarm = !!o.swarm; if (o.ring) { m.ai = 'escort'; m.er = o.ring; m.ea = an; } else if (o.chase) m.ai = 'chase';
    this.burst(m.x, m.y, '#c8a8ff', 8, 3); return m;
  }
  /** Mama Megamoth's unavoidable nova: everyone in the arena is stunned (cannot shoot) for a moment. */
  mothNova(e) {
    const p = this.p; this.burst(e.x, e.y, '#e0c8ff', 50, 9); this.teles.push({ ring: true, x: e.x, y: e.y, r: 14, t: 0.5, max: 0.5, col: '224,200,255' }); this.shake = Math.max(this.shake, 0.3);
    if (Math.hypot(p.x - e.x, p.y - e.y) < 16) this.applyStatus('stunned', 2.5);
  }
  /** A boss says something: a speech bubble over its head for a few seconds. */
  taunt(e, txt) { e.talk = { txt, t: 3.2 }; }
  /** The pirate ship's deck cannons fire heavy cannonballs down the length of the ship in their lanes, staggered. */
  shipCannons(e, dt) {
    for (const c of this.area.cannons || []) { c.cd = (c.cd ?? c.off) - dt; if (c.cd > 0) continue; c.cd = 2.6; c.firedAt = this.t; this.bullet(c.x + Math.cos(c.dir) * 0.8, c.y, c.dir, 6.5, 36, { col: '#2a2a30', life: c.len / 6.5, sz: 2, look: 'cannon', src: 'a ship cannon' }); }
  }
  /** A boss dash: moves fast along a fixed line, hurting on contact and shedding side bullets. */
  dashTick(e, dt) {
    const d = e.dash, p = this.p; d.t -= dt; this.moveBody(e, Math.cos(d.ang) * d.spd * dt, Math.sin(d.ang) * d.spd * dt, 0.45);
    if (!e.dashHit && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < (e.def.r + 0.35) ** 2) { e.dashHit = true; this.hitPlayer(d.dmg || e.def.dmg, e.def.name); }
    if (d.trail) { d.tr = (d.tr || 0) - dt; if (d.tr <= 0) { d.tr = 0.12; for (const sg of [-1, 1]) this.bullet(e.x, e.y, d.ang + (sg * Math.PI) / 2, 3, d.trail, { col: e.def.pal[0], life: 2, src: e.def.name }); } }
    if (d.t <= 0) { e.dash = undefined; e.dashHit = false; }
    return true;
  }
  update(dt) {
    if (this.dead) return; dt = Math.min(Math.max(dt, 0), 0.05); if (this.area.type === 'dungeon') this.updateEncounters(dt); this.t += dt; this.lookOff += ((this.lookUp || this.area.scp ? innerHeight * 0.2 : 0) - this.lookOff) * Math.min(1, dt * 8); if (this.shake > 0) this.shake -= dt; if (this.flash > 0) this.flash -= dt;
    this.sparkT = (this.sparkT || 0) - dt; if (this.sparkT <= 0) { this.sparkT = 0.12; for (const b of this.bags) if (b.unique && Math.abs(b.x - this.p.x) < 20 && Math.abs(b.y - this.p.y) < 14) this.addFx(b.x + rand(-0.4, 0.4), b.y + rand(-0.3, 0.1), rand(-0.2, 0.2), -rand(1.2, 2.2), rand(0.6, 1), Math.random() < 0.5 ? '#ffffff' : '#ffe9a8', rand(2, 4)); }
    this.dyn.def = 0; this.dyn.atk = 0; this.dyn.dmg = 1; this.dyn.rate = 1; this.dyn.spd = 1; this.dyn.mp = 1; for (const k in this.pb) if (this.pb[k] > 0) this.pb[k] -= dt;
    this.hook('tick', dt); this.clsTick(dt); this.trTick(dt); this.updateZones(dt); this.mlTick(dt); this.prTick(dt); this.dlTick(dt);
    const p = this.p, st = p.st, s = this.stats(), a = this.area, k = this.keys;
    // player movement
    let mx = (k.has('d') ? 1 : 0) - (k.has('a') ? 1 : 0), my = (k.has('s') ? 1 : 0) - (k.has('w') ? 1 : 0);
    if (k.has('rotl')) this.cam += 2 * dt; if (k.has('c')) this.cam -= 2 * dt;
    if (st.confused > 0) { mx = -mx; my = -my; } if (st.paralyzed > 0) { mx = 0; my = 0; }
    p.moving = !!(mx || my);
    if (mx || my) {
      const l = Math.hypot(mx, my), sp = (4 + 5.6 * (s.spd / 75)) * (st.speedy > 0 ? 1.5 : 1) * (st.slowed > 0 ? 0.5 : 1) * this.dyn.spd * (this.tileAt(p.x, p.y) === 5 ? ROAD_SPEED : this.tileAt(p.x, p.y) === 2 ? WATER_SPEED : 1) * (this.focus ? HELL.focus : 1) * this.pzSpeed() * this.tzSpeed(), c = Math.cos(this.cam), sn = Math.sin(this.cam);
      const wx = (mx * c + my * sn) / l, wy = (-mx * sn + my * c) / l; this.moveBody(p, wx * sp * dt, wy * sp * dt, 0.3); p.vel = sp;
    } else p.vel = 0;
    this.pzTick(dt); this.tzTick(dt); this.domTick(dt); this.gosTick(dt); this.scTick(dt); this.scFxTick(dt);
    for (let i = 0; i < this.stKeys.length; i++) { const k = this.stKeys[i]; if (st[k] > 0) st[k] -= dt; }
    if (st.bleeding > 0) p.hp = Math.max(1, p.hp - 6 * dt);
    else if (st.sick <= 0) p.hp = Math.min(s.hp, p.hp + (1 + 0.24 * (s.vit + (this.vitBoost || 0))) * dt * (st.healing > 0 ? 3 : 1) * (st.incombat > 0 ? 0.5 : 1) * this.md().heal);
    if (st.drought <= 0) p.mp = Math.min(s.mp, p.mp + (0.5 + 0.06 * s.wis) * dt * this.md().mana * (st.energized > 0 ? 3 : 1));
    this.enTick(dt); p.fireCd -= dt; p.abCd -= dt; p.hurt -= dt;
    if ((this.mouse.down || this.autofire) && p.fireCd <= 0 && !this.chatOpen) this.fire();
    // shots (spatial grid: each shot only tests enemies in the 3x3 cells around it)
    this.buildGrid();
    for (const b of this.shots) {
      if (b.vg && dt > 0) this.vigorStep(b, dt);
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if (b.wave) { b.age += dt; const sp = Math.hypot(b.vx, b.vy) || 1, w = Math.cos(b.age * 24) * 3.2 * dt; b.x += (-b.vy / sp) * w; b.y += (b.vx / sp) * w; } if (!b.ghost && this.solid(b.x, b.y)) { b.life = 0; if (this.area.secret) this.trHitWall(b.x, b.y); }
      const cx = Math.floor(b.x / 4), cy = Math.floor(b.y / 4);
      for (let gx = cx - 1; gx <= cx + 1 && b.life > 0; gx++) for (let gy = cy - 1; gy <= cy + 1 && b.life > 0; gy++) {
        const cell = this.grid.get((gx + 1) * 4096 + gy + 1); if (!cell) continue;
        for (let i = 0; i < cell.length && b.life > 0; i++) {
          const e = cell[i]; if (e.dead || b.hit.includes(e) || (e.x - b.x) * (e.x - b.x) + (e.y - b.y) * (e.y - b.y) > (e.def.r + 0.2) * (e.def.r + 0.2)) continue;
          b.hit.push(e); const dd = this.damageEnemy(e, b.dmg * this.clsHitMul(e), false, b.ap); if (b.para && !e.def.stunImmune) e.para = Math.max(e.para || 0, b.para); this.hook('onHit', e, dd, b); this.clsHit(e, dd, b);
          if (this.cls === 'pyromancer' && !e.dead) e.burn = Math.max(e.burn || 0, 2);
          if (--b.pierce <= 0) b.life = 0;
        }
      }
    }
    for (const b of this.shots) if (b.life <= 0 && b.boom) this.explode(b.x, b.y, b.boom.r, b.boom.d, b.col);
    sweep(this.shots, (b) => b.life > 0, this.pools.shot);
    const hell = this.area.type === 'dungeon';
    for (const b of this.eshots) {
      b.age += dt; b.life -= dt;
      if (b.m) this.mlMove(b, dt); else {
      if (b.turn) { const a0 = Math.atan2(b.vy, b.vx), tg = Math.atan2(p.y - b.y, p.x - b.x), m = b.turn * dt; let df = wrapAng(tg - a0); df = df > m ? m : df < -m ? -m : df; b.vx = Math.cos(a0 + df) * b.spd; b.vy = Math.sin(a0 + df) * b.spd; }
      if (b.wave) { const w = Math.sin(b.age * 7) * 0.8; b.x = b.ox + b.dx * b.spd * b.age - b.dy * w; b.y = b.oy + b.dy * b.spd * b.age + b.dx * w; } else { b.x += b.vx * dt; b.y += b.vy * dt; } }
      if (hell && !b.grazed) { const d2 = (b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y); if (d2 < (HELL.graze + 0.15 * ((b.sz || 1) - 1)) ** 2 && d2 >= (b.hr || 0.04)) { b.grazed = true; this.graze(b); } }
      if (!b.ghost && this.solid(b.x, b.y)) b.life = 0;
      else if ((b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < (b.hr || 0.04)) { b.life = 0; this.hitPlayer(b.dmg, b.src, b.ap); if (b.st) this.applyStatus(b.st[0], b.st[1]); if (b.leech && !b.leech.dead) b.leech.hp = Math.min(b.leech.max, b.leech.hp + b.dmg * 2); }
    }
    sweep(this.eshots, (b) => b.life > 0, this.pools.eshot);
    // enemies
    { const dc = this.decoy; for (const e of this.enemies) this.updateEnemy(e, dt, dc && !e.def.boss && !e.add && !e.def.keeper && (e.x - dc.x) ** 2 + (e.y - dc.y) ** 2 < 144 ? dc : p); this._shooter = null; }
    this.sweepEnemies();
    // realm respawns
    if (a.type === 'realm') {
      this.spawnT -= dt;
      if (this.spawnT <= 0) { this.spawnT = 2; if (this.enemies.length < 220) { const far = Math.max(28, Math.hypot(innerWidth, innerHeight) / 2 / TS + 8), sp = this.openSpot(p, far, far + 18); if (sp && !this.recentlyCleared(sp.x, sp.y)) { const z = this.zoneAt(sp.x, sp.y); if (z >= 0 && !(z === 4 && Math.hypot(sp.x - a.W / 2, sp.y - a.H / 2) < 3)) this.spawnEnemy(pick(this.poolAt(sp.x, sp.y)), sp.x, sp.y); } } }
      this.bossQueue.forEach((b) => { b.t -= dt; if (b.t <= 0) { const r = this.regions[b.rid]; if (r) { const sp = r.sp?.[b.id] || (SETPIECES[b.id] ? null : this.spotInRegion(r)); if (sp) this.spawnSetPiece(b.id, sp.x, sp.y, r); } b.done = true; } });
      this.bossQueue = this.bossQueue.filter((b) => !b.done);
    }
    // bags / portals
    this.bags.forEach((b) => { b.t -= dt; }); this.bags = this.bags.filter((b) => b.t > 0 && b.items.some(Boolean));
    for (let i = 0; i < this.bags.length; i++) for (let j = i + 1; j < this.bags.length; j++) { // bags that can't merge are shoved apart so each stays reachable
      const A1 = this.bags[i], B1 = this.bags[j], dx = B1.x - A1.x, dy = B1.y - A1.y, d = Math.hypot(dx, dy); if (d >= 0.95) continue;
      const nx = d > 1e-3 ? dx / d : Math.cos(i + j), ny = d > 1e-3 ? dy / d : Math.sin(i + j), m = Math.min(0.95 - d, dt * 4) / 2;
      if (!this.solid(B1.x + nx * m, B1.y + ny * m)) { B1.x += nx * m; B1.y += ny * m; } if (!this.solid(A1.x - nx * m, A1.y - ny * m)) { A1.x -= nx * m; A1.y -= ny * m; }
    }
    this.portals.forEach((q) => { q.t -= dt; if (q.kind === 'dungeon' && q.t <= 15 && !q.warned) { q.warned = true; this.say(`The ${DUNGEONS[q.d].name} portal is fading!`, '#ff8a8a'); } }); this.portals = this.portals.filter((q) => q.t > 0);
    let nb = null, nd = 1.6; for (const b of this.bags) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < nd) { nd = d; nb = b; } }
    if (nb !== this.nearBag) { this.nearBag = nb; this.ui(); }
    // interaction prompt
    this.nearObj = null; this.nearPortal = null; this.prompt = null;
    if (this.panel && a.objects) { const po = a.objects.find((o) => o.k === this.panel); if (po && Math.hypot(po.x - p.x, po.y - p.y) > 3.4) { this.panel = null; hideTipSafe(); this.ui(); } } // walking away from a Nexus station closes its window
    for (const o of a.objects || []) if (o.heal) this.fountain(o, dt); else if (!o.deco && Math.hypot(o.x - p.x, o.y - p.y) < 2.4) { this.nearObj = o; this.prompt = `F: ${o.k === 'portal' ? 'Enter the Realm' : 'Open ' + o.label}`; }
    this.mlPrompt(); this.prPrompt(); this.dlPrompt();
    for (const q of this.portals) if (Math.hypot(q.x - p.x, q.y - p.y) < 1.3) { this.nearPortal = q; this.prompt = q.kind === 'nexus' ? (this.stash && this.area.type === 'dungeon' ? 'F: Return to the realm' : 'F: Leave to Nexus') : q.kind === 'shrine' ? 'F: Pray at the shrine' : `F: Enter ${DUNGEONS[q.d].name}${q.mod ? ` [${q.mod.tier}, ${q.mod.ids.length} mod${q.mod.ids.length > 1 ? 's' : ''}]` : ' [no mods]'}`; }
    // pet
    this.updatePet(dt);
    this.updateEvents(dt);
    // particles
    this.fx.forEach((f) => { f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt; }); sweep(this.fx, (f) => f.life > 0, this.pools.fx);
    this.texts.forEach((x) => { x.y -= dt * 1.2; x.life -= dt; }); sweep(this.texts, (x) => x.life > 0, this.pools.text);
    if (this.corpses.length) { for (const c of this.corpses) c.t -= dt; this.corpses = this.corpses.filter((c) => c.t > 0); }
    this.p.recoil = Math.max(0, (this.p.recoil || 0) - dt * 8);
    this.saveT += dt; if (this.saveT > 4) { this.saveT = 0; this.persist(); }
    this.uiT += dt; if (this.uiT > 0.125) { this.uiT = 0; this.ui(); }
  }
  updateEnemy(e, dt, p) {
    this._shooter = e;
    const def = e.def, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 0.001, ang = Math.atan2(dy, dx);
    e.t += dt; e.flash -= dt; e.hitCd -= dt;
    e.age = (e.age ?? 1) + dt; if (e.atkT > 0) e.atkT -= dt;
    if (e.talk) { e.talk.t -= dt; if (e.talk.t <= 0) e.talk = null; } if (e.redT > 0) e.redT -= dt; if (e.armorT > 0) e.armorT -= dt; if (def.stunImmune) e.stun = 0; if (e.para > 0) e.para -= dt;
    if (e.novaT > 0) { e.novaT -= dt; if (e.novaT <= 0) this.mothNova(e); }
    if (def.dust && e.aggro) { e.dustT = (e.dustT || 0) - dt; const mv = Math.hypot(e.x - (e.lx ?? e.x), e.y - (e.ly ?? e.y)); if (e.dustT <= 0 && (mv > 0.45 || e.lx === undefined)) { e.dustT = 0.16; e.lx = e.x; e.ly = e.y; this.bullet(e.x, e.y + 0.2, 0, 0, 8, { st: ['stunned', 1.2], look: 'dust', life: 3.2, sz: 1.5, col: '#c8a8ff', src: 'moth dust' }); } }
    if (e.mom && e.heal && !e.mom.dead) e.mom.hp = Math.min(e.mom.max, e.mom.hp + e.heal * dt);
    if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) + dt; if (e.bt >= 0.5) { e.bt = 0; this.damageEnemy(e, 18, true); } if (e.dead) return; }
    if (e.slow > 0) e.slow -= dt;
    if (e.curse > 0) e.curse -= dt; if (e.mourn > 0) e.mourn -= dt; if (e.ember > 0) e.ember -= dt;
    if (e.oathT > 0) { e.oathT -= dt; if (e.oathT <= 0) e.oath = 0; } if (e.rimeT > 0) { e.rimeT -= dt; if (e.rimeT <= 0) e.rime = 0; } if (e.hexT > 0) { e.hexT -= dt; if (e.hexT <= 0) e.hex = 0; }
    if (e.dots && e.dots.length) {
      let tot = 0; for (let i = e.dots.length - 1; i >= 0; i--) { const q = e.dots[i]; q.t -= dt; tot += q.dps * dt; if (q.t <= 0) e.dots.splice(i, 1); }
      e.dacc = (e.dacc || 0) + tot; if (e.dacc >= 10) { this.damageEnemy(e, e.dacc, true, true); e.dacc = 0; } if (e.dead) return;
    }
    if (e.stun > 0) { e.stun -= dt; return; }
    if (e.add) { this.addTick(e, dt, p); return; }
    if (def.brain && def.brain(this, e, dt, p, d, ang)) return;
    if (d > 48) return; // enemies far outside the view are frozen
    if (def.nest) {
      e.kids = (e.kids || []).filter((k) => !k.dead); e.sp = (e.sp ?? 3) - dt;
      if (d < 28 && e.sp <= 0 && e.kids.length < 3 && this.enemies.length < 600) { e.sp = 6; const s = this.openSpot(e, 1, 2.5); if (s) { const k = this.spawnEnemy(pick(e.pool || this.poolAt(e.x, e.y)), s.x, s.y); k.aggro = true; k.parent = e; e.kids.push(k); } }
      return;
    }
    if (e.dash && this.dashTick(e, dt)) return;
    let sees = p.st.invis > 0 ? d < 2.5 : d < (def.boss ? 15 : def.range + 1);
    if (e.lair && p === this.p) { const L = e.lair; sees = (p.x > L.x + 0.5 && p.x < L.x + L.w - 0.5 && p.y > L.y + 0.5 && p.y < L.y + L.h - 0.5) || d < 7; } // bosses wake when you enter their room or come close
    if (sees) { e.aggro = true; e.lost = 0; } else if (e.aggro && !e.lair) { e.lost = (e.lost || 0) + dt; if (d > 24 || (e.lost > 2.5 && d > (def.boss ? 18 : Math.max(12, def.range + 4)))) e.aggro = false; } // out of sight long enough and far enough: it gives up the chase
    let vx = 0, vy = 0, sp = def.spd * (e.slow > 0 ? 0.5 : 1);
    if (!e.aggro) { if (def.ai !== 'turret') { vx = Math.cos(e.wa) * 0.4; vy = Math.sin(e.wa) * 0.4; if (Math.random() < dt * 0.5) e.wa = rand(0, 6.28); } }
    else switch (e.ai || def.ai) {
      case 'chase': if (d > 0.7) { vx = Math.cos(ang) * sp; vy = Math.sin(ang) * sp; } break;
      case 'escort': { const h = e.mom && !e.mom.dead ? e.mom : null; if (!h) { e.ai = 'chase'; break; } e.ea = (e.ea ?? 0) + 1.6 * dt; const tx = h.x + Math.cos(e.ea) * e.er, ty = h.y + Math.sin(e.ea) * e.er, gx = tx - e.x, gy = ty - e.y, gd = Math.hypot(gx, gy) || 1, v = Math.min(sp * 1.8, gd * 8); vx = (gx / gd) * v; vy = (gy / gd) * v; break; } // circle the mother moth
      case 'mast': { const h = e.home || e, R = e.mastR || 4; e.ma = (e.ma ?? Math.atan2(e.y - h.y, e.x - h.x)) + ((sp * 1.1) / R) * dt * e.dir; const tx = h.x + Math.cos(e.ma) * R, ty = h.y + Math.sin(e.ma) * R * 0.55, gx = tx - e.x, gy = ty - e.y, gd = Math.hypot(gx, gy) || 1, v = Math.min(sp * 1.6, gd * 6); vx = (gx / gd) * v; vy = (gy / gd) * v; break; } // circle the ship's mast
      case 'wander': vx = Math.cos(e.wa) * sp * 0.6; vy = Math.sin(e.wa) * sp * 0.6; if (Math.random() < dt) e.wa = rand(0, 6.28); if (d < 5) { vx = Math.cos(ang) * sp * 0.8; vy = Math.sin(ang) * sp * 0.8; } break;
      case 'orbit': { const want = def.boss ? 6 : 4.8; if (Math.random() < dt * 0.3) e.dir *= -1; const rad = d > want + 1 ? 1 : d < want - 1 ? -1 : 0; const pa = ang + Math.PI / 2 * e.dir; vx = Math.cos(ang) * sp * rad + Math.cos(pa) * sp * 0.7; vy = Math.sin(ang) * sp * rad + Math.sin(pa) * sp * 0.7; break; }
      case 'charge': e.st -= dt;
        if (e.state === 'approach') { vx = Math.cos(ang) * sp * 0.7; vy = Math.sin(ang) * sp * 0.7; if (d < 6) { e.state = 'wind'; e.st = 0.5; e.ca = ang; } }
        else if (e.state === 'wind') { if (e.st <= 0) { e.state = 'dash'; e.st = 0.6; } }
        else if (e.state === 'dash') { vx = Math.cos(e.ca) * sp * 3; vy = Math.sin(e.ca) * sp * 3; if (e.st <= 0) { e.state = 'rest'; e.st = 0.9; } }
        else if (e.st <= 0) e.state = 'approach'; break;
      case 'flee': e.life = (e.life ?? 75) - dt; if (e.life <= 0) { e.dead = true; this.say('The Loot Imp escaped!', '#aaa'); return; }
        if (d < 16) { vx = -Math.cos(ang) * sp * 1.1; vy = -Math.sin(ang) * sp * 1.1; } else { vx = Math.cos(e.wa) * sp * 0.5; vy = Math.sin(e.wa) * sp * 0.5; } break;
      case 'retreat': { const pa = ang + (Math.PI / 2) * e.dir; if (d < 8) { vx = -Math.cos(ang) * sp + Math.cos(pa) * sp * 0.5; vy = -Math.sin(ang) * sp + Math.sin(pa) * sp * 0.5; } else { vx = Math.cos(pa) * sp * 0.6; vy = Math.sin(pa) * sp * 0.6; } break; }
      default: break; // turret
    }
    if (e.home && (vx || vy)) { const hx = e.home.x - e.x, hy = e.home.y - e.y, hd = Math.hypot(hx, hy); if (hd > 7) { vx += (hx / hd) * sp * 1.5; vy += (hy / hd) * sp * 1.5; } } // stay in the arena
    if (e.para > 0) { vx = 0; vy = 0; } // paralyzed: cannot move
    if (vx || vy) { if (!e.aggro && this.area.safe && this.safeAt(e.x + vx * dt, e.y + vy * dt, 0.5)) e.wa += Math.PI; else this.moveBody(e, vx * dt, vy * dt, 0.3); } // idle monsters turn back at plaza edges
    let pats = def.shoot;
    if (def.script) { if (e.aggro) this.runScript(e, def, dt * this.md().rate, p); pats = []; } else if (def.phases) {
      let idx = 0; const ratio = e.hp / e.max; def.phases.forEach((ph, i) => { if (ratio <= ph.below) idx = i; });
      if (idx !== (e.phase ?? 0)) { e.phase = idx; e.cd.length = 0; def.phases[idx].shoot.forEach(() => e.cd.push(rand(0.8, 1.6))); this.burst(e.x, e.y, def.pal[0], 30, 6); }
      pats = def.phases[idx].shoot;
    }
    const hellOn = this.area.type === 'dungeon';
    if (e.aggro) pats.forEach((pat0, i) => {
      const pat = hellOn && pat0.k !== 'summon' ? hellPat(pat0) : pat0;
      e.cd[i] -= dt; if (e.cd[i] > 0 || d > (pat.range || 10)) return; e.cd[i] = (pat.cd * rand(0.9, 1.1) * (this.area.type === 'realm' && !def.boss ? 1.35 : 1)) / this.md().rate;
      if (pat.k === 'aim') for (let j = 0; j < pat.n; j++) this.eshot(e, ang + (pat.n > 1 ? (j / (pat.n - 1) - 0.5) * (pat.spread * Math.PI) / 180 : 0), pat);
      else if (pat.k === 'ring') { const o = rand(0, 6.28); for (let j = 0; j < pat.n; j++) this.eshot(e, o + (j / pat.n) * 6.283, pat); }
      else if (pat.k === 'spiral') { e.spiral += 0.37; for (let j = 0; j < pat.n; j++) this.eshot(e, e.spiral + (j / pat.n) * 6.283, pat); }
      else if (pat.k === 'summon') this.callAdds(e, { e: pat.e, form: 'ring', n: Math.min(4, pat.n), r: 4.5, fire: 'aim', every: 1.6, spd: 6, dmg: Math.round(def.dmg * 0.6), hp: Math.round(ENEMIES[pat.e].hp * 1.5), life: 12, wind: 1 });
    });
    if (e.empowered && e.aggro) { e.ecd = (e.ecd ?? 2) - dt; if (e.ecd <= 0) { e.ecd = 3; const o = rand(0, 6.28); for (let j = 0; j < 12; j++) this.eshot(e, o + (j / 12) * 6.283, { spd: 6, dmg: Math.round((def.shoot[0]?.dmg || 40) * 0.8), range: 12, wave: true }); } }
    if (p === this.p && d < def.r + 0.3 && e.hitCd <= 0 && def.dmg) { e.hitCd = 0.7; this.hitPlayer(def.dmg * (isBoss(def) ? this.md().bossDmg : this.md().minDmg), def.name); }
  }
  /**
   * Pets follow your path (a breadcrumb trail) about PET_FOLLOW tiles behind while you move, steering smoothly, and
   * settle PET_SIT tiles behind you once you stop. Savage pets break off to hunt nearby enemies. Abilities scale with the pet's level (see PET_ABILITIES).
   */
  updatePet(dt) {
    const pet = this.pet, p = this.p; if (!pet || p.st.petstasis > 0) return; // Pet Stasis: the pet freezes in place
    const d = pet.d, L = d.lvl, s = this.stats(), has = (k) => d.ab.includes(k), A = (k) => PET_ABILITIES[k].at(L);
    for (const k in pet.cd) pet.cd[k] -= dt;
    // movement: a smooth follower. It aims at a point on your path a little way behind you (closer once you stop) and
    // steers there with eased acceleration, so it speeds up, glides along your route and settles instead of moving at a
    // fixed rate or snapping into place.
    const tr = pet.trail, last = tr[tr.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 0.2) { tr.push({ x: p.x, y: p.y }); if (tr.length > 200) tr.shift(); }
    if (Math.hypot(pet.x - p.x, pet.y - p.y) > 16) { pet.x = p.x; pet.y = p.y; tr.length = 0; pet.hunt = null; pet.vx = pet.vy = 0; }
    pet.vx ??= 0; pet.vy ??= 0;
    let hunt = null, tx = pet.x, ty = pet.y, maxS = 6;
    if (has('savage')) {
      const v = A('savage'); if (pet.hunt && (pet.hunt.dead || Math.hypot(pet.hunt.x - p.x, pet.hunt.y - p.y) > v.range + 2)) pet.hunt = null;
      if (!pet.hunt) { let bd = v.range; for (const e of this.enemies) { if (e.dead || e.def.piece || e.def.nest) continue; const q = Math.hypot(e.x - p.x, e.y - p.y); if (q < bd) { bd = q; pet.hunt = e; } } }
      hunt = pet.hunt;
      if (hunt) {
        const dx = hunt.x - pet.x, dy = hunt.y - pet.y, dd = Math.hypot(dx, dy) || 1, reach = (hunt.def.r || 0.5) + 0.35;
        tx = hunt.x - (dx / dd) * reach; ty = hunt.y - (dy / dd) * reach; maxS = v.spd;
        if (dd <= reach + 0.2) { pet.biteT -= dt; if (pet.biteT <= 0) { pet.biteT = 1; this.damageEnemy(hunt, v.dmg, true); } }
        tr.length = 0;
      }
    }
    if (!hunt) {
      const back = p.moving ? PET_FOLLOW : PET_SIT; let need = back, px = p.x, py = p.y, found = false;
      for (let k = tr.length - 1; k >= 0; k--) { // walk back along your path until `back` tiles are covered
        const q = tr[k], seg = Math.hypot(q.x - px, q.y - py);
        if (seg >= need) { const f = need / seg; tx = px + (q.x - px) * f; ty = py + (q.y - py) * f; if (k > 1) tr.splice(0, k - 1); found = true; break; }
        need -= seg; px = q.x; py = q.y;
      }
      if (!found) { const dx = pet.x - p.x, dy = pet.y - p.y, dd = Math.hypot(dx, dy) || 1; if (dd > back) { tx = p.x + (dx / dd) * back; ty = p.y + (dy / dd) * back; } }
      maxS = Math.max(6, (p.vel || 0) * 1.35);
    }
    { // steer: spring toward the target, capped speed, smoothed velocity
      const dx = tx - pet.x, dy = ty - pet.y; let wx = dx * 5, wy = dy * 5; const ws = Math.hypot(wx, wy); if (ws > maxS) { wx *= maxS / ws; wy *= maxS / ws; }
      const k = Math.min(1, dt * 9); pet.vx += (wx - pet.vx) * k; pet.vy += (wy - pet.vy) * k; pet.x += pet.vx * dt; pet.y += pet.vy * dt;
      if (Math.abs(pet.vx) > 0.4) pet.face = pet.vx < 0 ? -1 : 1;
    }
    pet.speed = Math.hypot(pet.vx, pet.vy);
    pet.sitting = !hunt && !p.moving && pet.speed < 0.35;
    // support
    if (has('heal') && pet.cd.heal <= 0) { const v = A('heal'); pet.cd.heal = v.cd; if (p.hp < s.hp) { const h = Math.min(v.amt, s.hp - p.hp); p.hp += h; this.text(p.x, p.y - 0.9, `+${Math.round(h)}`, '#6fcf6f'); } }
    if (has('magicheal') && pet.cd.magicheal <= 0) { const v = A('magicheal'); pet.cd.magicheal = v.cd; if (p.mp < s.mp) { const m = Math.min(v.amt, s.mp - p.mp); p.mp += m; this.text(p.x, p.y - 0.9, `+${Math.round(m)}`, '#4da6ff'); } }
    // attacks: each range band shoots the nearest enemy inside its band
    for (const [k, lo, col] of [['attackclose', 0, '#ff8a6a'], ['attackmid', 3.5, '#9fe0c8'], ['attackfar', 6.5, '#d0c0ff']]) {
      if (!has(k) || pet.cd[k] > 0) continue; const v = A(k); let n = null, nd = v.range;
      for (const e of this.enemies) { if (e.dead) continue; const q = Math.hypot(e.x - pet.x, e.y - pet.y); if (q < nd && q >= lo) { nd = q; n = e; } }
      if (n) { pet.cd[k] = v.cd; const sp = 14, dd = nd || 0.01; this.addShot(pet.x, pet.y, ((n.x - pet.x) / dd) * sp, ((n.y - pet.y) / dd) * sp, Math.atan2(n.y - pet.y, n.x - pet.x), v.dmg, (v.range + 1) / sp, 1, col, 'orb'); }
    }
    if (has('electric')) {
      const v = A('electric');
      for (const e of this.enemies) {
        if (e.dead || (e.zapT || 0) > this.t || Math.hypot(e.x - pet.x, e.y - pet.y) > (e.def.r || 0.5) + 0.5) continue;
        e.zapT = this.t + v.cd; this.damageEnemy(e, v.dmg, true); this.burst(e.x, e.y, '#ffe27a', 8, 3);
        if (Math.random() * 100 < v.chance && !e.def.boss) { e.stun = Math.max(e.stun, 1); this.text(e.x, e.y - 0.8, 'paralyzed', '#ffe27a'); }
      }
    }
    if (has('fury')) {
      const v = A('fury');
      if (!p.moving) pet.fury = Math.min(v.charge, pet.fury + dt);
      else if (pet.fury > 0) {
        const k = pet.fury / v.charge; if (k >= 0.15) { const R = v.r * (0.5 + 0.5 * k); this.near(pet.x, pet.y, R, (e) => this.damageEnemy(e, v.dmg * k, true)); this.burst(pet.x, pet.y, '#ff5a3a', Math.round(10 + 24 * k), 3 + 4 * k); this.teles.push({ ring: true, x: pet.x, y: pet.y, r: R, t: 0.35, max: 0.35, col: '255,90,58' }); }
        pet.fury = 0;
      }
    }
    if (has('decoy') && pet.cd.decoy <= 0 && !this.decoy && this.enemies.some((e) => !e.dead && e.aggro && Math.hypot(e.x - p.x, e.y - p.y) < 10)) {
      const v = A('decoy'); pet.cd.decoy = v.cd; this.decoy = { x: pet.x, y: pet.y, t: v.dur, max: v.dur, st: { invis: 0 } }; this.burst(pet.x, pet.y, '#c8b0ff', 16, 4);
    }
    if (this.decoy && !this.decoy.own) { this.decoy.t -= dt; if (this.decoy.t <= 0) this.decoy = null; }
  }
  interact() {
    if (this.dead) return;
    if (this.mlInteract() || this.prInteract() || this.dlInteract()) return;
    const q = this.nearPortal;
    if (q) {
      if (q.kind === 'nexus') this.enter(this.stash && this.area.type === 'dungeon' ? 'realm' : 'nexus', null, null, true);
      else if (q.kind === 'shrine') { const s = this.stats(); this.p.hp = s.hp; this.p.mp = s.mp; this.p.st.berserk = 20; this.p.st.speedy = 20; this.p.st.healing = 10; q.t = 0; this.say('The shrine blesses you.', '#ffe27a'); this.burst(this.p.x, this.p.y, '#ffe27a', 30, 5); }
      else { this.entryPortal = q; this.enter('dungeon', q.d, q.mod); }
      return;
    }
    if (this.nearObj) { const o = this.nearObj; if (o.k === 'portal') this.enter('realm'); else { this.panel = o.k; this.vaultTab = 0; this.ui(); } }
  }
  closePanel() { this.panel = null; this.ui(); }
  persist() {
    const c = this.char; c.kills = this.kills; (this.save.best ||= {})[c.cls] = Math.max(this.save.best[c.cls] || 0, c.lvl); writeSave(this.save);
  }

  /* ----- account systems: gold, quests, guild, shop, trade, chat ----- */
  ensureAccount() {
    const s = this.save; s.gold ??= 0; s.best ??= {}; s.quests ??= [];
    s.guild ??= { name: 'Order of Ash', members: GUILD_MEMBERS };
    for (const pet of s.pets || []) pet.ab = [...new Set(pet.ab.map((a) => PET_AB_RENAME[a] || a).filter((a) => PET_ABILITIES[a]))];
    while (s.quests.length < 3) s.quests.push(this.newQuest());
  }
  guildRank() { let r = 0; GUILD_RANKS.forEach((x, i) => { if (this.save.fame >= x.fame) r = i; }); return r; }
  perks() { const r = this.guildRank(), E = this.en(); return { xp: (1 + 0.05 * r) * (1 + E.xp), gold: (1 + 0.08 * r) * (1 + E.gold), dust: 1 + E.dust, disc: 0.04 * r }; }
  /** Dust: the currency that rerolls enchantments. Dust Bonus enchantments and dungeon mods raise it. */
  addDust(n, x = this.p.x, y = this.p.y) { n = Math.max(1, Math.round(n * this.perks().dust * (this.md().dust ?? 1))); this.save.dust = (this.save.dust || 0) + n; this.text(x, y - 1.2, `+${n} dust`, '#e8c8ff'); this.say(`+${n} dust`, '#e8c8ff'); this.persist(); return n; }
  /** Reroll every unlocked enchantment on an enchanted item (in your gear or inventory) for dust. */
  rerollEnchants(loc) { const id = this.get(loc), it = item(id); if (!it?.rarity || !it.ench?.length) return false; const locks = it.ench.filter((e) => e.lock).length; if (locks >= it.ench.length) return false;
    const cost = rerollCost(it.rarity, locks); if ((this.save.dust || 0) < cost) { this.say(`You need ${cost} dust.`, '#ff8a8a'); return false; }
    const at = id.indexOf('@'), base = item(id.slice(0, at)), seed = ri(1, 999999); let st = seed; const rnd = () => ((st = (Math.imul(st, 1664525) + 1013904223) >>> 0) / 4294967296);
    const keep = it.ench.map((e) => (e.lock ? e : null)), out = rollEnchants(base, it.rarity, it.ench.length, rnd, keep);
    this.save.dust -= cost; this.set(loc, `${id.slice(0, at)}@${it.rarity}:${seed}~${writeEnchants(out)}`); this._sc = null; this.burst(this.p.x, this.p.y, '#e8c8ff', 18, 4); sfx('level'); this.persist(); this.ui(); return true; }
  /** Lock or unlock one enchantment so rerolls keep it. */
  toggleEnchantLock(loc, k) { const id = this.get(loc), it = item(id); if (!it?.ench?.[k]) return; const at = id.indexOf('@'), list = it.ench.map((e, i) => ({ ...e, lock: i === k ? !e.lock : e.lock }));
    if (list.every((e) => e.lock)) { this.say('At least one enchantment must stay unlocked.', '#ff8a8a'); return; } const [rs] = id.slice(at + 1).split('~'); this.set(loc, `${id.slice(0, at)}@${rs}~${writeEnchants(list)}`); this.persist(); this.ui(); }
  addGold(n) {
    n = Math.max(1, Math.round(n * this.perks().gold)); this.save.gold = (this.save.gold || 0) + n;
    this.text(this.p.x + 0.4, this.p.y - 1.2, `+${n}g`, '#ffd34d'); this.questEvent('gold', undefined, n);
  }
  newQuest() {
    const r = Math.random(), foes = Object.values(ENEMIES).filter((e) => !e.boss && !e.thief);
    const ds = Object.keys(DUNGEONS).filter((k) => !DUNGEONS[k].finale), near = (lt) => { const L = ds.filter((k) => Math.abs((DUNGEONS[k].minLt || 1) - lt) <= 1); return pick(L.length ? L : ds); }; // every quest pays a quest chest
    if (r < 0.5) { const t = pick(foes), need = ri(10, 25); return { type: 'kill', target: t.id, need, have: 0, name: `Slay ${need} ${t.name}s`, reward: { chest: near(Math.max(1, t.lt || 1)) } }; }
    if (r < 0.7) { const need = ri(1, 2); return { type: 'boss', need, have: 0, name: `Defeat ${need} boss${need > 1 ? 'es' : ''}`, reward: { chest: near(3 + need) } }; }
    if (r < 0.9) { const d = pick(ds); return { type: 'dungeon', target: d, need: 1, have: 0, name: `Conquer the ${DUNGEONS[d].name}`, reward: { chest: d } }; }
    const need = ri(4, 10) * 100; return { type: 'gold', need, have: 0, name: `Earn ${need} gold`, reward: { chest: near(Math.round(need / 250)) } };
  }
  questEvent(type, target, n = 1) {
    for (const q of this.save.quests) {
      if (q.type !== type || (q.target != null && q.target !== target) || q.have >= q.need) continue;
      q.have = Math.min(q.need, q.have + n); if (q.have >= q.need) this.say(`Quest complete: ${q.name}`, '#ffd34d');
    }
  }
  claimQuest(i) {
    const q = this.save.quests[i]; if (!q || q.have < q.need) return;
    if (!q.reward.chest || !DUNGEONS[q.reward.chest]) q.reward = { chest: 'crypt' }; // quests from older saves pay a chest too
    const slot = this.char.inv.findIndex((x) => !x); if (slot < 0) { this.say('Free an inventory slot first.', '#ff8a8a'); return; }
    this.char.inv[slot] = `qc:${q.reward.chest}`; this.save.quests[i] = this.newQuest(); this.say(`Reward claimed: ${item(`qc:${q.reward.chest}`).name}.`, '#ffd34d'); this.persist(); this.ui();
  }
  value(id) {
    const it = item(id); if (!it) return 0;
    if (it.unique) return 1500; if (it.kind === 'potion') return 300; if (it.kind === 'key') return Math.round(keyPrice(it.d) / 3); if (it.kind === 'egg') return 150 * (it.tier + 1); if (it.kind === 'consumable') return 8;
    return Math.round(((it.tier ?? 0) + 1) ** 2 * 12 * (1 + 0.6 * (it.rarity || 0)));
  }
  /** Nexus fountains: standing near one restores health and mana quickly. */
  fountain(o, dt) {
    const p = this.p, S = this.stats(); if (Math.hypot(o.x - p.x, o.y - p.y) > 4) return;
    const full = p.hp >= S.hp && p.mp >= S.mp; p.hp = Math.min(S.hp, p.hp + S.hp * 0.45 * dt); p.mp = Math.min(S.mp, p.mp + S.mp * 0.45 * dt);
    if (!full) { o.fx = (o.fx || 0) - dt; if (o.fx <= 0) { o.fx = 0.12; this.addFx(p.x + rand(-0.4, 0.4), p.y + rand(-0.2, 0.3), 0, -1.6, 0.6, Math.random() < 0.5 ? '#9fd8ff' : '#7bff9a', 4); } }
  }
  refreshNexus() {
    const C = CLASSES[this.cls], disc = 1 - this.perks().disc, stock = [{ id: 'c:hp', price: 40, inf: true }, { id: 'c:mp', price: 40, inf: true }];
    for (let i = 0; i < 6; i++) { const id = rollEquip(pick([0, 0, 1, 1, 2, 3]), 0, true); stock.push({ id, price: Math.round(((item(id).tier + 1) ** 2) * 45 * disc) }); }
    if (Math.random() < 0.5) stock.push({ id: 'egg:0', price: Math.round(500 * disc) });
    if (Math.random() < 0.3) stock.push({ id: `p:${pick(STATS)}`, price: Math.round(3000 * disc) });
    this.stock = stock; this.offers = [];
    for (let i = 0; i < 3; i++) {
      const kind = pick(['weapon', 'ability', 'armor', 'ring']), t = ri(2, 4); let give = rollKind(kind, t + 1);
      if (Math.random() < 0.7) give = kind === 'weapon' ? `w:${C.weapon}:${t + 1}` : kind === 'ability' ? `a:${C.ability}:${Math.min(t + 1, 5)}` : kind === 'armor' ? `r:${C.armor}:${t + 1}` : give;
      this.offers.push({ kind, tier: t, give, done: false });
    }
  }
  buy(i) {
    const s = this.stock[i], slot = this.char.inv.findIndex((x) => !x);
    if (!s || s.sold) return; if (this.save.gold < s.price) { this.say('Not enough gold.', '#ff8a8a'); return; }
    if (this.stashPotion(s.id)) { this.save.gold -= s.price; this.persist(); this.ui(); return; }
    if (slot < 0) { this.say('Your inventory is full.', '#ff8a8a'); return; }
    this.save.gold -= s.price; this.char.inv[slot] = s.id; if (!s.inf) s.sold = true; this.persist(); this.ui();
  }
  /** Dungeon keys never run out at the Merchant. */
  buyKey(d) {
    const price = Math.round(keyPrice(d) * (1 - this.perks().disc)), slot = this.char.inv.findIndex((x) => !x);
    if (this.save.gold < price) { this.say('Not enough gold.', '#ff8a8a'); return; } if (slot < 0) { this.say('Your inventory is full.', '#ff8a8a'); return; }
    this.save.gold -= price; this.char.inv[slot] = `key:${d}`; this.say(`Bought a ${DUNGEONS[d].name} Key.`, DUNGEONS[d].color); this.persist(); this.ui();
  }
  /** Skins and dyes: bought once with gold, shared by every character; wear them at the Wardrobe. */
  buySkin(id) {
    const k = SKINS[id], s = this.save; if (!k?.gold || (s.skins || []).includes(id)) return; if (s.gold < k.gold) { this.say('Not enough gold.', '#ff8a8a'); return; }
    s.gold -= k.gold; s.skins = [...(s.skins || []), id]; this.say(`Unlocked the ${k.name} skin! Try it on at the Wardrobe.`, '#ffb0e0'); this.persist(); this.ui();
  }
  setSkin(id) { if (id && !(this.save.skins || []).includes(id)) return; this.char.skin = id || null; this.burst(this.p.x, this.p.y, '#ffb0e0', 16, 3); this.persist(); this.ui(); }
  sell(from) {
    const id = this.get(from); if (!id || this.panel !== 'shop') return;
    this.save.gold += this.value(id); this.removeFrom(from); this.say(`Sold ${item(id).name} for ${this.value(id)} gold.`, '#ffd34d'); this.persist(); this.ui();
  }
  tradeAccept(i) {
    const o = this.offers[i]; if (!o || o.done) return;
    let best = -1; this.char.inv.forEach((id, k) => { const it = item(id); if (it && it.kind === o.kind && !it.unique && it.tier >= o.tier && (best < 0 || it.tier < item(this.char.inv[best]).tier)) best = k; });
    if (best < 0) { this.say('You have nothing the trader wants.', '#ff8a8a'); return; }
    this.char.inv[best] = o.give; o.done = true; this.say(`Traded for ${item(o.give).name}.`, '#9fe0c8'); this.persist(); this.ui();
  }
  /* ----- realm score and the final fortress ----- */
  scoreFor(e) {
    const d = e.def;
    if (e.region && d.boss) return d.id === 'warlord' ? 8 : 5;
    if (d.portal) return 1.5; if (d.piece || d.nest) return 1; if (e.camp) return 1.5; if (d.id === 'obelisk') return 3; if (e.fey) return 2; if (d.thief) return 1.5; if (e.cap) return 1; if (d.boss) return 3;
    return d.lt >= 3 ? 0.05 : 0.02;
  }
  addScore(n) {
    if (this.area.type !== 'realm' || this.finale > 0 || n <= 0) return;
    const before = this.score; this.score = Math.min(100, this.score + n);
    for (const m of [25, 50, 75]) if (before < m && this.score >= m) this.say(`Realm score ${m}%. The realm grows restless.`, '#ffd34d');
    if (this.score >= 100) { this.finale = 15; this.announce("The realm is dying! You are being pulled into the Sovereign's Keep in 15 seconds."); }
  }
  /* ----- regions, realm bosses, beacons, map ----- */
  regionAt(x, y) { const a = this.area; if (!a.reg) return null; const tx = Math.floor(x), ty = Math.floor(y); if (tx < 0 || ty < 0 || tx >= a.W || ty >= a.H) return null; return this.regions[a.reg[ty * a.W + tx]] || null; }
  poolAt(x, y) { const r = this.regionAt(x, y); return r ? r.def.pool : ZONES[Math.max(0, this.zoneAt(x, y))].enemies; }
  regionName() { const r = this.regionAt(this.p.x, this.p.y); return r ? r.def.name : this.area.name; }
  spotInRegion(r) { for (let i = 0; i < 250; i++) { const s = this.openSpot(r, 2, 26); if (s && this.regionAt(s.x, s.y) === r) return s; } return this.openSpot(r, 2, 10); }
  /**
   * Split the realm into named regions. Seeds are placed per difficulty ring; every tile joins the seed with the lowest
   * score: distance, minus a random per-region bias (so sizes vary from realm to realm), plus a per-region noise field
   * (organic borders) and a penalty for leaving the seed's ring. Regions below a minimum size grow until they fit, stray
   * fragments are merged into their neighbours so every region is one connected piece, and each region's centre (boss and
   * wards) moves to its deepest point. Beacons sit inside their region, and roads link every beacon.
   */
  setupRegions() {
    const a = this.area, W = a.W, H = a.H, N = W * H, seeds = []; this.regions = [];
    REGIONS.forEach((def, idx) => {
      let c = null;
      for (const sep of [30, 22, 12, 0]) {
        for (let i = 0; i < 200 && !c; i++) {
          const s = def.zone === 4 ? { x: a.W / 2, y: a.H / 2 } : this.openSpot(); if (!s) continue;
          if (def.zone !== 4 && this.zoneAt(s.x, s.y) !== def.zone) continue;
          if (Math.hypot(s.x - a.spawn.x, s.y - a.spawn.y) < 22 && sep > 0) continue;
          if (seeds.every((u) => Math.hypot(u.x - s.x, u.y - s.y) > sep)) c = s;
        }
        if (c) break;
      }
      c ||= { x: a.W / 2 + idx, y: a.H / 2 }; seeds.push(c);
      const n = parseInt(def.color.slice(1), 16);
      this.regions.push({ idx, id: def.id, def, x: c.x, y: c.y, rgbN: [n >> 16, (n >> 8) & 255, n & 255], pieces: [], boss: null, kills: 0, need: bossKills(def.zone), timer: 0, respawn: 0, seen: false, mt: 5 });
    });
    const R = this.regions, land = (i) => a.tiles[i] !== 2, ns = (Math.random() * 1e9) | 0;
    const ringT = [0, 0, 0, 0, 0], ringR = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) if (land(i)) ringT[a.zone[i]]++; for (const r of R) ringR[r.def.zone]++;
    for (const r of R) {
      const z = r.def.zone; r.bias = z === 4 ? 0 : rand(-8, 10); r.minT = Math.max(700, (0.55 * ringT[z]) / Math.max(1, ringR[z]));
      const nz = (r.noise = new Float32Array(N)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) nz[y * W + x] = (vnoise(x / 11, y / 11, ns + r.idx * 97) - 0.5) * 14;
    }
    const reg = (a.reg = new Uint8Array(N)), count = new Int32Array(R.length);
    const assign = () => {
      count.fill(0);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, z = a.zone[i]; let best = 0, bd = 1e9;
        for (const r of R) { const d = Math.hypot(x + 0.5 - r.x, y + 0.5 - r.y), sc = d - r.bias + r.noise[i] + 22 * Math.abs(z - r.def.zone) - Math.max(0, 10 - d) * 3; if (sc < bd) { bd = sc; best = r.idx; } }
        reg[i] = best; if (land(i)) count[best]++;
      }
    };
    assign();
    for (let it = 0; it < 12; it++) { let grew = false; for (const r of R) if (count[r.idx] < r.minT) { r.bias += 5; grew = true; } if (!grew) break; assign(); }
    this.mergeFragments();
    // distance (in tiles) from each land tile to its region's border or the water
    const bdist = (a.bdist = new Uint16Array(N).fill(65535)), q = new Int32Array(N); let qh = 0, qt = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!land(i)) continue;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || reg[i - 1] !== reg[i] || reg[i + 1] !== reg[i] || reg[i - W] !== reg[i] || reg[i + W] !== reg[i] || !land(i - 1) || !land(i + 1) || !land(i - W) || !land(i + W)) { bdist[i] = 1; q[qt++] = i; }
    }
    while (qh < qt) { const i = q[qh++], x = i % W, d = bdist[i] + 1; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && land(j) && reg[j] === reg[i] && bdist[j] > d) { bdist[j] = d; q[qt++] = j; } }
    // each region's centre (boss, wards) moves to its deepest open point
    for (const r of R) { let bi = -1, bv = -1; for (let i = 0; i < N; i++) if (reg[i] === r.idx && land(i) && a.tiles[i] !== 3) { const v = bdist[i] - 0.02 * Math.hypot(i % W - r.x, Math.floor(i / W) - r.y); if (v > bv) { bv = v; bi = i; } } if (bi >= 0) { r.x = (bi % W) + 0.5; r.y = Math.floor(bi / W) + 0.5; } r.size = count[r.idx]; delete r.noise; }
    this.placeBeacons(); // beacons and their safe plazas come first so nothing spawns on them
    this.carveRoads();
    this.regions.forEach((r) => this.spawnPieces(r));
    this.overlayDirty = true; this.buildRegionOverlay();
  }
  /** Keep only each region's largest connected piece; orphaned fragments join whichever neighbouring region reaches them first. */
  mergeFragments() {
    const a = this.area, W = a.W, N = W * a.H, reg = a.reg, comp = new Int32Array(N).fill(-1), sizes = [], owner = [], q = new Int32Array(N);
    for (let s = 0; s < N; s++) {
      if (comp[s] >= 0) continue; const c = sizes.length, g = reg[s]; let qh = 0, qt = 0; q[qt++] = s; comp[s] = c;
      while (qh < qt) { const i = q[qh++], x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && comp[j] < 0 && reg[j] === g) { comp[j] = c; q[qt++] = j; } }
      sizes.push(qt); owner.push(g);
    }
    const keep = new Int32Array(this.regions.length).fill(-1); for (let c = 0; c < sizes.length; c++) { const g = owner[c]; if (keep[g] < 0 || sizes[c] > sizes[keep[g]]) keep[g] = c; }
    const ok = new Uint8Array(N); let qh = 0, qt = 0; for (let i = 0; i < N; i++) if (keep[reg[i]] === comp[i]) { ok[i] = 1; q[qt++] = i; }
    while (qh < qt) { const i = q[qh++], x = i % W; for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !ok[j]) { ok[j] = 1; reg[j] = reg[i]; q[qt++] = j; } }
  }
  /** Winding packed-earth roads join the beacons: a spanning tree plus a few extra links so there are loops. Road tiles are walkable (5). */
  carveRoads() {
    const a = this.area, B = this.beacons, E = [], key = (i, j) => (i < j ? i * 64 + j : j * 64 + i), seen = new Set();
    const inTree = [0], d = (i, j) => Math.hypot(B[i].x - B[j].x, B[i].y - B[j].y);
    while (inTree.length < B.length) { let bi = -1, bj = -1, bd = 1e9; for (const i of inTree) for (let j = 0; j < B.length; j++) if (!inTree.includes(j) && d(i, j) < bd) { bd = d(i, j); bi = i; bj = j; } inTree.push(bj); E.push([bi, bj]); seen.add(key(bi, bj)); }
    for (let i = 0; i < B.length; i++) { const near = B.map((_, j) => j).filter((j) => j !== i).sort((p, q) => d(i, p) - d(i, q)); for (const j of near.slice(0, 2)) if (!seen.has(key(i, j)) && d(i, j) < 75 && Math.random() < 0.5) { seen.add(key(i, j)); E.push([i, j]); } }
    a.roads = E.map(([i, j]) => [B[i].id, B[j].id]);
    const ns = (Math.random() * 1e9) | 0;
    for (const [i, j] of E) {
      const A = B[i], C = B[j], L = d(i, j), nx = -(C.y - A.y) / L, ny = (C.x - A.x) / L, amp = rand(-0.18, 0.18) * L, steps = Math.ceil(L * 2);
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, w = Math.sin(t * Math.PI) * amp + (vnoise(t * L / 9, i * 7 + j, ns) - 0.5) * 6 * Math.sin(t * Math.PI), x = A.x + (C.x - A.x) * t + nx * w, y = A.y + (C.y - A.y) * t + ny * w;
        for (let ty = Math.floor(y - 1.4); ty <= y + 1.4; ty++) for (let tx = Math.floor(x - 1.4); tx <= x + 1.4; tx++) {
          if (tx < 1 || ty < 1 || tx >= a.W - 1 || ty >= a.H - 1 || (tx + 0.5 - x) ** 2 + (ty + 0.5 - y) ** 2 > 1.9) continue; const ii = ty * a.W + tx; if (a.tiles[ii] !== 4) a.tiles[ii] = 5;
        }
      }
    }
  }
  buildRegionOverlay() {
    const a = this.area, c = this.overlay || (this.overlay = document.createElement('canvas')); c.width = a.W; c.height = a.H;
    const x = c.getContext('2d'), img = x.createImageData(a.W, a.H), d = img.data;
    for (let ty = 0; ty < a.H; ty++) for (let tx = 0; tx < a.W; tx++) {
      const i = ty * a.W + tx, r = this.regions[a.reg[i]]; if (!r || a.tiles[i] === 2) continue; const o = i * 4;
      if (r.seen) { d[o] = r.rgbN[0]; d[o + 1] = r.rgbN[1]; d[o + 2] = r.rgbN[2]; d[o + 3] = 56; }
      if ((tx + 1 < a.W && a.reg[i + 1] !== a.reg[i]) || (ty + 1 < a.H && a.reg[i + a.W] !== a.reg[i])) { d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = 100; }
    }
    x.putImageData(img, 0, 0); this.overlayDirty = false;
  }
  spawnExtras(r) {
    for (const k of r.def.extras || []) {
      const n = 1;
      for (let i = 0; i < n; i++) { const s = r.sp?.[k] || (SETPIECES[k] ? null : this.spotInRegion(r)); if (s) this.spawnSetPiece(k, s.x, s.y, r); } // set pieces stand at their house
    }
  }
  /** Top the region's wards back up to four (surviving wards are kept, never duplicated). */
  spawnPieces(r) {
    r.pieces = r.pieces.filter((q) => !q.dead);
    for (let i = r.pieces.length; i < 4; i++) {
      const ang = i * 1.571 + 0.4, s = this.openSpot({ x: r.x + Math.cos(ang) * 8, y: r.y + Math.sin(ang) * 8 }, 0, 2) || this.openSpot(r, 3, 11) || this.openSpot(r, 0, 14); if (!s) continue;
      const e = this.spawnEnemy(r.def.piece, s.x, s.y); e.region = r; e.rid = r.idx; r.pieces.push(e);
      const gs = i % 2 === 0 && this.openSpot(s, 1.5, 3); if (gs) this.spawnEnemy(pick(r.def.pool), gs.x, gs.y).wardOf = e; // a guard on every other ward, never topped up
    }
  }
  /** Realm bosses rise from bloodshed: every monster killed in a region fills its meter; at the top the boss rises. */
  regionKill(e) {
    if (this.area.type !== 'realm' || isBoss(e.def) || e.def.piece || e.def.nest) return;
    const r = e.region || (e.rid != null ? this.regions[e.rid] : this.regionAt(e.x, e.y)); if (!r || r.boss || r.respawn > 0) return;
    r.kills++; if (!r.stirred && r.kills >= r.need * 0.75 && r.kills < r.need) { r.stirred = true; this.say(`Something stirs in the ${r.def.name}...`, r.def.color); }
    if (r.kills >= r.need) this.spawnRegionBoss(r);
  }
  spawnRegionBoss(r) {
    const alive = r.pieces.filter((q) => !q.dead).length, frac = alive / 4, def = ENEMIES[r.def.boss];
    const e = this.spawnEnemy(def.id, r.x, r.y); e.region = r; e.rid = r.idx; e.aggro = true; e.seenMap = true; e.max = e.hp = Math.round(def.hp * (0.5 + 0.75 * frac));
    if (alive === 0) { e.exposed = true; e.stun = 4; } else if (alive >= 4) e.empowered = true;
    r.boss = e; r.timer = 0; this.marks.push({ x: r.x, y: r.y, t: 60 });
    this.announce(alive === 0 ? `${def.name} rises in the ${r.def.name}, its wards shattered!` : alive >= 4 ? `${def.name} rises in the ${r.def.name}, empowered by its wards!` : `${def.name} rises in the ${r.def.name}.`);
  }
  pieceDown(e) {
    const r = e.region, left = r.pieces.filter((q) => !q.dead).length;
    if (r.boss && !r.boss.dead) this.say(`A ward in the ${r.def.name} shatters. ${left} left.`, '#9fd8ff');
    else if (left === 0) this.say(`The wards of the ${r.def.name} are broken. Whatever slumbers there is exposed.`, '#9fd8ff');
  }
  regionBossDown(e) { const r = e.region; r.boss = null; r.kills = 0; r.stirred = false; r.respawn = 45; this.say(`The ${r.def.name} falls quiet.`, '#9fd8ff'); }
  updateRegions(dt) {
    const p = this.p; this.tpCd = Math.max(0, this.tpCd - dt);
    for (const b of this.beacons) if (!b.found && Math.hypot(b.x - p.x, b.y - p.y) < 7) { b.found = true; this.say(`${b.rid != null ? this.regions[b.rid].def.name : 'Landing'} beacon discovered. Open the map (T) to teleport.`, '#7fe8ff'); }
    this.seenT = (this.seenT || 0) - dt; if (this.seenT <= 0) { this.seenT = 0.5;
      for (const e of this.enemies) if (!e.seenMap && !e.dead && (e.def.boss || e.fey) && Math.hypot(e.x - p.x, e.y - p.y) < 30) e.seenMap = true; }
    const cur = this.regionAt(p.x, p.y); if (cur && !cur.seen) { cur.seen = true; this.overlayDirty = true; this.say(`You enter the ${cur.def.name}.`, cur.def.color); }
    if (this.overlayDirty) this.buildRegionOverlay();
    for (const r of this.regions) {
      if (r.respawn > 0) { r.respawn -= dt; if (r.respawn <= 0) this.spawnPieces(r); }
      else if (!r.boss && r.kills >= r.need) this.spawnRegionBoss(r);
      r.mt -= dt;
      
    }
  }
  /** One beacon per region, plus the landing beacon where you arrive. */
  /** One beacon per region (away from its boss and wards) plus the landing beacon, each on a paved plaza where nothing spawns. */
  placeBeacons() {
    const a = this.area, W = a.W, N = W * a.H; this.beacons = [{ id: 0, rid: null, x: a.spawn.x + 2, y: a.spawn.y, found: true }]; a.safe = [];
    for (const r of this.regions) {
      let bi = -1, bv = -1e9;
      for (let i = 0; i < N; i++) {
        if (a.reg[i] !== r.idx || a.tiles[i] === 2 || !a.bdist) continue; const x = (i % W) + 0.5, y = Math.floor(i / W) + 0.5, dc = Math.hypot(x - r.x, y - r.y);
        if (dc < 9 || this.beacons.some((b) => Math.hypot(b.x - x, b.y - y) < 18)) continue;
        // deep inside the region (the plaza fits within its borders), a fair walk from the boss, a little randomness
        const v = Math.min(a.bdist[i], SAFE_R + 3) * 3 - Math.abs(dc - 15) * 0.6 + hash2(i, r.idx, 3) * 2; if (v > bv) { bv = v; bi = i; }
      }
      const s = bi >= 0 ? { x: (bi % W) + 0.5, y: Math.floor(bi / W) + 0.5 } : this.openSpot(r, 6, 12) || { x: r.x, y: r.y };
      this.beacons.push({ id: r.idx + 1, rid: r.idx, x: s.x, y: s.y, found: true });
    }
    for (const b of this.beacons) this.paintPlaza(b.x, b.y, SAFE_R);
  }
  paintPlaza(x, y, r) {
    const a = this.area; a.safe.push({ x, y, r });
    for (let ty = Math.floor(y - r - 1); ty <= y + r + 1; ty++) for (let tx = Math.floor(x - r - 1); tx <= x + r + 1; tx++) if (tx > 0 && ty > 0 && tx < a.W - 1 && ty < a.H - 1 && (tx + 0.5 - x) ** 2 + (ty + 0.5 - y) ** 2 <= r * r) a.tiles[ty * a.W + tx] = 4;
  }
  safeAt(x, y, pad = 1) { const L = this.area.safe; if (!L) return null; for (const z of L) if ((x - z.x) ** 2 + (y - z.y) ** 2 < (z.r + pad) ** 2) return z; return null; }
  teleport(id) {
    const b = this.beacons.find((x) => x.id === id); if (!b || !b.found || this.area.type !== 'realm') return;
    if (this.tpCd > 0) { this.say(`Teleport ready in ${Math.ceil(this.tpCd)}s.`, '#ff8a8a'); return; }
    const s = this.openSpot(b, 1.5, 3) || { x: b.x, y: b.y }, name = b.rid != null ? this.regions[b.rid].def.name : 'the landing';
    this.burst(this.p.x, this.p.y, '#7fe8ff', 20, 4); this.p.x = s.x; this.p.y = s.y; drain(this.shots, this.pools.shot); drain(this.eshots, this.pools.eshot); this.tpCd = 12; this.panel = null;
    sfx('portal'); this.burst(s.x, s.y, '#7fe8ff', 20, 4); this.say(`Teleported to the ${name} beacon.`, '#7fe8ff'); this.ui();
  }
  /** Tooltip HTML for a beacon on the world map: pictures of the region's boss, wards, monsters and set pieces. */
  beaconInfo(id) {
    const b = this.beacons.find((x) => x.id === id); if (!b) return '';
    const pic = (eid, cls = '') => `<img class="bt__pic ${cls}" src="${spriteURL(enemySprite(ENEMIES[eid]))}" alt="">`;
    const tp = this.tpCd > 0 ? `<footer class="bt__foot">Teleport in ${Math.ceil(this.tpCd)}s</footer>` : '';
    if (b.rid == null) return `<div class="bt" style="--c:#7fe8ff"><header class="bt__head"><img class="bt__icon" src="${spriteURL(beaconSprite('landing'))}" alt=""><b>Landing</b></header>${tp}</div>`;
    const r = this.regions[b.rid], d = r.def, alive = r.pieces.filter((q) => !q.dead).length;
        const live = r.boss && !r.boss.dead, frac = live ? r.boss.hp / r.boss.max : r.respawn > 0 ? 0 : Math.min(1, r.kills / r.need), status = live ? `${Math.max(1, Math.round(frac * 100))}%` : r.respawn > 0 ? '…' : `${r.kills}/${r.need}`;
    const PIECE = { trenchrift: 'abyssrift', nest: 'nest', obelisk: 'obelisk', wagon: 'wagon', feyring: 'thistle', blossom: 'blossom', sinkhole: 'sinkhole', chapel: 'gravewarden', wreck: 'wreckcaptain', iceshrine: 'rimesentinel', forgeruin: 'slagsmith', hivemound: 'swarmqueen', gallows: 'gallowsghost', warcamp: d.pool.reduce((m, k) => (ENEMIES[k].hp > ENEMIES[m].hp ? k : m), d.pool[0]) };
    return `<div class="bt" style="--c:${d.color}"><header class="bt__head"><img class="bt__icon" src="${spriteURL(beaconSprite(r.id))}" alt=""><b>${d.name}</b></header>`
      + `<div class="bt__boss ${live ? 'is-live' : ''}">${pic(d.boss, 'bt__big')}<div class="bt__meter"><i style="width:${Math.round(frac * 100)}%"></i></div><span>${status}</span></div>`
      + `<div class="bt__row bt__wards">${[0, 1, 2, 3].map((k) => pic(d.piece, k < alive ? '' : 'is-down')).join('')}</div>`
      + `<div class="bt__row">${d.pool.map((m) => pic(m)).join('')}</div>`
      + (d.extras?.length ? `<div class="bt__row bt__extras">${d.extras.map((k) => pic(PIECE[k])).join('')}</div>` : '') + tp + '</div>';
  }
  mapMarkers() {
    const out = [];
    this.beacons.forEach((b) => { if (b.found) out.push({ kind: 'beacon', x: b.x, y: b.y, id: b.id, rid: b.rid != null ? this.regions[b.rid].id : 'landing', label: b.rid != null ? this.regions[b.rid].def.name : 'Landing' }); });
    this.regions.forEach((r) => { const live = !!(r.boss && !r.boss.dead); if (r.seen || live) out.push({ kind: 'region', x: r.x, y: r.y, label: r.def.name, color: r.def.color, boss: live, wards: r.pieces.filter((q) => !q.dead).length }); });
    this.enemies.forEach((e) => { if (e.seenMap && !e.region && !e.dead) out.push({ kind: 'boss', x: e.x, y: e.y, label: e.fey ? 'Fey Ring' : e.def.name }); });
    this.portals.forEach((q) => { if (q.kind !== 'shrine') out.push({ kind: 'portal', x: q.x, y: q.y, label: q.kind === 'dungeon' ? DUNGEONS[q.d].name : 'Portal' }); });
    return out;
  }
  /** Terrain is baked into 8x8-tile chunk canvases (LRU-capped) so a frame draws ~20 images instead of ~1500 tiles. */
  chunk(cx, cy) {
    const key = cy * 4096 + cx, cache = this.chunks; let c = cache.get(key);
    if (c) { c.used = this.frame; return c; }
    const a = this.area, size = CH * TS, cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; const water = [];
    for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) {
      const tx = cx * CH + i, ty = cy * CH + j; if (tx < 0 || ty < 0 || tx >= a.W || ty >= a.H) continue;
      const idx = ty * a.W + tx, t = a.tiles[idx], v = (tx * 7 + ty * 13) % 4, px = i * TS, py = j * TS;
      if (a.village) { this.mlTile(x, a, idx, t, v, px, py, tx, ty, water); continue; }
      if (a.scp) { x.drawImage(this.scTile(t !== 0, tx, ty, v, ty + 1 < a.H && a.tiles[idx + a.W] === 0, TS), px, py); continue; } // the containment chamber's lab tiles
      if (a.trench) { x.drawImage(this.tzTile(t !== 0, ty, v, ty + 1 < a.H && a.tiles[idx + a.W] === 0, TS), px, py); continue; } // the Hadal Trench's depth-zone tiles
      if (a.type === 'realm') { if (t === 6) { x.drawImage(this.mlStone(v), px, py); continue; } if (t === 7 || t === 8) { x.drawImage(spTile(a.spStyle?.[idx] || 1, t === 8, v, TS), px, py); continue; } /* set-piece houses */ if (t === 2) { water.push(tx, ty); continue; } if (t === 4) { x.drawImage(plazaSprite(a.reg ? this.regions[a.reg[idx]]?.id : null, v), px, py); continue; }
        if (t === 5) { const rd = (k) => k === 4 || k === 5, e = (ty > 0 && !rd(a.tiles[idx - a.W]) ? 1 : 0) | (ty < a.H - 1 && !rd(a.tiles[idx + a.W]) ? 2 : 0) | (tx > 0 && !rd(a.tiles[idx - 1]) ? 4 : 0) | (tx < a.W - 1 && !rd(a.tiles[idx + 1]) ? 8 : 0); x.drawImage(roadSprite(v, e), px, py); continue; }
        const rg = a.reg && this.regions[a.reg[idx]];
        if (rg) x.drawImage(regionGround(rg.id, v), px, py); // obstacles (t 3) are drawn upright each frame, see render
        else { const z = a.zone[idx]; x.drawImage(groundSprite(ZONE_GROUND[z], v), px, py); } }
      else if (t === 2) water.push(tx, ty);
      else if (t === 0) { const f = a.ft ? a.ft[idx] : 0; x.drawImage(f === 3 ? plankSprite(v) : (!a.ft && a.type === 'dungeon' && dgFloor(a.id, a.theme.floor, tx, ty, v, TS)) || floorSprite(f ? CAVE_FLOOR[f] : a.theme.floor, v), px, py); if (ty > 0 && a.tiles[idx - a.W] === 1) { x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(px, py, TS, 9); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(px, py + 9, TS, 9); } }
      else if (a.ft && a.ft[idx] === 3) x.drawImage(plankSprite(v), px, py); // the mast stands on the deck
      else if (a.ft && a.ft[idx] === 5) x.drawImage(floorSprite(CAVE_FLOOR[5], v), px, py); // a lone tree stands on grass (drawn as decor)
      else if (a.putty) x.drawImage(this.pzRock(v, ty + 1 < a.H && a.tiles[idx + a.W] === 0, TS), px, py); // the cave's walls are clay and chert, not masonry
      else if (a.id && DUNGEONS[a.id]?.layout === 'maze') x.drawImage(hedgeSprite(v, ty + 1 < a.H && a.tiles[idx + a.W] === 0), px, py);
      else x.drawImage((a.type === 'dungeon' && !a.ft && dgWall(a.id, a.theme.wall, v, ty + 1 < a.H && a.tiles[idx + a.W] === 0, TS, tx, ty)) || wallSprite(a.theme.wall, v, ty + 1 < a.H && a.tiles[idx + a.W] === 0), px, py);
    }
    // tiles you cannot walk through are shaded a little darker, so blocked ground reads the same everywhere
    x.fillStyle = 'rgba(8,6,14,.26)'; for (let j = 0; j < CH; j++) for (let i = 0; i < CH; i++) { const tx = cx * CH + i, ty = cy * CH + j; if (tx < 0 || ty < 0 || tx >= a.W || ty >= a.H) continue; const t = a.tiles[ty * a.W + tx]; if (t === 1 || t === 8 || (t === 3 && a.type !== 'realm')) x.fillRect(i * TS, j * TS, TS, TS); }
    if (a.secret) this.trCrack(x, a, cx, cy, CH, TS); // cracks over a hidden treasure passage
    let cv1 = null;
    if (water.length) { // water and its shoreline foam are baked too: one canvas per animation frame instead of ~2 draws per water tile every frame
      cv1 = document.createElement('canvas'); cv1.width = size; cv1.height = size; const x1 = cv1.getContext('2d'); x1.imageSmoothingEnabled = false; x1.drawImage(cv, 0, 0);
      const land = (tx, ty) => tx >= 0 && ty >= 0 && tx < a.W && ty < a.H && a.tiles[ty * a.W + tx] !== 2;
      [[x, 0], [x1, 1]].forEach(([g, f]) => { const ws = waterSprite(f); g.fillStyle = 'rgba(255,255,255,.5)';
        for (let k = 0; k < water.length; k += 2) { const tx = water[k], ty = water[k + 1], sx = (tx - cx * CH) * TS, sy = (ty - cy * CH) * TS; g.drawImage(ws, sx, sy, TS, TS);
          if (land(tx, ty - 1)) g.fillRect(sx, sy, TS, 3); if (land(tx, ty + 1)) g.fillRect(sx, sy + TS - 3, TS, 3); if (land(tx - 1, ty)) g.fillRect(sx, sy, 3, TS); if (land(tx + 1, ty)) g.fillRect(sx + TS - 3, sy, 3, TS); } });
    }
    c = { cv, cv1, used: this.frame }; cache.set(key, c);
    while (cache.size > this.chunkCap) { let oldest = null, ou = Infinity; for (const [k, v] of cache) if (v.used < ou && v !== c) { ou = v.used; oldest = k; } if (oldest == null) break; const ev = cache.get(oldest); ev.cv.width = ev.cv.height = 0; if (ev.cv1) ev.cv1.width = ev.cv1.height = 0; cache.delete(oldest); }
    return c;
  }
  dropChunks() { for (const c of this.chunks.values()) { c.cv.width = c.cv.height = 0; if (c.cv1) c.cv1.width = c.cv1.height = 0; } this.chunks.clear(); }
  drawBeacon(ctx, b) {
    const T = this.t, r = b.rid != null ? this.regions[b.rid] : null, col = r ? r.def.color : '#7fe8ff', spr = beaconSprite(r ? r.id : 'landing');
    ctx.globalAlpha = 0.35 + Math.sin(T * 3 + b.id) * 0.2; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 12, 26, 10, 0, 0, 6.28); ctx.stroke(); ctx.lineWidth = 1; ctx.globalAlpha = 1;
    ctx.drawImage(spr, -spr.width / 2, 18 - spr.height);
  }
  spawnFairBoss() {
    const c = this.openSpot(this.p, 28, 46); if (!c || this.enemies.some((e) => e.def.id === 'ringmaster' && !e.dead)) return;
    const b = this.spawnEnemy('ringmaster', c.x, c.y); b.aggro = true; b.seenMap = true;
    for (let i = 0; i < 6; i++) { const s = this.openSpot(c, 2, 5); if (s) this.spawnEnemy('reveler', s.x, s.y).aggro = true; }
    this.marks.push({ x: c.x, y: c.y, t: 150 }); this.announce('A gilded carnival wagon rolls in! Defeat the Ringmaster to open the Lanternlight Fair.');
  }
  addFestivalDecor(a, r) {
    const cols = ['#ffcf7a', '#ff9ab0', '#9ad0ff', '#c8ff9a'];
    for (const [dx, dy] of [[2, 2], [r.w - 2, 2], [2, r.h - 2], [r.w - 2, r.h - 2]]) { const x = r.x + dx, y = r.y + dy; if (!this.solid(x, y)) a.decor.push({ k: 'lantern', x, y, c: cols[ri(0, 3)] }); }
    if (Math.random() < 0.8) a.decor.push({ k: 'stall', x: r.x + r.w / 2 + rand(-2, 2), y: r.y + 1.6 });
  }
  drawDecor(ctx, d, T) {
    if (d.k === 'cannon') { // a deck cannon on a wooden carriage, pointing down the ship; it flashes when it fires
      const fired = this.t - (d.firedAt ?? -9) < 0.25; ctx.save(); ctx.rotate(d.dir); ctx.scale(1.5, 1.5);
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(-14, -9, 22, 18); ctx.fillStyle = '#2a1a10'; for (const wy of [-10, 6]) for (const wx of [-10, 2]) ctx.fillRect(wx, wy, 6, 4);
      ctx.fillStyle = '#1e1e24'; ctx.fillRect(-12, -5, 30, 10); ctx.fillRect(14, -7, 6, 14); ctx.fillStyle = '#5a5a66'; ctx.fillRect(-10, -4, 24, 2);
      if (fired) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glowSprite('#ffb040'), 8, -24, 48, 48); ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore(); return;
    }
    if (DECOR[d.k]) { DECOR[d.k](ctx, d, T, this); return; }
    if (d.k === 'mast') { // the ship's mast with a furled striped sail and a skull flag
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 4, 30, 10, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#3a2414'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 9, 0, 0, 6.28); ctx.fill(); ctx.fillStyle = '#5a3a22'; ctx.beginPath(); ctx.ellipse(0, -2, 16, 7, 0, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#4a2e1a'; ctx.fillRect(-6, -170, 12, 176); ctx.fillStyle = '#6a4428'; ctx.fillRect(-4, -170, 4, 176);
      ctx.fillStyle = '#4a2e1a'; ctx.fillRect(-46, -132, 92, 8); ctx.fillRect(-34, -84, 68, 7);
      for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#e8dcc0' : '#b83a2a'; ctx.fillRect(-42 + k * 14, -124, 14, 38 + Math.sin(T * 2 + k) * 2); }
      const fw = Math.sin(T * 5) * 3; ctx.fillStyle = '#141418'; ctx.beginPath(); ctx.moveTo(6, -170); ctx.lineTo(40 + fw, -164); ctx.lineTo(6, -150); ctx.fill(); ctx.fillStyle = '#e8e4dc'; ctx.fillRect(16, -163, 6, 6); ctx.fillRect(15, -158, 2, 2); ctx.fillRect(21, -158, 2, 2);
      return;
    }
    if (d.k === 'lantern') {
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + Math.sin(T * 3 + d.x) * 0.12; ctx.drawImage(glowSprite(d.c), -44, -52, 88, 88); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = '#3a2a22'; ctx.fillRect(-1, -18, 2, 18); ctx.fillStyle = d.c; ctx.fillRect(-6, -30, 12, 14); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -26, 4, 6); ctx.fillStyle = '#2a1a14'; ctx.fillRect(-7, -32, 14, 3); ctx.fillRect(-7, -17, 14, 2);
    } else {
      ctx.fillStyle = '#4a321c'; ctx.fillRect(-26, -6, 52, 20); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f0e8d8' : '#c0405a'; ctx.fillRect(-27 + i * 9, -24, 9, 18); } ctx.fillStyle = '#ffd34d'; for (let i = 0; i < 4; i++) ctx.fillRect(-18 + i * 11, 2, 6, 6);
    }
  }
  /** Positions for a minion formation, snapped to open floor. */
  formation(e, p, form, n, r = 5) {
    const ang = Math.atan2(p.y - e.y, p.x - e.x), out = [];
    const put = (x, y) => { const s = this.solid(x, y) ? this.openSpot({ x, y }, 0, 2) : { x, y }; if (s) out.push(s); };
    if (form === 'flank') for (const sg of [-1, 1]) put(p.x + Math.cos(ang + (sg * Math.PI) / 2) * 5, p.y + Math.sin(ang + (sg * Math.PI) / 2) * 5);
    else if (form === 'behind') for (let i = 0; i < n; i++) { const o = ang + (i - (n - 1) / 2) * 0.55; put(p.x + Math.cos(o) * 4.5, p.y + Math.sin(o) * 4.5); }
    else if (form === 'corners') for (let i = 0; i < 4; i++) { const o = 0.785 + i * 1.571; put(e.x + Math.cos(o) * 7, e.y + Math.sin(o) * 7); }
    else for (let i = 0; i < n; i++) { const o = ang + Math.PI + (i / n) * 6.283; put(e.x + Math.cos(o) * r, e.y + Math.sin(o) * r); }
    return out;
  }
  /** Spawn one stationary minion that fires its own pattern and expires. */
  spawnAdd(owner, q, mv) {
    if (this.enemies.length > 640) return null;
    const a = this.spawnEnemy(mv.e, q.x, q.y); a.addOwner = owner; a.aggro = true; a.max = a.hp = mv.hp || a.def.hp;
    a.add = { fire: mv.fire, every: mv.every, spd: mv.spd, dmg: mv.dmg, shots: mv.shots || 8, fan: mv.fan || 1, spread: mv.spread || 0.25, life: mv.life || 10, cd: (mv.every || 1.5) * 0.6, ph: 0 };
    this.burst(q.x, q.y, owner.def.pal[0], 14, 3); return a;
  }
  /** Telegraphed add call used by realm bosses (their old random summons). */
  callAdds(e, mv) {
    if (this.enemies.some((x) => x.addOwner === e && !x.dead)) return;
    const pts = this.formation(e, this.p, mv.form, mv.n, mv.r); for (const q of pts) this.tele({ ring: true, x: q.x, y: q.y, r: 0.9, t: mv.wind, col: '255,214,120' });
    this.pendingAdds.push({ e, mv, pts, t: mv.wind });
  }
  addTick(e, dt, p) {
    const A = e.add; if (A.dormant) return; A.life -= dt; if (A.life <= 0 || (e.addOwner && e.addOwner.dead)) { e.dead = true; this.burst(e.x, e.y, e.def.pal[1], 10, 2); return; }
    A.cd -= dt * this.md().rate; if (A.cd > 0) return; A.cd = A.every; const ang = Math.atan2(p.y - e.y, p.x - e.x), o = { col: e.def.pal[0], src: e.def.name, life: 4 };
    if (A.fire === 'aim') for (let i = 0; i < A.fan; i++) this.bullet(e.x, e.y, ang + (i - (A.fan - 1) / 2) * A.spread, A.spd, A.dmg, o);
    else if (A.fire === 'cross') { A.ph = A.ph ? 0 : 0.785; for (let i = 0; i < 4; i++) this.bullet(e.x, e.y, A.ph + i * 1.571, A.spd, A.dmg, o); }
    else { A.ph += 0.35; for (let i = 0; i < A.shots; i++) this.bullet(e.x, e.y, A.ph + (i / A.shots) * 6.283, A.spd, A.dmg, o); }
  }
  openDungeonPortal(x, y, d) { this.portals.push({ x, y, kind: 'dungeon', d, t: 120, mod: this.rollMod(d) }); }
  rollMod(d) {
    if (d && DUNGEONS[d]?.finale) return null;
    let r = Math.random(), T = null; for (const t of MOD_TIERS) { if (r < t.p) { T = t; break; } r -= t.p; }
    if (!T) return null; // 47.5%: no mods
    return buildMod(T.t, rollMods(T.t));
  }
  /** Active dungeon mod effects (neutral outside modded dungeons). */
  md() { return this.area.type === 'dungeon' && this.mod ? this.mod : NOMOD;
  }
  updateTraps(dt) {
    const p = this.p;
    for (const t of this.traps) {
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      if (t.kind === 'spikes') { t.t = (t.t + dt) % 3; if (t.t > 2.2) { if (!t.hit && d < t.r) { t.hit = true; this.hitPlayer(55, 'spike trap', true); } } else t.hit = false; }
      else if (d < t.r) { this.applyStatus('slowed', t.kind === 'frost' ? 0.8 : 0.4); if (t.kind === 'bog') p.hp = Math.max(1, p.hp - 7 * dt); }
    }
  }
  spawnSetPiece(id, x, y, r) {
    if (id === 'blossom') return this.spawnBlossom(x, y, r?.idx);
    if (SETPIECES[id]?.boss) return this.spSpawn(id, x, y, r);
    if (id === 'sinkhole') { for (let k = 0; k < 40 && this.safeAt(x, y, 7); k++) { const q = this.openSpot({ x, y }, 4, 16); if (q) { x = q.x; y = q.y; } } const e = this.spawnEnemy('sinkhole', x, y); e.rid = r?.idx; return e; }
    const pool = r ? r.def.pool : this.poolAt(x, y), rid = r?.idx;
    if (id === 'obelisk') { const o = this.spawnEnemy('obelisk', x, y); o.rid = rid; for (let i = 0; i < 4; i++) { const an = i * 1.571 + 0.78, c = this.spawnEnemy('crystal', x + Math.cos(an) * 3.5, y + Math.sin(an) * 3.5); c.guard = o; c.rid = rid; } return o; }
    if (id === 'nest') { const o = this.spawnEnemy('nest', x, y); o.pool = pool; o.rid = rid; return o; }
    if (id === 'wagon') { const w = this.spawnEnemy('wagon', x, y); w.rid = rid; for (let i = 0; i < 4; i++) { const sp = this.openSpot({ x, y }, 2, 4.5); if (sp) { const gd = this.spawnEnemy('reveler', sp.x, sp.y); gd.rid = rid; } } return w; }
    if (id === 'warcamp') {
      const top = pool.reduce((m, k) => (ENEMIES[k].hp > ENEMIES[m].hp ? k : m), pool[0]), cap = this.spawnEnemy(top, x, y); cap.max = cap.hp = cap.max * 3; cap.cap = true; cap.camp = true; cap.rid = rid;
      for (let i = 0; i < 4; i++) { const s = this.openSpot({ x, y }, 1.5, 4); if (s) this.spawnEnemy(pick(pool), s.x, s.y).rid = rid; } return cap;
    }
    const el = this.spawnEnemy('thistle', x, y); el.max = el.hp = el.max * 2; el.fey = true; el.rid = rid;
    for (let i = 0; i < 5; i++) this.spawnEnemy('sparkling', x + Math.cos(i * 1.257) * 2.5, y + Math.sin(i * 1.257) * 2.5);
    return el;
  }
  applyStatus(k, t) {
    const st = this.p.st; if (!(k in st) || this.clsImmune(k)) return;
    if (st[k] <= 0) this.text(this.p.x, this.p.y - 1.1, k, '#c46cff');
    st[k] = Math.max(st[k], t);
  }
  /** Each vault expansion adds a row of 8 slots; the price climbs with every row bought. */
  vaultCost() { const extra = Math.max(0, (this.save.vault.length - 64) / 8); return Math.round(2500 * (1 + 0.35 * extra) * (1 - this.perks().disc)); }
  buyVaultRow() { const c = this.vaultCost(); if (this.save.gold < c) { this.say('Not enough gold.', '#ff8a8a'); return; } this.save.gold -= c; this.save.vault.push(...Array(8).fill(null)); this.say(`Your vault grows to ${this.save.vault.length} slots.`, '#ffd34d'); this.persist(); this.ui(); }
  /** Character slots: 3 to start, more bought at the Merchant (the price climbs with each). */
  get SLOT_MAX() { return 12; }
  slotCount() { return 3 + (this.save.extraSlots || 0); }
  slotsLeft() { return this.SLOT_MAX - this.slotCount(); }
  slotCost() { return Math.round(4000 * (1 + 0.5 * (this.save.extraSlots || 0)) * (1 - this.perks().disc)); }
  buySlot() { const c = this.slotCost(); if (this.slotsLeft() <= 0) return; if (this.save.gold < c) { this.say('Not enough gold.', '#ff8a8a'); return; } this.save.gold -= c; this.save.extraSlots = (this.save.extraSlots || 0) + 1; this.say(`You now have ${this.slotCount()} character slots.`, '#ffd34d'); this.persist(); this.ui(); }
  packCost() { return Math.round(6000 * (1 + 0.5 * (this.char.packs || 0)) * (1 - this.perks().disc)); }
  buyPack() {
    const c = this.char, cost = this.packCost(); if ((c.packs || 0) >= 2) return;
    if (this.save.gold < cost) { this.say('Not enough gold for a backpack.', '#ff8a8a'); return; }
    const add = (c.packs || 0) === 0 ? 8 : 4; this.save.gold -= cost; c.packs = (c.packs || 0) + 1; c.inv = c.inv.concat(Array(add).fill(null)); this.say(`You bought backpack ${c.packs} of 2: ${add} more slots!`, '#ffd34d'); this.persist(); this.ui();
  }
  chatMsg(who, txt, col = '#fff') { this.chat.push({ txt: `${who}: ${txt}`, col, t: this.t }); if (this.chat.length > 60) this.chat.shift(); }
  /** The dungeon's boss is down: the portal that led here is gone for good. */
  /** The boss stage floor in the shrine halls: painted from the current guardian's danmaku, cross-fading between guardians. */
  stageDraw(ctx, ox, oy) {
    const a = this.area, R = a.pr, D2 = a.dl; let id = null, rect = null;
    if (R) { id = R.boss?.def?.id || (R.hall === 'bloomhall' ? 'lbramble' : R.hall === 'waning' ? (R.extra ? 'skyleviathan' : 'brasscrawler') : 'lanternwarden'); rect = [HALL.x0, HALL.y0, HALL.x1 - HALL.x0 + 1, HALL.y1 - HALL.y0 + 1]; }
    else if (D2) { id = D2.rivals?.[Math.min(D2.round, 4)] || 'charm'; rect = [DUEL.fx, DUEL.fy, DFW, DFH]; }
    if (!id) return; const st = (a.stage ||= {}), now = this.t; stepStage(st, id, Math.min(0.1, now - (st.last ?? now))); st.last = now;
    drawStage(ctx, st, rect[0], rect[1], rect[2], rect[3], ox, oy, TS, this.t);
  }
  dungeonDone() { const q = this.entryPortal; this.entryPortal = null; if (!q) return; q.t = 0; if (this.stash) this.stash.portals = this.stash.portals.filter((o) => o !== q); }
  announce(txt) { this.banner = { txt, t: this.t }; this.say(txt, '#ffd34d'); }
  command(raw) {
    const t = raw.trim(); if (!t) return;
    if (t[0] !== '/') { this.chatMsg(CLASSES[this.cls].name, t); this.mlChat(t); return; }
    const [cmd, ...rest] = t.slice(1).split(' '), arg = rest.join(' ').trim();
    switch (cmd.toLowerCase()) {
      case 'help': this.say('Commands: /help /nexus /stats /where /pet /gold /perf /score /guild <name> /clear', '#9fd8ff'); break;
      case 'nexus': this.nexusKey(); break;
      case 'stats': this.say(`Kills ${this.kills}. Fame if you died now: ${this.fame()}. Stats maxed: ${this.maxed()}/8.`, '#9fd8ff'); break;
      case 'where': this.say(`${this.area.name} at ${Math.round(this.p.x)}, ${Math.round(this.p.y)}.`, '#9fd8ff'); break;
      case 'gold': this.say(`You carry ${this.save.gold} gold.`, '#ffd34d'); break;
      case 'pet': { const d = this.getPet(); this.say(d ? `${d.name}, level ${d.lvl}: ${d.ab.map((k) => PET_ABILITIES[k]?.name || k).join(', ')}.` : 'You have no active pet.', '#9fd8ff'); break; }
      case 'guild': if (arg) { this.save.guild.name = arg.slice(0, 24); this.say(`Your guild is now ${this.save.guild.name}.`, '#7fd6a0'); } else this.say(`${this.save.guild.name}, rank ${GUILD_RANKS[this.guildRank()].name}.`, '#7fd6a0'); break;
      case 'perf': { const P = this.pools; this.say(`Pools free: enemies ${P.enemy.length}, shots ${P.shot.length}, enemy shots ${P.eshot.length}, particles ${P.fx.length}, texts ${P.text.length}. Created ${this.pstat.created}, reused ${this.pstat.reused}. Live: ${this.enemies.length} enemies, ${this.shots.length + this.eshots.length} shots.`, '#9fd8ff'); break; }
      case 'score': this.say(`Realm score: ${Math.floor(this.score)}%.`, '#ffd34d'); break;
      case 'clear': this.chat = []; break;
      default: this.say(`Unknown command /${cmd}. Try /help.`, '#ff8a8a');
    }
    this.persist();
  }
  cursorTarget(range) { const dx = this.mouse.x - innerWidth / 2, dy = this.mouse.y - innerHeight / 2 - this.lookOff, d = Math.min(range, Math.hypot(dx, dy) / TS), an = Math.atan2(dy, dx) - this.cam; return { x: this.p.x + Math.cos(an) * d, y: this.p.y + Math.sin(an) * d }; }
  aimAngle() { return Math.atan2(this.mouse.y - innerHeight / 2 - this.lookOff, this.mouse.x - innerWidth / 2) - this.cam; }

  /* ----- realm events, hazards, quest target ----- */
  updateEvents(dt) {
    const a = this.area, p = this.p;
    for (const q of this.qchests || []) { q.t += dt; if (q.t >= 1.4 && !q.open) { q.open = true; const D = DUNGEONS[q.d], def = ENEMIES[D.boss]; this.shake = 0.25; this.burst(q.x, q.y, D.color, 40, 7); this.burst(q.x, q.y, '#ffe9a8', 24, 5); sfx('unique');
        const loot = rollLoot(def, false, q.d, 1.5); /* the boss's own loot table, at 1.5x */ for (let k = 0; k < loot.length; k += 8) this.addBag(q.x + (k ? 1.2 : 0), q.y + 1.2, loot.slice(k, k + 8), true); this.addDust(dustFor(q.d) * 1.5, q.x, q.y); } }
    if (this.qchests?.length) this.qchests = this.qchests.filter((q) => q.t < 6);
    this.updateTraps(dt); if ((this._bagT = (this._bagT || 0) - dt) <= 0) { this._bagT = 0.25; this.clearPortalBags(); }
    if (this.banner && this.t - this.banner.t > 6) this.banner = null;
    this.npcT -= dt; if (this.npcT <= 0) { this.npcT = rand(25, 55); this.chatMsg(`[Guild] ${pick(this.save.guild.members)}`, pick(NPC_LINES), '#7fd6a0'); }
    for (let i = this.teles.length - 1; i >= 0; i--) { this.teles[i].t -= dt; if (this.teles[i].t <= 0) this.teles.splice(i, 1); }
    for (let i = this.pendingAdds.length - 1; i >= 0; i--) { const q = this.pendingAdds[i]; q.t -= dt; if (q.t <= 0) { this.pendingAdds.splice(i, 1); if (!q.e.dead) for (const pt of q.pts) this.spawnAdd(q.e, pt, q.mv); } }
    for (const h of this.hazards) {
      h.t -= dt;
      if (h.t <= 0 && !h.boom) {
        h.boom = true; this.burst(h.x, h.y, h.col || '#ff7a2a', 22, 5); if (Math.hypot(h.x - p.x, h.y - p.y) < h.r) this.hitPlayer(h.dmg || 90, h.src || this.hazardSrc || 'a meteor');
        if (h.n) for (let k = 0; k < h.n; k++) this.bullet(h.x, h.y, (k / h.n) * 6.283, h.spd || 4.5, Math.round((h.dmg || 50) * 0.7), { col: h.col, src: h.src, life: 3 });
        else this.enemies.forEach((e) => { if (Math.hypot(e.x - h.x, e.y - h.y) < h.r) this.damageEnemy(e, 150, true); });
      }
    }
    this.hazards = this.hazards.filter((h) => h.t > -0.3);
    this.marks.forEach((m) => { m.t -= dt; }); this.marks = this.marks.filter((m) => m.t > 0);
    if (a.type !== 'realm') return;
    if (this.closing > 0) { this.closing -= dt; if (this.closing <= 0) { this.say('The realm collapses around you!', '#ff8a8a'); this.enter('nexus'); return; } }
    if (this.finale > 0) { this.finale -= dt; if (this.finale <= 0) { this.finale = 0; this.say("The realm collapses into the Sovereign's Keep!", '#ff8a5a'); this.enter('dungeon', 'keep'); return; } }
    this.fairT -= dt; if (this.fairT <= 0) { this.fairT = rand(220, 340); this.spawnFairBoss(); }
    this.updateRegions(dt);
    this.evT -= dt; if (this.evT <= 0) { this.evT = rand(70, 110); this.startEvent(); }
    this.qT -= dt;
    if (this.qT <= 0) {
      this.qT = 1.5; let best = null, bs = 0;
      for (const e of this.enemies) { if (e.dead || (!e.def.boss && e.def.xp < 100)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d > 70) continue; const sc = e.def.xp / (1 + d / 50); if (sc > bs) { bs = sc; best = e; } }
      if (best !== this.qTarget) { this.qTarget = best; if (best) this.say(`New quest target: ${best.def.name}`, '#ffd34d'); }
    }
  }
  /** What the quest arrow points at, for its hover card. */
  encounterInfo(e) {
    const d = e.def, kind = e.spId ? 'Set piece guardian' : d.setpiece ? 'Set piece' : e.region && d.boss ? 'Region boss' : d.boss ? 'Realm boss' : d.id === 'obelisk' || d.nest || d.id === 'wagon' || e.fey || e.cap ? 'Realm event' : d.thief ? 'Loot imp' : 'Monster';
    const where = this.regionAt?.(e.x, e.y)?.def?.name, dist = Math.round(Math.hypot(e.x - this.p.x, e.y - this.p.y)), pct = Math.max(0, Math.round((e.hp / e.max) * 100));
    return { name: d.name, kind, where, dist, pct, tier: d.lt };
  }
  startEvent() {
    const p = this.p, z = Math.max(1, this.zoneAt(p.x, p.y)), r = Math.random();
    if (r < 0.4) {
      const c = this.openSpot(p, 22, 36); if (!c) return; const pool = this.poolAt(c.x, c.y);
      for (let i = 0; i < 8; i++) { const s = this.openSpot(c, 0, 5); if (s) this.spawnEnemy(pick(pool), s.x, s.y).aggro = true; }
      const cap = this.spawnEnemy(pool[pool.length - 1], c.x, c.y); cap.max = cap.hp = cap.max * 4; cap.cap = true; cap.aggro = true;
      this.marks.push({ x: c.x, y: c.y, t: 100 }); this.announce('Raiders have gathered! Their captain carries rich loot.');
    } else if (r < 0.7) {
      const c = this.openSpot(p, 18, 30); if (!c) return; const e = this.spawnEnemy('thief', c.x, c.y); e.aggro = true;
      this.marks.push({ x: c.x, y: c.y, t: 75 }); this.announce('A Loot Imp has been spotted! Catch it before it escapes.');
    } else { const s = this.openSpot(p, 5, 12); if (s) { this.portals.push({ x: s.x, y: s.y, kind: 'shrine', t: 90 }); this.marks.push({ x: s.x, y: s.y, t: 90 }); this.announce('A Blessing Shrine has appeared nearby.'); } }
  }

  /* ----- rendering ----- */
  render(ctx, mini) {
    const W = ctx.canvas.width, H = ctx.canvas.height, p = this.p, a = this.area, T = this.t, cam = this.cam, zoom = 1, rot = Math.abs(cam) > 0.001;
    const shx = this.shake > 0 ? Math.round((Math.random() - 0.5) * 14 * this.shake) : 0, shy = this.shake > 0 ? Math.round((Math.random() - 0.5) * 14 * this.shake) : 0, cyc = H / 2 + this.lookOff, ox = (rot ? W / 2 - p.x * TS : Math.round(W / 2 - p.x * TS)) + shx, oy = (rot ? cyc - p.y * TS : Math.round(cyc - p.y * TS)) + shy;
    const at = (x, y, fn) => { ctx.save(); ctx.translate(x * TS + ox, y * TS + oy); if (rot) ctx.rotate(-cam); fn(); ctx.restore(); };
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
    ctx.fillStyle = a.type === 'realm' ? '#0b1a30' : '#050508'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, cyc); ctx.rotate(cam); ctx.translate(-W / 2, -cyc);
    const rc = Math.abs(cam) > 0.001, R = (Math.hypot(W, H) / 2 + Math.abs(this.lookOff)) / TS / zoom + 2, hx = W / 2 / TS / zoom + 2, hy = (H / 2 + Math.abs(this.lookOff)) / TS / zoom + 2;
    const x0 = Math.max(0, Math.floor(p.x - (rc ? R : hx))), y0 = Math.max(0, Math.floor(p.y - (rc ? R : hy))), x1 = Math.min(a.W - 1, Math.ceil(p.x + (rc ? R : hx))), y1 = Math.min(a.H - 1, Math.ceil(p.y + (rc ? R : hy))), sz = rot ? TS + 1 : TS;
    const cx0 = Math.floor(x0 / CH), cx1 = Math.floor(x1 / CH), cy0 = Math.floor(y0 / CH), cy1 = Math.floor(y1 / CH), csz = CH * TS + (rot ? 1 : 0), wf = Math.floor(T * 2) % 2;
    this.frame++; this.chunkCap = Math.max(30, (cx1 - cx0 + 1) * (cy1 - cy0 + 1) + 8);
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const c = this.chunk(cx, cy); ctx.drawImage(wf && c.cv1 ? c.cv1 : c.cv, cx * CH * TS + ox, cy * CH * TS + oy, csz, csz);
    }
    if (a.enc) for (const E of a.enc) if (E.sealed) { ctx.fillStyle = `rgba(255,90,90,${0.35 + 0.2 * Math.sin(T * 5)})`; for (const [dx, dy] of E.room.doors) ctx.fillRect(dx * TS + ox, dy * TS + oy, TS, TS); }
    for (const tl of this.teles) { if (tl.ring) { const f = 1 - tl.t / tl.max, sx = tl.x * TS + ox, sy = tl.y * TS + oy; ctx.strokeStyle = `rgba(${tl.col},${0.4 + 0.5 * f})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, tl.r * TS * (1.6 - 0.6 * f), 0, 6.28); ctx.stroke(); ctx.fillStyle = `rgba(${tl.col},${0.12 + 0.2 * f})`; ctx.beginPath(); ctx.arc(sx, sy, tl.r * TS * 0.6, 0, 6.28); ctx.fill(); ctx.lineWidth = 1; continue; }
      ctx.save(); ctx.translate(tl.x * TS + ox, tl.y * TS + oy); ctx.rotate(tl.ang); ctx.fillStyle = `rgba(${tl.col},${0.12 + 0.3 * (1 - tl.t / tl.max)})`; ctx.fillRect(0, (-tl.w * TS) / 2, tl.len * TS, tl.w * TS); ctx.restore(); }
    for (const h of this.hazards) {
      const sx = h.x * TS + ox, sy = h.y * TS + oy, k = h.t > 0 ? Math.max(0, 1 - h.t / (h.max || 1.1)) : 0, f = h.t > 0 ? 0 : Math.max(0, 1 + h.t / 0.3);
      ctx.fillStyle = h.t > 0 ? `rgba(255,80,40,${0.1 + 0.3 * k})` : `rgba(255,190,80,${0.6 * f})`; ctx.beginPath(); ctx.arc(sx, sy, h.r * TS, 0, 6.28); ctx.fill();
      if (h.t > 0) { ctx.strokeStyle = '#ff7a3a'; ctx.stroke(); }
    }
    for (const tr of this.traps) {
      const sx = tr.x * TS + ox, sy = tr.y * TS + oy; if (Math.hypot(tr.x - p.x, tr.y - p.y) * TS > Math.hypot(W, H) / 2 / zoom + 80) continue;
      if (tr.kind === 'bog' || tr.kind === 'frost') { ctx.fillStyle = tr.kind === 'frost' ? 'rgba(150,210,255,.4)' : 'rgba(90,150,60,.45)'; ctx.beginPath(); ctx.arc(sx, sy, tr.r * TS, 0, 6.28); ctx.fill(); ctx.fillStyle = 'rgba(160,230,110,.5)'; ctx.fillRect(sx - 4 + Math.sin(T * 2 + tr.x) * 8, sy - 3, 6, 6); }
      else { const warn = tr.t > 1.6 && tr.t <= 2.2, on = tr.t > 2.2; ctx.fillStyle = on ? '#cfd8e8' : warn ? 'rgba(255,70,70,.45)' : 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(sx, sy, tr.r * TS, 0, 6.28); ctx.fill(); if (on) { ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const an = i * 1.047; ctx.fillRect(sx + Math.cos(an) * 12 - 2, sy + Math.sin(an) * 12 - 8, 4, 12); } } }
    }
    for (const b of this.beacons) at(b.x, b.y, () => { ctx.scale(1.2, 1.2); this.drawBeacon(ctx, b); });
    for (const z of this.zones) {
      const sx = z.x * TS + ox, sy = z.y * TS + oy, c = z.k === 'heal' ? '255,207,122' : z.k === 'dew' ? '154,208,255' : z.k === 'slow' ? '160,220,255' : z.k === 'grove' ? '110,210,90' : '255,120,60', al = Math.min(1, z.t) * (0.16 + Math.sin(T * 4) * 0.04);
      ctx.fillStyle = `rgba(${c},${al})`; ctx.beginPath(); ctx.arc(sx, sy, z.r * TS, 0, 6.28); ctx.fill(); ctx.strokeStyle = `rgba(${c},${Math.min(1, al * 3)})`; ctx.stroke();
    }
    this.stageDraw(ctx, ox, oy);
    if (this.area.putty) { const r0 = Math.hypot(W, H) / 2 / zoom / TS + 2; this.pzFloor(ctx, ox, oy, TS, Math.floor(p.x - r0), Math.floor(p.y - r0), Math.ceil(p.x + r0), Math.ceil(p.y + r0)); }
    this.tzDraw(ctx, at, ox, oy, TS); this.scDraw(ctx, ox, oy, TS); this.domDraw(ctx, at, ox, oy, TS, 'floor');
    const dfar = Math.hypot(W, H) / 2 + 100; if (a.type === 'realm') for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { // trees and boulders stand upright like other objects; only floors and walls turn with the camera
      const i = ty * a.W + tx; if (a.tiles[i] !== 3) continue; const rg = a.reg && this.regions[a.reg[i]], v = (tx * 7 + ty * 13) % 4, spr = darkObstacle(rg ? regionObstacle(rg.id, v) : obstacleSprite(a.zone[i], v));
      at(tx + 0.5, ty + 0.5, () => ctx.drawImage(spr, -TS / 2, -TS / 2, TS, TS)); }
    for (const d of a.decor || []) { if (Math.abs(d.x - p.x) * TS > dfar || Math.abs(d.y - p.y) * TS > dfar) continue; at(d.x, d.y, () => this.drawDecor(ctx, d, T)); }
    this.trDraw(ctx, at);
    for (const o of a.objects || []) this.drawObject(ctx, o, at);
    this.mlDraw(ctx, at, ox, oy, 'under'); this.prDraw(ctx, at, ox, oy, 'under');
    for (const b of this.bags) at(b.x, b.y, () => {
      const bob = Math.sin(T * 3 + b.x) * 2; ctx.drawImage(shadowImg(), -13, 9, 26, 10);
      if (b.rank >= 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 + Math.sin(T * 4) * 0.15; ctx.drawImage(glowSprite(b.color), -24, -26 + bob, 48, 48); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
      if (b.unique) {
        ctx.globalCompositeOperation = 'lighter'; const pulse = 0.5 + 0.5 * Math.sin(T * 3);
        ctx.globalAlpha = 0.35 + pulse * 0.15; ctx.drawImage(glowSprite('#ffffff'), -18, -230, 36, 240); ctx.globalAlpha = 0.25 + pulse * 0.1; ctx.drawImage(glowSprite('#ffe9a8'), -40, -46, 80, 80);
        ctx.globalAlpha = 0.5 + pulse * 0.3; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 14, 22 + pulse * 6, 8 + pulse * 2, 0, 0, 6.28); ctx.stroke(); ctx.lineWidth = 1;
        ctx.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { const an = T * 1.6 + (k * 6.283) / 6, rx = Math.cos(an) * 26, ry = Math.sin(an) * 10 - 6, sz = 2 + (k % 2) * 1.5; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(T * 5 + k); ctx.fillRect(rx - sz / 2, ry - 0.5, sz, 1.5); ctx.fillRect(rx - 0.75, ry - sz / 2, 1.5, sz); }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      }
      ctx.drawImage(bagSprite(b.color, b.kind), -18, -20 + bob); if (b === this.nearBag) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(-21, -23, 42, 42); ctx.lineWidth = 1; }
    });
    for (const q of this.portals) at(q.x, q.y, () => { ctx.scale(1.2, 1.2); this.drawPortal(ctx, q); });
    const far = Math.hypot(W, H) / 2 / zoom + 100;
    for (const e of this.enemies) {
      if (Math.hypot(e.x - p.x, e.y - p.y) * TS > far) continue;
      at(e.x, e.y, () => {
        const moving = Math.hypot(e.x - (e.px0 ?? e.x), e.y - (e.py0 ?? e.y)) > 0.001; e.px0 = e.x; e.py0 = e.y; if (moving) e.mvT = 0.15; else if (e.mvT > 0) e.mvT -= 1 / 60;
        const flies = enemyFlies(e.def), walk = e.mvT > 0, fr = flies ? Math.floor(T * 9 + e.t) % 2 : walk ? Math.floor(e.t * 8) % 2 : e.def.ai !== 'turret' && Math.floor(e.t * 1.4) % 4 === 0 ? 1 : 0;
        const spr = enemySprite(e.def, fr), hh = spr.height / 2, still = e.def.ai === 'turret', ph = e.t * (walk ? 9 : 4), sq = still ? 0 : Math.sin(ph) * (walk ? 0.05 : 0.03), bob = still ? 0 : flies ? 3 + Math.sin(T * 4 + e.t) * 3 : walk ? Math.abs(Math.sin(ph)) * 3 : 0;
        const born = Math.min(1, (e.age ?? 1) / 0.28), pop = born < 1 ? 1 - Math.pow(1 - born, 3) * (1 - born * 1.6) : 1, atk = e.atkT > 0 ? e.atkT / 0.14 : 0; // spawn grow-in and attack recoil
        if (pop !== 1 || atk) ctx.scale(pop * (1 + atk * 0.1), pop * (1 - atk * 0.08));
        if (e.def.boss) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.26 + Math.sin(T * 3) * 0.08; ctx.drawImage(glowSprite(e.def.pal[0]), -spr.width * 0.9, -hh - spr.height * 0.4, spr.width * 1.8, spr.height * 1.8); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
        { const rx = spr.width * 0.38, ry = spr.height * 0.1; ctx.drawImage(shadowImg(), -rx, hh - 2 - ry, rx * 2, ry * 2); }
        ctx.save(); ctx.translate(0, hh - bob); ctx.scale((e.x < p.x ? 1 : -1) * (1 - sq), 1 + sq); ctx.drawImage(spr, -spr.width / 2, -spr.height);
        if (e.flash > 0 || atk > 0.5) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.flash > 0 ? 0.75 : 0.35; ctx.drawImage(spr, -spr.width / 2, -spr.height); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
        if (e.redT > 0 && Math.sin(T * 30) > -0.2) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.85; ctx.drawImage(glowSprite('#ff2a2a'), -spr.width * 0.7, -spr.height * 1.2, spr.width * 1.4, spr.height * 1.4); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; } // flashing red: a big attack is coming
        ctx.restore();
        if (e.armorT > 0 || e.defMul > 1) { ctx.strokeStyle = 'rgba(200,210,230,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, spr.width * 0.6, 0, 6.28); ctx.stroke(); ctx.lineWidth = 1; }
        if (e.talk) { // speech bubble
          ctx.font = '600 14px "Pixelify Sans", monospace'; const tw = ctx.measureText(e.talk.txt).width, bw = tw + 16, bh = 22, top = -hh - 50;
          ctx.globalAlpha = Math.min(1, e.talk.t * 3); ctx.fillStyle = 'rgba(250,246,236,.95)'; ctx.fillRect(-bw / 2, top, bw, bh); ctx.beginPath(); ctx.moveTo(-6, top + bh); ctx.lineTo(6, top + bh); ctx.lineTo(0, top + bh + 7); ctx.fill();
          ctx.strokeStyle = '#2a1a14'; ctx.lineWidth = 2; ctx.strokeRect(-bw / 2, top, bw, bh); ctx.lineWidth = 1; ctx.fillStyle = '#2a1a14'; ctx.textAlign = 'center'; ctx.fillText(e.talk.txt, 0, top + 16); ctx.globalAlpha = 1;
        }
        if (e.def.boss && this.enemies.some((x) => x.guard === e && !x.dead)) { ctx.strokeStyle = 'rgba(120,200,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, spr.width * 0.62, 0, 6.28); ctx.stroke(); ctx.lineWidth = 1; }
        if (e.stun > 0) { ctx.fillStyle = '#ffe27a'; ctx.fillRect(-4, -hh - 8, 8, 4); }
        if (e.burn > 0) { ctx.fillStyle = '#ff7a3a'; ctx.fillRect(-12, -hh - 8, 6, 4); }
        if (e.slow > 0) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(6, -hh - 8, 6, 4); }
        if (e.elite) { ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, spr.width * 0.55, 0, 6.28); ctx.stroke(); ctx.lineWidth = 1; }
        if (e === this.qTarget) { ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(0, -hh - 10); ctx.lineTo(-7, -hh - 24); ctx.lineTo(7, -hh - 24); ctx.fill(); }
        const w = Math.max(36, spr.width * 0.9), by = hh + 4, ratio = Math.max(0, e.hp / e.max);
        if (e.region && e.def.boss) { const wa = e.region.pieces.filter((q) => !q.dead).length; ctx.fillStyle = '#9fd8ff'; for (let i = 0; i < wa; i++) ctx.fillRect(-20 + i * 11, by + 9, 9, 4); }
        if (e.hp < e.max || e.def.boss || e.cap) {
          e.lag = Math.max(ratio, (e.lag ?? ratio) - 0.012); ctx.fillStyle = '#05030a'; ctx.fillRect(-w / 2 - 2, by - 2, w + 4, 9); ctx.fillStyle = '#2a2230'; ctx.fillRect(-w / 2, by, w, 5);
          ctx.fillStyle = '#f4ecff'; ctx.fillRect(-w / 2, by, w * e.lag, 5);
          ctx.fillStyle = e.def.boss ? '#e84a4a' : e.cap ? '#ffd34d' : ratio > 0.5 ? '#6fd46a' : ratio > 0.25 ? '#e0b040' : '#e0503a'; ctx.fillRect(-w / 2, by, w * ratio, 5);
          ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-w / 2, by, w * ratio, 1.5); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-w / 2, by + 3.5, w * ratio, 1.5);
        }
      });
    }
    const pet = this.pet, drawPet = () => at(pet.x, pet.y, () => {
      const spr = petSprite(pet.d.sp), mv = Math.min(1, (pet.speed || 0) / 3), hop = -Math.abs(Math.sin(T * 11)) * 5 * mv, breathe = pet.sitting ? Math.sin(T * 2.4) * 0.8 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0, spr.height / 2 - 2, spr.width * 0.3 * (1 + hop / 30), 4, 0, 0, 6.28); ctx.fill();
      const land = mv * (1 - Math.min(1, Math.abs(Math.sin(T * 11)) * 3)); ctx.save(); ctx.translate(0, spr.height / 2); ctx.scale((pet.face < 0 ? -1 : 1) * (1 + land * 0.14), 1 - land * 0.14 + (hop < -2 ? 0.06 : 0) + breathe * 0.012); ctx.drawImage(spr, -spr.width / 2, -spr.height + hop + (pet.sitting ? 3 : 0) - breathe); ctx.restore();
      if (pet.fury > 0) { const v = PET_ABILITIES.fury.at(pet.d.lvl), k = pet.fury / v.charge; ctx.strokeStyle = `rgba(255,90,58,${0.35 + 0.5 * k})`; ctx.lineWidth = 2 + 2 * k; ctx.beginPath(); ctx.arc(0, 0, 10 + k * v.r * TS * 0.5 * (0.5 + 0.5 * k), 0, 6.28); ctx.stroke(); ctx.lineWidth = 1; }
    });
    const dc = this.decoy; if (dc && pet) at(dc.x, dc.y, () => { const spr = petSprite(pet.d.sp), pl = 0.5 + 0.5 * Math.sin(T * 8); ctx.globalAlpha = 0.45 + 0.3 * pl; ctx.drawImage(spr, -spr.width / 2, -spr.height / 2); ctx.globalAlpha = 1; ctx.strokeStyle = `rgba(200,176,255,${0.3 + 0.4 * pl})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 22 + pl * 6, 0, 6.28); ctx.stroke(); ctx.lineWidth = 1; });
    if (pet) drawPet();
    at(p.x, p.y, () => {
      const fr = p.moving ? Math.floor(T * 9) % 2 : 0, bob = p.moving ? Math.abs(Math.sin(T * 9)) * 2 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(0, 21, 15, 6, 0, 0, 6.28); ctx.fill();
      const face = this.mouse.x < W / 2 ? -1 : 1, rc = p.recoil || 0, br = p.moving ? 0 : Math.sin(T * 2.6) * 0.025;
      ctx.save(); ctx.translate(-face * rc * 3, 20); if (p.moving) ctx.rotate(Math.sin(T * 9) * 0.05); ctx.scale(face * (1 + rc * 0.05 - br * 0.5), 1 - rc * 0.04 + br); ctx.translate(0, -20); ctx.globalAlpha = p.st.invis > 0 ? 0.35 : 1; { const ps = playerSprite(this.cls, this.char.skin, fr); ctx.drawImage(ps, -ps.width / 2, 22 - ps.height - bob); }
      if (rc > 0.4) { const wc = item(this.char.eq[0])?.color || '#fff'; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (rc - 0.4) * 1.4; ctx.drawImage(glowSprite(wc), 6, -18 - bob, 30, 30); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = p.st.invis > 0 ? 0.35 : 1; }
      if (p.hurt > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.8, p.hurt * 3); { const ps = playerSprite(this.cls, this.char.skin, fr); ctx.drawImage(ps, -ps.width / 2, 22 - ps.height - bob); } ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore(); ctx.globalAlpha = 1;
      if (this.tileAt(p.x, p.y) === 2) { ctx.fillStyle = 'rgba(52,118,186,.82)'; ctx.beginPath(); ctx.ellipse(0, 16, 19, 8, 0, 0, 6.28); ctx.fill(); const rp = (T * 1.5) % 1; ctx.strokeStyle = `rgba(220,240,255,${0.7 - rp * 0.7})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 16, 14 + rp * 14, 5 + rp * 5, 0, 0, 6.28); ctx.stroke(); }
      if (p.st.armored > 0) { ctx.strokeStyle = '#cfd8e3'; ctx.beginPath(); ctx.arc(0, 0, 28, 0, 6.28); ctx.stroke(); }
      if (p.st.berserk > 0) { ctx.strokeStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(T * 12) * 2, 0, 6.28); ctx.stroke(); }
      // status icons float above your head
      const buffs = Object.keys(p.st).filter((k) => p.st[k] > 0 && !NEG_STATUS.includes(k)); let n = 0; for (const k of NEG_STATUS) if (p.st[k] > 0) n++;
      if (buffs.length) { buffs.forEach((k, i) => { const x0 = (i - (buffs.length - 1) / 2) * 18 - 8; ctx.globalAlpha = p.st[k] < 1 ? 0.4 + 0.6 * (Math.sin(T * 14) * 0.5 + 0.5) : 0.95; ctx.drawImage(statusIcon(k), x0, n ? -72 : -54, 16, 16); }); ctx.globalAlpha = 1; } // buffs sit above debuffs
      if (n) { let i = 0; for (const k of NEG_STATUS) if (p.st[k] > 0) { const ic = statusIcon(k), x0 = (i - (n - 1) / 2) * 20 - 9; ctx.globalAlpha = p.st[k] < 1 ? 0.4 + 0.6 * (Math.sin(T * 14) * 0.5 + 0.5) : 1; ctx.drawImage(ic, x0, -54, 18, 18); i++; } ctx.globalAlpha = 1; }
    });
    this.mlDraw(ctx, at, ox, oy, 'over'); this.prDraw(ctx, at, ox, oy, 'over'); this.dlDraw(ctx, at, ox, oy, 'over'); this.enDraw(ctx, at); this.clsDraw(ctx, at);
    for (const q of this.qchests || []) at(q.x, q.y, () => { const spr = chestSprite(q.d, q.open), w = spr.width * 1.6, h = spr.height * 1.6, sh = !q.open ? Math.sin(q.t * 40) * Math.min(1, q.t) * 2 : 0, al = q.t > 5 ? Math.max(0, 6 - q.t) : 1; ctx.globalAlpha = al;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (0.35 + Math.sin(T * 5) * 0.1); ctx.drawImage(glowSprite(DUNGEONS[q.d].color), -w * 0.8, -h * 1.1, w * 1.6, w * 1.6); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al;
      ctx.imageSmoothingEnabled = false; ctx.drawImage(spr, -w / 2 + sh, -h + 6, w, h); ctx.globalAlpha = 1; });
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5;
    for (const b of this.shots) ctx.drawImage(glowSprite(b.col), b.x * TS + ox - 16, b.y * TS + oy - 16, 32, 32);
    for (const b of this.eshots) ctx.drawImage(glowSprite(b.col), b.x * TS + ox - 18, b.y * TS + oy - 18, 36, 36);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (const b of this.shots) {
      const sx = b.x * TS + ox, sy = b.y * TS + oy;
      { const sp = Math.hypot(b.vx, b.vy) || 1, tl = Math.min(34, sp * 2.2); ctx.globalAlpha = 0.35; ctx.strokeStyle = b.col; ctx.lineWidth = b.shape === 'orb' ? 5 : 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - (b.vx / sp) * tl, sy - (b.vy / sp) * tl); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.lineCap = 'butt'; } // motion trail
      if (b.shape === 'orb') { ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sx - 1, sy - 1, 3, 0, 6.28); ctx.fill(); }
      else {
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.atan2(b.vy, b.vx));
        if (b.shape === 'slash') { ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -9, 10, 0); ctx.quadraticCurveTo(0, -3, -8, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(2, -2, 5, 1.5); }
        else if (b.shape === 'star') { ctx.rotate(this.t * 18); ctx.fillStyle = b.col; for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(-3, -3); ctx.lineTo(0, -12); ctx.lineTo(3, -3); ctx.fill(); } ctx.fillStyle = '#3a3a4a'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 6.28); ctx.fill(); }
        else if (b.shape === 'note') { ctx.rotate(-Math.atan2(b.vy, b.vx)); ctx.fillStyle = b.col; ctx.beginPath(); ctx.ellipse(-2, 4, 5, 3.6, -0.4, 0, 6.28); ctx.fill(); ctx.fillRect(2, -10, 2, 14); ctx.fillRect(2, -10, 7, 3); }
        else { ctx.fillStyle = b.col; ctx.fillRect(-12, -1.5, 20, 3); ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(14, 0); ctx.lineTo(8, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-2, -0.5, 9, 1.5); }
        ctx.restore();
      }
    }
    for (const b of this.eshots) {
      const sx = b.x * TS + ox, sy = b.y * TS + oy;
      if (b.look && this.mlShot(ctx, b, sx, sy, T)) continue;
      if (b.look === 'dust') { const pl = 0.5 + 0.5 * Math.sin(T * 6 + b.ox * 3), r = 9 * (b.sz || 1) * Math.min(1, b.age * 4 + 0.4); ctx.globalAlpha = Math.min(0.85, b.life * 0.6); ctx.fillStyle = '#7a5aa8'; ctx.beginPath(); ctx.arc(sx, sy, r + 2, 0, 6.28); ctx.fill(); ctx.fillStyle = '#d8c0ff'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 4 + pl * 6, sy - 3, 2, 2); ctx.fillRect(sx + 2 - pl * 5, sy + 2, 2, 2); ctx.globalAlpha = 1; continue; } // stunning moth dust
      if (b.st) { const spr = statusShotSprite(b.st[0]), z = b.sz || 1; ctx.save(); ctx.translate(sx, sy); ctx.rotate(T * 5); ctx.drawImage(spr, (-spr.width / 2) * z, (-spr.height / 2) * z, spr.width * z, spr.height * z); ctx.restore(); continue; }
      if (b.look === 'cannon' || b.look === 'coconut') { // iron cannonballs (and thrown coconuts): dark, heavy, with a rim light
        const r = 8 * (b.sz || 1), nut = b.look === 'coconut'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sx, sy, r + 2, 0, 6.28); ctx.fill();
        ctx.fillStyle = nut ? '#6a4424' : '#34343c'; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.28); ctx.fill(); ctx.fillStyle = nut ? '#a8794a' : '#8a8a96'; ctx.beginPath(); ctx.arc(sx - r * 0.35, sy - r * 0.35, r * 0.35, 0, 6.28); ctx.fill();
        if (!nut && b.sz >= 2) { ctx.strokeStyle = 'rgba(255,120,60,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx, sy, r + 3, 0, 6.28); ctx.stroke(); ctx.lineWidth = 1; } continue;
      }
      if (b.look === 'bar' || b.look === 'key' || b.look === 'shard') { // SCP looks: a redaction bar, a spinning rusty key, a red ice shard
        ctx.save(); ctx.translate(sx, sy);
        if (b.look === 'bar') { ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-12, -5, 24, 10); ctx.fillStyle = '#050505'; ctx.fillRect(-11, -4, 22, 8); }
        else if (b.look === 'key') { ctx.rotate(T * 10); ctx.strokeStyle = '#1a1008'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-4, 0, 4, 0, 6.28); ctx.moveTo(0, 0); ctx.lineTo(9, 0); ctx.stroke(); ctx.strokeStyle = b.col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(-4, 0, 4, 0, 6.28); ctx.moveTo(0, 0); ctx.lineTo(9, 0); ctx.lineTo(9, 4); ctx.moveTo(6, 0); ctx.lineTo(6, 3); ctx.stroke(); }
        else { ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.fillStyle = '#3a0008'; ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(0, -6); ctx.lineTo(-9, 0); ctx.lineTo(0, 6); ctx.fill(); ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(0, -4); ctx.lineTo(-7, 0); ctx.lineTo(0, 4); ctx.fill(); ctx.fillStyle = '#ffd0d8'; ctx.fillRect(-1, -1, 4, 2); }
        ctx.restore(); ctx.lineWidth = 1; continue;
      }
      if (b.look === 'cutlass') { // a spinning curved blade
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(T * 14); ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 7, -0.4, 2.4); ctx.stroke(); ctx.strokeStyle = '#e8eef8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 7, -0.4, 2.4); ctx.stroke(); ctx.fillStyle = '#ffd34d'; ctx.fillRect(-2, -9, 4, 4); ctx.restore(); ctx.lineWidth = 1; continue;
      }
      ctx.fillStyle = b.ap ? '#fff' : '#10060a'; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, 6.28); ctx.fill(); ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 1, sy - 2, 3, 3);
    }
    this.mlDraw(ctx, at, ox, oy, 'top'); this.pzDark(ctx, ox, oy, TS, W / zoom, H / zoom); this.tzDark(ctx, ox, oy, TS, W / zoom, H / zoom); this.domDraw(ctx, at, ox, oy, TS, 'top'); this.gosDraw(ctx, ox, oy, TS); this.scFxDraw(ctx, ox, oy, TS);
    ctx.globalCompositeOperation = 'lighter'; for (const f of this.fx) { ctx.globalAlpha = Math.min(1, f.life * 2.5); ctx.fillStyle = f.col; ctx.fillRect(f.x * TS + ox, f.y * TS + oy, f.size, f.size); } ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.font = '600 15px "Pixelify Sans", monospace'; ctx.textAlign = 'center';
    { // the true hitbox: a small red dot (radius 0.2 tiles counting the bullet), always drawn on top of everything
      const hx = p.x * TS + ox, hy = p.y * TS + oy; if (this.focus) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(hx, hy, HELL.graze * TS, T * 2, T * 2 + 5.2); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = 'rgba(255,40,60,.35)'; ctx.beginPath(); ctx.arc(hx, hy, 10, 0, 6.28); ctx.fill(); } ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = '#ff2a3a'; ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, 6.28); ctx.fill();
    }
    for (const c of this.corpses) at(c.x, c.y, () => { // death: a white flash, then the body puffs up, rises and fades
      const k = c.t / 0.42, spr = enemySprite(c.def), hh = spr.height / 2, s2 = 1 + (1 - k) * 0.35; ctx.translate(0, hh - (1 - k) * 8); ctx.scale((c.flip ? 1 : -1) * s2, s2 * (0.85 + 0.15 * k));
      ctx.globalAlpha = k * k; ctx.drawImage(spr, -spr.width / 2, -spr.height); if (k > 0.7) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (k - 0.7) * 3; ctx.drawImage(spr, -spr.width / 2, -spr.height); ctx.globalCompositeOperation = 'source-over'; } ctx.globalAlpha = 1;
    });
    ctx.lineJoin = 'round'; for (const x of this.texts) at(x.x, x.y, () => { const k = Math.min(1, (0.9 - x.life) * 10), s = 0.7 + 0.45 * k - 0.15 * Math.max(0, k - 0.6); ctx.globalAlpha = Math.min(1, x.life * 2); ctx.scale(s, s); ctx.lineWidth = 4; ctx.strokeStyle = '#0a0610'; ctx.strokeText(x.txt, 0, 0); ctx.fillStyle = x.col; ctx.fillText(x.txt, 0, 0); ctx.globalAlpha = 1; });
    if (this.showLoot) for (const b of this.bags) {
      const its = b.items.filter(Boolean); if (!its.length || Math.hypot(b.x - p.x, b.y - p.y) * TS > Math.hypot(W, H) / 2 / zoom + 60) continue;
      at(b.x, b.y, () => its.forEach((id, i) => { const x = (i - (its.length - 1) / 2) * 30; ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(x - 14, -50, 28, 28); ctx.strokeStyle = TIER_COLORS[item(id).tier ?? 3]; ctx.strokeRect(x - 14, -50, 28, 28); ctx.drawImage(itemIconCanvas(id), x - 12, -48, 24, 24); const rr = item(id).rarity; if (rr) { ctx.fillStyle = RARITY[rr].color; for (let q = 0; q < rr; q++) ctx.fillRect(x + 9 - q * 4, -27, 3, 3); } }));
    }
    ctx.restore();
    this.dlHud(ctx, W, H); this.tzHud(ctx, W); this.domHud(ctx, W, H); this.scHud(ctx, W, H);
    if (p.hurt > 0) { ctx.fillStyle = `rgba(255,30,30,${Math.min(0.26, p.hurt)})`; ctx.fillRect(0, 0, W, H); }
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,248,220,${Math.min(0.4, this.flash)})`; ctx.fillRect(0, 0, W, H); }
    for (const b of this.bags) { // edge-of-screen pointer to any unique bag out of view
      if (!b.unique) continue; const dx = (b.x - p.x) * TS, dy = (b.y - p.y) * TS, c = Math.cos(cam), sn = Math.sin(cam), sx = W / 2 + dx * c - dy * sn, sy = cyc + dx * sn + dy * c;
      if (sx > 20 && sy > 20 && sx < W - 270 && sy < H - 20) continue; if (Math.hypot(dx, dy) > 70 * TS) continue;
      const an = Math.atan2(sy - cyc, sx - W / 2), rr = Math.min(W, H) * 0.42; ctx.save(); ctx.translate(W / 2 + Math.cos(an) * rr, cyc + Math.sin(an) * rr); ctx.rotate(an);
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(T * 6); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-6, -10); ctx.lineTo(-2, 0); ctx.lineTo(-6, 10); ctx.fill(); ctx.strokeStyle = '#ffd34d'; ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
    }
    const qt = this.qTarget; this.arrowAt = null;
    if (qt && !qt.dead) {
      const dx = (qt.x - p.x) * TS * zoom, dy = (qt.y - p.y) * TS * zoom, c = Math.cos(cam), s = Math.sin(cam), sx = W / 2 + dx * c - dy * s, sy = cyc + dx * s + dy * c;
      if (sx < 20 || sy < 20 || sx > W - 270 || sy > H - 20) { const ang = Math.atan2(sy - cyc, sx - W / 2), rr = Math.min(W, H) * 0.38; this.arrowAt = { x: W / 2 + Math.cos(ang) * rr, y: cyc + Math.sin(ang) * rr, e: qt }; ctx.save(); ctx.translate(W / 2 + Math.cos(ang) * rr, cyc + Math.sin(ang) * rr); ctx.rotate(ang); ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.fill(); ctx.restore(); }
    }
    if (mini && T - (this.miniT ?? -1) > 0.07) { this.miniT = T; this.renderMini(mini); }
  }
  drawObject(ctx, o, at) {
    at(o.x, o.y, () => {
      ctx.scale(1.2, 1.2); const r = rng(o.k.length * 99 + 7), T = this.t;
      if (o.k === 'fountain' || o.k === 'centerpiece') {
        const big = o.k === 'centerpiece' ? 1.7 : 1; ctx.scale(big, big);
        ctx.fillStyle = '#8d8698'; ctx.beginPath(); ctx.ellipse(0, 8, 26, 12, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = '#5c5670'; ctx.beginPath(); ctx.ellipse(0, 8, 21, 8.5, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#3f8fd8'; ctx.beginPath(); ctx.ellipse(0, 8, 19, 7, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(-10 + Math.sin(T * 2) * 4, 6, 8, 2); ctx.fillRect(4 - Math.sin(T * 2) * 4, 10, 6, 2);
        ctx.fillStyle = '#a8a2b8'; ctx.fillRect(-4, -18, 8, 26); ctx.fillRect(-9, -20, 18, 5);
        for (let k = 0; k < 6; k++) { const ph = (T * 1.6 + k / 6) % 1, sx = (k % 2 ? 1 : -1) * (3 + ph * 12), sy = -20 - Math.sin(ph * Math.PI) * 14 + ph * 26; ctx.fillStyle = `rgba(170,220,255,${1 - ph})`; ctx.fillRect(sx - 2, sy, 4, 4); }
        if (o.heal) { const gl = 0.25 + 0.15 * Math.sin(T * 3); ctx.fillStyle = `rgba(123,255,154,${gl})`; ctx.fillRect(-2, -30, 4, 4); }
      }
      else if (o.k === 'vault') { ctx.fillStyle = '#5a3a1f'; ctx.fillRect(-24, -14, 48, 32); ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-24, -14, 48, 12); ctx.fillStyle = '#d4b45a'; ctx.fillRect(-4, -4, 8, 10); ctx.fillStyle = '#2a1a0a'; ctx.fillRect(-24, 2, 48, 3); }
      else if (o.k === 'pets') { ctx.fillStyle = '#3e7a33'; ctx.fillRect(-28, -20, 56, 40); ctx.fillStyle = '#4f9a46'; for (let i = 0; i < 9; i++) ctx.fillRect(-26 + r() * 50, -18 + r() * 36, 4, 4); ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.strokeRect(-28, -20, 56, 40); ctx.lineWidth = 1; const n = PET_SPECIES.length; ctx.drawImage(petSprite(((Math.floor(T / 3) % n) + n) % n), -12 + Math.sin(T * 2) * 8, -8); }
      else if (o.k === 'portal') { const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#9a6cff'); g.addColorStop(1, 'rgba(60,20,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(T * 3) * 3, 0, 6.28); ctx.fill(); }
      else if (o.k === 'shop') { ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-28, -6, 56, 24); for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#f0e8d8' : '#c23b3b'; ctx.fillRect(-30 + i * 9, -26, 9, 18); } ctx.fillStyle = '#ffd34d'; for (let i = 0; i < 5; i++) ctx.fillRect(-20 + i * 9, 2, 5, 5); }
      else if (o.k === 'trade') { ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-26, -4, 52, 16); ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-22, -20, 16, 14); ctx.fillRect(6, -20, 16, 14); ctx.fillStyle = '#e8e0ff'; ctx.fillRect(-8, 0, 16, 3); ctx.fillRect(-4, -4, 8, 3); ctx.fillRect(-4, 7, 8, 3); }
      else if (o.k === 'quests') { ctx.fillStyle = '#4a321c'; ctx.fillRect(-24, 4, 4, 18); ctx.fillRect(20, 4, 4, 18); ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-28, -26, 56, 32); const cs = ['#f0e8d8', '#ffd34d', '#9fd8ff', '#f0e8d8', '#ff8a8a']; cs.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-22 + (i % 3) * 16, -22 + Math.floor(i / 3) * 14, 12, 10); }); }
      else if (o.k === 'wardrobe') { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-26, 14, 52, 8); ctx.fillStyle = '#3a2418'; ctx.fillRect(-24, -40, 48, 56); ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-21, -37, 20, 50); ctx.fillRect(1, -37, 20, 50); ctx.fillStyle = '#9a6a3a'; ctx.fillRect(-21, -37, 20, 4); ctx.fillRect(1, -37, 20, 4);
        ctx.fillStyle = '#bfe6ff'; ctx.globalAlpha = 0.55 + Math.sin(T * 2) * 0.15; ctx.fillRect(4, -30, 14, 30); ctx.globalAlpha = 1; ctx.fillStyle = '#ffd34d'; ctx.fillRect(-4, -12, 2, 6); ctx.fillRect(2, -12, 2, 6); ctx.fillStyle = '#ff9ad0'; ctx.fillRect(-18, -30, 14, 3); ctx.fillStyle = '#6a8aff'; ctx.fillRect(-18, -24, 14, 3); ctx.fillStyle = '#5a3a22'; ctx.fillRect(-26, -44, 52, 6); }
      else if (o.k === 'roster') { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(-26, 14, 52, 8); ctx.fillStyle = '#4a4458'; ctx.fillRect(-26, 4, 52, 12); ctx.fillStyle = '#6a6478'; ctx.fillRect(-22, -2, 44, 8); // a plinth with three hero statues
        for (const [x, h, c] of [[-14, 26, '#9a94a8'], [0, 32, '#b8b2c8'], [14, 26, '#9a94a8']]) { ctx.fillStyle = c; ctx.fillRect(x - 4, -2 - h, 8, h); ctx.beginPath(); ctx.arc(x, -6 - h, 5, 0, 6.283); ctx.fill(); }
        ctx.fillStyle = '#ffd34d'; ctx.globalAlpha = 0.6 + Math.sin(T * 2) * 0.2; ctx.fillRect(-1, -46, 2, 6); ctx.fillRect(-3, -44, 6, 2); ctx.globalAlpha = 1; }
      else if (o.k === 'enchanter') { const r = 22 + Math.sin(T * 2) * 1.5; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 16, 26, 7, 0, 0, 6.283); ctx.fill(); // a swirling gate of dust
        ctx.fillStyle = '#3a3048'; ctx.fillRect(-26, -40, 7, 56); ctx.fillRect(19, -40, 7, 56); ctx.fillRect(-28, -46, 56, 8);
        const gr = ctx.createRadialGradient(0, -12, 2, 0, -12, r); gr.addColorStop(0, '#fff8e0'); gr.addColorStop(0.4, '#e8b8ff'); gr.addColorStop(1, 'rgba(120,80,200,.15)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, -12, 18, 26, 0, 0, 6.283); ctx.fill();
        for (let k = 0; k < 10; k++) { const a = T * 1.8 + (k / 10) * 6.283, rr = 6 + ((T * 9 + k * 3) % 14); ctx.fillStyle = k % 2 ? '#fff0b0' : '#d8a8ff'; ctx.fillRect(Math.cos(a) * rr - 1, -12 + Math.sin(a) * rr * 1.3 - 1, 2, 2); } }
      else if (o.k === 'guild') { ctx.fillStyle = '#9a9aa8'; ctx.fillRect(-2, -34, 4, 52); ctx.fillStyle = '#c23b3b'; ctx.fillRect(2, -34, 28 + Math.sin(T * 3) * 2, 20); ctx.fillStyle = '#ffd34d'; ctx.fillRect(10, -28, 8, 8); ctx.fillStyle = '#4a4562'; ctx.fillRect(-10, 16, 20, 6); }
      
    });
  }
  drawPortal(ctx, q) {
    const T = this.t, col = q.kind === 'nexus' ? '#9a6cff' : q.kind === 'shrine' ? '#ffe27a' : DUNGEONS[q.d].color;
    if (q.kind === 'shrine') { ctx.fillStyle = col; ctx.globalAlpha = 0.35 + Math.sin(T * 4) * 0.15; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; ctx.fillRect(-4, -14, 8, 28); ctx.fillRect(-10, -4, 20, 8); return; }
    if (q.kind === 'dungeon') {
      if (q.mod) { // graded portals glow in the grade colour (D green, C blue, B purple, A yellow, S red)
        const gc = q.mod.color, pl = 0.5 + 0.5 * Math.sin(T * 3), big = 1 + 0.12 * ['D', 'C', 'B', 'A', 'S'].indexOf(q.mod.tier);
        ctx.globalAlpha = 0.35 + 0.15 * pl; ctx.fillStyle = gc; ctx.beginPath(); ctx.ellipse(0, 14, 30 * big, 10 * big, 0, 0, 6.28); ctx.fill(); // coloured pool of light
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 + 0.3 * pl; ctx.drawImage(glowSprite(gc), -56 * big, -84 * big + 10, 112 * big, 124 * big); ctx.drawImage(glowSprite(gc), -36, -62, 72, 84); ctx.globalAlpha = 0.4 + 0.25 * pl; ctx.drawImage(glowSprite(gc), -14 * big, -120 * big, 28 * big, 140 * big); // soft light column
        for (let k = 0; k < 6; k++) { const ph = (T * 0.6 + k / 6) % 1; ctx.globalAlpha = 0.9 * (1 - ph); ctx.fillStyle = gc; ctx.fillRect(Math.sin(k * 2.1 + T) * 18 * big - 2, 10 - ph * 90 * big, 4, 4); }
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = gc; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + 0.4 * pl; ctx.beginPath(); ctx.ellipse(0, 16, 28 * big, 9 * big, 0, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 1;
      }
      const spr = portalSprite(q.d); ctx.drawImage(spr, -spr.width / 2, -spr.height + 20);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col;
      for (let k = 0; k < 7; k++) { const an = T * 2.2 + k * 0.9, rr = 3 + ((T * 6 + k * 3) % 9); ctx.globalAlpha = 0.25 + 0.4 * (1 - rr / 12); ctx.fillRect(Math.cos(an) * rr * 0.7 - 1.5, -12 + Math.sin(an) * rr - 1.5, 3, 3); }
      ctx.globalAlpha = 0.18 + 0.08 * Math.sin(T * 3); ctx.drawImage(glowSprite(col), -26, -40, 52, 56); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    } else {
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = col; ctx.globalAlpha = 0.9 - i * 0.25; ctx.beginPath(); ctx.ellipse(0, 0, 20 - i * 5 + Math.sin(T * 4 + i) * 2, 26 - i * 6, T * (i % 2 ? 1 : -1) * 0.5, 0, 6.28); ctx.lineWidth = 3; ctx.stroke(); }
      ctx.lineWidth = 1; ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillRect(-3, -3, 6, 6);
    }
    if (q.kind === 'dungeon') {
      const left = Math.ceil(q.t), txt = `${DUNGEONS[q.d].name} ${left}s`; ctx.font = '12px "Pixelify Sans", monospace'; ctx.textAlign = 'center'; ctx.globalAlpha = left <= 10 ? 0.5 + 0.5 * Math.sin(T * 8) : 1;
      ctx.fillStyle = '#000'; ctx.fillText(txt, 1, -51); ctx.fillStyle = left <= 10 ? '#ff8a8a' : '#fff'; ctx.fillText(txt, 0, -52);
      if (q.mod) { ctx.fillStyle = q.mod.color; ctx.fillText(`Grade ${q.mod.tier}: ${q.mod.lines.length} mod${q.mod.lines.length > 1 ? 's' : ''}, +${Math.round((q.mod.loot - 1) * 100)}% loot, +${Math.round((q.mod.xp - 1) * 100)}% XP`, 0, -64); } ctx.globalAlpha = 1;
    }
  }
  renderMini(c) {
    const x = c.getContext('2d'), a = this.area, p = this.p, S = c.width, R = this.miniR, sc = S / (R * 2);
    x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.fillStyle = '#000'; x.fillRect(0, 0, S, S);
    x.save(); x.translate(S / 2, S / 2); x.rotate(this.cam); x.translate(-S / 2, -S / 2);
    x.drawImage(this.miniBase, p.x - R, p.y - R, R * 2, R * 2, 0, 0, S, S);
    if (this.overlay) x.drawImage(this.overlay, p.x - R, p.y - R, R * 2, R * 2, 0, 0, S, S);
    const dot = (px, py, col, s = 3) => { const dx = (px - p.x + R) * sc, dy = (py - p.y + R) * sc; if (dx > 0 && dy > 0 && dx < S && dy < S) { x.fillStyle = col; x.fillRect(dx - s / 2, dy - s / 2, s, s); } };
    this.mlMini(x, dot);
    this.enemies.forEach((e) => (e.def.mini === false ? 0 : dot(e.x, e.y, e === this.qTarget || e.def.keeper ? '#ffd34d' : e.def.boss ? '#ff9a2a' : '#ff4a4a', e.def.boss || e === this.qTarget || e.def.keeper ? 6 : 2)));
    this.bags.forEach((b) => dot(b.x, b.y, b.unique ? (Math.floor(this.t * 4) % 2 ? '#ffffff' : '#ffd34d') : b.color, b.unique ? 6 : 3)); this.portals.forEach((q) => dot(q.x, q.y, '#c46cff', 5)); this.marks.forEach((m) => dot(m.x, m.y, '#ffe27a', 5));
    (a.objects || []).forEach((o) => dot(o.x, o.y, o.heal ? '#7bff9a' : o.deco ? '#9fd8ff' : '#fff', 5)); this.beacons.forEach((b) => { if (b.found) dot(b.x, b.y, '#7fe8ff', 5); }); dot(p.x, p.y, '#4dff88', 4);
    x.restore();
  }
}

/** Dust from a dungeon boss, by how hard the dungeon is. */
/** Obstacles get the same dark shade as other blocked tiles. */
const DARK_OB = new Map(), darkObstacle = (img) => { let c = DARK_OB.get(img); if (!c) { c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(8,6,14,.26)'; x.fillRect(0, 0, c.width, c.height); DARK_OB.set(img, c); } return c; };
const CHEST = new Map(), chestSprite = (d, open) => { const k = d + open; if (!CHEST.has(k)) CHEST.set(k, chestIcon(d, open)); return CHEST.get(k); };
const hideTipSafe = () => { try { globalThis.__hideTip?.(); } catch { /* ignore */ } };
export const dustFor = (id) => { const D = DUNGEONS[id]; if (!D) return 0; return [4, 6, 10, 16, 24, 34, 46][Math.min(6, D.minLt || 1)] * (D.finale ? 2 : 1); };
export function newCharacter(save, cls) {
  const C = CLASSES[cls]; const base = {}; STATS.forEach((k, i) => { base[k] = C.base[i]; });
  const fav = save.favPet && save.pets.some((q) => q.id === save.favPet) ? save.favPet : null; // the favourite pet follows every new character
  const c = { id: save.nextId++, cls, lvl: 1, xp: 0, totalXp: 0, base, eq: startingKit(cls), inv: [null, null, null, null, null, null, null, null], petId: fav, kills: 0, skin: null, packs: 0, pots: { hp: 1, mp: 1 } }; // the free potions start in the quick-use belt
  save.chars.push(c); writeSave(save); return c;
}
export { xpNeed, TIER_COLORS, lootValue };
export { rollLoot as _rollLoot }; // for tests

installMoonlight(Game, { DECOR, TS, CH, rand, ri, pick, wrapAng, isBoss, drain, rollUnique, rollKind, rollRarity });
installPrayer(Game, { DECOR, TS, HELL, rollKind, rollRarity, rollUnique });
installEnchants(Game, { item, rand });
installSetPieces(Game, { pick });
installClasses(Game);
installTreasure(Game, { rollUnique, rollLoot, addBagLoot: (g, x, y, L) => { for (let i = 0; i < L.length; i += 8) g.addBag(x + rand(-0.4, 0.4), y + rand(-0.4, 0.4), L.slice(i, i + 8)); } });
installPutty(Game, { glowSprite });
installTrench(Game, { glowSprite });
installDomain(Game);
installGospel(Game);
installSite(Game);
installScpFx(Game);
puttyBehaviours(ENEMIES, { bullet: (g, x, y, a, spd, dmg, o) => g.bullet(x, y, a, spd, dmg, { life: 4, ...o }), toP: (g, e) => Math.atan2(g.p.y - e.y, g.p.x - e.x) });
trenchBehaviours(ENEMIES, { bullet: (g, x, y, a, spd, dmg, o) => g.bullet(x, y, a, spd, dmg, { life: 4, ...o }), toP: (g, e) => Math.atan2(g.p.y - e.y, g.p.x - e.x) });
scpBehaviours(ENEMIES, { bullet: (g, x, y, a, spd, dmg, o) => g.bullet(x, y, a, spd, dmg, { life: 4, ...o }), toP: (g, e) => Math.atan2(g.p.y - e.y, g.p.x - e.x) });
for (const id of [...SCP_POOL, 'sitedrone']) { const def = ENEMIES[id]; Object.defineProperty(def, '_spr', { get: () => (def.__s0 ||= scpArt(id, 0)), set() {}, configurable: true }); Object.defineProperty(def, '_spr1', { get: () => (def.__s1 ||= scpArt(id, 1)), set() {}, configurable: true }); }
for (const id of ['lanternmaw', 'bathysquid', 'abyssrift']) { const def = ENEMIES[id]; Object.defineProperty(def, '_spr', { get: () => (def.__s0 ||= trenchArt(id, 0)), set() {}, configurable: true }); Object.defineProperty(def, '_spr1', { get: () => (def.__s1 ||= trenchArt(id, 1)), set() {}, configurable: true }); }
for (const id of ['claymaw', 'sinkhole']) { const def = ENEMIES[id]; Object.defineProperty(def, '_spr', { get: () => (def.__s0 ||= puttyArt(id, 0)), set() {}, configurable: true }); Object.defineProperty(def, '_spr1', { get: () => (def.__s1 ||= puttyArt(id, 1)), set() {}, configurable: true }); }
installDuel(Game, { TS, rollKind, rollRarity, rollUnique, hasUniques: (s) => !!UNIQUE_BY_SRC[s] });
