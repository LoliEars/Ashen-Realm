// Bullet patterns for the Moonlight Village dancers (Sage Genji, Drummer Kaguya, Dancer Miko), Kitsune Umi, and the
// realm's Ethereal Shrine and Alluring Blossom. Every pattern is a tick function fn(g, F, dt) run each frame while it is
// active. F is the fight context: { e (the caster), S (scratch state), cx, cy (arena centre), H (arena half size),
// t (time in the attack), stage (Last Word stage 0-3), dmg, col, look, src, rate (fire-rate multiplier) }.
// Bullets are ordinary enemy shots; their extra movement (m) is run by Game.mlMove in moonlight.js:
//   delay/aim/go  hold still, then (optionally) aim at you and set off at speed go
//   acc/min/max   speed change per second        av   turn rate (rad/s)        ret  reverse after n seconds
//   redir         re-aim at you after n seconds  stop stop after n seconds      orbit { c, r, w, dr, a } circle a point
//   emit          { every, n, spd, look, col, dmg, rot } shed rings              trail { every, life } drop still shots
//   split         { at, n, spread } burst into n shots                         grav  fall downward
//   circ          { at, c, w } start circling c at the current distance after `at` seconds

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;

/* ---------- kit ---------- */
export function sh(g, F, x, y, ang, spd, o = {}) {
  g.bullet(x, y, ang, spd, (o.dmg ?? F.dmg) * (F.mul || 1), { life: o.life ?? 6, col: o.col ?? F.col, look: o.look ?? F.look, sz: o.sz, st: o.st, m: o.m ? { ...o.m, ...(o.m.orbit ? { orbit: { ...o.m.orbit } } : {}) } : null, ghost: true, src: F.src, ap: o.ap, leech: o.leech ?? F.leech });
}
export function ring(g, F, x, y, n, spd, off = 0, o = {}, gaps = null) {
  for (let i = 0; i < n; i++) { if (gaps && gaps.has(i)) continue; const a = off + (i / n) * TAU; sh(g, F, x, y, a, spd, o.m?.orbit ? { ...o, m: { ...o.m, orbit: { ...o.m.orbit, a } } } : o); }
}
export function fan(g, F, x, y, ang, n, spread, spd, o = {}) { for (let i = 0; i < n; i++) sh(g, F, x, y, ang + (n > 1 ? (i / (n - 1) - 0.5) * spread : 0), spd, o); }
/** True once every `per` seconds (first after `first`, default per). Divide per by F.rate to speed patterns up. */
export function every(S, k, per, dt, first) { if (S[k] === undefined) S[k] = first ?? per; S[k] -= dt; if (S[k] <= 0) { S[k] += per; return true; } return false; }
export const aimAt = (g, x, y) => Math.atan2(g.p.y - y, g.p.x - x);
/** A point on an arena edge (0 top, 1 right, 2 bottom, 3 left) at u in [-1, 1] along it, with the inward angle. */
export function edge(F, side, u) {
  const { cx, cy, H } = F;
  return side === 0 ? { x: cx + u * H, y: cy - H, a: Math.PI / 2 } : side === 1 ? { x: cx + H, y: cy + u * H, a: Math.PI } : side === 2 ? { x: cx + u * H, y: cy + H, a: -Math.PI / 2 } : { x: cx - H, y: cy + u * H, a: 0 };
}
/** Move a caster toward (tx, ty) at speed spd. Returns true on arrival. */
export function go(e, tx, ty, spd, dt) { const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 0.05) { e.x = tx; e.y = ty; return true; } const s = Math.min(d, spd * dt); e.x += (dx / d) * s; e.y += (dy / d) * s; return d - s < 0.05; }
/** Keep a caster about `keep` tiles from you. */
export function follow(g, F, dt, keep = 4.5, spd = 3) { const e = F.e, p = g.p, d = Math.hypot(p.x - e.x, p.y - e.y); if (d > keep + 0.5) go(e, p.x, p.y, spd, dt); else if (d < keep - 1) go(e, e.x - (p.x - e.x), e.y - (p.y - e.y), spd * 0.6, dt); clampArena(F); }
export function circle(F, dt, r, w, cx = F.cx, cy = F.cy) { const S = F.S; S.ca = (S.ca ?? Math.atan2(F.e.y - cy, F.e.x - cx)) + w * dt; go(F.e, cx + Math.cos(S.ca) * r, cy + Math.sin(S.ca) * r, 9, dt); }
export function clampArena(F) { const e = F.e, h = F.H - 1; e.x = Math.max(F.cx - h, Math.min(F.cx + h, e.x)); e.y = Math.max(F.cy - h, Math.min(F.cy + h, e.y)); }
/** A line of shots across the arena from one side, with gaps (each gap ~gw tiles wide). */
export function wall(g, F, side, spd, gaps = 2, gw = 2.6, o = {}) {
  const n = Math.round(F.H * 2 / 0.75), holes = []; for (let k = 0; k < gaps; k++) holes.push(rand(-0.8, 0.8));
  for (let i = 0; i <= n; i++) { const u = -1 + (2 * i) / n; if (holes.some((h) => Math.abs(u - h) * F.H < gw / 2)) continue; const P = edge(F, side, u); sh(g, F, P.x, P.y, P.a, spd, { life: (F.H * 2.2) / spd, ...o }); }
}
/** A square of still shots (the arena "border"), refreshed by the caller every period. */
export function border(g, F, h, life, o = {}) {
  const n = Math.ceil((h * 2) / 0.9);
  for (let i = 0; i <= n; i++) { const u = -h + (i * 2 * h) / n; for (const [x, y] of [[F.cx + u, F.cy - h], [F.cx + u, F.cy + h], [F.cx - h, F.cy + u], [F.cx + h, F.cy + u]]) sh(g, F, x, y, 0, 0, { life, ...o }); }
}
/** A circle of still shots of radius r around (x, y). */
export function cage(g, F, x, y, r, life, o = {}) { const n = Math.max(8, Math.round((r * TAU) / 0.9)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; sh(g, F, x + Math.cos(a) * r, y + Math.sin(a) * r, 0, 0, { life, ...o }); } }
/** A shot fired from (x, y) that converges on (tx, ty), arriving after `t` seconds. */
export function conv(g, F, x, y, tx, ty, t, o = {}) { const d = Math.hypot(tx - x, ty - y); sh(g, F, x, y, Math.atan2(ty - y, tx - x), d / t, { life: t, ...o }); }
/** A ring of n shots at radius r around (x, y) that converge on it after `t` seconds (with an optional delay). */
export function inward(g, F, x, y, n, r, t, off = 0, o = {}, delay = 0, gaps = null) {
  for (let i = 0; i < n; i++) { if (gaps && gaps.has(i)) continue; const a = off + (i / n) * TAU, sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r; sh(g, F, sx, sy, a + Math.PI, r / t, { life: t + delay, ...o, m: delay ? { delay, go: r / t, ...(o.m || {}) } : o.m }); }
}
const telegraph = (g, x, y, r, t, col = '255,80,80') => g.tele({ ring: true, x, y, r, t, col });
/** A red-circle AoE: telegraphed for t seconds, then it hits for dmg. */
export const aoe = (g, F, x, y, r = 1.4, t = 1.1, dmg = 70, o = {}) => g.hazard(x, y, r, t, { dmg: dmg * (F.mul || 1), col: o.col || '#ff5a5a', src: F.src, n: o.n, spd: o.spd });
const randIn = (F, pad = 1) => ({ x: F.cx + rand(-F.H + pad, F.H - pad), y: F.cy + rand(-F.H + pad, F.H - pad) });
/** Variation helpers. Every phase gets F.v (variation index) and F.dir (+1 / -1 spin) when it starts; patterns read them
 *  to mirror spins, swap orientations or move safe lanes, so the same named attack has several layouts. */
const dirOf = (F) => F.dir || 1;
const vOf = (F) => F.v || 0;
const gapSet = (n, at, w) => { const s = new Set(); for (let k = 0; k < w; k++) s.add((at + k) % n); return s; };

