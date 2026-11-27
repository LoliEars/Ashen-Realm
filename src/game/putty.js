// The Putty Hollows: a dungeon inspired by a real Utah hydrothermal cave (soft clay, chert walls, about 1,400 ft of
// chutes and body-tight crawls). The layout follows the cave's published descriptions, at roughly 6 ft per tile:
//   Entrance Hole: a narrow vertical hole that squeezes down into
//   the Big Slide: a 45-degree room of clay-smoothed rock with breakdown ledges; its upper and lower sections end in a
//     drop-off. Off its sides:
//   the Birth Canal: a tight passage that runs uphill to a turnaround (a dead end),
//   the Scout Eater: a steep round tube you can slide down but barely climb back up,
//   the Maze: interlinked twisting passages below the drop-off, with tight squeezes,
//   the Aorta Crawl: about 115 ft of body-tight crawl ending at a hole in the ceiling of
//   the Uterus: a chamber you drop into from above (the guardian's lair), and
//   the main passage: down to a slanted room at its end, roughly 400 ft from the entrance and 100 ft deep.
// The deepest section beyond the slanted room is left out on purpose.
// Squeezes slow you to a crawl; slopes push you downhill; tubes and drops are close to one-way. It is dark: you see by
// your own lamp.
import { DUNGEONS } from './data.js';

export const PZ = { NONE: 0, SQUEEZE: 1, SLIDE: 2, TUBE: 3, DROP: 4 };
const W = 64, H = 72;
export const PUTTY = { W, H, spawn: { x: 31.5, y: 3.5 }, uterus: { cx: 17.5, cy: 62.5, rx: 7.5, ry: 5.5 }, slanted: { x0: 48, y0: 58, x1: 59, y1: 66 } };
// named sections, for the map, the codex and the README
export const PUTTY_SECTIONS = ['Entrance Hole', 'Big Slide', 'Birth Canal', 'Scout Eater', 'The Maze', 'Aorta Crawl', 'The Uterus', 'Main Passage', 'Slanted Room'];

