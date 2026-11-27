// Dungeon boss scripts. A boss runs a looping list of "moves" per phase. Every move is a telegraphed, dodgeable
// attack (gaps to slip through, safe lanes, delayed ground circles, aimed lines you can sidestep).
// Moves receive the Game (g), the boss (e), the move params (mv), per-move state (S) and the player (p).
const TAU = Math.PI * 2, col = (e) => e.def.pal[0], toP = (e, p) => Math.atan2(p.y - e.y, p.x - e.x);
const wrap = (a) => (((a + Math.PI) % TAU) + TAU) % TAU - Math.PI;

/** Seconds a move takes before the next one starts. */
export const moveEnd = (mv) => (mv.wind || 0) + (mv.dur || 0) + (mv.count ? (mv.count - 1) * mv.every : 0) + (mv.rest ?? 1);

export const MOVES = {
  // Ring of bullets with a safe gap (aimed at you, or random); repeats. Slip through the gap.
  gapring: {
    tick(g, e, mv, S, dt, p) {
      if (S.g >= mv.count || S.t < S.g * mv.every) return; S.g++;
      const gapA = mv.aim === false ? S.a + S.g * 1.3 : toP(e, p) + (mv.off || 0), step = TAU / mv.n;
      for (let i = 0; i < mv.n; i++) { const a = i * step; if (Math.abs(wrap(a - gapA)) < (mv.gap * step) / 2) continue; g.bullet(e.x, e.y, a, mv.spd || 5, mv.dmg, { col: col(e), life: 5 }); }
    },
  },
  // Slowly expanding rings with several evenly spaced safe gaps; keep to a gap as they pass.
  pulse: {
    tick(g, e, mv, S) {
      if (S.g >= mv.count || S.t < S.g * mv.every) return; S.g++;
      const off = S.a + S.g * 0.45, step = TAU / mv.n, per = Math.round(mv.n / (mv.gaps || 2));
      for (let i = 0; i < mv.n; i++) { if (i % per < mv.gap) continue; g.bullet(e.x, e.y, i * step + off, mv.spd || 3.4, mv.dmg, { col: col(e), life: 6 }); }
    },
  },
  // Rotating arms of bullets; the lanes between arms are the safe space.
  spiral: {
    tick(g, e, mv, S, dt) {
      if (S.t > mv.dur) return; S.acc += mv.rate * dt;
      while (S.acc >= 1) { S.acc -= 1; S.a += mv.w / mv.rate; for (let k = 0; k < mv.arms; k++) g.bullet(e.x, e.y, S.a + (k * TAU) / mv.arms, mv.spd, mv.dmg, { col: col(e), life: 5 }); }
    },
  },
  // A moving line of bullets across the room with a gap that is NOT where you are standing.
  wall: {
    tick(g, e, mv, S, dt, p) {
      if (S.g >= mv.count || S.t < S.g * mv.every) return; S.g++;
      const a = toP(e, p) + (mv.off || 0), nx = -Math.sin(a), ny = Math.cos(a), lat = (p.x - e.x) * nx + (p.y - e.y) * ny, gapAt = lat + (Math.random() < 0.5 ? -1 : 1) * (2.6 + Math.random() * 3);
      for (let s = -mv.w / 2; s <= mv.w / 2; s += mv.sp) { if (Math.abs(s - gapAt) < mv.gap / 2) continue; g.bullet(e.x + nx * s, e.y + ny * s, a, mv.spd, mv.dmg, { col: col(e), life: mv.life || 6 }); }
    },
  },
  // Bullets falling in columns from the boss's side toward where you stood when it began.
  rain: {
    begin(g, e, mv, S, p) { S.a = toP(e, p); },
    tick(g, e, mv, S, dt) {
      if (S.t > mv.dur) return; S.acc += mv.rate * dt;
      while (S.acc >= 1) { S.acc -= 1; const nx = -Math.sin(S.a), ny = Math.cos(S.a), s = (Math.random() - 0.5) * mv.w; g.bullet(e.x + nx * s - Math.cos(S.a) * 1.5, e.y + ny * s - Math.sin(S.a) * 1.5, S.a, mv.spd, mv.dmg, { col: col(e), life: 6 }); }
    },
  },
  // Ground circles that appear under and around you, then burst (damage + a ring of bullets) after a delay. Just step out.
  circles: {
    begin(g, e, mv, S, p) {
      for (let i = 0; i < mv.n; i++) { const o = i ? { x: p.x + (Math.random() - 0.5) * mv.spread * 2, y: p.y + (Math.random() - 0.5) * mv.spread * 2 } : { x: p.x, y: p.y }; g.hazard(o.x, o.y, mv.r, mv.wind + i * (mv.stag || 0.25), { n: mv.burst, dmg: mv.dmg, spd: mv.bspd || 4.5, col: col(e), src: e.def.name }); }
    },
  },
  // The boss marks a lane with a red line, then dashes down it. Sidestep the line.
  charge: {
    begin(g, e, mv, S, p) { S.a = toP(e, p); S.dist = mv.toP ? Math.max(3, Math.min(mv.dist, Math.hypot(p.x - e.x, p.y - e.y) + 0.5)) : mv.dist; g.tele({ x: e.x, y: e.y, ang: S.a, len: S.dist, w: mv.w || 1.6, t: mv.wind, col: '255,80,60' }); e.ai = 'turret'; },
    tick(g, e, mv, S) { if (!S.go && S.t >= mv.wind) { S.go = true; e.dash = { ang: S.a, t: S.dist / mv.spd, spd: mv.spd, trail: mv.trail, dmg: mv.dmg }; } },
  },
  // A sweeping line of bullets that rotates around the boss; a faint line shows where it starts. Move around the sweep.
  sweep: {
    begin(g, e, mv, S, p) { S.dir = Math.random() < 0.5 ? 1 : -1; S.a0 = toP(e, p) - (S.dir * mv.arc * Math.PI) / 360; g.tele({ x: e.x, y: e.y, ang: S.a0, len: mv.len, w: 0.5, t: mv.wind, col: '255,120,255' }); e.ai = 'turret'; },
    tick(g, e, mv, S, dt) {
      if (S.t < mv.wind || S.t > mv.wind + mv.dur) return; S.acc += dt; if (S.acc < 0.05) return; S.acc = 0;
      const f = (S.t - mv.wind) / mv.dur, a = S.a0 + (S.dir * f * mv.arc * Math.PI) / 180;
      for (let d = 1.2; d <= mv.len; d += 0.75) g.bullet(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, a, 0, mv.dmg, { col: col(e), life: 0.32 });
    },
  },
  // Slow orbs that curve toward you. Kite them in a wide arc until they expire.
  homing: {
    begin(g, e, mv) { for (let i = 0; i < mv.n; i++) { const a = (i / mv.n) * TAU; g.bullet(e.x + Math.cos(a) * 1.2, e.y + Math.sin(a) * 1.2, a, mv.spd, mv.dmg, { col: col(e), life: mv.life || 7, turn: mv.turn || 1.2 }); } },
  },
  // A stream of single aimed shots: strafe sideways to avoid them.
  aimstream: {
    tick(g, e, mv, S, dt, p) { if (S.g >= mv.n || S.t < S.g * mv.every) return; S.g++; g.bullet(e.x, e.y, toP(e, p) + (mv.fan ? (Math.random() - 0.5) * mv.fan : 0), mv.spd, mv.dmg, { col: col(e), life: 5 }); },
  },
  // Deliberate minions: marked spots light up for the wind-up, then stationary adds appear in a set formation and fire
  // their own simple pattern (crossfire, rings) that works with the boss's attacks. They expire after a while, and the
  // boss won't call more while any are alive. Formations: flank (either side of you), behind (opposite the boss),
  // ring (around the boss), corners (the arena diagonals).
  adds: {
    begin(g, e, mv, S, p) {
      if (g.enemies.some((x) => x.addOwner === e && !x.dead)) { S.skip = true; return; }
      S.pts = g.formation(e, p, mv.form, mv.n, mv.r);
      for (const q of S.pts) g.tele({ ring: true, x: q.x, y: q.y, r: 0.9, t: mv.wind, col: '255,214,120' });
    },
    tick(g, e, mv, S) { if (S.skip || S.done || S.t < mv.wind) return; S.done = true; for (const q of S.pts) g.spawnAdd(e, q, mv); },
  },
  // Shots that cycle through a list (a cutlass slash, then a cannonball, ...), aimed at you, one volley every `every` s.
  alternate: {
    tick(g, e, mv, S, dt, p) {
      if (S.g >= mv.n || S.t < S.g * mv.every) return; const sh = mv.shots[S.g % mv.shots.length], k = sh.n || 1, a = toP(e, p); S.g++;
      for (let i = 0; i < k; i++) g.bullet(e.x, e.y, a + ((i - (k - 1) / 2) * (sh.spread || 0) * Math.PI) / 180, sh.spd, sh.dmg, { col: sh.col || col(e), life: (sh.range || 10) / sh.spd, sz: sh.sz, look: sh.look, st: sh.st });
    },
  },
  // The boss flashes red and shouts (optionally armoring up), then fires a fan of large fast cannonballs, optionally with
  // a ring of small ones. The red flash is the warning: get some distance and watch the gaps.
  broadside: {
    begin(g, e, mv) { e.redT = mv.wind; if (mv.say) g.taunt(e, mv.say[Math.floor(Math.random() * mv.say.length)]); if (mv.armor) e.armorT = mv.wind + mv.armor; },
    tick(g, e, mv, S, dt, p) {
      if (S.go || S.t < mv.wind) return; S.go = true; const a = toP(e, p);
      for (let i = 0; i < mv.n; i++) g.bullet(e.x, e.y, a + ((i - (mv.n - 1) / 2) * mv.spread * Math.PI) / 180, mv.spd, mv.dmg, { col: '#2a2a30', life: 14 / mv.spd, sz: mv.sz || 2, look: 'cannon' });
      if (mv.small) for (let k = 0; k < mv.small.n; k++) g.bullet(e.x, e.y, a + (k + 0.5) * (TAU / mv.small.n), mv.small.spd, mv.small.dmg, { col: '#2a2a30', life: 12 / mv.small.spd, sz: 1.2, look: 'cannon' });
    },
  },
  // Run to the far side of the ship (opposite you across the mast) and order the ship's cannons to fire.
  relocate: {
    begin(g, e, mv, S, p) { const h = e.home, a = Math.atan2(h.y - p.y, h.x - p.x); S.dest = { x: h.x + Math.cos(a) * mv.r, y: h.y + Math.sin(a) * mv.r * 0.45 }; e.ai = 'turret'; },
    tick(g, e, mv, S, dt) {
      const dx = S.dest.x - e.x, dy = S.dest.y - e.y, dd = Math.hypot(dx, dy);
      if (dd > 0.4 && S.t < mv.dur) { const st = Math.min(dd, mv.spd * dt); g.moveBody(e, (dx / dd) * st, (dy / dd) * st, 0.45); }
      else if (!S.said) { S.said = true; if (!e.cannons && mv.say) g.taunt(e, mv.say[0]); e.cannons = true; }
    },
  },
  // Mama Megamoth's escorts: a squad of Mini Megamoths that circle her and fire unstable (wavy) shots. Tops the squad up to n.
  squad: {
    begin(g, e, mv) { const have = g.enemies.filter((x) => x.mom === e && !x.dead && !x.swarm).length; for (let i = have; i < mv.n; i++) g.mothling(e, { ring: 2.4, ang: (i / mv.n) * TAU }); },
  },
  // Phase 2 swarm: one group circles her (heals 5 HP/s each), one chases you (heals 10 HP/s each). She is invulnerable
  // until every one of them is dead. Spawns once.
  swarm: {
    begin(g, e, mv) { if (e.swarmed) return; e.swarmed = true; e.shieldAdds = true; for (let i = 0; i < mv.ring; i++) g.mothling(e, { ring: 2.6, ang: (i / mv.ring) * TAU, heal: 5, swarm: true }); for (let i = 0; i < mv.chase; i++) g.mothling(e, { chase: true, ang: (i / mv.chase) * TAU, heal: 10, swarm: true }); },
  },
  // Four shotguns at once (aimed at you, then at 90 degree steps) of unstable bullets.
  shotgun4: {
    tick(g, e, mv, S, dt, p) {
      if (S.g >= mv.count || S.t < S.g * mv.every) return; S.g++; const a0 = toP(e, p) + (S.g % 2 ? 0 : Math.PI / 4);
      for (let q = 0; q < 4; q++) for (let i = 0; i < mv.n; i++) g.bullet(e.x, e.y, a0 + (q * TAU) / 4 + ((i - (mv.n - 1) / 2) * mv.spread * Math.PI) / 180, mv.spd, mv.dmg, { col: col(e), life: 9 / mv.spd, wave: true });
    },
  },
  // A few mini butterflies flutter in around the boss (never more than `cap` at once).
  butterflies: {
    begin(g, e, mv) { const have = g.enemies.filter((x) => x.def.id === 'minibutterfly' && !x.dead).length; for (let i = 0; i < Math.min(mv.n, (mv.cap || 8) - have); i++) { const an = Math.random() * TAU, b = g.spawnEnemy('minibutterfly', e.x + Math.cos(an) * 2, e.y + Math.sin(an) * 2); b.x = e.x + Math.cos(an) * 2; b.y = e.y + Math.sin(an) * 2; b.aggro = true; } },
  },
  rest: {},
};

