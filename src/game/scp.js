// Secure Contain Protect: a dungeon inspired by the SCP Foundation (scp-wiki.wikidot.com, CC BY-SA 3.0).
// You arrive inside a containment chamber. Ahead of you are three sealed cells: one straight ahead, one to each side.
// A siren goes off, a cell opens, and an anomaly walks out. Put it down, the siren sounds again, the next cell opens.
// Three anomalies per visit, drawn at random from the pool (SCP-000 to SCP-010 for now); the third one ends the run.
// Each anomaly drops its own unique item. The art and patterns here are this game's own takes on the wiki's entries.
import { DUNGEONS } from './data.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
export const SCP_POOL = ['scp000', 'scp001', 'scp002', 'scp003', 'scp004', 'scp005', 'scp006', 'scp007', 'scp008', 'scp009', 'scp010'];
/** Display names for the breach announcement. */
export const SCP_TITLE = { scp000: '[REDACTED]', scp001: 'The Gate Guardian', scp002: 'The "Living" Room', scp003: 'Biological Motherboard', scp004: 'The 12 Rusting Keys and the Door', scp005: 'Skeleton Key', scp006: 'Fountain of Youth', scp007: 'Abdominal Planet', scp008: 'Zombie Plague', scp009: 'Red Ice', scp010: 'Collars of Control' };
const W = 33, H = 31;
/** The chamber: the hall, and three cells (north, west, east) with the door tiles that seal each and the spot an anomaly walks out to. */
export const SITE = {
  W, H, spawn: { x: 16.5, y: 20.5 }, hall: { x0: 8.6, y0: 11.6, x1: 24.4, y1: 24.4, cx: 16.5, cy: 18 },
  cells: [
    { name: 'north', x0: 14, y0: 5, x1: 18, y1: 8, cx: 16.5, cy: 7, door: [[14, 18, 9, 10]], out: { x: 16.5, y: 13.5 } },
    { name: 'west', x0: 3, y0: 13, x1: 5, y1: 17, cx: 4.5, cy: 15, door: [[6, 7, 13, 17]], out: { x: 11, y: 15 } },
    { name: 'east', x0: 27, y0: 13, x1: 29, y1: 17, cx: 28.5, cy: 15, door: [[25, 26, 13, 17]], out: { x: 22, y: 15 } },
  ],
};
const doorTiles = (c) => { const out = []; for (const [x0, x1, y0, y1] of c.door) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]); return out; };

export function makeSite(id) {
  const D = DUNGEONS[id], tiles = new Uint8Array(W * H).fill(1), I = (x, y) => y * W + x;
  for (let y = 11; y <= 24; y++) for (let x = 8; x <= 24; x++) tiles[I(x, y)] = 0;
  for (const c of SITE.cells) for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) tiles[I(x, y)] = 0; // door tiles stay solid until the breach
  const rooms = [{ x: 8, y: 11, w: 17, h: 14, cx: 16.5, cy: 18, kind: 'boss', name: 'Containment Chamber', doors: [] }];
  return { type: 'dungeon', id, name: D.name, W, H, tiles, scp: true, rooms, branches: [], spawn: { ...SITE.spawn }, theme: { floor: D.floor, wall: D.wall } };
}