export function makePuttyCave(id) {
  const D = DUNGEONS[id], tiles = new Uint8Array(W * H).fill(1), pz = new Uint8Array(W * H), push = new Float32Array(W * H * 2), name = new Uint8Array(W * H);
  const I = (x, y) => y * W + x, inb = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H - 1;
  const open = (x, y, z = 0, sec = 0, px = 0, py = 0) => { if (!inb(x, y)) return; const i = I(x, y); tiles[i] = 0; if (z || !pz[i]) { pz[i] = z; push[i * 2] = px; push[i * 2 + 1] = py; } if (sec) name[i] = sec; };
  const rect = (x0, y0, x1, y1, z, sec, px, py) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) open(x, y, z, sec, px, py); };
  /** Carve a passage through waypoints, `w` tiles wide, optionally with a zone and a push along the way. */
  const path = (pts, w, z, sec, push2) => { for (let k = 1; k < pts.length; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2 || 1;
      let lx = ax, ly = ay; const [px, py] = push2 ? push2(bx - ax, by - ay) : [0, 0], dig = (x, y) => { for (let dy = 0; dy < w; dy++) for (let dx = 0; dx < w; dx++) open(x + dx, y + dy, z, sec, px, py); };
      for (let s = 0; s <= n; s++) { const x = Math.round(ax + ((bx - ax) * s) / n), y = Math.round(ay + ((by - ay) * s) / n); if (x !== lx && y !== ly) dig(x, ly); dig(x, y); lx = x; ly = y; } } }; // 4-connected, so a passage never narrows to a diagonal pinch
  const along = (s) => (dx, dy) => { const l = Math.hypot(dx, dy) || 1; return [(dx / l) * s, (dy / l) * s]; };
  // 1 Entrance Hole, and the squeeze down from it
  rect(30, 2, 33, 4, 0, 1); path([[31, 5], [31, 9]], 1, PZ.SQUEEZE, 1);
  // 2 the Big Slide: a slanted room tilted at 45 degrees; everything in it slides downhill (south, a little east)
  for (let y = 10; y <= 24; y++) { const sh = Math.round((y - 10) * 0.3); for (let x = 24 + sh; x <= 38 + sh; x++) open(x, y, PZ.SLIDE, 2, 0.6, 2.4); }
  for (const [x, y, w] of [[28, 13, 2], [34, 15, 3], [30, 19, 2], [37, 20, 2], [27, 22, 1]]) for (let k = 0; k < w; k++) tiles[I(x + k, y)] = 1; // breakdown ledges
  rect(32, 25, 35, 28, PZ.DROP, 2, 0, 7); // the drop-off at the bottom of the lower slide
  // 3 the Birth Canal: west from the slide, a tight passage running uphill to a turnaround (it pushes you back down)
  path([[24, 12], [21, 12], [19, 11], [17, 9], [15, 7], [13, 6]], 1, PZ.SQUEEZE, 3, along(-0.9)); rect(10, 4, 12, 6, 0, 3);
  // 4 the Scout Eater: a steep round tube from the slide's east wall down into the Maze
  path([[40, 14], [42, 15], [44, 17], [45, 21], [46, 25], [46, 29]], 1, PZ.TUBE, 4, along(4.4));
  // 5 the Maze: corridors and connectors forming loops below the drop-off, with a couple of tight squeezes
  for (const [y, x0, x1] of [[29, 31, 47], [33, 24, 49], [37, 22, 45], [41, 27, 51]]) path([[x0, y], [x1, y]], 1, 0, 5);
  for (const [x, y0, y1] of [[31, 28, 33], [46, 29, 33], [27, 33, 41], [36, 29, 37], [41, 33, 41], [48, 33, 41], [33, 37, 41], [44, 37, 41]]) path([[x, y0], [x, y1]], 1, 0, 5);
  rect(34, 34, 39, 36, 0, 5); rect(23, 38, 26, 40, 0, 5); // two small chambers
  path([[27, 35], [27, 36]], 1, PZ.SQUEEZE, 5); path([[41, 38], [41, 39]], 1, PZ.SQUEEZE, 5); path([[44, 29], [45, 29]], 1, PZ.SQUEEZE, 5);
  // 6 the Aorta Crawl: about 115 ft of body-tight crawl from the Maze's west end, down to a hole in the Uterus's ceiling
  path([[22, 37], [20, 38], [18, 40], [16, 43], [15, 47], [15, 51], [17, 54]], 1, PZ.SQUEEZE, 6); rect(17, 55, 17, 56, PZ.DROP, 6, 0, 8);
  // 7 the Uterus: the guardian's chamber, entered only by dropping through the ceiling
  const U = PUTTY.uterus; for (let y = 57; y <= 68; y++) for (let x = 9; x <= 26; x++) if (((x + 0.5 - U.cx) / U.rx) ** 2 + ((y + 0.5 - U.cy) / U.ry) ** 2 <= 1) open(x, y, 0, 7);
  // 8 the main passage: two tiles wide from the Maze's south-east corner, then 9 the Slanted Room at its end
  path([[50, 41], [51, 45], [49, 49], [51, 53], [53, 57]], 2, 0, 8);
  const S = PUTTY.slanted; for (let y = S.y0; y <= S.y1; y++) { const sh = Math.round((y - S.y0) * 0.5); for (let x = S.x0 - sh; x <= S.x1 - sh; x++) open(x, y, PZ.SLIDE, 9, -0.9, 1.6); }
  const rooms = [
    { x: 30, y: 2, w: 4, h: 3, cx: 31.5, cy: 3.5, kind: 'spawn', name: 'Entrance Hole', doors: [] },
    { x: 24, y: 10, w: 19, h: 15, cx: 33, cy: 17, kind: 'room', name: 'Big Slide', doors: [] },
    { x: 22, y: 28, w: 30, h: 15, cx: 37, cy: 35, kind: 'room', name: 'The Maze', doors: [] },
    { x: 44, y: 58, w: 16, h: 9, cx: 52, cy: 62, kind: 'room', name: 'Slanted Room', doors: [] },
    { x: 9, y: 57, w: 18, h: 12, cx: U.cx, cy: U.cy, kind: 'boss', name: 'The Uterus', doors: [] },
  ];
  return { type: 'dungeon', id, name: D.name, W, H, tiles, putty: true, pz, push, sec: name, rooms, branches: [], spawn: { ...PUTTY.spawn }, theme: { floor: D.floor, wall: D.wall } };
}

