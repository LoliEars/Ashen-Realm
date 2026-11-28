// Realm set pieces with houses. Each kind has a building (its own floor and walls) stamped into the realm when the realm
// is made, at a random spot inside each region that hosts it (at most one of each kind per region). The building stays
// for the life of the realm; the mini boss inside respawns some time after it falls, at the same spot. Set pieces are
// the best way into their dungeon: their bosses open its portal far more often than ordinary monsters.
// Realm tiles used here: 7 = set-piece floor (walkable), 8 = set-piece wall (solid); a.spStyle holds each tile's style.
import { DUNGEONS, ENEMIES } from './data.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a);
/** Set-piece kinds: the dungeon they lead to, their house style, mini boss, portal chance and respawn time. */
export const SETPIECES = {
  blossom: { name: 'Moonlit Garden', dungeon: 'village', house: 'garden', chance: 1, respawn: 300 },
  sinkhole: { name: 'Clay Pit', dungeon: 'putty', house: 'claypit', chance: 1, respawn: 300 },
  chapel: { name: 'Ruined Chapel', dungeon: 'crypt', house: 'chapel', boss: 'gravewarden', chance: 0.6, respawn: 240, regions: ['orchard', 'marsh', 'thicket'] },
  wreck: { name: 'Beached Wreck', dungeon: 'pirate', house: 'wreck', boss: 'wreckcaptain', chance: 0.6, respawn: 240, regions: ['coast', 'cliffs'] },
  iceshrine: { name: 'Frozen Shrine', dungeon: 'frost', house: 'iceshrine', boss: 'rimesentinel', chance: 0.6, respawn: 240, regions: ['pass', 'spire'] },
  forgeruin: { name: 'Abandoned Forge', dungeon: 'forge', house: 'forge', boss: 'slagsmith', chance: 0.6, respawn: 240, regions: ['flats', 'magma'] },
  hivemound: { name: 'Hive Mound', dungeon: 'hive', house: 'hive', boss: 'swarmqueen', chance: 0.6, respawn: 240, regions: ['meadow', 'warrens'] },
  gallows: { name: 'Gallows Yard', dungeon: 'gaol', house: 'yard', boss: 'gallowsghost', chance: 0.6, respawn: 240, regions: ['reach', 'throne'] },
  scpsite: { name: 'Breached Site', dungeon: 'scp', house: 'site', boss: 'sitedrone', chance: 1, respawn: 300, regions: ['bluffs', 'warrens', 'reach'] },
  trenchrift: { name: 'Abyssal Rift', dungeon: 'trench', house: 'brine', boss: 'abyssrift', chance: 1, respawn: 300, regions: ['coast', 'cliffs', 'marsh'] },
};
export const SP_IDS = Object.keys(SETPIECES);
const STYLE = { garden: 1, claypit: 2, chapel: 3, wreck: 4, iceshrine: 5, forge: 6, hive: 7, yard: 8, brine: 9, site: 10 };
/** The footprint of a house: floor and wall tiles, relative to its centre, plus a few props. */
function plan(style) {
  const F = [], Wl = [], props = []; const fl = (x, y) => F.push([x, y]), wl = (x, y) => Wl.push([x, y]);
  const circle = (r, doors, every = 1) => { const R = Math.ceil(r) + 1; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d <= r - 0.5) fl(x, y); else if (d <= r + 0.5) { const a = Math.atan2(y, x); if (doors.some((q) => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < 0.3)) fl(x, y); else if ((x + y) % every === 0) wl(x, y); else fl(x, y); } } };
  const box = (hw, hh, doors) => { for (let y = -hh; y <= hh; y++) for (let x = -hw; x <= hw; x++) { const edge = Math.abs(x) === hw || Math.abs(y) === hh; if (!edge) fl(x, y); else if (doors.some(([dx, dy]) => (dx === 0 ? Math.abs(x) <= 1 && y === dy * hh : Math.abs(y) <= 1 && x === dx * hw))) fl(x, y); else wl(x, y); } };
  if (style === 'garden') { circle(6, [Math.PI / 2, -Math.PI / 2, 0, Math.PI]); props.push(['rock', -4, -3], ['rock', 4, 3]); }
  else if (style === 'claypit') { circle(5.5, [Math.PI / 2, -Math.PI / 2, 0, Math.PI], 2); props.push(['rock', -3, 3], ['rock', 3, -3]); }
  else if (style === 'chapel') { box(6, 5, [[0, 1], [1, 0]]); for (const [x, y] of [[-4, -3], [-2, -3], [2, -3], [4, -3], [-4, 2], [4, 2]]) props.push(['skull', x, y]); props.push(['torch', -5, -4], ['torch', 5, -4]); }
  else if (style === 'wreck') { for (let y = -4; y <= 4; y++) for (let x = -8; x <= 8; x++) { const e = (x / 8) ** 2 + (y / 4) ** 2; if (e <= 0.7) fl(x, y); else if (e <= 1.05) { if ((x === 0 && y > 0) || (x === -1 && y > 0) || (Math.abs(x) >= 6 && y === 0)) fl(x, y); else wl(x, y); } } props.push(['barrel', -5, -1], ['crate', -3, 1], ['barrel', 4, 1], ['rope', 2, -1], ['crate', 1, 2]); }
  else if (style === 'iceshrine') { for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (Math.abs(x) + Math.abs(y) <= 7) fl(x, y); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; wl(Math.round(Math.cos(a) * 5), Math.round(Math.sin(a) * 5)); } props.push(['crystal', -2, -2], ['crystal', 2, 2], ['crystal', 2, -2], ['crystal', -2, 2]); }
  else if (style === 'forge') { box(6, 4, [[0, 1], [-1, 0], [1, 0]]); props.push(['crate', -4, -2], ['barrel', 4, -2], ['torch', -5, 3], ['torch', 5, 3], ['rock', 0, -2]); }
  else if (style === 'hive') { circle(5.5, [Math.PI / 2, -Math.PI / 6, (7 * Math.PI) / 6]); props.push(['rock', -2, -3], ['rock', 3, 1]); }
  else if (style === 'brine') { circle(6, [Math.PI / 2, -Math.PI / 2, 0, Math.PI], 2); props.push(['shell', -4, -3], ['shell', 4, 3], ['wrock', -3, 4]); }
  else if (style === 'site') { box(6, 5, [[0, 1], [1, 0]]); props.push(['crate', -4, -3], ['crate', -3, -3], ['barrel', 4, 3], ['torch', -5, 4], ['torch', 5, -4]); } // a breached containment outpost
  else if (style === 'yard') { box(6, 5, [[0, 1], [0, -1]]); props.push(['skull', -4, 3], ['skull', 4, -3], ['crate', -4, -3], ['torch', 4, 3]); }
  return { F, W: Wl, props };
}

