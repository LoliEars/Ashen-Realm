// The Hadal Trench: a dungeon inspired by the deepest ocean trench on Earth. You descend one long chasm through the
// ocean's depth zones, each darker and stranger than the last:
//   Sunlit Shelf    bright reef and coral; reef darts and glass jellies
//   Twilight Zone   the light fails; hatchetfish and siphon chains; side currents push you along
//   Midnight Zone   true dark, lit only by living things; anglerkin and gulper eels; grottos off the main chasm
//   Abyssal Plain   a wide silt plain under falling marine snow; giant isopods, tripod fish, the Colossal Bathysquid
//   Hadal Zone      the trench floor: hydrothermal vents, snailfish, vent crabs, and the Lanternmaw in the deepest pit
// Pressure: below the twilight zone the water presses in. Pressure builds over time (faster the deeper you are) and
// each stack slows you and makes hits hurt more. Rising bubble columns along the way bleed it off.
import { DUNGEONS } from './data.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
const W = 64, H = 240;
/** Depth zones, top to bottom: rows, colours, light radius (tiles, 0 = full daylight) and pressure build-up (stacks per second). */
export const TZ = [
  { name: 'Sunlit Shelf', y0: 0, y1: 40, floor: '#3a8aa0', fl2: '#4aa0b4', wall: '#1e5a5a', w2: '#ff8aa8', light: 0, press: 0, hw: 12 },
  { name: 'Twilight Zone', y0: 40, y1: 90, floor: '#24506a', fl2: '#2e5e7a', wall: '#123248', w2: '#3a6a8a', light: 14, press: 0, hw: 8 },
  { name: 'Midnight Zone', y0: 90, y1: 140, floor: '#13283e', fl2: '#183450', wall: '#08141f', w2: '#1a3a5a', light: 10, press: 1 / 6, hw: 6 },
  { name: 'Abyssal Plain', y0: 140, y1: 190, floor: '#1a2230', fl2: '#242e3e', wall: '#060c14', w2: '#2a3444', light: 8, press: 1 / 4.5, hw: 14 },
  { name: 'Hadal Zone', y0: 190, y1: 240, floor: '#10141c', fl2: '#1a1e28', wall: '#030509', w2: '#3a1a14', light: 7, press: 1 / 3.5, hw: 5 },
];
export const TRENCH = { W, H, spawn: { x: 32.5, y: 4.5 }, arena: { cx: 32.5, cy: 222.5, r: 11 } };
export const P_MAX = 10;
const zoneOf = (y) => { for (let k = TZ.length - 1; k >= 0; k--) if (y >= TZ[k].y0) return k; return 0; };
export const trenchZone = zoneOf;