const M = (k, o) => ({ k, ...o });
const P = (moves, name, below = 1, o = {}) => ({ below, name, moves, ...o });

// Pirate Cave shots
const CUT = { look: 'cutlass', spd: 9, dmg: 22, range: 9 }, BALL = { look: 'cannon', sz: 1.4, spd: 7, dmg: 26, range: 10, col: '#2a2a30' };
const CUT2 = { ...CUT, n: 2, spread: 16 }, BALL3 = { ...BALL, n: 3, spread: 18 }, YELLOW = '#ffe24a';
const INSULTS = ['Macrocephalic baboon!', 'Antediluvian jobbernowl!', 'Ten thousand thundering typhoons!', 'You odd-toed ungulate!', 'Blue-blistering barnacles!'];

/** One unique script per dungeon boss. */
export const SCRIPTS = {
  megamoth: [ // Forest Maze: Mama Megamoth charges, swarms and stuns, trailing stunning moth dust wherever she goes
    P([M('charge', { toP: true, wind: 0.55, dist: 14, spd: 14, w: 1.4, dmg: 40, rest: 0.9 }), M('squad', { n: 4, rest: 0.2 }), M('charge', { toP: true, wind: 0.5, dist: 14, spd: 14, w: 1.4, dmg: 40, rest: 0.9 }),
      M('charge', { toP: true, wind: 0.5, dist: 14, spd: 14, w: 1.4, dmg: 40, rest: 0.9 }), M('butterflies', { n: 3, rest: 0.4 })], 'Hunt'),
    P([M('swarm', { ring: 5, chase: 4, pos: 'center', rest: 0.4 }), M('rest', { dur: 3, pos: 'mast', rest: 0 }), M('butterflies', { n: 2, pos: 'mast', rest: 1.5 })], 'Swarm', 0.6, { circle: 1.8 }),
    P([M('shotgun4', { count: 6, every: 0.7, n: 3, spread: 14, spd: 7, dmg: 26, pos: 'chase', rest: 0.6 }), M('butterflies', { n: 3, pos: 'chase', rest: 0.4 }), M('shotgun4', { count: 6, every: 0.6, n: 3, spread: 12, spd: 7.5, dmg: 26, pos: 'chase', rest: 0.6 })],
      'Nova', 0.3, { nova: true }),
  ],
  dreadstump: [ // Pirate Cave: Dreadstump the Pirate King on the deck of his ship
    P([M('aimstream', { n: 14, every: 0.16, spd: 11, dmg: 16, col: YELLOW, pos: 'retreat', rest: 0.6 }), M('aimstream', { n: 9, every: 0.12, fan: 0.3, spd: 12, dmg: 14, col: YELLOW, pos: 'retreat', rest: 1 })],
      'Rum', 1, { say: ["Hah! I'll drink my rum out of your skull!", "Hah! I'll cut ye into parrot crackers!"] }),
    P([M('alternate', { n: 8, every: 0.5, shots: [CUT, BALL], pos: 'orbit', rest: 0.5 }), M('alternate', { n: 8, every: 0.5, shots: [BALL, CUT], pos: 'orbit', rest: 0.6 }),
      M('broadside', { wind: 0.9, armor: 2, say: ['Eat cannonballs!'], n: 3, spread: 14, spd: 9, dmg: 45, sz: 2.2, pos: 'orbit', rest: 1 })], 'Arrrr', 0.75, { say: ['Arrrr...'] }),
    P([M('relocate', { r: 10, spd: 9, dur: 2.5, say: ['Fire the cannons!'], rest: 0.3 }), M('alternate', { n: 10, every: 0.55, shots: [CUT2, BALL3], pos: 'mast', rest: 0.6 }), M('alternate', { n: 10, every: 0.55, shots: [BALL3, CUT2], pos: 'mast', rest: 0.6 })],
      'Fire the cannons', 0.5, { say: ["I'll turn you into a hearth-rug!", 'Ye trifle with the strongest fleet on the high seas!'] }),
    P([M('alternate', { n: 10, every: 0.5, shots: [CUT2, BALL3], pos: 'mast', rest: 0.5 }), M('broadside', { wind: 0.8, say: INSULTS, n: 5, spread: 12, spd: 10, dmg: 48, sz: 2.2, small: { n: 14, spd: 6, dmg: 22 }, pos: 'mast', rest: 0.8 }),
      M('alternate', { n: 10, every: 0.5, shots: [BALL3, CUT2], pos: 'mast', rest: 0.5 })], 'Armored', 0.25, { armor: 1.5, cannons: true }),
  ],
  giantcrab: [ // Pirate Cave mini-boss: circles you, lobbing huge cannonballs and armor-breaking shell shards
    P([M('alternate', { n: 3, every: 0.9, shots: [{ look: 'cannon', sz: 2.6, spd: 6, dmg: 40, range: 11, col: '#2a2a30' }], pos: 'orbit', rest: 0.6 }),
      M('gapring', { n: 16, gap: 3, count: 2, every: 1.0, spd: 5, dmg: 26, st: ['broken', 3], col: '#b0b8c8', pos: 'orbit', rest: 0.8 }),
      M('spiral', { arms: 4, rate: 10, w: 0.6, dur: 3, spd: 6, dmg: 22, st: ['broken', 3], col: '#b0b8c8', pos: 'orbit', rest: 0.8 }),
      M('alternate', { n: 2, every: 0.7, shots: [{ look: 'cannon', sz: 2.4, n: 3, spread: 26, spd: 5.5, dmg: 40, range: 12, col: '#2a2a30' }], pos: 'orbit', rest: 1 })]),
  ],
  lich: [ // Hollow Crypt: soul rings, delayed grave circles and curving wisps
    P([M('gapring', { n: 26, gap: 3, count: 3, every: 1.0, spd: 4.6, dmg: 40, mv: 'orbit', rest: 1 }), M('circles', { n: 3, r: 2.2, wind: 1.3, spread: 4, burst: 8, dmg: 45, dur: 1.8, rest: 0.6, mv: 'orbit' }), M('homing', { n: 3, spd: 3.2, turn: 1.3, dmg: 38, life: 7, rest: 2, mv: 'orbit' }), M('adds', { e: 'bone', form: 'flank', n: 2, fire: 'aim', every: 1.4, spd: 6, dmg: 34, hp: 520, life: 10, wind: 0.9, rest: 1.2, mv: 'orbit' })]),
    P([M('spiral', { arms: 3, rate: 12, w: 1.0, dur: 4.5, spd: 4.4, dmg: 36, mv: 'still', rest: 1 }), M('wall', { count: 2, every: 1.6, w: 18, gap: 3.2, sp: 0.9, spd: 4, dmg: 42, mv: 'orbit', rest: 1.2 }), M('gapring', { n: 30, gap: 3, count: 4, every: 0.8, spd: 4.8, dmg: 40, rest: 1 })], 'Soulstorm', 0.5),
  ],
  brood: [ // Sunken Hive: stinger rain, a charging dive and a venom sweep
    P([M('rain', { dur: 5, rate: 6, w: 16, spd: 5, dmg: 40, mv: 'orbit', rest: 1.2 }), M('charge', { wind: 1.0, dist: 13, spd: 15, trail: 34, dmg: 55, w: 1.6, rest: 1.4 }), M('sweep', { arc: 140, wind: 0.9, dur: 3.2, len: 10, dmg: 42, rest: 1.2 }), M('adds', { e: 'larva', form: 'ring', n: 3, r: 5, fire: 'ring', shots: 8, every: 1.8, spd: 4, dmg: 34, hp: 600, life: 10, wind: 0.9, rest: 1.2, mv: 'orbit' })]),
    P([M('rain', { dur: 5, rate: 9, w: 18, spd: 5.4, dmg: 40, mv: 'orbit', rest: 0.8 }), M('charge', { wind: 0.8, dist: 14, spd: 16, trail: 34, dmg: 55, w: 1.6, rest: 0.6 }), M('charge', { wind: 0.8, dist: 14, spd: 16, trail: 34, dmg: 55, w: 1.6, rest: 1.2 }), M('aimstream', { n: 12, every: 0.16, spd: 8, dmg: 38, fan: 0.2, mv: 'orbit', rest: 1 })], 'Swarm frenzy', 0.45),
  ],
  tideseraph: [ // Drowned Sanctum: crashing wave walls, whirlpools and geyser circles
    P([M('wall', { count: 3, every: 1.5, w: 20, gap: 3.4, sp: 0.9, spd: 3.8, dmg: 44, off: 0, mv: 'orbit', rest: 1 }), M('pulse', { count: 3, every: 0.9, n: 24, gaps: 3, gap: 2, spd: 3.2, dmg: 42, rest: 1 }), M('circles', { n: 4, r: 2.4, wind: 1.3, spread: 5, burst: 10, dmg: 46, dur: 2, rest: 0.6, mv: 'orbit' })]),
    P([M('spiral', { arms: 4, rate: 12, w: -1.1, dur: 5, spd: 4.2, dmg: 38, mv: 'still', rest: 1 }), M('wall', { count: 4, every: 1.1, w: 22, gap: 3, sp: 0.9, spd: 4.2, dmg: 44, off: 0.6, rest: 1 }), M('sweep', { arc: 160, wind: 0.9, dur: 3.4, len: 11, dmg: 44, rest: 1 })], 'Maelstrom', 0.5),
  ],
  forgemaster: [ // Cinder Forge: hammer-slam circles, anvil shockwaves and a furnace charge
    P([M('circles', { n: 3, r: 2.8, wind: 1.2, spread: 3, burst: 12, dmg: 55, stag: 0.4, dur: 2, rest: 0.6, mv: 'chase' }), M('pulse', { count: 4, every: 0.8, n: 20, gaps: 2, gap: 2, spd: 3.6, dmg: 50, rest: 1, mv: 'still' }), M('charge', { wind: 1.1, dist: 12, spd: 14, trail: 40, dmg: 60, w: 1.8, rest: 1.4 })]),
    P([M('rain', { dur: 5, rate: 8, w: 16, spd: 5.2, dmg: 46, mv: 'orbit', rest: 1 }), M('circles', { n: 5, r: 2.6, wind: 1.1, spread: 5, burst: 10, dmg: 55, stag: 0.3, dur: 2.2, rest: 0.4 }), M('charge', { wind: 0.9, dist: 14, spd: 16, trail: 40, dmg: 60, w: 1.8, rest: 1 })], 'Molten fury', 0.5),
  ],
  bogtitan: [ // Rotting Mire: drifting bubbles, poison pools and a lunging tongue
    P([M('homing', { n: 5, spd: 2.8, turn: 1.1, dmg: 42, life: 9, mv: 'orbit', rest: 2.2 }), M('circles', { n: 4, r: 2.4, wind: 1.4, spread: 4, burst: 6, dmg: 44, bspd: 3.5, dur: 2, rest: 0.8, mv: 'orbit' }), M('charge', { wind: 1.4, dist: 11, spd: 9.5, trail: 30, dmg: 55, w: 1.8, rest: 1.6 })]),
    P([M('homing', { n: 6, spd: 3, turn: 1.3, dmg: 42, life: 9, rest: 1.2 }), M('gapring', { n: 22, gap: 3, count: 3, every: 1.1, spd: 3.8, dmg: 42, rest: 1 }), M('circles', { n: 6, r: 2.2, wind: 1.2, spread: 6, burst: 8, dmg: 44, bspd: 3.5, stag: 0.3, dur: 2.2, rest: 0.6 })], 'Boiling bog', 0.5),
  ],
  maw: [ // Abyss of Echoes: grinding void beams and collapsing rifts
    P([M('sweep', { arc: 200, wind: 1.0, dur: 4.5, len: 12, dmg: 55, rest: 1.2 }), M('spiral', { arms: 4, rate: 10, w: 0.8, dur: 4.5, spd: 4.4, dmg: 46, mv: 'still', rest: 1 }), M('circles', { n: 4, r: 2.4, wind: 1.3, spread: 5, burst: 10, dmg: 55, dur: 2, rest: 0.6, mv: 'still' })]),
    P([M('sweep', { arc: 200, wind: 0.9, dur: 4, len: 12, dmg: 55, rest: 0.4 }), M('sweep', { arc: 200, wind: 0.9, dur: 4, len: 12, dmg: 55, rest: 1 }), M('pulse', { count: 4, every: 0.8, n: 28, gaps: 3, gap: 2, spd: 3.6, dmg: 52, rest: 1, mv: 'still' }), M('adds', { e: 'voidling', form: 'corners', n: 4, fire: 'cross', every: 1.3, spd: 5, dmg: 44, hp: 900, life: 11, wind: 1.0, rest: 1.2, mv: 'still' })], 'Rift storm', 0.5),
  ],
  hollowwarden: [ // Wailing Gaol: cell-lock rings, scything chains, spike circles
    P([M('gapring', { n: 28, gap: 3, count: 4, every: 0.9, spd: 5, dmg: 52, mv: 'orbit', rest: 1 }), M('sweep', { arc: 150, wind: 0.9, dur: 3.4, len: 11, dmg: 52, rest: 1 }), M('circles', { n: 4, r: 2.2, wind: 1.1, spread: 4.5, burst: 8, dmg: 55, dur: 2, rest: 0.6, mv: 'orbit' })]),
    P([M('wall', { count: 3, every: 1.3, w: 20, gap: 3, sp: 0.9, spd: 4.4, dmg: 52, rest: 0.8 }), M('sweep', { arc: 170, wind: 0.8, dur: 3, len: 11, dmg: 52, rest: 0.2 }), M('sweep', { arc: 170, wind: 0.7, dur: 3, len: 11, dmg: 52, rest: 1 }), M('adds', { e: 'wailer', form: 'flank', n: 2, fire: 'aim', fan: 3, spread: 0.28, every: 1.5, spd: 6.5, dmg: 44, hp: 900, life: 11, wind: 0.9, rest: 1.2, mv: 'orbit' })], 'Lockdown', 0.5),
  ],
  gloamqueen: [ // Gloamwood Hollow: petal spirals, vine walls and drifting spores
    P([M('spiral', { arms: 5, rate: 13, w: 1.3, dur: 5, spd: 4.3, dmg: 44, mv: 'still', rest: 1 }), M('wall', { count: 3, every: 1.4, w: 20, gap: 3.2, sp: 0.9, spd: 4, dmg: 46, rest: 1, mv: 'orbit' }), M('homing', { n: 4, spd: 3, turn: 1.3, dmg: 42, life: 8, rest: 1.6, mv: 'orbit' }), M('adds', { e: 'sparkling', form: 'ring', n: 4, r: 6, fire: 'ring', shots: 6, every: 2, spd: 4, dmg: 38, hp: 500, life: 10, wind: 0.9, rest: 1.2, mv: 'orbit' })]),
    P([M('spiral', { arms: 7, rate: 14, w: -1.5, dur: 5.5, spd: 4.2, dmg: 44, mv: 'still', rest: 0.8 }), M('rain', { dur: 5, rate: 10, w: 18, spd: 5, dmg: 44, rest: 1, mv: 'orbit' }), M('circles', { n: 5, r: 2.4, wind: 1.2, spread: 5, burst: 10, dmg: 48, dur: 2, rest: 0.6 })], 'Full bloom', 0.5),
  ],
  marshal: [ // Ironbound Citadel: disciplined volleys, cannon lines and a shield-bash charge
    P([M('aimstream', { n: 12, every: 0.16, spd: 9, dmg: 50, fan: 0.25, mv: 'orbit', rest: 1 }), M('sweep', { arc: 90, wind: 1.1, dur: 2.2, len: 12, dmg: 54, rest: 1 }), M('charge', { wind: 1.0, dist: 13, spd: 15, trail: 45, dmg: 62, w: 1.8, rest: 1.4 })]),
    P([M('aimstream', { n: 16, every: 0.12, spd: 9.5, dmg: 50, fan: 0.3, mv: 'orbit', rest: 0.6 }), M('wall', { count: 3, every: 1.2, w: 20, gap: 3, sp: 0.9, spd: 4.6, dmg: 52, rest: 0.8 }), M('circles', { n: 4, r: 2.6, wind: 1.1, spread: 5, burst: 10, dmg: 56, dur: 2, rest: 0.6 }), M('adds', { e: 'halberdier', form: 'flank', n: 2, fire: 'aim', every: 1.1, spd: 8, dmg: 46, hp: 1000, life: 10, wind: 0.9, rest: 1.2, mv: 'orbit' })], 'Full assault', 0.5),
  ],
  rimewyrm: [ // Frostbitten Vault: icicle rain, frost rings and a diving charge
    P([M('rain', { dur: 5, rate: 8, w: 18, spd: 6, dmg: 46, mv: 'orbit', rest: 1 }), M('pulse', { count: 3, every: 0.9, n: 28, gaps: 3, gap: 2, spd: 3.4, dmg: 46, rest: 1, mv: 'orbit' }), M('charge', { wind: 1.0, dist: 14, spd: 16, trail: 36, dmg: 60, w: 1.8, rest: 1.4 })]),
    P([M('rain', { dur: 5, rate: 12, w: 20, spd: 6.2, dmg: 46, rest: 0.8, mv: 'orbit' }), M('spiral', { arms: 3, rate: 12, w: 1.2, dur: 4.5, spd: 4.4, dmg: 44, mv: 'still', rest: 0.8 }), M('wall', { count: 3, every: 1.1, w: 22, gap: 3, sp: 0.9, spd: 4.6, dmg: 48, rest: 1 }), M('adds', { e: 'frostling', form: 'behind', n: 3, fire: 'aim', every: 1.6, spd: 6, dmg: 40, hp: 700, life: 10, wind: 0.9, rest: 1.2, mv: 'orbit' })], 'Whiteout', 0.5),
  ],
  jester: [ // Lanternlight Fair: firework circles, confetti spirals and juggled orbs
    P([M('circles', { n: 4, r: 2.4, wind: 1.2, spread: 5, burst: 10, dmg: 52, stag: 0.35, dur: 2, rest: 0.6, mv: 'orbit' }), M('spiral', { arms: 4, rate: 12, w: -1.2, dur: 4.5, spd: 4.4, dmg: 44, mv: 'still', rest: 1 }), M('homing', { n: 4, spd: 3.2, turn: 1.4, dmg: 44, life: 7, rest: 1.8, mv: 'orbit' }), M('adds', { e: 'reveler', form: 'ring', n: 3, r: 5, fire: 'cross', every: 1.4, spd: 5, dmg: 42, hp: 700, life: 10, wind: 0.9, rest: 1.2, mv: 'orbit' })]),
    P([M('pulse', { count: 4, every: 0.8, n: 24, gaps: 3, gap: 2, spd: 3.6, dmg: 52, rest: 0.8, mv: 'still' }), M('wall', { count: 3, every: 1.2, w: 20, gap: 3, sp: 0.9, spd: 4.4, dmg: 52, rest: 0.8, mv: 'orbit' }), M('sweep', { arc: 160, wind: 0.9, dur: 3.2, len: 11, dmg: 52, rest: 1 })], 'Grand finale', 0.65),
    P([M('circles', { n: 6, r: 2.2, wind: 1.0, spread: 6, burst: 12, dmg: 54, stag: 0.25, dur: 2.2, rest: 0.4, mv: 'orbit' }), M('spiral', { arms: 6, rate: 14, w: 1.5, dur: 5, spd: 4.4, dmg: 46, mv: 'still', rest: 0.6 }), M('homing', { n: 6, spd: 3.4, turn: 1.5, dmg: 46, life: 7, rest: 1.2, mv: 'orbit' }), M('adds', { e: 'lanternwisp', form: 'corners', n: 4, fire: 'ring', shots: 8, every: 2.2, spd: 4, dmg: 42, hp: 600, life: 11, wind: 1.0, rest: 1.2, mv: 'orbit' })], 'Encore', 0.3),
  ],
  sovereign: [ // The Sovereign's Keep: the finale combines every pattern
    P([M('gapring', { n: 30, gap: 3, count: 4, every: 0.9, spd: 5, dmg: 70, mv: 'orbit', rest: 1 }), M('aimstream', { n: 12, every: 0.15, spd: 10, dmg: 66, fan: 0.25, mv: 'orbit', rest: 0.8 }), M('circles', { n: 5, r: 2.6, wind: 1.2, spread: 5, burst: 12, dmg: 70, dur: 2.2, rest: 0.6, mv: 'orbit' }), M('charge', { wind: 1.0, dist: 14, spd: 16, trail: 50, dmg: 75, w: 1.8, rest: 1.2 })]),
    P([M('spiral', { arms: 5, rate: 13, w: 1.2, dur: 5, spd: 4.6, dmg: 62, mv: 'still', rest: 0.8 }), M('wall', { count: 3, every: 1.2, w: 22, gap: 3, sp: 0.9, spd: 4.8, dmg: 66, rest: 0.8, mv: 'orbit' }), M('sweep', { arc: 190, wind: 0.9, dur: 4, len: 12, dmg: 68, rest: 1 }), M('adds', { e: 'dknight', form: 'flank', n: 2, fire: 'aim', fan: 3, spread: 0.3, every: 1.3, spd: 8, dmg: 58, hp: 1400, life: 11, wind: 1.0, rest: 1.2, mv: 'orbit' })], 'The court assembles', 0.66),
    P([M('pulse', { count: 4, every: 0.7, n: 30, gaps: 3, gap: 2, spd: 3.8, dmg: 68, rest: 0.6, mv: 'still' }), M('sweep', { arc: 200, wind: 0.8, dur: 4, len: 12, dmg: 70, rest: 0.2 }), M('sweep', { arc: 200, wind: 0.7, dur: 4, len: 12, dmg: 70, rest: 0.6 }), M('spiral', { arms: 7, rate: 15, w: -1.4, dur: 5, spd: 4.8, dmg: 62, mv: 'still', rest: 0.6 }), M('homing', { n: 6, spd: 3.6, turn: 1.5, dmg: 66, life: 7, rest: 1, mv: 'orbit' }), M('adds', { e: 'voidling', form: 'corners', n: 4, fire: 'cross', every: 1.2, spd: 5.5, dmg: 58, hp: 1200, life: 11, wind: 1.0, rest: 1.2, mv: 'orbit' })], 'Ashen ruin', 0.33),
  ],
};