/* =================================================================== Sage Genji (water) */
const W1 = { col: '#5ab0ff', look: 'bubble' }, TW = { col: '#7ae8ff', look: 'twirl' }, WS = { col: '#9ad8ff', look: 'star' }, WV = { col: '#4a8aff', look: 'wave' }, DR = { col: '#a8d8ff', look: 'drop', dmg: 40 };
const genjiSec = [
  { name: 'Rain of Droplets', fn(g, F, dt) { if (every(F.S, 's0', 0.22 / F.rate, dt)) { const P = edge(F, 0, rand(-1, 1)); sh(g, F, P.x, P.y, Math.PI / 2, 6, { ...DR, life: 4 }); } } },
  { name: 'Downpour', fn(g, F, dt) { if (every(F.S, 's1', 0.9 / F.rate, dt)) { const q = randIn(F); aoe(g, F, q.x, q.y, 1.4, 1.2, 75); } } },
  { name: 'Rising Twirls', fn(g, F, dt) { if (every(F.S, 's2', 2.2 / F.rate, dt)) { const P = edge(F, Math.floor(rand(0, 4)), rand(-0.8, 0.8)); fan(g, F, P.x, P.y, P.a, 6, 1.2, 2, { ...TW, m: { acc: 3, max: 10 } }); } } },
  { name: 'Shard Spreads', fn(g, F, dt) { if (every(F.S, 's3', 2.6 / F.rate, dt)) for (let s = 0; s < 4; s++) { const P = edge(F, s, 0); fan(g, F, P.x, P.y, P.a, 5, 0.9, 6, { col: '#d0f0ff', look: 'spear' }); } } },
  { name: 'Tidal Pincer', fn(g, F, dt) { if (every(F.S, 's4', 1.9 / F.rate, dt)) for (const s of [1, 3]) for (let k = -2; k <= 2; k++) { const P = edge(F, s, k * 0.32 + rand(-0.06, 0.06)); sh(g, F, P.x, P.y, P.a, 4.5, { ...TW, life: 5.5 }); } } },
];
const genjiDmg = [
  { name: 'Bursting Fountain', vars: 2, fn(g, F, dt) { // v0: the Y points at you; v1: an inverted Y (one bubble behind, two flanking)
    const S = F.S, w = dirOf(F); follow(g, F, dt, 5, 3.2);
    if (every(S, 'b', 0.32 / F.rate, dt)) for (let k = 0; k < 2; k++) sh(g, F, F.cx, F.cy, rand(0, TAU), 4, { ...W1, life: 8, m: { circ: { at: 1.3, c: { x: F.cx, y: F.cy }, w: 0.5 * w } } });
    if (every(S, 'c', 0.32 / F.rate, dt, 1.6)) sh(g, F, F.cx, F.cy, rand(0, TAU), 3.2, { ...W1, life: 7, m: { av: 0.6 * w } });
    if (every(S, 'y', 2.4 / F.rate, dt, 1)) { const a = aimAt(g, F.e.x, F.e.y), Y = vOf(F) ? [Math.PI, 1.047, -1.047] : [0, 2.094, -2.094]; for (const o of Y) sh(g, F, F.e.x, F.e.y, a + o, 3.4, { ...W1, sz: 2.2, life: 4, m: { emit: { every: 0.6, n: 4, spd: 4, look: 'twirl', col: '#7ae8ff', rot: 0.4 * w } } }); }
  }, prop: 'fountain' },
  { name: 'Converging Tides', vars: 2, fn(g, F, dt) { // streams come from the left/right walls (v0) or the top/bottom walls (v1)
    const S = F.S, w = dirOf(F); follow(g, F, dt, 6, 2.6);
    if (every(S, 'r', 2.6 / F.rate, dt, 1)) inward(g, F, F.e.x, F.e.y, 16, 6.5, 1.6, rand(0, 1), WS, 0.6);
    if (every(S, 'st', 1.5 / F.rate, dt, 0.5)) { const side = (vOf(F) ? 0 : 1) + (Math.random() < 0.5 ? 0 : 2), P = edge(F, side, rand(-0.8, 0.8)), a = aimAt(g, P.x, P.y), bend = rand(0.35, 0.6) * (Math.random() < 0.5 ? -1 : 1); S.stream = { P, a: a - bend * 1.2, bend, n: 7 }; }
    if (S.stream && every(S, 'sn', 0.09, dt, 0)) { const Q = S.stream; sh(g, F, Q.P.x, Q.P.y, Q.a, 5, { ...TW, m: { av: Q.bend } }); if (--Q.n <= 0) S.stream = null; } // a curving stream of swirls
    if (every(S, 'd', 0.3 / F.rate, dt)) { const P = edge(F, 0, rand(-1, 1)); sh(g, F, P.x, P.y, Math.PI / 2, 6, DR); }
  } },
  { name: 'Foaming Pools', vars: 2, fn(g, F, dt) { // the pools and Genji spin one way or the other; Genji himself never attacks
    const S = F.S, w = dirOf(F); circle(F, dt, 9, 0.5 * w); S.rot = (S.rot || 0) + 0.7 * dt * w;
    if (every(S, 'p', 0.3 / F.rate, dt)) for (let k = 0; k < 3; k++) { const a = S.rot + (k / 3) * TAU, x = F.cx + Math.cos(a) * 3, y = F.cy + Math.sin(a) * 3; F.props.push({ k: 'pool', x, y }); sh(g, F, x, y, a + 0.6 * w, 4, W1); }
    if (every(S, 't', 2.6 / F.rate, dt, 0.8)) for (const [r, n] of [[10.5, 8], [7, 6]]) for (let k = 0; k < n; k++) { const a = (k / n) * TAU + r, x = F.cx + Math.cos(a) * r, y = F.cy + Math.sin(a) * r; F.props.push({ k: 'turret', x, y }); sh(g, F, x, y, a + Math.PI + rand(-0.7, 0.7), 2.2, { ...WS, life: 8 }); }
  } },
  { name: 'Surging Rapids', vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); circle(F, dt, 8, 0.45 * w);
    if (every(S, 'a', 1.1 / F.rate, dt)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 3, 0.5, 9, { col: '#5ab0ff', look: 'bolt' });
    S.sp = (S.sp || 0) + 1.9 * dt * w; if (every(S, 'b', 0.13 / F.rate, dt)) for (let k = 0; k < 3; k++) sh(g, F, F.cx, F.cy, S.sp + (k / 3) * TAU, 5, TW);
    if (every(S, 'c', 2.2 / F.rate, dt)) ring(g, F, F.cx, F.cy, 14, 3.5, rand(0, 1), { ...W1, sz: 0.8 });
  }, prop: 'bubble' },
  { name: 'Crashing Waves', fn(g, F, dt) {
    const S = F.S, pts = [[0, -8], [8, 0], [0, 8], [-8, 0]]; S.to ??= 0;
    if (!S.moving && every(S, 'm', 3.6 / F.rate, dt, 0.5)) { S.to = Math.floor(rand(0, 4)); S.moving = true; }
    if (S.moving && go(F.e, F.cx + pts[S.to][0], F.cy + pts[S.to][1], 8, dt)) { S.moving = false; S.walls = 3; S.wt = 0; }
    if (S.walls > 0 && every(S, 'w', 0.65, dt, 0)) { S.walls--; wall(g, F, (S.to + 2) % 4, 5, 2, 2.6, { col: '#4a8aff', look: 'wave' }); }
    if (every(S, 'v', 0.35 / F.rate, dt)) { const P = edge(F, S.to, rand(-1, 1)); sh(g, F, P.x, P.y, P.a + rand(-0.3, 0.3), 4, WV); }
  } },
];
const genjiDan = [
  { name: 'Downpour on the Barren Fields', lantern: 'center', vars: 2, fn(g, F, dt) { // the diamond is walked either way round; the diagonal walls sweep from one pair of corners or the other
    const S = F.S, w = dirOf(F), pts = [[0, -7], [7, 0], [0, 7], [-7, 0]]; S.k ??= 0;
    if (go(F.e, F.cx + pts[S.k][0], F.cy + pts[S.k][1], 4, dt)) S.k = (S.k + w + 4) % 4;
    if (every(S, 'tr', 0.35, dt)) sh(g, F, F.e.x, F.e.y, 0, 0, { ...TW, life: 3.2 });
    if (every(S, 'aoe', 0.4 / F.rate, dt)) { const q = randIn(F); aoe(g, F, q.x, q.y, 1.3, 1.2, 70); }
    S.tc = (S.tc || 0) + dt; const blue = (S.tc % 3.2) > 2.4; for (const [dx, dy] of [[0, -10], [10, 0], [0, 10], [-10, 0]]) F.props.push({ k: 'turret', x: F.cx + dx, y: F.cy + dy, blue });
    if (every(S, 'tur', 3.2 / F.rate, dt, 3.2)) for (const [dx, dy] of [[0, -10], [10, 0], [0, 10], [-10, 0]]) ring(g, F, F.cx + dx, F.cy + dy, 14, 2.4, rand(0, 1), { col: '#5a9aff', look: 'spear', life: 7 });
    if (every(S, 'diag', 4.2 / F.rate, dt, 2.5)) { const d = vOf(F) ? pick([2.356, 5.498]) : pick([0.785, 3.927]), nx = -Math.sin(d), ny = Math.cos(d), ox = F.cx - Math.cos(d) * F.H * 1.4, oy = F.cy - Math.sin(d) * F.H * 1.4, gap = rand(-6, 6);
      for (let u = -16; u <= 16; u += 0.8) { if (Math.abs(u - gap) < 1.5 || Math.abs(u - gap - 9) < 1.4) continue; sh(g, F, ox + nx * u, oy + ny * u, d, 4, { col: '#4a8aff', look: 'wave', life: 8 }); } }
  } },
  { name: 'Unyielding Water on Stone', lantern: 'cw', vars: 2, fn(g, F, dt) { // v0 opens with a horizontal sweep, v1 with a vertical one
    const S = F.S; circle(F, dt, 8, 0.4);
    if (every(S, 'r', 0.95 / F.rate, dt)) { S.gi = ((S.gi || 0) + 2) % 20; ring(g, F, F.e.x, F.e.y, 20, 4, 0, WV, gapSet(20, S.gi, 3)); }
    if (every(S, 'rev', 4 / F.rate, dt, 2)) for (const dy of [-8, 8]) { F.props.push({ k: 'warn', x: F.cx, y: F.cy + dy }); telegraph(g, F.cx, F.cy + dy, 2, 1); ring(g, F, F.cx, F.cy + dy, 10, 0, 0, { ...WS, life: 6, m: { delay: 1, orbit: { c: { x: F.cx, y: F.cy + dy }, r: 0.5, w: 1.1, dr: 1.4 } } }); }
    if (every(S, 'sw', 3 / F.rate, dt, 1)) { S.hz = S.hz === undefined ? !vOf(F) : !S.hz; const side = S.hz ? 3 : 0; for (let k = 0; k < 12; k++) { const P = edge(F, side, -1 + k / 5.5); sh(g, F, P.x, P.y, P.a, 5, { ...TW, m: { delay: k * 0.08, go: 5 } }); } }
  } },
  { name: 'Torrent of Memories', lantern: 'cw', vars: 2, fn(g, F, dt) {
    // updated: sparser whirlpools and outer bubbles, more frequent shotguns, and an anti-safespot ring on anyone who stands still
    const S = F.S, w = dirOf(F), p = g.p, h = Math.max(7.5, F.H - F.t * 0.25); follow(g, F, dt, 4, 2); const e = F.e; e.x = Math.max(F.cx - h + 1, Math.min(F.cx + h - 1, e.x)); e.y = Math.max(F.cy - h + 1, Math.min(F.cy + h - 1, e.y));
    if (every(S, 'b', 0.5, dt, 0)) border(g, F, h, 0.55, { col: '#4a8aff', look: 'bubble', sz: 0.8, dmg: 55 });
    if (every(S, 'cl', 3.4 / F.rate, dt, 1.4)) for (let k = 0; k < 2; k++) { const q = { x: F.cx + rand(-h + 2, h - 2), y: F.cy + rand(-h + 2, h - 2) }; telegraph(g, q.x, q.y, 2.4, 0.9, '90,180,255'); const at = Math.floor(rand(0, 12)); ring(g, F, q.x, q.y, 12, 0, 0, { ...WV, life: 4, m: { delay: 0.9, orbit: { c: q, r: 0.3, w: 0.9 * (k ? w : -w), dr: 1.6 } } }, new Set([at, (at + 6) % 12])); }
    if (every(S, 'bb', 0.8 / F.rate, dt)) { const P = edge(F, Math.floor(rand(0, 4)), rand(-1, 1)); sh(g, F, P.x, P.y, P.a + rand(-0.5, 0.5), 3, { ...W1, sz: 0.7, dmg: 35 }); }
    if (every(S, 'or', 1.5, dt, 0)) ring(g, F, e.x, e.y, 8, 0, 0, { ...W1, sz: 0.8, life: 1.5, m: { orbit: { c: e, r: 1.8, w: 2 * w } } });
    if (every(S, 'sg', 1.0 / F.rate, dt)) fan(g, F, e.x, e.y, aimAt(g, e.x, e.y), 7, 0.6, 8, { col: '#5ab0ff', look: 'bolt' });
    S.still = Math.hypot(p.x - (S.px ?? p.x), p.y - (S.py ?? p.y)) < 1.4 ? (S.still || 0) + dt : 0; if (!S.still) { S.px = p.x; S.py = p.y; }
    if (S.still > 2.5) { S.still = 0; S.px = undefined; telegraph(g, p.x, p.y, 2.2, 0.8, '90,180,255'); inward(g, F, p.x, p.y, 12, 3.2, 1.1, rand(0, 1), { ...W1, sz: 0.8 }, 0.8); } // anti-safespot
  } },
];
const genjiLW = { name: 'Last Word ~ Tears in the Rain', lantern: 'sway', fn(g, F, dt) {
  const S = F.S, st = F.stage, r = st >= 3 ? 1.6 : 1; S.dx ??= 1; if (go(F.e, F.cx + S.dx * 8, F.cy - 9, 3, dt)) S.dx *= -1;
  const gapY = F.cy + Math.sin(F.t * 0.35) * 5;
  if (every(S, 'sea', 0.26 / r, dt)) for (let y = F.cy - F.H; y <= F.cy + F.H; y += 0.85) { if (Math.abs(y - gapY) < 2.3) continue; sh(g, F, F.cx - F.H, y, 0, 5.5, { col: '#4a7aff', look: 'bubble', sz: 0.8, life: 4.6, dmg: 55 }); }
  if (every(S, 'gw', 0.8 / r, dt)) sh(g, F, F.cx - F.H, gapY + rand(-1.2, 1.2), 0, 7, WV);
  if (every(S, 'drop', 0.14 / r, dt)) { const P = edge(F, 0, rand(-1, 1)); sh(g, F, P.x, P.y, Math.PI / 2, 6.5, DR); }
  if (st >= 1 && every(S, 'w', 2 / r, dt)) ring(g, F, F.e.x, F.e.y, 16, 2.6, rand(0, 1), WV);
  if (st >= 2 && every(S, 'bb', 1.3 / r, dt)) ring(g, F, F.e.x, F.e.y, 20, 3.4, rand(0, 1), { ...W1, sz: 0.8 });
} };