const SEC_NAME = ['', ...PUTTY_SECTIONS];
const rand = (a, b) => a + Math.random() * (b - a), TAU = Math.PI * 2;

export function installPutty(Game, KX) {
  const P = Game.prototype, { glowSprite } = KX;
  const zAt = (a, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); if (tx < 0 || ty < 0 || tx >= a.W || ty >= a.H) return 0; return ty * a.W + tx; };
  P.pzPopulate = function () {
    const a = this.area; a.decor = []; a.enc = []; const at = (id, x, y) => { const e = this.spawnEnemy(id, x, y); e.x = x; e.y = y; return e; };
    // clay and chert dressing
    for (const [x, y, k] of [[32.5, 2.6, 'rock'], [27, 16, 'rock'], [36.5, 22, 'rock'], [25.5, 39.5, 'crystal'], [38.5, 35.5, 'crystal'], [11.5, 5.5, 'crystal'], [55, 63, 'rock'], [50, 60, 'crystal'], [12, 62, 'rock'], [23, 64, 'rock']]) a.decor.push({ k, x, y, v: Math.random() < 0.5 ? 1 : 0 });
    // the Big Slide: bats roost on the ledges, crawlers in the clay
    for (const [x, y] of [[29, 12], [35, 13], [33, 18], [29, 21], [37, 23]]) at(Math.random() < 0.5 ? 'cavebat' : 'puttycrawler', x + 0.5, y + 0.5);
    // the Birth Canal's turnaround and the Scout Eater's mouth
    at('clayblob', 11.5, 5); at('cavebat', 11, 4.5);
    // the Maze: packs at junctions, the chert golem in its chamber
    for (const [x, y] of [[31, 29], [41, 29], [24, 33], [36, 33], [48, 33], [33, 37], [44, 37], [28, 41], [41, 41], [24, 39], [48, 41]]) at(['puttycrawler', 'cavebat', 'clayblob'][Math.floor(Math.random() * 3)], x + 0.5, y + 0.5);
    at('chertgolem', 37, 35.5);
    // the main passage and the Slanted Room
    for (const [x, y] of [[51, 45], [50, 49], [52, 53], [50, 60], [54, 62], [47, 64]]) at(Math.random() < 0.6 ? 'puttycrawler' : 'clayblob', x + 0.5, y + 0.5);
    // the guardian sleeps in the Uterus
    const U = PUTTY.uterus, b = at('claymaw', U.cx, U.cy + 1); a.bossRef = b; b.home = { x: U.cx, y: U.cy }; b.lair = a.rooms[4];
    this.say('The Putty Hollows: it is dark, the clay is soft, and the squeezes are tight. Mind the slopes.', DUNGEONS.putty.color);
  };
  /** Movement: squeezes slow you, tubes slow you more. */
  P.pzSpeed = function () { const a = this.area; if (!a?.putty) return 1; const z = a.pz[zAt(a, this.p.x, this.p.y)]; return z === PZ.SQUEEZE ? 0.45 : z === PZ.TUBE ? 0.75 : 1; };
  P.pzTick = function (dt) {
    const a = this.area; if (!a?.putty) return; const p = this.p, i = zAt(a, p.x, p.y), z = a.pz[i];
    if (z === PZ.SLIDE || z === PZ.TUBE || z === PZ.DROP || (z === PZ.SQUEEZE && (a.push[i * 2] || a.push[i * 2 + 1]))) this.moveBody(p, a.push[i * 2] * dt, a.push[i * 2 + 1] * dt, 0.3);
    if (z === PZ.SLIDE && Math.random() < dt * 6 && this.fx.length < 300) this.addFx(p.x + rand(-0.3, 0.3), p.y + 0.3, rand(-0.3, 0.3), -0.4, 0.4, '#a88a64', 3);
    const sec = a.sec[i]; if (sec && sec !== this._pzSec) { this._pzSec = sec; this.text(p.x, p.y - 1.4, SEC_NAME[sec], '#e8d4b0'); }
    if (z === PZ.DROP && !this._pzDrop) { this._pzDrop = true; this.shake = 0.25; } else if (z !== PZ.DROP) this._pzDrop = false;
  };
  const ROCK = new Map();
  /** A cave-wall tile: dark chert in the mass, a strata-banded clay face where it meets the floor below. */
  P.pzRock = function (v, face, TS) { const key = `${v}:${face}:${TS}`; let c = ROCK.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = TS; const x = c.getContext('2d');
    let sd = v * 977 + (face ? 13 : 7); const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#1c130b'; x.fillRect(0, 0, TS, TS); for (let k = 0; k < 7; k++) { x.fillStyle = r() < 0.5 ? '#24190f' : '#150e08'; x.beginPath(); x.ellipse(r() * TS, r() * TS, 3 + r() * 8, 2 + r() * 6, r() * 3, 0, TAU); x.fill(); }
    if (r() < 0.5) { x.fillStyle = '#3a3438'; x.beginPath(); x.ellipse(r() * TS, r() * TS, 2.5, 1.8, 0, 0, TAU); x.fill(); } // a chert nodule
    if (face) { const h = TS * 0.55; for (let y = TS - h; y < TS; y += 4) { x.fillStyle = ['#5a4028', '#6a4c30', '#4e3822'][Math.floor(y / 4) % 3]; x.fillRect(0, y, TS, 4); } x.fillStyle = 'rgba(255,230,190,.12)'; x.fillRect(0, TS - h, TS, 2); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, TS - 3, TS, 3);
      for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(r() * TS, TS - h + r() * h, 1 + r() * 2, 3 + r() * 6); } }
    ROCK.set(key, c); return c; };
  /** Darkness: only your lamp lights the cave. */
  P.pzDark = function (ctx, ox, oy, TS, Wv, Hv) {
    const a = this.area; if (!a?.putty) return; const px = this.p.x * TS + ox, py = this.p.y * TS + oy, R = TS * 7.5 * (this.char.eq.includes('u:caverlamp') || this.char.eq.some((q) => q?.startsWith('u:caverlamp@')) ? 1.5 : 1), span = Math.hypot(Wv, Hv) + TS * 4;
    const g = ctx.createRadialGradient(px, py, TS * 2, px, py, R); g.addColorStop(0, 'rgba(6,4,2,0)'); g.addColorStop(0.55, 'rgba(6,4,2,.35)'); g.addColorStop(1, 'rgba(6,4,2,.9)');
    ctx.fillStyle = g; ctx.fillRect(px - span, py - span, span * 2, span * 2);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.12; ctx.drawImage(glowSprite('#ffd8a0'), px - R * 0.6, py - R * 0.6, R * 1.2, R * 1.2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  };
  /** Zone tint: squeezes are darker clay, slopes show their fall line, tubes are polished. */
  P.pzFloor = function (ctx, ox, oy, TS, x0, y0, x1, y1) {
    const a = this.area; if (!a?.putty) return;
    for (let y = Math.max(0, y0); y <= Math.min(a.H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(a.W - 1, x1); x++) { const i = y * a.W + x, z = a.pz[i]; if (!z || a.tiles[i]) continue; const sx = x * TS + ox, sy = y * TS + oy;
      if (z === PZ.SQUEEZE) { ctx.fillStyle = 'rgba(40,24,12,.35)'; ctx.fillRect(sx, sy, TS, TS); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(sx, sy, TS, 4); ctx.fillRect(sx, sy + TS - 4, TS, 4); }
      else { const px = a.push[i * 2], py = a.push[i * 2 + 1], l = Math.hypot(px, py) || 1, ux = px / l, uy = py / l, ph = ((this.t * (z === PZ.SLIDE ? 0.6 : 2)) % 1) * TS;
        ctx.fillStyle = z === PZ.SLIDE ? 'rgba(200,170,120,.08)' : z === PZ.TUBE ? 'rgba(220,190,150,.12)' : 'rgba(0,0,0,.35)'; ctx.fillRect(sx, sy, TS, TS);
        ctx.strokeStyle = 'rgba(232,212,176,.16)'; ctx.lineWidth = 2; ctx.beginPath(); for (const k of [0.25, 0.75]) { const cx = sx + TS * k + ux * (ph - TS / 2) * 0.5, cy = sy + TS * 0.5 + uy * (ph - TS / 2) * 0.5; ctx.moveTo(cx - ux * 6 - uy * 4, cy - uy * 6 + ux * 4); ctx.lineTo(cx, cy); ctx.lineTo(cx - ux * 6 + uy * 4, cy - uy * 6 - ux * 4); } ctx.stroke(); ctx.lineWidth = 1; } }
  };
}

/* ---------------- the guardian and the cave's creatures ---------------- */
export function puttyBehaviours(ENEMIES, H) {
  const { bullet, toP } = H;
  // Clay blobs split in two when they die
  ENEMIES.clayblob.onDeath = (g, e) => { for (const s of [-1, 1]) { const q = g.spawnEnemy('claybit', e.x + s * 0.4, e.y); q.x = e.x + s * 0.4; q.y = e.y; q.aggro = true; } };
  // The Sinkhole (realm set piece): a hot clay vent that spits mud and wakes crawlers; destroying it opens the way down
  ENEMIES.sinkhole.brain = (g, e, dt, p, d) => {
    if (d > 15) return true; e.aggro = true; e.ph = (e.ph || 0) + dt;
    e.gy = (e.gy ?? 2) - dt; if (e.gy <= 0) { e.gy = 2.6; const n = 14, o = rand(0, 1); for (let k = 0; k < n; k++) bullet(g, e.x, e.y, o + (k / n) * TAU, 4.2, 40, { col: '#a8825a', look: 'orb', sz: 0.8 }); }
    e.sp = (e.sp ?? 5) - dt; if (e.sp <= 0) { e.sp = 7; const kids = g.enemies.filter((q) => q.mom === e && !q.dead).length; if (kids < 4) { const q = g.spawnEnemy('puttycrawler', e.x + rand(-2, 2), e.y + rand(-2, 2)); q.mom = e; q.rid = e.rid; } }
    e.ai2 = (e.ai2 ?? 1) - dt; if (e.ai2 <= 0) { e.ai2 = 1.1; const a = toP(g, e); for (let k = -1; k <= 1; k++) bullet(g, e.x, e.y, a + k * 0.18, 7, 45, { col: '#d8b080', look: 'orb', sz: 0.7 }); }
    return true;
  };
  ENEMIES.sinkhole.onDeath = (g, e) => { for (const q of g.enemies) if (q.mom === e) q.dead = true; g.openDungeonPortal(e.x, e.y + 1.5, 'putty'); g.say('The sinkhole collapses inward, opening a way down into the Putty Hollows!', DUNGEONS.putty.color); if (g.area.type === 'realm') g.bossQueue.push({ id: 'sinkhole', t: 300, rid: e.rid }); };
  // The Claymaw: the guardian of the Uterus
  ENEMIES.claymaw.brain = (g, e, dt, p, d) => {
    if (d > 16 && !e.woke) return true; if (!e.woke) { e.woke = true; g.say('The clay walls of the chamber shudder: the Claymaw wakes!', '#d8a870'); }
    e.aggro = true; const U = PUTTY.uterus, f = e.hp / e.max, ph = f > 0.66 ? 0 : f > 0.33 ? 1 : 2; e.t2 = (e.t2 || 0) + dt;
    if (ph !== e.ph2) { e.ph2 = ph; e.burrow = null; if (ph) g.text(e.x, e.y - 2, ph === 1 ? 'It burrows!' : 'The walls close in!', '#ffd0a0'); }
    // phase 1: rings of clay, aimed lumps, and crawlers from the walls
    if (ph === 0) { e.x += (U.cx + Math.sin(e.t2 * 0.6) * 3.5 - e.x) * Math.min(1, dt * 1.5); e.y += (U.cy - 1 + Math.cos(e.t2 * 0.8) - e.y) * Math.min(1, dt * 1.5);
      if (every(e, 'r', 1.8, dt)) { const o = rand(0, 1); for (let k = 0; k < 16; k++) bullet(g, e.x, e.y, o + (k / 16) * TAU, 4.6, 55, { col: '#c89a6a', look: 'orb', sz: 0.9 }); }
      if (every(e, 'a', 0.9, dt)) { const a = toP(g, e); for (let k = -1; k <= 1; k++) bullet(g, e.x, e.y, a + k * 0.22, 8, 60, { col: '#e8c8a0', look: 'orb', sz: 0.75 }); }
      if (every(e, 's', 8, dt)) for (let k = 0; k < 2; k++) { const a = rand(0, TAU), q = g.spawnEnemy('puttycrawler', U.cx + Math.cos(a) * (U.rx - 1.2), U.cy + Math.sin(a) * (U.ry - 1.2)); q.aggro = true; } }
    // phase 2: it burrows into the clay and bursts out under you
    else if (ph === 1) { if (!e.burrow) e.burrow = { st: 'down', t: 0.8 }; const B = e.burrow; B.t -= dt; e.ghost = B.st !== 'up';
      if (B.st === 'down' && B.t <= 0) { B.st = 'under'; B.t = 1.1; B.tx = Math.max(U.cx - U.rx + 2, Math.min(U.cx + U.rx - 2, p.x)); B.ty = Math.max(U.cy - U.ry + 2, Math.min(U.cy + U.ry - 2, p.y)); }
      else if (B.st === 'under') { e.x += (B.tx - e.x) * Math.min(1, dt * 4); e.y += (B.ty - e.y) * Math.min(1, dt * 4); if (Math.random() < dt * 30 && g.fx.length < 300) g.addFx(B.tx + rand(-1.2, 1.2), B.ty + rand(-1.2, 1.2), 0, -1, 0.4, '#a8825a', 4);
        if (B.t <= 0) { B.st = 'up'; B.t = 3.2; e.x = B.tx; e.y = B.ty; g.shake = 0.35; g.burst(e.x, e.y, '#c89a6a', 30, 6); const o = rand(0, 1); for (let k = 0; k < 22; k++) bullet(g, e.x, e.y, o + (k / 22) * TAU, 5.2, 60, { col: '#c89a6a', look: 'orb', sz: 0.9 }); } }
      else if (B.st === 'up') { e.sp2 = (e.sp2 || 0) + dt * 2.4; if (every(e, 'sp', 0.12, dt)) for (const o of [0, Math.PI]) bullet(g, e.x, e.y, e.sp2 + o, 4.4, 45, { col: '#e8c8a0', look: 'orb', sz: 0.65 }); if (B.t <= 0) e.burrow = { st: 'down', t: 0.8 }; } }
    // phase 3: the chamber squeezes: walls of clay close in from the edges (with a gap), and hot springs erupt
    else { e.ghost = false; e.x += (U.cx - e.x) * Math.min(1, dt); e.y += (U.cy - 1 - e.y) * Math.min(1, dt);
      if (every(e, 'w', 3.2, dt)) { const gap = rand(0, TAU), n = 40; for (let k = 0; k < n; k++) { const a = (k / n) * TAU; if (Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))) < 0.42) continue; bullet(g, U.cx + Math.cos(a) * U.rx, U.cy + Math.sin(a) * U.ry, a + Math.PI, 2.2, 55, { col: '#8a6a4a', look: 'orb', sz: 0.95, life: 5 }); } }
      if (every(e, 'h', 1.6, dt)) { const x = p.x + rand(-2, 2), y = p.y + rand(-2, 2); g.tele?.({ ring: true, x, y, r: 1.6, t: 0.9, col: '255,200,140' }); e.springs = [...(e.springs || []), { x, y, t: 0.9 }]; }
      for (const s of e.springs || []) { s.t -= dt; if (s.t <= 0 && !s.done) { s.done = true; g.burst(s.x, s.y, '#fff0d8', 20, 5); for (let k = 0; k < 10; k++) bullet(g, s.x, s.y, (k / 10) * TAU, 5, 50, { col: '#fff0d8', look: 'orb', sz: 0.7 }); if (Math.hypot(p.x - s.x, p.y - s.y) < 1.6) g.hitPlayer(80, 'a hot spring'); } }
      if (e.springs) e.springs = e.springs.filter((s) => !s.done);
      if (every(e, 'a', 1.1, dt)) { const a = toP(g, e); for (let k = -2; k <= 2; k++) bullet(g, e.x, e.y, a + k * 0.16, 7.5, 60, { col: '#e8c8a0', look: 'orb', sz: 0.75 }); } }
    return true;
  };
  ENEMIES.claymaw.onDmg = (g, e) => (e.ghost ? 0 : undefined); // invulnerable while underground
}
function every(e, k, per, dt) { e['_' + k] = (e['_' + k] ?? per * 0.5) - dt; if (e['_' + k] <= 0) { e['_' + k] += per; return true; } return false; }