/* ---------------- tile art ---------------- */
const CACHE = new Map();
const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
/** A set-piece floor or wall tile for a style (TS x TS canvas). */
export function spTile(style, wall, v, TS) {
  const key = `${style}:${wall}:${v}:${TS}`; let c = CACHE.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = TS; const x = c.getContext('2d'), r = rng(v * 131 + style * 17 + (wall ? 7 : 3)), s = TS / 16;
  const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a * s, b * s, w * s, h * s); };
  const name = Object.keys(STYLE).find((k) => STYLE[k] === style);
  if (!wall) {
    if (name === 'garden') { R('#3a6a3a', 0, 0, 16, 16); for (let k = 0; k < 6; k++) R(['#4a8a4a', '#2e5a2e'][k % 2], r() * 15, r() * 15, 2, 2); if (r() < 0.5) { R(['#ff9ad0', '#ffffff', '#c8a0ff'][Math.floor(r() * 3)], 4 + r() * 8, 4 + r() * 8, 2, 2); } }
    else if (name === 'claypit') { R('#8a6a48', 0, 0, 16, 16); for (let k = 0; k < 5; k++) R('#7a5a3a', r() * 14, r() * 14, 3, 1); R('#a8825a', r() * 12, r() * 12, 2, 1); }
    else if (name === 'chapel') { R('#5a5660', 0, 0, 16, 16); R('#4a4650', 0, 7, 16, 1); R('#4a4650', 7 + (v % 2) * 4, 0, 1, 7); R('#4a4650', 3 + (v % 2) * 6, 8, 1, 8); if (r() < 0.3) R('#3a5a3a', r() * 12, r() * 12, 3, 2); }
    else if (name === 'wreck') { R('#8a6038', 0, 0, 16, 16); for (const y of [3, 7, 11, 15]) R('#5a3a20', 0, y, 16, 1); R('#5a3a20', (v * 5) % 16, 0, 1, 16); R('#a87848', 0, 0, 16, 1); }
    else if (name === 'iceshrine') { R('#a8d8f0', 0, 0, 16, 16); R('#c8ecff', 0, 0, 8, 8); R('#c8ecff', 8, 8, 8, 8); R('#ffffff', 2 + (v % 3) * 3, 2, 3, 1); R('#88b8d8', 0, 15, 16, 1); }
    else if (name === 'forge') { R('#3a3434', 0, 0, 16, 16); for (let k = 0; k < 4; k++) R('#2a2424', r() * 14, r() * 14, 3, 2); if (r() < 0.25) { R('#ff7a2a', 6, 6, 3, 2); R('#ffd06a', 7, 6, 1, 1); } }
    else if (name === 'hive') { R('#c8902a', 0, 0, 16, 16); x.strokeStyle = '#8a5a14'; x.lineWidth = s; for (const [cx, cy] of [[4, 4], [12, 4], [8, 11], [0, 11], [16, 11]]) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; x.lineTo((cx + Math.cos(a) * 4) * s, (cy + Math.sin(a) * 4) * s); } x.closePath(); x.stroke(); } }
    else if (name === 'site') { R('#4a4e56', 0, 0, 16, 16); R('#545862', 1, 1, 14, 14); R('#3e424a', 0, 0, 16, 1); R('#3e424a', 0, 0, 1, 16); if (v === 2) { R('#e8c02a', 2, 12, 12, 2); R('#1a1a1a', 4, 12, 2, 2); R('#1a1a1a', 9, 12, 2, 2); } if (v === 3) R('#6a1a1a', 10, 4, 3, 2); }
    else if (name === 'brine') { R('#2a4a5a', 0, 0, 16, 16); for (let k = 0; k < 5; k++) R(['#345a6a', '#1e3a48'][k % 2], r() * 14, r() * 14, 3, 2); if (r() < 0.4) { x.strokeStyle = 'rgba(200,240,255,.5)'; x.lineWidth = s; x.beginPath(); x.arc((4 + r() * 8) * s, (4 + r() * 8) * s, 1.5 * s, 0, TAU); x.stroke(); } }
    else { R('#5a4a3a', 0, 0, 16, 16); for (let k = 0; k < 6; k++) R('#6a5a48', r() * 14, r() * 14, 2, 2); R('#4a3a2a', r() * 14, r() * 14, 3, 1); }
  } else {
    if (name === 'garden') { R('#1e3a1e', 0, 0, 16, 16); for (let k = 0; k < 9; k++) R(['#2e5a2e', '#3a7a3a', '#25482a'][k % 3], r() * 14, r() * 12, 3, 3); R('#4a8a4a', 0, 0, 16, 2); if (r() < 0.4) R('#ff9ad0', 6, 5, 2, 2); }
    else if (name === 'claypit') { R('#6a6058', 0, 0, 16, 16); R('#8a8078', 1, 1, 13, 9); R('#4a4238', 0, 12, 16, 4); }
    else if (name === 'chapel') { R('#3a3640', 0, 0, 16, 16); for (let y = 0; y < 16; y += 4) for (let k = 0; k < 2; k++) R('#6a6670', ((y / 4) % 2) * 4 + k * 8, y, 7, 3); R('#8a8690', 0, 0, 16, 1); }
    else if (name === 'wreck') { R('#4a2e18', 0, 0, 16, 16); for (const y of [2, 6, 10, 14]) R('#6a4424', 0, y, 16, 2); R('#2a1a0c', 0, 15, 16, 1); if (r() < 0.3) R('#3a6a5a', r() * 12, r() * 12, 3, 2); }
    else if (name === 'iceshrine') { R('#5a8ab0', 2, 0, 12, 16); R('#c8ecff', 3, 0, 4, 16); R('#e8f8ff', 1, 0, 14, 2); R('#2a4a6a', 2, 14, 12, 2); }
    else if (name === 'forge') { R('#5a2a1a', 0, 0, 16, 16); for (let y = 0; y < 16; y += 4) for (let k = 0; k < 2; k++) R('#8a4a2a', ((y / 4) % 2) * 4 + k * 8, y, 7, 3); R('#2a1a14', 0, 13, 16, 3); }
    else if (name === 'hive') { R('#a8701a', 0, 0, 16, 16); R('#e8b84a', 2, 2, 12, 6); R('#ffd88a', 4, 3, 5, 2); R('#6a4410', 0, 13, 16, 3); }
    else if (name === 'site') { R('#2a2c32', 0, 0, 16, 16); R('#34363e', 1, 1, 14, 6); R('#30323a', 1, 8, 14, 5); R('#e8c02a', 0, 13, 16, 1); R('#1a1a1a', 0, 14, 16, 2); for (const xx of [2, 8, 14]) R('#1a1a1a', xx, 13, 2, 1); }
    else if (name === 'brine') { R('#1a3038', 0, 0, 16, 16); R('#2a4a50', 1, 1, 13, 9); R('#ff8aa8', 3, 2, 2, 4); R('#ffb04a', 10, 3, 2, 3); R('#0e1e24', 0, 12, 16, 4); }
    else { R('#2a2a30', 0, 0, 16, 16); for (const xx of [1, 5, 9, 13]) R('#7a7a88', xx, 0, 2, 16); R('#9a9aa8', 0, 2, 16, 2); R('#9a9aa8', 0, 11, 16, 2); }
  }
  CACHE.set(key, c); return c;
}
export const SP_MINI = { 1: '#4a8a4a', 2: '#a8825a', 3: '#8a8690', 4: '#8a6038', 5: '#c8ecff', 6: '#5a3434', 7: '#e8b84a', 8: '#6a5a48', 9: '#2a5a6a', 10: '#5a5e68' };