/** Keepers: mini-bosses that seal each dungeon's boss chamber until they fall. Two moves each, themed to the dungeon. */
export const KEEPER_SCRIPTS = {
  crypt: [P([M('gapring', { n: 18, gap: 3, count: 2, every: 1.1, spd: 4.2, dmg: 36, mv: 'orbit', rest: 1.4 }), M('homing', { n: 3, spd: 3, turn: 1.2, dmg: 34, life: 7, mv: 'orbit', rest: 2 })])],
  hive: [P([M('rain', { dur: 4, rate: 5, w: 14, spd: 4.6, dmg: 36, mv: 'orbit', rest: 1.2 }), M('aimstream', { n: 8, every: 0.2, spd: 7.5, dmg: 34, fan: 0.15, mv: 'orbit', rest: 1.4 })])],
  sanctum: [P([M('wall', { count: 2, every: 1.6, w: 16, gap: 3.4, sp: 0.9, spd: 3.6, dmg: 38, mv: 'orbit', rest: 1.2 }), M('pulse', { count: 2, every: 1, n: 20, gaps: 2, gap: 2, spd: 3, dmg: 36, mv: 'orbit', rest: 1.4 })])],
  forge: [P([M('circles', { n: 3, r: 2.4, wind: 1.3, spread: 3.5, burst: 8, dmg: 42, dur: 1.8, mv: 'orbit', rest: 1 }), M('charge', { wind: 1.2, dist: 10, spd: 12, trail: 32, dmg: 48, w: 1.6, rest: 1.6 })])],
  mire: [P([M('homing', { n: 4, spd: 2.6, turn: 1.1, dmg: 36, life: 8, mv: 'orbit', rest: 2 }), M('circles', { n: 3, r: 2.2, wind: 1.4, spread: 3.5, burst: 6, dmg: 38, bspd: 3.3, dur: 2, mv: 'orbit', rest: 1.2 })])],
  abyss: [P([M('sweep', { arc: 150, wind: 1.1, dur: 3.4, len: 10, dmg: 48, rest: 1.2 }), M('spiral', { arms: 3, rate: 9, w: 0.8, dur: 3.5, spd: 4, dmg: 42, mv: 'still', rest: 1.2 })])],
  gaol: [P([M('gapring', { n: 22, gap: 3, count: 3, every: 1, spd: 4.4, dmg: 42, mv: 'orbit', rest: 1.2 }), M('circles', { n: 3, r: 2.2, wind: 1.2, spread: 3.5, burst: 6, dmg: 44, dur: 1.8, mv: 'orbit', rest: 1.2 })])],
  gloam: [P([M('spiral', { arms: 4, rate: 10, w: 1.1, dur: 4, spd: 4, dmg: 38, mv: 'still', rest: 1.2 }), M('homing', { n: 3, spd: 2.8, turn: 1.2, dmg: 36, life: 7, mv: 'orbit', rest: 1.8 })])],
  citadel: [P([M('aimstream', { n: 10, every: 0.16, spd: 8.5, dmg: 44, fan: 0.2, mv: 'orbit', rest: 1.2 }), M('charge', { wind: 1.2, dist: 11, spd: 13, trail: 34, dmg: 50, w: 1.6, rest: 1.6 })])],
  frost: [P([M('rain', { dur: 4, rate: 6, w: 15, spd: 5.4, dmg: 38, mv: 'orbit', rest: 1.2 }), M('pulse', { count: 2, every: 1, n: 22, gaps: 3, gap: 2, spd: 3, dmg: 38, mv: 'orbit', rest: 1.4 })])],
  fair: [P([M('circles', { n: 3, r: 2.2, wind: 1.2, spread: 3.5, burst: 8, dmg: 42, dur: 1.8, mv: 'orbit', rest: 1 }), M('spiral', { arms: 3, rate: 10, w: -1, dur: 3.5, spd: 4, dmg: 38, mv: 'still', rest: 1.2 })])],
};