/* =================================================================== Drummer Kaguya (lightning and drums) */
const BO = { col: '#ffe24a', look: 'bolt' }, WH = { col: '#ffd84a', look: 'wheel' }, SW = { col: '#fff8e0', look: 'wave' }, AR = { col: '#ffd030', look: 'arrow' }, LO = { col: '#ffe880', look: 'orb' };
const kaguyaSec = [
  { name: 'Thunder Rings', fn(g, F, dt) { if (every(F.S, 's0', 3.2 / F.rate, dt, 1.5)) { telegraph(g, F.cx, F.cy, F.H, 0.8, '255,220,90'); inward(g, F, F.cx, F.cy, 24, F.H, 2.6, rand(0, 1), LO, 0.8); } } },
  { name: 'Rolling Thunder', fn(g, F, dt) { if (every(F.S, 's1', 3.2 / F.rate, dt, 1)) { const hz = Math.random() < 0.5, c = rand(-F.H + 2, F.H - 2); for (let k = 0; k < 12; k++) { const u = -F.H + 1 + k * ((F.H * 2 - 2) / 11); aoe(g, F, hz ? F.cx + u : F.cx + c, hz ? F.cy + c : F.cy + u, 1.2, 0.8 + k * 0.12, 65, { col: '#ffe24a' }); } } } },
  { name: 'Drum Cross', fn(g, F, dt) { if (every(F.S, 's2', 2.6 / F.rate, dt, 1)) { const q = randIn(F, 2); telegraph(g, q.x, q.y, 1.4, 1.2, '255,200,80'); for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) sh(g, F, q.x, q.y, (k * Math.PI) / 2, 4 + j * 1.2, { ...SW, m: { delay: 1.2, go: 4 + j * 1.2 } }); } } },
  { name: 'Drum Burst', fn(g, F, dt) { if (every(F.S, 's3', 3 / F.rate, dt, 1)) { const q = randIn(F, 2); telegraph(g, q.x, q.y, 1.6, 1.2, '255,200,80'); ring(g, F, q.x, q.y, 12, 4, 0, { ...SW, m: { delay: 1.2, go: 4 } }); ring(g, F, q.x, q.y, 12, 2.6, 0.26, { ...BO, m: { delay: 1.2, go: 2.6 } }); } } },
  { name: 'Wheels of Static', fn(g, F, dt) { if (every(F.S, 's4', 2.2 / F.rate, dt)) { const P = edge(F, Math.floor(rand(0, 4)), rand(-0.8, 0.8)); sh(g, F, P.x, P.y, P.a + rand(-0.3, 0.3), 2.4, { ...WH, sz: 1.4, life: 10, m: { trail: { every: 0.3, life: 2.2, look: 'orb', col: '#ffe880' } } }); } } },
];
const kaguyaDmg = [
  { name: 'Sonic Projection', vars: 2, fn(g, F, dt) { // v0 seals the top and bottom, v1 the left and right
    const S = F.S, w = dirOf(F), vert = vOf(F); circle(F, dt, 4, 0.6 * w);
    if (every(S, 'seal', 0.6, dt, 0)) for (let u = -F.H; u <= F.H; u += 1) for (const s of [-1, 1]) sh(g, F, vert ? F.cx + s * (F.H - 0.5) : F.cx + u, vert ? F.cy + u : F.cy + s * (F.H - 0.5), 0, 0, { ...WH, life: 0.65, dmg: 60 });
    if (every(S, 'r', 1.5 / F.rate, dt)) ring(g, F, F.e.x, F.e.y, 16, 4.2, rand(0, 1), SW);
    if (every(S, 'ah', 2.3 / F.rate, dt, 1)) for (let k = 0; k < 6; k++) { const P = edge(F, vert ? [0, 2][k % 2] : [1, 3][k % 2], rand(-0.9, 0.9)); conv(g, F, P.x, P.y, F.e.x, F.e.y, 2.6, AR); }
  } },
  { name: 'Unfaltering Drums', vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); circle(F, dt, 1.4, 1.4 * w); S.d = (S.d || 0) + 0.3 * dt * w;
    if (every(S, 'p', 0.8 / F.rate, dt)) { S.q = (S.q || 0) + 0.35 * w; for (let k = 0; k < 4; k++) for (const o of [-0.1, 0.1]) sh(g, F, F.e.x, F.e.y, S.q + (k * Math.PI) / 2 + o, 4.6, SW); }
    for (let k = 0; k < 3; k++) { const a = S.d + (k / 3) * TAU, x = F.cx + Math.cos(a) * 9.5, y = F.cy + Math.sin(a) * 9.5; F.props.push({ k: 'drum', x, y });
      if (every(S, 'o' + k, 1.4 / F.rate, dt, 0.5 + k * 0.3)) fan(g, F, x, y, a, 5, 0.9, 5, BO);
      if (every(S, 'i' + k, 1 / F.rate, dt, 0.2 + k * 0.3)) fan(g, F, x, y, a + Math.PI, 2, 0.2, 4, BO); }
  } },
  { name: 'Thunder Dome', vars: 2, fn(g, F, dt) { // the domes' gaps drift one way or the other
    const S = F.S, w = dirOf(F); if (!S.wt || go(F.e, S.wt.x, S.wt.y, 2, dt)) S.wt = { x: F.cx + rand(-4, 4), y: F.cy + rand(-4, 4) };
    if (every(S, 'a', 0.7 / F.rate, dt)) { S.q = (S.q || 0) + 0.4 * w; for (let k = 0; k < 3; k++) sh(g, F, F.e.x, F.e.y, S.q + (k / 3) * TAU, 6, AR); }
    if (every(S, 'dome', 3.6 / F.rate, dt, 1)) { const at = Math.floor(rand(0, 26)); inward(g, F, F.e.x, F.e.y, 26, 11, 4, 0, { ...WH, m: { av: 0.25 * w } }, 0, new Set([at, at + 1, (at + 13) % 26, (at + 14) % 26])); }
  } },
  { name: 'Lightning Rod', vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); go(F.e, F.cx, F.cy - 2, 3, dt);
    if (every(S, 'cage', 0.6, dt, 0)) cage(g, F, F.cx, F.cy, 8.5, 0.65, { ...WH, dmg: 60 });
    if (every(S, 'a', 0.8 / F.rate, dt)) { S.q = (S.q || 0) + 0.5 * w; for (let k = 0; k < 3; k++) sh(g, F, F.e.x, F.e.y, S.q + (k / 3) * TAU, 5.5, AR); }
    if (every(S, 'b', 1.8 / F.rate, dt, 1)) { const a0 = rand(0, TAU); for (let k = 0; k < 3; k++) { const a = a0 + (k / 3) * TAU; conv(g, F, F.cx + Math.cos(a) * 8, F.cy + Math.sin(a) * 8, F.cx, F.cy, 2, BO); } }
    if (every(S, 'v', 2.6 / F.rate, dt, 1.4)) for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU + rand(0, 1), x = F.cx + Math.cos(a) * 8.2, y = F.cy + Math.sin(a) * 8.2; fan(g, F, x, y, a + Math.PI, 2, 0.7, 5, BO); fan(g, F, x, y, a + Math.PI, 2, 0.35, 4.4, BO); }
  } },
  { name: 'Static Circuit', vars: 2, fn(g, F, dt) { // v0: horizontal streams with a vertical barrage; v1: turned 90 degrees
    const S = F.S, vert = vOf(F); S.dx ??= 1; if (go(F.e, vert ? F.cx : F.cx + S.dx * 6, vert ? F.cy + S.dx * 6 : F.cy, 2.5, dt)) S.dx *= -1;
    if (every(S, 'st', 0.16, dt)) for (const d of [-7, 0, 7]) { if (vert) sh(g, F, F.cx + d, F.cy - F.H, Math.PI / 2, 6, { ...LO, life: 4, m: { split: { at: 1.6, n: 2, spread: 0.55 } } }); else sh(g, F, F.cx - F.H, F.cy + d, 0, 6, { ...LO, life: 4, m: { split: { at: 1.6, n: 2, spread: 0.55 } } }); }
    if (every(S, 'bar', 0.15 / F.rate, dt)) { const s = Math.random() < 0.5, P = edge(F, vert ? (s ? 1 : 3) : (s ? 0 : 2), rand(-1, 1)); sh(g, F, P.x, P.y, P.a, 4.5, BO); }
  } },
];
const kaguyaDan = [
  { name: 'Chorus of Thundering Drums', lantern: 'cw', vars: 2, fn(g, F, dt) {
    // updated: the three drums orbit OUTSIDE the triangle; they explode less often but much more densely, right where they stand
    const S = F.S, w = dirOf(F); go(F.e, F.cx, F.cy, 4, dt); S.d = (S.d || 0) + 0.22 * dt * w;
    if (every(S, 'p', 0.6 / F.rate, dt)) { S.q = (S.q || 0) + 0.3 * w; for (let k = 0; k < 4; k++) for (const o of [-0.08, 0.08]) sh(g, F, F.e.x, F.e.y, S.q + (k * Math.PI) / 2 + o, 4.4, SW); }
    const drums = [0, 1, 2].map((k) => { const a = S.d + (k / 3) * TAU; return { x: F.cx + Math.cos(a) * (F.H - 0.8), y: F.cy + Math.sin(a) * (F.H - 0.8), a }; });
    S.boom ??= 0; S.bt = (S.bt ?? 2.2) - dt;
    drums.forEach((q, k) => F.props.push({ k: 'drum', x: q.x, y: q.y, hot: k === S.boom && S.bt < 0.9 }));
    if (S.bt < 0.9 && !S.told) { S.told = true; const q = drums[S.boom]; telegraph(g, q.x, q.y, 3.2, 0.9, '255,220,90'); }
    if (S.bt <= 0) { const q = drums[S.boom]; S.told = false; S.bt = 3.4 / F.rate; S.boom = (S.boom + 1) % 3; // drums burst one after another (estimate: every 3.4s)
      ring(g, F, q.x, q.y, 28, 3.4, rand(0, 1), { col: '#ffd84a', look: 'wave', sz: 0.8, life: 5 }); ring(g, F, q.x, q.y, 14, 2.2, rand(0, 1), { ...BO, life: 6 }); g.shake = Math.max(g.shake || 0, 0.15); }
    if (every(S, 'tri', 8, dt, 0)) { S.ori = rand(0, TAU); S.triT = 1.2; }
    if (S.triT > 0) { S.triT -= dt; if (S.triT <= 0) S.triOn = true; }
    if (S.triOn && every(S, 'tw', 0.5, dt, 0)) for (let k = 0; k < 3; k++) { const a0 = S.ori + (k / 3) * TAU, a1 = S.ori + ((k + 1) / 3) * TAU, R = F.H * 1.05; for (let u = 0; u <= 1; u += 0.05) sh(g, F, F.cx + Math.cos(a0) * R * (1 - u) + Math.cos(a1) * R * u, F.cy + Math.sin(a0) * R * (1 - u) + Math.sin(a1) * R * u, 0, 0, { ...BO, life: 0.55 }); }
    if (S.triT > 0) for (let k = 0; k < 3; k++) F.props.push({ k: 'warn', x: F.cx + Math.cos(S.ori + (k / 3) * TAU) * 6, y: F.cy + Math.sin(S.ori + (k / 3) * TAU) * 6 });
    if (S.triOn && every(S, 'out', 1.6 / F.rate, dt, 1)) { const k = Math.floor(rand(0, 3)), a0 = S.ori + (k / 3) * TAU, a1 = S.ori + ((k + 1) / 3) * TAU, mx = (Math.cos(a0) + Math.cos(a1)) / 2, my = (Math.sin(a0) + Math.sin(a1)) / 2, R = F.H * 1.4; // lightning from outside, shaped to the current triangle
      for (let u = 0.1; u <= 0.9; u += 0.2) sh(g, F, F.cx + (Math.cos(a0) * (1 - u) + Math.cos(a1) * u) * R, F.cy + (Math.sin(a0) * (1 - u) + Math.sin(a1) * u) * R, Math.atan2(-my, -mx), 4.5, { ...BO, life: 4 }); }
  } },
  { name: 'As the Sky Falls', lantern: 'top', fn(g, F, dt) {
    const S = F.S; go(F.e, F.cx, F.cy - 2, 4, dt); F.seal = { x0: F.cx - F.H, x1: F.cx + F.H, y0: F.cy + 1.5, y1: F.cy + F.H };
    if (every(S, 'w', 1.7 / F.rate, dt, 1)) wall(g, F, 0, 4.2, Math.random() < 0.5 ? 1 : 2, 3, { ...BO, life: 4 });
    if (every(S, 'o', 0.55 / F.rate, dt)) { const s = Math.random() < 0.5 ? 1 : 3, P = edge(F, s, rand(-1, 0.1)); sh(g, F, P.x, P.y, P.a + rand(-0.2, 0.2), 4, LO); }
    if (every(S, 'sw', 0.35, dt)) { S.sx = (S.sx ?? -1) + (S.sd || 1) * 0.12; if (Math.abs(S.sx) > 1) { S.sd = -(S.sd || 1); S.sx = Math.sign(S.sx); } aoe(g, F, F.cx + S.sx * F.H * 0.9, F.cy - rand(1, F.H - 1), 1.2, 0.9, 65, { col: '#ffe24a' }); }
  } },
  { name: 'Rhythm of an Empty Heart', lantern: 'inner', fn(g, F, dt) {
    const S = F.S, pts = [[0, -7], [7, 0], [0, 7], [-7, 0]]; S.k ??= 0;
    if (every(S, 'cage', 0.6, dt, 0)) cage(g, F, F.cx, F.cy, F.H - 0.3, 0.65, { ...LO, dmg: 60 });
    if (go(F.e, F.cx + pts[S.k][0], F.cy + pts[S.k][1], 7, dt)) { if (!S.st) { S.st = true; ring(g, F, F.e.x, F.e.y, 18, 3.4, rand(0, 1), { ...SW, m: { av: 0.7 } }); S.wait = 1.1; } S.wait -= dt; if (S.wait <= 0) { S.k = (S.k + 1) % 4; S.st = false; } }
    if (every(S, 'g', 2.6 / F.rate, dt, 1)) { S.gv = !S.gv; for (let k = -3; k <= 3; k++) { const P = edge(F, S.gv ? 0 : 3, k / 3.4); sh(g, F, P.x, P.y, P.a, 5, BO); } }
    if (every(S, 'sn', 3.4 / F.rate, dt, 2)) { const hz = Math.random() < 0.5, c = rand(-6, 6); for (let k = 0; k < 10; k++) aoe(g, F, hz ? F.cx - 9 + k * 2 : F.cx + c, hz ? F.cy + c : F.cy - 9 + k * 2, 1.1, 0.7 + k * 0.1, 65, { col: '#ffe24a' }); }
  } },
];
const kaguyaLW = { name: 'Last Word ~ Light within the Storm', lantern: 'ccwslow', fn(g, F, dt) {
  const S = F.S, st = F.stage, r = st >= 3 ? 1.6 : 1; S.d = (S.d || 0) + 0.25 * dt;
  if (every(S, 'cage', 0.6, dt, 0)) cage(g, F, F.cx, F.cy, F.H - 0.3, 0.65, { ...LO, dmg: 60 });
  const drums = [0, 1, 2].map((k) => ({ x: F.cx + Math.cos(S.d + (k / 3) * TAU) * 5, y: F.cy + Math.sin(S.d + (k / 3) * TAU) * 5 })); drums.forEach((q) => F.props.push({ k: 'drum', ...q }));
  S.di ??= 0; const D = drums[S.di];
  if (S.play > 0) { S.play -= dt; F.e.x = D.x; F.e.y = D.y - 1; F.playing = true; if (S.play <= 0) S.di = (S.di + 1) % 3; }
  else if (go(F.e, D.x, D.y - 1, 6, dt)) { S.play = 1.3 / r; const X = Math.random() < 0.5, pts = []; for (let k = -2; k <= 2; k++) pts.push(X ? [k * 3.5, k * 3.5] : [k * 3.5, 0], X ? [k * 3.5, -k * 3.5] : [0, k * 3.5]);
    for (const [dx, dy] of pts) { const x = F.cx + dx, y = F.cy + dy; aoe(g, F, x, y, 1.2, 1, 70, { col: '#ffe24a' }); for (let k = 0; k < 4; k++) sh(g, F, x, y, (X ? Math.PI / 4 : 0) + (k * Math.PI) / 2, 4.2, { ...BO, m: { delay: 1, go: 4.2 } }); }
    if (st >= 1) for (let j = 0; j < (st >= 2 ? 3 : 2); j++) ring(g, F, F.e.x, F.e.y, 16, 2.6 + j * 0.8, j * 0.2, SW); }
  if (every(S, 'b', 2 / r, dt, 1)) for (let s = 0; s < 4; s++) { const P = edge(F, s, rand(-0.6, 0.6)); fan(g, F, P.x, P.y, P.a, 3, 0.6, 3.6, LO); }
} };

