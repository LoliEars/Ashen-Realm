// Class abilities and passives for the classes added after the first eight. The original families (quiver, spell,
// shield, tome, cloak, helm, skull) still live in engine.js; this module handles the rest, plus every class passive
// that needs more than a one-line check. Everything is installed onto the Game prototype.
//   clsAbility(a, c)  run the default effect of ability item a; c = { p, s, pw, atk, T, ang, tg }; returns true if handled
//   clsTick(dt)       per-frame: thrown flasks, traps, summoned spirits, dashes, decoys and passives
//   clsDraw(ctx, at)  draw those effects
//   clsHit(e, d, b)   a player shot hit e for d          clsKill(e)  the player killed e
//   clsFire(m)        a volley is about to fire (m = { dmg, rate, pierce, range })
//   clsImmune(k)      is the player immune to status k?  clsDodge()  should this hit be ignored?
//   clsCost(n)        the MP an ability costs after passives
import { playerSprite } from './sprites.js';
import { scaleAt } from './uniques.js';

const TS = 48, TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a);

/** Passive immunities by class. */
const IMMUNE = { knight: ['stunned', 'dazed'], mystic: ['paralyzed', 'slowed'] };

export function installClasses(Game) {
  const P = Game.prototype;
  P.clsReset = function () { this._nova = null; this.cfx = []; this.thralls = []; this.dash = null; this.clsInv = 0; this.stillT = 0; this.lastFire = -9; };

  /* ---------------- abilities ---------------- */
  P.clsAbility = function (a, c) {
    const { p, pw, atk, T, ang, tg } = c, L = (this.cfx ||= []);
    switch (a.ab) {
      case 'seal': { // Paladin: Damaging and Healing, and a burst of healing light
        p.st.damaging = Math.max(p.st.damaging, 4 + T * 0.5); p.st.healing = Math.max(p.st.healing, 4); this.heal(40 * pw);
        L.push({ k: 'ring', x: p.x, y: p.y, r: 3.5, t: 0.45, max: 0.45, col: '255,226,140' }); this.burst(p.x, p.y, '#ffe28a', 18, 4); return true;
      }
      case 'poison': // Assassin: a flask lobbed at the cursor poisons everything where it lands
        L.push({ k: 'flask', x0: p.x, y0: p.y, x: tg.x, y: tg.y, t: 0.4, max: 0.4, r: 2.4 + T * 0.12, dps: (70 + T * 22) * pw * atk, dur: 3, ab: a }); return true;
      case 'trap': // Huntress: a trap that arms, then bursts when a foe steps near (or when it runs out)
        L.push({ k: 'trap', x: tg.x, y: tg.y, arm: 0.5, t: 6, r: 2.8 + T * 0.12, dmg: 140 * pw * atk, slow: 3, ab: a }); this.burst(tg.x, tg.y, '#d8e8a0', 8, 2); return true;
      case 'orb': { // Mystic: stasis. Freezes ordinary foes in place and curses everything in the field
        const r = 3 + T * 0.15; this.near(tg.x, tg.y, r, (e) => { if (!e.def.boss && !e.def.stunImmune && !e.def.keeper) e.stun = Math.max(e.stun, 2 + T * 0.3); e.curse = Math.max(e.curse || 0, 4); });
        L.push({ k: 'ring', x: tg.x, y: tg.y, r, t: 0.6, max: 0.6, col: '200,224,255' }); this.burst(tg.x, tg.y, '#c8e0ff', 22, 4); this.hook('onStasis', tg, r); return true;
      }
      case 'prism': { // Trickster: blink toward the cursor and leave a decoy that draws fire, then explodes
        const ox = p.x, oy = p.y, d = Math.min(6, Math.hypot(tg.x - p.x, tg.y - p.y)), dx = Math.cos(ang), dy = Math.sin(ang); let k = 0;
        while (k + 0.25 <= d && !this.solid(p.x + dx * (k + 0.25), p.y + dy * (k + 0.25))) k += 0.25;
        if (this.decoy?.own) this.decoyBurst(); // a decoy still standing bursts early
        p.x += dx * k; p.y += dy * k; this.decoy = { x: ox, y: oy, t: 3, max: 3, st: { invis: 0 }, own: true, dmg: 130 * pw * atk, r: 2.6 + T * 0.1, ab: a };
        this.burst(ox, oy, '#e8a0ff', 14, 3); this.burst(p.x, p.y, '#e8a0ff', 10, 3); p.st.invis = Math.max(p.st.invis, 1); return true;
      }
      case 'scepter': { // Sorcerer: lightning from your hand to the foe nearest the cursor, then chaining on
        let e0 = null, bd = 25; for (const e of this.enemies) { if (e.dead) continue; const d = (e.x - tg.x) ** 2 + (e.y - tg.y) ** 2; if (d < bd) { bd = d; e0 = e; } }
        if (!e0) { this.text(p.x, p.y - 1, 'no target', '#c8a0ff'); return true; }
        for (let j = 0; j <= 8; j++) this.addFx(p.x + ((e0.x - p.x) * j) / 8, p.y + ((e0.y - p.y) * j) / 8, rand(-0.5, 0.5), rand(-0.5, 0.5), 0.22, '#e8c8ff', 5);
        const jumps = 3 + Math.floor(T / 2) + (this.abExtraJumps || 0); this.chain(e0, 120 * pw * atk, jumps, 5, 0.85, '#d8a0ff'); this.hook('onChain', e0); return true;
      }
      case 'star': { // Ninja: a fan of heavy, piercing throwing stars
        const n = T >= 3 ? 5 : 3; for (let i = 0; i < n; i++) { const sh = this.playerShot(ang + (i - (n - 1) / 2) * 0.16, 55 * pw * atk, 16, 9, 4, '#e8e8f8', 'star'); sh.ab = 1; } return true;
      }
      case 'wakizashi': { // Samurai: a flurry of short cuts in an arc, and a moment of guard
        const n = 7 + Math.floor(T / 2); for (let i = 0; i < n; i++) { const sh = this.playerShot(ang + (i - (n - 1) / 2) * (1.8 / (n - 1)), 65 * pw * atk, 14, 3.6, 4, '#ffd0c8', 'slash'); sh.ab = 1; }
        p.st.armored = Math.max(p.st.armored, 1.5); return true;
      }
      case 'lute': { // Bard: a song. Inspired and Healing, and a ring of notes
        const n = 10 + T; for (let i = 0; i < n; i++) { const an = (i / n) * TAU; const sh = this.addShot(p.x, p.y, Math.cos(an) * 10, Math.sin(an) * 10, an, 45 * pw * atk, 0.5, 3, '#ffe08a', 'note'); sh.ab = 1; }
        p.st.inspired = Math.max(p.st.inspired, 5 + T * 0.5); p.st.healing = Math.max(p.st.healing, 3); L.push({ k: 'ring', x: p.x, y: p.y, r: 4.5, t: 0.5, max: 0.5, col: '255,224,138' }); return true;
      }
      case 'mace': { // Summoner: spirits that fight beside you
        const n = 2 + (T >= 3 ? 1 : 0) + (this.abExtraSummons || 0), life = (6 + T * 0.5) * (this.cls === 'summoner' ? 1.5 : 1), Lt = (this.thralls ||= []);
        for (let i = 0; i < n; i++) Lt.push({ x: p.x + rand(-0.5, 0.5), y: p.y + rand(-0.5, 0.5), t: life, max: life, a: (i / n) * TAU, ft: rand(0.1, 0.5), dmg: 40 * pw * atk, ab: a });
        while (Lt.length > 6) Lt.shift(); this.burst(p.x, p.y, '#9af0e0', 16, 4); return true;
      }
      case 'sheath': { // Kensei: dash to the cursor, cutting everything along the way
        const d = Math.min(4.5 + T * 0.3, Math.max(1.5, Math.hypot(tg.x - p.x, tg.y - p.y))), dx = Math.cos(ang), dy = Math.sin(ang); let k = 0;
        while (k + 0.2 <= d && !this.solid(p.x + dx * (k + 0.2), p.y + dy * (k + 0.2))) k += 0.2;
        this.dash = { x0: p.x, y0: p.y, x1: p.x + dx * k, y1: p.y + dy * k, t: 0, dur: 0.16, hit: new Set(), dmg: 120 * pw * atk, ab: a }; this.clsInv = Math.max(this.clsInv || 0, 0.5); return true;
      }
      case 'sigil': { // Druid: a grove that heals you and entangles (slows and wounds) foes
        const r = 2.8 + T * 0.15, t = 4 + T * 0.5; this.zone(tg.x, tg.y, r, t, 'heal', 0, pw); this.zone(tg.x, tg.y, r, t, 'grove', 45 * pw * atk);
        this.burst(tg.x, tg.y, '#7adc6a', 18, 3); this.hook('onGrove', tg, r, t); return true;
      }
      case 'core': { // Pyromancer: a molten core thrown at the cursor (the Heart of the Nova can be stoked first)
        const k = this._novaK || 0, mul = 1 + 1.5 * k, d = Math.max(1, Math.min(9, Math.hypot(tg.x - p.x, tg.y - p.y)));
        L.push({ k: 'core', x: p.x, y: p.y, vx: Math.cos(ang) * 12, vy: Math.sin(ang) * 12, t: d / 12, max: d / 12, dmg: 160 * pw * atk * mul, r: (2.2 + T * 0.12) * (1 + k), burn: 30 * pw * atk, sz: 1 + k, embers: k >= 1 ? 140 * this.uScale('novaheart') * atk : 0, nEmb: Math.round(6 * (1 + (scaleAt('novaheart', this.stats())?.k || 0))) });
        return true;
      }
      default: return false;
    }
  };

  P.decoyBurst = function () { const dc = this.decoy; if (!dc) return; this.decoy = null; this.explode(dc.x, dc.y, dc.r, dc.dmg, '#e8a0ff'); this.hook('onDecoyEnd', dc); };

  /** A unique's per-point stat scaling multiplier (see uniques.js). */
  P.uScale = function (k) { return scaleAt(k, this.stats())?.p ?? 1; };
  const coreBurst = (g, f) => {
    g.explode(f.x, f.y, f.r, f.dmg, '#ff8a3a'); g.zone(f.x, f.y, f.r * 0.8, 3, 'burn', f.burn); (g.cfx ||= []).push({ k: 'ring', x: f.x, y: f.y, r: f.r, t: 0.4, max: 0.4, col: '255,160,70' });
    if (f.embers) for (let i = 0; i < f.nEmb; i++) { const a = (i / f.nEmb) * TAU + Math.random() * 0.3; g.cfx.push({ k: 'core', x: f.x, y: f.y, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, t: 0.3, max: 0.3, dmg: f.embers, r: 1.5, burn: f.burn * 0.5, sz: 0.55, embers: 0 }); }
  };
  /* Heart of the Nova: Space starts stoking instead of casting; letting go throws the core. */
  const prevAb = P.ability, prevUp = P.abilityUp;
  const wearsNova = (g) => { const id = g.char?.eq?.[1]; return !!id && id.split('@')[0] === 'u:novaheart'; };
  P.ability = function (...a) {
    if (!this._coreCast && !this.area?.duel && wearsNova(this) && this.p && !this.dead) {
      if (!this._nova) { if (this.p.abCd > 0 || this.p.st.quiet > 0) return; this._nova = { t: 0 }; }
      return;
    }
    return prevAb.apply(this, a);
  };
  P.abilityUp = function (...a) {
    if (this._nova) { const k = Math.min(1, this._nova.t / 1.5); this._nova = null; this._novaK = k; this._coreCast = true; try { prevAb.call(this); } finally { this._coreCast = false; this._novaK = 0; } }
    return prevUp?.apply(this, a);
  };

  /* ---------------- per frame ---------------- */
  P.clsTick = function (dt) {
    const p = this.p, L = this.cfx || (this.cfx = []);
    if (this._nova) { if (!wearsNova(this)) this._nova = null; else { const was = this._nova.t; this._nova.t += dt; if (was < 1.5 && this._nova.t >= 1.5) { this.text(p.x, p.y - 1.3, 'stoked!', '#ffb040'); this.burst(p.x, p.y - 0.6, '#ffd070', 14, 3); } } }
    for (let i = L.length - 1; i >= 0; i--) {
      const f = L[i]; f.t -= dt;
      if (f.k === 'flask' && f.t <= 0) { // land: poison everything in the splash
        this.burst(f.x, f.y, '#7ad04a', 20, 4); L.push({ k: 'ring', x: f.x, y: f.y, r: f.r, t: 0.5, max: 0.5, col: '122,208,74' });
        this.near(f.x, f.y, f.r, (e) => { this.dot(e, 'poison', f.dps, f.dur); e.venom = this.t + f.dur; }); this.hook('onSplash', f); L.splice(i, 1); continue;
      }
      if (f.k === 'core') { // fly until it meets a foe, a wall, or its mark
        f.x += f.vx * dt; f.y += f.vy * dt; let hit = f.t <= 0 || this.solid(f.x, f.y);
        if (!hit) for (const e of this.enemies) if (!e.dead && (e.x - f.x) ** 2 + (e.y - f.y) ** 2 < (0.6 + e.def.r * 0.5 + f.sz * 0.2) ** 2) { hit = true; break; }
        if (this.fx.length < 300) this.addFx(f.x, f.y, -f.vx * 0.05, -f.vy * 0.05, 0.25, Math.random() < 0.5 ? '#ff8a3a' : '#ffd070', 4 + f.sz * 3);
        if (hit) { L.splice(i, 1); coreBurst(this, f); } continue;
      }
      if (f.k === 'trap') {
        f.arm -= dt; let go = f.t <= 0; if (f.arm <= 0 && !go) for (const e of this.enemies) if (!e.dead && (e.x - f.x) ** 2 + (e.y - f.y) ** 2 < 2.6) { go = true; break; }
        if (go) { this.burst(f.x, f.y, '#d8e8a0', 22, 5); L.push({ k: 'ring', x: f.x, y: f.y, r: f.r, t: 0.45, max: 0.45, col: '216,232,160' }); this.near(f.x, f.y, f.r, (e) => { this.damageEnemy(e, f.dmg); e.slow = Math.max(e.slow || 0, f.slow); }); this.hook('onTrap', f); L.splice(i, 1); }
        continue;
      }
      if (f.t <= 0) L.splice(i, 1);
    }
    // the trickster's decoy (the pet decoy is ticked by the pet)
    const dc = this.decoy; if (dc?.own) { dc.t -= dt; if (dc.t <= 0) this.decoyBurst(); }
    // summoned spirits
    const T = this.thralls; if (T?.length) {
      T.forEach((s, i) => {
        s.t -= dt; s.a += dt * 1.6; let tg = null, bd = 49; for (const e of this.enemies) { if (e.dead) continue; const d = (e.x - p.x) ** 2 + (e.y - p.y) ** 2; if (d < bd) { bd = d; tg = e; } }
        const ox = tg ? tg.x + Math.cos(s.a + i) * 2.6 : p.x + Math.cos(s.a + (i * TAU) / T.length) * 1.6, oy = tg ? tg.y + Math.sin(s.a + i) * 2.6 : p.y + Math.sin(s.a + (i * TAU) / T.length) * 1.6;
        const dx = ox - s.x, dy = oy - s.y, dd = Math.hypot(dx, dy) || 1, v = Math.min(dd, 6 * dt); s.x += (dx / dd) * v; s.y += (dy / dd) * v;
        if (tg) { s.ft -= dt; if (s.ft <= 0) { s.ft = 0.6; const a = Math.atan2(tg.y - s.y, tg.x - s.x); const sh = this.addShot(s.x, s.y, Math.cos(a) * 12, Math.sin(a) * 12, a, s.dmg, 0.5, 1, '#9af0e0', 'orb'); sh.ab = 1; } }
        if (s.t <= 0) this.hook('onThrallEnd', s);
      });
      this.thralls = T.filter((s) => s.t > 0);
    }
    // the kensei's dash
    const D = this.dash; if (D) {
      D.t += dt; const k = Math.min(1, D.t / D.dur); p.x = D.x0 + (D.x1 - D.x0) * k; p.y = D.y0 + (D.y1 - D.y0) * k; this.addFx(p.x, p.y, 0, 0, 0.3, '#c8d8ff', 6);
      this.near(p.x, p.y, 1.3, (e) => { if (D.hit.has(e)) return; D.hit.add(e); this.damageEnemy(e, D.dmg); this.burst(e.x, e.y, '#ffffff', 6, 3); });
      if (k >= 1) { this.hook('onDash', D); this.dash = null; }
    }
    if (this.clsInv > 0) this.clsInv -= dt;
    // passives that run every frame
    const s = this.stats(), cls = this.cls;
    if (cls === 'priest') this.mana(1.5 * dt);
    if (cls === 'samurai' && p.hp > s.hp / 2) { this.dyn.def += 2; this.dyn.atk += 2; }
    if (cls === 'druid') { this.stillT = p.moving ? 0 : (this.stillT || 0) + dt; if (this.stillT > 0.3 && p.st.sick <= 0) p.hp = Math.min(s.hp, p.hp + 3 * dt); }
  };

  /* ---------------- passives ---------------- */
  P.clsHit = function (e, d, b) {
    const c = this.cls; if (e.dead && c !== 'sorcerer') return;
    if (c === 'assassin' && d > 0 && !e.dead) { this.dot(e, 'venom', (d * 0.2) / 2, 2); e.venom = Math.max(e.venom || 0, this.t + 2); }
    else if (c === 'huntress' && Math.random() < 0.1 && !e.dead) e.slow = Math.max(e.slow || 0, 2);
    else if (c === 'sorcerer' && b?.fx && Math.random() < 0.1) { let o = null, bd = 16; for (const x of this.enemies) { if (x.dead || x === e) continue; const q = (x.x - e.x) ** 2 + (x.y - e.y) ** 2; if (q < bd) { bd = q; o = x; } } if (o) { this.damageEnemy(o, d * 0.5, true); for (let j = 0; j <= 4; j++) this.addFx(e.x + ((o.x - e.x) * j) / 4, e.y + ((o.y - e.y) * j) / 4, 0, 0, 0.18, '#e8c8ff', 4); } }
  };
  /** A multiplier for a shot about to hit e (rogue backstab). */
  P.clsHitMul = function (e) { return this.cls === 'rogue' && e.hp >= e.max * 0.9 ? 1.25 : 1; };
  P.clsKill = function () { const c = this.cls; if (c === 'warrior') this.p.st.speedy = Math.max(this.p.st.speedy, 2); else if (c === 'necromancer') this.mana(3); };
  P.clsFire = function (m) {
    if (this.cls === 'archer') m.pierce += 1;
    if (this.cls === 'kensei') { if (this.t - (this.lastFire ?? -9) > 1.5) { m.dmg *= 2; this.burst(this.p.x, this.p.y, '#c8d8ff', 6, 2); } }
    this.lastFire = this.t;
  };
  P.clsImmune = function (k) { return !!IMMUNE[this.cls]?.includes(k); };
  P.clsDodge = function () { return this.clsInv > 0 || !!this.dash; };
  P.clsCost = function (n) { if (this.cls === 'wizard') n = Math.round(n * 0.85); if (this.cls === 'bard' && Math.random() < 0.15) { this.text(this.p.x, this.p.y - 1.2, 'encore', '#ffe08a'); return 0; } return n; };
  P.clsAfterAbility = function () { if (this.cls === 'trickster') this.p.st.speedy = Math.max(this.p.st.speedy, 1.5); };

  /* ---------------- drawing ---------------- */
  P.clsDraw = function (ctx, at) {
    const T = this.t;
    for (const f of this.cfx || []) {
      if (f.k === 'flask') { const k = 1 - f.t / f.max, x = f.x0 + (f.x - f.x0) * k, y = f.y0 + (f.y - f.y0) * k - Math.sin(k * Math.PI) * 1.6;
        at(x, y, () => { ctx.rotate(k * 9); ctx.fillStyle = '#d8ecd0'; ctx.fillRect(-2, -9, 4, 4); ctx.fillStyle = '#5aa83a'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#b8f08a'; ctx.fillRect(-3, -3, 3, 3); }); }
      else if (f.k === 'trap') at(f.x, f.y, () => { const on = f.arm <= 0, pl = 0.5 + 0.5 * Math.sin(T * 6);
        ctx.strokeStyle = on ? `rgba(216,232,160,${0.25 + 0.3 * pl})` : 'rgba(216,232,160,.2)'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(0, 0, 1.6 * TS, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#5a4a3a'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, TAU); ctx.fill(); ctx.fillStyle = on ? '#e8f0c0' : '#9a9a8a'; for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.lineTo(Math.cos(a + 0.16) * 17, Math.sin(a + 0.16) * 17); ctx.lineTo(Math.cos(a + 0.32) * 9, Math.sin(a + 0.32) * 9); ctx.fill(); }
        ctx.fillStyle = on ? '#ff6a4a' : '#6a5a4a'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill(); });
      else if (f.k === 'ring') at(f.x, f.y, () => { const k = 1 - f.t / f.max; ctx.strokeStyle = `rgba(${f.col},${0.8 * (1 - k)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, f.r * TS * (0.4 + 0.6 * k), 0, TAU); ctx.stroke(); ctx.lineWidth = 1; });
    }
    for (const f of this.cfx || []) if (f.k === 'core') at(f.x, f.y, () => { const R = 7 + f.sz * 6, pl = 1 + 0.15 * Math.sin(T * 30); ctx.fillStyle = 'rgba(255,120,40,.3)'; ctx.beginPath(); ctx.arc(0, 0, R * 1.7 * pl, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff7a2a'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd070'; ctx.beginPath(); ctx.arc(-R * 0.2, -R * 0.2, R * 0.55, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(-R * 0.3, -R * 0.3, R * 0.22, 0, TAU); ctx.fill(); });
    if (this._nova) { const k = Math.min(1, this._nova.t / 1.5), p = this.p; at(p.x, p.y, () => { const R = 6 + k * 12, pl = 1 + 0.12 * Math.sin(T * (12 + k * 20)); ctx.fillStyle = `rgba(255,140,50,${0.25 + 0.25 * k})`; ctx.beginPath(); ctx.arc(0, -46, R * 1.8 * pl, 0, TAU); ctx.fill(); ctx.fillStyle = k >= 1 ? '#ffd070' : '#ff7a2a'; ctx.beginPath(); ctx.arc(0, -46, R * pl, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(-R * 0.25, -46 - R * 0.25, R * 0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,208,112,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -46, R * 1.8 + 4, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); ctx.lineWidth = 1; }); }
    const dc = this.decoy; if (dc?.own) at(dc.x, dc.y, () => { const spr = playerSprite(this.cls, this.char.skin, 0), pl = 0.5 + 0.5 * Math.sin(T * 10); ctx.globalAlpha = 0.4 + 0.3 * pl; ctx.drawImage(spr, -spr.width / 2, 22 - spr.height); ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(232,160,255,${0.4 + 0.4 * pl})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 20 + pl * 4, 0, TAU); ctx.stroke(); ctx.lineWidth = 1; });
    for (const s of this.thralls || []) at(s.x, s.y, () => { const fade = Math.min(1, s.t), bob = Math.sin(T * 5 + s.a) * 3; ctx.globalAlpha = 0.85 * fade;
      ctx.fillStyle = 'rgba(154,240,224,.25)'; ctx.beginPath(); ctx.arc(0, bob, 15, 0, TAU); ctx.fill(); ctx.fillStyle = '#9af0e0'; ctx.beginPath(); ctx.arc(0, bob - 2, 9, Math.PI, 0); ctx.lineTo(9, bob + 8); for (let k = 0; k < 4; k++) ctx.lineTo(9 - (k + 1) * 4.5, bob + (k % 2 ? 8 : 4)); ctx.fill();
      ctx.fillStyle = '#1a3a3a'; ctx.fillRect(-5, bob - 4, 3, 4); ctx.fillRect(2, bob - 4, 3, 4); ctx.globalAlpha = 1; });
  };
}