/* ---------- dungeons play as a bullet hell ----------
 * Every boss and keeper move is densified for dungeon play (the player's hitbox there is a pin-point; see HELL in
 * engine.js): more bullets per ring, more spiral arms, tighter walls, slightly slower shots so the lanes stay readable.
 * Gaps scale with the ring so a safe gap keeps roughly its width while the walls around it thicken. */
export function hellMove(mv) {
  const h = { ...mv }, r = (x) => Math.max(1, Math.round(x)), slow = (k = 0.88) => { if (h.spd) h.spd = +(h.spd * k).toFixed(2); };
  switch (mv.k) {
    case 'gapring': h.n = r(mv.n * 1.5); h.gap = +(mv.gap * 1.3).toFixed(2); h.count = (mv.count || 1) + 1; slow(); break;
    case 'pulse': h.n = r(mv.n * 1.5); h.gap = r((mv.gap || 1) * 1.3); slow(); break;
    case 'spiral': h.arms = (mv.arms || 2) + 1; h.rate = +(mv.rate * 1.4).toFixed(2); slow(); break;
    case 'wall': h.sp = +(mv.sp * 0.7).toFixed(2); h.gap = +(mv.gap * 0.9).toFixed(2); h.count = (mv.count || 1) + 1; slow(0.9); break;
    case 'rain': h.rate = +(mv.rate * 1.7).toFixed(2); slow(); break;
    case 'aimstream': h.n = r(mv.n * 1.5); h.every = +(mv.every * 0.8).toFixed(3); break;
    case 'circles': if (mv.burst) h.burst = r(mv.burst * 1.75); break;
    case 'shotgun4': h.n = (mv.n || 1) + 2; h.spread = +((mv.spread || 10) * 0.8).toFixed(1); break;
    case 'broadside': h.n = (mv.n || 1) + 2; break;
    case 'alternate': h.shots = mv.shots.map((q) => ({ ...q, n: (q.n || 1) * 2 + 1, spread: (q.spread || 10) * 0.7 })); break;
  }
  return h;
}
for (const sc of [...Object.values(SCRIPTS), ...Object.values(KEEPER_SCRIPTS)]) for (const ph of sc) ph.hell = ph.moves.map(hellMove);