/* =================================================================== Dancer Miko (petals and leaves) */
const PE = { col: '#ff9ad0', look: 'petal' }, LF = { col: '#b07aff', look: 'leaf' }, FL = { col: '#ff7ab8', look: 'flower' }, SU = { col: '#ffd0f0', look: 'shuriken' }, SP = { col: '#d8b8ff', look: 'spear' };
const mikoSec = [
  { name: 'Cursing Leaves', fn(g, F, dt) { if (every(F.S, 's0', 1.6 / F.rate, dt)) for (let k = 0; k < 3; k++) { const P = edge(F, Math.floor(rand(0, 4)), rand(-0.9, 0.9)); sh(g, F, P.x, P.y, P.a, 4, { ...LF, st: ['cursed', 3], m: { redir: 1.6, redirSpd: 6 } }); } } },
  { name: 'Sickening Leaves', fn(g, F, dt) { if (every(F.S, 's1', 2.4 / F.rate, dt)) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = F.cx + sx * F.H, y = F.cy + sy * F.H; fan(g, F, x, y, Math.atan2(-sy, -sx), 4, 0.7, 4.5, { col: '#7bdc4a', look: 'leaf', st: ['sick', 3] }); } } },
  { name: 'Shuriken Bloom', fn(g, F, dt) { if (every(F.S, 's2', 2.2 / F.rate, dt)) { const [sx, sy] = pick([[-1, -1], [1, -1], [1, 1], [-1, 1]]), x = F.cx + sx * F.H, y = F.cy + sy * F.H; fan(g, F, x, y, Math.atan2(-sy, -sx), 7, 1.2, 5.5, SU); } } },
  { name: 'Slowing Spiral', fn(g, F, dt) { F.S.ss = (F.S.ss || 0) + 0.5 * dt; if (every(F.S, 's3', 0.18 / F.rate, dt)) { const a = F.S.ss * 3; sh(g, F, F.cx + Math.cos(a) * F.H, F.cy + Math.sin(a) * F.H, a + Math.PI + 0.4, 3.2, { ...PE, st: ['slowed', 2], life: 5 }); } } },
  { name: 'Wandering Blossoms', fn(g, F, dt) { F.S.wb = (F.S.wb || 0) + 0.35 * dt; for (let k = 0; k < 3; k++) { const a = F.S.wb + (k / 3) * TAU, x = F.cx + Math.cos(a) * 8, y = F.cy + Math.sin(a) * 8; F.props.push({ k: 'flower', x, y }); if (every(F.S, 'wf' + k, 2.6 / F.rate, dt, 1 + k * 0.6)) ring(g, F, x, y, 8, 3, a, { ...LF, st: ['cursed', 2] }); } } },
];
const corners = (F) => { F.corners = 3.2; };
const mikoDmg = [
  { name: 'Youthful Spring', vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); corners(F); circle(F, dt, 7.5, 0.5 * w); F.props.push({ k: 'flower', x: F.cx, y: F.cy, big: 1 }); S.sp = (S.sp || 0) + 0.9 * dt * w;
    if (every(S, 'c', 0.26 / F.rate, dt)) for (let k = 0; k < 5; k++) sh(g, F, F.cx, F.cy, S.sp + (k / 5) * TAU, 3.6, PE);
    if (every(S, 'l', 0.9 / F.rate, dt)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 2, 0.3, 7, LF);
    if (every(S, 't', 0.3, dt)) { const a = Math.atan2(F.e.y - F.cy, F.e.x - F.cx); sh(g, F, F.e.x, F.e.y, a, 0, { ...PE, life: 4, m: { delay: 1.3, go: 0.5, acc: 4, max: 7 } }); }
  } },
  { name: 'Falling Petals', vars: 2, fn(g, F, dt) {
    // updated: her shotgun starts slightly IN FRONT of her, so hugging her is not safe
    const S = F.S; corners(F); follow(g, F, dt, 4, 2.8);
    if (every(S, 'r', 0.5 / F.rate, dt)) { S.side = !S.side; const P = edge(F, 0, S.side ? rand(-1, 0) : rand(0, 1)); sh(g, F, P.x, P.y, Math.PI / 2, 3.2, { ...FL, sz: 1.2, life: 7, m: { trail: { every: 0.4, life: 2.2, look: 'petal', col: '#ff9ad0' } } }); }
    if (every(S, 'fl', 0.4, dt)) sh(g, F, F.e.x + rand(-0.5, 0.5), F.e.y + rand(-0.5, 0.5), rand(0, TAU), 0.6, { ...PE, life: 2.4 });
    if (every(S, 'sg', 1.3 / F.rate, dt, 0.8)) { const a = aimAt(g, F.e.x, F.e.y), ox = F.e.x + Math.cos(a) * 1.3, oy = F.e.y + Math.sin(a) * 1.3; fan(g, F, ox, oy, a, vOf(F) ? 7 : 5, vOf(F) ? 1.3 : 0.9, 7, PE); fan(g, F, ox, oy, a + Math.PI, 3, 1.6, 4, PE); } // estimate: 5-7 petals
    if (every(S, 'rg', 2.6 / F.rate, dt, 1)) { telegraph(g, F.e.x, F.e.y, 1.6, 0.7, '255,140,200'); ring(g, F, F.e.x, F.e.y, 10, 4.5, rand(0, 1), { ...FL, m: { delay: 0.7, go: 4.5 } }); }
  } },
  { name: 'Floral Burst', vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); corners(F); go(F.e, F.cx, F.cy, 5, dt);
    if (every(S, 'set', 4.2 / F.rate, dt, 0.2)) { const o = vOf(F) ? Math.PI / 4 : 0; for (let k = 0; k < 4; k++) { const a = o + (k * Math.PI) / 2; F.props.push({ k: 'warn', x: F.cx + Math.cos(a) * 3, y: F.cy + Math.sin(a) * 3 }); for (let j = 1; j <= 5; j++) sh(g, F, F.cx, F.cy, a, 0, { ...PE, life: 4.1, m: { orbit: { c: F.e, r: j * 0.95, w: 0.75 * w, a } } }); for (let j = 0; j < 3; j++) sh(g, F, F.cx, F.cy, a, 0, { ...SP, life: 4.1, m: { orbit: { c: { x: F.cx, y: F.cy }, r: 9.8 - j * 0.9, w: -0.55 * w, a: a + 0.785 + j * 0.06 } } }); } }
  } },
  { name: "Nature's Cycle", vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); circle(F, dt, 9.4, 0.45 * w);
    if (every(S, 'in', 1, dt, 0)) ring(g, F, F.cx, F.cy, 12, 0, 0, { ...PE, life: 1.05, m: { orbit: { c: { x: F.cx, y: F.cy }, r: 2.4, w: 0.8 * w } } });
    if (every(S, 'out', 1.2, dt, 0)) { S.oo = (S.oo || 0) + 0.15; ring(g, F, F.cx, F.cy, 40, 0, S.oo, { ...LF, life: 3, m: { orbit: { c: { x: F.cx, y: F.cy }, r: F.H - 0.6, w: -0.2 * w, dr: 0.8 } } }); }
    if (every(S, 'wv', 1.4 / F.rate, dt)) for (let k = 0; k < 10; k++) sh(g, F, F.e.x, F.e.y, (k / 10) * TAU + S.oo, 3.6, { ...FL, sz: 0.9, m: { av: 0.6 * w } });
  } },
  { name: 'Wondrous Blossom', vars: 2, fn(g, F, dt) {
    // updated: large flower hazards drift through the arena while she spirals from the centre
    const S = F.S, w = dirOf(F); corners(F); go(F.e, F.cx, F.cy, 5, dt); S.sp = (S.sp || 0) + 0.32 * w;
    if (every(S, 'r', 0.5 / F.rate, dt)) ring(g, F, F.cx, F.cy, 14, 5.5, S.sp, { ...PE, m: { acc: -2.6, min: 0.7 }, life: 7 });
    if (every(S, 'l', 1 / F.rate, dt)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 2, 0.25, 7.5, LF);
    if (every(S, 'big', 3.6 / F.rate, dt, 1)) { const s = vOf(F) ? pick([1, 3]) : pick([0, 2]), P = edge(F, s, rand(-0.7, 0.7)); F.props.push({ k: 'warn', x: P.x + Math.cos(P.a) * 1.5, y: P.y + Math.sin(P.a) * 1.5 });
      sh(g, F, P.x, P.y, P.a + rand(-0.25, 0.25), 1.3, { ...FL, sz: 3, dmg: 90, life: (F.H * 2.2) / 1.3, m: { delay: 0.7, go: 1.3, emit: { every: 1.4, n: 6, spd: 2.6, look: 'petal', col: '#ff9ad0', rot: 0.5 * w } } }); } // estimate: one large flower every ~3.6s
  } },
];
const mikoDan = [
  { name: 'Vestiges of Bygone Seasons', lantern: 'center', vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); circle(F, dt, 8, 0.5 * w);
    if (every(S, 't', 0.3, dt)) sh(g, F, F.e.x, F.e.y, 0, 0, { ...PE, life: 3.4 });
    if (every(S, 'sg', 1.2 / F.rate, dt)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 5, 0.5, 8, LF);
    if (every(S, 'rain', 0.13 / F.rate, dt)) { const P = edge(F, 0, rand(-1, 1)), o = pick([LF, PE, SU]); sh(g, F, P.x, P.y, Math.PI / 2 + rand(-0.2, 0.2), rand(3, 5), o); }
  } },
  { name: 'Beauty is Solitary', lantern: 'cw', vars: 2, fn(g, F, dt) {
    const S = F.S, w = dirOf(F); go(F.e, F.cx, F.cy, 5, dt); F.corners = 3.6; S.q = (S.q || 0) + 2.6 * dt;
    if (every(S, 'sp', 0.09 / F.rate, dt)) for (const s of [1, -1]) sh(g, F, F.cx, F.cy, S.q * s * w, 4, { ...PE, life: 5, m: { av: 0.45 * s * w } });
    if (every(S, 'spear', 0.4 / F.rate, dt)) { S.ea = (S.ea || 0) + 0.5 * w; sh(g, F, F.cx + Math.cos(S.ea) * F.H, F.cy + Math.sin(S.ea) * F.H, S.ea + Math.PI, 2.4, { ...SP, life: F.H / 2.4 }); }
  } },
  { name: "Life's Everlasting Bloom", lantern: 'edge', vars: 2, fn(g, F, dt) {
    // updated: petals come from the centre, less often; the corner leaves accelerate but with a lower speed cap
    const S = F.S, w = dirOf(F); go(F.e, F.cx, F.cy, 5, dt); S.d = (S.d || 0) + dt;
    if (every(S, 'r', 1.3 / F.rate, dt)) ring(g, F, F.cx, F.cy, 12, 3.6, S.d * 0.7 * w, PE);
    for (const [R, sp, n] of [[3.6, 0.5, 3], [7, -0.35, 3]]) for (let k = 0; k < n; k++) { const a = S.d * sp * w + (k / n) * TAU, x = F.cx + Math.cos(a) * R, y = F.cy + Math.sin(a) * R; F.props.push({ k: 'flower', x, y }); if (every(S, `f${R}${k}`, 2.2 / F.rate, dt, 0.7 * k + 0.5)) inward(g, F, x, y, 8, 1.8, 1.4, 0, { ...FL, sz: 0.8 }); }
    if (every(S, 'c', 3.2 / F.rate, dt, 1.5)) { const [sx, sy] = pick([[-1, -1], [1, -1], [1, 1], [-1, 1]]), x = F.cx + sx * F.H, y = F.cy + sy * F.H; F.props.push({ k: 'warn', x: x - sx, y: y - sy }); fan(g, F, x, y, Math.atan2(-sy, -sx), 6, 0.9, 1.5, { ...LF, m: { delay: 0.8, go: 1.5, acc: 2, max: 4 } }); }
  } },
];
const mikoLW = { name: 'Last Word ~ Petals carried by the Wind', lantern: 'cw', fn(g, F, dt) {
  const S = F.S, st = F.stage, r = st >= 3 ? 1.6 : 1; go(F.e, F.cx, F.cy, 5, dt);
  if (every(S, 'pulse', 0.7 / r, dt)) ring(g, F, F.cx, F.cy, 16, 5, rand(0, 1), { ...PE, life: 0.9 });
  if (every(S, 'b', 0.5, dt, 0)) border(g, F, F.H - 0.2, 0.55, { ...SP, dmg: 60 });
  const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; cs.forEach(([sx, sy]) => F.props.push({ k: 'flower', x: F.cx + sx * (F.H - 1.5), y: F.cy + sy * (F.H - 1.5) }));
  if (every(S, 'cr', 1.2 / r, dt)) for (const [sx, sy] of cs) ring(g, F, F.cx + sx * (F.H - 1.5), F.cy + sy * (F.H - 1.5), 10, 2.6, rand(0, 1), { ...FL, sz: 0.8 });
  if (st >= 1 && every(S, 'sg', 0.85 / r, dt)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 3, 0.4, 7, LF);
  if (st >= 2 && every(S, 'q', 2.6 / r, dt, 1)) { S.qi ??= Math.floor(rand(0, 4)); S.qi = (S.qi + 1) % 4; const [sx, sy] = cs[S.qi], x = F.cx + sx * (F.H - 1.5), y = F.cy + sy * (F.H - 1.5); fan(g, F, x, y, Math.atan2(-sy, -sx), 16, 1.5, 2.2, { col: '#ff4a6a', look: 'petal', dmg: 8, st: ['bleeding', 3], life: 6 }); }
} };

