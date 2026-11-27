// Malevolent Shrine: the domain opened by Sukuna's Finger (a scepter unique).
// Casting it plays an opening: the world goes dark red, a ring of shadow sweeps out and a shrine rises at the caster.
// Then, for the domain's length, every foe inside is slashed many times a second. An ordinary foe cut below 12% HP turns
// to dust. The domain stays where it was opened, ends early if you leave the area, and is cleared on area change.
const TAU = Math.PI * 2;
const OPEN = 0.7; // seconds of opening before the slashing starts
const rand = (a, b) => a + Math.random() * (b - a);

export function installDomain(Game) {
  const P = Game.prototype;

  /** Open the domain at (x, y). o = { r (tiles), t (seconds of slashing), dmg (per slash), rate (slashes per second per foe) } */
  P.domainOpen = function (x, y, o) {
    this.dom = { x, y, r: o.r, t: o.t + OPEN, max: o.t + OPEN, dmg: o.dmg, rate: o.rate, acc: 0, area: this.area, cuts: [], dust: 0 };
    this.shake = Math.max(this.shake, 0.8); this.flash = Math.max(this.flash, 0.15);
  };

  P.domTick = function (dt) {
    const D = this.dom; if (!D) return;
    if (D.area !== this.area) { this.dom = null; return; }
    D.t -= dt; const live = D.max - D.t >= OPEN;
    for (let i = D.cuts.length - 1; i >= 0; i--) if ((D.cuts[i].t -= dt) <= 0) D.cuts.splice(i, 1);
    if (D.t <= 0) { this.burst(D.x, D.y, '#ff4a4a', 30, 6); this.dom = null; return; }
    if (!live) return;
    // ambient slashes everywhere in the domain, so the whole area reads as being cut
    for (let k = 0; k < 3 && D.cuts.length < 140; k++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * D.r; D.cuts.push({ x: D.x + Math.cos(a) * d, y: D.y + Math.sin(a) * d, a: rand(0, TAU), l: rand(0.6, 1.6), t: 0.18, max: 0.18 }); }
    D.acc += dt * D.rate; if (D.acc < 1) return;
    let n = Math.floor(D.acc); D.acc -= n; n = Math.min(n, 4);
    const r2 = D.r * D.r;
    for (const e of this.enemies) {
      if (e.dead || (e.x - D.x) ** 2 + (e.y - D.y) ** 2 > r2) continue;
      for (let k = 0; k < n && !e.dead; k++) {
        this.damageEnemy(e, D.dmg, true, true); /* slashes ignore DEF */
        if (D.cuts.length < 160) D.cuts.push({ x: e.x + rand(-0.3, 0.3), y: e.y - 0.4 + rand(-0.3, 0.3), a: rand(0, TAU), l: rand(0.8, 1.4), t: 0.15, max: 0.15, hit: 1 });
      }
      if (!e.dead && !e.def.boss && !e.def.keeper && e.hp < e.max * 0.12) { this.damageEnemy(e, e.hp + 1, true, true); } // cut to dust
      if (e.dead) { D.dust++; for (let k = 0; k < 18 && this.fx.length < 500; k++) this.addFx(e.x + rand(-0.4, 0.4), e.y - 0.4 + rand(-0.4, 0.4), rand(-1.5, 1.5), rand(-2.4, -0.4), rand(0.4, 0.9), Math.random() < 0.5 ? '#9a8a82' : '#c8bcb0', rand(2, 4)); }
    }
  };

  /** layer 'floor': the domain's ground and the shrine; layer 'top': the slashes over everything. */
  P.domDraw = function (ctx, at, ox, oy, TS, layer) {
    const D = this.dom; if (!D) return;
    const el = D.max - D.t, open = Math.min(1, el / OPEN), fade = Math.min(1, D.t / 0.4), R = D.r * TS * (0.15 + 0.85 * open * (2 - open)), cx = D.x * TS + ox, cy = D.y * TS + oy, T = this.t;
    if (layer === 'floor') {
      const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, R));
      gr.addColorStop(0, `rgba(70,0,8,${0.55 * fade})`); gr.addColorStop(0.75, `rgba(40,0,6,${0.5 * fade})`); gr.addColorStop(1, `rgba(150,10,20,${0.35 * fade})`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,60,60,${0.75 * fade})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
      ctx.strokeStyle = `rgba(255,120,90,${0.3 * fade})`; ctx.lineWidth = 1; ctx.setLineDash([10, 14]); ctx.lineDashOffset = -T * 40; ctx.beginPath(); ctx.arc(cx, cy, R * 0.94, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      // the shrine rises out of the ground
      const rise = Math.min(1, el / (OPEN * 0.9));
      at(D.x, D.y - 1.3, () => { ctx.globalAlpha = fade; /* just behind the caster */ ctx.translate(0, (1 - rise) * 30); ctx.scale(rise, rise); drawShrine(ctx, T); ctx.globalAlpha = 1; });
      return;
    }
    // slashes: thin bright cuts with a red edge, fading fast
    ctx.lineCap = 'round';
    for (const c of D.cuts) {
      const k = c.t / c.max, l = c.l * TS * (0.5 + 0.5 * (1 - k)), x = c.x * TS + ox, y = c.y * TS + oy, dx = Math.cos(c.a) * l / 2, dy = Math.sin(c.a) * l / 2;
      ctx.globalAlpha = k * fade; ctx.strokeStyle = c.hit ? '#ff3a3a' : '#a01020'; ctx.lineWidth = c.hit ? 5 : 3; ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); ctx.stroke();
      ctx.strokeStyle = '#fff4f0'; ctx.lineWidth = c.hit ? 2 : 1; ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.lineWidth = 1; ctx.lineCap = 'butt';
  };

  /** Screen space: a red tint while inside, and the opening's title card. */
  P.domHud = function (ctx, W, H) {
    const D = this.dom; if (!D) return;
    const el = D.max - D.t, p = this.p, inside = (p.x - D.x) ** 2 + (p.y - D.y) ** 2 < D.r * D.r, fade = Math.min(1, D.t / 0.4);
    if (inside) { ctx.fillStyle = `rgba(90,0,10,${0.16 * fade})`; ctx.fillRect(0, 0, W, H); }
    if (el < OPEN + 1.2) { // title card: black bars close in, the name appears, then everything lifts
      const k = el < OPEN ? el / OPEN : 1, out = Math.max(0, (el - OPEN - 0.6) / 0.6), al = 1 - out, bar = H * 0.12 * k * al;
      ctx.fillStyle = `rgba(0,0,0,${0.85 * al})`; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
      if (el < OPEN) { ctx.fillStyle = `rgba(20,0,0,${0.45 * (1 - k * 0.5)})`; ctx.fillRect(0, 0, W, H); }
      ctx.textAlign = 'center'; ctx.globalAlpha = Math.min(1, k * 1.5) * al;
      ctx.font = '600 14px "Pixelify Sans", monospace'; ctx.fillStyle = '#ffb0a0'; ctx.fillText('DOMAIN EXPANSION', W / 2, H * 0.3);
      ctx.font = '700 34px "Pixelify Sans", monospace'; ctx.lineWidth = 5; ctx.strokeStyle = '#1a0004'; ctx.strokeText('Malevolent Shrine', W / 2, H * 0.3 + 38); ctx.fillStyle = '#ff3a3a'; ctx.fillText('Malevolent Shrine', W / 2, H * 0.3 + 38);
      ctx.globalAlpha = 1; ctx.lineWidth = 1;
    }
  };
}