export function makeTrench(id) {
  const D = DUNGEONS[id], tiles = new Uint8Array(W * H).fill(1), cur = new Float32Array(H), I = (x, y) => y * W + x;
  const open = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) tiles[I(x, y)] = 0; };
  const ph = rand(0, 10), mid = (y) => 32 + Math.sin(y * 0.045 + ph) * 11 + Math.sin(y * 0.13 + ph * 2) * 3;
  // the chasm: one winding channel down through every zone, its width set by the zone (with soft, ragged edges)
  for (let y = 2; y < TRENCH.arena.cy - 6; y++) { const z = TZ[zoneOf(y)], c = mid(y), hw = z.hw + Math.sin(y * 0.31 + ph) * 1.4 + Math.sin(y * 0.07) * 1.2;
    for (let x = Math.round(c - hw); x <= Math.round(c + hw); x++) open(x, y); }
  // the shelf opens wide at the top; the spawn ledge
  for (let y = 2; y < 9; y++) for (let x = 24; x <= 40; x++) open(x, y);
  // reef pillars on the shelf, boulders on the abyssal plain
  const blob = (cx, cy, r) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 < r * r) tiles[I(x, y)] = 1; };
  for (const y of [16, 27, 34]) blob(mid(y) + rand(-5, 5), y, rand(1.2, 1.9));
  for (const y of [150, 158, 166, 174, 182]) for (const s of [-1, 1]) blob(mid(y) + s * rand(4, 9), y + rand(-2, 2), rand(1.3, 2.2));
  // grottos off the midnight zone
  const grottos = [];
  for (const [y, s] of [[102, -1], [124, 1]]) { const c = mid(y), gx = c + s * 13, gy = y; for (let yy = gy - 5; yy <= gy + 5; yy++) for (let xx = Math.round(gx - 6); xx <= gx + 6; xx++) if (((xx + 0.5 - gx) / 6.2) ** 2 + ((yy + 0.5 - gy) / 5) ** 2 <= 1) open(xx, yy);
    for (let k = 0; k <= 12; k++) { const x = Math.round(c + s * k), yy = gy; open(x, yy); open(x, yy + 1); } grottos.push({ x: Math.round(gx - 6), y: gy - 5, w: 13, h: 11, cx: gx + 0.5, cy: gy + 0.5, kind: 'grotto', name: 'Grotto', doors: [] }); }
  // the descent into the deepest pit, and the pit itself
  const A = TRENCH.arena; for (let y = A.cy - 8; y <= A.cy; y++) for (let x = 30; x <= 35; x++) open(x, y);
  for (let y = Math.floor(A.cy - A.r); y <= A.cy + A.r; y++) for (let x = Math.floor(A.cx - A.r); x <= A.cx + A.r; x++) if ((x + 0.5 - A.cx) ** 2 + (y + 0.5 - A.cy) ** 2 <= A.r * A.r) open(x, y);
  // join the last of the chasm to the pit
  for (let y = TRENCH.arena.cy - 14; y <= TRENCH.arena.cy - 6; y++) { const c = mid(y) + ((32.5 - mid(y)) * (y - (A.cy - 14))) / 8; for (let x = Math.round(c - 3); x <= Math.round(c + 3); x++) open(x, y); }
  // side currents in the twilight and midnight zones (a push along the row, tiles per second)
  for (const [y0, n, v] of [[50, 6, 2.2], [68, 5, -2.4], [96, 5, 2.6], [116, 6, -2.4], [132, 5, 2.8]]) for (let y = y0; y < y0 + n; y++) cur[y] = v;
  // bubble columns (bleed off pressure) along the way, and hydrothermal vents in the hadal zone
  const bubbles = [], vents = [];
  for (const y of [96, 112, 128, 146, 162, 178, 194, 206]) { const c = mid(y); for (let t = 0; t < 20; t++) { const x = c + rand(-4, 4); if (!tiles[I(Math.floor(x), y)]) { bubbles.push({ x: Math.floor(x) + 0.5, y: y + 0.5 }); break; } } }
  for (const y of [192, 198, 204, 210]) for (const s of [-1, 1]) { const x = Math.floor(mid(y) + s * rand(1.5, 3)); if (!tiles[I(x, y)]) vents.push({ x: x + 0.5, y: y + 0.5, t: rand(0, 4) }); }
  for (const [x, y] of [[A.cx - 7, A.cy - 3], [A.cx + 7, A.cy - 3], [A.cx - 5, A.cy + 6], [A.cx + 5, A.cy + 6]]) vents.push({ x, y, t: rand(0, 4), arena: true });
  // rooms: one per zone (their middle stretch), the grottos, and the pit
  const zroom = (k, name) => { const z = TZ[k], y0 = z.y0 + 4, y1 = Math.min(z.y1, A.cy - 14) - 2, cy = (y0 + y1) / 2, c = mid(cy); return { x: Math.round(c - z.hw), y: y0, w: z.hw * 2 + 1, h: y1 - y0, cx: c + 0.5, cy: cy + 0.5, kind: 'room', name, doors: [] }; };
  const rooms = [{ x: 24, y: 2, w: 17, h: 7, cx: 32.5, cy: 4.5, kind: 'spawn', name: 'The Shelf Edge', doors: [] }, ...TZ.map((z, k) => zroom(k, z.name)), { x: Math.round(A.cx - A.r), y: Math.round(A.cy - A.r), w: A.r * 2, h: A.r * 2, cx: A.cx, cy: A.cy, kind: 'boss', name: 'The Deepest Pit', doors: [] }];
  return { type: 'dungeon', id, name: D.name, W, H, tiles, trench: true, cur, bubbles, vents, rooms, branches: grottos, spawn: { ...TRENCH.spawn }, theme: { floor: D.floor, wall: D.wall }, mid: Array.from({ length: H }, (_, y) => mid(y)) };
}

