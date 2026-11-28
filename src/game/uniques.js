// Unique items: every white-bag item has its own mechanic. Handlers receive the Game (g) and the equipped
// instance (u: { h, it, st, k }) where u.st is private per-item state and u.k is the item key. Hooks:
//   onFirePre(g,u,m,w)   change the coming volley: m = { dmg, rate, pierce, range } (multipliers / overrides)
//   onFire(g,u,ang,w)    after a volley was fired
//   onHit(g,u,e,d,b)     one of your shots damaged enemy e for d (b.fx is truthy for weapon shots)
//   onKill(g,u,e)        you killed e
//   onHurt(g,u,dmg)      return a new damage amount before it lands (0 negates it)
//   onDamaged(g,u,d)     after damage landed
//   onLethal(g,u)        you would die: heal and set g._saved = true to cancel
//   onAbility(g,u,ab,tg) after the ability fired; replace: true skips the default ability effect
//   tick(g,u,dt)         every frame; adjust g.dyn = { def, dmg, rate, spd, mp } for temporary bonuses
const TAU = Math.PI * 2;
const every = (u, k, n) => ((u.st[k] = (u.st[k] || 0) + 1) % n === 0);
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/**
 * Stat scaling. Every unique grows with one stat, from the first point and with no upper limit, so the more of that
 * stat a build stacks the stronger the item gets. Per-point rates depend on the stat (stats with a small range, like
 * DEF and VIT, give more per point). Components:
 *   p  power: damage, healing and other amounts (x(1 + rate * stat))
 *   r  radius or range in tiles      d  duration in seconds
 *   c  proc or dodge chance          cd cooldown cut in seconds
 * Descriptions write the base value with its per-point growth inline: {p:36} -> "36 (+0.9 per VIT)",
 * {pp:40} -> "40% (+1% per VIT)", {r:3} -> "3 (+0.05 per VIT)", {d:3} -> "3s (+0.05s per VIT)", {c:12} -> "12% (+0.2% per VIT)",
 * {cd:20} -> "20s (-0.3s per DEF)".
 */
// Rebalanced: at a maxed stat plus gear (about 85 ATT/DEX, 65 WIS, 60 SPD, 55 VIT, 45 DEF) an item is roughly 1.4x to 1.45x
// stronger than its base, with about +1.5 to 2 tiles of radius, +1.5s of duration, +8% to 10% chance and 6 to 8s off cooldowns.
export const PER = {
  vit: { p: 0.008, r: 0.03, d: 0.03, c: 0.0016, cd: 0.12, k: 0.012 },
  wis: { p: 0.007, r: 0.025, d: 0.025, c: 0.0013, cd: 0.1, k: 0.012 },
  dex: { p: 0.005, r: 0.018, d: 0.018, c: 0.001, cd: 0.07, k: 0.009 },
  atk: { p: 0.005, r: 0.018, d: 0.018, c: 0.001, cd: 0.07, k: 0.009 },
  spd: { p: 0.007, r: 0.025, d: 0.025, c: 0.0015, cd: 0.1, k: 0.012 },
  def: { p: 0.009, r: 0.035, d: 0.035, c: 0.002, cd: 0.15, k: 0.015 },
};
const SC = (stat) => ({ stat });
export const SCALE = Object.fromEntries(Object.entries({
  vit: 'livingrobe springgarb divingsuit unbrokenhelm heartwood emberheart leechfang phoenixrobe petalweave lastmantle surgering lanterncharm narrowvestment',
  wis: 'pocketworld patientzero collarremote gospel cursedfinger hadalpearl anglerring novaheart dawnseal widowvial stillpoint stormlord starlute pactmace stormcall mercywand soulwell gloamstaff icicleorb ashscepter festivalfan lanternskull dewdroptome ashedict wardeneye glaciersigil gohei sanctuarybell eclipserobe fiveheartrobe twinmirrortome twinorbsutra satellitering caverlamp',
  dex: 'scpbar wetware rustkey redicebow mimicfang thousandcuts vortexstar bramblesnare glacier dirgeblade thistlebow siegebow rimespear kingsfall moonbeambow crownshard bramblebow crescentglaive chaindreamwand summonersignet returnscythe claymawfang',
  atk: 'gateflame abyssalharpoon lastlight voidsheath doomcleaver oathblade chainbreaker sunspire marshalblade titansigil reaverband leviathansignet',
  spd: 'skeletonkey keenapin luckycoin galesplitter kaleidoprism ghostveil frostcloak confetticloak shadowhide wyrmscale revelmask feyband',
  def: 'hoardplate vigilcrown bulwarkaegis thornmail sorrowshroud ironbastion obeliskseal rallyband corsairring answeredtalisman orreryaegis parasolgown',
}).flatMap(([stat, ks]) => ks.split(' ').map((k) => [k, SC(stat)])));
const STAT_NAME = { hp: 'HP', mp: 'MP', atk: 'ATT', def: 'DEF', spd: 'SPD', dex: 'DEX', vit: 'VIT', wis: 'WIS' };
/** Scaling values for a stat total: { stat, n (stat points), p (power multiplier), r, d, c, cd, k (count growth: see cnt) }. */
/** A count that grows with the stat: the base count b, raised by k (a fraction of b per point), rounded. */
export const cnt = (S, b) => Math.round(b * (1 + (S?.k || 0)));
export function scaleAt(key, stats) {
  const s = SCALE[key]; if (!s) return null;
  const n = Math.max(0, stats[s.stat] || 0), R = PER[s.stat];
  return { stat: s.stat, n, p: 1 + n * R.p, r: n * R.r, d: n * R.d, c: n * R.c, cd: n * R.cd, k: n * R.k };
}
const num = (v) => String(+v.toFixed(v < 1 ? 3 : 2));
/**
 * Fill {p:36}-style tokens in a unique's description. Without stats the base value is shown; with stats (and the ATT
 * multiplier `am` for {pa:} damage tokens) the current value is shown instead, followed by the per-point growth.
 * With mark = true the current value is wrapped in \u0001...\u0002 so the tooltip can highlight it.
 */
export function scaleDesc(key, text, stats = null, am = 1, mark = false) {
  const s = SCALE[key]; if (!s || !text) return text || '';
  const R = PER[s.stat], S = STAT_NAME[s.stat], n = stats ? Math.max(0, stats[s.stat] || 0) : 0, A = stats ? am : 1;
  const show = (v) => (stats && mark ? `\u0001${v}\u0002` : `${v}`), r0 = (v) => (v >= 10 ? Math.round(v) : String(+v.toFixed(1))), r1 = (v) => String(+v.toFixed(1));
  return text.replace(/\{(pa|pp|p|r|d|c|cd|k):([\d.]+)\}/g, (_, k, v) => {
    const b = +v;
    if (k === 'k') return `${show(Math.round(b * (1 + n * R.k)))} (+1 per ${Math.round(1 / (b * R.k))} ${S})`; // counts: foes, bolts, stars...
    if (k === 'p' || k === 'pa') { const m = k === 'pa' ? A : 1; return `${show(r0(b * m * (1 + n * R.p)))} (+${num(b * m * R.p)} per ${S})`; }
    if (k === 'pp') return `${show(r0(b * (1 + n * R.p)) + '%')} (+${num(b * R.p)}% per ${S})`;
    if (k === 'r') return `${show(r1(b + n * R.r))} (+${num(R.r)} per ${S})`;
    if (k === 'd') return `${show(r1(b + n * R.d) + 's')} (+${num(R.d)}s per ${S})`;
    if (k === 'c') return `${show(r1(b + n * R.c * 100) + '%')} (+${num(R.c * 100)}% per ${S})`;
    return `${show(r1(Math.max(5, b - n * R.cd)) + 's')} (-${num(R.cd)}s per ${S})`;
  });
}
export const scaleStat = (key) => (SCALE[key] ? STAT_NAME[SCALE[key].stat] : null);
/** Live scaling for an equipped unique. */
const isBossE = (e) => !!(e.def.boss || e.def.keeper || e.def.piece);
const nearestE = (g, x, y, r) => { let t = null, bd = r * r; for (const e of g.enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; t = e; } } return t; };
const sc = (g, u) => scaleAt(u.k, g.stats()) || { p: 1, r: 0, d: 0, c: 0, cd: 0, k: 0 };

