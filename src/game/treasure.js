// Treasure rooms: about one dungeon run in twenty has a special room. It may sit in plain sight (an ordinary side room
// that was cleared out and filled with something better), or be hidden behind a cracked wall that breaks when you
// shoot it. Inside is one of:
//   mimic   a treasure chest that is really the Gilded Mimic, a mini-boss with its own uniques (src 'treasure')
//   hoard   coin piles to scoop up and a chest of the dungeon boss's loot
//   picnic  a picnic someone left behind; the cake heals you fully
//   party   harmless party slimes that pop into confetti and coins
import { DUNGEONS, ENEMIES, UNIQUE_BY_SRC } from './data.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)];
export const TREASURE_CHANCE = 0.05;
export const TREASURE_KINDS = ['mimic', 'mimic', 'mimic', 'hoard', 'picnic', 'party'];
/** The mimic's HP by dungeon tier (about 15s of fire for a player geared for that tier). */
const MIMIC_HP = { 1: 3500, 2: 6500, 3: 11000, 4: 17000, 5: 25000, 6: 31000 };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** The Gilded Mimic: fr -1 is the shut chest it pretends to be, 0 and 1 the chomping frames. */
const ART = new Map();
export function mimicArt(fr) {
  if (ART.has(fr)) return ART.get(fr);
  const c = document.createElement('canvas'); c.width = 72; c.height = 64; const x = c.getContext('2d'); ART.set(fr, c);
  const R = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(36, 58, 28, 5, 0, 0, TAU); x.fill();
  const open = fr >= 0, gape = fr === 1 ? 16 : 10;
  // the box
  R('#3a2410', 8, 30, 56, 26); R('#8a5a2a', 10, 32, 52, 22); R('#a8743a', 10, 32, 52, 5); for (const bx of [10, 56]) R('#e8c040', bx, 32, 6, 22); R('#e8c040', 10, 44, 52, 4);
  if (!open) { R('#3a2410', 8, 14, 56, 18); R('#9a6a32', 10, 16, 52, 14); R('#b8844a', 10, 16, 52, 4); for (const bx of [10, 56]) R('#e8c040', bx, 16, 6, 14); R('#e8c040', 32, 24, 8, 10); R('#5a3a10', 35, 28, 2, 4); return c; }
  // the lid, thrown back, and a mouth full of teeth
  const ly = 30 - gape; R('#3a2410', 8, ly - 16, 56, 18); R('#9a6a32', 10, ly - 14, 52, 14); for (const bx of [10, 56]) R('#e8c040', bx, ly - 14, 6, 14);
  R('#2a0a10', 12, ly + 2, 48, gape + 2); R('#c83a4a', 22, 28 + (fr === 1 ? 2 : 0), 26, 8); R('#e85a6a', 26, 30, 14, 3); // the tongue
  x.fillStyle = '#f4ecd8'; for (let k = 0; k < 7; k++) { const tx = 13 + k * 7; x.beginPath(); x.moveTo(tx, ly + 2); x.lineTo(tx + 6, ly + 2); x.lineTo(tx + 3, ly + 8); x.fill(); x.beginPath(); x.moveTo(tx, 32); x.lineTo(tx + 6, 32); x.lineTo(tx + 3, 26); x.fill(); }
  x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(24, ly - 6, 4, 0, TAU); x.arc(48, ly - 6, 4, 0, TAU); x.fill(); R('#2a0a10', 23, ly - 8, 2, 4); R('#2a0a10', 47, ly - 8, 2, 4);
  return c;
}

