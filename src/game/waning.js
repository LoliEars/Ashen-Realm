// The Hall of the Waning Moon: the second shrine hall (it reuses the hall framework in prayer.js).
//  Stage 1 the Brass Crawler        a walking siege engine: narrow and wide fans, radial bursts that grow denser each
//                                   loop, and twin side lasers with a safe lane between them, in a fixed cycle
//  Stage 2 the Hollow Armor         an empty suit of armour with a greatsword, in a fixed order: crescent slashes, V and
//                                   diamond slash formations (with a visible charge) plus stray shots, a white fan, a
//                                   green fan, another white fan, then two laser volleys (outer lanes, then centre lanes)
//  Stage 3 the Five Votive Plaques  five separate plaques, each with its own HP, emitter and drift; they change formation
//  Stage 4 the Clockwork Astronomer four orbiting planets resist damage for it until destroyed; five attacks in random
//                                   order; destroying every planet unleashes the Grand Alignment
//  Stage 5 the Eclipse Mirror       five attack groups; the last group only appears on Hard and Lunatic
//  Extra   the Sky Leviathan        rung from the altar after the Mirror falls: five phases of pellets, rings, lanes,
//                                   bouncing shells, lasers and explosions, and a final blast when it dies
// Everything here is original. Counts, speeds and timings are design values (approximations of the requested feel).
export const WANING = ['brasscrawler', 'hollowarmor', 'votivecourt', 'astronomer', 'eclipsemirror'];
export const WANING_EXTRA = 'skyleviathan';