/** An original shrine: a stone base, dark pillars, a two-tier curved roof with horn-like eaves, and a red glow inside. */
function drawShrine(ctx, T) {
  const gl = 0.6 + 0.4 * Math.sin(T * 5);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(0, 6, 46, 12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a3036'; ctx.fillRect(-40, -4, 80, 10); ctx.fillStyle = '#4e4248'; ctx.fillRect(-36, -8, 72, 6); // steps
  ctx.fillStyle = `rgba(255,40,40,${0.35 * gl})`; ctx.beginPath(); ctx.arc(0, -30, 26, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1a0a0e'; ctx.fillRect(-22, -48, 44, 40); // the dark interior
  ctx.fillStyle = `rgba(255,60,50,${0.5 + 0.4 * gl})`; ctx.fillRect(-12, -40, 24, 30);
  ctx.fillStyle = '#e8dcd0'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-12 + k * 6, -40); ctx.lineTo(-9 + k * 6, -32); ctx.lineTo(-6 + k * 6, -40); ctx.fill(); ctx.beginPath(); ctx.moveTo(-12 + k * 6, -10); ctx.lineTo(-9 + k * 6, -18); ctx.lineTo(-6 + k * 6, -10); ctx.fill(); } // teeth
  ctx.fillStyle = '#2a1418'; for (const x of [-30, -24, 20, 26]) ctx.fillRect(x, -50, 5, 44); // pillars
  const roof = (y, w, h) => { ctx.fillStyle = '#20141a'; ctx.beginPath(); ctx.moveTo(-w, y); ctx.quadraticCurveTo(-w * 0.6, y - h * 0.3, -w * 0.45, y - h); ctx.lineTo(w * 0.45, y - h); ctx.quadraticCurveTo(w * 0.6, y - h * 0.3, w, y); ctx.lineTo(w + 6, y - 8); ctx.lineTo(w - 4, y + 3); ctx.lineTo(-w + 4, y + 3); ctx.lineTo(-w - 6, y - 8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a1a24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w + 4, y + 2); ctx.lineTo(w - 4, y + 2); ctx.stroke(); ctx.lineWidth = 1; };
  roof(-50, 50, 16); roof(-70, 34, 14);
  ctx.fillStyle = '#e8dcd0'; ctx.beginPath(); ctx.arc(0, -90, 5, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a0a0e'; ctx.fillRect(-3, -92, 2, 2); ctx.fillRect(1, -92, 2, 2); // a little skull finial
}