/* =================================================================== Kitsune Umi (fox fire) */
const FX = { col: '#ff8a4a', look: 'fire' }, BF = { col: '#6ab8ff', look: 'fire' }, ST = { col: '#ffe08a', look: 'star' };
const kitsuneDmg = [
  { name: 'Foxfire Waltz', fn(g, F, dt) { const S = F.S; circle(F, dt, 6, 0.55); if (every(S, 'f', 1 / F.rate, dt)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 5, 0.8, 7, FX); if (every(S, 'o', 1.2, dt, 0)) ring(g, F, F.e.x, F.e.y, 6, 0, 0, { ...BF, life: 1.25, m: { orbit: { c: F.e, r: 2, w: 2.4 } } }); if (every(S, 'r', 2.4 / F.rate, dt)) ring(g, F, F.e.x, F.e.y, 18, 3, rand(0, 1), ST); } },
  { name: 'Nine Tails', fn(g, F, dt) { const S = F.S; follow(g, F, dt, 5.5, 2.6); if (every(S, 't', 2.2 / F.rate, dt, 1)) { const a = aimAt(g, F.e.x, F.e.y); for (let k = 0; k < 9; k++) for (let j = 0; j < 4; j++) sh(g, F, F.e.x, F.e.y, a + (k / 8 - 0.5) * 2.8, 6 + j * 0.9, { ...FX, m: { delay: k * 0.05, go: 6 + j * 0.9 } }); } if (every(S, 'w', 0.5 / F.rate, dt)) { const P = edge(F, Math.floor(rand(0, 4)), rand(-1, 1)); sh(g, F, P.x, P.y, aimAt(g, P.x, P.y), 3, { ...BF, turn: 0.4 }); } } },
  { name: 'Masked Procession', fn(g, F, dt) { const S = F.S, pts = [[0, -8], [8, 0], [0, 8], [-8, 0]]; S.k ??= 0; if (go(F.e, F.cx + pts[S.k][0], F.cy + pts[S.k][1], 6, dt)) { if (every(S, 'stop', 1.6, dt, 1.6)) { S.k = (S.k + 1) % 4; fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 7, 1, 6, ST); } } if (every(S, 'lan', 1.3 / F.rate, dt)) { const P = edge(F, 3, rand(-0.9, 0.9)); sh(g, F, P.x, P.y, 0, 2.2, { col: '#ffb070', look: 'lantern', sz: 1.6, life: 11, m: { emit: { every: 1.1, n: 6, spd: 3, look: 'fire', col: '#ff8a4a', rot: 0.5 } } }); } } },
];
const kitsuneDan = [
  { name: 'Spirit Procession', lantern: 'cw', fn(g, F, dt) { const S = F.S; S.dx ??= 1; if (go(F.e, F.cx + S.dx * 6, F.cy - 9, 3, dt)) S.dx *= -1; if (every(S, 'w', 2 / F.rate, dt, 1)) { S.sd = !S.sd; wall(g, F, S.sd ? 1 : 3, 3.6, 2, 3, BF); } if (every(S, 'r', 0.16 / F.rate, dt)) { const P = edge(F, 0, rand(-1, 1)); sh(g, F, P.x, P.y, Math.PI / 2 + rand(-0.15, 0.15), 4.5, FX); } } },
  { name: 'Moon over the Shrine', lantern: 'center', fn(g, F, dt) { const S = F.S; circle(F, dt, 8, 0.4); F.props.push({ k: 'moon', x: F.cx, y: F.cy - 6 }); S.q = (S.q || 0) + 1.3 * dt; if (every(S, 's', 0.11 / F.rate, dt)) for (let k = 0; k < 4; k++) sh(g, F, F.cx, F.cy - 6, S.q + (k / 4) * TAU, 4, ST); if (every(S, 'a', 0.55 / F.rate, dt)) { const q = randIn(F); aoe(g, F, q.x, q.y, 1.3, 1.1, 70, { col: '#ff8a4a' }); } if (every(S, 'f', 1.3 / F.rate, dt)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 3, 0.35, 8, FX); } },
  { name: 'Garden of Will-o-Wisps', lantern: 'inner', fn(g, F, dt) { const S = F.S; go(F.e, F.cx, F.cy, 4, dt); if (every(S, 'w', 0.55 / F.rate, dt)) { const P = edge(F, Math.floor(rand(0, 4)), rand(-1, 1)); sh(g, F, P.x, P.y, aimAt(g, P.x, P.y), 2.6, { ...BF, turn: 0.5, life: 7 }); } if (every(S, 'r', 1.1 / F.rate, dt)) ring(g, F, F.cx, F.cy, 22, 3.4, rand(0, 1), FX); } },
];
const kitsuneLW = { name: 'Last Word ~ Night of the Festival', lantern: 'cw', fn(g, F, dt) {
  const S = F.S, st = F.stage, r = st >= 3 ? 1.6 : 1; go(F.e, F.cx, F.cy, 5, dt); S.q = (S.q || 0) + 1.6 * dt;
  if (every(S, 'cage', 0.6, dt, 0)) cage(g, F, F.cx, F.cy, F.H - 0.3, 0.65, { ...FX, dmg: 60 });
  if (every(S, 's', 0.12 / r, dt)) for (let k = 0; k < 3; k++) sh(g, F, F.cx, F.cy, S.q * (k % 2 ? -1 : 1) + (k / 3) * TAU, 3.6, k % 2 ? BF : FX);
  if (st >= 1 && every(S, 'a', 2.4 / r, dt)) { const hz = Math.random() < 0.5, c = rand(-7, 7); for (let k = 0; k < 10; k++) aoe(g, F, hz ? F.cx - 9 + k * 2 : F.cx + c, hz ? F.cy + c : F.cy - 9 + k * 2, 1.1, 0.7 + k * 0.1, 70, { col: '#ff8a4a' }); }
  if (st >= 2 && every(S, 'st', 1.4 / r, dt)) ring(g, F, F.e.x, F.e.y, 20, 2.6, rand(0, 1), ST);
} };