export function installSite(Game) {
  const P = Game.prototype;
  P.scPopulate = function () {
    const a = this.area; a.decor = []; a.enc = [];
    const pool = [...SCP_POOL]; for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const sides = Math.random() < 0.5 ? [1, 2] : [2, 1];
    a.site = { order: [0, ...sides], ids: pool.slice(0, 3), stage: 0, phase: 'calm', t: 2.2, siren: 0, cur: null, open: [0, 0, 0], label: ['', '', ''] };
    for (const [x, y] of [[10, 13], [22, 13], [10, 23], [22, 23]]) a.decor.push({ k: 'crate', x: x + 0.5, y: y + 0.5, v: 0 });
    this.say('Secure. Contain. Protect. Three cells, three anomalies. Hold the line.', DUNGEONS.scp.color);
  };
  P.scTick = function (dt) {
    const a = this.area, S = a?.site; if (!S) return;
    if (S.siren > 0) S.siren -= dt;
    for (let k = 0; k < 3; k++) if (S.open[k] > 0 && S.open[k] < 1) S.open[k] = Math.min(1, S.open[k] + dt / 0.9);
    if (S.phase === 'calm') { S.t -= dt; if (S.t <= 0) { const id = S.ids[S.stage], cell = S.order[S.stage]; S.phase = 'siren'; S.t = 2; S.siren = 3.2; S.label[cell] = id.replace('scp', 'SCP-'); this.announce(`CONTAINMENT BREACH: ${id.replace('scp', 'SCP-')}, ${SCP_TITLE[id]}`); this.shake = Math.max(this.shake, 0.4); } return; }
    if (S.phase === 'siren') { S.t -= dt; if (S.t <= 0) { const cell = S.order[S.stage], C = SITE.cells[cell]; S.open[cell] = 0.01; for (const [x, y] of doorTiles(C)) this.setTile(x, y, 0);
        const e = this.spawnEnemy(S.ids[S.stage], C.cx, C.cy); e.x = C.cx; e.y = C.cy; e.aggro = true; e.em = { x0: C.cx, y0: C.cy, x1: C.out.x, y1: C.out.y, t: 0 }; e.home = { x: C.out.x, y: C.out.y }; e.noFinish = S.stage < 2; if (!e.noFinish) a.bossRef = e;
        S.cur = e; S.phase = 'fight'; this.burst(C.cx, C.cy, '#ff4a4a', 24, 5); } return; }
  };
  /** The current anomaly is down (called from its onDeath, before the pooled object can be reused): on to the next cell. */
  P.scDown = function (e) { const S = this.area?.site; if (!S || S.cur !== e) return; S.stage++; S.cur = null; if (S.stage >= 3) { S.phase = 'done'; this.announce('All anomalies neutralised. Site secure.'); } else { S.phase = 'calm'; S.t = 2.6; } };
  /** Lab tiles: pale grid flooring, a hazard stripe at the hall's edge, and concrete walls. */
  const TILE = new Map();
  P.scTile = function (wall, x0, y0, v, face, TS) {
    const edge = !wall && (x0 === 8 || x0 === 24 || y0 === 11 || y0 === 24), key = `${wall}:${v}:${face}:${edge}:${TS}`; let c = TILE.get(key); if (c) return c; c = document.createElement('canvas'); c.width = c.height = TS; const x = c.getContext('2d'), s = TS / 16;
    const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a * s, b * s, w * s, h * s); };
    if (!wall) { R('#4a4e56', 0, 0, 16, 16); R('#545862', 1, 1, 14, 14); R('#3e424a', 0, 0, 16, 1); R('#3e424a', 0, 0, 1, 16); if (v === 1) R('#5c606a', 3, 3, 3, 2); if (v === 3) R('#40444c', 9, 10, 4, 1);
      if (edge) for (let k = 0; k < 4; k++) { x.fillStyle = k % 2 ? '#1a1a1a' : '#e8c02a'; x.beginPath(); x.moveTo(k * 4 * s, 0); x.lineTo((k * 4 + 4) * s, 0); x.lineTo((k * 4) * s, 4 * s); x.lineTo((k * 4 - 4) * s, 4 * s); x.fill(); } }
    else { R('#2a2c32', 0, 0, 16, 16); R('#34363e', 1, 1, 14, 6); R('#30323a', 1, 8, 14, 6); R('#1e2026', 0, 7, 16, 1); if (face) { R('#5a5e68', 0, 13, 16, 3); R('#e8c02a', 0, 14, 16, 1); } }
    TILE.set(key, c); return c;
  };
  /** The cells: hazard-striped blast doors that slide open, cell numbers, and the siren lamps. Drawn over the floor. */
  P.scDraw = function (ctx, ox, oy, TS) {
    const a = this.area, S = a?.site; if (!S) return; const T = this.t;
    SITE.cells.forEach((C, k) => {
      const o = S.open[k], [x0, x1, y0, y1] = C.door[0], X = x0 * TS + ox, Y = y0 * TS + oy, w = (x1 - x0 + 1) * TS, h = (y1 - y0 + 1) * TS, horiz = k === 0;
      // the cell interior: dim red emergency light
      ctx.fillStyle = 'rgba(160,20,20,.18)'; ctx.fillRect(C.x0 * TS + ox, C.y0 * TS + oy, (C.x1 - C.x0 + 1) * TS, (C.y1 - C.y0 + 1) * TS);
      if (o < 1) { // two door leaves slide apart
        const leaf = (dx, dy, lw, lh) => { ctx.fillStyle = '#3a3c44'; ctx.fillRect(dx, dy, lw, lh); ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, lw, lh); ctx.clip(); ctx.lineWidth = 8; for (let q = -12; q < 16; q++) { ctx.strokeStyle = q % 2 ? '#1a1a1a' : '#e8c02a'; ctx.beginPath(); ctx.moveTo(dx + q * 12, dy); ctx.lineTo(dx + q * 12 + 60, dy + 60); ctx.stroke(); } ctx.restore(); ctx.strokeStyle = '#15161a'; ctx.lineWidth = 2; ctx.strokeRect(dx + 1, dy + 1, lw - 2, lh - 2); ctx.lineWidth = 1; };
        if (horiz) { const lw = (w / 2) * (1 - o); leaf(X, Y, lw, h); leaf(X + w - lw, Y, lw, h); }
        else { const lh = (h / 2) * (1 - o); leaf(X, Y, w, lh); leaf(X, Y + h - lh, w, lh); }
      }
      // the cell's plate
      const px = horiz ? X + w / 2 : k === 1 ? X + w + 4 : X - 4, py = horiz ? Y + h + 6 : Y - 10; ctx.textAlign = 'center'; ctx.font = '700 11px monospace';
      const txt = S.label[k] || 'SCP-███'; ctx.fillStyle = 'rgba(0,0,0,.6)'; const tw = ctx.measureText(txt).width + 8; ctx.fillRect(px - tw / 2, py - 10, tw, 14); ctx.fillStyle = S.label[k] ? '#ff6a6a' : '#e8e8e8'; ctx.fillText(txt, px, py + 1);
    });
    // siren lamps in the hall's corners: they spin red while the alarm sounds
    for (const [x, y] of [[8.5, 11.5], [24.5, 11.5], [8.5, 24.5], [24.5, 24.5]]) { const sx = x * TS + ox, sy = y * TS + oy, on = S.siren > 0;
      ctx.fillStyle = '#20222a'; ctx.beginPath(); ctx.arc(sx, sy, 8, 0, TAU); ctx.fill(); ctx.fillStyle = on ? (Math.sin(T * 20) > 0 ? '#ff2a2a' : '#8a1010') : '#4a1a1a'; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, TAU); ctx.fill();
      if (on) { const an = T * 6; ctx.fillStyle = 'rgba(255,40,40,.16)'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, TS * 7, an, an + 0.5); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, TS * 7, an + Math.PI, an + Math.PI + 0.5); ctx.closePath(); ctx.fill(); } }
  };
  /** The alarm: the screen pulses red while the siren sounds. */
  P.scHud = function (ctx, Wv, Hv) {
    const S = this.area?.site; if (!S || S.siren <= 0) return; const k = Math.max(0, Math.sin(this.t * 9)) * Math.min(1, S.siren);
    ctx.fillStyle = `rgba(200,0,0,${0.22 * k})`; ctx.fillRect(0, 0, Wv, Hv); ctx.strokeStyle = `rgba(255,40,40,${0.7 * k})`; ctx.lineWidth = 10; ctx.strokeRect(5, 5, Wv - 10, Hv - 10); ctx.lineWidth = 1;
  };
}