export function installTrench(Game, KX) {
  const P = Game.prototype, { glowSprite } = KX;
  const wearing = (g, k) => g.char.eq.some((q) => q && q.split('@')[0] === 'u:' + k);
  P.tzPopulate = function () {
    const a = this.area; a.decor = []; a.enc = []; this.tzP = 0; this._tzZone = -1; const at = (id, x, y) => { const e = this.spawnEnemy(id, x, y); e.x = x; e.y = y; return e; };
    const spot = (y, spread) => { const c = a.mid[Math.floor(y)]; for (let t = 0; t < 30; t++) { const x = c + rand(-spread, spread), yy = y + rand(-2, 2); if (!this.solid(x, yy)) return { x, y: yy }; } return { x: c, y }; };
    const pack = (y, ids, n, spread) => { for (let k = 0; k < n; k++) { const s = spot(y, spread); at(pick(ids), s.x, s.y); } };
    // coral and kelp on the shelf, vents and bones further down
    for (let y = 10; y < 40; y += 3) { const s = spot(y, 10); a.decor.push({ k: Math.random() < 0.5 ? 'coral' : 'kelp', x: s.x, y: s.y, v: Math.random() < 0.5 ? 1 : 0, tz: true }); }
    for (let y = 145; y < 188; y += 5) { const s = spot(y, 12); a.decor.push({ k: 'bones', x: s.x, y: s.y, v: 0, tz: true }); }
    for (const y of [14, 24, 34]) pack(y, ['reefdart', 'glassjelly'], 3, 9);
    for (const y of [48, 60, 72, 84]) pack(y, ['hatchetfish', 'siphonchain'], 3, 6);
    for (const y of [96, 108, 120, 134]) pack(y, ['anglerkin', 'gulpereel'], 3, 4);
    for (const r of a.branches) for (let k = 0; k < 3; k++) at(pick(['anglerkin', 'gulpereel']), r.cx + rand(-3, 3), r.cy + rand(-2, 2));
    for (const y of [146, 156, 172, 184]) pack(y, ['isopod', 'tripodfish'], 3, 10);
    for (const y of [194, 202, 210]) pack(y, ['snailfish', 'ventcrab'], 3, 4);
    const sq = spot(164, 6), m = at('bathysquid', sq.x, sq.y); m.home = { x: sq.x, y: sq.y }; a.miniRoom = a.rooms[4];
    const A = TRENCH.arena, b = at('lanternmaw', A.cx, A.cy - 2); a.bossRef = b; b.home = { x: A.cx, y: A.cy }; b.lair = a.rooms[a.rooms.length - 1];
    this.trMaybe?.();
    this.say('The Hadal Trench: the deeper you go, the darker it gets and the harder the water presses. Rest in the bubble columns.', DUNGEONS.trench.color);
  };
  /** Movement: pressure slows you. */
  P.tzSpeed = function () { return this.area?.trench ? 1 - 0.03 * (this.tzP || 0) : 1; };
  P.tzTick = function (dt) {
    const a = this.area; if (!a?.trench) return; const p = this.p, z = zoneOf(p.y), Z = TZ[z];
    if (z !== this._tzZone) { this._tzZone = z; this.announce?.(Z.name); }
    // currents push you along their row
    const cv = a.cur[Math.floor(p.y)]; if (cv) this.moveBody(p, cv * dt, 0, 0.3);
    // pressure builds below the twilight zone; bubble columns bleed it off; a diving suit ignores it
    const inBubble = a.bubbles.some((b) => (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < 2.6);
    if (wearing(this, 'divingsuit')) this.tzP = 0;
    else if (inBubble) { const was = this.tzP; this.tzP = Math.max(0, (this.tzP || 0) - 3 * dt); if (was >= 1 && this.tzP < 1) this.text(p.x, p.y - 1.2, 'pressure eased', '#bfe8ff'); }
    else if (Z.press) { const was = Math.floor(this.tzP || 0); this.tzP = Math.min(P_MAX, (this.tzP || 0) + Z.press * dt); if (Math.floor(this.tzP) > was) this.text(p.x, p.y - 1.2, `pressure ${Math.floor(this.tzP)}`, '#7ab8ff'); }
    // hydrothermal vents: they rumble, then erupt in a scalding plume
    for (const v of a.vents) { if (Math.abs(v.y - p.y) > 22) continue; v.t -= dt; if (v.t <= 0) { v.t = rand(3.5, 5.5); this.tele?.({ ring: true, x: v.x, y: v.y, r: 1.6, t: 0.9, col: '255,150,90' }); v.erupt = 0.9; }
      if (v.erupt > 0) { v.erupt -= dt; if (v.erupt <= 0) { this.burst(v.x, v.y, '#ffd0a0', 16, 5); if (Math.hypot(p.x - v.x, p.y - v.y) < 1.6) this.hitPlayer(70, 'a hydrothermal vent'); for (let k = 0; k < 8; k++) this.bullet(v.x, v.y, (k / 8) * TAU, 4.5, 45, { col: '#ffb070', look: 'orb', sz: 0.7, src: 'a hydrothermal vent', life: 1.4 }); } } }
  };
  /** Water, rock and life: per-zone floor and wall tiles. */
  const TILE = new Map();
  P.tzTile = function (wall, y, v, face, TS) {
    const z = zoneOf(y), key = `${z}:${wall}:${v}:${face}:${TS}`; let c = TILE.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = TS; const x = c.getContext('2d'), Z = TZ[z];
    let sd = v * 977 + z * 131 + (wall ? 13 : 7); const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    if (!wall) { x.fillStyle = Z.floor; x.fillRect(0, 0, TS, TS); for (let k = 0; k < 6; k++) { x.fillStyle = r() < 0.5 ? Z.fl2 : 'rgba(0,0,0,.12)'; x.beginPath(); x.ellipse(r() * TS, r() * TS, 2 + r() * 6, 1 + r() * 3, 0, 0, TAU); x.fill(); }
      if (z === 0) { x.strokeStyle = 'rgba(220,250,255,.16)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, TS * (0.3 + r() * 0.4)); x.quadraticCurveTo(TS / 2, TS * r(), TS, TS * (0.3 + r() * 0.4)); x.stroke(); } // caustics
      if (z === 3 && r() < 0.5) { x.fillStyle = 'rgba(220,230,240,.25)'; for (let k = 0; k < 3; k++) x.fillRect(r() * TS, r() * TS, 2, 2); } } // settled marine snow
    else { x.fillStyle = Z.wall; x.fillRect(0, 0, TS, TS); for (let k = 0; k < 5; k++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(r() * TS, r() * TS, 3 + r() * 8, 2 + r() * 6, r() * 3, 0, 0, TAU); x.fill(); }
      if (face) { x.fillStyle = Z.w2; x.globalAlpha = z === 0 ? 0.9 : 0.5; for (let k = 0; k < (z === 0 ? 4 : 2); k++) { const px = r() * TS, h = 6 + r() * 10; x.fillRect(px, TS - h, 3, h); x.beginPath(); x.arc(px + 1.5, TS - h, 3, 0, TAU); x.fill(); } x.globalAlpha = 1; } // coral on the shelf, tube worms below
      if (z >= 2 && r() < 0.25) { x.fillStyle = z === 4 ? 'rgba(255,140,80,.5)' : 'rgba(120,255,220,.4)'; x.fillRect(r() * TS, r() * TS, 2, 2); } } // a glint of life
    TILE.set(key, c); return c;
  };
  /** Currents, bubble columns and vents (drawn under everything else). */
  P.tzDraw = function (ctx, at, ox, oy, TS) {
    const a = this.area; if (!a?.trench) return; const T = this.t, p = this.p, y0 = Math.floor(p.y - 16), y1 = Math.ceil(p.y + 16);
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) { const v = a.cur[y]; if (!v) continue; const c = a.mid[y]; ctx.strokeStyle = 'rgba(190,230,255,.13)'; ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const ph = (((T * v * 0.5 + k * 0.33 + y * 0.17) % 1) + 1) % 1, x = c - 10 + ph * 20; ctx.beginPath(); ctx.moveTo(x * TS + ox, (y + 0.5) * TS + oy); ctx.lineTo((x - Math.sign(v) * 1.4) * TS + ox, (y + 0.5) * TS + oy); ctx.stroke(); } }
    for (const b of a.bubbles) { if (Math.abs(b.y - p.y) > 18) continue; at(b.x, b.y, () => { ctx.fillStyle = 'rgba(160,220,255,.16)'; ctx.beginPath(); ctx.ellipse(0, 10, 30, 12, 0, 0, TAU); ctx.fill();
      for (let k = 0; k < 9; k++) { const ph = (T * 0.8 + k / 9) % 1, x = Math.sin(k * 2.3 + T * 2) * 10, y = 10 - ph * 70; ctx.globalAlpha = 1 - ph; ctx.strokeStyle = '#d8f4ff'; ctx.beginPath(); ctx.arc(x, y, 2 + (k % 3), 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; }); }
    for (const v of a.vents) { if (Math.abs(v.y - p.y) > 18) continue; at(v.x, v.y, () => { ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.moveTo(-12, 12); ctx.lineTo(-6, -8); ctx.lineTo(6, -8); ctx.lineTo(12, 12); ctx.fill(); ctx.fillStyle = v.erupt > 0 ? '#ffb070' : '#ff6a3a'; ctx.fillRect(-3, -10, 6, 3);
      ctx.globalAlpha = 0.4; for (let k = 0; k < 4; k++) { const ph = (T * 0.6 + k / 4) % 1; ctx.fillStyle = v.erupt > 0 ? '#ffd0a0' : '#5a4a48'; ctx.beginPath(); ctx.arc(Math.sin(k + T) * 4, -12 - ph * 30, 4 + ph * 6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }); }
  };
  /** Falling marine snow, then the dark: only living light and your own lamp reach this deep. Drawn over the world. */
  P.tzDark = function (ctx, ox, oy, TS, Wv, Hv) {
    const a = this.area; if (!a?.trench) return; const p = this.p, y = p.y, z = zoneOf(y), T = this.t;
    if (z >= 2) { ctx.fillStyle = 'rgba(225,235,245,.55)'; for (let k = 0; k < 70; k++) { const sx = ((k * 97.3) % 40) - 20, sy = ((k * 53.7 + T * (0.6 + (k % 5) * 0.1)) % 30) - 15; ctx.fillRect((Math.floor(p.x) + sx + Math.sin(T * 0.7 + k) * 0.3) * TS + ox, (Math.floor(p.y) + sy) * TS + oy, 2, 2); } }
    // light radius blends between zones
    const Z = TZ[z], next = TZ[Math.min(TZ.length - 1, z + 1)], f = Math.max(0, Math.min(1, (y - (Z.y1 - 6)) / 6)), L0 = Z.light || 30, L1 = next.light || 30; let Lr = (L0 + (L1 - L0) * f) * (wearing(this, 'anglerring') ? 1.5 : 1);
    const A = TRENCH.arena; if ((p.x - A.cx) ** 2 + (p.y - A.cy) ** 2 < A.r * A.r) Lr = Math.max(Lr, 12); // the Lanternmaw's lure lights its pit a little
    if (Lr >= 30) return;
    const px = p.x * TS + ox, py = p.y * TS + oy, R = TS * Lr, span = Math.hypot(Wv, Hv) + TS * 4, g = ctx.createRadialGradient(px, py, TS * 2, px, py, R);
    g.addColorStop(0, 'rgba(2,6,14,0)'); g.addColorStop(0.5, 'rgba(2,6,14,.4)'); g.addColorStop(1, 'rgba(2,6,14,.93)'); ctx.fillStyle = g; ctx.fillRect(px - span, py - span, span * 2, span * 2);
    // living light: glowing creatures, vents and bubble columns shine through the dark
    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.enemies) { if (e.dead || !e.def.glow || Math.abs(e.y - y) > 20) continue; const sz = TS * (e.def.boss ? 6 : 2.2), pl = 0.7 + 0.3 * Math.sin(T * 3 + e.x); ctx.globalAlpha = 0.5 * pl; ctx.drawImage(glowSprite(e.def.glow), e.x * TS + ox - sz / 2, e.y * TS + oy - sz / 2, sz, sz); }
    for (const v of a.vents) if (Math.abs(v.y - y) < 20) { ctx.globalAlpha = v.erupt > 0 ? 0.6 : 0.3; ctx.drawImage(glowSprite('#ff8a4a'), v.x * TS + ox - TS * 1.5, v.y * TS + oy - TS * 1.5, TS * 3, TS * 3); }
    for (const b of a.bubbles) if (Math.abs(b.y - y) < 20) { ctx.globalAlpha = 0.25; ctx.drawImage(glowSprite('#9ad8ff'), b.x * TS + ox - TS * 1.5, b.y * TS + oy - TS * 2, TS * 3, TS * 3); }
    ctx.globalAlpha = 0.14; ctx.drawImage(glowSprite('#bfe8ff'), px - R * 0.6, py - R * 0.6, R * 1.2, R * 1.2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };
  /** The pressure gauge, top centre of the screen. */
  P.tzHud = function (ctx, Wv) {
    const a = this.area; if (!a?.trench) return; const n = this.tzP || 0, z = zoneOf(this.p.y); if (n < 0.05 && !TZ[z].press) return;
    const x0 = Wv / 2 - 110, y0 = 14; ctx.fillStyle = 'rgba(8,16,28,.75)'; ctx.fillRect(x0 - 8, y0 - 6, 236, 30); ctx.fillStyle = '#bfe8ff'; ctx.font = '12px monospace'; ctx.fillText(wearing(this, 'divingsuit') ? 'PRESSURE (sealed)' : 'PRESSURE', x0, y0 + 13);
    for (let k = 0; k < P_MAX; k++) { const on = n >= k + 1, part = !on && n > k; ctx.fillStyle = on ? (k >= 7 ? '#ff6a6a' : k >= 4 ? '#ffb04a' : '#7ab8ff') : part ? 'rgba(122,184,255,.4)' : 'rgba(255,255,255,.1)'; ctx.fillRect(x0 + 84 + k * 13, y0 + 2, 10, 12); }
  };
  // pressure makes hits hurt more
  const prevHit = P.hitPlayer;
  P.hitPlayer = function (dmg, ...rest) { if (this.area?.trench && this.tzP > 0) dmg *= 1 + 0.03 * this.tzP; return prevHit.call(this, dmg, ...rest); };
}

/* ---------------- creatures ---------------- */
export function trenchBehaviours(ENEMIES, H) {
  const { bullet, toP } = H;
  const every = (e, k, per, dt) => { e['_' + k] = (e['_' + k] ?? per * 0.5) - dt; if (e['_' + k] <= 0) { e['_' + k] += per; return true; } return false; };
  // glass jellies sting: their drifting rings slow you
  ENEMIES.glassjelly.brain = (g, e, dt, p, d) => { if (d < 10 && every(e, 'j', 2.6, dt)) { const o = rand(0, 1); for (let k = 0; k < 10; k++) bullet(g, e.x, e.y, o + (k / 10) * TAU, 3, 40, { col: '#e0c8ff', look: 'orb', sz: 0.7, st: 'slowed' }); } e.y += Math.sin(g.t * 1.5 + e.x) * dt * 0.6; return false; };
  // anglerkin dangle a lure that fires slow, swaying lights
  ENEMIES.anglerkin.brain = (g, e, dt, p, d) => { if (d < 11 && every(e, 'l', 1.8, dt)) { const a = toP(g, e); for (let k = -1; k <= 1; k++) bullet(g, e.x, e.y - 0.6, a + k * 0.25, 4.2, 50, { col: '#9affd8', look: 'orb', sz: 0.9, wave: true }); } return false; };
  // gulper eels lunge with their huge mouths open
  const lunge = (spd, dur) => (g, e, dt, p, d) => { if (e.lu > 0) { e.lu -= dt; const nx = e.x + e.lvx * dt, ny = e.y + e.lvy * dt; if (!g.solid(nx, ny)) { e.x = nx; e.y = ny; } return true; }
    if (d < 8 && every(e, 'g', 3.2, dt)) { const a = toP(g, e); e.lu = dur; e.lvx = Math.cos(a) * spd; e.lvy = Math.sin(a) * spd; for (let k = -2; k <= 2; k++) bullet(g, e.x, e.y, a + k * 0.2, 7, 45, { col: '#ff8aa0', look: 'orb', sz: 0.7 }); } return false; };
  ENEMIES.gulpereel.brain = lunge(12, 0.4);
  // giant isopods curl into an armoured ball when hurt
  ENEMIES.isopod.brain = (g, e, dt) => { if (e.curl > 0) { e.curl -= dt; e.defMul = 3; if (e.curl <= 0) { e.defMul = 1; const o = rand(0, 1); for (let k = 0; k < 14; k++) bullet(g, e.x, e.y, o + (k / 14) * TAU, 5, 45, { col: '#c8ccd8', look: 'orb', sz: 0.8 }); } return true; }
    if (e.hp < e.max * 0.7 && !e.curled) { e.curled = true; e.curl = 2.5; g.text(e.x, e.y - 1, 'curls up', '#c8ccd8'); } return false; };
  // tripod fish stand still on their fins and snipe
  ENEMIES.tripodfish.brain = (g, e, dt, p, d) => { if (d < 15 && every(e, 's', 1.6, dt)) { g.tele?.({ x: e.x, y: e.y, ang: toP(g, e), len: d, w: 0.3, t: 0.5, col: '230,230,255' }); e.aim = { a: toP(g, e), t: 0.5 }; } if (e.aim) { e.aim.t -= dt; if (e.aim.t <= 0) { bullet(g, e.x, e.y, e.aim.a, 16, 60, { col: '#f0f0ff', look: 'orb', sz: 0.6, life: 1.2 }); e.aim = null; } } return true; };
  // the Colossal Bathysquid: tentacle sweeps and clouds of ink
  ENEMIES.bathysquid.brain = (g, e, dt, p, d) => {
    if (d > 14) return true; e.aggro = true; e.sw = (e.sw || 0) + dt * 1.6;
    if (e.home) { const hx = e.home.x + Math.sin(g.t * 0.5) * 3, hy = e.home.y + Math.cos(g.t * 0.4) * 2; e.x += (hx - e.x) * Math.min(1, dt); e.y += (hy - e.y) * Math.min(1, dt); }
    if (every(e, 't', 0.14, dt)) for (let k = 0; k < 4; k++) bullet(g, e.x, e.y, e.sw + (k * TAU) / 4, 5, 45, { col: '#d8a0c8', look: 'orb', sz: 0.75, life: 2 });
    if (every(e, 'i', 5, dt)) { for (let k = 0; k < 3; k++) (e.inks ||= []).push({ x: p.x + rand(-2.5, 2.5), y: p.y + rand(-2.5, 2.5), t: 3.5 }); g.text(e.x, e.y - 1.6, 'ink!', '#8a7aa8'); }
    for (const k of e.inks || []) { k.t -= dt; if (g.fx.length < 300 && Math.random() < dt * 20) g.addFx(k.x + rand(-1.6, 1.6), k.y + rand(-1.6, 1.6), 0, 0, 0.6, '#1a1028', 9); if ((p.x - k.x) ** 2 + (p.y - k.y) ** 2 < 4) g.applyStatus('slowed', 0.3); } // ink clouds slow you
    if (e.inks) e.inks = e.inks.filter((k) => k.t > 0);
    if (every(e, 'a', 1.3, dt)) { const a = toP(g, e); for (let k = -2; k <= 2; k++) bullet(g, e.x, e.y, a + k * 0.16, 8, 55, { col: '#ffc8e8', look: 'orb', sz: 0.7 }); }
    return true;
  };
  // the Abyssal Rift (realm set piece): brine bubbles and reef darts boiling up out of the dark
  ENEMIES.abyssrift.brain = (g, e, dt, p, d) => {
    if (d > 15) return true; e.aggro = true;
    if (every(e, 'b', 2.2, dt)) { const o = rand(0, 1); for (let k = 0; k < 16; k++) bullet(g, e.x, e.y, o + (k / 16) * TAU, 3.8, 40, { col: '#7ad8ff', look: 'orb', sz: 0.8 }); }
    if (every(e, 'f', 1.2, dt)) { const a = toP(g, e); for (let k = -1; k <= 1; k++) bullet(g, e.x, e.y, a + k * 0.2, 7, 45, { col: '#bff0ff', look: 'orb', sz: 0.7 }); }
    if (every(e, 's', 7, dt)) { const kids = g.enemies.filter((q) => q.mom === e && !q.dead).length; if (kids < 3) { const q = g.spawnEnemy('reefdart', e.x + rand(-2, 2), e.y + rand(-2, 2)); q.mom = e; q.rid = e.rid; } }
    return true;
  };
  // the Lanternmaw: a colossal anglerfish in the deepest pit
  ENEMIES.lanternmaw.brain = (g, e, dt, p, d) => {
    if (d > 15 && !e.woke) return true; if (!e.woke) { e.woke = true; g.announce?.('A light sways in the dark... the Lanternmaw wakes!'); }
    e.aggro = true; const A = TRENCH.arena, f = e.hp / e.max, ph = f > 0.66 ? 0 : f > 0.33 ? 1 : 2; e.t2 = (e.t2 || 0) + dt;
    if (ph !== e.ph2) { e.ph2 = ph; e.dash = null; if (ph) g.announce?.(ph === 1 ? 'The Lanternmaw dims its lure: the pit goes dark and the vents roar!' : 'The Lanternmaw calls the deep: the snailfish swarm!'); }
    // the lure: a swaying lamp above its head that sprays slow, wavering lights
    e.lx = e.x + Math.sin(e.t2 * 1.7) * 1.4; e.ly = e.y - 2.2 + Math.cos(e.t2 * 2.3) * 0.4;
    if (e.dash) { const D = e.dash; D.t -= dt; if (D.st === 'wind' && D.t <= 0) { D.st = 'go'; D.t = 0.55; } else if (D.st === 'go') { const nx = e.x + D.vx * dt, ny = e.y + D.vy * dt; if ((nx - A.cx) ** 2 + (ny - A.cy) ** 2 < (A.r - 2) ** 2) { e.x = nx; e.y = ny; } if (every(e, 'tr', 0.06, dt)) for (const s of [-1, 1]) bullet(g, e.x, e.y, Math.atan2(D.vy, D.vx) + s * 1.57, 2.5, 50, { col: '#7affd8', look: 'orb', sz: 0.7, life: 3 }); if (D.t <= 0) e.dash = null; } return true; }
    if (ph === 0) {
      e.x += (A.cx + Math.sin(e.t2 * 0.5) * 5 - e.x) * Math.min(1, dt); e.y += (A.cy - 3 + Math.cos(e.t2 * 0.7) * 2 - e.y) * Math.min(1, dt);
      if (every(e, 'lu', 0.5, dt)) { const a = Math.atan2(p.y - e.ly, p.x - e.lx); for (let k = -2; k <= 2; k++) bullet(g, e.lx, e.ly, a + k * 0.3, 4.2, 50, { col: '#9affd8', look: 'orb', sz: 0.85, wave: true }); }
      if (every(e, 'r', 2.4, dt)) { const o = rand(0, 1); for (let k = 0; k < 20; k++) bullet(g, e.x, e.y, o + (k / 20) * TAU, 4.6, 55, { col: '#5ad8c8', look: 'orb', sz: 0.9 }); }
      if (every(e, 'dash', 6, dt)) { const a = toP(g, e); e.dash = { st: 'wind', t: 0.8, vx: Math.cos(a) * 16, vy: Math.sin(a) * 16 }; g.tele?.({ x: e.x, y: e.y, ang: a, len: 9, w: 2.2, t: 0.8, col: '120,255,220' }); }
    } else if (ph === 1) {
      e.x += (A.cx - e.x) * Math.min(1, dt); e.y += (A.cy - 2 - e.y) * Math.min(1, dt);
      if (every(e, 'v', 1.3, dt)) for (let k = 0; k < 3; k++) { const x = p.x + rand(-3, 3), y = p.y + rand(-3, 3); if ((x - A.cx) ** 2 + (y - A.cy) ** 2 < (A.r - 1) ** 2) { g.tele?.({ ring: true, x, y, r: 1.5, t: 1, col: '255,150,90' }); (e.plumes ||= []).push({ x, y, t: 1 }); } }
      for (const s of e.plumes || []) { s.t -= dt; if (s.t <= 0 && !s.done) { s.done = true; g.burst(s.x, s.y, '#ffd0a0', 18, 5); for (let k = 0; k < 10; k++) bullet(g, s.x, s.y, (k / 10) * TAU, 4.6, 50, { col: '#ffb070', look: 'orb', sz: 0.7, life: 1.6 }); if (Math.hypot(p.x - s.x, p.y - s.y) < 1.5) g.hitPlayer(80, 'a scalding plume'); } }
      if (e.plumes) e.plumes = e.plumes.filter((s) => !s.done);
      e.sp2 = (e.sp2 || 0) + dt * 1.9; if (every(e, 's', 0.1, dt)) for (const o of [0, Math.PI]) bullet(g, e.x, e.y, e.sp2 + o, 4.2, 45, { col: '#7affd8', look: 'orb', sz: 0.7 });
      if (every(e, 'dash', 5, dt)) { const a = toP(g, e); e.dash = { st: 'wind', t: 0.7, vx: Math.cos(a) * 17, vy: Math.sin(a) * 17 }; g.tele?.({ x: e.x, y: e.y, ang: a, len: 9, w: 2.2, t: 0.7, col: '120,255,220' }); }
    } else {
      e.x += (A.cx + Math.sin(e.t2) * 3 - e.x) * Math.min(1, dt * 1.4); e.y += (A.cy - 2 - e.y) * Math.min(1, dt);
      if (every(e, 'sw', 7, dt)) { const live = g.enemies.filter((q) => q.mom === e && !q.dead).length; for (let k = live; k < 5; k++) { const a = rand(0, TAU), q = g.spawnEnemy('snailfish', A.cx + Math.cos(a) * (A.r - 2), A.cy + Math.sin(a) * (A.r - 2)); q.mom = e; q.aggro = true; } }
      e.sp2 = (e.sp2 || 0) + dt * 2.6; if (every(e, 's', 0.09, dt)) for (const o of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) { bullet(g, e.x, e.y, e.sp2 + o, 4.4, 45, { col: '#9affd8', look: 'orb', sz: 0.7 }); bullet(g, e.x, e.y, -e.sp2 + o, 3.6, 45, { col: '#5ad8c8', look: 'orb', sz: 0.7 }); }
      if (every(e, 'a', 1, dt)) { const a = toP(g, e); for (let k = -3; k <= 3; k++) bullet(g, e.lx, e.ly, a + k * 0.14, 8, 60, { col: '#e8fff8', look: 'orb', sz: 0.75 }); }
    }
    return true;
  };
  ENEMIES.lanternmaw.onDeath = (g, e) => { for (const q of g.enemies) if (q.mom === e) q.dead = true; g.announce?.('The Lanternmaw sinks into the silt. Its light goes out.'); };
}

/* ---------------- art (original) ---------------- */
export function trenchArt(id, fr) {
  const sz = { lanternmaw: [128, 104], bathysquid: [96, 96], abyssrift: [96, 64] }[id], c = document.createElement('canvas'); c.width = sz[0]; c.height = sz[1]; const x = c.getContext('2d'), w = sz[0], h = sz[1];
  const E = (col, cx, cy, rx, ry, r = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, r, 0, TAU); x.fill(); };
  if (id === 'lanternmaw') { // a colossal anglerfish: a dark lumpy body, a gaping jaw of needle teeth, a glowing lure on a stalk
    E('rgba(0,0,0,.35)', w / 2, h - 8, 50, 8);
    x.fillStyle = '#0c1622'; x.beginPath(); x.moveTo(110, 56); x.lineTo(126, 38 + fr * 4); x.lineTo(126, 74 - fr * 4); x.fill(); // tail
    E('#06101a', 58, 60, 48, 34); E('#2a4a64', 58, 58, 45, 31); E('#3a6280', 52, 48, 30, 14); for (let k = 0; k < 9; k++) E('#4a7a98', 30 + (k * 11) % 60, 40 + (k * 17) % 34, 4, 3);
    x.fillStyle = '#04080e'; x.beginPath(); x.moveTo(14, 54); x.quadraticCurveTo(40, 64 + fr * 6, 70, 60); x.quadraticCurveTo(40, 92 + fr * 4, 12, 72); x.fill(); // the jaw
    x.fillStyle = '#e8f4f0'; for (let k = 0; k < 8; k++) { const tx = 16 + k * 6.5; x.beginPath(); x.moveTo(tx, 56 + k * 0.6); x.lineTo(tx + 3, 56 + k * 0.6); x.lineTo(tx + 1.5, 66 + (k % 2) * 3); x.fill(); x.beginPath(); x.moveTo(tx, 74 - k * 0.4); x.lineTo(tx + 3, 74 - k * 0.4); x.lineTo(tx + 1.5, 64 - (k % 2) * 3); x.fill(); }
    E('#c8f0e8', 46, 42, 5, 5); E('#0a1a14', 45, 42, 2.4, 3); // an eye
    x.strokeStyle = '#2a4458'; x.lineWidth = 3; x.beginPath(); x.moveTo(54, 30); x.quadraticCurveTo(40 + fr * 6, 2, 22, 12); x.stroke(); // the stalk
    E('rgba(120,255,220,.35)', 22, 14, 12, 12); E('#9affd8', 22, 14, 6, 6); E('#ffffff', 20, 12, 2.4, 2.4); // the lure
  } else if (id === 'bathysquid') { // a great pale-red squid
    for (let k = 0; k < 8; k++) { const a = Math.PI / 2 + (k - 3.5) * 0.22, len = 34 + (k % 3) * 6; x.strokeStyle = k % 2 ? '#b84a5a' : '#9a3a4a'; x.lineWidth = 5 - (k % 2); x.beginPath(); x.moveTo(48 + (k - 3.5) * 4, 50); x.quadraticCurveTo(48 + Math.cos(a) * len * 0.6 + Math.sin(fr + k) * 8, 50 + Math.sin(a) * len * 0.6, 48 + Math.cos(a) * len, 50 + Math.sin(a) * len); x.stroke(); }
    E('#7a2a3a', 48, 30, 20, 26); E('#c85a6a', 48, 28, 17, 23); x.fillStyle = '#c85a6a'; x.beginPath(); x.moveTo(30, 12); x.lineTo(48, -2); x.lineTo(66, 12); x.fill();
    E('#f0e8d8', 40, 40, 6, 6); E('#f0e8d8', 56, 40, 6, 6); E('#1a0a10', 40, 41, 3, 4); E('#1a0a10', 56, 41, 3, 4); for (let k = 0; k < 6; k++) E('rgba(255,200,220,.5)', 38 + (k * 7) % 22, 18 + k * 3, 2, 2);
  } else { // the Abyssal Rift: a dark crack in the seabed, glowing blue from far below
    E('#1a2a34', w / 2, h / 2 + 6, 46, 22); E('#2a4250', w / 2, h / 2 + 4, 42, 18);
    x.fillStyle = '#02060c'; x.beginPath(); x.moveTo(10, 38); x.lineTo(34, 30); x.lineTo(48, 36); x.lineTo(62, 28); x.lineTo(86, 36); x.lineTo(62, 44); x.lineTo(48, 40); x.lineTo(34, 46); x.fill();
    x.globalAlpha = 0.5 + fr * 0.2; E('#3ab8ff', 48, 37, 26, 4); x.globalAlpha = 1; E('#bff0ff', 48, 37, 10, 1.5);
    for (let k = 0; k < 5; k++) { x.strokeStyle = 'rgba(200,240,255,.6)'; x.lineWidth = 1.5; x.beginPath(); x.arc(30 + k * 9, 22 - ((k + fr) % 2) * 6 - k, 2 + (k % 2), 0, TAU); x.stroke(); }
  }
  return c;
}