/** Supporting dancers: a dancer who has already performed joins later Damage phases with their own pass across the arena.
 *  start(g, F, h) returns a run { ... } (picking a variation); tick(g, F, h, R, dt) moves the dancer, fires, and returns true when done.
 *  Their shots belong to the phase and are cleared with it. */
export const SUPPORT = {
  genji: { // crosses the arena (horizontally or vertically), shedding curtains of droplets to both sides
    start(g, F) { const vert = Math.random() < 0.5, s = Math.random() < 0.5 ? -1 : 1, c = rand(-F.H + 3, F.H - 3); return vert ? { x0: F.cx + c, y0: F.cy - s * (F.H + 1.5), x1: F.cx + c, y1: F.cy + s * (F.H + 1.5), u: 0, T: 3.4 } : { x0: F.cx - s * (F.H + 1.5), y0: F.cy + c, x1: F.cx + s * (F.H + 1.5), y1: F.cy + c, u: 0, T: 3.4 }; },
    tick(g, F, h, R, dt) { R.u += dt / R.T; h.x = R.x0 + (R.x1 - R.x0) * R.u; h.y = R.y0 + (R.y1 - R.y0) * R.u; const a = Math.atan2(R.y1 - R.y0, R.x1 - R.x0);
      if (every(R, 'f', 0.3, dt, 0.3)) for (const s of [-1, 1]) sh(g, F, h.x, h.y, a + (s * Math.PI) / 2, 3.6, { ...DR, life: 4 }); return R.u >= 1; },
  },
  kaguya: { // spins once around the arena's rim, firing lightning toward the middle
    start(g, F, h) { return { a: rand(0, TAU), w: Math.random() < 0.5 ? -1 : 1, left: TAU }; },
    tick(g, F, h, R, dt) { const s = 1.3 * dt; R.a += s * R.w; R.left -= s; h.x = F.cx + Math.cos(R.a) * (F.H - 1); h.y = F.cy + Math.sin(R.a) * (F.H - 1);
      if (every(R, 'f', 0.55, dt, 0.3)) fan(g, F, h.x, h.y, R.a + Math.PI, 3, 0.5, 4.6, BO); return R.left <= 0; },
  },
  miko: { // crosses corner to corner, leaving petals that bloom outward, with leaf pairs at you
    start(g, F) { const c = pick([[-1, -1], [1, -1], [1, 1], [-1, 1]]); return { x0: F.cx + c[0] * (F.H + 1), y0: F.cy + c[1] * (F.H + 1), x1: F.cx - c[0] * (F.H + 1), y1: F.cy - c[1] * (F.H + 1), u: 0, T: 3.8 }; },
    tick(g, F, h, R, dt) { R.u += dt / R.T; h.x = R.x0 + (R.x1 - R.x0) * R.u; h.y = R.y0 + (R.y1 - R.y0) * R.u;
      if (every(R, 't', 0.25, dt, 0.2)) sh(g, F, h.x, h.y, rand(0, TAU), 0, { ...PE, life: 3, m: { delay: 1.2, go: 0.5, acc: 3, max: 5 } });
      if (every(R, 'l', 1.1, dt, 0.6)) fan(g, F, h.x, h.y, aimAt(g, h.x, h.y), 2, 0.3, 6.5, LF); return R.u >= 1; },
  },
};

