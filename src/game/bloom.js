// The Hall of Eternal Blossoms: the fourth shrine hall (it reuses the hall framework in prayer.js).
//  Stage 1 the Bramble Sprite        four whims picked at random, then scattered briars that thicken as she weakens,
//                                    then bursting radial blooms
//  Stage 2 the Crimson Lake Bat      explosive shots from both walls, rotating formations, a triple side barrage and
//                                    scattering short lasers, in order
//  Stage 3 the Checkered Gatekeeper  floor tiles that break away and fly at you, a returning homing scythe that stays out
//                                    for the whole phase, radial bursts; then a moving, mixed second phase
//  Stage 4 (your choice of rival):
//          the Starlit Witch         two plain attacks, then four satellites that shield her and fire on their own; with
//                                    the satellites gone she switches to five new attacks and grows angry if ignored
//          the Orb Keeper            six phases: winding lasers and turning shots, bouncing yin-yang orbs, pinching walls
//                                    with aimed shots, orb processions, five-way volleys and a last rapid storm
//  Stage 5 the Parasol Florist       side fans, spirals, accelerating shots and bouncing orbs; pinching walls; a great
//                                    laser she can't be hurt during; then a double fan
//  Final   the Florist in Full Bloom eight phases: rotating gardens, shots from around you, an untouchable ghost form, a
//                                    second real Florist with lasers, the ghost again, the pair again, the open parasol
//                                    (ultra-fast spray, short lasers, destructible homing missiles) and a final bloom
//  Extra   the Nameless Orb, then the Younger Dream Maid (90-degree turning shots, ultra-slow accumulating shots,
//          teleports), then the Elder Dream Angel (96-way rings, a great beam with bullet lines, teleports, and a timeout
//          that turns into laser pressure if a fight drags on)
// A hidden rank (separate from difficulty) rises while you go unhit and falls when you're hit; it adds bullets and speed.
// Everything here is original. Counts, speeds and timings are design values (approximations of the requested feel).
export const BLOOM = ['lbramble', 'lbat', 'lgate', null, 'lflorist', 'lbloom'];
export const BLOOM_ROUTE = { star: { name: 'The Starlit Witch', boss: 'lwitch' }, orb: { name: 'The Orb Keeper', boss: 'lkeeper' } };
export const BLOOM_EXTRA = ['lorb', 'lmaid', 'langel'];
export const BLOOM_BOSSES = ['lbramble', 'lbat', 'lgate', 'lwitch', 'lkeeper', 'lflorist', 'lbloom', 'lorb', 'lmaid', 'langel'];
export const BLOOM_PARTS = ['lbit0', 'lbit1', 'lbit2', 'lbit3', 'lbloomtwin', 'lmissile'];
/** The Florist's last attack is its own configurable state (an original design). */
export const FINAL_BLOOM = { rings: 3, ringN: 18, ringSpd: 3.2, petals: 6, laserEvery: 2.6, aimEvery: 0.5 };