export function installTreasure(Game, { rollUnique, rollLoot, addBagLoot }) {
  const P = Game.prototype;
  const tier = (g) => DUNGEONS[g.area.id]?.minLt || 3;

  /** Called at the end of dungeon population: maybe add a treasure room. trForce / trForceKind / trForceHidden are for tests. */
  P.trMaybe = function () {
    const a = this.area; a.tr = null; if (!(this.trForce || Math.random() < TREASURE_CHANCE)) return;
    const kind = this.trForceKind || pick(TREASURE_KINDS), hide = this.trForceHidden ?? Math.random() < 0.5;
    const r = (hide && this.trCarve()) || this.trClaim(); if (!r) return;
    a.tr = { room: r, kind, hidden: !!r.secret, found: false, props: [], cake: true }; this.trFill();
  };
  /** In plain sight: take over a side room (or a middle room) and clear out whatever was going to fight there. */
  P.trClaim = function () {
    const a = this.area, last = a.rooms.length - 1, busy = new Set((a.enc || []).filter((E) => E.type === 'keeper').map((E) => E.room));
    const L = [...(a.branches || []), ...a.rooms.slice(1, last)].filter((r) => r && r !== a.miniRoom && !busy.has(r) && r.w >= 7 && r.h >= 7); if (!L.length) return null;
    const r = pick(L), inR = (x, y) => x >= r.x - 0.5 && y >= r.y - 0.5 && x <= r.x + r.w + 0.5 && y <= r.y + r.h + 0.5, E = (a.enc || []).find((q) => q.room === r);
    for (const e of this.enemies) if ((E && e.enc === E.id) || (inR(e.x, e.y) && !e.def.boss && !e.def.keeper)) { e.dead = true; e.hp = 0; }
    this.enemies = this.enemies.filter((e) => !e.dead); if (E) a.enc = a.enc.filter((q) => q !== E);
    this.traps = this.traps.filter((t) => !inR(t.x, t.y)); if (a.decor) a.decor = a.decor.filter((d) => !inR(d.x, d.y));
    return r;
  };
  /** Hidden: dig a new room into solid rock beside an existing one, reached through a cracked wall. */
  P.trCarve = function () {
    const a = this.area, W = a.W, H = a.H, T = a.tiles, last = a.rooms.length - 1, rooms = [...a.rooms.slice(0, last), ...(a.branches || [])].sort(() => Math.random() - 0.5);
    const rock = (x, y) => x >= 2 && y >= 2 && x < W - 2 && y < H - 2 && T[y * W + x] === 1;
    for (const r of rooms) for (const [dx, dy] of [...DIRS].sort(() => Math.random() - 0.5)) {
      let sx = Math.floor(r.cx), sy = Math.floor(r.cy), n = 0; while (T[sy * W + sx] !== 1 && n++ < 20) { sx += dx; sy += dy; } if (n >= 20) continue; // first wall tile straight out from the centre
      const L = 4, HALF = 4, cx = sx + dx * (L + HALF), cy = sy + dy * (L + HALF), px = -dy, py = dx; let ok = true;
      for (let y = cy - HALF - 1; ok && y <= cy + HALF + 1; y++) for (let x = cx - HALF - 1; x <= cx + HALF + 1; x++) if (!rock(x, y)) { ok = false; break; }
      for (let k = 0; ok && k < L; k++) for (let s = -2; s <= 2; s++) if (!rock(sx + dx * k + px * s, sy + dy * k + py * s)) { ok = false; break; }
      if (!ok) continue;
      for (let k = 1; k < L; k++) for (let s = -1; s <= 1; s++) T[(sy + dy * k + py * s) * W + sx + dx * k + px * s] = 0;
      for (let y = cy - HALF; y <= cy + HALF; y++) for (let x = cx - HALF; x <= cx + HALF; x++) if (Math.min(x - (cx - HALF), cx + HALF - x) + Math.min(y - (cy - HALF), cy + HALF - y) >= 2) T[y * W + x] = 0;
      const secret = []; for (let s = -1; s <= 1; s++) secret.push((sy + py * s) * W + sx + px * s); // the mouth of the passage stays wall, cracked
      a.secret = new Map(secret.map((i) => [i, 1])); a.secretHp = 3;
      return { x: cx - HALF, y: cy - HALF, w: HALF * 2 + 1, h: HALF * 2 + 1, cx: cx + 0.5, cy: cy + 0.5, kind: 'treasure', secret, doors: [] };
    }
    return null;
  };
  P.trFill = function () {
    const a = this.area, R = a.tr, r = R.room, cx = r.cx, cy = r.cy, props = R.props;
    const spot = (pad = 1.2) => { for (let t = 0; t < 40; t++) { const x = rand(r.x + pad, r.x + r.w - pad), y = rand(r.y + pad, r.y + r.h - pad); if (!this.solid(x, y) && !props.some((q) => Math.hypot(q.x - x, q.y - y) < 1.2)) return { x, y }; } return { x: cx, y: cy }; };
    if (R.kind === 'mimic') { props.push({ k: 'mimic', x: cx, y: cy }); for (let k = 0; k < 6; k++) props.push({ k: 'coins', ...spot(), v: k % 3, deco: true }); }
    else if (R.kind === 'hoard') { for (let k = 0; k < 10; k++) props.push({ k: 'coins', ...spot(), v: k % 3 }); props.push({ k: 'chest', x: cx, y: cy }); }
    else if (R.kind === 'picnic') { props.push({ k: 'blanket', x: cx, y: cy }, { k: 'cake', x: cx, y: cy - 0.2 }, { k: 'basket', x: cx + 1.4, y: cy + 0.5 }); }
    else { props.push({ k: 'disco', x: cx, y: cy - 2.5 }); for (let k = 0; k < 4; k++) props.push({ k: 'banner', ...spot(0.8), v: k }); for (let k = 0; k < 6; k++) { const s = spot(), e = this.spawnEnemy('partyslime', s.x, s.y); e.x = s.x; e.y = s.y; e.home = { x: cx, y: cy }; } }
  };
  /** A player shot struck a wall tile: cracked walls give way after three hits. */
  P.trHitWall = function (x, y) {
    const a = this.area, i = Math.floor(y) * a.W + Math.floor(x); if (!a.secret?.has(i)) return;
    a.secretHp--; this.burst(x, y, '#c8b8a0', 6, 3); if (a.secretHp > 0) return;
    for (const j of a.secret.keys()) { this.setTile(j % a.W, Math.floor(j / a.W), 0); this.burst((j % a.W) + 0.5, Math.floor(j / a.W) + 0.5, '#a89880', 10, 4); }
    a.secret = null; this.announce?.('The cracked wall crumbles: a hidden passage!'); this.shake = Math.max(this.shake || 0, 0.25);
  };
  /** Cracks drawn into a chunk over the hidden passage's mouth (subtle, so sharp eyes find it). */
  P.trCrack = function (x, a, cx, cy, CH, TS) {
    if (!a.secret) return; x.strokeStyle = 'rgba(20,14,10,.55)'; x.lineWidth = 2;
    for (const i of a.secret.keys()) { const tx = i % a.W, ty = Math.floor(i / a.W), px = (tx - cx * CH) * TS, py = (ty - cy * CH) * TS; if (px < 0 || py < 0 || px >= CH * TS || py >= CH * TS) continue;
      x.beginPath(); x.moveTo(px + TS * 0.2, py + TS * 0.15); x.lineTo(px + TS * 0.45, py + TS * 0.45); x.lineTo(px + TS * 0.35, py + TS * 0.7); x.lineTo(px + TS * 0.6, py + TS * 0.9); x.moveTo(px + TS * 0.45, py + TS * 0.45); x.lineTo(px + TS * 0.8, py + TS * 0.35); x.stroke(); }
    x.lineWidth = 1;
  };
  P.trTick = function (dt) {
    const a = this.area, R = a.tr; if (!R) return; const p = this.p, r = R.room, inside = p.x > r.x && p.y > r.y && p.x < r.x + r.w && p.y < r.y + r.h;
    if (!R.found && inside) { R.found = true; this.announce?.(R.hidden ? 'You found a hidden treasure room!' : 'A treasure room!'); this.burst(p.x, p.y, '#ffd34d', 20, 5); }
    for (let i = R.props.length - 1; i >= 0; i--) {
      const q = R.props[i], d = Math.hypot(q.x - p.x, q.y - p.y);
      if (q.k === 'mimic' && (d < 3.2 || (q.hit || 0) > 0)) { // the chest wakes up
        R.props.splice(i, 1); const e = this.spawnEnemy('gildedmimic', q.x, q.y); e.x = q.x; e.y = q.y; e.hp = e.max = Math.round((MIMIC_HP[tier(this)] || 17000) * (this.md().bossHp || 1)); e.home = { x: r.cx, y: r.cy }; e.lair = r; e.aggro = true; R.mimic = e;
        this.announce?.('The chest was a Gilded Mimic!'); this.shake = Math.max(this.shake || 0, 0.35); this.burst(q.x, q.y, '#ffd34d', 26, 6);
      } else if (q.k === 'coins' && !q.deco && d < 0.9) { R.props.splice(i, 1); this.addGold(Math.round(rand(20, 40) * tier(this))); this.burst(q.x, q.y, '#ffd34d', 10, 3); }
      else if (q.k === 'chest' && d < 1.1) { R.props.splice(i, 1); const D = DUNGEONS[a.id]; addBagLoot(this, q.x, q.y, rollLoot(ENEMIES[D.boss], true, a.id, 1.5)); this.burst(q.x, q.y, '#ffd34d', 20, 4); this.text(q.x, q.y - 1, 'treasure!', '#ffd34d'); }
      else if (q.k === 'cake' && R.cake && d < 1.1) { R.cake = false; const s = this.stats(); p.hp = s.hp; p.mp = s.mp; p.st.healing = Math.max(p.st.healing, 6); this.text(p.x, p.y - 1.2, 'Delicious!', '#ff9ad0'); this.burst(q.x, q.y, '#ffe0f0', 16, 3); }
    }
  };
  /** Props are drawn upright, like other objects. */
  P.trDraw = function (ctx, at) {
    const R = this.area.tr; if (!R) return; const T = this.t;
    for (const q of R.props) at(q.x, q.y, () => {
      if (q.k === 'mimic') { const c = mimicArt(-1); ctx.drawImage(c, -c.width / 2, 22 - c.height); }
      else if (q.k === 'coins') { for (let k = 0; k < 5 + q.v * 2; k++) { const a = k * 2.4, rr = 2 + (k % 4) * 3; ctx.fillStyle = k % 2 ? '#e8b030' : '#ffd34d'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * rr, 10 + Math.sin(a) * rr * 0.5 - k * 0.6, 5, 3, 0, 0, TAU); ctx.fill(); } if (Math.sin(T * 3 + q.x) > 0.95) { ctx.fillStyle = '#fff'; ctx.fillRect(-2, 2, 3, 3); } }
      else if (q.k === 'chest') { const c = mimicArt(-1); ctx.drawImage(c, -c.width / 2, 22 - c.height); }
      else if (q.k === 'blanket') { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { ctx.fillStyle = (i + j) % 2 ? '#f4ecd8' : '#d84a4a'; ctx.fillRect(-48 + i * 16, -12 + j * 12, 16, 12); } }
      else if (q.k === 'cake') { if (R.cake) { ctx.fillStyle = '#c88a5a'; ctx.fillRect(-12, -6, 24, 14); ctx.fillStyle = '#ffe0f0'; ctx.fillRect(-12, -10, 24, 6); ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(0, -13, 3, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff4b0'; ctx.fillRect(-1, -22, 2, 7); ctx.fillStyle = `rgba(255,200,80,${0.6 + 0.4 * Math.sin(T * 12)})`; ctx.fillRect(-2, -26, 4, 4); } else { ctx.fillStyle = '#c88a5a'; for (let k = 0; k < 5; k++) ctx.fillRect(-8 + k * 4, 4 - (k % 2) * 2, 2, 2); } }
      else if (q.k === 'basket') { ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-10, -4, 20, 12); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -4, 8, Math.PI, 0); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(-4, -6, 3, 0, TAU); ctx.fill(); }
      else if (q.k === 'disco') { ctx.fillStyle = '#6a6a7a'; ctx.fillRect(-1, -60, 2, 30); const a = T * 2; for (let k = 0; k < 16; k++) { const b = a + k * 0.4; ctx.fillStyle = `hsl(${(k * 47 + T * 120) % 360},90%,70%)`; ctx.fillRect(Math.cos(b) * 8 - 2, -24 + Math.sin(k) * 7 - 2, 4, 4); } ctx.globalAlpha = 0.12; ctx.fillStyle = `hsl(${(T * 90) % 360},90%,60%)`; ctx.beginPath(); ctx.arc(0, 40, 90, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      else if (q.k === 'banner') { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-1, -30, 2, 40); for (let k = 0; k < 4; k++) { ctx.fillStyle = ['#ff5a7a', '#ffd34d', '#6ab8ff', '#7adc6a'][(k + q.v) % 4]; ctx.beginPath(); ctx.moveTo(1 + k * 7, -30); ctx.lineTo(8 + k * 7, -30); ctx.lineTo(4.5 + k * 7, -22 + Math.sin(T * 4 + k) * 1.5); ctx.fill(); } }
    });
  };

  /* ---------------- the Gilded Mimic and the party slimes ---------------- */
  const M = ENEMIES.gildedmimic;
  Object.defineProperty(M, '_spr', { get: () => mimicArt(0), set() {}, configurable: true });
  Object.defineProperty(M, '_spr1', { get: () => mimicArt(1), set() {}, configurable: true });
  M.brain = (g, e, dt, p) => { // lunges at you every few seconds, coins flying from its mouth
    e.lgT = (e.lgT ?? 2.5) - dt;
    if (e.lunge > 0) { e.lunge -= dt; const nx = e.x + e.lvx * dt, ny = e.y + e.lvy * dt; if (!g.solid(nx, ny)) { e.x = nx; e.y = ny; } if (g.fx.length < 300) g.addFx(e.x, e.y + 0.4, 0, 0, 0.25, '#ffd34d', 5); return true; }
    if (e.lgT <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < 9) { e.lgT = rand(2.8, 3.8); const a = Math.atan2(p.y - e.y, p.x - e.x); e.lunge = 0.4; e.lvx = Math.cos(a) * 14; e.lvy = Math.sin(a) * 14; g.text(e.x, e.y - 1.4, 'CHOMP', '#ffd34d');
      for (let k = 0; k < 10; k++) g.bullet(e.x, e.y, a + Math.PI + (k - 4.5) * 0.22, 5 + Math.random() * 2, 40, { col: '#ffd34d', look: 'orb', sz: 0.8, src: 'a Gilded Mimic', life: 2.5 }); }
    return false;
  };
  M.onDeath = (g, e) => { // its own uniques, plus the dungeon boss's loot table and a pile of gold
    const a = g.area, D = DUNGEONS[a.id], items = rollLoot(ENEMIES[D?.boss] || e.def, true, a.id, 1.5);
    if (UNIQUE_BY_SRC.treasure?.length && Math.random() < 0.45) items.unshift(rollUnique('treasure', 6));
    addBagLoot(g, e.x, e.y, items); g.addGold(150 * tier(g)); g.burst(e.x, e.y, '#ffd34d', 40, 7);
  };
  ENEMIES.partyslime.onDeath = (g, e) => { const C = ['#ff5a7a', '#ffd34d', '#6ab8ff', '#7adc6a', '#c87aff']; for (let k = 0; k < 14; k++) g.addFx(e.x, e.y, rand(-3, 3), rand(-4, 1), 0.7, pick(C), 4); g.addGold(8 * tier(g)); g.text(e.x, e.y - 0.8, 'pop!', pick(C)); };
  ENEMIES.partyslime.brain = (g, e, dt) => { e.hop = (e.hop || 0) + dt; return false; };
}