export const UFX = {
  /* ---------- weapons ---------- */
  emberheart: { // Cinder Seeds: burn on hit; burning enemies spread the flames when they die
    onHit(g, u, e, d, b) { if (!b.fx || e.dead) return; g.dot(e, 'ember', 36 * g.am() * sc(g, u).p, 3); e.ember = 3; },
    onKill(g, u, e) { if (!(e.ember > 0)) return; const v = sc(g, u); g.burst(e.x, e.y, '#ff7a3a', 16, 4); g.near(e.x, e.y, 3 + v.r, (o) => { if (o !== e) { g.dot(o, 'ember', 36 * g.am() * v.p, 3); o.ember = 3; } }); },
  },
  stormcall: { // Thunderhead
    onFire(g, u) { if (!every(u, 'n', 5)) return; const v = sc(g, u), t = g.cursorTarget(10); let best = null, bd = 9; g.near(t.x, t.y, 3, (e) => { const d = dist2(e, t); if (d < bd) { bd = d; best = e; } }); if (best) g.chain(best, 180 * g.am() * v.p, cnt(v, 3), 4 + v.r, 0.6, '#bfe6ff', 0.5); },
  },
  leechfang: { // Fang Frenzy
    onHit(g, u, e, d, b) { if (!b.fx) return; const v = sc(g, u); g.heal(3 * v.p, true); u.st.c = (u.st.c || 0) + 1; u.st.t = 4; if (u.st.c >= 8) { u.st.c = 0; g.buff('frenzy', 3 + v.d); g.text(g.p.x, g.p.y - 1, 'FRENZY', '#ff6b6b'); } },
    tick(g, u, dt) { if (u.st.t > 0) { u.st.t -= dt; if (u.st.t <= 0) u.st.c = 0; } if (g.has('frenzy')) g.dyn.rate *= 1.4; },
  },
  glacier: { // Permafrost
    onHit(g, u, e, d, b) { if (!b.fx || e.dead) return; const v = sc(g, u); e.slow = Math.max(e.slow || 0, 2.5); e.frost = (e.frost || 0) + 1; if (e.frost >= 5) { e.frost = 0; e.stun = Math.max(e.stun, 2 + v.d); g.pdmg(e, (120 * g.am() + d * 3) * v.p); g.burst(e.x, e.y, '#b8ecff', 16, 4); } },
  },
  doomcleaver: { // Cleave Echo
    onFire(g, u) { if (!every(u, 'n', 4)) return; const v = sc(g, u), p = g.p; g.near(p.x, p.y, 3 + v.r, (e) => g.damageEnemy(e, 140 * g.am() * v.p, true)); g.burst(p.x, p.y, '#ff5a3a', 26, 5); },
  },
  oathblade: { // Oath of Ruin
    onHit(g, u, e, d, b) { if (!b.fx || e.dead) return; e.oath = Math.min(12, (e.oath || 0) + 1); e.oathT = 3; g.pdmg(e, (e.hp < e.max * 0.2 ? d : d * 0.05 * e.oath) * sc(g, u).p); },
  },
  mercywand: { // Mercy
    onHit(g, u, e, d, b) { if (!b.fx) return; const v = sc(g, u); if (Math.random() < 0.12 + v.c) g.heal(15 * v.p); if (Math.random() < 0.05) { g.cleanse(); g.text(g.p.x, g.p.y - 1, 'cleansed', '#fff'); } },
  },
  soulwell: { // Soul Siphon
    onFirePre(g, u, m) { m.dmg *= 1 + 0.03 * (u.st.s || 0); },
    onKill(g, u) { u.st.s = Math.min(10, (u.st.s || 0) + 1); if (u.st.s >= 10) { const v = sc(g, u); u.st.s = 0; g.ring(g.p.x, g.p.y, cnt(v, 14), 120 * g.am() * v.p, 10, '#d98cff', 6 + v.r); g.text(g.p.x, g.p.y - 1, 'SOULBURST', '#d98cff'); } },
  },
  dirgeblade: { // Dirge
    onFirePre(g, u, m) { if (Math.random() < 0.12) m.dmg *= 2 * sc(g, u).p; },
    onHit(g, u, e, d, b) { if (b.fx && !e.dead && Math.random() < 0.12) { e.mourn = 4 + sc(g, u).d; g.text(e.x, e.y - 1, 'mourn', '#b8c8ff'); } },
  },
  chainbreaker: { // Chain Reaction
    onHit(g, u, e, d, b) {
      if (!b.fx) return; const v = sc(g, u), R = 1.7 + v.r;
      const go = (c, depth) => { g.near(c.x, c.y, R, (o) => { if (o === c || o.dead) return; g.damageEnemy(o, d * 0.4 * v.p, true); if (o.dead && depth < 3) go(o, depth + 1); }); g.burst(c.x, c.y, '#9aa0b8', 6, 3); };
      go(e, 0);
    },
  },
  gloamstaff: { // Gloam Piercing
    onFirePre(g, u, m) { m.pierce = 99; },
    onHit(g, u, e, d, b) { if (b.fx) b.dmg *= 1 + 0.1 * sc(g, u).p; },
  },
  thistlebow: { // Thistle Volley
    onHit(g, u, e, d, b) { if (b.fx) g.mana(1.5); },
    onFire(g, u, ang, w) { if (!every(u, 'n', 6)) return; const v = sc(g, u), n = cnt(v, 5); for (let j = 0; j < n; j++) g.playerShot(ang + (j - (n - 1) / 2) * 0.16, w.dmg[1] * 0.8 * g.am() * v.p, w.spd, w.range, 1, '#a0e070', 'arrow', w.id); },
  },
  sunspire: { // Sunbeam
    onFire(g, u, ang) { if (!every(u, 'n', 7)) return; const v = sc(g, u); g.beam(ang, 12 + v.r, 0.8, 250 * g.am() * v.p, '#ffe9a8'); },
  },
  marshalblade: { // Battle Rhythm
    onKill(g, u) { u.st.s = Math.min(10, (u.st.s || 0) + 1); u.st.t = 10 + sc(g, u).d; },
    tick(g, u, dt) { if (u.st.t > 0) { u.st.t -= dt; g.dyn.dmg *= 1 + 0.05 * (u.st.s || 0) * sc(g, u).p; } else u.st.s = 0; },
  },
  siegebow: { // Siege Shell
    onFire(g, u, ang, w) { if (Math.random() >= 0.25) return; const v = sc(g, u), b = g.addShot(g.p.x, g.p.y, Math.cos(ang) * 8, Math.sin(ang) * 8, ang, 0.01, w.range / 8, 1, '#c8a878', 'orb', 'siege'); b.boom = { r: 2.5 + v.r, d: 200 * g.am() * v.p }; },
  },
  rimespear: { // Rime Lance
    onHit(g, u, e, d, b) {
      if (!b.fx || e.dead) return; const v = sc(g, u); e.rime = Math.min(5, (e.rime || 0) + 1); e.rimeT = 4; g.dot(e, 'rime', 20 * e.rime * v.p, 4);
      if (e.rime >= 5) { const R = 2.5 + v.r; e.rime = 0; g.explode(e.x, e.y, R, 150 * g.am() * v.p, '#bfe8ff'); g.near(e.x, e.y, R, (o) => { o.slow = Math.max(o.slow || 0, 3); }); }
    },
  },
  icicleorb: { // Icicle Barrage
    onFire(g, u, ang, w) { if (!every(u, 'n', 3)) return; const v = sc(g, u), n = cnt(v, 3); for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * 0.25; g.addShot(g.p.x, g.p.y, Math.cos(ang + o) * 12, Math.sin(ang + o) * 12, ang + o, w.dmg[0] * 0.7 * g.am() * v.p, w.range / 12, 1, '#d0f4ff', 'orb', 'icicle'); } },
    onHit(g, u, e, d, b) { if (b.fx === 'icicle' && !e.dead) e.slow = Math.max(e.slow || 0, 2.5 + sc(g, u).d); },
  },
  kingsfall: { // Royal Volley
    onFirePre(g, u, m) { m.pierce = 99; },
    onFire(g, u, ang, w) { const v = sc(g, u); if (Math.random() >= 0.1 + v.c) return; const n = cnt(v, 7); for (let j = 0; j < n; j++) g.playerShot(ang + (j - (n - 1) / 2) * 0.12, w.dmg[1] * 0.5 * g.am() * v.p, w.spd, w.range, 99, '#ffb08a', 'arrow', w.id); },
  },
  ashscepter: { // Ash Storm
    onHit(g, u, e, d, b) { if (b.fx && Math.random() < 0.15) { const v = sc(g, u); g.zone(e.x, e.y, 2 + v.r, 3, 'ash', 55 * g.am() * v.p); } },
  },
  moonbeambow: { // Moonbeam Rocket
    onHit(g, u, e, d, b) { if (!b.fx) return; u.st.h = (u.st.h || 0) + 1; if (u.st.h >= 5) { u.st.h = 0; u.st.rocket = true; } },
    onFire(g, u, ang, w) { if (!u.st.rocket) return; u.st.rocket = false; const v = sc(g, u), b = g.addShot(g.p.x, g.p.y, Math.cos(ang) * 9, Math.sin(ang) * 9, ang, 0.01, w.range / 9, 1, '#ffd060', 'orb', 'rocket'); b.boom = { r: 3 + v.r, d: 220 * g.am() * v.p }; },
  },
  festivalfan: { // Revelry
    onHit(g, u, e, d, b) { if (!b.fx || e.dead) return; const v = sc(g, u); g.chain(e, d * 0.4 * v.p, cnt(v, 2), 3 + v.r, 1, '#ffb0c8', 0, true); u.st.s = Math.min(10, (u.st.s || 0) + 1); u.st.t = 3; },
    tick(g, u, dt) { if (u.st.t > 0) { u.st.t -= dt; g.dyn.rate *= 1 + 0.02 * u.st.s; } else u.st.s = 0; },
  },

  /* ---------- abilities ---------- */
  ghostveil: { // Veil Step
    tick(g, u) { const inv = g.p.st.invis > 0; if (inv) g.dyn.spd *= 1.5; if (u.st.was && !inv) { const v = sc(g, u); g.near(g.p.x, g.p.y, 3 + v.r, (e) => { e.stun = Math.max(e.stun, 1.5 + v.d); }); g.burst(g.p.x, g.p.y, '#9b8cd6', 20, 4); } u.st.was = inv; },
  },
  titansigil: { // Titan's Wrath
    onAbility(g) { g.p.st.armored = Math.max(g.p.st.armored, g.p.st.berserk); },
    tick(g, u) { const b = g.p.st.berserk > 0; if (u.st.was && !b) { const v = sc(g, u); g.near(g.p.x, g.p.y, 3 + v.r, (e) => { g.damageEnemy(e, 150 * g.am() * v.p, true); e.stun = Math.max(e.stun, 0.5); }); g.burst(g.p.x, g.p.y, '#ff6b6b', 26, 5); } u.st.was = b; },
  },
  lanternskull: { // Lantern Light
    onAbility(g, u, ab, tg) { const v = sc(g, u); g.zone(tg.x, tg.y, 3 + v.r, 4, 'heal', 0, v.p); },
  },
  dewdroptome: { // Dewdrop
    onAbility(g, u) { const v = sc(g, u); g.zone(g.p.x, g.p.y, 3 + v.r, 4, 'dew', 0, v.p); },
  },
  vigilcrown: { // Vigil
    onAbility(g, u) { g.buff('vigil', 3 + sc(g, u).d); },
    onHurt(g, u, dmg) { if (g.has('vigil')) return dmg * 0.7; },
  },
  bulwarkaegis: { // Parry
    onAbility(g, u) { const p = g.p, R = 4 + sc(g, u).r; for (const b of g.eshots) if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < R * R) b.life = 0; g.burst(p.x, p.y, '#cfd8e3', 24, 5); },
  },
  frostcloak: { // Hoarfrost
    tick(g, u, dt) {
      const inv = g.p.st.invis > 0, v = sc(g, u);
      if (inv) { u.st.z = (u.st.z || 0) - dt; if (u.st.z <= 0) { u.st.z = 0.4; g.zone(g.p.x, g.p.y, 1.5 + v.r, 3, 'slow'); } }
      if (u.st.was && !inv) { g.near(g.p.x, g.p.y, 3 + v.r, (e) => { e.stun = Math.max(e.stun, 1 + v.d); }); g.burst(g.p.x, g.p.y, '#bfe8ff', 24, 5); }
      u.st.was = inv;
    },
  },
  ashedict: { // Edict of Ash
    onAbility(g, u) { const v = sc(g, u); g.zone(g.p.x, g.p.y, 3.5 + v.r, 4, 'ash', 60 * v.p); },
  },
  confetticloak: { // Confetti Burst
    tick(g, u) { const inv = g.p.st.invis > 0; if (inv) g.dyn.spd *= 1.4; if (u.st.was && !inv) { const v = sc(g, u); g.ring(g.p.x, g.p.y, cnt(v, 12), 80 * g.am() * v.p, 9, '#ff9ab0', 5); g.near(g.p.x, g.p.y, 4 + v.r, (e) => { e.stun = Math.max(e.stun, 1); }); } u.st.was = inv; },
  },
  hexeye: { // Hex: weapon hits stack a poison; the ability curses, blasts and consumes stacks (scales with max MP and WIS)
    replace: true,
    onHit(g, u, e) { if (e.dead) return; e.hex = Math.min(100, (e.hex || 0) + 1); e.hexT = 8; },
    tick(g, u, dt) {
      u.st.t = (u.st.t || 0) + dt; if (u.st.t < 1) return; u.st.t -= 1;
      const over = Math.max(0, g.stats().mp - 300), per = 5 + 0.05 * over, rad = 5 + 0.005 * over, p = g.p;
      for (const e of g.enemies) {
        if (e.dead || !(e.hex > 0) || dist2(e, p) > 900) continue;
        const dmg = e.hex * per; g.pdmg(e, dmg); g.addFx(e.x, e.y - 0.3, 0, -1, 0.5, '#7be08a', 4);
        g.near(e.x, e.y, rad, (o) => { if (o !== e && !(o.hex > 0)) g.pdmg(o, dmg * 0.4); });
      }
    },
    onAbility(g, u, ab, tg) {
      const S = g.stats(), over = Math.max(0, S.mp - 300), wis = Math.max(0, S.wis - 50), rank = Math.min(3, Math.floor((g.char.lvl - 1) / 5));
      const R = 5 + 0.005 * over, impact = 1000 + 1.5 * over, dotTot = 500 + 5 * over, curseT = 5.5 + Math.floor(wis / 10), curseR = 6 + 0.1 * wis, burst = [500, 650, 800, 950][rank] + over, burstR = [3, 4, 5, 6][rank];
      g.burst(tg.x, tg.y, '#7be08a', 40, 6);
      g.near(tg.x, tg.y, R, (e) => { g.damageEnemy(e, impact); g.dot(e, 'hexpoison', dotTot / 3, 3); });
      g.near(tg.x, tg.y, curseR, (e) => { e.curse = Math.max(e.curse || 0, curseT); });
      const hexed = []; g.near(tg.x, tg.y, R, (e) => { if ((e.hex || 0) >= 25) hexed.push(e); });
      for (const e of hexed) { e.hex -= 25; g.burst(e.x, e.y, '#5acb6a', 20, 5); g.near(e.x, e.y, burstR, (o) => g.pdmg(o, burst)); }
    },
  },

  /* ---------- armor ---------- */
  thornmail: { // Thorns and Fortify
    onDamaged(g, u, d) { const v = sc(g, u); g.near(g.p.x, g.p.y, 3 + v.r, (e) => g.pdmg(e, Math.max(30, d * 0.4) * v.p)); u.st.s = Math.min(10, (u.st.s || 0) + 1); u.st.t = 5; },
    tick(g, u, dt) { if (u.st.t > 0) { u.st.t -= dt; g.dyn.def += u.st.s; } else u.st.s = 0; },
  },
  phoenixrobe: { // Rebirth
    onLethal(g, u) {
      if (g.usedPhoenix) return; const v = sc(g, u); g.usedPhoenix = true; g._saved = true; g.p.hp = g.stats().hp * 0.5; g.buff('rebirth', 6);
      g.say('Your Phoenix Robe ignites and saves you!', '#ff8c42'); g.burst(g.p.x, g.p.y, '#ff8c42', 40, 6); g.ring(g.p.x, g.p.y, 16, 150 * g.am() * v.p, 9, '#ff8c42', 6); g.near(g.p.x, g.p.y, 5, (e) => { e.stun = Math.max(e.stun, 2); });
    },
    tick(g, u, dt) { if (g.has('rebirth')) g.heal(30 * dt * sc(g, u).p, true); },
  },
  shadowhide: { // Umbral Dodge
    onHurt(g, u) { if (Math.random() < 0.12 + sc(g, u).c) { g.text(g.p.x, g.p.y - 0.8, 'dodge', '#9fe0c8'); g.p.st.invis = Math.max(g.p.st.invis, 1.5); return 0; } },
  },
  sorrowshroud: { // Shroud of Sorrow
    tick(g, u, dt) { if (u.st.cd > 0) u.st.cd -= dt; const s = g.stats(); if (g.p.hp < 0.4 * s.hp) g.dyn.def += s.def * 0.5; },
    onHurt(g, u) { const s = g.stats(); if (g.p.hp < 0.25 * s.hp && !(u.st.cd > 0)) { u.st.cd = Math.max(5, 20 - sc(g, u).cd); g.text(g.p.x, g.p.y - 0.8, 'absorbed', '#b8c8ff'); g.burst(g.p.x, g.p.y, '#b8c8ff', 20, 4); return 0; } },
  },
  petalweave: { // Bloom
    tick(g, u, dt) { const k = sc(g, u).p; g.heal(4 * dt * k, true); if (!g.p.moving) { u.st.s = (u.st.s || 0) + dt; if (u.st.s > 2) { g.heal(8 * dt * k, true); g.mana(2 * dt * k); } } else u.st.s = 0; },
  },
  ironbastion: { // Fortify
    tick(g, u, dt) { if (!g.p.moving) { u.st.s = (u.st.s || 0) + dt; if (u.st.s > 1.5) g.dyn.def += 10 * sc(g, u).p; } else u.st.s = 0; },
  },
  wyrmscale: { // Wyrmscale Chill
    onHurt(g, u) { const v = sc(g, u); if (Math.random() < 0.1 + v.c) { g.text(g.p.x, g.p.y - 0.8, 'dodge', '#9fe0c8'); g.near(g.p.x, g.p.y, 3 + v.r, (e) => { e.slow = Math.max(e.slow || 0, 2); }); return 0; } },
  },
  lastmantle: { // Last Stand
    onLethal(g, u) {
      if (g.usedMantle) return; g.usedMantle = true; g._saved = true; g.p.hp = g.stats().hp * 0.4; g.buff('lastguard', 8 + sc(g, u).d);
      g.say('The Mantle of the Last Realm holds!', '#ffb08a'); g.burst(g.p.x, g.p.y, '#ffb08a', 36, 6); g.near(g.p.x, g.p.y, 5, (e) => { e.stun = Math.max(e.stun, 2); });
    },
    onHurt(g, u, dmg) { if (g.has('lastguard')) return dmg * 0.7; },
  },
  revelmask: { // Mask of Revels
    tick(g) { g.dyn.spd *= 1.15; },
    onHurt(g, u) { if (Math.random() < 0.08 + sc(g, u).c) { g.p.st.speedy = Math.max(g.p.st.speedy, 2); g.text(g.p.x, g.p.y - 0.8, 'masked', '#ff9ab0'); return 0; } },
  },

  /* ---------- rings ---------- */
  surgering: { // Kill Surge
    onKill(g, u) { const k = sc(g, u).p; g.heal(8 * k, true); g.mana(8 * k); const q = (u.st.k ||= []); q.push(g.t); while (q.length && g.t - q[0] > 3) q.shift(); if (q.length >= 3) { q.length = 0; g.p.st.speedy = Math.max(g.p.st.speedy, 3); } },
  },
  reaverband: { // Crimson Pact
    onHit(g, u, e, d, b) { if (b.fx) g.p.hp = Math.max(1, g.p.hp - 1); },
    tick(g, u) { const k = sc(g, u).p; g.dyn.dmg *= 1 + (g.p.hp < 0.3 * g.stats().hp ? 0.5 : 0.2) * k; },
  },
  wardeneye: { // Warden's Gaze
    onKill(g, u, e) {
      const v = sc(g, u); g.ring(e.x, e.y, cnt(v, 8), 60 * g.am() * v.p, 10, '#cfe0ff', 5); let best = null, bd = 64;
      g.near(g.p.x, g.p.y, 8, (o) => { if (o === e) return; const d = dist2(o, g.p); if (d < bd) { bd = d; best = o; } }); if (best) best.curse = Math.max(best.curse || 0, 5 + v.d);
    },
  },
  feyband: { // Fey Mist
    onDamaged(g, u) { g.buff('fey', 2 + sc(g, u).d); },
    tick(g) { if (g.has('fey')) g.dyn.spd *= 1.3; },
  },
  obeliskseal: { // Obelisk Aegis
    onDamaged(g, u) { const s = g.stats(); if (g.p.hp < 0.5 * s.hp && !(u.st.cd > 0)) { const v = sc(g, u); u.st.cd = 30; g.near(g.p.x, g.p.y, 4 + v.r, (e) => { e.stun = Math.max(e.stun, 1.5); g.damageEnemy(e, 100 * g.am() * v.p, true); }); g.burst(g.p.x, g.p.y, '#b0a8d8', 30, 6); } },
    tick(g, u, dt) { if (u.st.cd > 0) u.st.cd -= dt; },
  },
  rallyband: { // Rally
    onKill(g, u) { g.heal(g.stats().hp * 0.03 * sc(g, u).p, true); },
    tick(g) { const s = g.stats(); if (g.p.hp < 0.4 * s.hp) g.dyn.def += s.def * 0.5; },
  },
  glaciersigil: { // Glacial Focus
    onHit(g, u, e, d, b) { if (b.fx) g.mana(1.5 * sc(g, u).p); },
    tick(g) { g.dyn.mp *= 0.8; },
  },
  crownshard: { // Crown Shard
    onFirePre(g, u, m) { if (Math.random() < 0.12) { m.dmg *= 2; u.st.s = Math.min(5, (u.st.s || 0) + 1); u.st.t = 4; } },
    tick(g, u, dt) { if (u.st.t > 0) { u.st.t -= dt; g.dyn.dmg *= 1 + 0.1 * u.st.s * sc(g, u).p; } else u.st.s = 0; },
  },
  bramblebow: { // Thorn Torrent: a fixed 135% rate (DEX already speeds every bow up), armor-piercing thorns whose damage grows with DEX
    onFirePre(g, u, m) { m.dmg *= sc(g, u).p; m.ap = true; },
  },
  cocoonquiver: { // Cocoon Shot (its own rule: +6.5 damage per SPD over 41): two piercing, wall-passing arrows that paralyze
    replace: true,
    onAbility(g) {
      const s = g.stats(), ang = g.aimAngle(), bonus = 6.5 * Math.max(0, s.spd - 41), atk = g.am();
      for (const o of [-1, 1]) { const b = g.playerShot(ang + (o * 2.5 * Math.PI) / 180, (150 + Math.random() * 100 + bonus) * atk, 14, 7.7, 99, '#f0e8d0', 'arrow', 'cocoon'); b.ghost = true; b.para = 2; }
      g.burst(g.p.x, g.p.y, '#f0e8d0', 14, 4);
    },
  },
  /* ---------- Hall of the Waning Moon ---------- */
  crescentglaive: { // Crescent Wake: every 4th volley adds a slow, wide, all-piercing crescent
    onFire(g, u, ang, w) { if (!every(u, 'n', 4)) return; g.playerShot(ang, 180 * sc(g, u).p * g.am(), 9, (w.range || 6) * 1.2, 99, '#d8c8ff', 'slash', 'crescent'); },
  },
  orreryaegis: { // Orbit: four planets circle you for a while and strike what they touch
    onAbility(g, u) { u.st.t = 5 + sc(g, u).d; u.st.hit = new Map(); g.burst(g.p.x, g.p.y, '#d8b060', 16, 4); },
    tick(g, u, dt) {
      if (!(u.st.t > 0)) return; u.st.t -= dt; u.st.a = (u.st.a || 0) + 3 * dt; const p = g.p, S = sc(g, u), dmg = 60 * S.p * g.am(), n = cnt(S, 4);
      for (let k = 0; k < n; k++) { const a = u.st.a + (k * 2 * Math.PI) / n, x = p.x + Math.cos(a) * 2, y = p.y + Math.sin(a) * 2; if (g.fx.length < 300) g.addFx(x, y, 0, 0, 0.12, ['#ff8a5a', '#6ab8ff', '#ffd84a', '#b07aff'][k % 4], 5);
        g.near(x, y, 0.8, (e) => { const last = u.st.hit.get(e) || -9; if (g.t - last > 0.4) { u.st.hit.set(e, g.t); g.damageEnemy(e, dmg, false); } }); }
    },
  },
  eclipserobe: { // Penumbra: a hit above half health grants a short untouchable window (6s cooldown)
    onDamaged(g, u) { if ((u.st.cd || 0) > 0 || g.p.hp < g.stats().hp * 0.5) return; u.st.cd = 6; u.st.inv = 0.8 + sc(g, u).d; g.burst(g.p.x, g.p.y, '#3a2a5a', 18, 4); g.text(g.p.x, g.p.y - 1, 'penumbra', '#c8b8ff'); },
    tick(g, u, dt) { if (u.st.cd > 0) u.st.cd -= dt; if (u.st.inv > 0) u.st.inv -= dt; },
    onHurt(g, u) { if (u.st.inv > 0) return 0; },
  },
  leviathansignet: { // Air Raid: every 10th kill, six bombs fall around your cursor
    onKill(g, u) { if (!every(u, 'k', 10)) return; const tg = g.cursorTarget(9), S = sc(g, u), dmg = 150 * S.p * g.am(), n = cnt(S, 6); g.text(g.p.x, g.p.y - 1.1, 'Air Raid!', '#c8a878');
      for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, x = tg.x + Math.cos(a) * 1.8, y = tg.y + Math.sin(a) * 1.8; g.burst(x, y, '#ffb070', 12, 4); g.near(x, y, 1.5, (e) => g.damageEnemy(e, dmg, false)); } },
  },
  /* ---------- The Putty Hollows ---------- */
  claymawfang: { // Clay Burst: every 6th hit splashes clay
    onHit(g, u, e, d, b) { if (!b.fx || !every(u, 'h', 6)) return; const S = sc(g, u), r = 1.5 + S.r, dmg = 90 * S.p * g.am(); g.burst(e.x, e.y, '#c89a6a', 14, 4); g.near(e.x, e.y, r, (o) => { g.damageEnemy(o, dmg, false); o.slow = Math.max(o.slow || 0, 2); }); },
  },
  caverlamp: { // Headlamp: a periodic blinding flash
    tick(g, u, dt) { u.st.f = (u.st.f ?? 5) - dt; if (u.st.f > 0) return; u.st.f = 5; const S = sc(g, u), r = 3 + S.r, dmg = 60 * S.p * g.am(), p = g.p; g.burst(p.x, p.y, '#fff4d8', 18, 6); g.tele?.({ ring: true, x: p.x, y: p.y, r, t: 0.25, col: '255,244,216' });
      g.near(p.x, p.y, r, (o) => { g.damageEnemy(o, dmg, false); if (!o.def.stunImmune) o.stun = Math.max(o.stun || 0, 0.8); }); },
  },
  /* ---------- Hall of Eternal Blossoms ---------- */
  returnscythe: { // Returning Scythe: every 6th volley, a scythe hunts the nearest foe, then swings back to you
    onFire(g, u, ang) { if (!every(u, 'n', 6) || u.st.sc) return; u.st.sc = { x: g.p.x, y: g.p.y, a: ang, spd: 9, t: 0, back: false, hit: new Map() }; },
    tick(g, u, dt) { const c = u.st.sc; if (!c) return; c.t += dt; const p = g.p; let tx, ty;
      if (!c.back) { let best = null, bd = 64; for (const e of g.enemies) { if (e.dead) continue; const d = dist2(e, c); if (d < bd) { bd = d; best = e; } } if (best) { tx = best.x; ty = best.y; } if (c.t > 1.4) c.back = true; } else { tx = p.x; ty = p.y; if (dist2(p, c) < 0.6 || c.t > 4) { u.st.sc = null; return; } }
      if (tx !== undefined) { const tg = Math.atan2(ty - c.y, tx - c.x), df = Math.atan2(Math.sin(tg - c.a), Math.cos(tg - c.a)), lim = (c.back ? 7 : 3.5) * dt; c.a += Math.max(-lim, Math.min(lim, df)); }
      c.x += Math.cos(c.a) * c.spd * dt; c.y += Math.sin(c.a) * c.spd * dt; const dmg = 120 * sc(g, u).p * g.am();
      g.near(c.x, c.y, 0.9, (e) => { const last = c.hit.get(e) || -9; if (g.t - last > 0.35) { c.hit.set(e, g.t); g.damageEnemy(e, dmg, false); } });
      if (g.fx.length < 300) for (let k = 0; k < 2; k++) { const a = g.t * 18 + k * Math.PI; g.addFx(c.x + Math.cos(a) * 0.5, c.y + Math.sin(a) * 0.5, 0, 0, 0.15, k ? '#e8e0f0' : '#ffffff', 5); } },
  },
  twinorbsutra: { // Two Orbs: casting releases two bouncing orbs
    onAbility(g, u) { const S = sc(g, u), a = g.aimAngle(); u.st.orbs = [-0.4, 0.4].map((o) => ({ x: g.p.x, y: g.p.y, vx: Math.cos(a + o) * 6, vy: Math.sin(a + o) * 6, t: 5 + S.d, hit: new Map() })); g.burst(g.p.x, g.p.y, '#b8a0ff', 16, 4); },
    tick(g, u, dt) { const L = u.st.orbs; if (!L) return; const dmg = 70 * sc(g, u).p * g.am();
      for (const o of L) { o.t -= dt; const nx = o.x + o.vx * dt, ny = o.y + o.vy * dt; if (g.solid(nx, o.y)) o.vx = -o.vx; else o.x = nx; if (g.solid(o.x, ny)) o.vy = -o.vy; else o.y = ny;
        g.near(o.x, o.y, 0.8, (e) => { const last = o.hit.get(e) || -9; if (g.t - last > 0.4) { o.hit.set(e, g.t); g.damageEnemy(e, dmg, false); } });
        if (g.fx.length < 300) { g.addFx(o.x, o.y, 0, 0, 0.12, '#f4f4ff', 9); g.addFx(o.x + 0.15, o.y, 0, 0, 0.12, '#3a2a5a', 6); } }
      u.st.orbs = L.filter((o) => o.t > 0); if (!u.st.orbs.length) u.st.orbs = null; },
  },
  parasolgown: { // Open Parasol: a hit opens it, and blows are softened for a while
    onDamaged(g, u) { if ((u.st.cd || 0) > 0) return; u.st.cd = 10; u.st.t = 3 + sc(g, u).d; g.burst(g.p.x, g.p.y, '#ff8ab8', 18, 4); g.text(g.p.x, g.p.y - 1, 'parasol', '#ff8ab8'); },
    onHurt(g, u, d) { if (u.st.t > 0) return d * 0.65; },
    tick(g, u, dt) { if (u.st.cd > 0) u.st.cd -= dt; if (u.st.t > 0) { u.st.t -= dt; if (g.fx.length < 300 && Math.random() < 0.3) g.addFx(g.p.x + (Math.random() - 0.5) * 1.4, g.p.y - 1, 0, 0.4, 0.3, '#ff8ab8', 4); } },
  },
  satellitering: { // Four Satellites: orbiting turrets that pick the nearest foe
    tick(g, u, dt) { u.st.a = (u.st.a || 0) + 1.6 * dt; u.st.f = (u.st.f ?? 0.7) - dt; const fire = u.st.f <= 0; if (fire) u.st.f = 0.7; const p = g.p, dmg = 40 * sc(g, u).p * g.am();
      for (let k = 0; k < 4; k++) { const a = u.st.a + (k * Math.PI) / 2, x = p.x + Math.cos(a) * 1.5, y = p.y + Math.sin(a) * 1.5; if (g.fx.length < 300) g.addFx(x, y, 0, 0, 0.1, ['#ffd84a', '#ff8a4a', '#8ad8ff', '#c8a0ff'][k], 5);
        if (!fire) continue; let best = null, bd = 64; for (const e of g.enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
        if (best) { const an = Math.atan2(best.y - y, best.x - x); g.addShot(x, y, Math.cos(an) * 11, Math.sin(an) * 11, an, dmg, 0.75, 1, '#ffd84a', 'orb', 'satellite'); } } },
  },
  /* ---------- Hall of Twin Dreams ---------- */
  chaindreamwand: { // Chain Reaction: kills explode, and explosion kills explode again (5 deep at most)
    onKill(g, u, e) { const dep = u.st.dep || 0; if (dep >= 5) return; const S = sc(g, u), r = 1.6 + S.r, dmg = 90 * S.p * g.am(); u.st.dep = dep + 1; g.burst(e.x, e.y, '#ff9ad8', 10 + dep * 2, 4); g.tele?.({ ring: true, x: e.x, y: e.y, r, t: 0.25, col: '255,154,216' });
      try { g.near(e.x, e.y, r, (o) => { if (o !== e) g.damageEnemy(o, dmg, false); }); } finally { u.st.dep = dep; } if (dep) g.text(e.x, e.y - 0.8, `chain x${dep + 1}`, '#ff9ad8'); },
  },
  twinmirrortome: { // Reflection: nearby enemy bullets become your shots, sent back the way they came
    onAbility(g, u) { if (g.area.pr || g.area.duel) return; const S = sc(g, u), r = 3 + S.r, dmg = 60 * S.p * g.am(), p = g.p; let n = 0;
      for (const b of g.eshots) { if (b.life <= 0 || (b.x - p.x) ** 2 + (b.y - p.y) ** 2 > r * r) continue; b.life = 0; n++; const a = Math.atan2(-(b.vy || 0), -(b.vx || 0)), sh = g.addShot(b.x, b.y, Math.cos(a) * 11, Math.sin(a) * 11, a, dmg, 0.7, 1, '#9ac8ff', 'orb', 'reflect'); void sh; }
      g.burst(p.x, p.y, '#9ac8ff', 16, 5); g.tele?.({ ring: true, x: p.x, y: p.y, r, t: 0.35, col: '154,200,255' }); if (n) g.text(p.x, p.y - 1.1, `reflected ${n}`, '#9ac8ff'); },
  },
  fiveheartrobe: { // Five Hearts: kills fill hearts; a hit with a full heart is spent instead
    onKill(g, u) { u.st.k = (u.st.k || 0) + 1; if (u.st.k >= 8) { u.st.k = 0; if ((u.st.h || 0) < 5) { u.st.h = (u.st.h || 0) + 1; g.text(g.p.x, g.p.y - 1, `heart ${u.st.h}/5`, '#ff5a7a'); } } },
    onHurt(g, u) { if (!(u.st.h > 0) || g.t - (u.st.last || -9) < 0.5) return; u.st.h--; u.st.last = g.t; const S = sc(g, u), p = g.p, dmg = 70 * S.p * g.am(); p.hp = Math.min(g.stats().hp, p.hp + 40 * S.p);
      const n = cnt(S, 12); for (let k = 0; k < n; k++) g.playerShot((k / n) * Math.PI * 2, dmg, 9, 6, 1, '#ff5a7a', 'orb', 'hearts'); g.burst(p.x, p.y, '#ff5a7a', 18, 5); g.text(p.x, p.y - 1, 'heart spent', '#ff5a7a'); return 0; },
  },
  summonersignet: { // Boss Attack: every 25th kill a phantom boss fights beside you
    onKill(g, u) { if (!every(u, 'k', 25)) return; u.st.t = 6 + sc(g, u).d; u.st.f = 0; g.text(g.p.x, g.p.y - 1.1, 'Boss Attack!', '#ffd84a'); g.burst(g.p.x, g.p.y, '#ffd84a', 20, 5); },
    tick(g, u, dt) { if (!(u.st.t > 0)) return; u.st.t -= dt; u.st.a = (u.st.a || 0) + dt; const p = g.p, x = p.x + Math.cos(u.st.a * 1.5) * 1.6, y = p.y - 1.2 + Math.sin(u.st.a * 3) * 0.3;
      if (g.fx.length < 300) for (let k = 0; k < 2; k++) g.addFx(x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.6, 0, -0.5, 0.25, k ? '#ffd84a' : '#fff4c0', 5);
      u.st.f = (u.st.f || 0) - dt; if (u.st.f <= 0) { u.st.f = 0.8; const S = sc(g, u), dmg = 70 * S.p * g.am(), o = u.st.a, n = cnt(S, 8); for (let k = 0; k < n; k++) { const a = o + (k / n) * Math.PI * 2; g.addShot(x, y, Math.cos(a) * 9, Math.sin(a) * 9, a, dmg, 0.7, 1, '#ffd84a', 'orb', 'summon'); } } },
  },
  /* ---------- Hall of Answered Prayers ---------- */
  gohei: { // Purification: every 5th volley also throws a ring of 8 talismans
    onFire(g, u, ang) { if (!every(u, 'n', 5)) return; const S = sc(g, u), dmg = 120 * S.p * g.am(), n = cnt(S, 8); for (let k = 0; k < n; k++) g.playerShot(ang + (k * 2 * Math.PI) / n, dmg, 10, 6, 1, '#fff4d8', 'orb', 'gohei'); g.burst(g.p.x, g.p.y, '#fff4d8', 10, 3); },
  },
  sanctuarybell: { // Sanctuary: the spell also grants a short window where nothing can hurt you
    onAbility(g, u) { u.st.inv = 1.2 + sc(g, u).d; g.burst(g.p.x, g.p.y, '#ffd84a', 20, 5); g.tele({ ring: true, x: g.p.x, y: g.p.y, r: 1.6, t: 0.4, col: '255,216,74' }); },
    tick(g, u, dt) { if (u.st.inv > 0) u.st.inv -= dt; },
    onHurt(g, u) { if (u.st.inv > 0) return 0; },
  },
  narrowvestment: { // Narrow Escape: grazes heal
    onGraze(g, u) { g.heal(6 * sc(g, u).p, true); },
  },
  answeredtalisman: { // Answered Prayer: refuse one killing blow per cooldown, then 2s untouchable
    onLethal(g, u) { if (g._saved || (u.st.cd || 0) > 0) return; const v = sc(g, u); u.st.cd = Math.max(5, 60 - v.cd); u.st.inv = 2; g._saved = true; g.p.hp = 1; g.say('Your prayer is answered!', '#ff6a6a'); g.burst(g.p.x, g.p.y, '#ff6a6a', 30, 6); },
    tick(g, u, dt) { if (u.st.cd > 0) u.st.cd -= dt; if (u.st.inv > 0) u.st.inv -= dt; },
    onHurt(g, u) { if (u.st.inv > 0) return 0; },
  },
  corsairring: { // The King's Treasure (+80 HP comes from the item's ubonus): firing while nearly dead calls up a pirate king's fury
    onFire(g, u) { const s = g.stats(); if (g.p.hp >= s.hp * 0.25) return; if (!g.has('treasure')) { g.text(g.p.x, g.p.y - 1.1, "King's Treasure!", '#ffd34d'); g.burst(g.p.x, g.p.y, '#ffd34d', 18, 4); } g.buff('treasure', 8 + sc(g, u).d); },
    tick(g) { if (g.has('treasure')) { g.dyn.def += 8; g.dyn.atk += 8; } },
  },
  /* ---------- Moonlight Village (their own formulas; see the item text) ---------- */
  rainmaker: { // Rain: hold Space while shooting; drains 68 MP/s, rain falls 4.5 tiles toward the cursor every 0.4s
    replace: true,
    tick(g, u, dt) {
      const p = g.p, on = g.abDown && (g.mouse.down || g.autofire) && p.mp > 1 && p.st.quiet <= 0; u.st.t = (u.st.t ?? 0) - dt; if (!on) return;
      p.mp = Math.max(0, p.mp - 68 * dt * g.dyn.mp);
      if (u.st.t <= 0) { u.st.t = 0.4; const tg = g.cursorTarget(4.5); g.near(tg.x, tg.y, 1.5, (e) => g.damageEnemy(e, 500 + Math.random() * 50, false, true)); for (let k = 0; k < 10; k++) g.addFx(tg.x + (Math.random() - 0.5) * 3, tg.y - 1.5 + (Math.random() - 0.5) * 2, 0, 5, 0.3, '#9ad0ff', 3); g.tele({ ring: true, x: tg.x, y: tg.y, r: 1.5, t: 0.3, col: '154,208,255' }); }
    },
  },
  taikodrums: { // Inspired for 6.5s; Crescendo: Berserk 5s, faster shots and +20% range; Adagio: Healing 40 HP/s (+1.5 per WIS over 50) 4s, slower shots, +35% range
    replace: true,
    onAbility(g, u) {
      const mode = g.abMode?.taikodrums || 0, p = g.p; p.st.inspired = Math.max(p.st.inspired, 6.5);
      if (mode === 0) { g.inspire = { spd: 1.4, range: 1.2 }; p.st.berserk = Math.max(p.st.berserk, 5); g.burst(p.x, p.y, '#ff6b6b', 20, 5); }
      else { g.inspire = { spd: 0.75, range: 1.35 }; u.st.heal = 4; p.st.healing = Math.max(p.st.healing, 4); g.burst(p.x, p.y, '#7bff9a', 20, 5); }
      g.tele({ ring: true, x: p.x, y: p.y, r: 4.5, t: 0.4, col: '255,207,90' });
    },
    tick(g, u, dt) { if (u.st.heal > 0) { u.st.heal -= dt; g.heal((40 + 1.5 * Math.max(0, g.stats().wis - 50)) * dt, true); } },
  },
  parasol: { // Trail of Seasons: up to 4 dashes per cast (see Game.parasolDash), Blossoming Power at the end of each
    replace: true,
    onAbility(g) { g.parasol = { charges: 4, at: g.t, stacks: g.parasol?.stacks || [] }; g.parasolDash(); },
  },
  wakibiki: { onAbility(g, u) { if ((u.st.cd ?? 0) > g.t) return; u.st.cd = g.t + 1.5; g.summonSpirit('blue'); } },
  happi: {
    onAbility(g, u) { if ((u.st.cd ?? 0) > g.t) return; u.st.cd = g.t + 1.5; g.summonSpirit('yellow'); },
    tick(g) { if (g.mouse.down || g.autofire) g.dyn.spd *= 0.8; }, // Focus: -25 SPD while shooting
  },
  kimono: { onAbility(g, u) { if ((u.st.cd ?? 0) > g.t) return; u.st.cd = g.t + 1.5; g.summonSpirit('pink'); } },
  kagenohikari: {
    tick(g) { g.dyn.mp *= 0.9; },
    onAbility(g, u) { if ((u.st.cd ?? 0) > g.t) return; u.st.cd = g.t + 1.5; g.summonSpirit(['pink', 'blue', 'yellow'][Math.floor(Math.random() * 3)], 2); },
  },
  makakoyumi: { onFire(g) { g.applyStatus('slowed', 0.3); } }, // Divine Disfavor
  tezutsu: { // Light Show (summon a fire spirit, 10s cooldown) or Fireworks Stockpile (cone blast with shockblasts)
    replace: true,
    onAbility(g, u) {
      const mode = g.abMode?.tezutsu || 0, p = g.p, s = g.stats();
      if (mode === 0) { if ((u.st.cd ?? 0) > g.t) { g.text(p.x, p.y - 1.1, 'Light Show recharging', '#ffb05a'); return; } u.st.cd = g.t + 10; const lvl = Math.min(3, new Set((g.allies || []).map((a) => a.kind)).size + 1); g.summonSpirit('fire', 1, [6, 8, 10][lvl - 1]); return; }
      const ang = g.aimAngle(), n = 5 + Math.floor(Math.max(0, s.wis - 33) / 5), dmg = 175 + 11 * Math.max(0, s.wis - 33), sb = 250 + 4.5 * Math.max(0, s.vit - 32), sbn = 2 + Math.floor(Math.max(0, s.vit - 32) / 5), sbr = 2 + 0.5 * Math.floor(Math.max(0, s.vit - 32) / 13);
      const hits = g.enemies.filter((e) => !e.dead && e.def.mini !== false && Math.hypot(e.x - p.x, e.y - p.y) < 9 && Math.abs(((Math.atan2(e.y - p.y, e.x - p.x) - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < Math.PI / 6).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, n);
      for (const e of hits) { g.damageEnemy(e, dmg); g.burst(e.x, e.y, '#ffb05a', 14, 4); for (let k = 0; k < 3; k++) { const near = g.enemies.filter((o) => o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < sbr).slice(0, sbn); near.forEach((o) => g.damageEnemy(o, sb, true)); } }
      for (let k = 0; k < 12; k++) { const a = ang + (k / 11 - 0.5) * (Math.PI / 3); g.addFx(p.x, p.y, Math.cos(a) * 9, Math.sin(a) * 9, 0.6, k % 2 ? '#ffb05a' : '#ff6a8a', 5); }
    },
    tick(g, u, dt) { // the stockpile: shooting refreshes nearby spirits every 5s
      if (!(g.mouse.down || g.autofire) || (g.abMode?.tezutsu || 0) !== 1) return; u.st.sp = (u.st.sp ?? 5) - dt;
      if (u.st.sp <= 0) { u.st.sp = 5; for (const a of g.allies || []) if (Math.hypot(a.x - g.p.x, a.y - g.p.y) < 6) { a.t = Math.min(a.max + 2, a.t + 2); a.min = Math.min(3, a.min + 1); } g.burst(g.p.x, g.p.y, '#ffb05a', 12, 3); }
    },
  },
  lanterncharm: { // Lantern Charm
    tick(g, u, dt) { const k = sc(g, u).p; g.heal(2 * dt * k, true); g.mana(2 * dt * k); u.st.c = (u.st.c ?? 10) - dt; if (u.st.c <= 0) { u.st.c = 10; g.heal(20 * k); g.burst(g.p.x, g.p.y, '#ffcf7a', 14, 3); } },
  },
  /* ---------- the Hadal Trench (the Lanternmaw) ---------- */
  abyssalharpoon: { // Reel In: drag foes toward you; every 3rd hit on one foe bursts
    onHit(g, u, e, d, b) { if (!b.fx || e.dead) return; const S = sc(g, u), p = g.p;
      if (!e.def.boss && !e.def.stunImmune && !e.def.keeper && !e.def.setpiece) { const dist = Math.hypot(p.x - e.x, p.y - e.y), pull = Math.min(1.5 + S.r, dist - 1.2), ux = (p.x - e.x) / (dist || 1), uy = (p.y - e.y) / (dist || 1); let k = 0; while (k + 0.25 <= pull && !g.solid(e.x + ux * (k + 0.25), e.y + uy * (k + 0.25))) k += 0.25; e.x += ux * k; e.y += uy * k; if (k > 0) for (let j = 0; j <= 4; j++) g.addFx(e.x + ((p.x - e.x) * j) / 4, e.y + ((p.y - e.y) * j) / 4, 0, 0, 0.18, '#5ad8c8', 3); }
      const M = (u.st.m ||= new WeakMap()), n = (M.get(e) || 0) + 1; M.set(e, n % 3); if (n % 3 === 0) { g.explode(e.x, e.y, 2, 240 * S.p * g.am(), '#5ad8c8'); g.text(e.x, e.y - 1.2, 'crush!', '#5ad8c8'); } },
  },
  hadalpearl: { // Crush Depth: the stasis field implodes
    onStasis(g, u, tg, r) { const S = sc(g, u); (u.st.q ||= []).push({ x: tg.x, y: tg.y, r, t: 1.2 + S.d }); },
    tick(g, u, dt) { const Q = u.st.q; if (!Q?.length) return; const S = sc(g, u);
      for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; q.t -= dt; if (g.fx.length < 300 && Math.random() < dt * 25) { const a = Math.random() * Math.PI * 2; g.addFx(q.x + Math.cos(a) * q.r, q.y + Math.sin(a) * q.r, -Math.cos(a) * q.r * 1.5, -Math.sin(a) * q.r * 1.5, 0.5, '#e8f4ff', 4); }
        if (q.t > 0) continue; Q.splice(i, 1); const hit = []; g.near(q.x, q.y, q.r, (e) => hit.push(e));
        for (const e of hit) { if (!e.def.boss && !e.def.stunImmune) { e.x += (q.x - e.x) * 0.75; e.y += (q.y - e.y) * 0.75; } g.damageEnemy(e, (320 + 80 * hit.length) * S.p * g.am(), false); }
        g.burst(q.x, q.y, '#e8f4ff', 30, 6); g.tele?.({ ring: true, x: q.x, y: q.y, r: q.r, t: 0.3, col: '232,244,255' }); g.shake = Math.max(g.shake || 0, 0.2); if (hit.length) g.text(q.x, q.y - 1, `crushed ${hit.length}`, '#e8f4ff'); } },
  },
  divingsuit: { // Pressure Seal: a bubble shield every so often (pressure immunity lives in trench.js)
    tick(g, u, dt) { if (u.st.on) { if (g.fx.length < 300 && Math.random() < dt * 8) { const a = Math.random() * Math.PI * 2; g.addFx(g.p.x + Math.cos(a) * 0.8, g.p.y - 0.3 + Math.sin(a) * 0.8, 0, -0.3, 0.4, '#bfe8ff', 4); } return; } u.st.cd = (u.st.cd ?? 3) - dt; if (u.st.cd <= 0) { u.st.on = true; g.text(g.p.x, g.p.y - 1.2, 'bubble shield', '#bfe8ff'); } },
    onHurt(g, u) { if (!u.st.on) return; const S = sc(g, u); u.st.on = false; u.st.cd = Math.max(5, 14 - S.cd); g.ring(g.p.x, g.p.y, cnt(S, 10), 60 * S.p * g.am(), 9, '#bfe8ff', 5); g.burst(g.p.x, g.p.y, '#d8f4ff', 20, 5); g.text(g.p.x, g.p.y - 1, 'pop!', '#bfe8ff'); return 0; },
  },
  anglerring: { // Lure Light: a little lure that lights the dark and zaps
    tick(g, u, dt) { const p = g.p, S = sc(g, u); u.st.a = (u.st.a || 0) + dt * 1.4; const lx = p.x + Math.cos(u.st.a) * 1.3, ly = p.y - 0.9 + Math.sin(u.st.a * 2) * 0.3; if (g.fx.length < 300) g.addFx(lx, ly, 0, 0, 0.08, '#9affd8', 6);
      u.st.z = (u.st.z ?? 1.2) - dt; if (u.st.z > 0) return; u.st.z = 1.2; let best = null, bd = 64; for (const e of g.enemies) { if (e.dead) continue; const q = (e.x - lx) ** 2 + (e.y - ly) ** 2; if (q < bd) { bd = q; best = e; } } if (!best) return;
      g.damageEnemy(best, 80 * S.p * g.am(), false); best.curse = Math.max(best.curse || 0, 2 + S.d); for (let j = 0; j <= 6; j++) g.addFx(lx + ((best.x - lx) * j) / 6, ly + ((best.y - ly) * j) / 6, 0, 0, 0.2, '#9affd8', 4); },
  },
  /* ---------- treasure-room uniques (the Gilded Mimic) ---------- */
  mimicfang: { // Gilded Bite
    onHit(g, u, e, d, b) { if (!b.fx || e.dead) return; const S = sc(g, u); if (Math.random() < 0.08 + S.c) { g.addGold(Math.round(6 * S.p)); g.addFx(e.x, e.y - 0.5, 0, -1.5, 0.5, '#ffd34d', 5); }
      if (every(u, 'n', 10)) { g.damageEnemy(e, 250 * S.p * g.am(), false); g.burst(e.x, e.y, '#ffd34d', 10, 3); g.text(e.x, e.y - 1.2, 'CHOMP', '#ffd34d'); } },
  },
  hoardplate: { // Hoard: gold you carry hardens the plate
    tick(g, u) { g.dyn.def += Math.min(cnt(sc(g, u), 8), Math.floor((g.save.gold || 0) / 2000)); },
  },
  luckycoin: { // Coin Flip
    onHurt(g, u) { const S = sc(g, u); if (Math.random() >= 0.1 + S.c) return; const p = g.p; let best = null, bd = 100; for (const e of g.enemies) { if (e.dead) continue; const q = (e.x - p.x) ** 2 + (e.y - p.y) ** 2; if (q < bd) { bd = q; best = e; } }
      g.text(p.x, p.y - 1, 'heads!', '#fff0a0'); if (best) { g.damageEnemy(best, 200 * S.p * g.am(), false); for (let j = 0; j <= 6; j++) g.addFx(p.x + ((best.x - p.x) * j) / 6, p.y + ((best.y - p.y) * j) / 6, 0, 0, 0.25, '#fff0a0', 5); } return 0; },
  },
  /* ---------- uniques for the newer classes ---------- */
  novaheart: {}, // Stoke the Core: the charge and the embers live in classes.js (P.ability / abilityUp wrap)
  thousandcuts: { // Thousand Cuts: 8 cuts slice the foe apart
    onHit(g, u, e, d, b) { if (!b.fx || e.dead) return; e.cuts = (e.cutT > g.t ? e.cuts || 0 : 0) + 1; e.cutT = g.t + 6; if (e.cuts < 8) return; e.cuts = 0; g.damageEnemy(e, 400 * sc(g, u).p * g.am(), false); g.burst(e.x, e.y, '#ffd0e0', 18, 5); g.text(e.x, e.y - 1.2, 'sliced', '#ffd0e0'); },
  },
  galesplitter: { // Afterimage: an echo of each volley from where you stood
    onFire(g, u, ang, w) { (u.st.q ||= []).push({ x: g.p.x, y: g.p.y, ang, t: g.t + 0.22, w }); if (u.st.q.length > 6) u.st.q.shift(); },
    tick(g, u) { const Q = u.st.q; if (!Q?.length) return; while (Q.length && Q[0].t <= g.t) { const q = Q.shift(), w = q.w, dmg = ((w.dmg[0] + w.dmg[1]) / 2) * g.am() * 0.5 * sc(g, u).p;
      for (let i = 0; i < w.shots; i++) { const a = q.ang + (w.shots > 1 ? (i - (w.shots - 1) / 2) * (w.spread * Math.PI) / 180 : 0); const sh = g.addShot(q.x, q.y, Math.cos(a) * w.spd, Math.sin(a) * w.spd, a, dmg, w.range / w.spd, w.pierce, '#bff0ff', w.shape); if (w.wave) sh.wave = true; }
      g.addFx(q.x, q.y, 0, 0, 0.3, '#bff0ff', 6); } },
  },
  unbrokenhelm: { // Unbroken: berserk shrugs off slows and stuns; kills feed it
    tick(g) { const st = g.p.st; if (st.berserk > 0) { st.slowed = 0; st.stunned = 0; } },
    onKill(g, u) { const st = g.p.st; if (st.berserk <= 0) return; st.berserk += 0.5; g.heal(15 * sc(g, u).p); },
  },
  dawnseal: { // Dawnbreak: pillars of light on the 3 foes nearest the cursor
    onAbility(g, u, ab, tg) { const dmg = 250 * sc(g, u).p * g.am(), L = g.enemies.filter((e) => !e.dead).sort((a, b) => ((a.x - tg.x) ** 2 + (a.y - tg.y) ** 2) - ((b.x - tg.x) ** 2 + (b.y - tg.y) ** 2)).slice(0, cnt(sc(g, u), 3));
      for (const e of L) { g.damageEnemy(e, dmg, false); for (let k = 0; k < 8; k++) g.addFx(e.x + (Math.random() - 0.5) * 0.4, e.y - k * 0.35, 0, -1, 0.4, k % 2 ? '#fff4c8' : '#ffe28a', 6); } },
  },
  widowvial: { // Plague: poisoned foes burst into more poison
    onKill(g, u, e) { if (!(e.venom > g.t)) return; const S = sc(g, u), r = 3 + S.r, dps = (200 * S.p * g.am()) / 3; g.burst(e.x, e.y, '#7ad04a', 16, 4); g.tele?.({ ring: true, x: e.x, y: e.y, r, t: 0.3, col: '122,208,74' });
      g.near(e.x, e.y, r, (o) => { if (o === e) return; g.dot(o, 'plague', dps, 3); o.venom = g.t + 3; }); },
  },
  bramblesnare: { // Bramble Burst: thorns and roots
    onTrap(g, u, f) { const S = sc(g, u), dmg = 80 * S.p * g.am(), n = cnt(S, 12); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; g.addShot(f.x, f.y, Math.cos(a) * 11, Math.sin(a) * 11, a, dmg, 0.55, 3, '#9ad86a', 'arrow'); }
      g.near(f.x, f.y, f.r, (e) => { if (!e.def.boss && !e.def.stunImmune && !e.def.keeper) e.stun = Math.max(e.stun, 1.5 + S.d); }); },
  },
  stillpoint: { // Still Point: stasis erases nearby enemy bullets (never in the shrine halls)
    onStasis(g, u, tg, r0) { if (g.area.pr || g.area.duel) return; const r = Math.max(r0, 3 + sc(g, u).r); let n = 0; for (const b of g.eshots) { if (b.life > 0 && (b.x - tg.x) ** 2 + (b.y - tg.y) ** 2 < r * r) { b.life = 0; n++; g.addFx(b.x, b.y, 0, 0, 0.3, '#c8e0ff', 4); } } if (n) g.text(tg.x, tg.y - 1, `stilled ${n}`, '#c8e0ff'); },
  },
  kaleidoprism: { // Kaleidoscope: the decoy bursts into prismatic shards
    onDecoyEnd(g, u, dc) { const S = sc(g, u), dmg = 90 * S.p * g.am(), n = cnt(S, 16), C = ['#ff6a8a', '#ffd34d', '#7adc6a', '#6ab8ff', '#c87aff']; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; g.addShot(dc.x, dc.y, Math.cos(a) * 10, Math.sin(a) * 10, a, dmg, 0.6, 2, C[k % 5], 'orb'); } },
  },
  stormlord: { // Forked Storm: a second chain, and curses around the strike
    onChain(g, u, e0) { const S = sc(g, u); g.chain(e0, 100 * S.p * g.am(), cnt(S, 3), 5, 0.9, '#ffe8ff', 0, true); g.near(e0.x, e0.y, 5, (e) => { e.curse = Math.max(e.curse || 0, 3); }); },
  },
  vortexstar: { // Vortex: a great returning star
    onAbility(g, u, ab) { if (ab.ab !== 'star' || u.st.v) return; u.st.v = { x: g.p.x, y: g.p.y, a: g.aimAngle(), t: 0, back: false, hit: new Map() }; },
    tick(g, u, dt) { const c = u.st.v; if (!c) return; c.t += dt; const p = g.p; if (!c.back && c.t > 0.6) c.back = true;
      if (c.back) { const a = Math.atan2(p.y - c.y, p.x - c.x); c.a = a; if ((p.x - c.x) ** 2 + (p.y - c.y) ** 2 < 0.5 || c.t > 3) { u.st.v = null; return; } }
      c.x += Math.cos(c.a) * 14 * dt; c.y += Math.sin(c.a) * 14 * dt; const dmg = 140 * sc(g, u).p * g.am();
      g.near(c.x, c.y, 1.1, (e) => { const k = (c.back ? 'b' : 'o'); if (c.hit.get(e) === k) return; c.hit.set(e, k); g.damageEnemy(e, dmg, false); g.mana(2); });
      if (g.fx.length < 300) for (let k = 0; k < 4; k++) { const a = g.t * 20 + (k * Math.PI) / 2; g.addFx(c.x + Math.cos(a) * 0.6, c.y + Math.sin(a) * 0.6, 0, 0, 0.12, k % 2 ? '#e8e8f8' : '#8a8aa8', 5); } },
  },
  lastlight: { // Last Light: the flurry executes wounded foes
    onHit(g, u, e, d, b) { if (!b.ab || e.dead || e.hp > e.max * 0.3) return; g.damageEnemy(e, d * 2, true); g.heal(8 * sc(g, u).p, true); g.addFx(e.x, e.y, 0, -1, 0.4, '#ffb080', 6); },
  },
  starlute: { // Falling Stars: six stars around the cursor
    onAbility(g, u, ab, tg) { (u.st.q ||= []); const n = cnt(sc(g, u), 6); for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, r = Math.random() * 2.5; u.st.q.push({ x: tg.x + Math.cos(a) * r, y: tg.y + Math.sin(a) * r, t: g.t + 0.25 * (k + 1) }); } },
    tick(g, u) { const Q = u.st.q; if (!Q?.length) return; for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; if (q.t > g.t) { if (g.fx.length < 300) g.addFx(q.x, q.y - (q.t - g.t) * 12, 0, 6, 0.08, '#ffe08a', 5); continue; } Q.splice(i, 1);
      g.burst(q.x, q.y, '#ffe08a', 10, 4); g.near(q.x, q.y, 1.5, (e) => g.damageEnemy(e, 150 * sc(g, u).p * g.am(), false)); } },
  },
  pactmace: { // The Host: one more spirit, and spirits burst when they fade
    onAbility(g, u, ab) { if (ab.ab !== 'mace') return; const p = g.p, s = g.thralls?.at(-1); if (s) g.thralls.push({ ...s, x: p.x, y: p.y, a: s.a + 1.3, ft: 0.3 }); },
    onThrallEnd(g, u, s) { g.explode(s.x, s.y, 2.5, 180 * sc(g, u).p * g.am(), '#9af0e0'); },
  },
  voidsheath: { // Severed Sky: the dash path splits a moment later
    onDash(g, u, D) { (u.st.q ||= []).push({ ...D, at: g.t + 0.4 }); },
    tick(g, u) { const Q = u.st.q; if (!Q?.length) return; for (let i = Q.length - 1; i >= 0; i--) { const D = Q[i];
      if (D.at > g.t) { if (g.fx.length < 300) { const k = Math.random(); g.addFx(D.x0 + (D.x1 - D.x0) * k, D.y0 + (D.y1 - D.y0) * k, 0, 0, 0.1, '#b8a0ff', 4); } continue; } Q.splice(i, 1);
      const dx = D.x1 - D.x0, dy = D.y1 - D.y0, L2 = dx * dx + dy * dy || 1, dmg = 300 * sc(g, u).p * g.am();
      for (const e of g.enemies) { if (e.dead) continue; const t = Math.max(0, Math.min(1, ((e.x - D.x0) * dx + (e.y - D.y0) * dy) / L2)), qx = D.x0 + dx * t - e.x, qy = D.y0 + dy * t - e.y; if (qx * qx + qy * qy < 2.25) g.damageEnemy(e, dmg, false); }
      for (let k = 0; k <= 10; k++) g.addFx(D.x0 + (dx * k) / 10, D.y0 + (dy * k) / 10, 0, 0, 0.35, k % 2 ? '#ffffff' : '#b8a0ff', 7); } },
  },
  heartwood: { // Heartwood: blossoms in the grove heal and restore mana
    onGrove(g, u, tg, r, t) { (u.st.b ||= []); const n = cnt(sc(g, u), 3); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + Math.random(); u.st.b.push({ x: tg.x + Math.cos(a) * r * 0.55, y: tg.y + Math.sin(a) * r * 0.55, t: g.t + t }); } while (u.st.b.length > 15) u.st.b.shift(); },
    tick(g, u) { const B = u.st.b; if (!B?.length) return; const p = g.p; u.st.f = (u.st.f || 0) + 1;
      for (let i = B.length - 1; i >= 0; i--) { const b = B[i]; if (b.t < g.t) { B.splice(i, 1); continue; } if ((p.x - b.x) ** 2 + (p.y - b.y) ** 2 < 0.5) { g.heal(60 * sc(g, u).p); g.mana(20); g.burst(b.x, b.y, '#e8a0c8', 12, 3); B.splice(i, 1); continue; }
        if (u.st.f % 4 === 0 && g.fx.length < 300) g.addFx(b.x + (Math.random() - 0.5) * 0.5, b.y + (Math.random() - 0.5) * 0.4, 0, -0.4, 0.4, Math.random() < 0.5 ? '#ff9ad0' : '#ffe0f0', 5); } },
  },
  /* ---------- user-designed uniques ---------- */
  vigor: { // Festival Spirit, and two alternating wavy, decelerating shot patterns
    onFirePre(g, u, m) { u.st.two = !u.st.two; if (u.st.two) m.rate *= 0.8 / 1.05; },
    onFire(g, u, ang, w) {
      let b = null; for (let i = g.shots.length - 1; i >= 0; i--) { const s = g.shots[i]; if (s.fx === w.id && !s.vg && s.age === 0) { b = s; break; } }
      if (b) { const two = u.st.two, amp = two ? 0.5 : 0.2; g.vigorShot(b, ang, amp, 1);
        if (two) { const c = g.addShot(b.x, b.y, b.vx, b.vy, ang, b.dmg * (0.9 + Math.random() * 0.2), b.life, b.pierce, b.col, b.shape, w.id); g.vigorShot(c, ang, amp, -1); } }
      const S = (u.st.sp ||= []); if (Math.random() < 0.05 && S.length < 3) { S.push({ t: 0, f: 1.6, a: Math.random() * 6.28 }); g.text(g.p.x, g.p.y - 1, 'festival spirit!', '#ffd36a'); g.burst(g.p.x, g.p.y, '#ffd36a', 14, 3); }
    },
    tick(g, u, dt) {
      const S = u.st.sp; if (!S?.length) return; const p = g.p, col = ['#ffd36a', '#ff7aa8', '#7ad8ff', '#a8ff7a'];
      for (let i = S.length - 1; i >= 0; i--) { const s = S[i]; s.t += dt; s.f -= dt; s.a += 1.4 * dt;
        const x = p.x + Math.cos(s.a) * 1.4, y = p.y - 0.6 + Math.sin(s.a) * 0.9;
        if (g.fx.length < 400) { g.addFx(x - 0.1, y - 0.1, 0, 0, 0.4, '#fff6d8', 10); g.addFx(x - 0.15, y - 0.15, 0, 0, 0.22, col[(s.t * 4 | 0) % 4], 14); g.addFx(x + (Math.random() - 0.5) * 0.5, y + (Math.random() - 0.5) * 0.4, 0, -0.8, 0.35, col[(Math.random() * 4) | 0], 4); }
        if (s.t >= 8) { S.splice(i, 1); g.burst(x, y, '#ffd36a', 26, 6); g.burst(x, y, '#ff7aa8', 16, 4); g.tele?.({ ring: true, x, y, r: 3, t: 0.3, col: '255,211,106' }); g.near(x, y, 3, (e) => g.damageEnemy(e, 250)); continue; }
        if (s.f > 0) continue; s.f += 1.6; let best = null, bd = 64;
        for (const e of g.enemies) { if (e.dead) continue; const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; } }
        if (best) { g.damageEnemy(best, 250); for (let k = 0; k <= 8; k++) g.addFx(x + ((best.x - x) * k) / 8, y + ((best.y - y) * k) / 8, 0, 0, 0.3, col[k % 4], 5); }
      }
    },
  },
  blasphemousseal: { // Blasphemous Prayer: Healing and Damaging (WIS over 50 stretches both), and a moment of invulnerability
    replace: true,
    onAbility(g, u) {
      const p = g.p, w = Math.max(0, g.stats().wis - 50), t = 5 + 0.1 * w, r = 5 + 0.1 * w; /* single player: the party is you */
      p.st.healing = Math.max(p.st.healing, t); p.st.damaging = Math.max(p.st.damaging, t); p.st.invuln = Math.max(p.st.invuln, 2.2);
      (g.cfx ||= []).push({ k: 'ring', x: p.x, y: p.y, r, t: 0.5, max: 0.5, col: '232,224,255' }); g.burst(p.x, p.y, '#e8e0ff', 22, 4); g.burst(p.x, p.y, '#ff9a3a', 10, 3);
      g.text(p.x, p.y - 1.2, 'invulnerable', '#d8e8ff');
    },
  },
  eyering: { // Psychic Retaliation: getting hit fires a decelerating psychic bolt at the nearest foe
    onDamaged(g, u) {
      if (u.st.cd > g.t) return; u.st.cd = g.t + 0.15; const p = g.p; let best = null, bd = 11 * 11;
      for (const e of g.enemies) { if (e.dead) continue; const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2; if (d < bd) { bd = d; best = e; } }
      if (!best) return; const an = Math.atan2(best.y - p.y, best.x - p.x);
      // 0.1s at 17, then -9/s: 17t - 4.5t^2 = 8.65 more tiles gives 10.35 in all (about 0.706s)
      const b = g.addShot(p.x, p.y, Math.cos(an) * 17, Math.sin(an) * 17, an, 300 + Math.random() * 100, 0.706, 1, '#c87aff', 'orb', 'eye');
      g.curveShot(b, an, { acc: -9, vmin: 10, delay: 0.1 }); g.burst(p.x, p.y, '#c87aff', 8, 3);
    },
  },
  cursedfinger: { // Malevolent Shrine: a domain expansion that slashes everything inside
    replace: true,
    onAbility(g, u) { const v = sc(g, u); g.domainOpen(g.p.x, g.p.y, { r: 9 + v.r, t: 4, dmg: 60 * g.am() * v.p, rate: 10 }); },
  },
  /* ---------- Secure Contain Protect: one item per anomaly ---------- */
  scpbar: { // Expunge: every 10th hit bars a foe (Cursed and Stunned; bosses only Cursed) and hits it
    onHit(g, u, e) { if (!every(u, 'n', 10) || e.dead) return; const v = sc(g, u), t = 2.5 + v.d; e.curse = Math.max(e.curse || 0, t); if (!isBossE(e)) e.stun = Math.max(e.stun || 0, t);
      g.damageEnemy(e, 120 * g.am() * v.p); g.scAdd({ k: 'bar', e, t }); g.text(e.x, e.y - 1.6, '[EXPUNGED]', '#e8e8e8'); },
  },
  gateflame: { // Gate's Flame: hits burn; every 4th swing sweeps an arc of flames
    onHit(g, u, e) { const v = sc(g, u); g.dot(e, 'gateflame', 40 * g.am() * v.p, 3); },
    onFire(g, u, ang) { if (!every(u, 'n', 4)) return; const v = sc(g, u); for (let k = -3; k <= 3; k++) { const b = g.playerShot(ang + k * 0.24, 90 * g.am() * v.p, 11, 4.5, 2, '#ff8a2a', 'orb', 'gatearc'); if (b) b.ab = 1; } g.burst(g.p.x, g.p.y, '#ff8a2a', 10, 3); },
  },
  livingrobe: { // Redecorate: the dead become flesh furniture that spits at foes
    onKill(g, u, e) { if (isBossE(e)) return; const v = sc(g, u), mine = (g.scfx || []).filter((q) => q.k === 'furn' && q.t > 0 && q.area === g.area); if (mine.length >= cnt(v, 3)) mine[0].t = 0; g.scAdd({ k: 'furn', x: e.x, y: e.y, t: 4 + v.d, f: 0.2, dmg: 60 * g.am() * v.p }); },
    tick(g, u, dt) { for (const q of g.scfx || []) { if (q.k !== 'furn' || q.t <= 0) continue; q.f -= dt; if (q.f > 0) continue; q.f = 0.5; const t = nearestE(g, q.x, q.y, 7); if (!t) continue; const a = Math.atan2(t.y - q.y, t.x - q.x), b = g.addShot(q.x, q.y - 0.3, Math.cos(a) * 11, Math.sin(a) * 11, a, q.dmg, 0.7, 1, '#d87a7a', 'orb', 'furn'); b.ab = 1; } },
  },
  wetware: { // Overclock: hits raise your rate of fire; at the cap it overheats in a burst
    onHit(g, u) { const v = sc(g, u), cap = 30 * v.p; u.st.h = Math.min(cap, (u.st.h || 0) + 1); u.st.lh = g.t;
      if (u.st.h >= cap) { u.st.h = 0; const p = g.p; g.near(p.x, p.y, 3, (q) => g.damageEnemy(q, 250 * g.am() * v.p)); g.burst(p.x, p.y, '#6aff9a', 24, 5); (g.cfx ||= []).push({ k: 'ring', x: p.x, y: p.y, r: 3, t: 0.4, max: 0.4, col: '106,255,154' }); g.text(p.x, p.y - 1.4, 'OVERHEAT', '#ffb04a'); } },
    tick(g, u, dt) { if (g.t - (u.st.lh || 0) > 1) u.st.h = Math.max(0, (u.st.h || 0) - 10 * dt); g.dyn.rate *= 1 + (u.st.h || 0) / 100; },
  },
  rustkey: { // Twelve Locks: the 12th hit on a foe opens it
    onHit(g, u, e) { e.locks = (e.locks || 0) + 1; if (e.locks < 12) return; e.locks = 0; const v = sc(g, u), x = e.x, y = e.y; g.near(x, y, 2 + v.r, (q) => g.damageEnemy(q, 600 * g.am() * v.p)); g.burst(x, y, '#c88a4a', 22, 5); g.text(x, y - 1.6, 'unlocked', '#e8c08a'); (g.cfx ||= []).push({ k: 'ring', x, y, r: 2 + v.r, t: 0.35, max: 0.35, col: '200,138,74' }); },
  },
  skeletonkey: { // Any Door: blink through walls; the landing breaks armour
    replace: true,
    onAbility(g, u) {
      const p = g.p, v = sc(g, u), R = 6 + v.r, dx = g.mouse.x - innerWidth / 2, dy = g.mouse.y - innerHeight / 2 - g.lookOff, an = Math.atan2(dy, dx) - g.cam; let d = Math.min(R, Math.hypot(dx, dy) / 48);
      while (d > 0 && g.solid(p.x + Math.cos(an) * d, p.y + Math.sin(an) * d)) d -= 0.25; if (d <= 0.2) return;
      g.burst(p.x, p.y, '#e8d8a0', 16, 4); p.x += Math.cos(an) * d; p.y += Math.sin(an) * d; g.burst(p.x, p.y, '#e8d8a0', 20, 5); (g.cfx ||= []).push({ k: 'ring', x: p.x, y: p.y, r: 3, t: 0.4, max: 0.4, col: '232,216,160' });
      g.near(p.x, p.y, 3, (e) => { g.damageEnemy(e, 200 * g.am() * v.p); e.skel = 3 + v.d; });
    },
    tick(g, u, dt) { for (const e of g.enemies) if (e.skel > 0) { e.skel -= dt; e.abroken = e.skel > 0 ? 1 : 0; } },
  },
  springgarb: { // Fountain of Youth: stand still and a spring rises under you
    tick(g, u, dt) {
      const p = g.p, moved = Math.hypot(p.x - (u.st.px ?? p.x), p.y - (u.st.py ?? p.y)) > 0.01; u.st.px = p.x; u.st.py = p.y; if (moved) { u.st.still = 0; u.st.used = false; } else u.st.still = (u.st.still || 0) + dt;
      const v = sc(g, u), sp = (g.scfx || []).find((q) => q.k === 'spring' && q.t > 0 && q.area === g.area);
      if (!sp && !u.st.used && u.st.still >= 1) { u.st.used = true; g.scAdd({ k: 'spring', x: p.x, y: p.y, r: 1.6, t: 4 + v.d }); g.burst(p.x, p.y, '#9ae8ff', 14, 3); }
      if (sp && (p.x - sp.x) ** 2 + (p.y - sp.y) ** 2 < sp.r * sp.r) { g.heal(g.stats().hp * 0.03 * v.p * dt, true); u.st.cl = (u.st.cl || 0) - dt; if (u.st.cl <= 0) { u.st.cl = 1; g.cleanse(); } }
    },
  },
  pocketworld: { // Pocket World: a tiny planet with gravity, moons and storms
    replace: true,
    onAbility(g, u, ab, tg) { const v = sc(g, u); g.scAdd({ k: 'planet', x: tg.x, y: tg.y, t: 5 + v.d, R: 4 + v.r, a: 0, z: 0.8, dmg: 90 * g.am() * v.p, zap: 60 * g.am() * v.p }); g.burst(tg.x, tg.y, '#3a7ae8', 18, 4); },
    tick(g, u, dt) {
      for (const q of g.scfx || []) { if (q.k !== 'planet' || q.t <= 0) continue; q.a += dt * 2.2; q.z -= dt;
        g.near(q.x, q.y, q.R, (e) => { const dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy) || 1; if (!isBossE(e) && d > 0.8) g.moveBody(e, (dx / d) * 2.4 * dt, (dy / d) * 2.4 * dt, 0.3);
          for (let k = 0; k < 3; k++) { const a = q.a + (k * TAU) / 3; if ((e.x - q.x - Math.cos(a) * 1.6) ** 2 + (e.y - q.y - Math.sin(a) * 1.6) ** 2 < 0.8 && (e.moonT || 0) < g.t) { e.moonT = g.t + 0.4; g.damageEnemy(e, q.dmg); } } });
        if (q.z <= 0) { q.z = 0.8; const L = []; g.near(q.x, q.y, q.R, (e) => L.push(e)); const e = L[Math.floor(Math.random() * L.length)]; if (e) { g.damageEnemy(e, q.zap); e.slow = Math.max(e.slow || 0, 1.5); for (let k = 0; k <= 6; k++) g.addFx(q.x + ((e.x - q.x) * k) / 6 + (Math.random() - 0.5) * 0.4, q.y - 0.5 + ((e.y - q.y + 0.5) * k) / 6, 0, 0, 0.25, '#e8f0ff', 4); } } }
    },
  },
  patientzero: { // Outbreak: foes in the splash carry the plague; if they die infected they rise as zombie allies
    onAbility(g, u, ab, tg) { g.near(tg.x, tg.y, 3.2, (e) => { e.plague = g.t + 8; }); },
    onKill(g, u, e) { if (!(e.plague > g.t)) return; const v = sc(g, u), mine = (g.scfx || []).filter((q) => q.k === 'zombie' && q.t > 0 && q.area === g.area); if (mine.length >= 4) mine[0].t = 0; g.scAdd({ k: 'zombie', x: e.x, y: e.y, t: 6 + v.d, f: 0, dmg: 70 * g.am() * v.p }); g.text(e.x, e.y - 1.2, 'it rises', '#8ad84a'); },
    tick(g, u, dt) { for (const q of g.scfx || []) { if (q.k !== 'zombie' || q.t <= 0) continue; const t = nearestE(g, q.x, q.y, 10); if (!t) continue; const dx = t.x - q.x, dy = t.y - q.y, d = Math.hypot(dx, dy) || 1;
      if (d > 0.9) { q.x += (dx / d) * 4 * dt; q.y += (dy / d) * 4 * dt; } else { q.f -= dt; if (q.f <= 0) { q.f = 0.6; g.damageEnemy(t, q.dmg); g.burst(t.x, t.y, '#8ad84a', 5, 2); } } } },
  },
  redicebow: { // Inverted Thermals: hits leave red ice that Slows and then shatters
    onHit(g, u, e) { if ((u.st.cd || 0) > g.t) return; u.st.cd = g.t + 0.35; const v = sc(g, u), mine = (g.scfx || []).filter((q) => q.k === 'ice' && q.t > 0 && q.area === g.area); if (mine.length >= cnt(v, 4)) mine[0].t = 0.01; g.scAdd({ k: 'ice', x: e.x, y: e.y, t: 2, r: 1.5 + v.r, dmg: 150 * g.am() * v.p }); },
    tick(g) { for (const q of g.scfx || []) { if (q.k !== 'ice' || q.done) continue; if (q.t > 0) { g.near(q.x, q.y, q.r, (e) => { e.slow = Math.max(e.slow || 0, 0.3); }); continue; }
      q.done = true; g.near(q.x, q.y, q.r, (e) => g.damageEnemy(e, q.dmg)); g.burst(q.x, q.y, '#ff3a4a', 18, 4); g.burst(q.x, q.y, '#ffd0d8', 8, 3); } },
  },
  collarremote: { // Collar: collared foes turn on their allies, then the collar blows
    replace: true,
    onAbility(g, u, ab, tg) { const v = sc(g, u), L = []; g.near(tg.x, tg.y, 4, (e) => L.push(e)); L.sort((a, b) => (a.x - tg.x) ** 2 + (a.y - tg.y) ** 2 - ((b.x - tg.x) ** 2 + (b.y - tg.y) ** 2));
      for (const e of L.slice(0, cnt(v, 2))) { g.scAdd({ k: 'collar', e, t: 5 + v.d, f: 0.3, dmg: 80 * g.am() * v.p, boom: 300 * g.am() * v.p }); g.text(e.x, e.y - 1.4, 'collared', '#c8a0ff'); }
      if (!L.length) g.text(tg.x, tg.y, 'no one to collar', '#c8a0ff'); },
    tick(g, u, dt) { for (const q of g.scfx || []) { if (q.k !== 'collar' || q.done) continue; const e = q.e; if (e.dead) { q.done = true; continue; }
      if (q.t <= 0) { q.done = true; g.near(e.x, e.y, 2.5, (f) => g.damageEnemy(f, q.boom)); g.burst(e.x, e.y, '#c8a0ff', 22, 5); continue; }
      if (isBossE(e)) continue; e.stun = Math.max(e.stun || 0, 0.15); q.f -= dt; if (q.f > 0) continue; q.f = 0.5;
      let t = null, bd = 1e9; for (const f of g.enemies) { if (f === e || f.dead) continue; const d0 = (f.x - e.x) ** 2 + (f.y - e.y) ** 2; if (d0 > 64) continue; const d = d0 + (g.scfx.some((c) => c.k === 'collar' && !c.done && c.e === f) ? 400 : 0); if (d < bd) { bd = d; t = f; } } // its own side first, other collared foes last
      if (t) { const a = Math.atan2(t.y - e.y, t.x - e.x), b = g.addShot(e.x, e.y, Math.cos(a) * 12, Math.sin(a) * 12, a, q.dmg, 0.8, 1, '#c8a0ff', 'orb', 'collar'); b.ab = 1; b.hit.push(e); } } },
  },
  gospel: { // Witch's Hands: shadow hands reach to the cursor and grab what is there (heal still happens)
    onAbility(g, u) { const v = sc(g, u); g.gospelCast({ n: cnt(v, 6), reach: 9 + v.r, area: 2.5 + v.r, dmg: 110 * g.am() * v.p, hold: 0.6 + v.d }); },
  },
  keenapin: { // Startled: getting hit explodes and turns you invisible (6s cooldown)
    onDamaged(g, u) {
      if (u.st.cd > g.t) return; u.st.cd = g.t + 6; const p = g.p, v = sc(g, u), r = 3 + v.r;
      g.near(p.x, p.y, r, (e) => g.damageEnemy(e, 150 * g.am() * v.p)); p.st.invis = Math.max(p.st.invis, 2.5 + v.d);
      (g.cfx ||= []).push({ k: 'ring', x: p.x, y: p.y, r, t: 0.4, max: 0.4, col: '255,170,90' }); g.burst(p.x, p.y, '#ffb05a', 26, 6); g.burst(p.x, p.y, '#ffffff', 14, 4); g.shake = Math.max(g.shake, 0.3);
      g.text(p.x, p.y - 1.2, 'poof!', '#eef0f8');
    },
  },
  twilightgem: { // Twilight: the ability costs 20% less MP
    tick(g) { g.dyn.mp *= 0.8; },
  },
};
UFX.commandcornea = UFX.hexeye; /* Command Cornea runs the Hex mechanic with its own MP cost and stats */
