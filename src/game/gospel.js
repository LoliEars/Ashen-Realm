// The Gospel (priest tome unique): shadow hands burst out from behind the caster, stretch toward the cursor and grab the
// foes there. Each hand reaches out, holds on (damage and a short hold), then pulls back. Everything about them scales:
// how many, how far they reach, how wide an area they grab in, how hard they hit and how long they hold.
const TAU = Math.PI * 2;
const REACH_T = 0.22, HOLD_T = 0.5, BACK_T = 0.3; // seconds: stretching out, holding, pulling back
const rand = (a, b) => a + Math.random() * (b - a);

export function installGospel(Game) {
  const P = Game.prototype;

  /** o = { n hands, reach (tiles to the cursor at most), area (grab radius), dmg (per hand), hold (seconds foes are held) } */
  P.gospelCast = function (o) {
    const p = this.p, dx = this.mouse.x - innerWidth / 2, dy = this.mouse.y - innerHeight / 2 - this.lookOff;
    const d = Math.min(o.reach, Math.hypot(dx, dy) / 48), an = Math.atan2(dy, dx) - this.cam, cx = p.x + Math.cos(an) * d, cy = p.y + Math.sin(an) * d;
    const foes = []; this.near(cx, cy, o.area, (e) => foes.push(e)); foes.sort((a, b) => (a.x - cx) ** 2 + (a.y - cy) ** 2 - ((b.x - cx) ** 2 + (b.y - cy) ** 2));
    const L = (this.hands ||= []), back = an + Math.PI;
    for (let i = 0; i < o.n; i++) {
      const side = (i % 2 ? 1 : -1) * (0.4 + (i >> 1) * 0.28), sa = back + side * 0.9; // roots fan out behind the caster
      const e = foes.length ? foes[i % foes.length] : null, ta = rand(0, TAU), tr = Math.sqrt(Math.random()) * o.area;
      L.push({ e, tx: e ? e.x : cx + Math.cos(ta) * tr, ty: e ? e.y : cy + Math.sin(ta) * tr, ox: Math.cos(sa) * rand(0.5, 0.9), oy: Math.sin(sa) * rand(0.5, 0.9) - 0.3,
        bend: rand(-1, 1) * (1.2 + d * 0.15), t: -i * 0.035, dmg: o.dmg, hold: o.hold, hit: false, area: this.area, w: rand(0.85, 1.15) });
    }
    (this.cfx ||= []).push({ k: 'ring', x: cx, y: cy, r: o.area, t: 0.45, max: 0.45, col: '208,64,255' });
    this.burst(p.x, p.y, '#b040e0', 14, 3); this.shake = Math.max(this.shake, 0.2);
  };

  P.gosTick = function (dt) {
    const L = this.hands; if (!L?.length) return;
    for (let i = L.length - 1; i >= 0; i--) {
      const h = L[i]; h.t += dt; if (h.area !== this.area || h.t > REACH_T + HOLD_T + BACK_T) { L.splice(i, 1); continue; }
      if (h.e && !h.e.dead && h.t < REACH_T + HOLD_T) { h.tx = h.e.x; h.ty = h.e.y; } // the hand follows what it caught
      if (!h.hit && h.t >= REACH_T) {
        h.hit = true; let any = false;
        this.near(h.tx, h.ty, 1, (e) => { any = true; this.damageEnemy(e, h.dmg); if (!e.def.boss) e.stun = Math.max(e.stun || 0, h.hold); });
        if (any) this.burst(h.tx, h.ty, '#d040ff', 8, 3);
      }
    }
  };

  /** Drawn over the world: a dark arm with a glowing magenta edge, ending in a grasping hand. */
  P.gosDraw = function (ctx, ox, oy, TS) {
    const L = this.hands; if (!L?.length) return; const p = this.p;
    for (const h of L) {
      if (h.t <= 0) continue;
      const ext = h.t < REACH_T ? easeOut(h.t / REACH_T) : h.t < REACH_T + HOLD_T ? 1 : 1 - easeIn((h.t - REACH_T - HOLD_T) / BACK_T);
      if (ext <= 0.02) continue;
      const sx = (p.x + h.ox) * TS + ox, sy = (p.y + h.oy) * TS + oy, ex = h.tx * TS + ox, ey = h.ty * TS + oy;
      const mx = (sx + ex) / 2, my = (sy + ey) / 2, len = Math.hypot(ex - sx, ey - sy) || 1, nx = -(ey - sy) / len, ny = (ex - sx) / len;
      const wob = Math.sin(this.t * 7 + h.bend * 3) * 6, cx = mx + nx * (h.bend * TS + wob), cy = my + ny * (h.bend * TS + wob);
      const pt = (t) => { const a = 1 - t; return [a * a * sx + 2 * a * t * cx + t * t * ex, a * a * sy + 2 * a * t * cy + t * t * ey]; };
      const N = 16, left = [], right = [];
      for (let k = 0; k <= N; k++) {
        const t = (k / N) * ext, [x, y] = pt(t), [x2, y2] = pt(Math.min(1, t + 0.02)), tl = Math.hypot(x2 - x, y2 - y) || 1, w = (10 - 5 * (k / N)) * h.w;
        left.push([x - ((y2 - y) / tl) * w, y + ((x2 - x) / tl) * w]); right.push([x + ((y2 - y) / tl) * w, y - ((x2 - x) / tl) * w]);
      }
      ctx.beginPath(); ctx.moveTo(...left[0]); for (const q of left) ctx.lineTo(...q); for (let k = right.length - 1; k >= 0; k--) ctx.lineTo(...right[k]); ctx.closePath();
      ctx.fillStyle = '#12061c'; ctx.fill(); ctx.strokeStyle = 'rgba(214,72,255,0.95)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = 'rgba(214,72,255,0.25)'; ctx.lineWidth = 6; ctx.stroke();
      // the hand at the tip, pointing along the arm; fingers splay while reaching and curl while holding
      const [hx, hy] = pt(ext), [bx, by] = pt(Math.max(0, ext - 0.05)), dir = Math.atan2(hy - by, hx - bx), grip = h.t >= REACH_T && h.t < REACH_T + HOLD_T ? 0.55 : 1;
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(dir); ctx.scale(h.w * 1.4, h.w * 1.4);
      ctx.fillStyle = '#12061c'; ctx.strokeStyle = 'rgba(214,72,255,0.95)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(2, 0, 9, 8, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.lineCap = 'round';
      for (let f = 0; f < 5; f++) {
        const fa = (f - 2) * 0.38 * grip + (f === 0 ? -0.5 : 0), fl = (f === 0 ? 9 : f === 2 ? 15 : 13) * grip, bx2 = 6 + Math.cos(fa) * 4, by2 = Math.sin(fa) * 6;
        const kx = bx2 + Math.cos(fa) * fl * 0.6, ky = by2 + Math.sin(fa) * fl * 0.6, tip = fa + (grip < 1 ? 0.9 * Math.sign(fa || 1) : 0.15);
        const tx = kx + Math.cos(tip) * fl * 0.45, ty = ky + Math.sin(tip) * fl * 0.45;
        for (const [lw, col] of [[6, 'rgba(214,72,255,0.95)'], [3.6, '#12061c']]) { ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(bx2, by2); ctx.lineTo(kx, ky); ctx.lineTo(tx, ty); ctx.stroke(); }
      }
      ctx.restore(); ctx.lineCap = 'butt'; ctx.lineWidth = 1;
    }
  };
}

const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t * t;