export function waningBosses(H) {
  const { A, every, per, cnt, scale, toP, wb, big, fanW, ringW, laser, boom, rotor, cycle, go, clampX, rand, pick, TAU } = H;
  const DOWN = Math.PI / 2, BL = '#6aa8ff', GR = '#7bdc6a';
  const parts = (e) => (e.parts || []).filter((q) => !q.dead);
  // the Clockwork Astronomer's five attacks, picked at random (never the same twice in a row)
  const ASTRO = {
    chain: { dur: 3.2, fn(g, e, C, dt) { if (every(C, 'c', per(g, 1), dt, 0.2)) { C.a = toP(g, e.x, e.y); C.k = 0; } if (C.k < 8 && every(C, 's', 0.06, dt, 0)) { big(g, e.x, e.y, C.a, 6.5, { look: 'fire', col: '#ff8a4a', sz: 1, dmg: 45 }); C.k++; } } },
    sweepLR: { dur: 2.6, fn(g, e, C, dt) { sweep(g, e, C, dt, 1); } },
    sweepRL: { dur: 2.6, fn(g, e, C, dt) { sweep(g, e, C, dt, -1); } },
    four: { dur: 2.8, fn(g, e, C, dt) { if (every(C, 'f', per(g, 0.9), dt, 0.3)) { const a = toP(g, e.x, e.y); for (let k = 0; k < 4; k++) wb(g, e.x, e.y, a + (k - 1.5) * 0.05, 13, { col: '#fff8d0', sz: 0.8 }); } } },
    fan: { dur: 3, fn(g, e, C, dt) { if (every(C, 'f', per(g, 1), dt, 0.3)) { C.o = (C.o || 0) + 1; fanW(g, e.x, e.y, DOWN + (C.o % 2 ? 0.25 : -0.25), cnt(g, 15), 2.4, 4.2, { col: '#ffe0a0' }); } } },
  };
  function sweep(g, e, C, dt, dir) { C.u = Math.min(1, (C.u || 0) + dt / 2.2); const x = dir > 0 ? A.x0 + 1 + C.u * (A.x1 - A.x0 - 1) : A.x1 - C.u * (A.x1 - A.x0 - 1); if (every(C, 's', per(g, 0.07), dt, 0)) wb(g, x, e.y + 0.5, DOWN + rand(-0.12, 0.12), 6, { col: '#ffe0a0' }); C.x = x; }
  const formation = (k, i) => { // five slots for each formation
    const f = [(j) => [A.cx + (j - 2) * 4.2, A.top], (j) => [A.cx + (j - 2) * 3.6, A.top + Math.abs(j - 2) * 1.6], (j) => [A.cx + Math.cos(Math.PI + (j / 4) * Math.PI) * 8, A.top + 2 - Math.sin((j / 4) * Math.PI) * 2.5],
      (j) => [A.cx + Math.cos(-DOWN + (j / 5) * TAU) * 4, A.top + 2 + Math.sin(-DOWN + (j / 5) * TAU) * 3], (j) => [A.cx + (j - 2) * 4.4, A.top + (j % 2 ? 2.6 : 0)]];
    return f[k % f.length](i);
  };
  const PLAQUE_FIRE = [ // straight down / angled spread / streams / staggered volley / radial
    (g, q, C, dt) => { if (every(C, 'a', per(g, 0.22), dt)) wb(g, q.x, q.y + 0.6, DOWN, 5, { col: q.def.pal[0] }); },
    (g, q, C, dt) => { if (every(C, 'a', per(g, 1.3), dt, 0.4)) fanW(g, q.x, q.y, DOWN + (q.x < A.cx ? 0.35 : -0.35), cnt(g, 5), 0.8, 4.4, { col: q.def.pal[0] }); },
    (g, q, C, dt) => { if (every(C, 'a', per(g, 1.6), dt, 0.8)) { C.k = 6; C.ang = toP(g, q.x, q.y); } if (C.k > 0 && every(C, 's', 0.08, dt, 0)) { C.k--; for (const o of [-0.18, 0.18]) wb(g, q.x, q.y, C.ang + o, 6, { col: q.def.pal[0] }); } },
    (g, q, C, dt) => { if (every(C, 'a', per(g, 1.2), dt, 0.6)) { C.v = (C.v || 0) + 1; for (let k = 0; k < 3; k++) wb(g, q.x, q.y, DOWN + (k - 1) * 0.3 + (C.v % 2) * 0.15, 3.4 + k * 0.6, { col: q.def.pal[0] }); } },
    (g, q, C, dt) => { if (every(C, 'a', per(g, 2), dt, 1)) ringW(g, q.x, q.y, cnt(g, 10), 3, rand(0, 1), { col: q.def.pal[0] }); },
  ];
  /** Mirror attack pieces, shared between its groups (m speeds them up in the powered-up group). */
  const M = {
    r16(g, e, C, dt, m = 1) { if (every(C, 'r', per(g, 1.3 / m), dt, 0.2)) { ringW(g, e.x, e.y, 16, 3.8 * m, rand(0, 1)); C.five = 0.45; } if (C.five > 0) { C.five -= dt; if (C.five <= 0) fanW(g, e.x, e.y, toP(g, e.x, e.y), 5, 0.8, 5 * m); } },
    charge(g, e, C, dt, m = 1) { if (!C.ph) { C.ph = 1; C.home = { x: e.x, y: e.y }; C.to = { x: clampX(g.p.x), y: A.y1 - 4 }; }
      if (C.ph === 1 && go(e, C.to.x, C.to.y, 14 * m, dt)) { C.ph = 2; ringW(g, e.x, e.y, 16, 4 * m, rand(0, 1)); } else if (C.ph === 2 && go(e, C.home.x, C.home.y, 8, dt)) { C.ph = 3; } },
    rot(g, e, C, dt, n = 12, m = 1) { if (every(C, 'o', per(g, 1.6 / m), dt, 0.2)) { C.d = -(C.d || -1); rotor(g, e.x, e.y, cnt(g, n), 0.8, 0.9 * C.d, 1.5 * m, { look: 'orb', sz: 1.5, col: '#e8e0ff', white: false, dmg: 55 }); } },
    sides(g, e, C, dt, m = 1, fast = false) { if (every(C, 's', per(g, 1.4 / m), dt, 0.2)) { for (const x of [A.x0 + 1.5, A.x1 - 0.5]) fanW(g, x, A.top - 1, DOWN + (x < A.cx ? 0.35 : -0.35), cnt(g, 7), 1, 4 * m); C.c = 0.5; }
      if (C.c > 0) { C.c -= dt; if (C.c <= 0) fanW(g, e.x, e.y, toP(g, e.x, e.y), 3, 0.35, (fast ? 8 : 5.5) * m); } },
    stars(g, e, C, dt, m = 1) { if (every(C, 'st', per(g, 1.1 / m), dt, 0.3)) { C.o = (C.o || 0) + 0.4; for (let k = 0; k < 4; k++) wb(g, e.x, e.y, C.o + (k * TAU) / 4, 4.2 * m, { look: 'star', col: '#ffe08a', sz: 1.1, white: false, dmg: 50, bounce: 2, life: 11 }); } },
  };
  return {
    brasscrawler: { title: 'Siege Engine of the Outer Gate', phases: [
      { below: 1, name: 'Advance', move(g, e, S) { if ((S.ci || 0) % 3 !== 2) e.x = A.cx + Math.sin(S.t * 0.4) * 6; e.y = A.top; }, fire(g, e, S, dt) { cycle(g, e, S, dt, crawlerCycle(1)); } },
      { below: 0.5, name: 'Overdrive', move(g, e, S) { if ((S.ci || 0) % 3 !== 2) e.x = A.cx + Math.sin(S.t * 0.6) * 7; e.y = A.top; }, fire(g, e, S, dt) { cycle(g, e, S, dt, crawlerCycle(1.3)); } },
    ] },
    hollowarmor: { title: 'The Blade Without a Bearer', phases: [
      { below: 1, name: 'Empty Kata', move(g, e, S, dt) { armorMove(g, e, S, dt); }, fire(g, e, S, dt) { cycle(g, e, S, dt, armorCycle(1)); } },
      { below: 0.45, name: 'Rusted Fury', move(g, e, S, dt) { armorMove(g, e, S, dt); }, fire(g, e, S, dt) { cycle(g, e, S, dt, armorCycle(1.25)); } },
    ] },
    votivecourt: { title: 'Prayers Written in Wood', hidden: true,
      init(g, e) { e.parts = []; for (let i = 0; i < 5; i++) { const q = g.spawnEnemy('votive' + i, A.cx, A.y0); q.x = A.cx + (i - 2) * 3; q.y = A.y0 + 1; q.court = e; q.slot = i; q.ph = rand(0, TAU); q.aggro = true; e.parts.push(q); } },
      phases: [
        { below: 1, name: 'Five Plaques', move(g, e, S, dt) { plaqueTick(g, e, S, dt, 1); }, fire() {} },
        { below: 0.41, name: 'Last Prayers', move(g, e, S, dt) { plaqueTick(g, e, S, dt, 1.35); }, fire() {} },
      ] },
    astronomer: { title: 'Keeper of the Brass Heavens',
      init(g, e) { e.parts = []; for (let i = 0; i < 4; i++) { const q = g.spawnEnemy('planet' + i, e.x, e.y); q.owner = e; q.slot = i; q.aggro = true; e.parts.push(q); } },
      phases: [{ below: 1, name: 'Orrery in Motion', move(g, e, S, dt) { astroMove(g, e, S, dt); }, fire(g, e, S, dt) { astroFire(g, e, S, dt); } }] },
    eclipsemirror: { title: 'The Face That Swallows the Moon', phases: [
      { below: 1, name: 'First Quarter', move: mirrorMove, fire(g, e, S, dt) { cycle(g, e, S, dt, [[2.8, (g, e, C, dt) => M.r16(g, e, C, dt)], [3.4, (g, e, C, dt) => M.charge(g, e, C, dt)], [4, (g, e, C, dt) => M.rot(g, e, C, dt)]]); } },
      { below: 0.8, name: 'Waxing Spiral', move: mirrorMove, fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3.6, (g, e, C, dt) => { if (every(C, 'w', per(g, 0.9), dt, 0.2)) { C.d = -(C.d || -1); for (const [r, n, w] of [[0.8, 10, 1.1], [1.6, 14, -0.7]]) rotor(g, e.x, e.y, cnt(g, n), r, w * C.d, 1.8, { col: '#f4f4ff' }); } }],
        [3, (g, e, C, dt) => M.sides(g, e, C, dt)],
        [4.4, (g, e, C, dt) => { M.rot(g, e, C, dt, 12); if (C.t2 === undefined) { C.t2 = 0; C.to = { x: clampX(A.cx + (e.x < A.cx ? 6 : -6)), y: A.top + 1 }; } C.t2 += dt; if (C.t2 > 1.6) go(e, C.to.x, C.to.y, 5, dt); }], // breakaway: the formation stays put while she leaves it
      ]); } },
      { below: 0.6, name: 'Full Glare', move: mirrorMove, fire(g, e, S, dt) { cycle(g, e, S, dt, [[2.6, (g, e, C, dt) => M.sides(g, e, C, dt, 1.15, true)], [3.6, (g, e, C, dt) => M.stars(g, e, C, dt)], [4, (g, e, C, dt) => M.rot(g, e, C, dt, 20, 1.15)]]); } },
      { below: 0.4, name: 'Waning Fury', move: mirrorMove, fire(g, e, S, dt) { cycle(g, e, S, dt, [ // the earlier groups, powered up
        [2.4, (g, e, C, dt) => M.r16(g, e, C, dt, 1.25)], [3, (g, e, C, dt) => M.charge(g, e, C, dt, 1.2)], [3.4, (g, e, C, dt) => { M.rot(g, e, C, dt, 16, 1.2); M.stars(g, e, C, dt, 0.8); }], [2.6, (g, e, C, dt) => M.sides(g, e, C, dt, 1.25, true)]]); } },
      { below: 0.2, name: 'New Moon', need: (g) => scale(g).extra, move: mirrorMove, fire(g, e, S, dt) { cycle(g, e, S, dt, [ // Hard and Lunatic only
        [3.2, (g, e, C, dt) => { if (every(C, 'b', per(g, 0.5), dt)) fanW(g, e.x, e.y, toP(g, e.x, e.y) + rand(-0.3, 0.3), 3, 0.6, 3.6, { col: BL, sz: 1.1, white: false, dmg: 50 }); if (every(C, 'w', per(g, 0.18), dt)) wb(g, e.x, e.y, DOWN + rand(-1.3, 1.3), 8.5); }],
        [3.2, (g, e, C, dt) => { if (every(C, 'f', per(g, 0.8), dt, 0.2)) { C.k = (C.k || 0) + 1; const a = toP(g, e.x, e.y); if (C.k % 2) fanW(g, e.x, e.y, a, 5, 0.9, 5, { col: BL, sz: 1.1, white: false, dmg: 50 }); else for (let j = 0; j < 4; j++) wb(g, e.x, e.y, a + Math.PI / 4 + (j * TAU) / 4, 5, { col: BL, sz: 1.1, white: false, dmg: 50 }); } }],
        [3.6, (g, e, C, dt) => { C.sp = (C.sp || 0) + 1.1 * dt; if (every(C, 's', per(g, 0.16), dt)) for (let j = 0; j < 3; j++) wb(g, e.x, e.y, C.sp + (j * TAU) / 3, 4, { col: BL, sz: 1, white: false, dmg: 50 }); if (every(C, 'x', per(g, 1.2), dt, 0.6)) ringW(g, e.x, e.y, cnt(g, 12), 3, C.sp, { col: '#cfe0ff' }); }],
      ]); } },
    ] },
    skyleviathan: { title: 'The Airship That Ate the Clouds', deathBoom: true, phases: [
      { below: 1, name: 'Broadside Rain', move: levMove(0), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3, (g, e, C, dt) => { if (every(C, 'p', per(g, 0.12), dt)) { const k = Math.floor(rand(0, 4)); wb(g, e.x - 4.5 + k * 3, e.y + 1, DOWN + rand(-0.15, 0.15), 7.5, { sz: 0.6 }); } }],
        [3, (g, e, C, dt) => { if (every(C, 'a', per(g, 1.3), dt, 0.3)) { fanW(g, e.x, e.y + 1, toP(g, e.x, e.y), cnt(g, 7), 0.9, 5); for (const s of [-1, 1]) boom(g, g.p.x + s * 3.2, g.p.y - 0.5, { r: 1.8 }); } }],
        [3.4, (g, e, C, dt) => { C.low = 1; if (every(C, 'r', per(g, 0.55), dt, 0.2)) { C.o = (C.o || 0) + 0.13; ringW(g, e.x, e.y + 1, cnt(g, 18), 5.5, C.o, { sz: 0.6 }); } }],
      ]); } },
      { below: 0.8, name: 'Siege Circle', move: levMove(0), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [2.4, (g, e, C, dt) => { if (!C.done) { C.done = 1; const n = 10, gap = Math.floor(rand(0, n)); for (let k = 0; k < n; k++) { if (k === gap || k === (gap + 1) % n) continue; const a = (k / n) * TAU; boom(g, g.p.x + Math.cos(a) * 2.6, g.p.y + Math.sin(a) * 2.6, { r: 1.3, warn: 1 }); } } }],
        [2.6, (g, e, C, dt) => { if (every(C, 'r', per(g, 0.45), dt, 0.1)) { C.o = (C.o || 0) + 0.11; ringW(g, e.x, e.y + 1, cnt(g, 20), 7, C.o, { sz: 0.6 }); } }],
        [3.4, (g, e, C, dt) => { if (every(C, 'l', per(g, 0.16), dt)) { C.v = C.v ?? (Math.random() < 0.5 ? 0 : 1); for (let x = A.x0 + 1 + C.v * 1.5; x <= A.x1; x += 3) wb(g, x, A.y0 + 0.5, DOWN, 6.5, { sz: 0.6 }); } if (every(C, 'sw', 1.2, dt)) C.v = 1 - (C.v || 0); }],
      ]); } },
      { below: 0.6, name: 'Shells and Searchlights', move: levMove(1), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [4, (g, e, C, dt) => { if (every(C, 'b', per(g, 0.9), dt, 0.2)) for (const s of [-1, 1]) big(g, e.x + s * 3, e.y + 1, DOWN + s * 0.12, 4, { col: '#c8a878', sz: 1.9, bounce: 3, life: 12 }); if (every(C, 'L', per(g, 2), dt, 0.8)) laser(g, e.x, e.y + 1, DOWN, { follow: e, dy: 1, len: 24, w: 1.4, warn: 0.9, dur: 1.1, col: '#ffe08a' }); }],
        [4.4, (g, e, C, dt) => { C.n = C.n || 0; if (every(C, 'b', per(g, 0.7), dt, 0.2)) { C.n++; const a = DOWN + Math.sin(C.n * 1.7) * 0.9; big(g, e.x, e.y + 1, a, 3.6 + (C.n % 3) * 0.6, { col: '#c8a878', sz: 1.9, bounce: 3, life: 12 }); } if (every(C, 'L', per(g, 1.6), dt, 0.5)) laser(g, e.x, e.y + 1, DOWN, { follow: e, dy: 1, len: 24, w: 1.4, warn: 0.8, dur: 1, col: '#ffe08a' }); }],
      ]); } },
      { below: 0.4, name: 'Targeted Bombardment', move: levMove(0), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3.2, (g, e, C, dt) => { if (!C.row) { C.row = 1; const a = toP(g, e.x, e.y); for (let k = 1; k <= 8; k++) boom(g, e.x + Math.cos(a) * k * 2, e.y + Math.sin(a) * k * 2, { r: 1.2, warn: 0.7 + k * 0.08 }); } if (C.row && every(C, 'p', per(g, 0.12), dt, 1.2)) wb(g, e.x + rand(-4, 4), e.y + 1, DOWN, 7, { sz: 0.6 }); }],
        [3.6, (g, e, C, dt) => { if (every(C, 'r', per(g, 0.7), dt, 0.2)) ringW(g, e.x, e.y + 1, cnt(g, 16), 5, rand(0, 1), { sz: 0.6 }); if (every(C, 'x', per(g, 1.8), dt, 0.6)) for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.78; boom(g, g.p.x + Math.cos(a) * 1.8, g.p.y + Math.sin(a) * 1.8, { r: 1.2, warn: 0.9 + k * 0.12 }); } }],
      ]); } },
      { below: 0.2, name: 'Last Sortie', move: levMove(1), fire(g, e, S, dt) { cycle(g, e, S, dt, [
        [3, (g, e, C, dt) => { if (every(C, 'a', per(g, 0.6), dt, 0.2)) fanW(g, e.x, e.y + 1, toP(g, e.x, e.y), cnt(g, 5), 0.5, 6.5, { sz: 0.6 }); if (every(C, 'x', per(g, 1.6), dt, 0.5)) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; boom(g, g.p.x + Math.cos(a) * 2.2, g.p.y + Math.sin(a) * 2.2, { r: 1.1, warn: 0.9 + k * 0.08 }); } }],
        [3, (g, e, C, dt) => { if (every(C, 'c', per(g, 0.09), dt)) { C.k = (C.k || 0) + 1; for (const lane of [-2, 0, 2]) wb(g, e.x + lane * 2.2 + Math.sin(C.k * 0.5) * 1.5, e.y + 1, DOWN, 9, { look: 'capsule', col: '#ffb0b0', sz: 0.9, white: false, dmg: 45 }); } }],
        [3.6, (g, e, C, dt) => { if (every(C, 'r', per(g, 0.6), dt, 0.2)) ringW(g, e.x, e.y + 1, cnt(g, 18), 5.5, rand(0, 1), { sz: 0.6 }); if (!C.ten) { C.ten = 1; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; boom(g, g.p.x + Math.cos(a) * (1.5 + (k % 2) * 1.6), g.p.y + Math.sin(a) * (1.5 + (k % 2) * 1.6), { r: 1, warn: 0.8 + k * 0.15 }); } } }],
      ]); } },
    ] },
  };

  function crawlerCycle(m) {
    return [
      [2.4, (g, e, C, dt) => { if (every(C, 'f', per(g, 0.8 / m), dt, 0.2)) { C.n = (C.n || 0) + 1; const wide = C.n % 2 === 0; fanW(g, e.x, e.y + 0.8, DOWN, cnt(g, wide ? 11 : 7), wide ? 2 : 0.9, 4.6 * m, { col: '#ffe8c0' }); } }],
      [2.6, (g, e, C, dt, k) => { if (every(C, 'r', per(g, 1.1 / m), dt, 0.3)) { C.o = (C.o || 0) + 0.21; ringW(g, e.x, e.y, cnt(g, 12 + Math.min(8, k * 2)), 3.6 * m, C.o, { col: '#ffd0a0' }); } }],
      [3.4, (g, e, C) => { if (!C.on) { C.on = 1; for (const s of [-1, 1]) laser(g, e.x + s * 2.6, e.y + 0.6, DOWN, { follow: e, dx: s * 2.6, dy: 0.6, len: 30, w: 1.7, warn: 1.2, dur: 1.8, col: '#ff8a4a' }); } }],
    ];
  }
  function armorMove(g, e, S, dt) { if ((S.ci || 0) % 8 === 7) return; S.mt = (S.mt ?? 0) - dt; if (S.mt <= 0 || !S.to) { S.to = { x: clampX(A.cx + rand(-6, 6)), y: A.top + rand(-0.5, 1) }; S.mt = 2.2; } go(e, S.to.x, S.to.y, 3.5, dt); }
  function armorCycle(m) {
    const slash = [1.3, (g, e, C, dt) => { if (!C.sl) { C.sl = 1; const a = toP(g, e.x, e.y); H.slash(e, a); big(g, e.x + Math.cos(a), e.y + Math.sin(a), a, 4.2 * m, { look: 'wave', col: '#e8f0ff', sz: 1.7, dmg: 60 }); } }];
    const form = (diamond) => [2.8, (g, e, C, dt) => { C.t = (C.t || 0) + dt; e.chargeT = C.t < 0.9 ? 0.9 - C.t : 0; if (C.t >= 0.9 && !C.go) { C.go = 1; const a = toP(g, e.x, e.y) + rand(-0.3, 0.3); H.slash(e, a);
      const pts = diamond ? [[1, 0], [0, 1], [-1, 0], [0, -1]] : [[0, 0], [-1, -1], [1, -1]]; // a V points at you; a diamond surrounds its centre
      const line = (x0, y0, x1, y1, n) => { for (let k = 0; k <= n; k++) { const u = k / n, px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * u, c = Math.cos(a), s = Math.sin(a), wx = e.x + px * c - py * s, wy = e.y + px * s + py * c; wb(g, wx, wy, a, 4.4 * m, { col: '#f4f4ff' }); } };
      if (diamond) for (let k = 0; k < 4; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[(k + 1) % 4]; line(x0 * 1.6, y0 * 1.6, x1 * 1.6, y1 * 1.6, cnt(g, 4)); } else { line(0.8, 0, -0.8, -2, cnt(g, 5)); line(0.8, 0, -0.8, 2, cnt(g, 5)); }
      for (let k = 0; k < cnt(g, 6); k++) wb(g, e.x, e.y, a + rand(-1, 1), rand(3, 5.5), { col: '#c8c8d8', sz: 0.6 }); } }];
    const fan = (col) => [2, (g, e, C, dt) => { if (every(C, 'f', per(g, 0.9 / m), dt, 0.2)) { C.s = (C.s || 1.1) + 0.25; fanW(g, e.x, e.y, DOWN, cnt(g, 9), Math.min(2, C.s), col === GR ? 3.8 : 4.6, col === GR ? { col: GR, look: 'leaf', m: { acc: -2.2, min: 1.6 } } : { col: '#f4f4ff' }); } }];
    const lasers = [4.6, (g, e, C, dt) => { C.t = (C.t || 0) + dt; if (!C.a) { C.a = 1; for (const x of [A.x0 + 2, A.x0 + 5, A.x1 - 4, A.x1 - 1]) laser(g, x, A.y0, DOWN, { len: A.y1 - A.y0 + 2, w: 2, warn: 1.1, dur: 1.2, col: '#b8c8ff' }); } // outer lanes: stay in the middle
      if (C.t > 2.4 && !C.b) { C.b = 1; for (const dx of [-1.6, 0, 1.6]) laser(g, A.cx + dx, A.y0, DOWN, { len: A.y1 - A.y0 + 2, w: 1.7, warn: 1.1, dur: 1.2, col: '#b8c8ff' }); } }]; // then the centre: run for the edges
    return [slash, slash, slash, form(false), form(true), fan('#fff'), fan(GR), fan('#fff'), lasers].map(([d, f]) => [d / Math.sqrt(m), f]);
  }
  function plaqueTick(g, court, S, dt, m) {
    const live = parts(court); court.x = A.cx; court.y = A.y0 - 2; court.hp = Math.max(1, (court.max * live.length) / 5);
    if (every(S, 'fmT', 6, dt, 0)) { S.fmi = (S.fmi ?? -1) + 1; S.rot = (S.rot || 0) + 1; } // a new formation (and new jobs for each plaque) every 6s
    for (const q of court.parts) { if (q.dead) continue; q.ph += dt; const [tx, ty] = formation(S.fmi || 0, q.slot); go(q, tx + Math.sin(q.ph * 1.3) * 0.5, ty + Math.cos(q.ph) * 0.4, 3 + q.slot * 0.4, dt);
      const C = (q.prC ||= {}); g._shooter = q; PLAQUE_FIRE[(q.slot + (S.rot || 0)) % 5](g, q, C, dt * m); }
    if (!live.length) g.prPartsDone(court);
  }
  function astroMove(g, e, S, dt) { S.mt = (S.mt ?? 0) - dt; if (S.mt <= 0 || !S.to) { S.to = { x: clampX(A.cx + rand(-5, 5)), y: A.top + rand(0, 1.5) }; S.mt = 3; } if (!S.cur || !S.cur.startsWith('sweep')) go(e, S.to.x, S.to.y, 2.6, dt);
    S.orb = (S.orb || 0) + 0.9 * dt; (e.parts || []).forEach((q) => { if (q.dead) return; const a = S.orb + (q.slot / 4) * TAU; q.x = e.x + Math.cos(a) * 3; q.y = e.y + Math.sin(a) * 2.2; const C = (q.prC ||= {}); g._shooter = q; if (every(C, 'r', per(g, 2.2), dt, 0.6 + q.slot * 0.5)) ringW(g, q.x, q.y, cnt(g, 8), 3.2, rand(0, 1), { col: q.def.pal[0] }); }); g._shooter = e; }
  function astroFire(g, e, S, dt) {
    if (!e.aligned && !parts(e).length) { e.aligned = 1; S.grand = 3.4; g.announce('The planets fall… the Grand Alignment!'); }
    if (S.grand > 0) { S.grand -= dt; e.chargeT = Math.max(0, S.grand - 2.2); if (S.grand < 2.2 && !S.gl) { S.gl = 1; for (let k = 0; k < 6; k++) laser(g, e.x, e.y, (k / 6) * TAU + 0.2, { follow: e, len: 26, w: 1.2, warn: 0.9, dur: 1.6, wv: 0.35, col: '#ffd84a' }); } if (S.grand < 1.6 && every(S, 'gr', 0.4, dt, 0)) ringW(g, e.x, e.y, cnt(g, 24), 4, rand(0, 1), { col: '#ffe08a' }); return; }
    const press = e.aligned ? 1.2 : 1; // once the planets are gone, the pressure rises
    if (!S.cur || (S.ct = (S.ct || 0) + dt) >= ASTRO[S.cur].dur) { const keys = Object.keys(ASTRO).filter((k) => k !== S.cur); S.cur = pick(keys); S.ct = 0; S.C = {}; }
    ASTRO[S.cur].fn(g, e, S.C, dt * press);
  }
  function mirrorMove(g, e, S, dt) { const C = S.cs; if (C && (C.ph || C.t2 > 1.6)) return; e.y += (A.top - e.y) * Math.min(1, dt * 2); e.x += (A.cx + Math.sin(S.t * 0.5) * 5 - e.x) * Math.min(1, dt); }
  function levMove(track) { return (g, e, S, dt) => { const low = S.cs?.low ? 3 : 0, tx = track ? clampX(g.p.x + (g.p.x < A.cx ? 3 : -3)) : A.cx + Math.sin(S.t * 0.35) * 4; e.x += (tx - e.x) * Math.min(1, dt * (track ? 1.2 : 0.8)); e.y += (A.top + low - e.y) * Math.min(1, dt * 1.5); }; }
}