/** Each dancer: damage attacks, secondaries, Danmaku attacks and Last Word. Aura statuses applied during Danmaku. */
export const DANCERS = {
  genji: { dmg: genjiDmg, sec: genjiSec, dan: genjiDan, lw: genjiLW, aura: ['quiet', 'incombat'], col: '#5ab0ff', look: 'bubble',
    lines: ['A timeless ritual for the spirits before us…'], rest: ['The rain remembers every dance.', 'Rest a while, traveller. The water is calm tonight.', 'Did you enjoy the rain? I hope it was not too cold.'] },
  kaguya: { dmg: kaguyaDmg, sec: kaguyaSec, dan: kaguyaDan, lw: kaguyaLW, aura: ['petstasis', 'incombat'], col: '#ffd84a', look: 'bolt',
    lines: ['A great beat sounded throughout the ages…'], rest: ['My arms are tired, but my heart still drums!', 'Thunder is only the sky keeping time.', 'You kept the rhythm well!'] },
  miko: { dmg: mikoDmg, sec: mikoSec, dan: mikoDan, lw: mikoLW, aura: ['sick', 'drought'], col: '#ff9ad0', look: 'petal',
    lines: ['The graceful dance of our patron god…'], rest: ['Every petal falls where it must.', 'Spring always returns, even after the longest night.', 'Thank you for dancing with us.'] },
  kitsune: { dmg: kitsuneDmg, sec: [], dan: kitsuneDan, lw: kitsuneLW, aura: ['quiet', 'incombat', 'petstasis', 'sick', 'drought'], col: '#ff8a4a', look: 'fire',
    lines: ['Hehe… did you think I was only a village girl?'], rest: [] },
};