/* ---------------- the anomalies' items: shared effects list (g.scfx), aged here and drawn over the world ---------------- */
export function installScpFx(Game) {
  const P = Game.prototype;
  /** Add an effect; it belongs to the current area and lasts t seconds (items act on it in their own tick). */
  P.scAdd = function (o) { const q = { ...o, area: this.area, max: o.t }; (this.scfx ||= []).push(q); return q; };
  P.scFxTick = function (dt) { const L = this.scfx; if (!L?.length) return; for (const q of L) q.t -= dt; this.scfx = L.filter((q) => q.area === this.area && q.t > -0.3 && !(q.e && q.e.dead && q.k === 'bar')); };
  P.scFxDraw = function (ctx, ox, oy, TS) {
    const L = this.scfx; if (!L?.length) return; const T = this.t;
    for (const q of L) {
      if (q.t <= 0 || q.area !== this.area) continue; const x = (q.e ? q.e.x : q.x) * TS + ox, y = (q.e ? q.e.y : q.y) * TS + oy, fade = Math.min(1, q.t * 3);
      ctx.globalAlpha = fade;
      if (q.k === 'bar') { ctx.fillStyle = '#e8e8e8'; ctx.fillRect(x - 22, y - 30, 44, 14); ctx.fillStyle = '#050505'; ctx.fillRect(x - 21, y - 29, 42, 12); }
      else if (q.k === 'collar') { ctx.strokeStyle = '#2a2a34'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(x, y - 8, 14, 5, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = Math.sin(T * 12) > 0 ? '#ff3a3a' : '#6a1a1a'; ctx.beginPath(); ctx.arc(x, y - 3, 3, 0, TAU); ctx.fill(); ctx.lineWidth = 1; }
      else if (q.k === 'furn') { // an armchair grown from meat
        ctx.fillStyle = '#5a2020'; ctx.fillRect(x - 13, y - 6, 26, 14); ctx.fillStyle = '#b85a5a'; ctx.fillRect(x - 11, y - 18, 22, 14); ctx.fillRect(x - 15, y - 10, 6, 14); ctx.fillRect(x + 9, y - 10, 6, 14); ctx.fillStyle = '#e8a0a0'; ctx.fillRect(x - 8, y - 15, 16, 3); ctx.fillStyle = '#f0e0d0'; ctx.beginPath(); ctx.arc(x, y - 11, 3, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a0a0a'; ctx.beginPath(); ctx.arc(x, y - 11, 1.4, 0, TAU); ctx.fill(); }
      else if (q.k === 'spring') { const r = q.r * TS; ctx.fillStyle = 'rgba(60,150,220,.35)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(200,240,255,.7)'; ctx.lineWidth = 2; for (let k = 0; k < 2; k++) { const ph = (T * 0.8 + k / 2) % 1; ctx.globalAlpha = fade * (1 - ph); ctx.beginPath(); ctx.ellipse(x, y, r * ph, r * 0.6 * ph, 0, 0, TAU); ctx.stroke(); } ctx.lineWidth = 1; }
      else if (q.k === 'ice') { const r = q.r * TS, k = 1 - q.t / q.max; ctx.fillStyle = `rgba(200,20,40,${0.25 + 0.25 * k})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff5a6a'; for (let j = 0; j < 6; j++) { const a = j * 1.05 + q.x, d = r * 0.55; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d - 8); ctx.lineTo(x + Math.cos(a) * d + 4, y + Math.sin(a) * d); ctx.lineTo(x + Math.cos(a) * d - 4, y + Math.sin(a) * d); ctx.fill(); } }
      else if (q.k === 'zombie') { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 10, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#5a7a3a'; ctx.fillRect(x - 7, y - 10, 14, 18); ctx.fillStyle = '#8ad84a'; ctx.beginPath(); ctx.arc(x, y - 14, 7, 0, TAU); ctx.fill(); ctx.fillRect(x + 6, y - 6 + Math.sin(T * 8) * 2, 9, 4); ctx.fillStyle = '#1a2a0a'; ctx.fillRect(x - 3, y - 16, 2, 2); ctx.fillRect(x + 2, y - 16, 2, 2); }
      else if (q.k === 'planet') { const R = q.R * TS; ctx.strokeStyle = 'rgba(140,180,255,.25)'; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#1a3a8a'; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a7ae8'; ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.fill(); ctx.fillStyle = '#4aa84a'; ctx.beginPath(); ctx.ellipse(x - 3 + Math.sin(T) * 3, y - 2, 6, 4, 0.4, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 10, y - 6 + Math.sin(T * 2) * 2, 14, 2);
        for (let k = 0; k < 3; k++) { const a = q.a + (k * TAU) / 3, mx = x + Math.cos(a) * 1.6 * TS, my = y + Math.sin(a) * 1.6 * TS; ctx.fillStyle = '#c8c8d0'; ctx.beginPath(); ctx.arc(mx, my, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a8a96'; ctx.fillRect(mx - 1, my - 2, 2, 2); }
        ctx.fillStyle = 'rgba(220,230,255,.5)'; ctx.beginPath(); ctx.ellipse(x + Math.cos(T) * 8, y - 20, 12, 5, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  };
}

/* ---------------- the anomalies ---------------- */
export function scpBehaviours(ENEMIES, H) {
  const { bullet, toP } = H, h = SITE.hall;
  const every = (e, k, per, dt) => { e['_' + k] = (e['_' + k] ?? per * 0.5) - dt; if (e['_' + k] <= 0) { e['_' + k] += per; return true; } return false; };
  const inHall = (x, y, m = 1) => x > h.x0 + m && x < h.x1 - m && y > h.y0 + m && y < h.y1 - m;
  const clampHall = (e, m = 1.5) => { e.x = Math.max(h.x0 + m, Math.min(h.x1 - m, e.x)); e.y = Math.max(h.y0 + m, Math.min(h.y1 - m, e.y)); };
  const drift = (g, e, dt, tx, ty, k = 1) => { e.x += (tx - e.x) * Math.min(1, dt * k); e.y += (ty - e.y) * Math.min(1, dt * k); clampHall(e); };
  const ring = (g, e, n, spd, dmg, col, o = {}) => { const off = rand(0, 1); for (let k = 0; k < n; k++) bullet(g, e.x, e.y, off + (k / n) * TAU, spd, dmg, { col, ...o }); };
  const fan = (g, e, n, gap, spd, dmg, col, o = {}) => { const a = toP(g, e); for (let k = 0; k < n; k++) bullet(g, e.x, e.y, a + (k - (n - 1) / 2) * gap, spd, dmg, { col, ...o }); };
  const blast = (g, x, y, r, t, dmg, src, col) => { g.tele?.({ ring: true, x, y, r, t, col }); g.hazard(x, y, r, t, { dmg, src, col: `rgb(${col})` }); };
  /** Shared start: walk out of the cell first, then wake. Returns true while still emerging. */
  const emerge = (g, e, dt) => { const M = e.em; if (!M) return false; M.t += dt; const k = Math.min(1, M.t / 1.4); e.x = M.x0 + (M.x1 - M.x0) * k; e.y = M.y0 + (M.y1 - M.y0) * k; if (k >= 1) e.em = null; return true; };
  const B = (id, fn) => { ENEMIES[id].brain = (g, e, dt, p, d) => { if (emerge(g, e, dt)) return true; e.aggro = true; e.t2 = (e.t2 || 0) + dt; fn(g, e, dt, p, d, e.hp / e.max); return true; };
    ENEMIES[id].onDeath = (g, e) => { for (const q of g.enemies) if (q.mom === e) q.dead = true; g.scDown?.(e); }; };

  // SCP-000 [REDACTED]: black bars. Fans of bars, walls of bars that sweep the room with one gap, and it slips out of sight.
  B('scp000', (g, e, dt, p) => {
    drift(g, e, dt, h.cx + Math.sin(e.t2 * 0.6) * 5, h.cy - 3 + Math.cos(e.t2 * 0.4) * 2, 0.8);
    if (every(e, 'f', 1.3, dt)) fan(g, e, 5, 0.22, 7, 55, '#0a0a0a', { look: 'bar', sz: 1.2 });
    if (every(e, 'sw', 5.5, dt)) { const vert = Math.random() < 0.5, gap = rand(0.25, 0.75); // a wall of bars from one side, with one gap to slip through
      if (vert) { const n = 26, x = Math.random() < 0.5 ? h.x0 + 0.6 : h.x1 - 0.6, dir = x < h.cx ? 0 : Math.PI; for (let k = 0; k < n; k++) { const f = k / (n - 1); if (Math.abs(f - gap) < 0.07) continue; bullet(g, x, h.y0 + 0.5 + f * (h.y1 - h.y0 - 1), dir, 3.6, 60, { col: '#0a0a0a', look: 'bar', sz: 1.2, life: 6 }); } }
      else { const n = 26, y = Math.random() < 0.5 ? h.y0 + 0.6 : h.y1 - 0.6, dir = y < h.cy ? Math.PI / 2 : -Math.PI / 2; for (let k = 0; k < n; k++) { const f = k / (n - 1); if (Math.abs(f - gap) < 0.07) continue; bullet(g, h.x0 + 0.5 + f * (h.x1 - h.x0 - 1), y, dir, 3.6, 60, { col: '#0a0a0a', look: 'bar', sz: 1.2, life: 6 }); } }
      g.text(e.x, e.y - 1.8, '[DATA EXPUNGED]', '#e8e8e8'); }
    if (every(e, 'v', 9, dt)) { g.burst(e.x, e.y, '#000000', 24, 5); const a = rand(0, TAU); e.x = p.x + Math.cos(a) * 6; e.y = p.y + Math.sin(a) * 6; clampHall(e); e._sw = Math.max(e._sw, 1.5); g.burst(e.x, e.y, '#000000', 24, 5); ring(g, e, 16, 4.5, 55, '#0a0a0a', { look: 'bar' }); }
  });
  // SCP-001 The Gate Guardian: a winged figure of light with a flaming sword. Sword sweeps, pillars of light, a spiral of feathers.
  B('scp001', (g, e, dt, p, d, f) => {
    drift(g, e, dt, h.cx + Math.sin(e.t2 * 0.5) * 4, h.y0 + 2.5, 0.6);
    if (every(e, 'sw', 2.4, dt)) { const a = toP(g, e); g.tele?.({ x: e.x, y: e.y, ang: a, len: 7, w: 5, t: 0.5, col: '255,160,60' }); e.swing = { a, t: 0.5 }; }
    if (e.swing) { e.swing.t -= dt; if (e.swing.t <= 0) { for (let k = 0; k < 13; k++) bullet(g, e.x, e.y, e.swing.a + (k - 6) * 0.15, 7.5, 65, { col: '#ff8a2a', sz: 1.1 }); e.swing = null; } }
    if (every(e, 'pl', f < 0.5 ? 3.2 : 4.5, dt)) for (let k = 0; k < 4; k++) { const x = p.x + rand(-3, 3), y = p.y + rand(-3, 3); if (inHall(x, y)) blast(g, x, y, 1.4, 1.1, 75, 'a pillar of light', '255,240,180'); }
    if (every(e, 'fe', 7, dt)) e.feather = 2;
    if (e.feather > 0) { e.feather -= dt; e.fa = (e.fa || 0) + dt * 3; if (every(e, 'fs', 0.1, dt)) for (const o of [0, Math.PI]) bullet(g, e.x, e.y, e.fa + o, 5, 50, { col: '#fff4d0', sz: 0.8 }); }
  });
  // SCP-002 The "Living" Room: a pod of flesh shaped like a little room. It draws you in, spits its furniture and grows flesh.
  B('scp002', (g, e, dt, p, d, f) => {
    drift(g, e, dt, h.cx, h.cy - 3, 0.5);
    if (every(e, 'pull', 6, dt)) { e.pull = 2.2; g.text(e.x, e.y - 1.8, 'it breathes in...', '#ff9a9a'); }
    if (e.pull > 0) { e.pull -= dt; if (d > 1.5) g.moveBody(p, ((e.x - p.x) / d) * 2.6 * dt, ((e.y - p.y) / d) * 2.6 * dt, 0.3); if (g.fx.length < 300 && Math.random() < dt * 30) g.addFx(p.x + rand(-2, 2), p.y + rand(-2, 2), (e.x - p.x) * 1.2, (e.y - p.y) * 1.2, 0.5, '#c86a6a', 4); if (e.pull <= 0) ring(g, e, 22, 4.4, 55, '#d87a7a'); }
    if (every(e, 'fu', 1.5, dt)) fan(g, e, 3, 0.3, 6.5, 65, '#8a5a3a', { look: 'coconut', sz: 1.3 });
    if (every(e, 'gr', f < 0.5 ? 5 : 8, dt)) { const live = g.enemies.filter((q) => q.mom === e && !q.dead).length; for (let k = live; k < 3; k++) { const q = g.spawnEnemy('scpflesh', e.x + rand(-2, 2), e.y + rand(-1, 2)); q.mom = e; q.aggro = true; } }
  });
  // SCP-003 Biological Motherboard: circuit traces of bullets that run in straight lines, data pulses, heat vents when it overclocks.
  B('scp003', (g, e, dt, p, d, f) => {
    drift(g, e, dt, h.cx + Math.sin(e.t2 * 0.3) * 5, h.cy - 2, 0.4);
    if (every(e, 'tr', 0.55, dt)) { e.flip = !e.flip; const o = e.flip ? 0 : Math.PI / 4; for (let k = 0; k < 4; k++) for (const s of [0, 0.08]) bullet(g, e.x, e.y, o + (k * Math.PI) / 2 + s, 6, 50, { col: '#6aff9a', sz: 0.8 }); }
    if (every(e, 'pu', 2.2, dt)) ring(g, e, 18, 3.4, 55, '#2ad86a', { wave: true });
    if (every(e, 'ht', f < 0.5 ? 5 : 7.5, dt)) { g.text(e.x, e.y - 1.8, 'OVERCLOCK', '#ffb04a'); for (let k = 0; k < 6; k++) { const x = rand(h.x0 + 1.5, h.x1 - 1.5), y = rand(h.y0 + 1.5, h.y1 - 1.5); blast(g, x, y, 1.6, 1.2, 70, 'a heat vent', '255,150,60'); } blast(g, p.x, p.y, 1.6, 1.2, 70, 'a heat vent', '255,150,60'); }
  });
  // SCP-004 The 12 Rusting Keys and the Door: keys spiral from the door; when the door opens it swallows you and spits you out elsewhere.
  B('scp004', (g, e, dt, p) => {
    drift(g, e, dt, h.cx, h.y0 + 3, 0.5); e.ka = (e.ka || 0) + dt * 1.2;
    if (every(e, 'k', 0.32, dt)) for (let k = 0; k < 3; k++) bullet(g, e.x, e.y, e.ka + (k * TAU) / 3, 5, 50, { col: '#b8703a', look: 'key', sz: 1 });
    if (every(e, 'f', 1.6, dt)) fan(g, e, 4, 0.18, 8, 60, '#c88a4a', { look: 'key' });
    if (every(e, 'door', 9, dt)) { e.doorT = 1.2; g.tele?.({ ring: true, x: p.x, y: p.y, r: 1.2, t: 1.2, col: '160,100,60' }); e.dTx = p.x; e.dTy = p.y; g.text(e.x, e.y - 1.8, 'the door opens', '#c88a4a'); }
    if (e.doorT > 0) { e.doorT -= dt; if (e.doorT <= 0 && Math.hypot(p.x - e.dTx, p.y - e.dTy) < 1.4) { // through the door: out somewhere else in the room
        g.burst(p.x, p.y, '#3a2a1a', 20, 4); for (let t = 0; t < 30; t++) { const x = rand(h.x0 + 2, h.x1 - 2), y = rand(h.y0 + 2, h.y1 - 2); if (!g.solid(x, y) && Math.hypot(x - e.x, y - e.y) > 5) { p.x = x; p.y = y; break; } } g.burst(p.x, p.y, '#3a2a1a', 20, 4); g.applyStatus('dazed', 1); } }
  });
  // SCP-005 Skeleton Key: it fits every lock. Rings of locks close in around you, and it thrusts itself across the room.
  B('scp005', (g, e, dt, p) => {
    if (e.dash) { const D = e.dash; D.t -= dt; if (D.t > 0.45) return; const nx = e.x + D.vx * dt, ny = e.y + D.vy * dt; if (inHall(nx, ny, 1.2)) { e.x = nx; e.y = ny; } if (every(e, 'tr', 0.05, dt)) for (const s of [-1, 1]) bullet(g, e.x, e.y, Math.atan2(D.vy, D.vx) + s * 1.57, 3, 50, { col: '#e8d8a0', sz: 0.8, life: 3 }); if (D.t <= 0) e.dash = null; return; }
    drift(g, e, dt, p.x + Math.cos(e.t2) * 6, p.y + Math.sin(e.t2) * 6, 0.7);
    if (every(e, 'lk', 3.6, dt)) { const cx = p.x, cy = p.y, n = 18, off = rand(0, 1); g.tele?.({ ring: true, x: cx, y: cy, r: 4.5, t: 0.6, col: '232,216,160' }); for (let k = 0; k < n; k++) { const a = off + (k / n) * TAU; bullet(g, cx + Math.cos(a) * 5, cy + Math.sin(a) * 5, a + Math.PI, 2.8, 55, { col: '#e8d8a0', look: 'key', life: 3.4 }); } }
    if (every(e, 'd', 5, dt)) { const a = toP(g, e); e.dash = { t: 1.05, vx: Math.cos(a) * 15, vy: Math.sin(a) * 15 }; g.tele?.({ x: e.x, y: e.y, ang: a, len: 9, w: 1.8, t: 0.6, col: '232,216,160' }); }
    if (every(e, 'f', 1.2, dt)) fan(g, e, 3, 0.2, 9, 60, '#f0e4b0');
  });
  // SCP-006 Fountain of Youth: it heals while you keep away, throws rings of water and geysers up under you.
  B('scp006', (g, e, dt, p, d) => {
    drift(g, e, dt, h.cx, h.cy - 3, 0.3);
    if (d > 7) { e.hp = Math.min(e.max, e.hp + e.max * 0.02 * dt); if (g.fx.length < 300 && Math.random() < dt * 8) g.addFx(e.x + rand(-1, 1), e.y, 0, -1.5, 0.6, '#9ae8ff', 5); }
    if (every(e, 'w', 1.8, dt)) ring(g, e, 20, 4, 50, '#7ad0ff', { wave: true });
    if (every(e, 'gy', 2.8, dt)) for (let k = 0; k < 3; k++) { const x = p.x + rand(-1.5, 1.5), y = p.y + rand(-1.5, 1.5); if (inHall(x, y)) blast(g, x, y, 1.3, 1, 70, 'a geyser', '120,210,255'); }
    if (every(e, 'sp', 1.1, dt)) fan(g, e, 5, 0.16, 8, 50, '#c8f0ff', { sz: 0.8 });
  });
  // SCP-007 Abdominal Planet: a little world in its belly. Moons in orbit, storm cells, and rain that slows.
  B('scp007', (g, e, dt, p, d, f) => {
    drift(g, e, dt, h.cx + Math.cos(e.t2 * 0.4) * 5, h.cy - 2 + Math.sin(e.t2 * 0.4) * 3, 0.5); e.ma = (e.ma || 0) + dt * 1.7;
    if (every(e, 'm', 0.1, dt)) for (const o of [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3]) bullet(g, e.x, e.y, e.ma + o, 4.4, 45, { col: '#8ab8ff', sz: 0.75 });
    if (every(e, 'st', f < 0.5 ? 2.2 : 3, dt)) for (let k = 0; k < 3; k++) { const x = p.x + rand(-2.5, 2.5), y = p.y + rand(-2.5, 2.5); if (inHall(x, y)) blast(g, x, y, 1.2, 0.9, 70, 'a storm cell', '230,240,255'); }
    if (every(e, 'rn', 7, dt)) { e.rain = 3; g.text(e.x, e.y - 1.8, 'rain', '#9ab8ff'); }
    if (e.rain > 0) { e.rain -= dt; if (d < 7) g.applyStatus('slowed', 0.25); if (g.fx.length < 350) for (let k = 0; k < 3; k++) g.addFx(e.x + rand(-7, 7), e.y + rand(-7, 7), 0, 6, 0.2, '#9ab8ff', 2); }
  });
  // SCP-008 Zombie Plague: a sick spray, a ring of spit, and the infected keep getting back up.
  B('scp008', (g, e, dt, p, d, f) => {
    drift(g, e, dt, p.x + Math.cos(e.t2 * 0.7) * 3, p.y + Math.sin(e.t2 * 0.7) * 3, 0.35);
    if (every(e, 'v', 2.2, dt)) { const a = toP(g, e); for (let k = 0; k < 9; k++) bullet(g, e.x, e.y, a + rand(-0.4, 0.4), rand(4, 7), 50, { col: '#8ad84a', st: 'sick', sz: 0.9 }); }
    if (every(e, 'r', 3, dt)) ring(g, e, 14, 4.2, 55, '#6aa83a');
    if (every(e, 'z', f < 0.5 ? 4.5 : 6, dt)) { const live = g.enemies.filter((q) => q.mom === e && !q.dead).length; for (let k = live; k < 4; k++) { const a = rand(0, TAU), q = g.spawnEnemy('scpzombie', h.cx + Math.cos(a) * 8, h.cy + Math.sin(a) * 7); q.mom = e; q.aggro = true; } }
  });
  // SCP-009 Red Ice: it freezes when warmed and melts when cold, so it swaps between a freezing phase and a boiling one.
  B('scp009', (g, e, dt, p, d, f) => {
    drift(g, e, dt, h.cx + Math.sin(e.t2 * 0.5) * 4, h.cy - 2, 0.4); e.ph = Math.floor(e.t2 / 6) % 2; // 0 = freezing, 1 = boiling
    if (e.ph !== e.lastPh) { e.lastPh = e.ph; g.text(e.x, e.y - 1.8, e.ph ? 'it melts... boiling!' : 'it freezes!', '#ff5a5a'); }
    if (!e.ph) { if (every(e, 's', 1, dt)) { ring(g, e, 12, 5, 55, '#ff3a4a', { look: 'shard' }); fan(g, e, 3, 0.15, 9, 60, '#ff6a7a', { look: 'shard', st: 'slowed' }); } }
    else { if (every(e, 'b', 1.4, dt)) for (let k = 0; k < 4; k++) { const x = p.x + rand(-3, 3), y = p.y + rand(-3, 3); if (inHall(x, y)) blast(g, x, y, 1.4, 1, 65, 'boiling red water', '255,70,70'); } if (every(e, 'w', 2, dt)) ring(g, e, 16, 3.6, 50, '#ff8a8a', { wave: true }); }
  });
  // SCP-010 Collars of Control: the Controller hides behind three collared thralls. Break them, then hit it before it collars more.
  B('scp010', (g, e, dt, p) => {
    drift(g, e, dt, h.cx + Math.sin(e.t2 * 0.4) * 5, h.y0 + 3, 0.5);
    const live = g.enemies.filter((q) => q.mom === e && !q.dead);
    if (!e.collared || (live.length === 0 && every(e, 'c', 9, dt))) { e.collared = true; for (let k = 0; k < 3; k++) { const q = g.spawnEnemy('scppuppet', e.x, e.y + 1); q.mom = e; q.guard = e; q.aggro = true; q.ai = 'escort'; q.er = 3.2; q.ea = (k / 3) * TAU; } g.text(e.x, e.y - 1.8, 'collars engaged', '#c8a0ff'); }
    if (every(e, 'f', 1.6, dt)) fan(g, e, 3, 0.25, 7, 60, '#c8a0ff');
    if (!live.length && every(e, 'r', 2, dt)) ring(g, e, 16, 4.6, 55, '#a87aff');
  });
  // its thralls and growths
  ENEMIES.scppuppet.brain = (g, e, dt, p, d) => { if (every(e, 'f', 1.4, dt) && d < 12) fan(g, e, 2, 0.15, 7.5, 50, '#e0c8ff'); return false; };
  ENEMIES.scpflesh.brain = (g, e, dt, p, d) => { if (every(e, 'f', 2, dt) && d < 9) fan(g, e, 3, 0.3, 5, 45, '#d87a7a'); return false; };
  ENEMIES.scpzombie.brain = (g, e, dt, p, d) => { if (every(e, 'f', 2.4, dt) && d < 7) fan(g, e, 2, 0.2, 5.5, 45, '#8ad84a', { st: 'sick' }); return false; };
}

/* ---------------- art (this game's own) ---------------- */
export const SCP_ART_SIZE = { scp000: [96, 96], scp001: [112, 112], scp002: [104, 88], scp003: [104, 84], scp004: [96, 104], scp005: [104, 72], scp006: [104, 96], scp007: [88, 104], scp008: [88, 100], scp009: [96, 96], scp010: [88, 104], sitedrone: [80, 72] };
export function scpArt(id, fr) {
  const sz = SCP_ART_SIZE[id], c = document.createElement('canvas'); c.width = sz[0]; c.height = sz[1]; const x = c.getContext('2d'), w = sz[0], hh = sz[1];
  const E = (col, cx, cy, rx, ry, r = 0) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, r, 0, TAU); x.fill(); };
  const R = (col, a, b, ww, h2) => { x.fillStyle = col; x.fillRect(a, b, ww, h2); };
  const poly = (col, pts) => { x.fillStyle = col; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  E('rgba(0,0,0,.35)', w / 2, hh - 6, w * 0.36, 6);
  if (id === 'scp000') { // a figure you can't quite see: a pale outline smothered in black redaction bars
    E('#d8d8d8', 48, 26, 12, 14); poly('#d8d8d8', [[30, 40], [66, 40], [72, 84], [24, 84]]); R('#d8d8d8', 28, 82, 14, 8); R('#d8d8d8', 54, 82, 14, 8);
    const bars = [[26, 18, 44, 10], [20, 34, 56, 9], [32, 48, 46, 10], [18, 60, 40, 9], [40, 70, 40, 10], [24, 80, 50, 8]]; bars.forEach(([a, b, ww, h2], k) => R('#050505', a + (k % 2 ? fr * 3 : -fr * 3), b, ww, h2));
    x.fillStyle = '#ff3a3a'; x.font = 'bold 9px monospace'; x.fillText('███', 34 + fr * 2, 54);
  } else if (id === 'scp001') { // a tall winged figure of light holding a flaming sword
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) poly(k % 2 ? '#fff4d0' : '#ffe8a0', [[56, 40], [56 + s * (24 + k * 6), 18 + k * 10 - fr * 3], [56 + s * (18 + k * 5), 32 + k * 10]]);
    E('rgba(255,240,180,.35)', 56, 56, 22, 36); poly('#f8f0e0', [[44, 40], [68, 40], [74, 100], [38, 100]]); E('#fff8e8', 56, 28, 10, 11); E('rgba(255,230,140,.8)', 56, 14, 12, 3);
    E('#ffe8a0', 52, 28, 2, 2); E('#ffe8a0', 60, 28, 2, 2);
    x.save(); x.translate(80, 64); x.rotate(-0.5 + fr * 0.08); R('#8a6a3a', -3, 0, 6, 14); R('#d8b050', -9, -2, 18, 4); poly('#ff8a2a', [[-5, -2], [5, -2], [2, -44], [0, -50], [-2, -44]]); poly('#ffe06a', [[-2, -4], [2, -4], [0, -40]]); x.restore();
  } else if (id === 'scp002') { // a small room grown out of flesh: a meaty dome with a door, a window and veins
    E('#6a2a2a', 52, 50, 46, 34); E('#b85a5a', 52, 48, 42, 30); E('#d87a7a', 46, 38, 26, 14);
    x.strokeStyle = '#7a2030'; x.lineWidth = 2; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(14 + k * 14, 70); x.quadraticCurveTo(20 + k * 12, 50 + fr * 3, 30 + k * 10, 26); x.stroke(); }
    R('#3a1414', 44, 52, 16, 26); E('#e8c8a0', 57, 66, 1.6, 1.6); R('#2a1010', 20, 44, 14, 10); R('#e8a0a0', 22, 46, 4, 6); R('#e8a0a0', 28, 46, 4, 6);
    E('#f0e0d0', 76, 44, 5, 5); E('#1a0a0a', 76, 45, 2.4, 3);
  } else if (id === 'scp003') { // a slab of circuit board grown together with living tissue
    R('#1a3a24', 6, 18, 92, 54); R('#2a5a34', 10, 22, 84, 46); x.strokeStyle = '#6aff9a'; x.lineWidth = 2;
    for (let k = 0; k < 7; k++) { x.beginPath(); x.moveTo(12, 28 + k * 6); x.lineTo(30 + k * 7, 28 + k * 6); x.lineTo(30 + k * 7, 64); x.stroke(); }
    for (let k = 0; k < 4; k++) { E('#c86a6a', 66 + (k % 2) * 16, 34 + Math.floor(k / 2) * 18, 7 + fr, 6 + fr); E('#e89a8a', 64 + (k % 2) * 16, 32 + Math.floor(k / 2) * 18, 3, 2); }
    R('#0a1a10', 40, 40, 14, 14); for (let k = 0; k < 4; k++) R('#c8c8c8', 42 + k * 3, 38, 1, 2); E(fr ? '#6aff9a' : '#2ad86a', 47, 47, 3, 3);
  } else if (id === 'scp004') { // a rusted iron door in its frame, with a ring of keys hanging around it
    R('#3a2a1e', 22, 10, 52, 86); R('#7a4a2a', 26, 14, 44, 80); R('#5a341c', 30, 18, 36, 34); R('#5a341c', 30, 56, 36, 34); E('#c8a060', 62, 56, 3, 3);
    for (let k = 0; k < 6; k++) R(['#8a5a2a', '#a8643a'][k % 2], 28 + (k * 7) % 38, 20 + k * 12, 6, 3);
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + fr * 0.1, kx = 48 + Math.cos(a) * 44, ky = 52 + Math.sin(a) * 46; x.save(); x.translate(kx, ky); x.rotate(a); x.strokeStyle = '#b8703a'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 3, 0, TAU); x.stroke(); R('#b8703a', 3, -1, 8, 2); R('#b8703a', 8, 1, 2, 3); x.restore(); }
  } else if (id === 'scp005') { // an ornate skeleton key, big as a door, floating on its side
    x.save(); x.translate(52, 36 + fr * 2); E('#5a4a20', 0, 0, 0, 0); x.strokeStyle = '#d8c080'; x.lineWidth = 7; x.beginPath(); x.arc(-30, 0, 14, 0, TAU); x.stroke(); x.strokeStyle = '#f0e0a8'; x.lineWidth = 2; x.beginPath(); x.arc(-30, 0, 14, 0, TAU); x.stroke();
    x.strokeStyle = '#d8c080'; x.lineWidth = 3; for (const a of [0, 1.57, 3.14, 4.71]) { x.beginPath(); x.arc(-30 + Math.cos(a) * 7, Math.sin(a) * 7, 4, 0, TAU); x.stroke(); }
    R('#d8c080', -16, -4, 60, 8); R('#f0e0a8', -16, -4, 60, 2); R('#d8c080', 32, 4, 6, 14); R('#d8c080', 40, 4, 4, 10); R('#d8c080', 24, 4, 4, 8); x.restore();
  } else if (id === 'scp006') { // a small spring in a ring of mossy stones, water welling up
    E('#4a5a4a', 52, 64, 46, 22); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; E(k % 2 ? '#6a7a6a' : '#7a8a7a', 52 + Math.cos(a) * 40, 62 + Math.sin(a) * 18, 9, 7); }
    E('#2a7ab8', 52, 62, 32, 13); E('#5ab0e8', 52, 60, 26, 9); E('#c8f0ff', 52, 58, 12, 3 + fr);
    for (let k = 0; k < 5; k++) { const ph = (k / 5 + fr * 0.1) % 1; E('rgba(200,240,255,.8)', 44 + k * 4, 50 - ph * 30, 3 - ph * 1.5, 4 - ph * 2); }
    E('#3a8a3a', 22, 50, 6, 4); E('#3a8a3a', 82, 52, 6, 4);
  } else if (id === 'scp007') { // a man in a long coat, his chest open on a tiny swirling planet
    poly('#3a3a48', [[26, 40], [62, 40], [70, 98], [18, 98]]); E('#e0c0a0', 44, 24, 11, 12); R('#2a2a34', 33, 12, 22, 6); E('#1a1a1a', 40, 25, 1.4, 1.4); E('#1a1a1a', 48, 25, 1.4, 1.4);
    E('#0a0a14', 44, 66, 16, 16); E('#3a7ae8', 44, 66, 12, 12); E('#4aa84a', 40 + fr * 2, 63, 5, 4); E('#4aa84a', 49 - fr, 70, 4, 3); E('rgba(255,255,255,.7)', 44, 60, 9, 2); E('rgba(255,255,255,.5)', 46, 72, 7, 1.5);
    E('#c8c8d0', 64, 52, 2.4, 2.4); E('#c8c8d0', 22, 76, 2, 2);
  } else if (id === 'scp008') { // a patient in a torn hazmat suit, sick green seeping out
    poly('#d8c040', [[26, 34], [62, 34], [68, 92], [20, 92]]); E('#d8c040', 44, 22, 14, 14); E('#3a4a3a', 44, 22, 9, 8); E('#8ad84a', 40, 21, 2, 2); E('#8ad84a', 48, 21, 2, 2);
    E('#6a8a4a', 36, 56, 7, 9); E('#5a7a3a', 54, 74, 6, 7); R('#a89830', 20, 50, 8, 26); R('#a89830', 60, 50, 8, 26); R('#2a2a2a', 26, 88, 14, 8); R('#2a2a2a', 48, 88, 14, 8);
    for (let k = 0; k < 4; k++) E('rgba(138,216,74,.6)', 30 + k * 9, 44 + ((k + fr) % 2) * 6, 2, 3);
  } else if (id === 'scp009') { // a jagged mass of red crystal, faintly steaming
    const sp = [[48, 6], [30, 30], [16, 56], [28, 86], [48, 92], [70, 86], [82, 56], [68, 28]]; poly('#7a0a14', sp); poly('#c81a2a', [[48, 14], [34, 34], [24, 56], [34, 80], [48, 84], [64, 78], [72, 54], [62, 32]]);
    poly('#ff5a6a', [[48, 20], [40, 40], [48, 60], [56, 38]]); poly('#ff9aa8', [[36, 48], [30, 62], [38, 70]]); for (let k = 0; k < 3; k++) E('rgba(255,220,220,.35)', 36 + k * 12, 10 - fr * 4 - k * 2, 5, 3);
  } else if (id === 'scp010') { // the Controller: a figure in a long coat holding a remote, a collar at its own throat
    poly('#2a2a34', [[24, 40], [64, 40], [70, 100], [18, 100]]); E('#d8b898', 44, 24, 11, 12); R('#1a1a20', 34, 32, 20, 5); E('#ff3a3a', 44, 34, 2, 2); E('#1a1a1a', 40, 23, 1.4, 1.4); E('#1a1a1a', 48, 23, 1.4, 1.4);
    R('#d8b898', 64, 58, 8, 6); R('#3a3a44', 66, 48, 10, 16); E(fr ? '#ff3a3a' : '#a01a1a', 71, 52, 2, 2); R('#6a6a78', 68, 58, 6, 2);
  } else { // the Containment Drone: a boxy security robot with a red eye and a siren on top
    R('#3a3c44', 12, 22, 56, 36); R('#5a5e68', 16, 26, 48, 28); R('#e8c02a', 16, 50, 48, 4); E('#1a1a1a', 40, 38, 10, 9); E(fr ? '#ff2a2a' : '#c81a1a', 40, 38, 5, 5); R('#2a2a30', 22, 58, 10, 8); R('#2a2a30', 48, 58, 10, 8);
    E(fr ? '#ff4a4a' : '#8a1a1a', 40, 18, 7, 5); R('#20222a', 34, 18, 12, 4);
  }
  return c;
}