/* ---------------- art (original) ---------------- */
export function puttyArt(id, fr) {
  const c = document.createElement('canvas'), sz = { claymaw: [104, 88], sinkhole: [96, 64] }[id]; c.width = sz[0]; c.height = sz[1]; const x = c.getContext('2d'), w = sz[0], h = sz[1];
  const E = (col, cx, cy, rx, ry, r = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, r, 0, TAU); x.fill(); };
  if (id === 'claymaw') { // a great worm of clay with chert teeth
    E('rgba(0,0,0,.3)', w / 2, h - 6, 40, 7);
    for (let k = 4; k >= 0; k--) { const cx = w / 2 + Math.sin(k * 0.9 + fr) * 10 - (4 - k) * 3, cy = h - 18 - k * 9; E('#1a120a', cx, cy, 18 - k + 2, 12 - k * 0.5 + 2); E(k % 2 ? '#a8825a' : '#b8946a', cx, cy, 18 - k, 12 - k * 0.5); E('rgba(255,255,255,.12)', cx - 5, cy - 4, 6, 3); }
    const hx = w / 2 - 2, hy = 22; E('#1a120a', hx, hy, 24, 20); E('#c8a070', hx, hy, 22, 18); E('#2a1408', hx, hy + 2, 13, 11 + fr * 2);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; x.fillStyle = '#e8e4dc'; x.beginPath(); x.moveTo(hx + Math.cos(a) * 13, hy + 2 + Math.sin(a) * 11); x.lineTo(hx + Math.cos(a + 0.18) * 7, hy + 2 + Math.sin(a + 0.18) * 6); x.lineTo(hx + Math.cos(a - 0.18) * 7, hy + 2 + Math.sin(a - 0.18) * 6); x.fill(); }
    E('#ff9a3a', hx - 14, hy - 9, 2.6, 2.6); E('#ff9a3a', hx + 14, hy - 9, 2.6, 2.6);
  } else { // a steaming sinkhole of hot clay
    E('#3a2a1a', w / 2, h / 2 + 6, 44, 22); E('#6a4e32', w / 2, h / 2 + 4, 40, 18); E('#1a1008', w / 2, h / 2 + 6, 26, 11); E('#4a2a10', w / 2, h / 2 + 7, 18, 7);
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; E('#8a6a4a', w / 2 + Math.cos(a) * 34, h / 2 + 5 + Math.sin(a) * 15, 5, 3); }
    x.globalAlpha = 0.35; for (let k = 0; k < 3; k++) E('#f4ece0', w / 2 - 10 + k * 10, 10 + ((fr + k) % 2) * 4, 7, 6); x.globalAlpha = 1;
  }
  return c;
}