export function bloomBosses(H) {
  const { A, every, per, cnt, scale, toP, wb, big, fanW, ringW, laser, rotor, cycle, go, clampX, rand, pick, TAU, pr, scythe, missileFoe } = H;
  const DOWN = Math.PI / 2;
  const rk = (g) => pr(g)?.rank || 0; // 0..1
  const rc = (g, n) => cnt(g, n * (1 + rk(g) * 0.35));
  const rp = (g, s) => per(g, s / (1 + rk(g) * 0.3));
  const rs = (g, v) => v * (1 + rk(g) * 0.15);
  const parts = (e) => (e.parts || []).filter((q) => !q.dead);
  const hover = (amp, sp = 0.5) => (g, e, S, dt) => { e.x += (A.cx + Math.sin(S.t * sp) * amp - e.x) * Math.min(1, dt * 2); e.y += (A.top - e.y) * Math.min(1, dt * 2); };
  const wander = (spd, every2 = 2.2) => (g, e, S, dt) => { S.mt = (S.mt ?? 0) - dt; if (S.mt <= 0 || !S.to) { S.to = { x: clampX(A.cx + rand(-7, 7)), y: A.top + rand(-0.5, 2.5) }; S.mt = every2; } go(e, S.to.x, S.to.y, spd, dt); };
  /** Pick a random attack (never the same twice in a row) and run it for its duration. */
  const shuffleRun = (g, e, S, dt, table, keys) => { if (!S.cur || (S.ct = (S.ct || 0) + dt) >= table[S.cur].dur) { const ks = (keys || Object.keys(table)).filter((k) => k !== S.cur); S.cur = pick(ks); S.ct = 0; S.C = {}; } table[S.cur].fn(g, e, S.C, dt); };
  /** Pinching walls: two curtains of white bullets falling from the top, closing toward a gap that stays open. */
  const pinch = (g, C, dt, close = 2.6, minGap = 2.4, spd = 4) => { C.u = Math.min(1, (C.u || 0) + dt / close); const half = ((A.x1 - A.x0) / 2) * (1 - C.u) + minGap / 2, mid = C.mid ??= clampX(g.p.x);
    if (every(C, 'pw', per(g, 0.22), dt, 0)) for (const s of [-1, 1]) { const edge = mid + s * half; for (let x = s < 0 ? A.x0 + 0.5 : A.x1 + 0.5; s < 0 ? x <= edge : x >= edge; x -= s * 1) wb(g, x, A.y0 + 0.5, DOWN, spd, { col: '#f4f6ff', life: 5 }); } };
  /** Short lasers in a spread: each is a few tiles long and lives for a moment. */
  const shortLasers = (g, x, y, n, a0, spread, len = 5, o = {}) => { for (let k = 0; k < n; k++) laser(g, x, y, a0 + (n > 1 ? (k / (n - 1) - 0.5) * spread : 0), { len, w: 0.6, warn: o.warn ?? 0.55, dur: o.dur ?? 0.45, col: o.col ?? '#ff8ad8', follow: o.follow, dx: o.dx, dy: o.dy }); };
  const radialShort = (g, x, y, n, off, len = 6, o = {}) => { for (let k = 0; k < n; k++) laser(g, x, y, off + (k / n) * TAU, { len, w: 0.6, warn: o.warn ?? 0.6, dur: o.dur ?? 0.45, col: o.col ?? '#ffb0e0', follow: o.follow }); };
  const teleport = (g, e, S, x, y) => { g.burst(e.x, e.y, '#ffffff', 18, 5); e.x = x; e.y = y; g.burst(x, y, '#ffffff', 18, 5); S.fade = 0.4; };

  /* ---------------- Stage 1: the Bramble Sprite ---------------- */
  const WHIMS = { // four original whims
    darts: { dur: 3, fn(g, e, C, dt) { if (every(C, 'd', rp(g, 0.7), dt, 0.2)) fanW(g, e.x, e.y, toP(g, e.x, e.y), 3, 0.32, rs(g, 5.2), { col: '#9adc6a', look: 'arrow', sz: 0.8 }); } },
    seeds: { dur: 3.2, fn(g, e, C, dt) { if (every(C, 's', rp(g, 0.14), dt, 0)) wb(g, rand(A.x0 + 1, A.x1), A.y0 + 0.5, DOWN + rand(-0.15, 0.15), rs(g, rand(3, 4.4)), { col: '#d8c86a', sz: 0.6 }); } },
    vines: { dur: 3, fn(g, e, C, dt) { if (every(C, 'v', rp(g, 0.12), dt, 0)) for (const s of [-1, 1]) wb(g, e.x + s, e.y, DOWN + s * 0.9, 3.6, { col: '#6adc8a', look: 'leaf', m: { av: -s * 0.7 } }); } },
    burrs: { dur: 3, fn(g, e, C, dt) { if (every(C, 'b', rp(g, 0.9), dt, 0.2)) { C.o = (C.o || 0) + 0.3; ringW(g, e.x, e.y, rc(g, 10), 2.4, C.o, { col: '#c8a0ff', look: 'flower', sz: 0.9 }); } } },
  };
  /* ---------------- Stage 2: the Crimson Lake Bat ---------------- */
  const sideBlast = (g, which) => { for (const s of which) { const x = s < 0 ? A.x0 + rand(1, 4.5) : A.x1 - rand(0, 3.5); big(g, x, A.y0 + 0.6, DOWN + s * -0.08, rs(g, 4), { look: 'fire', col: '#ff4a5a', sz: 1.3, m: { split: { at: rand(1, 1.6), n: rc(g, 7), spread: 1.1 } } }); } };
  const batCycle = (m) => [
    [3.2, (g, e, C, dt) => { if (every(C, 'a', rp(g, 0.8 / m), dt, 0.2)) sideBlast(g, pick([[-1], [1], [-1, 1]])); }],
    [3.6, (g, e, C, dt) => { if (every(C, 'r', rp(g, 1.1 / m), dt, 0.2)) { C.d = -(C.d || -1); C.o = (C.o || 0) + 0.37; rotor(g, e.x, e.y, rc(g, 10), 0.8, 1.1 * C.d, 1.9 * m, { col: '#ff8a9a', off: C.o, life: 9 }); } }],
    [3.4, (g, e, C, dt) => { if ((C.n || 0) < 3 && every(C, 'a', 1, dt, 0.2)) { C.n = (C.n || 0) + 1; sideBlast(g, [-1, 1]); } }],
    [3.4, (g, e, C, dt) => { if (every(C, 'l', rp(g, 0.85 / m), dt, 0.2)) shortLasers(g, e.x, e.y + 0.5, rc(g, 5), DOWN + rand(-0.3, 0.3), 2.2, 7, { col: '#ff5a7a', follow: e, dy: 0.5 }); }],
  ];
  /* ---------------- Stage 3: the Checkered Gatekeeper ---------------- */
  const tiles = (g, n) => { for (let k = 0; k < n; k++) { let x, y, t = 0; do { x = rand(A.x0 + 1, A.x1); y = rand(A.y0 + 1, A.y1 - 2); } while (Math.hypot(x - g.p.x, y - g.p.y) < 4 && ++t < 20); wb(g, x, y, 0, 0, { look: 'tile', col: '#e8e0f0', sz: rand(0.8, 1.3), white: false, dmg: 45, life: 7, m: { delay: rand(0.5, 0.9), aim: 1, go: rs(g, rand(4, 6.5)) } }); } };
  const gateMix = {
    tiles: { dur: 3, fn(g, e, C, dt) { if (every(C, 't', rp(g, 0.5), dt, 0)) tiles(g, rc(g, 2)); } },
    fan: { dur: 2.6, fn(g, e, C, dt) { if (every(C, 'f', rp(g, 0.75), dt, 0.2)) fanW(g, e.x, e.y, toP(g, e.x, e.y), rc(g, 7), 1.3, rs(g, 4.6), { col: '#d8d0e8' }); } },
    ring: { dur: 2.6, fn(g, e, C, dt) { if (every(C, 'r', rp(g, 0.8), dt, 0.2)) ringW(g, e.x, e.y, rc(g, 18), rs(g, 3.6), rand(0, 1), { col: '#b8b0d8' }); } },
    spiral: { dur: 3, fn(g, e, C, dt) { C.a = (C.a || 0) + 2.1 * dt; if (every(C, 's', rp(g, 0.07), dt, 0)) for (const o of [0, Math.PI]) wb(g, e.x, e.y, C.a + o, 3.4, { col: '#f4ecff', m: { av: 0.35 } }); } },
  };
  /* ---------------- Stage 4A: the Starlit Witch ---------------- */
  const witchBare = { // without satellites: two families
    fan: { dur: 3, fn(g, e, C, dt) { if (every(C, 'f', rp(g, 0.6), dt, 0.2)) { const n = rc(g, 9); for (let k = 0; k < n; k++) wb(g, e.x, e.y, DOWN + (k / (n - 1) - 0.5) * rand(1.6, 2.4) + rand(-0.05, 0.05), rs(g, rand(3.6, 4.8)), { col: '#ffe08a', look: 'star', sz: 0.8 }); } } },
    omni: { dur: 3, fn(g, e, C, dt) { if (every(C, 'o', rp(g, 0.7), dt, 0.2)) { C.o = (C.o || 0) + 0.19; ringW(g, e.x, e.y, rc(g, 16), rs(g, 3.8), C.o, { col: '#fff4c0' }); } } },
  };
  const bitsOf = (e) => parts(e).filter((q) => q.def.id.startsWith('lbit'));
  const witchBits = { // with four satellites: five attacks, each satellite an emitter of its own
    multi: { dur: 3.6, fn(g, e, C, dt) { if (every(C, 'w', rp(g, 0.9), dt, 0.2)) fanW(g, e.x, e.y, toP(g, e.x, e.y), 3, 0.4, rs(g, 5)); bitsOf(e).forEach((q, i) => { if (every(C, 'b' + i, rp(g, 0.7 + i * 0.13), dt, 0.3 + i * 0.15)) { const a = i % 2 ? toP(g, q.x, q.y) : Math.atan2(q.y - e.y, q.x - e.x); wb(g, q.x, q.y, a, rs(g, 4.2), { col: '#ffe08a', look: 'star', sz: 0.8 }); } }); } },
    w32: { dur: 3.6, fn(g, e, C, dt) { if ((C.n || 0) < 4 && every(C, 'r', 0.55, dt, 0.2)) { C.n = (C.n || 0) + 1; ringW(g, e.x, e.y, 32, rs(g, 3.4), C.n * 0.049, { col: '#fff0b0', sz: 0.65 }); } } },
    stars: { dur: 3.4, fn(g, e, C, dt) { if (every(C, 's', rp(g, 0.1), dt, 0)) wb(g, clampX(g.p.x + rand(-6, 6)), A.y0 + 0.4, DOWN + rand(-0.1, 0.1), rs(g, rand(3.4, 5)), { col: '#ffd84a', look: 'star', sz: 0.9 }); } },
    sweep: { dur: 3.6, fn(g, e, C, dt) { C.t = (C.t || 0) + dt; [e, ...bitsOf(e)].forEach((q, i) => { if (every(C, 'q' + i, rp(g, 0.11), dt, i * 0.03)) wb(g, q.x, q.y, DOWN + Math.sin(C.t * (1.1 + i * 0.25) + i) * 1.1, rs(g, 4.4), { col: i ? '#ffe08a' : '#fff8e0', sz: 0.65 }); }); } },
    scatter: { dur: 3, fn(g, e, C, dt) { if (every(C, 'f', rp(g, 0.5), dt, 0.2)) { const n = rc(g, 14), base = DOWN + rand(-0.2, 0.2); for (let k = 0; k < n; k++) wb(g, e.x, e.y, base + (k / (n - 1) - 0.5) * 2.6 + rand(-0.04, 0.04), rs(g, rand(3.2, 4.6)), { col: '#fff4c0', sz: 0.6 }); } } },
  };
  const witchAlone = { // the satellites are gone: five new attacks
    chain: { dur: 3, fn(g, e, C, dt) { if (every(C, 'c', rp(g, 1), dt, 0.2)) { C.a = toP(g, e.x, e.y); C.k = 0; } if (C.k < 8 && every(C, 's', 0.06, dt, 0)) { wb(g, e.x, e.y, C.a, rs(g, 6.5), { col: '#ff9a4a', look: 'fire', sz: 0.9, white: false, dmg: 45 }); C.k++; } } },
    lr: { dur: 2.6, fn(g, e, C, dt) { sweepFire(g, e, C, dt, 1); } },
    rl: { dur: 2.6, fn(g, e, C, dt) { sweepFire(g, e, C, dt, -1); } },
    four: { dur: 2.6, fn(g, e, C, dt) { if (every(C, 'f', rp(g, 0.8), dt, 0.3)) { const a = toP(g, e.x, e.y); for (let k = 0; k < 4; k++) wb(g, e.x, e.y, a + (k - 1.5) * 0.05, rs(g, 12.5), { col: '#fff8d0', sz: 0.8 }); } } },
    fan: { dur: 3, fn(g, e, C, dt) { if (every(C, 'f', rp(g, 0.9), dt, 0.3)) { C.o = (C.o || 0) + 1; fanW(g, e.x, e.y, DOWN + (C.o % 2 ? 0.2 : -0.2), rc(g, 15), 2.4, rs(g, 4.2), { col: '#ffe0a0' }); } } },
  };
  function sweepFire(g, e, C, dt, dir) { C.u = Math.min(1, (C.u || 0) + dt / 2.2); const x = dir > 0 ? A.x0 + 1 + C.u * (A.x1 - A.x0 - 1) : A.x1 - C.u * (A.x1 - A.x0 - 1); if (every(C, 's', rp(g, 0.07), dt, 0)) wb(g, x, e.y + 0.5, DOWN + rand(-0.12, 0.12), rs(g, 6), { col: '#ffe0a0' }); }
  /* ---------------- Stage 5 / Final: the Parasol Florist ---------------- */
  const sideFans = (g, e, C, dt) => { if (every(C, 'f', rp(g, 0.8), dt, 0.2)) { C.s = -(C.s || -1); const x = e.x + C.s * 3, n = Math.round(7 + rk(g) * 8) + (scale(g).dens > 1.2 ? 2 : 0); fanW(g, x, e.y, DOWN - C.s * 0.25, n, 1.5, rs(g, 4.2), { col: '#ffb0c8', look: 'petal' }); } };
  const spiralFlower = (g, e, C, dt) => { C.a = (C.a || 0) + 1.6 * dt; if (every(C, 's', rp(g, 0.1), dt, 0)) for (let k = 0; k < 3; k++) wb(g, e.x, e.y, C.a + (k * TAU) / 3, 3.2, { col: '#ff8ab8', look: 'petal', m: { av: 0.55 } }); };
  const accel = (g, e, C, dt, radial = false) => { if (every(C, 'a', rp(g, radial ? 0.9 : 0.6), dt, 0.2)) { const n = radial ? rc(g, 16) : rc(g, 7), o = rand(0, TAU); for (let k = 0; k < n; k++) { const a = radial ? o + (k / n) * TAU : toP(g, e.x, e.y) + (k / (n - 1) - 0.5) * 1.2; wb(g, e.x, e.y, a, rand(0.8, 1.6), { col: '#ffd0e8', m: { acc: rs(g, 3.6), max: rs(g, 8) } }); } } };
  const bounceOrbs = (g, e, C, dt, n = 5) => { if (every(C, 'o', rp(g, 1.3), dt, 0.2)) { const o = rand(0, TAU); for (let k = 0; k < rc(g, n); k++) big(g, e.x, e.y, o + (k / rc(g, n)) * TAU, rs(g, 3.6), { look: 'orb', col: '#ff6aa8', sz: 1.5, bounce: 2, life: 11, dmg: 55 }); } };
  const greatLaser = (g, e, C, dt, from = e) => { if (!C.gl) { C.gl = 1; laser(g, from.x, from.y + 0.6, toP(g, from.x, from.y), { follow: from, dy: 0.6, len: 30, w: 3.4, warn: 1.2, dur: 3, wv: 0.12 * (g.p.x < from.x ? -1 : 1), col: '#ffd0f0', dmg: 90 }); } };
  const twinOf = (e) => (e.twin && !e.twin.dead ? e.twin : null);
  const setTwin = (g, e, on) => { const t = twinOf(e); if (on && !t) { const q = g.spawnEnemy('lbloomtwin', e.x, e.y); q.owner = e; q.aggro = true; e.twin = q; (e.parts ||= []).push(q); g.burst(e.x, e.y, '#ffd0f0', 30, 6); g.text(e.x, e.y - 1.6, 'a second Florist!', '#ffd0f0'); } if (!on && t) { t.dead = true; g.burst(t.x, t.y, '#ffd0f0', 20, 5); } };
  const ghost = (e, on) => { e.lInv = on; e.def._form = on ? 2 : e.def._form === 2 ? 0 : e.def._form; };
  const duoMove = (g, e, S, dt) => { e.x += (A.cx - 4 + Math.sin(S.t * 0.6) * 2 - e.x) * Math.min(1, dt * 2); e.y += (A.top - e.y) * Math.min(1, dt * 2); const t = twinOf(e); if (t) { t.x += (A.cx + 4 - Math.sin(S.t * 0.6) * 2 - t.x) * Math.min(1, dt * 2); t.y += (A.top + 0.5 - t.y) * Math.min(1, dt * 2); } };
  const duoFire = (variant) => (g, e, S, dt) => { setTwin(g, e, true); const t = twinOf(e); cycle(g, e, S, dt, [
    [4.2, (g, e, C, dt) => { greatLaser(g, e, C, dt); if (t && every(C, 's', rp(g, 1), dt, 0.6)) shortLasers(g, t.x, t.y, rc(g, 6), toP(g, t.x, t.y) + (variant ? 0.3 : 0), 2.4, 6, { follow: t }); }],
    [3, (g, e, C, dt) => { if (t && every(C, 'a', rp(g, 0.6), dt, 0.1)) { C.o = (C.o || 0) + (variant ? -0.3 : 0.3); radialShort(g, t.x, t.y, rc(g, 10), C.o, 6, { follow: t }); } if (every(C, 'w', rp(g, 1), dt, 0.4)) fanW(g, e.x, e.y, toP(g, e.x, e.y), 5, 0.7, 5); }],
    [3, (g, e, C, dt) => { if (t && every(C, 'b', rp(g, 0.5), dt, 0.1)) shortLasers(g, t.x, t.y, rc(g, 4), DOWN + (variant ? Math.sin(C.k = (C.k || 0) + 1) : rand(-0.8, 0.8)), 1.4, 7, { follow: t, col: '#ffb0e0' }); if (every(C, 'w', rp(g, 0.9), dt, 0.3)) ringW(g, e.x, e.y, rc(g, 12), 3.2, rand(0, 1), { col: '#ffd0e8' }); }],
  ]); };
  const surround = (g, e, C, dt, gap = 1.4) => { if (every(C, 'u', rp(g, gap), dt, 0.3)) { const cx = g.p.x, cy = g.p.y, n = rc(g, 10), o = rand(0, TAU); for (let k = 0; k < n; k++) { const a = o + (k / n) * TAU, x = cx + Math.cos(a) * 4.2, y = cy + Math.sin(a) * 4.2; wb(g, x, y, a + Math.PI + rand(-0.15, 0.15), 0, { col: '#ffb0d8', look: 'petal', life: 6, m: { delay: 0.7, go: rs(g, 4.5) } }); } } };
  const confusion = (g, e, C, dt) => { if (every(C, 'c', rp(g, 0.35), dt, 0.1)) { const n = rc(g, 7), o = rand(0, TAU); for (let k = 0; k < n; k++) wb(g, e.x, e.y, o + (k / n) * TAU + rand(-0.2, 0.2), rand(2.2, 4), { col: '#d8e8ff', m: { av: rand(-0.9, 0.9), acc: rand(-0.4, 0.6), min: 1.2 } }); } };
  const finalBloom = (g, e, C, dt) => { const F = FINAL_BLOOM; C.t = (C.t || 0) + dt;
    if (every(C, 'r', rp(g, 1.5), dt, 0.2)) for (let k = 0; k < F.rings; k++) ringW(g, e.x, e.y, rc(g, F.ringN), rs(g, F.ringSpd - k * 0.5), C.t * 0.3 + k * 0.1, { col: ['#ff8ab8', '#ffd0e8', '#fff4fa'][k % 3], look: 'petal' });
    if (every(C, 'p', rp(g, 2.4), dt, 1)) for (let k = 0; k < F.petals; k++) rotor(g, e.x, e.y, 6, 0.6, (k % 2 ? 1 : -1) * 0.8, 2.2, { col: '#ffb0d8', look: 'flower', sz: 1, off: (k / F.petals) * TAU, white: false, dmg: 50 });
    if (every(C, 'l', rp(g, F.laserEvery), dt, 1.5)) laser(g, e.x, e.y, toP(g, e.x, e.y), { follow: e, len: 30, w: 1.6, warn: 1, dur: 1, col: '#ffd0f0' });
    if (every(C, 'a', rp(g, F.aimEvery), dt, 0.3)) wb(g, e.x, e.y, toP(g, e.x, e.y), rs(g, 6.5), { col: '#fff4fa' }); };
  /* ---------------- Extra: the Dream Maid and the Dream Angel ---------------- */
  const maidCycle = (m) => [
    [3.4, (g, e, C, dt) => { if (every(C, 'r', rp(g, 0.6 / m), dt, 0.2)) { C.o = (C.o || 0) + 0.23; ringW(g, e.x, e.y, rc(g, 14), 2.8, C.o, { col: '#7ad8e8', m: { av: 0.6 } }); } }],
    [4.4, (g, e, C, dt) => { if (every(C, 'r', rp(g, 0.75 / m), dt, 0.2)) ringW(g, e.x, e.y, rc(g, 20), 0.7, rand(0, 1), { col: '#c8f0ff', life: 22 }); }], // ultra-slow: they pile up
    [3.4, (g, e, C, dt) => { if (every(C, 't', rp(g, 0.5 / m), dt, 0.2)) { const n = rc(g, 8), o = rand(0, TAU), dir = Math.random() < 0.5 ? 1 : -1; for (let k = 0; k < n; k++) wb(g, e.x, e.y, o + (k / n) * TAU, rs(g, 4), { col: '#ff6a7a', look: 'capsule', sz: 0.8, white: false, dmg: 42, m: { turnAt: rand(0.5, 1), turnBy: (dir * Math.PI) / 2 } }); } }], // a sharp right-angle turn
    [4, (g, e, C, dt) => { pinch(g, C, dt, 3.2, 2.6, 4.6); if (every(C, 'x', rp(g, 0.9), dt, 0.8)) rotor(g, e.x, e.y, 5, 0.6, 1.3, 2.4, { look: 'shuriken', col: '#ffd84a', sz: 1, white: false, dmg: 50, off: rand(0, 1) }); }],
    [3, (g, e, C, dt) => { if (every(C, 'h', rp(g, 0.1 / m), dt, 0.2)) for (let k = 0; k < 3; k++) wb(g, e.x, e.y, rand(0, TAU), rs(g, rand(7, 9.5)), { col: '#f4f8ff', sz: 0.6 }); }],
    [4.2, (g, e, C, dt) => { C.a = (C.a || 0) + 1.3 * dt; if (every(C, 's', rp(g, 0.11 / m), dt, 0)) for (const [cx, cy, o] of [[e.x, e.y, 0], [A.x0 + 3, A.top + 2, 1], [A.x1 - 2, A.top + 2, 2]]) for (let k = 0; k < 4; k++) wb(g, cx, cy, C.a * (o === 1 ? -1 : 1) + (k * TAU) / 4 + o, 3, { col: ['#7ad8e8', '#c8f0ff', '#ff8aa8'][o], sz: 0.65, m: { av: 0.3 } }); }], // the densest
  ];
  const angelCycle = (m) => [
    [3, (g, e, C, dt) => { if (every(C, 'r', rp(g, 0.45 / m), dt, 0.2)) { C.o = (C.o || 0) + 0.17; ringW(g, e.x, e.y, rc(g, 20), rs(g, 6.5), C.o, { col: '#fff0d0', sz: 0.65 }); } }],
    [3.2, (g, e, C, dt) => { if (every(C, 'w', rp(g, 1.3 / m), dt, 0.3)) { C.o = (C.o || 0) + 0.0327; ringW(g, e.x, e.y, 96, rs(g, 5.5), C.o, { col: '#ffe8a0', sz: 0.55 }); } }], // 96 directions, 3.75 degrees apart
    [3, (g, e, C, dt) => { if (every(C, 'l', rp(g, 0.7 / m), dt, 0.2)) { C.o = (C.o || 0) + 0.21; radialShort(g, e.x, e.y, rc(g, 12), C.o, 7, { follow: e, col: '#fff0b0' }); } }],
    [4.6, (g, e, C, dt) => { if (!C.on) { C.on = 1; laser(g, e.x, e.y + 0.8, toP(g, e.x, e.y), { follow: e, dy: 0.8, len: 34, w: 4, warn: 1.3, dur: 2.8, wv: 0.1 * (g.p.x < e.x ? -1 : 1), col: '#fff4c0', dmg: 95 }); }
      C.t = (C.t || 0) + dt; if (C.t > 1.2 && every(C, 'b', rp(g, 0.14), dt, 0)) for (const s of [-1, 1]) wb(g, e.x + s * 2.6, e.y + 0.6, DOWN + s * 0.5 + Math.sin(C.t * 3) * 0.3, rs(g, 5.5), { col: '#ffe8a0', sz: 0.6 }); }], // the great beam, with bullet lines alongside
  ];
  const tpMove = (g, e, S, dt) => { if (S.fade > 0) { S.fade -= dt; e.flash = 0.1; } S.tp = (S.tp ?? 3.4) - dt; if (S.tp <= 0) { S.tp = rand(3, 4.5); teleport(g, e, S, clampX(A.cx + rand(-7, 7)), A.top + rand(-0.5, 2.5)); } };
  /** The Dream Angel's timeout: when a phase drags on, she stops playing fair. */
  const angelFire = (m) => (g, e, S, dt) => { if (S.t > 40 / m) { if (!S.to2) { S.to2 = 1; g.announce('The Elder Dream Angel grows impatient! Lasers everywhere!'); }
      if (every(S, 'tl', rp(g, 0.9), dt, 0)) { const o = rand(0, TAU); for (let k = 0; k < 5; k++) laser(g, e.x, e.y, o + (k / 5) * TAU, { follow: e, len: 30, w: 1.5, warn: 0.6, dur: 0.8, wv: 0.5, col: '#ffb070' }); } if (every(S, 'tb', rp(g, 0.25), dt, 0)) ringW(g, e.x, e.y, rc(g, 14), rs(g, 6), rand(0, 1), { col: '#fff0d0' }); return; }
    cycle(g, e, S, dt, angelCycle(m)); };

  return {
    lbramble: { title: 'Thorns in the Hedgerow', phases: [
      { below: 1, name: 'Four Whims', move: hover(5, 0.6), fire(g, e, S, dt) { shuffleRun(g, e, S, dt, WHIMS); } },
      { below: 0.66, name: 'Scattered Briars', move: hover(3, 0.4), fire(g, e, S, dt) { if (every(S, 'f', rp(g, 0.7), dt, 0.3)) { const n = rc(g, 5 + Math.round((1 - e.hp / e.max) * 12)), base = DOWN + rand(-0.5, 0.5), sp = rand(1.2, 2.2); for (let k = 0; k < n; k++) wb(g, e.x, e.y, base + (k / Math.max(1, n - 1) - 0.5) * sp + rand(-0.08, 0.08), rs(g, rand(3, 4.6)), { col: '#9adc6a' }); } } },
      { below: 0.33, name: 'Bursting Bloom', move: hover(2, 0.3), fire(g, e, S, dt) { if (every(S, 'r', rp(g, 0.8), dt, 0.3)) { S.o = (S.o || 0) + rand(0.1, 0.4); ringW(g, e.x, e.y, rc(g, 16), rs(g, 3.4), S.o, { col: '#c8a0ff' }); if ((S.n = (S.n || 0) + 1) % 2) ringW(g, e.x, e.y, rc(g, 8), 2.2, S.o + 0.2, { col: '#9adc6a', look: 'flower', sz: 0.9 }); } } },
    ] },
    lbat: { title: 'Guardian of the Lake of Blood', phases: [
      { below: 1, name: 'Red Tide', move: hover(4, 0.5), fire(g, e, S, dt) { cycle(g, e, S, dt, batCycle(1)); } },
      { below: 0.5, name: 'Blood Moon Rising', move: hover(5, 0.7), fire(g, e, S, dt) { cycle(g, e, S, dt, batCycle(1.2)); } },
    ] },
    lgate: { title: 'Keeper of the Dream Mansion', phases: [
      { below: 1, name: 'Breaking Floor', move: hover(3, 0.35), fire(g, e, S, dt) { if (!S.sc) { S.sc = 1; scythe(g, e, 1); }
        cycle(g, e, S, dt, [[3.6, (g, e, C, dt) => { if (every(C, 't', rp(g, 0.45), dt, 0)) tiles(g, rc(g, 2)); }], [3, () => {}], [3, (g, e, C, dt) => { if (every(C, 'r', rp(g, 0.7), dt, 0.2)) ringW(g, e.x, e.y, rc(g, 16), rs(g, 3.6), rand(0, 1), { col: '#d8d0e8' }); }]]); } },
      { below: 0.5, name: 'Reaping Dance', move: wander(4, 2.4), fire(g, e, S, dt) { if (!S.sc) { S.sc = 1; scythe(g, e, scale(g).extra ? 2 : 1); } shuffleRun(g, e, S, dt, gateMix); } },
    ] },
    lwitch: { title: 'Magician of the Starlit Broom', shield: (e) => (bitsOf(e).length ? 0.2 : 0), phases: [
      { below: 1, name: 'Bare Hands', move: wander(3, 2.6), fire(g, e, S, dt) { shuffleRun(g, e, S, dt, witchBare); } },
      { below: 0.8, name: 'Four Satellites', move: (g, e, S, dt) => { wander(2.6, 3)(g, e, S, dt); S.orb = (S.orb || 0) + 1.1 * dt; bitsOf(e).forEach((q) => { const a = S.orb + (q.slot / 4) * TAU; q.x = e.x + Math.cos(a) * 2.6; q.y = e.y + Math.sin(a) * 1.8; }); },
        fire(g, e, S, dt) { if (!S.bits) { S.bits = 1; e.parts = (e.parts || []).filter((q) => !q.dead); for (let i = 0; i < 4; i++) { const q = g.spawnEnemy('lbit' + i, e.x, e.y); q.owner = e; q.slot = i; q.aggro = true; e.parts.push(q); } g.announce('Four satellites circle the witch: she takes little damage until they fall!'); }
          if (bitsOf(e).length) { shuffleRun(g, e, S, dt, witchBits); return; }
          if (!S.alone) { S.alone = 1; S.cur = null; g.announce('The satellites are gone! The witch changes her tactics.'); }
          const idle = g.t - (e.lHit || 0) > 4; shuffleRun(g, e, S, dt * (idle ? 1.4 : 1), witchAlone); } }, // left alone too long, she gets aggressive
    ] },
    lkeeper: { title: 'Keeper of the Two-Heart Orbs', phases: [
      { below: 1, name: 'Winding Beams', move: hover(4, 0.4), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [4, (g, e, C, dt) => { if (!C.l) { C.l = 1; for (const s of [-1, 1]) laser(g, e.x, e.y, DOWN + s * 0.9, { follow: e, len: 30, w: 1.1, warn: 0.9, dur: 2.6, wv: -s * 0.55, col: '#b8a0ff' }); } }],
        [3.4, (g, e, C, dt) => { if (every(C, 'd', rp(g, 0.5), dt, 0.2)) { const n = rc(g, 8), o = rand(0, TAU); for (let k = 0; k < n; k++) wb(g, e.x, e.y, o + (k / n) * TAU, rs(g, 3.2), { col: '#d8c8ff', look: 'capsule', sz: 0.8, m: { turnAt: 0.8, turnBy: rand(0.9, 1.4) * (k % 2 ? 1 : -1) } }); } }],
      ]); } },
      { below: 0.83, name: 'Orbs of Two Hearts', move: hover(3, 0.5), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3.6, (g, e, C, dt) => { if (every(C, 'o', rp(g, 1.4), dt, 0.2)) { const n = rc(g, 6), o = rand(0, TAU); for (let k = 0; k < n; k++) big(g, e.x, e.y, o + (k / n) * TAU, rs(g, 3.6), { look: 'yinyang', col: '#3a2a5a', sz: 1.7, bounce: 2, life: 11, dmg: 60 }); } }],
        [3.4, (g, e, C, dt) => { if (every(C, 'r', rp(g, 0.25), dt, 0)) ringW(g, e.x, e.y, rc(g, 8), rs(g, 6.5), rand(0, 1), { col: '#f4f6ff', sz: 0.6 }); accel(g, e, C, dt, true); }],
      ]); } },
      { below: 0.66, name: 'Closing Talismans', move: hover(2, 0.4), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [4, (g, e, C, dt) => { pinch(g, C, dt); if (every(C, 'a', rp(g, 0.6), dt, 0.5)) fanW(g, e.x, e.y, toP(g, e.x, e.y), 3, 0.25, rs(g, 6), { col: '#ff6a6a', look: 'capsule', sz: 0.8, white: false, dmg: 42 }); }],
        [3, (g, e, C, dt) => { if (every(C, 's', rp(g, 0.55), dt, 0.2)) { const n = rc(g, 18), o = rand(0, TAU); for (let k = 0; k < n; k++) wb(g, e.x, e.y, o + (k / n) * TAU + rand(-0.08, 0.08), rs(g, rand(2.8, 4)), { col: '#e8e0ff' }); } }],
      ]); } },
      { below: 0.5, name: 'Orb Procession', move: hover(5, 0.5), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [4, (g, e, C, dt) => { if (every(C, 'o', rp(g, 0.45), dt, 0.2)) big(g, e.x, e.y, DOWN + rand(-1.2, 1.2), rs(g, rand(3, 4.5)), { look: 'yinyang', col: '#3a2a5a', sz: 1.5, bounce: 3, life: 12, dmg: 60 }); }],
        [3, (g, e, C, dt) => { if (every(C, 'f', rp(g, 0.7), dt, 0.2)) { C.o = (C.o || 0) + 1; fanW(g, e.x, e.y, DOWN + (C.o % 3 - 1) * 0.15, rc(g, 13), 2.2, rs(g, 4.4), { col: '#f4f6ff' }); } }],
      ]); } },
      { below: 0.33, name: 'Five-Way Rite', move: hover(3, 0.6), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [4, (g, e, C, dt) => { pinch(g, C, dt, 2.4, 2.6, 4.4); if (every(C, 'a', rp(g, 0.5), dt, 0.4)) wb(g, e.x, e.y, toP(g, e.x, e.y), rs(g, 7), { col: '#ff6a6a', look: 'capsule', sz: 0.8, white: false, dmg: 42 }); }],
        [3, (g, e, C, dt) => { if ((C.n || 0) < 3 && every(C, 'f', 0.28, dt, 0.2)) { C.n = (C.n || 0) + 1; fanW(g, e.x, e.y, DOWN, 5, 1.3, rs(g, 5.2), { col: '#fff4f4', sz: 0.8 }); } if (C.n >= 3 && every(C, 'rs', 1.2, dt, 1.2)) C.n = 0; }],
      ]); } },
      { below: 0.16, name: 'Last Prayer Storm', move: hover(2, 0.5), fire(g, e, S, dt) { S.a = (S.a || 0) + 0.9 * dt; if (every(S, 'r', rp(g, 0.13), dt, 0.2)) ringW(g, e.x, e.y, rc(g, 9), rs(g, 4.2), S.a + Math.sin(S.t) * 0.4, { col: '#f4f6ff', sz: 0.65 }); } },
    ] },
    lflorist: { title: 'The Flower Youkai of the Sun Garden', phases: [
      { below: 1, name: 'Garden Waltz', move: hover(4, 0.4), fire(g, e, S, dt) { cycle(g, e, S, dt, [[3.6, (g, e, C, dt) => sideFans(g, e, C, dt)], [3.4, (g, e, C, dt) => spiralFlower(g, e, C, dt)], [3, (g, e, C, dt) => accel(g, e, C, dt)], [4, (g, e, C, dt) => bounceOrbs(g, e, C, dt)]]); } },
      { below: 0.55, name: 'Petals Closing', move: hover(3, 0.4), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3.4, (g, e, C, dt) => { e.lInv = false; accel(g, e, C, dt, true); }],
        [4, (g, e, C, dt) => { pinch(g, C, dt, 3); }],
        [4.8, (g, e, C, dt) => { e.lInv = true; e.chargeT = Math.max(0, 1.2 - (C.t = (C.t || 0) + dt)); greatLaser(g, e, C, dt); if (C.t > 1 && every(C, 's', rp(g, 0.7), dt, 0)) { C.o = (C.o || 0) + 0.26; radialShort(g, e.x, e.y, rc(g, 10), C.o, 5, { follow: e }); } if (C.t > 4.6) e.lInv = false; }], // survive it: she can't be hurt
      ]); } },
      { below: 0.2, name: 'Double Bloom', move: hover(2, 0.3), fire(g, e, S, dt) { e.lInv = false; if (every(S, 'f', rp(g, 1.4), dt, 0.3)) { const a = toP(g, e.x, e.y); fanW(g, e.x, e.y, a, rc(g, 15), 2.2, rs(g, 4), { col: '#ff6aa8', look: 'petal' }); S.two = 0.35; S.ta = a + 0.07; } if (S.two > 0) { S.two -= dt; if (S.two <= 0) fanW(g, e.x, e.y, S.ta, rc(g, 15), 2.2, rs(g, 4.6), { col: '#ffd0e8', look: 'petal' }); } } },
    ] },
    lbloom: { title: 'Full Bloom Under the Parasol', phases: [
      { below: 1, form: 0, name: 'Turning Garden', move: (g, e, S, dt) => { setTwin(g, e, false); ghost(e, false); hover(4, 0.4)(g, e, S, dt); }, fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3.6, (g, e, C, dt) => { if (every(C, 'r', rp(g, 1), dt, 0.2)) { C.d = -(C.d || -1); for (const [n, r, w, dr] of [[8, 0.6, 1.2, 1.6], [12, 1.2, -0.8, 1.2]]) rotor(g, e.x, e.y, rc(g, n), r, w * C.d, dr, { col: '#ff9ac8', look: 'petal', off: rand(0, 1) }); } }],
        [3.2, (g, e, C, dt) => spiralFlower(g, e, C, dt)],
        [3.2, (g, e, C, dt) => { if (every(C, 'd', rp(g, 0.09), dt, 0)) { C.k = (C.k || 0) + 1; wb(g, A.x0 + 0.5 + ((C.k * 2.39) % (A.x1 - A.x0)), A.y0 + 0.4, DOWN, rs(g, rand(3.6, 5)), { col: '#ffe0f0', sz: 0.65 }); } }],
      ]); } },
      { below: 0.875, form: 0, name: 'Encircled', move: hover(3, 0.4), fire(g, e, S, dt) { surround(g, e, S, dt); if (every(S, 'w', rp(g, 1.2), dt, 0.6)) fanW(g, e.x, e.y, toP(g, e.x, e.y), 3, 0.4, 5); } },
      { below: 0.75, form: 2, name: 'Ghost Bloom', move: hover(3, 0.5), fire(g, e, S, dt) { ghost(e, S.t < 9); if (S.t < 9) confusion(g, e, S, dt); else surround(g, e, S, dt, 1.8); } },
      { below: 0.625, form: 0, name: 'Two Florists', move: duoMove, fire: duoFire(0) },
      { below: 0.5, form: 2, name: 'Ghost Pursuit', move: (g, e, S, dt) => { setTwin(g, e, false); hover(3, 0.6)(g, e, S, dt); }, fire(g, e, S, dt) { ghost(e, S.t < 8); if (every(S, 'a', rp(g, S.t < 8 ? 0.22 : 0.4), dt, 0.2)) fanW(g, e.x, e.y, toP(g, e.x, e.y), 3, 0.2, rs(g, 8.5), { col: '#d8e8ff', sz: 0.7 }); } },
      { below: 0.375, form: 0, name: 'Two Florists Again', move: (g, e, S, dt) => { ghost(e, false); duoMove(g, e, S, dt); }, fire: duoFire(1) },
      { below: 0.25, form: 1, name: 'Parasol Open', move: (g, e, S, dt) => { setTwin(g, e, false); ghost(e, false); e.def._form = 1; hover(3, 0.5)(g, e, S, dt); }, fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3, (g, e, C, dt) => { if (every(C, 's', rp(g, 0.06), dt, 0.2)) wb(g, e.x, e.y + 0.6, DOWN + rand(-1, 1), rs(g, rand(9, 12)), { col: '#fff0f8', sz: 0.55 }); }],
        [3, (g, e, C, dt) => { if (every(C, 'l', rp(g, 0.6), dt, 0.2)) { C.o = (C.o || 0) + 0.2; radialShort(g, e.x, e.y, rc(g, 12), C.o, 6.5, { follow: e }); } }],
        [4, (g, e, C, dt) => { if ((C.n || 0) < rc(g, 4) && every(C, 'm', 0.6, dt, 0.2)) { C.n = (C.n || 0) + 1; missileFoe(g, e.x + rand(-1.5, 1.5), e.y + 0.6); } }],
      ]); } },
      { below: 0.1, form: 1, name: 'Final Bloom', move: hover(2, 0.3), fire(g, e, S, dt) { finalBloom(g, e, S, dt); } },
    ] },
    lorb: { title: 'A Light Without a Name', phases: [
      { below: 1, name: 'Hum', move: hover(5, 0.8), fire(g, e, S, dt) { S.a = (S.a || 0) + 1.2 * dt; if (every(S, 'r', rp(g, 0.18), dt, 0.2)) for (let k = 0; k < 4; k++) wb(g, e.x, e.y, S.a + (k * TAU) / 4, rs(g, 3.6), { col: '#c8f0ff', sz: 0.7 }); if (every(S, 'b', rp(g, 1.6), dt, 1)) ringW(g, e.x, e.y, rc(g, 16), 2.6, rand(0, 1), { col: '#e8f8ff' }, toP(g, e.x, e.y), 0.6); } },
      { below: 0.5, name: 'Glare', move: hover(6, 1), fire(g, e, S, dt) { S.a = (S.a || 0) - 1.6 * dt; if (every(S, 'r', rp(g, 0.14), dt, 0.2)) for (let k = 0; k < 5; k++) wb(g, e.x, e.y, S.a + (k * TAU) / 5, rs(g, 4.2), { col: '#c8f0ff', sz: 0.7 }); if (every(S, 'l', rp(g, 1.8), dt, 1)) radialShort(g, e.x, e.y, 8, rand(0, 1), 6, { follow: e, col: '#c8f0ff' }); } },
    ] },
    lmaid: { title: 'The Younger Sister of the Dream World', phases: [
      { below: 1, name: 'Dream Service', move: tpMove, fire(g, e, S, dt) { cycle(g, e, S, dt, maidCycle(1)); } },
      { below: 0.5, name: 'Nightmare Service', move: tpMove, fire(g, e, S, dt) { cycle(g, e, S, dt, maidCycle(1.25)); } },
    ] },
    langel: { title: 'The Elder Sister of the Dream World', phases: [
      { below: 1, name: 'Wings of Dawn', move: tpMove, fire: angelFire(1) },
      { below: 0.5, name: 'Wings of Dusk', move: tpMove, fire: angelFire(1.3) },
    ] },
  };
}