/* =================================================================== Ethereal Shrine (realm boss) */
export const SHRINE = {
  p1(g, F, dt) {
    const S = F.S, e = F.e;
    if (every(S, 'p1', 2.4, dt, 1.2)) { S.alt = !S.alt; const a = aimAt(g, e.x, e.y);
      if (S.alt) fan(g, F, e.x, e.y, a, 3, 0.5, 5, { col: '#ff9a4a', look: 'fire', sz: 1.4, life: 4.4, dmg: 70, m: { ret: 2.2 } });
      else fan(g, F, e.x, e.y, a, 9, 1.1, 2.6, { col: '#ff7a3a', look: 'wave', life: 6, dmg: 60 }); }
  },
  spirit(g, F, dt, sp, i) { // an awakened spirit: trails still fireballs, and fires star rings (inner) or wave bursts (outer)
    const S = F.S; if (every(S, 'tr' + i, 0.5, dt, i * 0.1)) sh(g, F, sp.x, sp.y, 0, 0, { col: '#ffb070', look: 'fire', life: 3, dmg: 45 });
    if (every(S, 'sf' + i, 3.4, dt, 1 + i * 0.55)) { if (sp.inner) ring(g, F, sp.x, sp.y, 10, 3.6, rand(0, 1), { col: pick(['#ff8ad8', '#8ad8ff', '#ffe08a', '#9aff8a']), look: 'star', dmg: 55 }); else fan(g, F, sp.x, sp.y, aimAt(g, sp.x, sp.y), 5, 0.9, 4.2, { col: '#ff7a3a', look: 'wave', dmg: 55 }); }
  },
  p3(g, F, dt) { if (every(F.S, 'p3', 7, dt, 2)) { const at = rand(0, 1); inward(g, F, F.cx, F.cy, 26, 12.5, 3, at, { col: '#ffd0a0', look: 'star', dmg: 60 }, 0.9); inward(g, F, F.cx, F.cy, 26, 14, 3.4, at + 0.12, { col: '#ff9a4a', look: 'fire', dmg: 60 }, 0.9); g.tele({ ring: true, x: F.cx, y: F.cy, r: 12.5, t: 0.9, col: '255,200,140' }); } },
};

/* =================================================================== Alluring Blossom (realm set piece) */
export const BLOSSOM = [
  (g, F, dt) => { F.S.q = (F.S.q || 0) + 1.5 * dt; if (every(F.S, 'a', 0.12, dt)) for (let k = 0; k < 4; k++) sh(g, F, F.e.x, F.e.y, F.S.q + (k / 4) * TAU, 4.2, { col: '#ff7ab8', look: 'petal' }); },
  (g, F, dt) => { if (every(F.S, 'b', 0.9, dt, 0.3)) { F.S.o = (F.S.o || 0) + 0.2; ring(g, F, F.e.x, F.e.y, 18, 3.6, F.S.o, { col: '#ff9ad0', look: 'flower', sz: 0.9 }); } },
  (g, F, dt) => { if (every(F.S, 'c', 0.7, dt, 0.3)) fan(g, F, F.e.x, F.e.y, aimAt(g, F.e.x, F.e.y), 7, 0.8, 7, { col: '#c07aff', look: 'leaf' }); },
  (g, F, dt) => { if (every(F.S, 'd', 1.4, dt, 0.3)) ring(g, F, F.e.x, F.e.y, 16, 6, rand(0, 1), { col: '#ffb0d8', look: 'petal', m: { acc: -5, min: 0.3, redir: 1.2, redirSpd: 6 }, life: 5 }); },
];