/* ---------------- engine ---------------- */
export function installSetPieces(Game, KX) {
  const P = Game.prototype, { pick } = KX;
  /** Can a house of this plan sit at (cx, cy)? Every tile must be open ground (or a boulder) in the region, away from safe zones. */
  const fits = (g, r, cx, cy, pl, tol = 0) => { const a = g.area; let bad = 0; for (const [dx, dy] of [...pl.F, ...pl.W]) { const x = cx + dx, y = cy + dy; if (x < 2 || y < 2 || x >= a.W - 2 || y >= a.H - 2) return false; const i = y * a.W + x, t = a.tiles[i]; if (t >= 6 || t === 4) return false; if ((t !== 0 && t !== 3) || (a.reg && a.reg[i] !== r.idx)) { if (++bad > tol) return false; } } return !g.safeAt(cx, cy, 7); }; // tol: tiles of water or a neighbouring region the house may build over in a cramped region
  P.spPlace = function () {
    const a = this.area; a.spStyle = new Uint8Array(a.W * a.H); a.spHouses = [];
    for (const r of this.regions || []) { r.sp = {};
      for (const id of r.def.extras || []) { const S = SETPIECES[id]; if (!S || r.sp[id]) continue; const pl = plan(S.house);
        const cand = []; for (let i = 0; i < a.W * a.H; i++) if (a.reg?.[i] === r.idx && (a.tiles[i] === 0 || a.tiles[i] === 3)) cand.push(i); // any open tile of the region, in random order
        for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
        for (const [gap, tol] of [[16, 0], [11, 0], [11, 14], [11, 30], [9, 60], [6, 90]]) { if (r.sp[id]) break; for (const i of cand) { const cx = i % a.W, cy = Math.floor(i / a.W); if (a.spHouses.some((h) => Math.hypot(h.x - cx, h.y - cy) < gap)) continue; if (!fits(this, r, cx, cy, pl, tol)) continue; // houses keep their distance
          this.spStamp(cx, cy, S.house, pl); r.sp[id] = { x: cx + 0.5, y: cy + 0.5 }; a.spHouses.push({ x: cx + 0.5, y: cy + 0.5, id, rid: r.idx, name: S.name }); break; } } } }
  };
  P.spStamp = function (cx, cy, style, pl) {
    const a = this.area, st = STYLE[style];
    for (const [dx, dy] of pl.F) { const i = (cy + dy) * a.W + cx + dx; if (a.tiles[i] === 5) continue; a.tiles[i] = 7; a.spStyle[i] = st; } // roads run on through a house
    for (const [dx, dy] of pl.W) { const i = (cy + dy) * a.W + cx + dx; if (a.tiles[i] === 5) continue; a.tiles[i] = 8; a.spStyle[i] = st; }
    for (let dy = -9; dy <= 9; dy++) for (let dx = -10; dx <= 10; dx++) { const x = cx + dx, y = cy + dy; if (x < 1 || y < 1 || x >= a.W - 1 || y >= a.H - 1) continue; const i = y * a.W + x; if (a.tiles[i] === 3 && Math.hypot(dx, dy) < 9.5) a.tiles[i] = 0; } // clear the boulders around it so every door is reachable
    (a.decor ||= []); for (const [k, dx, dy] of pl.props) a.decor.push({ k, x: cx + dx + 0.5, y: cy + dy + 0.5, v: Math.random() < 0.5 ? 1 : 0, sp: true });
  };
  /** Spawn a set piece's mini boss at its house. */
  P.spSpawn = function (id, x, y, r) {
    const S = SETPIECES[id]; if (!S?.boss) return null; const e = this.spawnEnemy(S.boss, x, y); e.x = x; e.y = y; e.rid = r?.idx; e.spId = id; e.home = { x, y }; return e;
  };
  P.spDown = function (e) {
    const S = SETPIECES[e.spId] || SETPIECES[Object.keys(SETPIECES).find((k) => SETPIECES[k].boss === e.def.id)]; if (!S) return;
    if (Math.random() < S.chance) { this.openDungeonPortal(e.x, e.y + 1.5, S.dungeon); this.say(`The ${S.name}'s guardian falls, opening the way to the ${DUNGEONS[S.dungeon].name}!`, DUNGEONS[S.dungeon].color); }
    else this.say(`The ${S.name}'s guardian falls. It will return.`, '#c8c0d8');
    if (this.area.type === 'realm') this.bossQueue.push({ id: e.spId || Object.keys(SETPIECES).find((k) => SETPIECES[k].boss === e.def.id), t: S.respawn, rid: e.rid });
  };
  for (const [id, S] of Object.entries(SETPIECES)) if (S.boss) { const def = ENEMIES[S.boss], prev = def.onDeath; def.onDeath = (g, e) => { prev?.(g, e); if (!e.spId) e.spId = id; g.spDown(e); }; }
  // mini-boss behaviour: they guard their house and fight with a signature pattern on top of their shots
  const leash = (g, e, dt) => { if (!e.home) return; const d = Math.hypot(e.x - e.home.x, e.y - e.home.y); if (d > 5.5) { const a = Math.atan2(e.home.y - e.y, e.home.x - e.x); e.x += Math.cos(a) * 2 * dt; e.y += Math.sin(a) * 2 * dt; } };
  const B = (id, fn) => { const def = ENEMIES[id]; def.brain = (g, e, dt, p, d) => { leash(g, e, dt); if (d < 13) { e.aggro = true; e.sp1 = (e.sp1 ?? 2) - dt; if (e.sp1 <= 0) { e.sp1 = fn(g, e, p) || 3; } } return false; }; };
  const ring = (g, e, n, spd, dmg, col, off = rand(0, 1), o = {}) => { for (let k = 0; k < n; k++) g.bullet(e.x, e.y, off + (k / n) * TAU, spd, dmg, { col, life: 3.2, ...o }); };
  B('gravewarden', (g, e) => { ring(g, e, 14, 4.5, 50, '#9ad8c8'); for (const s of [-1, 1]) { const q = g.spawnEnemy('wraith', e.x + s * 2, e.y); q.mom = e; } return 6; }); // a ring of grave-light, then two restless dead
  B('wreckcaptain', (g, e, p) => { const a = Math.atan2(p.y - e.y, p.x - e.x); for (let k = -3; k <= 3; k++) g.bullet(e.x, e.y, a + k * 0.12, 8, 55, { col: '#3a3a44', life: 2.4 }); return 2.6; }); // a broadside of cannonballs
  B('rimesentinel', (g, e) => { ring(g, e, 18, 3.6, 50, '#bfe8ff', rand(0, 1), { st: 'slowed' }); return 3; }); // a freezing ring
  B('slagsmith', (g, e, p) => { for (let k = 0; k < 4; k++) g.hazard(p.x + rand(-2.5, 2.5), p.y + rand(-2.5, 2.5), 1.3, 1.1, { dmg: 60, src: 'molten slag', col: '#ff7a2a' }); return 3.4; }); // molten splashes where you stand
  B('swarmqueen', (g, e) => { for (let k = 0; k < 3; k++) { const q = g.spawnEnemy('imp', e.x + rand(-1.5, 1.5), e.y + rand(-1.5, 1.5)); q.mom = e; } ring(g, e, 10, 5, 40, '#ffd34d'); return 5; }); // a swarm and a sting ring
  B('sitedrone', (g, e, p) => { ring(g, e, 18, 4.4, 55, '#ff4a4a'); for (let k = 0; k < 3; k++) g.hazard(p.x + rand(-2, 2), p.y + rand(-2, 2), 1.2, 1, { dmg: 60, src: 'a containment laser', col: '#ff3a3a' }); return 3.2; }); // an alarm ring and laser strikes
  B('gallowsghost', (g, e, p) => { const a = Math.atan2(p.y - e.y, p.x - e.x); for (let k = 0; k < 5; k++) g.bullet(e.x, e.y, a + (k - 2) * 0.3, 6, 55, { col: '#c8c0ff', life: 3, st: 'weak' }); return 2.4; }); // weakening chains
  P.spTile = spTile;
}