/* ====================================================================== art (all original) */
export function bloomArt(E2, POLY) {
  const girl = (x, cx, h, o) => { // a small chibi figure: dress, face, hair, with options
    E2(x, 'rgba(0,0,0,.3)', cx, h - 5, 18, 5); POLY(x, o.dress, [[cx - 16, h - 8], [cx + 16, h - 8], [cx + 9, h - 38], [cx - 9, h - 38]]); if (o.trim) { x.fillStyle = o.trim; x.fillRect(cx - 15, h - 12, 30, 3); }
    E2(x, '#f6dcc4', cx, h - 48, 10, 10); E2(x, o.hair, cx, h - 54, 12, 8); x.fillStyle = o.hair; x.fillRect(cx - 12, h - 54, 4, 14); x.fillRect(cx + 8, h - 54, 4, 14); E2(x, o.eye || '#2a1a2a', cx - 4, h - 47, 1.4, 2); E2(x, o.eye || '#2a1a2a', cx + 4, h - 47, 1.4, 2);
  };
  const SIZE = { lbramble: [72, 80], lbat: [104, 84], lgate: [96, 104], lwitch: [80, 96], lkeeper: [88, 92], lflorist: [96, 104], lbloom: [104, 112], lorb: [64, 64], lmaid: [72, 88], langel: [120, 104], lbit0: [28, 28], lbit1: [28, 28], lbit2: [28, 28], lbit3: [28, 28], lbloomtwin: [104, 112], lmissile: [24, 24] };
  const parasol = (x, cx, top, open, col) => { if (open) { POLY(x, col, [[cx - 40, top + 18], [cx, top], [cx + 40, top + 18]]); for (let k = -3; k <= 3; k++) { x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx + k * 13, top + 18); x.stroke(); } x.fillStyle = '#5a3a2a'; x.fillRect(cx - 1, top, 2, 40); }
    else { x.save(); x.translate(cx + 22, top + 30); x.rotate(0.35); POLY(x, col, [[-4, -30], [4, -30], [2, 10], [-2, 10]]); x.fillStyle = '#5a3a2a'; x.fillRect(-1, 10, 2, 14); x.restore(); } };
  const florist = (x, w, h, form, f) => { const cx = w / 2; if (form === 2) x.globalAlpha = 0.45; if (form === 1) parasol(x, cx, 6, true, '#ff8ab8'); girl(x, cx, h, { dress: '#f4e8d8', trim: '#c84a7a', hair: '#b8a0e8' });
    for (let k = 0; k < 3; k++) E2(x, '#ff6aa8', cx - 6 + k * 6, h - 30 + (k % 2) * 3, 2.6, 2.6); if (form !== 1) parasol(x, cx, h - 70, false, '#ff8ab8'); E2(x, '#ffd84a', cx + 9, h - 58 - f, 2.4, 2.4); x.globalAlpha = 1; };
  const ART = {
    lbramble(x, w, h, f) { const cx = w / 2; for (const s of [-1, 1]) POLY(x, 'rgba(180,240,160,.5)', [[cx + s * 6, h - 40], [cx + s * 30, h - 58 - f * 2], [cx + s * 26, h - 36]]); girl(x, cx, h, { dress: '#4a9a4a', trim: '#2a5a2a', hair: '#8a5ac8' }); for (let k = 0; k < 5; k++) POLY(x, '#3a6a2a', [[cx - 10 + k * 5, h - 60], [cx - 8 + k * 5, h - 68], [cx - 6 + k * 5, h - 60]]); },
    lbat(x, w, h, f) { const cx = w / 2; for (const s of [-1, 1]) { POLY(x, '#4a1a2a', [[cx + s * 8, h - 40], [cx + s * 50, h - 62 + f * 4], [cx + s * 44, h - 44], [cx + s * 36, h - 50], [cx + s * 28, h - 36]]); } girl(x, cx, h, { dress: '#8a1a2a', trim: '#ffd0d0', hair: '#e8d8a0', eye: '#c8202a' }); },
    lgate(x, w, h, f) { const cx = w / 2; x.save(); x.translate(cx + 26, h - 50); x.rotate(-0.3 + f * 0.05); x.fillStyle = '#5a3a2a'; x.fillRect(-2, -40, 4, 74); POLY(x, '#d8dce8', [[0, -40], [-34, -36], [-40, -24], [-6, -32]]); x.restore();
      girl(x, cx, h, { dress: '#2a2430', hair: '#e8c870' }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) { x.fillStyle = '#e8e0f0'; x.fillRect(cx - 12 + i * 6, h - 34 + j * 7, 6, 7); } },
    lwitch(x, w, h, f) { const cx = w / 2; x.fillStyle = '#6a4a2a'; x.fillRect(cx - 34, h - 22, 68, 4); POLY(x, '#c8a050', [[cx + 34, h - 26], [cx + 44, h - 20], [cx + 34, h - 14]]); girl(x, cx, h - 4, { dress: '#2a2a3a', trim: '#f4f4ff', hair: '#e8c060' });
      POLY(x, '#1a1a24', [[cx - 18, h - 58], [cx + 18, h - 58], [cx + 4, h - 92 + f], [cx - 2, h - 84]]); x.fillStyle = '#1a1a24'; x.fillRect(cx - 20, h - 60, 40, 4); E2(x, '#ffd84a', cx + 2, h - 70, 2.4, 2.4); },
    lkeeper(x, w, h, f) { const cx = w / 2; girl(x, cx, h, { dress: '#6a4aa8', trim: '#f4f4ff', hair: '#2a2a3a' }); x.fillStyle = '#f4f4ff'; x.fillRect(cx - 9, h - 38, 18, 10); for (const s of [-1, 1]) { const ox = cx + s * 32, oy = h - 52 + Math.sin(f * 3 + s) * 3; E2(x, '#0a0614', ox, oy, 10, 10); E2(x, '#f4f4ff', ox, oy, 8, 8); x.fillStyle = '#3a2a5a'; x.beginPath(); x.arc(ox, oy, 8, Math.PI / 2, Math.PI * 1.5); x.fill(); E2(x, '#3a2a5a', ox, oy + 4, 4, 4); E2(x, '#f4f4ff', ox, oy - 4, 4, 4); } },
    lflorist: (x, w, h, f) => florist(x, w, h, 0, f),
    lbloom: (x, w, h, form, f) => florist(x, w, h, form, f),
    lbloomtwin: (x, w, h, f) => { x.globalAlpha = 0.85; florist(x, w, h, 0, f); x.globalAlpha = 1; },
    lorb(x, w, h, f) { const cx = w / 2; x.globalAlpha = 0.4 + f * 0.2; E2(x, '#c8f0ff', cx, cx, 30, 30); x.globalAlpha = 1; E2(x, '#4a8ab8', cx, cx, 20, 20); E2(x, '#c8f0ff', cx, cx, 14, 14); E2(x, '#ffffff', cx - 4, cx - 4, 5, 5); },
    lmaid(x, w, h, f) { const cx = w / 2; girl(x, cx, h, { dress: '#1a2a5a', trim: '#f4f4ff', hair: '#d8dce8' }); x.fillStyle = '#f4f4ff'; x.fillRect(cx - 7, h - 36, 14, 22); for (const s of [-1, 1]) POLY(x, '#3ac8c8', [[cx + s * 4, h - 60], [cx + s * 14, h - 66 - f], [cx + s * 14, h - 56]]); x.fillStyle = '#f4f4ff'; x.fillRect(cx - 10, h - 63, 20, 3); },
    langel(x, w, h, f) { const cx = w / 2; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) E2(x, '#f4f4ff', cx + s * (18 + k * 10), h - 52 - k * 4 + f * 2, 10, 16 - k * 2, s * 0.5); girl(x, cx, h, { dress: '#3a5ac8', trim: '#ffd84a', hair: '#2a1a2a' }); x.strokeStyle = '#ffd84a'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, h - 66, 9, 3, 0, 0, Math.PI * 2); x.stroke(); },
    lmissile(x, w, h, f) { const c = w / 2; E2(x, '#3a3a44', c, c, 8, 5); E2(x, '#ff6aa8', c + 6, c, 3, 3); E2(x, f ? '#ffe08a' : '#ffb070', c - 8, c, 3, 2); },
  };
  for (let i = 0; i < 4; i++) ART['lbit' + i] = (x, w, h, f) => { const c = w / 2; E2(x, '#0a0614', c, c, 11, 11); E2(x, ['#ffd84a', '#ff8a4a', '#8ad8ff', '#c8a0ff'][i], c, c, 9, 9); x.fillStyle = '#ffffff'; x.fillRect(c - 1, c - 6 - f, 2, 12); x.fillRect(c - 6 - f, c - 1, 12, 2); };
  return { ART, SIZE };
}
